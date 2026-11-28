# Studio operational release: Today and Business

## What works
- Today derives a read-only queue from the existing authorised workspace: overdue, due today, delivery-stage commitments, missing next action, then other work. Within each group it sorts by due date and name; at most five appear. Existing Next actions shows the wider list.
- The queue excludes Live / No response / Not interested / Do not contact. Exclusion is not deletion or resolution. Open Work to change a deliberately parked record. No records or sample prospects are added by the queue.
- Open a card to use the existing project sheet; set the next action/date through Edit details. Viewing does not complete actions or confirm payment.
- The old pipeline is collapsed and explicitly an unweighted supplier-package estimate, not earned revenue. Multiple recorded delivery commitments prompt an evening-capacity check, not an enforced booking policy.
- Business links to Notion and the general-service delivery pack. Existing supplier templates/tools remain below. No private Notion data or client documents are bundled.

## Boundaries
This is a workflow simplification, NOT the Ops merger or a general quote engine. Legacy supplier records keep their outreach/preflight. New Website/Web app/Care records use the separate general-service desk (service-workspace.md). Ops job schedules/outputs, customer Care data and monitoring reports have not moved. Payment status is not independently queried. No automated outreach/follow-up is introduced. Deleted prospects stay deleted.

## Use and verify
Owner: Danny. No new account, credential, service or recurring cost. Existing Studio owner sign-in/storage configuration remains unchanged.
1. Sign in to the existing Studio deployment. Today should show the prioritised queue from your current records, not seeded replacements. Local/sample preview is not private production.
2. Open a queue card → Edit details → set one next action/date → save. Return to Today. Verify ordering and the saved value after reload. Do not create fake customer records in production for this check; use an existing genuine task or the offline tests.
3. Business & playbook → company brain opens the existing private Notion hub (requires its own sign-in); the service delivery pack opens public reusable Markdown. Browser rendering/download behaviour for Markdown varies.
4. Existing Mailbox and project tabs must remain available. This release does not require or authorise sending email, making payments or changing domain settings.
5. Check mobile layout and keyboard focus in the deployed UI when possible. DOM/build tests do not replace a real device/browser check; none is claimed in this release.

Deployment: existing Cloudflare Studio build runs `scripts/build-studio-cloud.py` with existing public Supabase URL/publishable key. It now copies `operations.js` and public `operations/services/`. Publish only `dist/studio`; private records remain in existing authorised storage. No new env vars. GitHub Pages public portfolio deployment is separate from Studio.

Troubleshooting: missing Today panel → check operations.js loads before app.js and deployed asset exists; missing template → rebuild with new copy rule; stale queue → reload workspace and verify next/date/stage fields. A date uses the viewer's local calendar day; it does not invent deadlines. If storage saving fails, preserve/export edits privately and resolve existing conflict/session warning before reload. Notion access errors do not imply Studio data loss.

Rollback: revert this UI/build/template release through the authorised branch and redeploy. No schema migration or data transformation is needed. Do not roll back private project records or disconnect existing mail jobs. Existing backups/recovery are not altered or newly certified.

Evidence: offline `test-studio-operations.cjs`, records preservation and supplier-workflow tests; build asserts module/template inclusion. No live customer requests or live Care reads in testing.
