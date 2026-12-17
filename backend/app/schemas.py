from datetime import datetime
from pydantic import BaseModel, Field, field_validator

class RunCreate(BaseModel):
    model_id: str = Field(min_length=1, max_length=80)
    prompt: str = Field(min_length=1, max_length=12000)
    expected: str = Field(default="", max_length=12000)
    required_terms: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("required_terms")
    @classmethod
    def clean_terms(cls, values):
        return [term.strip()[:120] for term in values if term.strip()][:20]

class RunOut(BaseModel):
    id: int
    model_id: str
    model_name: str
    prompt: str
    response: str
    expected: str
    required_terms: list[str]
    latency_ms: int
    input_tokens: int
    output_tokens: int
    estimated_cost: float
    exact_match: float | None
    term_coverage: float | None
    text_similarity: float | None
    source: str
    status: str
    created_at: datetime

class PricingUpdate(BaseModel):
    model_id: str
    input_per_million: float = Field(ge=0, le=100000)
    output_per_million: float = Field(ge=0, le=100000)

class PricingOut(BaseModel):
    model_id: str
    model_name: str
    input_per_million: float
    output_per_million: float
    is_demo_rate: bool

class OverviewOut(BaseModel):
    total_runs: int
    avg_latency_ms: int
    total_tokens: int
    estimated_cost: float
    daily: list[dict]
    by_model: list[dict]
    recent: list[RunOut]
    simulated_runs: int
