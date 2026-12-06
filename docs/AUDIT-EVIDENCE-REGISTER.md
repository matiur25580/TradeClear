# Audit export and shipment evidence register

## Purpose
Milestone 4 provides bounded, tenant-scoped audit export and a consolidated operational evidence register for a shipment. The register brings together existing operational records and their application audit events without copying or hosting underlying documents.

## API
- GET /api/v1/audit/export.csv?from=&to=&action=&resourceType=&limit= — owner/admin/trade_manager/reviewer only; maximum 5,000 rows and a 366-day date window.
- GET /api/v1/shipments/:id/evidence-register — owner/admin/trade_manager/reviewer only; returns a point-in-time JSON manifest of the shipment, exporter/importer references, milestones, document metadata, review cases and related audit events.

CSV fields are quoted and spreadsheet formula-leading values are prefixed to reduce CSV formula injection risk. The export includes actor IDs and event metadata, not user credentials or document contents.

## Evidence-register boundaries
The register is a convenience view over records already held by TradeClear. It does not verify document authenticity, storage-provider permissions, checksums, chain of custody outside the application or legal sufficiency. Audit events remain application-level records and are not tamper-proof. This output is not a customs filing, legal opinion, regulatory submission or compliance certification. Use synthetic information only.
