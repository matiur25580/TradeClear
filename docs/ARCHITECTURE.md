# TradeClear architecture — Milestone 1

## Structure
- `apps/web`: React + TypeScript + Vite operator-facing foundation shell.
- `apps/api`: Express 5 + TypeScript HTTP API, Mongoose connection bootstrap and platform health endpoints.
- MongoDB: document persistence boundary; no trade-domain collections are introduced in this milestone.

## Runtime flow
Browser -> explicit-origin CORS + Helmet -> bounded Express JSON parser -> versioned API routes -> future domain services -> MongoDB. Startup validates environment configuration before binding the HTTP listener and establishes the database connection first.

## Planned domain boundaries
Future milestones may introduce organizations and memberships, trade parties, product master/classification references, shipments, customs-document metadata, review cases, decisions and audit events. Product classification, restricted-party screening, origin, tariff and export-control outcomes must preserve jurisdiction, source, version, effective date and reviewer provenance. No rules engine or legal determination is implemented in this foundation.
