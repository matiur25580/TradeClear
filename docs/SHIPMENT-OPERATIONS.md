# Shipment visibility, readiness and operational assurance

## Scope
Milestone 3 adds operational controls and descriptive visibility over tenant-scoped shipment records. It does not make tariff, origin, sanctions, export-control, customs or legal determinations.

## Shipment lifecycle
Shipment status transitions are forward-only: draft → planned → in_transit → arrived → closed. Cancellation is allowed only from draft or planned. Closeout is blocked until every recorded milestone is completed, every referenced document is accepted and every review case is resolved as cleared or rejected. This is an internal workflow gate, not a regulatory or customs release condition.

## Milestone lifecycle
Milestones move pending → in_progress → completed, with delayed available from pending or in_progress and a delayed milestone allowed to return to in_progress. Completed milestones are terminal. Every transition requires an operational note and emits an audit event.

## Document review
Referenced documents can move referenced → under_review → accepted/rejected. Rejected documents may return to under_review. Review decisions require owner/admin/reviewer roles, a decision note and reviewer attribution. Document records remain metadata and opaque storage references only; no document bytes are stored or served.

## APIs
- GET /api/v1/analytics/overview?from=&to= — descriptive aggregates for a maximum 90-day window.
- GET /api/v1/shipments/:id/timeline — tenant-scoped shipment, milestone, document and review records.
- GET /api/v1/shipments/:id/readiness — counts and operational closeout eligibility; no composite compliance score.
- PATCH /api/v1/shipments/:id/status — guarded shipment lifecycle transition with note.
- PATCH /api/v1/shipments/:id/milestones/:milestoneId — guarded milestone transition with note.
- PATCH /api/v1/shipments/:id/documents/:documentId/review — reviewer-attributed document review.

All routes require active tenant membership. Every resource is looked up with the authenticated organization ID and linked shipment. The analytics endpoint groups stored operational records; it does not infer risk, legal status, duty or regulatory compliance.

## Limitations
Closeout checks only the milestones, documents and review cases recorded in TradeClear. The application does not define legally required document sets, verify document authenticity, inspect external storage permissions, validate classification or certify shipment readiness. Use synthetic information only.


## Concurrent workflow integrity
Shipment lifecycle changes, milestone transitions, document review, review decisions and creation of closeout-relevant child records are serialized through a parent shipment workflow revision. State changes and their audit events are committed in one MongoDB transaction. Closeout rechecks milestones, document reviews and review cases in the transaction; child writes are rejected once a shipment is closed or cancelled. Configure MongoDB as a replica set or sharded cluster before using these workflows.
