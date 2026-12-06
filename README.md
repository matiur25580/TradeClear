# TradeClear

International trade compliance operations workspace for coordinating trade parties, product master data, cross-border shipments, document references and human-reviewed compliance workflows.

## Milestone 1 — Enterprise foundation
React 19 + TypeScript + Vite, Express 5 + TypeScript, MongoDB/Mongoose, validated environment, Pino redaction, API security baseline, tests, Docker, CI and documentation.

## Milestone 2 — Tenant trade operations
- Organization registration/login, scrypt password hashing, 15-minute HMAC access tokens and hashed refresh sessions with single-use rotation/revocation.
- Organization membership verified server-side; selected organization header is never trusted without an active membership check.
- RBAC roles: owner, admin, trade_manager, operator, reviewer and viewer.
- Tenant-scoped trade-party directory and product master records with classification reference metadata.
- Tenant-scoped shipment register, milestones and document metadata references.
- Human review cases for classification, export control, documentation and counterparty topics; reviewer decisions and source-reference fields.
- Append-oriented organization audit events, pagination, validation and a React operator workspace.

## Local development
Copy .env.example to .env, set a unique ACCESS_TOKEN_SECRET (32+ characters), run npm install, start MongoDB, then npm run dev and npm run dev:web. API: http://localhost:4000; web: http://localhost:5173.

## Security and legal scope boundaries
Prototype tokens are returned to the browser and stored in localStorage; production should use Secure HttpOnly SameSite cookies and CSRF protection. No MFA, SSO, rate limiting, password recovery or invitation workflow is included. Organization provisioning uses compensating cleanup, not a database transaction. Audit events are append-oriented by application convention, not tamper-proof. Document records contain metadata/storage references only; no binary upload, malware scanning, encryption key management or secure document store is implemented. Classification references are user-supplied records, not tariff determinations. Review cases are workflow records, not sanctions screening, export-control determinations, customs declarations, legal advice or regulatory sign-off. Use synthetic data only; never enter controlled technical data, real commercial invoices or sensitive shipment records.

## Milestone 3 — Shipment visibility & operational assurance
- Descriptive 90-day shipment, milestone, document and review analytics.
- Shipment timeline and readiness snapshot based on recorded operational data.
- Guarded shipment lifecycle: draft → planned → in transit → arrived → closed; cancellation only before transit.
- Milestone progress transitions with required operational notes.
- Reviewer-attributed document acceptance/rejection workflow.
- Closeout blocked until recorded milestones, document reviews and review cases satisfy the internal workflow gates.
- React operations intelligence workspace; no automated customs or legal decisions.

## Milestone 4 — Audit & evidence assurance
- Bounded tenant-scoped audit CSV export with date/action/resource filters and spreadsheet formula-injection mitigation.
- Consolidated shipment evidence register combining party references, milestones, document metadata, review cases and related application audit events.
- React audit/evidence workspace for operators and reviewers.
- No document contents are exported or hosted; the register is not tamper-proof or a legal/compliance certificate.
