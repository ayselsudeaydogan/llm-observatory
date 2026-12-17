# Project principles

- Keep the product local-first; the default provider is deterministic and offline.
- Mark seeded and mock measurements as simulated. Costs are estimates based on editable demo rates.
- Keep API, persistence, provider, and UI concerns separate; favor small typed modules over framework layers.
- Never log prompts, keys, or sensitive data. External model calls require an explicit future opt-in.
- Validate inputs, protect exports from spreadsheet formulas, and make every visible control usable.
- Use semantic controls, keyboard focus, responsive layouts, and clear empty, loading, and error states.
- Follow `PROJECT_SPEC.md`; do not add paid services, cloud infrastructure, or unrelated features.
