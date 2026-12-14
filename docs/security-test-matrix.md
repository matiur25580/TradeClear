# TradeClear security test matrix

This matrix records the HTTP-level automated evidence added in this change and identifies assurance gaps. An untested control is not a confirmed vulnerability.

## Automated coverage in this change

| Shipment workflow concurrency | MongoDB replica-set integration tests cover competing shipment transitions, closeout racing with child-record creation, transactional milestone audit and rejection of child records after closeout | Requires replica-set transactions; not a test of external customs or regulatory release |

| Area | Evidence | Remaining boundary |
|---|---|---|
| HTTP foundation | Liveness, stable 404, platform metadata, security headers, registration validation | No active MongoDB readiness or full CORS/body-size matrix |
| Authentication | Anonymous requests rejected for all 20 protected route/method combinations; malformed bearer token rejected | No DB-backed token expiry, revoked user or membership lifecycle tests |
| Tenant context | Validly signed token without organization header returns ORGANIZATION_REQUIRED; forged organization header without token cannot authenticate | No two-tenant database isolation test in this change |
| Shipment transition audit | Unit coverage verifies audit metadata preserves the actual previous status for forward, closeout and cancellation transitions | Database-backed persistence and concurrent transition behavior remain outside this unit test |\n| Assurance surface | Audit CSV and evidence-register routes included in protected-route matrix; unit tests cover formula-leading values, whitespace/control prefixes and CSV quote escaping | Database-backed export filter and evidence linkage tests remain outstanding |

## P0 — required before production

- MongoDB-backed two-organization isolation tests for parties, products, shipments, milestones, documents, reviews, analytics, audit exports and evidence registers.
- Cross-tenant child-resource tests: shipment milestone/document/review IDs must belong to the selected tenant and parent shipment.
- Full RBAC matrix for owner/admin/trade_manager/operator/reviewer/viewer, including read-only viewer and reviewer decision/document-review boundaries.
- Token expiry/tampering, secret rotation, disabled-user and membership removal/downgrade tests.
- Refresh rotation/reuse, replay, expiry, logout revocation and concurrent refresh race tests.
- Registration multi-document provisioning rollback/atomicity and audit-write failure behavior.
- Expanded integration coverage now verifies shipment transition races, closeout-versus-child-create serialization, milestone audit persistence and closed-shipment child-write rejection. Further tenant isolation and exhaustive child-transition matrix coverage remain required.
- Security/privacy threat model for controlled technical data, commercial invoices and sensitive trade records before real data is accepted.

## P1 — workflow and data integrity

- Party/product validation, uniqueness, country codes, search query bounds and pagination boundaries.
- Shipment party membership checks, direction/country validation and duplicate reference conflict behavior.
- Milestone date/status/note validation and tenant-bound shipment linkage.
- Document kind, opaque storage reference, checksum format, review transitions and reviewer attribution.
- Review category/status/decision note validation, role restrictions and decision lifecycle.
- Analytics date-window validation, maximum 90-day range and organization scoping.
- Audit export date/action/resource filters, 5,000-row cap, and metadata redaction; formula-injection escaping now has direct unit coverage for formula prefixes, leading whitespace/control characters and quote escaping.
- Evidence register parent/child tenant linkage, audit-event association, bounded result size and no document-content exposure.
- Audit actor/tenant attribution, log redaction, malformed IDs/JSON and 32 KiB request body limit.

## P2 — operational hardening

- Secure HttpOnly/SameSite cookie sessions, CSRF defenses, MFA/SSO, invitations and account recovery.
- Live dependency readiness probe, rate limiting, credential-stuffing defenses and security alerting.
- Secure object storage with encryption, least-privilege access, malware scanning, checksum verification and retention controls.
- Tamper-evident/WORM audit retention, managed secret rotation, backup/restore and disaster recovery.
- Independent penetration testing, dependency/container scanning and periodic compliance/legal review.

## Validation

CI runs `npm install`, `npm run typecheck`, `npm test`, `npm audit --omit=dev --audit-level=high` and `npm run build`. Evidence applies only to the exact PR head SHA. No deployment or regulatory certification is implied.
