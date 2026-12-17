# Product brief

> Assumptions are limited to the user-provided assignment. The first release is a local demo because no paid provider credentials or hosted service were requested.

## Product truth

LLM Observatory is an open-source, local-first workspace for inspecting LLM prompt experiments. It helps an individual developer understand latency, token usage, estimated cost, and simple response checks across saved runs.

## Audience and job

- **Audience:** developers evaluating prompts and model configurations.
- **Job:** run, inspect, search, and compare saved prompt responses with their measurements.
- **Success:** runs and editable demo rates persist locally; their origin and estimate limits stay visible; no paid provider is called by default.

## Scope

The MVP includes a dashboard, offline playground, saved history, run comparison, CSV/JSON export, editable local rates, and exact-match/term-coverage/text-similarity checks. It uses deterministic simulated model profiles and SQLite. It does not claim factual evaluation or real provider benchmarks.

## Constraints

- Dark-first technical interface with neutral surfaces and one citrine accent.
- No automatic paid model calls, hosted dependencies, API keys, authentication, or multi-user service.
- Prompts are stored locally for run history and comparisons, not written to application logs.
