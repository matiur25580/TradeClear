# TradeClear

**International trade compliance operations workspace** for businesses coordinating cross-border shipments, product data, customs documentation, review workflows and traceable evidence.

## Milestone 1 — Enterprise foundation

- React 19 + TypeScript + Vite frontend shell.
- Node.js 22 + Express 5 + TypeScript API and Mongoose/MongoDB connection bootstrap.
- Zod environment validation and Pino structured logging with sensitive-field redaction.
- Helmet, explicit CORS, bounded JSON parser and stable error responses.
- Liveness, readiness and platform metadata endpoints.
- Vitest + Supertest API tests.
- Dockerfile, MongoDB Compose stack and GitHub Actions CI.
- Architecture, security and scope documentation.

## Local development

1. Copy `.env.example` to `.env` and configure values.
2. Run `npm install` (Node.js 22+ and npm 10+).
3. Start MongoDB locally.
4. Run `npm run dev` for the API and `npm run dev:web` for the frontend.
5. API liveness: `GET http://localhost:4000/health/live`; frontend: `http://localhost:5173`.

Alternatively, run `docker compose up --build` for MongoDB and API.

## Scope boundaries

This milestone is a foundation preview, not a functioning customs or trade-compliance decision system. Authentication, tenant membership, trade-party records, product classification, tariff calculations, denied-party screening, export-control checks, customs submissions, shipment execution, secure document storage and audit workflows are not implemented. No legal determinations, duty calculations, sanctions screening, regulatory certification or external integrations are claimed. Use synthetic information only.

See [Architecture](docs/ARCHITECTURE.md) and [Security](docs/SECURITY.md).
