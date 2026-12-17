# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers evaluating prompts and model configurations on their own machines.

## Product Purpose

LLM Observatory records prompt experiments and makes their latency, token estimates, costs, and simple text checks easy to inspect and compare. Success means a developer can repeat an offline run, understand its provenance, and retrieve or export saved results.

## Positioning

A local-first evaluation workspace with a deterministic offline simulator and SQLite persistence. It is useful without provider credentials and makes simulated data visibly distinct from real provider measurements.

## Operating Context

Developers enter a prompt in the local browser app, inspect the saved response and usage estimates, search or compare historical runs, adjust illustrative rates, and export results. The app runs against a local FastAPI service and SQLite file.

## Capabilities and Constraints

- The MVP includes overview trends, offline prompt runs, history, search and model filtering, run details, comparisons, CSV/JSON export, editable local rates, and exact-match, required-term, and basic text-similarity checks.
- There is no real provider integration, paid API call, hosted service, authentication, or multi-user support.
- Offline responses are deterministic illustrations. Token counts are rough estimates, rates are illustrative, costs are not provider billing, and text checks do not establish factual correctness.
- Prompts and responses persist locally for history and comparison; they are not written to application logs.

## Brand Commitments

The product name is LLM Observatory. Interface and project documentation use English. The local simulator must be clearly distinguished from real model output.

## Evidence on Hand

Seeded records and deterministic offline responses are synthetic. There are no provider benchmarks, customer results, testimonials, or real billing figures to publish.

## Product Principles

- Make provenance and estimate limits visible where measurements appear.
- Keep the default workflow local and usable without credentials.
- Store runs so users can inspect, compare, and export actual saved records.
- Keep evaluation claims proportional to what the simple text checks measure.
