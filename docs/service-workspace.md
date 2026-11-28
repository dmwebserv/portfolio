# General-service workspace: accounts, operation, verification and rollback

## Implemented
New records default to Website, with Web app, Care agreement or Supplier options. Old records without a service field remain Supplier, retaining existing price/history/checks. Existing record types cannot be repurposed through the editor; create a separate record for a genuinely different service, linking the existing stable ID in the private brief/resources. Unknown quote estimates are blank/zero and displayed Not quoted. Supplier estimates remain £295/£695. Website/app/care estimates are individually entered, not new public prices or contract acceptance.

General-service projects use a Service delivery desk instead of supplier demos, cold-outreach/AI tools or the supplier sender. Both UI and server reject service records at the supplier send path. Email conversations remain in the existing authorised mailbox; no automatic first response/follow-up is introduced.

The desk stores source, outcome, deliverables/exclusions/revisions, acceptance/dependencies, private evidence references and manual acceptance/payment/approval/handover checks. A private working brief can be prepared from the on-screen values, reviewed and copied deliberately; no clipboard export without user action. Bracketed missing fields remain unresolved, not filled with invented facts. Save explicitly; save failure/conflict handling is the existing workspace mechanism.

Manual cumulative cash receipts, refunds, costs/fees and owner hours appear in Business, separately from estimates. Values are non-negative bounded numbers. Cash minus refunds/costs is NOT profit or MRR; taxes/overheads/owner pay are not included. Supplier history and payment accounts are not imported. Correct a manual total against account evidence, not a stage name. This is an operating view, not bookkeeping/tax filing.

## Accounts/configuration/costs
No new accounts, SQL migration, model API, billing connection or paid service. Reuses existing JSON project records, versioned saves and Supabase owner/RLS boundaries. Public JS/templates contain no project records or keys. Build includes services.js and care.js. Existing Cloudflare deployment publishes dist/studio only. No new environment variables for the service desk. Care has a separate disabled-by-default connection runbook.

Owner: Danny owns workspace, money evidence, contract decisions and private exports. Agents maintain source/tests. Do not treat public template files as places to store completed customer agreements.

## Acceptance and operation
1. In authorised Studio create a genuine Website/Web app/Care project, enter the individually scoped estimate or leave unknown, source and next action/date. Do not invent a customer to improve metrics.
2. Open it, complete scope/acceptance/private references. Tick milestones only after actual evidence. Record actual cumulative cash/refunds/costs/time. Save, wait for server Saved status and reload to check persistence.
3. Prepare/review brief before copying to an authorised chat. No supplier pricing/promises, contact addresses or full mail history should be automatically injected.
4. Business shows manual money/time separately from estimates. Free work isn't paid care or revenue.
5. Open existing supplier record: original five-check/send/reply safety workflow remains; no deleted records restored. General-service records must never queue supplier mail even through a direct API request.
6. Verify exported backup contains new service/business fields. Protect exports as plain-text private data. Import only authorised trusted backup; no cross-owner data sharing.

## Troubleshooting and rollback
Missing tools → check current services.js asset and reload after deployment. Changed service type rejected → link a separate new service record, don't overwrite outreach history. Not saved/conflict → export private edits before reload; resolve existing session/version warning. No financial numbers → manual service amounts may not be recorded; estimates never substitute. Unknown payment verification → check the actual payment account privately; no automatic Stripe integration exists.

A code rollback to pre-service versions can DROP unknown fields on a later old-client save. Before rolling back, export/verify a private backup and prevent stale/older clients from writing; do not simply redeploy an old validator against live new service records. Prefer a forward fix. No database schema migration is required; never roll back customer records casually.

Tests: offline DOM save/reload, arbitrary estimate retention, service/supplier separation, unsafe values/escaping, manual totals and sender denial; native Chromium 1440/768/390/320 with mocked owner storage/Care. Live GET smoke checks shell/assets/login only, never owner data, RLS, inbox delivery or actual payments.
