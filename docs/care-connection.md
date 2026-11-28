# Studio Care — read-only connection and safe cutover

## Implemented vs not performed
`GET /api/care` uses the existing Supabase session and owner allowlist before any source request. It is disabled unless CARE_ENABLED is exactly `true`. It reads only `dmwebserv/dm-ops`, main, `logs/latest.json`; no browser-supplied URL/path/ref. It projects site ID/name/origin, timestamp, freshness, allowlisted status and HTTP status. Raw errors, forms, report bodies, contact data, query strings and credentials are omitted. Paid care and report-review status remain unknown/not imported.

The Care screen is read-only. An exact existing project ID match opens the project; no fuzzy customer merge or duplicate records. No sends, repairs, billing, schedule movement or alert dismissal/resolution inference. No source token is bundled in static assets. Missing/invalid/stale/future data is never an all-clear.

**Production remains disabled until the owner approves source access and public-output containment.** No runtime variables/tokens were installed by the agent; no actual Ops report fetched in tests. This is not the completed Ops merger.

## Owner / accounts / costs
Owner: Danny. Reuse existing Cloudflare Studio project and Supabase Free owner sign-in. No new paid provider, new database or account migration. GitHub source permission must be a fine-grained read-only token restricted to the Ops repository and Contents: read, with an expiry. No repository write, admin, workflow or organisation-wide scope. Store the token directly in Cloudflare's encrypted runtime secrets and your password manager, never chat/source/Notion/browser config. Free-tier function/network limits still apply; do not enable paid usage.

## Activation sequence — preserve existing jobs
1. Resolve the separate public-output containment task in the correct Ops repository context. Preserve private owner-held history, verify restore, restrict/rotate exposed credentials as appropriate. Do not delete history blindly or stop schedules without a replacement.
2. Verify the approved source file schema: JSON array; <=500 rows; stable id, name, https URL, checked_at ISO timestamp, status and integer http_status. The source is an observation, not proof of submission delivery. Status outside the explicit allowlist shows unknown. Freshness is recent <=36h, stale >36h, unknown if invalid or >5m in the future. Review this threshold if the actual schedule changes.
3. In Cloudflare Workers & Pages → existing Studio → Settings → Variables and Secrets, Production runtime settings: CARE_GITHUB_REPO=`dmwebserv/dm-ops`, encrypted CARE_GITHUB_TOKEN=[restricted token], CARE_ENABLED=`true`. Keep Supabase runtime URL/public key and owner allowlist intact. These are runtime variables, not new browser/build keys. Redeploy if Cloudflare requires it.
4. Open Studio while logged out: API must return 401. Signed-in non-owner must get 403. Only owner can obtain a snapshot. Never publish private test credentials or response contents in GitHub logs.
5. As owner open Care. Match a known latest observation and source timestamp; verify stale/missing/error states and exact project IDs before relying on it. Do not map based on company name. Confirm raw contact/error/report values are absent from API response and browser assets.
6. Keep the old Ops jobs/dashboard operating until source access, reporting/review, job schedules, backups, retention, ID mapping and rollback are independently verified. Moving jobs and disabling public report publishing requires a separate tested change in its repository context.

## Failure / rollback / ownership
- Not connected: CARE_ENABLED absent/false; no upstream request. This is the safe default.
- 401/403: sign in / check approved owner allowlist; never disable RLS as a workaround.
- Source unavailable: token expired/revoked or repo/file inaccessible. Check owner-held source and token permissions. Do not paste the token or raw snapshot into chat.
- Validation failure: inspect shape privately; do not weaken the projection or publish raw errors to make it green.
- Stale/future: check Ops schedule/source clock. No automatic retries, messages, repair or success cache.
- Rollback: CARE_ENABLED=`false`, revoke/delete source secret if appropriate, redeploy. Existing Ops remains unaffected. UI changes can be reverted without touching customer data/schema. Owner remains responsible for token renewal and quota checks.

Offline tests cover method/auth/owner denial, disabled/unsafe config, fixed upstream, invalid shapes, stale/future/unknown statuses, origin-only links and redaction. They do not prove live setup or production RLS; keep activation pending until evidence exists.
