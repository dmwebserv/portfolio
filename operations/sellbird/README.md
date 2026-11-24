# Sellbird → dmwebservices: implementation notes

Sellbird is an open-source outreach engine: it finds businesses, finds the decision
maker, verifies one address, writes a first email, sends it from your own mailbox and
reads replies. It is **not** a CRM, a proposal tool, an invoice tool or a website
builder. Studio already covers that half. The plan below joins the two.

Assessed against `ethanplusai/sellbird` at `b212385` (18 November 2026). AGPL-3.0
from 0.4.0; you run it, you do not resell it.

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
# 1. Keep the outreach engine out of the public checkout.
git clone https://github.com/ethanplusai/sellbird.git ~/sellbird
cd ~/sellbird
python3 -m venv .venv && source .venv/bin/activate && pip install -e .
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

# 5. See what it would do before it does it.
sellbird signals --confirm free
sellbird discover --estimate    # projected spend, exits. Free OSM source first.
sellbird discover
sellbird profile                # reads their sites, free, no model calls
sellbird status
```

Use a **separate sending domain** (for example `dm-websites.co.uk`) warmed for
2–4 weeks, not `dmwebservices.co.uk`. The config sets `start_sends: 3` and
`daily_increase: 2`, so real volume only begins once the domain is ready.
`sellbird dashboard` prints a private loopback link; nothing is approved without
you.

Then: `sellbird run` (the loop), and approve in **Outbox**. Every email in the
first weeks should be read in full, on a phone, before approval.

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

`python3 scripts/test-sellbird-to-studio.py` passes: conversion, opt-out drop,
unnamed-row drop, dedupe by domain, review flags all false, Studio key and stage
compatibility, existing-export merge, empty/malformed input, BOM-prefixed CSV,
and the in-repo write guard. The YAML config is a template with no credentials
and no personal data; it has not been run against a live Sellbird instance, a
live mailbox or a real prospect. No email was sent and no account was changed.
