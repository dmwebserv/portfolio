# Automatic progress and simpler releases

## Owner experience
Routine implementation, testing and merging is delegated to the agent. Work in useful releases, not owner-reviewed micro-PRs. PRs remain an audit/rollback mechanism; the agent creates and merges the explicit PR after reviewing the diff and checking relevant tests. Never bypass a failing check or required reviewer. If GitHub permissions prevent release, report the exact blocker rather than asking the owner to inspect code without guidance.

Closeout: **Changed / Verified / Live or not / Owner action (only if needed)**. Explain any owner-only test with a URL, action and expected result. No vague “please test everything”. Spending, customer sends, transfers, destructive data/privacy/account changes still require specific approval. Delegated releases do not waive those boundaries.

## Implemented automation and limits
`notion-progress.yml` reconciles on main pushes, hourly at minute 23 and manual dispatch. It reads current main SHA, 10 recently updated PRs, 5 workflow runs, GitHub Pages build status and a fixed public metadata inventory. It replaces and reads back one machine-owned paragraph in the existing Notion Guide. No duplicate activity log on retries; missed events recover on the next run. It does not mark business tasks done, claim deployment verification, export private Notion text, execute Notion instructions or mutate code from Notion.

Detailed PR/check evidence covers **portfolio**. The same snapshot now includes last-push activity for nine explicitly allowlisted public repositories, including Ops, personal tools and client/legacy sites. Anonymous public metadata reads export no code, private logs, backups or messages; private/unavailable/rate-limited repos are explicitly unknown. This works outside an Arena session but is not two-way task mirroring or automatic interpretation of business completion. Private decisions stay canonical in Notion; agents read them before work. Task-specific mappings still need explicit evidence rules, not a guess that “merged” means “business complete”.

**Activation verified:** the owner installed the dedicated token and granted page access. Run [46195030733](https://github.com/dmwebserv/portfolio/actions/runs/46195030733) successfully wrote and read back the status block. The hourly schedule is configured; a scheduled-event run has not yet been verified. Arena's Notion OAuth connection is not a credential GitHub Actions can reuse. Current GitHub authentication returned HTTP 403 for repository secret access; the agent cannot inspect/configure secrets with this connection. No token is requested in chat.

## One-time owner connection (no paid service)
1. In Notion Settings → Connections → develop/manage integrations, create an internal integration named `DM GitHub Progress` in Danny's Space. Grant read and update content; no insert-content/user/email capabilities are needed. Store its token in your password manager, never a repository/chat.
2. In the Agent Guide page's Connections menu, add that integration. Scope access to that page, not the whole workspace. The target paragraph ID is `426af069-d4bf-81c5-ba45-ff0344c5bea4`.
3. At https://github.com/dmwebserv/portfolio/settings/secrets/actions create repository secret `NOTION_SYNC_TOKEN` with that token. No paid hosting, API model key or GitHub PAT is needed. GitHub supplies a read-only job token.
4. After the workflow is merged into main, open https://github.com/dmwebserv/portfolio/actions/workflows/notion-progress.yml → Run workflow → main. Confirm success and inspect the Guide: `AUTOMATIC GITHUB STATUS` must show a fresh check timestamp, main commit and PR states matching GitHub.
5. Verify another scheduled run updates the timestamp without anyone opening Arena. The first successful manual-dispatch run is verified above; scheduled-event evidence must still be checked separately.

Owner: Danny owns the integration and GitHub secret; agents maintain the code/tests. GitHub-hosted Actions uses the account's included allowance; do not enable paid usage or new services. Hourly runs can be delayed/skipped by GitHub and inactive public-repository schedules can be disabled. This is eventual reconciliation, not instant guaranteed delivery.

## Failures, privacy, rollback
- Missing token: red run with `SYNC PENDING`; install the secret, then rerun. No silent success/skip.
- Notion 401/403/404: check token, integration access and target page; API errors do not print bodies or credentials. Token rotation happens directly in Notion/GitHub settings.
- GitHub 403: check Actions workflow permissions/policy; job needs contents, pull-requests, actions and pages read permissions only.
- Stale timestamp: inspect Actions history, disabled workflow, quota and secret expiry. The prior snapshot remains visibly dated; never interpret it as current.
- Wrong block/type/content: write is refused. Restore the dedicated paragraph or update the configured ID after confirming its type and ownership. Never point it at a human planning block.
- Readback mismatch/network error: failed job; rerun. Writes replace the same block; no append retries or duplicate tasks.
- Rollback: disable `Notion progress reconciliation` in Actions, revoke the integration token, remove the GitHub secret. Human planning is untouched. Revert the implementation through the current authorised branch if needed.
- No Notion payloads, customer correspondence, branch names, commit messages, PR bodies or credentials are logged/uploaded. GitHub status links and IDs only are copied into Notion. Logs are public in this public repo.

## Verification scope
Offline contract tests exercise merged/closed distinctions, list bounds, payload size, missing configuration, refusing human content and write/readback mismatch. Release checks run the enquiry regression and Studio build as well. These checks do not prove live Notion authorisation, enquiry inbox delivery, payment validity or customer acceptance.
