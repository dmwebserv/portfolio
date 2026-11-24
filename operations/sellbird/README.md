# Sellbird → dmwebservices: implementation notes

Sellbird is an open-source outreach engine: it finds businesses, finds the decision
maker, verifies one address, writes a first email, sends it from your own mailbox and
reads replies. It is **not** a CRM, a proposal tool, an invoice tool or a website
builder. Studio already covers that half. The plan below joins the two.

Assessed against `ethanplusai/sellbird` at `b212385` (18 November 2026), then
**installed and run** on Python 3.11 with the config in this folder. AGPL-3.0
from 0.4.0; you run it, you do not resell it.

## What was actually verified, and what you still have to do

Verified here, on a real install:

| Check | Result |
|---|---|
| `pip install -e .` from the git checkout | Works. PyPI `sellbird` is **0.0.1 and unrelated** — never `pip install sellbird`. |
| `sellbird status`, `signals --confirm free`, `profile`, `export` | Work. 26 signals confirmed; export produced the real CSV. |
| Config in this folder against `sellbird.load_config()` | Valid, and the email rules load under the length limit. |
| `sellbird export` → `scripts/sellbird-to-studio.py` | Works on real output, with the fixes noted below. |
| Bridged JSON through Studio's real `validate()` + import handler + render | Works (2 of 3 test rows; the opted-out one is correctly absent). |
| Dashboard on `127.0.0.1:5555` | Serves, API returns prospects and next steps. Refuses any non-loopback bind. |
| `sellbird run` with no Claude/Codex CLI | Pauses with "Nothing was sent or changed", retries in 30 min. |
| `sellbird warmup` against the real domain | Ran; found DKIM on `s1-ionos` (see below). |

Not possible from here, so still yours:

| Blocker | What you need |
|---|---|
| **A Claude Pro/Max or ChatGPT plan, signed in** | `claude login`, or `npm install -g @openai/codex` then `codex login`. Without it Sellbird cannot draft or classify a single email. This is the one hard requirement. |
| **Discovery** | Overpass (the free OpenStreetMap source) is unreachable from this sandbox, and it is thin for UK trades anyway. Expect most of your list to come from a paid provider; Serper's 2,500 free queries is the cheapest start. |
| **A Gmail/Workspace sending mailbox** | Google Cloud project, OAuth *Desktop app* client, `GMAIL_CLIENT_ID`/`SECRET` in `.env`, then `sellbird gmail auth`. |
| **Email verification** | A Reoon or ZeroBounce key. Without one, found addresses stay `guess` and are never sent. |
| **Accounts, DNS, payments** | Yours to create. Nothing in this repository can do that, and no credential belongs in it. |

## What it replaces and what it does not

| Your current workflow (`operations/uk-export/`) | Sellbird | Keep as it is |
|---|---|---|
| Manually picking prospects | Discovery by trade + town, with a cost estimate first | Your judgement on fit |
| Reading the company's site for a reason to write | Free signal collection (no website, no mobile-friendly store, stale blog, no enquiry route) | Your read of the site before you approve |
| Copying a template and editing it per prospect | Per-prospect drafts from the collected signals | Your voice, subject line, and the decision to send |
| Sending from Gmail, logging in a spreadsheet | Sends from your mailbox inside a daily cap and office hours | Your uk-export terms, deposit, invoice steps |
| Manually re-reading replies for "not interested" | Reply classification, instant opt-out, drafted answers for approval | Anything commercial |
| Studio record for the project | — (no import/export into Studio) | Studio + the bridge script below |

Two things Sellbird deliberately does not do, which your industry rules require:
it does not decide whether a **sole trader** can lawfully receive cold email (UK
PECR treats that differently from a limited company) and it does not know your
package scope. Both stay human gates. The config below turns on Precleared, which
returns a per-recipient answer for UK PECR; your `templates/contact-assessment.md`
is still the record of the decision.

## Data flow

```
Sellbird (local, own database)            This repository
  discover → profile → verify
  writer → Outbox → you approve  ────┐
  send → replies → opt-outs          │
                                     │  sellbird export  (CSV)
                                     ▼
                        scripts/sellbird-to-studio.py
                                     │  JSON, outside the checkout
                                     ▼
                    Studio → Import → project record
                    (demo, quote, deposit, build, launch)
```

One way only, by design. Studio is the system of record for a project; Sellbird is
the system of record for contact and consent. Nothing is written back, so a
mis-click in either cannot silently overwrite the other.

## Files here

| File | What it is |
|---|---|
| `sellbird.local.yaml` | Product, ICP, town radius, warmup, compliance and writer settings for dmwebservices. Copy into your Sellbird checkout; fill the bracketed placeholders. |
| `dm_email_rules.md` | The first-email and reply rules, for Sellbird's `writer.email_rules`. |
| `../../scripts/sellbird-to-studio.py` | Sellbird CSV → Studio JSON, with the safety rules below. |
| `../../scripts/test-sellbird-to-studio.py` | Offline regression for that script. `python3 scripts/test-sellbird-to-studio.py` |

## Install (about an hour, one evening)

Sellbird needs Python 3.11+, a Claude Pro/Max or ChatGPT/Codex subscription (it
drives the CLI you are already paying for, so there is no per-token API bill), and
a mailbox to send from. Run it **outside** this repository.

```bash
# 0. The brain. Sellbird has no model of its own: it drives a CLI you sign in
#    to. Pick one, and do this before anything else.
#    Claude Pro/Max:  https://code.claude.com/docs/en/setup   then: claude login
#    ChatGPT/Codex:   npm install -g @openai/codex            then: codex login

# 1. Keep the outreach engine out of the public checkout.
git clone https://github.com/ethanplusai/sellbird.git ~/sellbird
cd ~/sellbird
python3 -m venv .venv && source .venv/bin/activate
pip install -e .                # NOT `pip install sellbird` (0.0.1 is a squatter)
cp .env.example .env            # fill the Gmail OAuth lines only

# 2. Settings from this repository (never edit the tracked sellbird.yaml).
cp /path/to/portfolio/operations/sellbird/sellbird.local.yaml .
$EDITOR sellbird.local.yaml     # replace every [SQUARE BRACKET], set do_not_contact

# 3. First email rules.
cp /path/to/portfolio/operations/sellbird/dm_email_rules.md skills/

# 4. Mailbox, DNS, warmup. Do not skip: a cold mailbox on your main domain
#    damages the domain your business runs on.
sellbird gmail auth
sellbird warmup                 # SPF, DKIM, DMARC, age, blocklists, warmup state

# 5. See what it would do before it does it. In this order — discovery records
#    nothing until its signals are confirmed, and says so.
sellbird signals --confirm free
sellbird discover --estimate    # projected spend, exits. Free OSM source first.
sellbird discover
sellbird profile                # reads their sites, free, no model calls
sellbird status
```

`signals --confirm free` before `discover` is not optional: run discovery first
and it exits non-zero with "no confirmed signals", having spent nothing. That is
correct behaviour, not a fault.

Use a **separate sending domain** (for example `dm-websites.co.uk`) warmed for
2–4 weeks, not `dmwebservices.co.uk`. The config sets `start_sends: 3` and
`daily_increase: 2`, so real volume only begins once the domain is ready.
`sellbird dashboard` prints a private loopback link; nothing is approved without
you.

Then: `sellbird run` (the loop), and approve in **Outbox**. Every email in the
first weeks should be read in full, on a phone, before approval.

If the CLI is not signed in, `sellbird run` logs `Sellbird is paused: Claude CLI
not found on PATH ... Nothing was sent or changed` and re-checks every 30
minutes. That is the safe failure — you will not get partial sends — but it also
means nothing happens until you sign in.

## The bridge

```bash
cd ~/sellbird && sellbird export --out ~/private/prospects.csv
python3 /path/to/portfolio/scripts/sellbird-to-studio.py \
        ~/private/prospects.csv --out ~/private/studio-import.json
# Studio → Prospects & projects → Import → studio-import.json
```

What the script enforces, so a batch import cannot become bulk cold email:

- **Opted-out prospects are dropped**, even if the CSV was hand-edited.
- **All five Studio review checks arrive false.** Sellbird's `verified` means the
  mailbox exists, not that the person may be emailed.
- **Sellbird's wording stays in notes**, labelled unverified. It never arrives as
  `outreachDraft`, so it can never be mistaken for approved copy.
- **Stage is always `Research`**, whatever Sellbird has already done.
- **Output must not be written inside this checkout.** The repository is public
  even where GitHub Pages excludes a folder; the script refuses in-repo paths
  unless you pass `--allow-in-repo` for a scrubbed test file.
- `--existing` merges into a previous Studio export, keeping records you have
  already advanced.

## The first-email offer

The strongest Sellbird offer for a web designer is a **free homepage mockup**,
because it is the thing you already do well and can deliver in an evening. It is
also the free thing your `templates/outreach.md` already half-promises via the
Shibiao/Tianyu concept demos.

Cost control that matters: a mockup per prospect does not scale. Keep the list
small (`max_daily_sends: 20`, `min_write_score: 45`), and build the mockup only
after a reply says yes. The "free mockup" in the email is a promise, not a
pre-built asset; that is how `offer.goal: get_reply` plus
`booking_method: ask_preference` is configured here.

When a mockup *is* wanted, that is the existing Arena build contract in Studio
(Design & AI → Copy Arena brief), not something Sellbird does. If you later want
Sellbird to trigger it on acceptance, that is the `handoff` block in
`sellbird.local.yaml` — an MCP tool you write, pointed at this repository. Do not
wire it until the manual version has worked for a few prospects.

## UK / PECR rules that still gate you

The repository already states these; Sellbird automates around them, never
through them:

1. **Corporate subscriber or not?** A limited company (Ltd) is a corporate
   subscriber: cold B2B email is generally permitted with a clear opt-out and a
   legitimate interest. A sole trader or partnership is treated as an individual
   for PECR Part 2, so unsolicited direct marketing needs consent. Sellbird's
   Precleared check returns this per recipient; your `contact-assessment.md`
   records that you looked.
2. **Postal address and opt-out in every cold email.** Required. Sellbird adds
   both from `compliance.postal_address` and `compliance.opt_out_line`. Set the
   address before the first send, and put the business identity and VAT status on
   invoices as your launch gates already say.
3. **No purchased lists, no tracking pixels, one follow-up.** Kept:
   `send_to_risky: false`, no `link_domains` beyond your own, plain-text
   signature, `follow_ups: true` for exactly one follow-up.
4. **Bot disclosure.** If asked, Sellbird answers truthfully that a tool drafted
   the email. Do not configure it otherwise.
5. **Suppression is permanent.** An opt-out is applied at once and cannot be
   undone by a later import; the bridge also drops opted-out rows. When the
   owner clicks *Undo opt-out* in Sellbird, treat that as a new decision and
   record it in Studio activity.
6. **90-day retention** for prospects who never engage: your existing rule.
   Sellbird keeps its database indefinitely, so this is a manual review —
   delete non-engaged prospects in Sellbird quarterly and keep only the
   suppression record.

## Limits you should know before trusting it

- **Discovery cost is real at volume.** OpenStreetMap is free but thin for
  trades; DataForSEO is about £0.30 per 1,000 businesses. Every paid run shows
  its estimate first — read it.
- **Email verification is the bottleneck.** Without a Reoon or ZeroBounce key,
  addresses are marked `guess` and never sent. Budget £0–10/month, not zero.
- **The Model writes to a fit score, not to your taste.** `min_write_score: 45`
  and `require_tip: true` cut the weak drafts; you still read every email.
- **It has no idea about your packages.** The writer is trained on the £200/£450
  offer and nothing else. If a prospect needs a £695 catalogue, you scope it in
  Studio, not in a reply Sellbird drafted.
- **AGPL-3.0.** Running it for your own business is fine. Running a modified
  version as a service for clients would trigger the source-disclosure
  obligation — do not turn this into a product without reading the licence.
- **It is a fast-moving project.** Pin a release tag in `~/sellbird` and read the
  changelog before updating; `sellbird.local.yaml` survives `git pull`, edits to
  the tracked `sellbird.yaml` do not.

## Rollout order

1. **One town, one trade, ten prospects, manual approval.** Purley + roofing, or
   the trade you already have a demo for. Send, read replies yourself, and log
   what happened in Studio.
2. **Only then widen** to the other towns and trades in the config. Three to five
   paid discussions before more demo production, per your existing success test.
3. **Automate the boring parts last**: approval stays manual until at least 20
   emails have gone out with zero wrong-recipient or wrong-claim incidents.
4. **Revisit the bridge** once you know which Sellbird columns you actually use.
   A CSV in a private folder is enough until then; do not build a live sync.

## Verification done for these files

Both tests pass:

```bash
python3 scripts/test-sellbird-to-studio.py    # conversion rules, no dependencies
node scripts/test-sellbird-import.cjs         # CSV -> bridge -> Studio's real
                                              # import handler -> rendered UI
                                              # (needs: npm install --no-save jsdom)
```

The second one is the one that matters: it runs Studio's own `validate()` and
import handler in a DOM, so it fails if either half of the seam breaks. Both
were mutation-tested — allowing opted-out rows through, pre-ticking review
checks, or importing Sellbird's wording as approved copy each makes it fail.

Things found by running it rather than reading it, now handled:

- **`website` in the CSV is `source_url`, not the homepage.** It is usually
  `/contact`, sometimes a Google or Yell result page. The bridge keeps that page
  as provenance, adds the homepage separately, and never treats a directory or
  free-mailbox host as the company's domain.
- **`sellbird warmup` reports false "no DKIM" on your domain.** DNS check on
  2026-11-24: `s1-ionos` and `s2-ionos._domainkey.dmwebservices.co.uk` both hold
  valid keys. Sellbird only probes common selectors, so `dkim_selector:
  "s1-ionos"` is now set. Your DMARC is `p=none` (monitoring only) — fine, but
  worth moving to `quarantine` once reports look clean.
- **`pip install sellbird` installs a 0.0.1 package that is not this project.**
  Install from the git checkout only.

No email was sent, no mailbox was connected and no account or DNS record was
changed. The install used synthetic `.test` domains throughout.
