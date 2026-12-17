"""Deterministic, network-free provider used by the demo and test suite."""
from hashlib import sha256

MODELS = [
    {"id": "sable-small", "name": "Sable Small", "family": "Local simulation", "description": "Fast responses for short tasks"},
    {"id": "sable-medium", "name": "Sable Medium", "family": "Local simulation", "description": "Balanced response length"},
    {"id": "sable-large", "name": "Sable Large", "family": "Local simulation", "description": "Longer, more detailed responses"},
]
DEFAULT_RATES = {
    "sable-small": (0.18, 0.72),
    "sable-medium": (0.65, 2.40),
    "sable-large": (1.50, 6.00),
}

def fingerprint(value: str) -> int:
    return int.from_bytes(sha256(value.encode("utf-8")).digest()[:4], "big")

def run_offline(model_id: str, prompt: str) -> dict:
    """Return reproducible illustrative timings and a transparent mock answer."""
    model_index = next(i for i, model in enumerate(MODELS) if model["id"] == model_id)
    digest = fingerprint(f"{model_id}:{prompt}")
    input_tokens = max(1, len(prompt.encode("utf-8")) // 4)
    output_tokens = [48, 76, 112][model_index] + digest % 33
    latency_ms = [280, 540, 920][model_index] + digest % [310, 480, 760][model_index]
    topic = " ".join(prompt.strip().split())[:220]
    response = (
        f"Offline simulation ({MODELS[model_index]['name']}): this deterministic demo response "
        f"was generated locally for the prompt, “{topic}”. No external model was called."
    )
    return {"response": response, "input_tokens": input_tokens, "output_tokens": output_tokens, "latency_ms": latency_ms}
