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

## API and security assurance
See [API reference](docs/API.md), [security test matrix](docs/security-test-matrix.md), [security controls](docs/SECURITY.md), [shipment operations](docs/SHIPMENT-OPERATIONS.md) and [audit/evidence register](docs/AUDIT-EVIDENCE-REGISTER.md).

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


---

## Enterprise project guide

### Product positioning
Trade compliance teams coordinate counterparty records, screening reviews, export classifications, licensing, due diligence, exceptions and audit traceability.

### Capability map
- Trade compliance command center
- Counterparty and entity registry
- Trade document intake
- Screening case workspace
- Sanctions and watchlist review
- Export control classification
- License and authorization tracker
- Exception and escalation queue
- Due diligence evidence index
- Transaction review workflow
- Regulatory reporting workspace
- Compliance audit trail

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![TradeClear — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Trade compliance command center** — A concept view showing the workflow context, operational signals and review priorities for trade compliance command center.
2. **Counterparty and entity registry** — A concept view showing the workflow context, operational signals and review priorities for counterparty and entity registry.
3. **Trade document intake** — A concept view showing the workflow context, operational signals and review priorities for trade document intake.
4. **Screening case workspace** — A concept view showing the workflow context, operational signals and review priorities for screening case workspace.
5. **Sanctions and watchlist review** — A concept view showing the workflow context, operational signals and review priorities for sanctions and watchlist review.
6. **Export control classification** — A concept view showing the workflow context, operational signals and review priorities for export control classification.
7. **License and authorization tracker** — A concept view showing the workflow context, operational signals and review priorities for license and authorization tracker.
8. **Exception and escalation queue** — A concept view showing the workflow context, operational signals and review priorities for exception and escalation queue.
9. **Due diligence evidence index** — A concept view showing the workflow context, operational signals and review priorities for due diligence evidence index.
10. **Transaction review workflow** — A concept view showing the workflow context, operational signals and review priorities for transaction review workflow.
11. **Regulatory reporting workspace** — A concept view showing the workflow context, operational signals and review priorities for regulatory reporting workspace.
12. **Compliance audit trail** — A concept view showing the workflow context, operational signals and review priorities for compliance audit trail.
