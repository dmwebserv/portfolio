# Studio + Ops: first integration boundary

Status: Today/Business UI groundwork implemented (see studio-operating-workflow.md); Care endpoint/UI is implemented behind a disabled-by-default owner-authenticated connection; see care-connection.md. No live source access configured or Ops jobs moved.

## Outcome
One Studio entry point for routine work; no duplicate customer entry. Today / Work / Care / Business is a proposed information architecture, not four new systems.

## First slice
1. Inventory Ops job outputs, schedules, credentials, current destinations and history. Establish authorised private storage before mirroring reports.
2. Define stable customer/site IDs. Keep enrolment, complimentary/paid service, contract value and payments separate.
3. Add read-only Care summaries (site, latest check, freshness, finding, report review status) through owner-authenticated APIs. Never bundle private reports/keys in public JavaScript.
4. Surface genuine actions on Today. Record dismissal/resolution separately from merely hiding an alert. Preserve underlying evidence.
5. Verify access denial, stale/missing inputs, free-vs-paid metrics, responsive UI and rollback with mocked data before enabling production reads.

Only then consider moving scheduled jobs or retiring the old dashboard. Keep jobs working during transition; cross-repository source migration needs an approved working context for each repository. No browser GitHub token, live report emails, automatic repair, rewritten mail workflow or broad new CRM in this slice.

## Deferred
Automatic customer provisioning, analytics-provider migration, native apps, billing integration and general-purpose AI agents. Maintain their rationale/triggers on the Notion Later Shelf, not as hidden prerequisites for launching the service.
