from pathlib import Path
from fastapi.testclient import TestClient
from app.main import create_app


def make_client(tmp_path: Path):
    app = create_app(f"sqlite:///{tmp_path / 'test.db'}")
    return TestClient(app)


def test_offline_seed_and_overview_are_explicitly_simulated(tmp_path):
    with make_client(tmp_path) as client:
        response = client.get("/api/overview")
        assert response.status_code == 200
        data = response.json()
        assert data["total_runs"] == 28
        assert data["simulated_runs"] == 28
        assert len(data["daily"]) == 14
        assert all(run["source"] == "simulated" for run in data["recent"])


def test_run_persists_scores_and_compares(tmp_path):
    with make_client(tmp_path) as client:
        payload = {"model_id": "sable-small", "prompt": "Return the word observatory", "expected": "observatory", "required_terms": ["offline", "observatory"]}
        created = client.post("/api/runs", json=payload)
        assert created.status_code == 201
        run = created.json()
        assert run["source"] == "offline"
        assert run["input_tokens"] > 0 and run["estimated_cost"] >= 0
        assert run["exact_match"] in (0, 1)
        assert run["term_coverage"] is not None
        read = client.get(f"/api/runs/{run['id']}")
        assert read.status_code == 200 and read.json()["response"] == run["response"]
        another = client.post("/api/runs", json={**payload, "model_id": "sable-large"}).json()
        compared = client.post("/api/compare", json=[run["id"], another["id"]])
        assert [item["id"] for item in compared.json()] == [run["id"], another["id"]]


def test_pricing_updates_apply_to_new_estimates_and_export_is_safe(tmp_path):
    with make_client(tmp_path) as client:
        updated = client.put("/api/pricing", json={"model_id": "sable-small", "input_per_million": 10, "output_per_million": 20})
        assert updated.status_code == 200 and updated.json()["is_demo_rate"] is False
        run = client.post("/api/runs", json={"model_id": "sable-small", "prompt": "=1+1"}).json()
        assert run["estimated_cost"] > 0
        csv = client.get("/api/export/csv").text
        assert "'=1+1" in csv
        assert client.get("/api/export/json").status_code == 200
        assert client.get("/api/export/xml").status_code == 404


def test_input_validation_and_search(tmp_path):
    with make_client(tmp_path) as client:
        assert client.post("/api/runs", json={"model_id": "not-real", "prompt": "hello"}).status_code == 422
        assert client.get("/api/runs?q=incident").json()
        assert client.post("/api/compare", json=[1]).status_code == 422


def test_search_treats_sql_wildcards_as_literal_text(tmp_path):
    with make_client(tmp_path) as client:
        created = client.post("/api/runs", json={"model_id": "sable-small", "prompt": "literal 100%_sure"}).json()
        results = client.get("/api/runs", params={"q": "%_"}).json()
        assert [row["id"] for row in results] == [created["id"]]
