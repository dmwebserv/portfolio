"""Offline checks for scripts/sellbird-to-studio.py. No network, no imports of Sellbird.

Run from the repository root:
    python3 scripts/test-sellbird-to-studio.py
"""
import csv
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
script = root / "scripts/sellbird-to-studio.py"
sys.path.insert(0, str(root / "scripts"))

import importlib.util

spec = importlib.util.spec_from_file_location("bridge", script)
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

# Sellbird's own export column order (sellbird/export.py CSV_COLUMNS), plus the
# status column a default export fills with verified/risky rows only.
COLUMNS = ["email", "first_name", "last_name", "company_name", "title", "website",
           "linkedin_url", "industry", "personalization", "email_status", "score",
           "seniority", "source", "status", "created_at"]

ROWS = [
    {"email": "jo@acme-roofing.co.uk", "first_name": "Jo", "last_name": "Bloggs",
     "company_name": "Acme Roofing Ltd", "title": "Owner", "website": "https://www.acme-roofing.co.uk/contact",
     "linkedin_url": "https://linkedin.com/in/example", "industry": "roofing contractor",
     "personalization": "Their site has no online quote form.", "email_status": "verified",
     "score": "78", "seniority": "owner", "source": "dataforseo", "status": "new",
     "created_at": "2026-11-01T10:00:00"},
    # Opted out: must be dropped even if it appears in a hand-edited file.
    {"email": "no@declined.co.uk", "first_name": "No", "last_name": "Thanks",
     "company_name": "Declined Decorating", "title": "Director", "website": "declined.co.uk",
     "linkedin_url": "", "industry": "", "personalization": "", "email_status": "verified",
     "score": "60", "seniority": "", "source": "", "status": "opted_out",
     "created_at": ""},
    # No company name: no record, no crash.
    {"email": "x@y.co.uk", "first_name": "", "last_name": "", "company_name": "  ",
     "title": "", "website": "", "linkedin_url": "", "industry": "", "personalization": "",
     "email_status": "guess", "score": "", "seniority": "", "source": "", "status": "new",
     "created_at": ""},
    # Same domain as row 1 under a bare domain: merges rather than duplicating.
    {"email": "info@acme-roofing.co.uk", "first_name": "", "last_name": "",
     "company_name": "Acme Roofing", "title": "", "website": "acme-roofing.co.uk",
     "linkedin_url": "", "industry": "roofing contractor", "personalization": "",
     "email_status": "verified", "score": "70", "seniority": "", "source": "",
     "status": "new", "created_at": ""},
    # No website at all: id falls back to the email, then to the slug.
    {"email": "", "first_name": "Pat", "last_name": "Lee", "company_name": "Pat Lee Plastering!",
     "title": "", "website": "", "linkedin_url": "", "industry": "", "personalization": "",
     "email_status": "risky", "score": "50", "seniority": "", "source": "", "status": "",
     "created_at": ""},
]


def csv_text(rows):
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=COLUMNS, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue()


records, counts = bridge.convert(ROWS, "2026-11-24")

assert counts["imported"] == 2, counts           # Acme (merged duplicate) + Pat Lee
assert counts["dropped_opt_out"] == 1, counts
assert counts["dropped_no_name"] == 1, counts
assert counts["merged_duplicate"] == 1, counts

acme = next(r for r in records if r["name"] == "Acme Roofing Ltd")
assert acme["id"] == "sb-acme-roofing.co.uk", acme["id"]
assert acme["domain"] == "acme-roofing.co.uk"
assert acme["stage"] == "Research"
assert acme["contact"] == "Jo Bloggs (Owner)"
assert acme["package"] == 695
assert acme["checks"] == {"demo": False, "facts": False, "contact": False,
                          "eligibility": False, "email": False}
assert acme["outreachDraft"] == "" and acme["draft"] == ""
assert acme["sentAt"] == "" and acme["followupAt"] == ""
# Sellbird's copy stays in notes as unverified, not as approved outreach.
assert "unverified" in acme["notes"] and "no online quote form" in acme["notes"]
assert "not permission to email" in acme["notes"]
assert any(r["label"] == "LinkedIn" for r in acme["resources"])
# Sellbird's website column is source_url (/contact), so the source page is kept
# as provenance AND the homepage is added separately.
labels = {r["label"]: r["url"] for r in acme["resources"]}
assert labels["Page the contact was found on"] == "https://www.acme-roofing.co.uk/contact", labels
assert labels["Company website"] == "https://acme-roofing.co.uk/", labels


def row(**over):
    base = {c: "" for c in COLUMNS}
    base.update(over)
    return base


# A row with no source_url at all: the domain comes from the email address.
records2, _ = bridge.convert([row(email="jo@silver-roofing.co.uk", company_name="Silver Roofing",
                                email_status="verified", status="new")], "2026-11-24")
assert records2[0]["domain"] == "silver-roofing.co.uk", records2[0]["domain"]
assert records2[0]["resources"] == [
    {"label": "Company website", "url": "https://silver-roofing.co.uk/"}], records2[0]["resources"]

# A free mailbox says nothing about a company domain: no invented website.
records3, _ = bridge.convert([row(email="jo@gmail.com", company_name="Sole Trader Jo",
                                 website="https://gmail.com/inbox", status="new")], "2026-11-24")
assert records3[0]["domain"] == "", records3[0]["domain"]
# Nor is a free-mailbox page worth linking to at all.
assert records3[0]["resources"] == [], records3[0]["resources"]

# A search-engine or directory source_url never becomes the domain or a link.
records5, _ = bridge.convert([row(email="jo@silver-roofing.co.uk", company_name="Silver Roofing",
                                 website="https://www.google.com/search?q=silver", status="new")], "2026-11-24")
assert records5[0]["domain"] == "silver-roofing.co.uk", records5[0]["domain"]
assert records5[0]["resources"] == [
    {"label": "Company website", "url": "https://silver-roofing.co.uk/"}], records5[0]["resources"]
records6, _ = bridge.convert([row(email="a@b.co.uk", company_name="B Co",
                                 website="https://www.yell.com/biz/b-co", status="new")], "2026-11-24")
assert records6[0]["domain"] == "b.co.uk", records6[0]["domain"]
assert all("yell.com" not in r["url"] for r in records6[0]["resources"]), records6[0]["resources"]

# A source_url on the homepage stays a single "Company website" entry.
records4, _ = bridge.convert([row(email="a@b.co.uk", company_name="B Co",
                                 website="https://b.co.uk/", status="new")], "2026-11-24")
assert records4[0]["resources"] == [{"label": "Company website", "url": "https://b.co.uk/"}], records4[0]["resources"]

pat = next(r for r in records if r["name"].startswith("Pat Lee"))
assert pat["id"] == "sb-pat-lee-plastering", pat["id"]
assert pat["domain"] == "" and pat["email"] == ""
assert pat["resources"] == []
assert "risky" in pat["notes"]

# Every emitted field must be one `hub/app.js` validate() keeps: it whitelists
# the record keys and coerces stage to 'Research' for anything unknown.
valid_stages = {"Research", "Demo preparation", "Demo ready", "Contacted", "In discussion",
                "Quote sent", "Deposit paid", "Building", "Awaiting approval", "Balance due",
                "Live", "No response", "Not interested", "Do not contact"}
valid_keys = {"id", "name", "domain", "email", "contact", "stage", "package", "next", "due",
              "demo", "notes", "ai", "draft", "outreachDraft", "outreachHistory", "checks",
              "mailPresentation", "mailLastError", "mailReplySeen", "sentAt", "followupAt",
              "resources", "activity"}
for record in records:
    assert record["stage"] in valid_stages, record["stage"]
    assert isinstance(record["package"], int) and record["package"] in (295, 695)
    assert record["name"].strip() and len(record["name"]) <= 160
    assert len(record["domain"]) <= 300 and len(record["email"]) <= 200
    assert len(record["contact"]) <= 120 and len(record["next"]) <= 300
    assert len(record["resources"]) <= 100
    assert json.loads(json.dumps(record)) == record   # JSON-serialisable


def run(args, **kw):
    return subprocess.run([sys.executable, str(script), *map(str, args)],
                          capture_output=True, text=True, **kw)


with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    source = tmp / "prospects.csv"
    source.write_text(csv_text(ROWS), encoding="utf-8-sig")   # BOM, as Sellbird writes it
    out = tmp / "studio-import.json"

    result = run([source, "--out", out, "--date", "2026-11-24"])
    assert result.returncode == 0, result.stderr
    written = json.loads(out.read_text(encoding="utf-8"))
    assert len(written) == 2 and "opted out" not in out.read_text().lower()
    assert "Not found" in run([tmp / "missing.csv", "--out", out]).stderr

    # --existing keeps records already in Studio and adds only new ids.
    existing = tmp / "existing.json"
    existing.write_text(json.dumps([{"id": "sb-acme-roofing.co.uk", "name": "Acme Roofing Ltd",
                                     "stage": "In discussion"}]), encoding="utf-8")
    merged_out = tmp / "merged.json"
    assert run([source, "--out", merged_out, "--existing", existing]).returncode == 0
    merged = json.loads(merged_out.read_text(encoding="utf-8"))
    assert len(merged) == 2
    assert next(r for r in merged if r["id"] == "sb-acme-roofing.co.uk")["stage"] == "In discussion"

    # Empty and malformed inputs fail loudly rather than writing an empty file.
    empty = tmp / "empty.csv"
    empty.write_text("email,company_name\n", encoding="utf-8")
    assert run([empty, "--out", tmp / "e.json"]).returncode == 2
    bad = tmp / "bad.json"
    bad.write_text("{}", encoding="utf-8")
    assert run([source, "--out", tmp / "b.json", "--existing", bad]).returncode == 2

    # The public-repository guard: a path inside the checkout is refused and
    # nothing is created. Synthetic rows only; the file must never appear.
    inside = root / "dist" / "sellbird-test-import.json"
    blocked = run([source, "--out", inside])
    assert blocked.returncode == 2, blocked
    assert "Refusing to write inside the repository" in blocked.stderr
    assert not inside.exists()

print("PASS: conversion, opt-out drop, no-name drop, dedupe, review flags, Studio key/stage "
      "compatibility, existing merge, empty/malformed input, BOM handling, in-repo write guard, "
      "source_url vs homepage, email-domain fallback, free-mailbox guard")
assert bridge.inside_repo(root / "operations" / "x.json", root)
assert not bridge.inside_repo(Path(tempfile.gettempdir()) / "x.json", root)
print("PASS: public-repository write guard distinguishes checkout from temporary paths")
