# Studio → Notion private aggregate summary

## Code-ready, runtime setup pending
Complements GitHub reconciliation: service counts, next-action/source coverage, manual milestone counts and manually recorded cumulative cash/refunds/direct costs/hours from the owner-authenticated saved workspace. No project IDs/names/email, scope, source/next-action text, free-text evidence, correspondence or credentials are exported. Numeric data remains private in Notion; do not publish the Guide page.

`POST /api/operations-sync` authenticates the owner through existing Supabase RLS and reads saved projects server-side (not browser-submitted totals). It only overwrites machine-owned paragraph `426af069-d4bf-81db-81ea-e4238e905166` on the existing Guide. It verifies the marker before PATCH and reads the block back before reporting success. GET returns configuration status only. Cross-origin POST and non-owner access are denied. It cannot complete tasks, edit decisions, send email or bill clients.

Cloud adapter serialises summary refreshes after successful workspace saves. Failure is separate from saving customer records: Business shows pending, and offers a deliberate refresh. Not an independent timer; changes made directly in Supabase do not trigger it. Existing hourly GitHub workflow continues independently; no customer/finance data is added to that workflow.

## One-time owner setup (no new subscription)
Reuse the existing dedicated Notion background integration that already has Guide access. Store its token directly in Cloudflare Studio Production runtime secret `NOTION_SYNC_TOKEN` (do not fetch/reveal an Actions secret, use Arena OAuth, or put it in a build/public variable). Set runtime `NOTION_OPERATIONS_ENABLED=true`. No arbitrary target block ID configuration: the already-created marker is fixed in server code. Keep the connection restricted to the private operations pages; revoke unnecessary broader access. No new key/account/cost is required. Token handling is owner-only and must not occur in chat.

Open Business as owner and click Refresh private Notion aggregate. Verify the block says checked/version, compare totals to the saved workspace and confirm readback success. Do not create synthetic customers/revenue to make this green. Do not claim operation until this actual write/readback is verified. Initial placeholder explicitly says SETUP PENDING. Existing GitHub background token/setup continues unchanged and need not be recreated.

## Troubleshooting / rollback
Not configured: runtime enabled/token absent. Pending: verify Guide connection access/token expiry and function logs without raw customer/token data. Human/changed marker: restore only the designated machine marker with owner approval; never redirect the writer to human notes. Supabase denied: restore owner auth/RLS, never use service_role to bypass it. Network failure: saved workspace remains authoritative, retry using button; stale checked/version is visible. Manual money isn't accounting/profit/MRR/payment verification.

Disable: remove/set NOTION_OPERATIONS_ENABLED=false, revoke runtime token if needed. The last paragraph remains timestamped evidence, not live status; annotate disabled privately. No workspace/schema or GitHub sync changes required. No automatic deletion of history. Counts/figures follow the project's existing private backup policy.

Tests mock method/auth/origin/config denial, saved-data aggregation, text/secret exclusion, fixed destination, marker guard, write/readback. They are not production verification. Run `node scripts/test-operations-sync.mjs`.
