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
