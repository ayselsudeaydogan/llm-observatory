# LLM Observatory

A local-first workspace for evaluating prompt runs and inspecting latency, token usage, estimated cost, and text checks. The default provider is a deterministic offline simulator. Nothing calls a paid model API.

Maintained by [Aysel Sude Aydoğan](https://github.com/ayselsudeaydogan).

Seeded and offline measurements are illustrative, not provider benchmarks or billing data.

## What it does

- Summarizes saved runs with latency and cost trends, token totals, model activity, and recent prompts.
- Runs prompts against three deterministic offline model profiles and stores responses in SQLite.
- Scores exact match, required-term coverage, and basic text similarity when an expected response is supplied. These checks do not measure factual correctness.
- Searches and filters run history, opens saved run details, and compares two to four stored responses.
- Exports history to CSV or JSON. CSV text is escaped against formula injection.
- Lets you edit local input/output rates for future cost estimates. Seeded records retain their original estimate.

## Stack

- **Web:** React, TypeScript, Vite, Tailwind CSS, Recharts.
- **API and storage:** FastAPI, Pydantic, SQLAlchemy, SQLite.
- **Checks:** Pytest and Vitest. IBM Plex Sans and Mono are self-hosted under their included Open Font Licenses.

## Screenshots

Captured from the running app in Safari.

<table>
  <tr>
    <td width="50%"><a href="docs/screenshots/overview.png"><img src="docs/screenshots/overview.png" alt="Overview dashboard with latency and cost charts" width="100%"></a><br><sub>Overview</sub></td>
    <td width="50%"><a href="docs/screenshots/playground-results.png"><img src="docs/screenshots/playground-results.png" alt="Playground with a saved evaluation result" width="100%"></a><br><sub>Playground</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="docs/screenshots/comparison.png"><img src="docs/screenshots/comparison.png" alt="Side-by-side run comparison" width="100%"></a><br><sub>Comparison</sub></td>
    <td width="50%"><a href="docs/screenshots/history.png"><img src="docs/screenshots/history.png" alt="Run history table" width="100%"></a><br><sub>History</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="docs/screenshots/cost-rates.png"><img src="docs/screenshots/cost-rates.png" alt="Editable cost rate assumptions" width="100%"></a><br><sub>Cost rates</sub></td>
    <td></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
  UI[React + TypeScript + Vite] -->|same-origin /api proxy| API[FastAPI]
  API --> PROVIDER[Deterministic offline provider]
  API --> ORM[SQLAlchemy]
  ORM --> DB[(Local SQLite file)]
```

The browser UI uses typed API helpers. The API validates requests with Pydantic. SQLAlchemy owns run and rate persistence. The simulated provider uses deterministic prompt/model-derived output and latency; it performs no network calls. The SQLite database is created at `backend/observatory.db` on first run and is ignored by Git.

## Requirements

- Python 3.10 or newer
- Node.js 20.19 or newer and npm

## Run locally

In the repository root:

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
cd frontend && npm install
```

Start the API in one terminal:

```bash
cd backend
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Start the web app in a second terminal:

```bash
cd frontend
npm run dev
```

Open <http://127.0.0.1:5173>. The Vite development server proxies `/api` requests to the local FastAPI server. First startup seeds 28 clearly labelled simulated runs. No account, API key, hosted service, or external model access is required.

## Development checks

```bash
cd backend && .venv/bin/python -m pytest -q
cd frontend && npm test
cd frontend && npm run typecheck
cd frontend && npm run build
```

The API also exposes `/api/health` for a local status check.

## Cost estimates and optional providers

The demo rates are editable under **Cost rates** and are illustrative USD assumptions per million tokens. Token counts for offline prompts are rough character-based estimates. Estimates are not provider billing data.

Real provider support is not implemented in this MVP. The `.env.example` file records the offline default only. The app does not read or transmit API keys, and it will not call a paid service automatically.

## Security and limitations

- Data stays in the local SQLite file. The app is single-user and has no authentication, encryption-at-rest, multi-tenant isolation, backup, or remote deployment layer.
- Prompts and responses are stored locally to support history and comparison. They are not written to application logs.
- Inputs have size and range validation. The offline provider does not execute user input.
- Exports escape formula-like cell values for spreadsheet safety.
- Synthetic seed records and deterministic mock responses must not be presented as real model results.

This is a local-first MVP, not a production multi-tenant observability service.

## Roadmap

- Explicitly configured provider adapters with request timeouts and clear cost/measurement provenance.
- Importing evaluation datasets and repeatable batch experiments.
- More evaluation functions with documented limits.
- Optional light theme and browser end-to-end coverage.

## License

MIT. See [LICENSE](LICENSE).
