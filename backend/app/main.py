from __future__ import annotations
import csv
import io
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from typing import Callable
from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy import create_engine, select, func
from sqlalchemy.orm import Session, sessionmaker
from .database import Base, DATABASE_URL, get_db as default_get_db
from .models import Run, Pricing
from .provider import MODELS, DEFAULT_RATES, run_offline
from .schemas import RunCreate, RunOut, PricingUpdate, PricingOut, OverviewOut


def normalized(value: str) -> str:
    return " ".join(value.casefold().split())

def score_response(response: str, expected: str, required_terms: list[str]) -> tuple[float | None, float | None, float | None]:
    exact = similarity = None
    if expected.strip():
        exact = float(normalized(response) == normalized(expected))
        similarity = round(SequenceMatcher(None, normalized(response), normalized(expected)).ratio(), 3)
    coverage = None
    if required_terms:
        haystack = normalized(response)
        coverage = round(sum(normalized(term) in haystack for term in required_terms) / len(required_terms), 3)
    return exact, coverage, similarity

def run_out(run: Run) -> dict:
    return {
        "id": run.id, "model_id": run.model_id, "model_name": run.model_name,
        "prompt": run.prompt, "response": run.response, "expected": run.expected,
        "required_terms": [x for x in run.required_terms.split("\n") if x],
        "latency_ms": run.latency_ms, "input_tokens": run.input_tokens,
        "output_tokens": run.output_tokens, "estimated_cost": round(run.estimated_cost, 6),
        "exact_match": run.exact_match, "term_coverage": run.term_coverage,
        "text_similarity": run.text_similarity, "source": run.source,
        "status": run.status, "created_at": run.created_at,
    }

def get_pricing(db: Session, model_id: str) -> Pricing:
    row = db.get(Pricing, model_id)
    if not row:
        model = next((m for m in MODELS if m["id"] == model_id), None)
        if not model:
            raise HTTPException(404, "Unknown model")
        in_rate, out_rate = DEFAULT_RATES[model_id]
        row = Pricing(model_id=model_id, model_name=model["name"], input_per_million=in_rate, output_per_million=out_rate, is_demo_rate=True)
        db.add(row)
        db.commit()
    return row

def cost_for(db: Session, model_id: str, input_tokens: int, output_tokens: int) -> float:
    price = get_pricing(db, model_id)
    return (input_tokens * price.input_per_million + output_tokens * price.output_per_million) / 1_000_000

def seed_demo(db: Session) -> None:
    for model in MODELS:
        get_pricing(db, model["id"])
    if db.scalar(select(func.count()).select_from(Run)):
        return
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    prompts = [
        "Summarize a short incident report in three bullet points.",
        "Extract the key risks from this release note.",
        "Write a concise explanation of a cache miss.",
        "Turn these meeting notes into action items.",
        "Compare two approaches to retrying a failed request.",
        "Draft a short response about local data retention.",
        "Classify this support request by topic.",
    ]
    for i in range(28):
        model = MODELS[(i * 7 + i // 3) % len(MODELS)]
        prompt = prompts[i % len(prompts)]
        metrics = run_offline(model["id"], prompt + f" example {i}")
        response = metrics["response"]
        created = now - timedelta(days=(27 - i) // 2, hours=(i * 5) % 24)
        db.add(Run(
            model_id=model["id"], model_name=model["name"], prompt=prompt,
            response=response, expected="", required_terms="", latency_ms=metrics["latency_ms"],
            input_tokens=metrics["input_tokens"], output_tokens=metrics["output_tokens"],
            estimated_cost=cost_for(db, model["id"], metrics["input_tokens"], metrics["output_tokens"]),
            exact_match=None, term_coverage=None, text_similarity=None,
            source="simulated", status="succeeded", created_at=created,
        ))
    db.commit()

def create_app(database_url: str = DATABASE_URL) -> FastAPI:
    engine = create_engine(database_url, connect_args={"check_same_thread": False} if database_url.startswith("sqlite") else {})
    Base.metadata.create_all(engine)
    SessionFactory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    def get_db():
        db = SessionFactory()
        try:
            yield db
        finally:
            db.close()
    @asynccontextmanager
    async def lifespan(_app):
        with SessionFactory() as db:
            seed_demo(db)
        yield
    app = FastAPI(title="LLM Observatory API", version="0.1.0", lifespan=lifespan)
    app.state.session_factory = SessionFactory
    app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_methods=["GET", "POST", "PUT"], allow_headers=["Content-Type"])

    @app.get("/api/health")
    def health():
        return {"status": "ok", "provider": "offline"}

    @app.get("/api/models")
    def models():
        return MODELS

    @app.get("/api/overview", response_model=OverviewOut)
    def overview(db: Session = Depends(get_db)):
        rows = list(db.scalars(select(Run).order_by(Run.created_at.desc())))
        if not rows:
            return {"total_runs": 0, "avg_latency_ms": 0, "total_tokens": 0, "estimated_cost": 0, "daily": [], "by_model": [], "recent": [], "simulated_runs": 0}
        today = datetime.now(timezone.utc).date()
        daily = []
        for delta in range(13, -1, -1):
            day = today - timedelta(days=delta)
            subset = [r for r in rows if r.created_at.date() == day]
            daily.append({"date": day.isoformat(), "runs": len(subset), "latency": round(sum(r.latency_ms for r in subset) / len(subset)) if subset else 0, "cost": round(sum(r.estimated_cost for r in subset), 5)})
        by_model = []
        for model in MODELS:
            subset = [r for r in rows if r.model_id == model["id"]]
            if subset:
                by_model.append({"model_id": model["id"], "name": model["name"], "runs": len(subset), "avg_latency_ms": round(sum(r.latency_ms for r in subset) / len(subset)), "tokens": sum(r.input_tokens + r.output_tokens for r in subset), "estimated_cost": round(sum(r.estimated_cost for r in subset), 5)})
        return {"total_runs": len(rows), "avg_latency_ms": round(sum(r.latency_ms for r in rows) / len(rows)), "total_tokens": sum(r.input_tokens + r.output_tokens for r in rows), "estimated_cost": round(sum(r.estimated_cost for r in rows), 5), "daily": daily, "by_model": by_model, "recent": [run_out(r) for r in rows[:6]], "simulated_runs": sum(r.source == "simulated" for r in rows)}

    @app.get("/api/runs", response_model=list[RunOut])
    def list_runs(q: str = Query(default="", max_length=120), model_id: str = Query(default="", max_length=80), limit: int = Query(default=100, ge=1, le=500), db: Session = Depends(get_db)):
        stmt = select(Run).order_by(Run.created_at.desc()).limit(limit)
        if model_id:
            stmt = stmt.where(Run.model_id == model_id)
        if q:
            escaped = q.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            needle = f"%{escaped}%"
            stmt = stmt.where(
                Run.prompt.ilike(needle, escape="\\")
                | Run.response.ilike(needle, escape="\\")
            )
        return [run_out(r) for r in db.scalars(stmt)]

    @app.get("/api/runs/{run_id}", response_model=RunOut)
    def get_run(run_id: int, db: Session = Depends(get_db)):
        row = db.get(Run, run_id)
        if not row:
            raise HTTPException(404, "Run not found")
        return run_out(row)

    @app.post("/api/runs", response_model=RunOut, status_code=201)
    def create_run(payload: RunCreate, db: Session = Depends(get_db)):
        model = next((m for m in MODELS if m["id"] == payload.model_id), None)
        if not model:
            raise HTTPException(422, "Choose a configured offline model")
        result = run_offline(model["id"], payload.prompt)
        exact, coverage, similarity = score_response(result["response"], payload.expected, payload.required_terms)
        row = Run(
            model_id=model["id"], model_name=model["name"], prompt=payload.prompt,
            response=result["response"], expected=payload.expected,
            required_terms="\n".join(payload.required_terms), latency_ms=result["latency_ms"],
            input_tokens=result["input_tokens"], output_tokens=result["output_tokens"],
            estimated_cost=cost_for(db, model["id"], result["input_tokens"], result["output_tokens"]),
            exact_match=exact, term_coverage=coverage, text_similarity=similarity,
            source="offline", status="succeeded", created_at=datetime.now(timezone.utc).replace(tzinfo=None),
        )
        db.add(row); db.commit(); db.refresh(row)
        return run_out(row)

    @app.post("/api/compare", response_model=list[RunOut])
    def compare(run_ids: list[int], db: Session = Depends(get_db)):
        if len(run_ids) < 2 or len(run_ids) > 4 or len(set(run_ids)) != len(run_ids):
            raise HTTPException(422, "Select two to four different runs")
        rows = list(db.scalars(select(Run).where(Run.id.in_(run_ids))))
        ordered = {r.id: r for r in rows}
        if len(rows) != len(run_ids):
            raise HTTPException(404, "One or more runs were not found")
        return [run_out(ordered[i]) for i in run_ids]

    @app.get("/api/pricing", response_model=list[PricingOut])
    def pricing(db: Session = Depends(get_db)):
        return [get_pricing(db, model["id"]) for model in MODELS]

    @app.put("/api/pricing", response_model=PricingOut)
    def update_pricing(payload: PricingUpdate, db: Session = Depends(get_db)):
        model = next((m for m in MODELS if m["id"] == payload.model_id), None)
        if not model:
            raise HTTPException(404, "Unknown model")
        row = get_pricing(db, payload.model_id)
        row.input_per_million = payload.input_per_million
        row.output_per_million = payload.output_per_million
        row.is_demo_rate = False
        db.commit(); db.refresh(row)
        return row

    @app.get("/api/export/{format}")
    def export_runs(format: str, db: Session = Depends(get_db)):
        rows = list(db.scalars(select(Run).order_by(Run.created_at.desc())))
        if format == "json":
            return [run_out(r) for r in rows]
        if format != "csv":
            raise HTTPException(404, "Choose csv or json")
        def safe_cell(value):
            text = str(value if value is not None else "")
            return "'" + text if text.startswith(("=", "+", "-", "@", "\t", "\r")) else text
        buffer = io.StringIO(newline="")
        writer = csv.writer(buffer)
        writer.writerow(["id", "model", "prompt", "response", "latency_ms", "input_tokens", "output_tokens", "estimated_cost", "source", "created_at"])
        for r in rows:
            writer.writerow([safe_cell(v) for v in [r.id, r.model_name, r.prompt, r.response, r.latency_ms, r.input_tokens, r.output_tokens, f"{r.estimated_cost:.6f}", r.source, r.created_at.isoformat()]])
        return StreamingResponse(iter([buffer.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=llm-observatory-runs.csv"})

    app.dependency_overrides[default_get_db] = get_db
    return app

app = create_app()
