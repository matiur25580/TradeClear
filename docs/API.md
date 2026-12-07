# TradeClear API reference — Milestone 4

Base path: `/api/v1`. JSON request/response bodies except the audit CSV export. The API supports tenant-scoped trade operations and human-reviewed workflow records; it does not make customs, sanctions, tariff, export-control or legal determinations.

## Authentication and organization context

Public routes:
- `POST /auth/register`: body `organizationName`, `displayName`, `email`, `password` (12–128 characters); creates user, organization, owner membership and session.
- `POST /auth/login`: body `email`, `password`; returns access/refresh tokens and active organizations.
- `POST /auth/refresh`: body `refreshToken`; revokes the current refresh session and issues a replacement pair.
- `POST /auth/logout`: body `refreshToken`; revokes matching active session and returns 204.

Protected routes require both `Authorization: Bearer <accessToken>` and `X-Organization-Id: <organizationId>`. The API verifies active membership for that user and derives role from the membership; the header alone grants no access. Roles: `owner`, `admin`, `trade_manager`, `operator`, `reviewer`, `viewer`.

Passwords use scrypt with random salts. Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Refresh tokens are opaque random values stored only as SHA-256 hashes and expire after 30 days. Set a unique `ACCESS_TOKEN_SECRET` of at least 32 characters through environment configuration. Registration uses compensating cleanup rather than a MongoDB transaction.

## Health and platform

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Static readiness response; not an active database probe |
| GET | `/api/v1/platform` | Public | API version and implemented capability identifiers |

The server connects to MongoDB before listening. Readiness currently reports a static dependency note and should not be used as a live database health signal.

## Trade-party and product master data

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/parties?page=1&limit=20&q=` | Any active member | Active tenant parties, optionally searched by name; limit bounded to 100 |
| POST | `/parties` | owner, admin, trade_manager, operator | Creates party: name, role, two-letter countryCode, referenceCode, optional notes |
| GET | `/products?page=1&limit=20&q=` | Any active member | Tenant products, optionally searched by name/SKU |
| POST | `/products` | owner, admin, trade_manager, operator | Creates product with SKU, name, origin country and optional classification reference/jurisdiction/source metadata |

Classification metadata is user-supplied reference information, not an authoritative tariff classification or binding ruling.

## Shipment operations

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/shipments?page=1&limit=20` | Any active member | Tenant-scoped shipment register |
| POST | `/shipments` | owner, admin, trade_manager, operator | Creates shipment with reference, import/export direction, origin/destination country codes and active same-tenant exporter/importer IDs |
| POST | `/shipments/:id/milestones` | owner, admin, trade_manager, operator | Adds milestone with name, optional plannedAt and notes |
| POST | `/shipments/:id/documents` | owner, admin, trade_manager, operator | Adds document metadata: kind, fileName, opaque storageReference, optional SHA-256 checksum |
| PATCH | `/shipments/:id/status` | owner, admin, trade_manager, operator | Guarded shipment lifecycle transition; requires status and operational note; the audit event records the actual prior status, requested next status and note |
| PATCH | `/shipments/:id/milestones/:milestoneId` | owner, admin, trade_manager, operator | Guarded milestone transition; requires status and notes |

Shipment lifecycle: draft → planned → in_transit → arrived → closed; cancellation is allowed only from draft/planned. Closeout requires all recorded milestones completed, all recorded documents accepted and all review cases resolved as cleared/rejected. Milestones move pending → in_progress → completed, with delayed transitions permitted from pending/in_progress and delayed → in_progress. Completed is terminal. Transition rules are internal operational gates, not customs release criteria.

## Human-reviewed compliance workflow

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/reviews?page=1&limit=20` | Any active member | Tenant-scoped review cases |
| POST | `/shipments/:id/reviews` | owner, admin, trade_manager, reviewer | Creates review case with category (classification/export_control/documentation/counterparty), subject and optional source reference |
| PATCH | `/reviews/:id/decision` | owner, admin, reviewer | Records status (in_review/cleared/escalated/rejected), mandatory decisionNote and reviewer identity |

Review cases are workflow records and source references are descriptive. They are not sanctions screening, export-control determinations, customs declarations, legal advice or regulatory sign-off.

## Operations intelligence

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/analytics/overview?from=&to=` | Any active member | Descriptive status aggregates over a maximum 90-day date window |
| GET | `/shipments/:id/timeline` | Any active member | Tenant shipment with milestone, document and review timeline |
| GET | `/shipments/:id/readiness` | Any active member | Counts and operationalCloseoutEligible flag from recorded workflow data |

Analytics are descriptive aggregates of stored records; no risk score, duty calculation, regulatory status or inferred compliance decision is produced.

## Audit and evidence assurance

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/audit?page=1&limit=20` | owner, admin, trade_manager, reviewer | Tenant-scoped audit events |
| GET | `/audit/export.csv?from=&to=&action=&resourceType=&limit=` | owner, admin, trade_manager, reviewer | CSV export, default 90-day window, maximum 366-day range and 5,000 rows |
| GET | `/shipments/:id/evidence-register` | owner, admin, trade_manager, reviewer | Point-in-time manifest of shipment, parties, milestones, document metadata, review cases and related audit events |

CSV values are quoted and formula-leading cells are prefixed to reduce spreadsheet formula injection. Evidence register and exports contain metadata only, not document bytes. Audit events are append-oriented application records, not tamper-proof evidence. These outputs are not legal evidence certification or compliance certificates.

## Common HTTP behavior

- Validation errors: 422 `VALIDATION_ERROR`; invalid date windows: 422 `INVALID_DATE_RANGE`.
- Authentication: 401 `UNAUTHENTICATED` or `INVALID_TOKEN`; missing organization header: 400 `ORGANIZATION_REQUIRED`; inactive/non-member workspace: 403 `FORBIDDEN`.
- Missing route/resource: 404; unique index conflict: 409 `CONFLICT`; unexpected server error: generic 500 `INTERNAL_ERROR`.
- Collection responses generally use `items`, `page`, `limit`, `total`; individual routes return named resource fields.
- Helmet, configured-origin CORS, strict 32 KiB JSON body limit, Zod validation and disabled Express identification header are enabled.

## Explicit limitations

No secure binary document upload/store, malware scanning, storage authorization verification, encryption key management, external sanctions/watchlist integration, automated tariff classification, licensing decision engine, customs declaration filing, payment, carrier/broker integration, MFA/SSO, rate limiting, password recovery, invitations, session/device management, retention automation or tamper-proof audit storage is implemented. Browser tokens use localStorage in this prototype; production requires reviewed Secure/HttpOnly/SameSite cookie sessions and CSRF controls. Use synthetic data only; do not enter controlled technical data, real invoices, customs declarations or sensitive shipment information.
