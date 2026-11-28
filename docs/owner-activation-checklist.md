# DM Web Services — consolidated owner activation checklist

Implementation/runbooks are available; this is not a claim of a fully trading or unattended business. Routine code/test/PR work stays agent-owned. These are identity/account/permission/evidence decisions an agent must not fabricate or bypass.

## 1. Public-data containment — priority
The previous private audits identified public personal backup output and detailed monitoring outputs in other repositories. No visibility/history/account change, data deletion or credential rotation was performed here. The active portfolio branch cannot be used as a substitute branch in those repositories.

Owner decision: approve a containment approach and open the affected repositories in their own authorised work contexts. Preserve an encrypted owner-held backup and verify restore; stop or redirect public writers only with continuity/rollback; revoke/rotate genuinely exposed secrets; then assess copies/history and any notification obligations privately. Do not paste exposed values into chat/Notion. Making a repository private alone does not undo prior access. The agent can implement and test the code/writer migration in those contexts; it is not all manual owner work.

Keep Care disabled until this is addressed and source access is approved. Existing Ops schedules remain unchanged, not migrated.

## 2. Verify the actual trading route in the accounts you own
- Authorise a clearly labelled non-sensitive form test and confirm receipt in the real business inbox (including provider activation/spam handling), then reply from the intended business address. A thank-you page is not delivery proof. No DNS/mailbox change required by this release.
- In Stripe/account dashboard confirm each advertised existing checkout is yours, current amount/currency, whether one-off/subscription, customer-facing description, receipt/support details and refund/cancellation handling. Use provider test mode first; no unapproved live charge/refund. Website £200/£450 and optional £30/month care must not be confused with supplier £295/£695. Individually scoped apps need written scope/invoice, not an invented checkout.
- Verify business identity, required service/postal address, tax/VAT position, consumer-vs-business terms/cancellation/early-start consent and privacy wording against your actual situation. Seek appropriate professional advice where needed. Do not publish your home address casually or invent a trading address. Confirm commercial/employment separation; employer IP/data/contacts are excluded.
- Complete a real signed-in cloud smoke with your own account: create a non-sensitive disposable record, save/reload, verify denied non-owner/logged-out access and private backup restore per hub/cloud/SETUP.md. Tests in GitHub are mocked, not proof of production RLS. Do not disable RLS or share credentials.

## 3. One-time runtime secret installation (not new paid accounts)
For private Studio aggregate → Notion, reuse the existing dedicated Notion integration token from your password manager. Install directly as encrypted Cloudflare Studio Production runtime `NOTION_SYNC_TOKEN`; set `NOTION_OPERATIONS_ENABLED=true`. Keep Guide private. Open Business → Refresh private Notion aggregate; verify block checked/version and figures. See studio-notion-summary.md. Existing GitHub→Notion automation is separately configured and must not be recreated. No keys in chat/build variables.

For optional Care, AFTER containment approval: runtime `CARE_ENABLED=true`, `CARE_GITHUB_REPO=dmwebserv/dm-ops`, restricted read-only expiring `CARE_GITHUB_TOKEN`. Follow care-connection.md, including owner/non-owner checks and exact IDs. Not necessary to sell a one-off website; safe to defer. Never grant broad write access or claim monitoring/report delivery is live before verification.

## 4. Commercial permissions rather than invented activity
Approve any historical examples/names/photos/testimonials with their actual dates/status. KCM/LWP remain intentionally free family work. Supply missing owner/client content only when available. Choose a permitted posting channel or an existing-relationship introduction from operations/services/first-sales.md when capacity and trading checks allow. No bulk cold messages, auto-followups, fake testimonials, purchased contacts or employer leads. Agent can prepare scoped replies/assets after permission; customer sends remain deliberate.

## After activation: smallest sustainable routine
Use one Studio record per real opportunity: source, next action/date, written scope/acceptance, receipts/costs/time, preview approval and handover references. Review once weekly: actual enquiries → suitable quotes → acceptances → cleared receipts, delivery hours and next due actions. Notion holds goals/decisions/queue and timestamped evidence; Studio executes; payment accounts and actual inbox/runtime observations establish outcomes. Automatic metrics are not bookkeeping or business success.

No paid tools, API model costs, domain/mail changes or purchases were added. Read-only Care and aggregate sync are disabled/configuration-pending unless actual owner activation evidence says otherwise. A future agent must check current deployment/run evidence, not treat this document as confirmation of activation.
