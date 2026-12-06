# TradeClear architecture — Milestone 2

## Tenant identity
Users authenticate with scrypt password hashes and per-password salts. A short-lived HMAC-SHA256 access token identifies the user. Opaque refresh tokens are stored only as SHA-256 hashes, expire through MongoDB TTL and rotate via a single conditional update. Organization context is selected in a request header but every request rechecks an active membership before deriving the tenant scope.

## Domain modules
- Trade parties: exporter, importer, broker, carrier, supplier and consignee records.
- Product master: SKU, country of origin and user-supplied classification references/source metadata.
- Shipments: import/export direction, country pair, tenant-scoped parties and lifecycle status.
- Milestones: shipment-specific planned/actual progress metadata.
- Document references: document type, filename, storage reference, checksum and review status; no binary content is stored.
- Review cases: human workflow for classification, export-control, documentation and counterparty questions.
- Audit events: organization-scoped application event records.

All list operations are tenant-filtered and paginated. Unique party reference, SKU and shipment reference values are organization-scoped.

## Non-goals
No tariff engine, HS classification engine, denied-party list matching, sanctions screening, export-control rules engine, customs submission, carrier integration or legal determination exists. User-supplied classification fields are references only and do not assert correctness.

## Shipment operations intelligence — Milestone 3
- The analytics endpoint aggregates tenant-scoped shipments, shipment milestones, document references and human review cases over a validated maximum 90-day window.
- Shipment timeline and readiness views join records only after validating the shipment belongs to the authenticated organization.
- Shipment, milestone and document review lifecycles use explicit forward-only transitions and audit events.
- Operational closeout requires all recorded milestones completed, all recorded documents accepted and all review cases resolved as cleared or rejected.
- The closeout gate is an internal process control, not customs release, legal clearance or a compliance determination.

## Audit and evidence assurance — Milestone 4
- The audit CSV export is tenant-filtered, role-gated and bounded to 5,000 events and a maximum 366-day window.
- The shipment evidence register validates the shipment in the active tenant before collecting linked party, milestone, document, review and audit records.
- The register is a point-in-time metadata projection; it does not fetch external storage objects or alter the source records.
