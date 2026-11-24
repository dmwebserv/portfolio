"""Turn a Sellbird prospect export into a Studio workspace import file.

Sellbird owns prospecting, first contact and replies. Studio owns the project
record (demo, quote, deposit, build, launch). Neither talks to the other, so
this is the one-way bridge: `sellbird export` CSV in, Studio JSON out.

    python3 scripts/sellbird-to-studio.py prospects.csv --out ~/studio-import.json

The output is an array in the shape `hub/app.js` `validate()` accepts, so it can
be loaded with Studio's Import button (Prospects → Import).

Deliberate choices, all of which are also enforced by the regression test:

  * Opted-out prospects are dropped. Sellbird's own export already excludes
    them; this refuses them a second time so a hand-edited CSV can't undo an
    objection.
  * Every review check (demo/facts/contact/eligibility/email) is imported as
    false. Sellbird's `email_status: verified` means "the mailbox exists", not
    "this person may lawfully be emailed". That decision stays human.
  * Any Sellbird-written draft or personalisation line is put in `notes` as
    unverified source text, never in `outreachDraft`. Nothing Sellbird wrote
    arrives in Studio looking approved.
  * Stage is always 'Research'. A prospect Sellbird has already emailed must not
    arrive in Studio pretending to be 'Demo ready' or 'Contacted'.
  * Output defaults outside the repository. This repository is public even
    where GitHub Pages excludes a folder, so private contact data must not land
    in it. Writing inside the checkout needs an explicit --allow-in-repo.

No network, no credentials, no dependency outside the standard library.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

# hub/app.js validate() drops any stage not in its own list. 'Research' is the
# only honest starting point for a company nobody has contacted yet.
STAGE = "Research"

# Studio's package field is a binary tier (£295 showcase / £695 catalogue in the
# uk-export offer). A Sellbird prospect has not been scoped yet, so this is a
# placeholder tier, not a quote. Edit it in Studio when the scope is known.
DEFAULT_PACKAGE = 695

# Sellbird writes these statuses into its CSV. Anything unknown is imported but
# flagged, so a future Sellbird release can't silently change the meaning.
VERIFIED_STATUSES = {"verified", "risky"}
DROPPED_STATUSES = {"opted_out"}

SLUG_RE = re.compile(r"[^a-z0-9]+")

# Pages that host a contact but are never the company's own domain.
NOT_A_COMPANY_HOST = {
    "google.com", "www.google.com", "bing.com", "duckduckgo.com",
    "facebook.com", "instagram.com", "linkedin.com", "x.com", "twitter.com",
    "yell.com", "checkatrade.com", "trustpilot.com", "companieshouse.gov.uk",
    "find-and-update.company-information.service.gov.uk",
}

# A prospect on one of these has no company domain we can infer.
FREE_MAILBOXES = {
    "gmail.com", "googlemail.com", "yahoo.co.uk", "yahoo.com", "hotmail.co.uk",
    "hotmail.com", "outlook.com", "live.co.uk", "live.com", "aol.com",
    "icloud.com", "me.com", "btinternet.com", "sky.com", "msn.com",
}


def slug(value: str, fallback: str) -> str:
    """Filesystem- and ID-safe key, so re-importing the same company merges."""
    out = SLUG_RE.sub("-", (value or "").strip().lower()).strip("-")
    return out[:60] or fallback


def hostname(website: str) -> str:
    """'https://www.acme.co.uk/about' -> 'acme.co.uk'; '' when unusable.

    Sellbird's `website` column is really ``source_url``: the page where it
    found the contact (often /contact or /about), not the homepage. The host is
    still the company's domain, which is what Studio keys a record on.
    """
    raw = (website or "").strip()
    if not raw:
        return ""
    if "://" not in raw:
        raw = "https://" + raw
    try:
        host = (urlsplit(raw).hostname or "").lower()
    except ValueError:
        return ""
    return host[4:] if host.startswith("www.") else host


def domain_from_email(email: str) -> str:
    """Fallback for a row whose source_url is missing or a search-engine page."""
    addr = (email or "").strip().lower().rsplit("@", 1)
    if len(addr) != 2 or "." not in addr[1]:
        return ""
    domain = addr[1]
    # Free mailboxes say nothing about the company's own domain.
    if domain in FREE_MAILBOXES:
        return ""
    return domain


def website_url(website: str, host: str) -> str:
    raw = (website or "").strip()
    if raw.lower().startswith(("http://", "https://")):
        return raw
    return f"https://{host}/" if host else ""


def contact_name(row: dict) -> str:
    name = " ".join(
        part.strip()
        for part in (row.get("first_name", ""), row.get("last_name", ""))
        if (part or "").strip()
    )
    title = (row.get("title") or "").strip()
    if name and title:
        return f"{name} ({title})"[:120]
    return (name or title)[:120]


def check_flags() -> dict:
    """All five Studio review checks, all unmet. Imported data proves nothing."""
    return {k: False for k in ("demo", "facts", "contact", "eligibility", "email")}


def reasons_note(row: dict, imported: str) -> str:
    """Provenance for the record: where this came from and what is not yet true."""
    bits = [f"Imported from Sellbird on {imported}. Not yet reviewed."]
    status = (row.get("email_status") or "unknown").strip().lower()
    bits.append(f"Email status: {status or 'unknown'} (mailbox exists, not permission to email).")
    if (score := (row.get("score") or "").strip()):
        bits.append(f"Sellbird fit score: {score}/100.")
    if (industry := (row.get("industry") or "").strip()):
        bits.append(f"Listed industry: {industry}.")
    if (source := (row.get("source") or "").strip()):
        bits.append(f"Discovery source: {source}.")
    personalisation = (row.get("personalization") or "").strip()
    if personalisation:
        # Sellbird's own wording, from an automated read of the company's site.
        # Kept as a research note, never as approved outreach copy.
        bits.append(f"Sellbird's observation (unverified, do not paste as sent copy): {personalisation}")
    bits.append(
        "Before any contact: confirm the recipient is a relevant business contact, "
        "record the eligibility decision, and choose a package."
    )
    return " ".join(bits)


def convert(rows: list[dict], imported: str | None = None) -> tuple[list[dict], dict]:
    """CSV rows -> (Studio records, counts). Never raises on a single bad row."""
    imported = imported or date.today().isoformat()
    records: list[dict] = []
    seen: set[str] = set()
    counts = {"imported": 0, "dropped_opt_out": 0, "dropped_no_name": 0, "merged_duplicate": 0}

    for row in rows:
        status = (row.get("status") or "").strip().lower()
        if status in DROPPED_STATUSES:
            counts["dropped_opt_out"] += 1
            continue

        name = (row.get("company_name") or "").strip()
        if not name:
            counts["dropped_no_name"] += 1
            continue

        email = (row.get("email") or "").strip()[:200]
        # source_url is where the contact was found and can sit on a search
        # engine, a directory or a free mailbox; none of those is this
        # company's domain, so fall back to the email's domain instead.
        host = hostname(row.get("website", ""))
        if not host or host in FREE_MAILBOXES or host in NOT_A_COMPANY_HOST:
            host = domain_from_email(email)
        # Domain first (stable across a change of contact), email as a fallback
        # so a company with no site still gets a stable ID.
        key = host or email or slug(name, "company")
        if key in seen:
            counts["merged_duplicate"] += 1
            continue
        seen.add(key)

        record = {
            # A readable, stable key rather than a slug: "sb-acme-roofing.co.uk"
            # stays recognisable next to the domain in a table.
            "id": "sb-" + re.sub(r"[^a-z0-9.@_-]+", "-", key.strip().lower()).strip("-")[:80],
            "name": name[:160],
            "domain": host[:300],
            "email": email,
            "contact": contact_name(row),
            "stage": STAGE,
            "package": DEFAULT_PACKAGE,
            "next": "Review eligibility and decide whether to prepare a demo",
            "due": "",
            "demo": "",
            "notes": reasons_note(row, imported),
            "ai": None,
            "draft": "",
            "outreachDraft": "",
            "outreachHistory": [],
            "checks": check_flags(),
            "mailPresentation": None,
            "mailLastError": None,
            "mailReplySeen": "",
            "sentAt": "",
            "followupAt": "",
            "resources": [],
            "activity": [f"Imported from Sellbird export · {imported}"],
        }
        # Sellbird exports source_url, not the homepage. Keep the exact page it
        # found as provenance, and add the homepage separately when the two
        # differ, so nobody pastes /contact into an email as "your site".
        source_page = (row.get("website") or "").strip()
        homepage = f"https://{host}/" if host else ""
        page_host = hostname(source_page)
        # Never link to a free mailbox, and drop the source page when the email
        # domain had to replace it: that URL is not this company's site.
        if (page_host in FREE_MAILBOXES or page_host in NOT_A_COMPANY_HOST):
            source_page = ""
        if (url := website_url(source_page, host)):
            on_homepage = hostname(url) == host and urlsplit(url).path in ("", "/")
            record["resources"].append({
                "label": "Company website" if on_homepage else "Page the contact was found on",
                "url": url[:1500],
            })
            if not on_homepage and homepage:
                record["resources"].append({"label": "Company website", "url": homepage})
        elif homepage:
            record["resources"].append({"label": "Company website", "url": homepage})
        if (linkedin := (row.get("linkedin_url") or "").strip()):
            if linkedin.lower().startswith(("http://", "https://")):
                record["resources"].append({"label": "LinkedIn", "url": linkedin[:1500]})

        records.append(record)
        counts["imported"] += 1

    return records, counts


def inside_repo(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def main(argv: list[str] | None = None) -> int:
    root = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(
        description="Convert a Sellbird prospect CSV into a Studio import file.",
    )
    parser.add_argument("csv", type=Path, help="CSV written by `sellbird export`.")
    parser.add_argument("--out", type=Path, required=True, help="Where to write the Studio JSON.")
    parser.add_argument(
        "--existing",
        type=Path,
        help="Existing Studio export to merge into. Records with the same id are kept.",
    )
    parser.add_argument(
        "--allow-in-repo",
        action="store_true",
        help="Permit writing inside this checkout. Off by default: the repository is public.",
    )
    parser.add_argument("--date", help="Override the import date recorded in notes (YYYY-MM-DD).")
    args = parser.parse_args(argv)

    if not args.csv.is_file():
        print(f"Not found: {args.csv}", file=sys.stderr)
        return 2
    if inside_repo(args.out, root) and not args.allow_in_repo:
        print(
            "Refusing to write inside the repository: it is public even where GitHub Pages "
            "excludes a folder. Choose a path outside the checkout, or pass --allow-in-repo "
            "for a deliberately scrubbed test file.",
            file=sys.stderr,
        )
        return 2

    # utf-8-sig: Sellbird writes its company register with a BOM, and a
    # hand-edited CSV from Excel often carries one too.
    with args.csv.open(newline="", encoding="utf-8-sig") as handle:
        rows = list(csv.DictReader(handle))
    if not rows:
        print(f"No rows in {args.csv}", file=sys.stderr)
        return 2

    records, counts = convert(rows, args.date)

    if args.existing:
        try:
            existing = json.loads(args.existing.read_text(encoding="utf-8"))
            if not isinstance(existing, list):
                raise ValueError("expected a JSON array")
        except (OSError, ValueError) as exc:
            print(f"Could not read --existing: {exc}", file=sys.stderr)
            return 2
        known = {r.get("id") for r in existing if isinstance(r, dict)}
        kept = [r for r in records if r["id"] not in known]
        counts["merged_duplicate"] += len(records) - len(kept)
        records = existing + kept

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(records, indent=2) + "\n", encoding="utf-8")

    print(f"Wrote {len(records)} record(s) to {args.out}")
    print(
        "  imported {imported} · opted-out skipped {dropped_opt_out} · "
        "unnamed skipped {dropped_no_name} · duplicates merged {merged_duplicate}".format(**counts)
    )
    print("  Every record needs: contact eligibility check, then a package decision.")
    print("  Import via Studio → Prospects & projects → Import. Keep the file private.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
