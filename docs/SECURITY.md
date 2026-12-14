# Security and data handling

## Implemented
- Scrypt password hashing with random per-password salt.
- HMAC-SHA256 access tokens with 15-minute expiry.
- Refresh token values stored as SHA-256 hashes, single-use rotation and revocation.
- Active membership checked server-side on every tenant request; caller-supplied organization context cannot grant access.
- Role-gated write and review endpoints.
- Organization-scoped MongoDB filters and unique indexes.
- Zod request validation, bounded JSON body, Helmet, exact-origin CORS and stable errors.
- Pino redaction for authorization, passwords, tokens and selected trade-document fields.

## Known limitations
Browser tokens are stored in localStorage for this prototype; production should use Secure HttpOnly SameSite cookies and CSRF defenses. No MFA, SSO, rate limiting, password reset, invitations, session/device management or independent security assessment is included. Organization registration uses compensating cleanup, not a MongoDB transaction. Audit events are append-oriented by application convention, not tamper-proof. Document records contain references only; no secure binary upload, encryption-at-rest integration, malware scanning, retention controls or access-controlled object store is implemented.

Do not put real commercial invoices, customs declarations, controlled technical data, personal data or sensitive shipment information in this prototype. Use synthetic data only.

## Milestone 3 operational controls
- Analytics and timeline/readiness endpoints require an active authenticated tenant context and filter every collection by organization.
- Shipment closeout, milestone changes and document review use explicit transition allow-lists and tenant-bound parent/child checks.
- Document review is restricted to owner/admin/reviewer roles and records reviewer identity, timestamp and decision note.
- Shipment closeout is blocked while recorded milestones are incomplete, recorded documents are not accepted or review cases remain unresolved.
- Operational records and checks do not verify legal requirements, document authenticity, external object-store permissions or regulatory release.

## Milestone 4 audit/evidence controls
- Audit CSV export and shipment evidence-register generation require owner/admin/trade_manager/reviewer roles and active tenant context.
- Export queries are organization-scoped and bounded; CSV cells are quoted and formula-leading values are prefixed.
- Evidence-register queries verify the shipment and every linked child record against the authenticated organization.
- Exports contain operational metadata and actor IDs only; they do not include file bytes, credentials or access tokens.
- Audit records are not tamper-proof and the evidence register is not legal evidence certification.


## API security assurance

See [security test matrix](security-test-matrix.md) for route-level automated evidence and prioritized P0/P1/P2 assurance gaps.


## Transactional shipment workflow integrity
- Shipment lifecycle transitions use an optimistic workflow revision and conditional state update inside a MongoDB transaction. The corresponding audit event commits in the same transaction.
- Milestone, document-review and review-case transitions increment the parent shipment revision, enforce the current child state, and persist the audit event transactionally.
- New milestones, document references and review cases use the same parent revision guard and cannot be added to closed or cancelled shipments.
- Closeout checks recorded child workflows and conditionally closes the shipment using the same revision guard. Competing child writes and closeout therefore serialize instead of allowing a late incomplete record after close.
- These workflows require MongoDB replica-set or sharded-cluster transaction support.
