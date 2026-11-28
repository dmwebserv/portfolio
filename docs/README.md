# Business and implementation handover

## Current change
This branch adds an email-first enquiry route and clarifies websites, individually scoped business web apps and optional care. It does not change package prices, Stripe destinations, analytics providers, DNS, mail accounts or existing client sites. It does not implement a Studio/Ops merger.

- [Business plan](business-plan.md): bounded offer and first-sales approach.
- [Delivery process](delivery-process.md): enquiry through handover, verification and release gates.
- [Studio/Ops transition](studio-ops-transition.md): safe integration boundary.
- `../reports/`: historical repository assessments, not live monitoring or proof of current security. Subsequent evidence can supersede them.

## Source of truth
| Subject | Canonical destination |
| --- | --- |
| Code, tests, deployment/configuration instructions | GitHub |
| Decisions, task priority, deferred ideas, agent handover | Authorised Notion hub |
| Private customer/project records and mail history | Studio's authorised storage, not public source |
| Runtime monitoring | Ops until migrated and verified |
| Actual payments | Payment/accounting records; never infer from care enrolment |

[Automatic progress and delegated releases](automatic-progress.md) defines the new simpler process. Routine testing/merging is agent-owned. A scheduled GitHub → Notion status reconciler is implemented; owner connection and live write/readback succeeded in run 46195030733; scheduled-event execution remains to be checked. Private task decisions still require agent writeback; this is not two-way task mirroring.

## Outstanding release gates
- Authorised end-to-end enquiry-delivery test; a FormSubmit GET or a thank-you page is not delivery evidence.
- Review package scope against actual Stripe configuration before promoting payment links. This change leaves existing links untouched; they are not independently verified.
- Existing public backup/configuration concerns in other repositories remain unresolved. Their visibility was rechecked as public during this work; no credentials or raw data are copied here. Account-level containment requires explicit approval and the relevant repository work context.
- Studio/Ops integration and analytics/provider changes are not implemented; don't claim they are.

## Next agent action
PR17 is confirmed merged; GitHub Pages reports built, but independent live-site verification remains outstanding. Routine future testing/merges are agent-owned. Activate and verify the background status connection using the linked runbook; verify the public enquiry route without sending messages until approved. Then deliver the bounded Studio/Ops integration slice and privacy containment in the correct repository contexts. Keep commercial activity moving using approved examples; do not wait for all internal tools to be perfect.

## Operational UI release
[Studio operating workflow](studio-operating-workflow.md): prioritised Today queue, collapsed estimated pipeline, company-brain link and general-service delivery pack. Data/schema/mail/jobs are preserved; this is not a completed Ops merger. No new accounts or costs.

## Service and Care implementation
- [General-service workspace](service-workspace.md): website/web-app/care records, custom estimates, scope/acceptance evidence and manual cash/cost/time. Old supplier history retained; supplier sender rejects general-service records.
- [Care connection](care-connection.md): owner-only read-only endpoint/UI, disabled until authorised source configuration/containment. No Ops schedules moved.
- `operations/services/first-sales.md`: permission-led channel/intro/reply drafts; nothing sent.
- `scripts/verify-live-readonly.py`: GET-only deployed shell/assets checks, not inbox/payment proof.

- [Studio → Notion aggregate](studio-notion-summary.md): private manual operations metrics, no customer free text; runtime setup pending.

- [Consolidated owner activation checklist](owner-activation-checklist.md): containment approval, account verification and runtime-secret gates; no routine PR homework.
