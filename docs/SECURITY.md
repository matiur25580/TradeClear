# Security baseline and data handling

- Helmet security headers; Express identification header disabled.
- CORS is restricted to the configured exact origin.
- JSON request bodies are capped at 32 KB.
- Environment variables are validated with Zod before API startup.
- Pino redacts authorization, password, token and selected trade-document fields.
- Stable error envelopes avoid returning internal exception details.
- MongoDB startup uses a bounded server-selection timeout; SIGTERM/SIGINT close the server and database connection.

## Current limitations
This milestone has no authentication, authorization, tenant isolation, rate limiting, upload endpoint, encryption/key management, malware scanning, immutable audit, backup policy or external security assessment. Do not store real commercial invoices, customs declarations, controlled technical data, personal information or confidential shipment details. Use synthetic data only. TradeClear is not a customs broker, legal adviser or compliance certification product.
