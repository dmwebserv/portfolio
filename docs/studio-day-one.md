# studio-day-one.md — first real enquiry, in Studio

**Status: DRAFT — not yet verified against the deployed Studio.** Steps below that I could not
confirm are marked `[CHECK]`. Correct this page once you have walked it on a real screen.

Purpose: the shortest path from "an enquiry arrived" to "one Studio record that actually means
something", without inventing data or moving supplier history.

---

## Before you start

- Studio is a private operating tool. It is **not** the public website and not the client's site.
- One record per real opportunity. Do not create sample customers to "test" it — that pollutes
  the numbers you are trying to read later.
- If something looks wrong, stop and note it. A broken save is easier to fix before you have
  typed a brief into it.

## 1. Open Studio

1. Go to `https://dm-studio-cqa.pages.dev` (that host is correct; the display-name host is not).
2. Sign in with your owner account.
3. `[CHECK]` Confirm you land on **Today** and that it shows your existing records, not seeded
   examples.

## 2. Create the record for this enquiry

1. `[CHECK]` Find the create/new-project action (the workspace uses a project sheet with
   **Edit details**).
2. `[CHECK]` Set **Service** to `Website` (or `Web app` if it is a tool, never `Supplier` —
   that path is the old supplier workflow and it blocks general services).
3. Record:
   - Name: the business name, or the person's name if they have no business name yet.
   - Source: **where it actually came from** — a channel post, an introduction, a search. Not
     "email", the source is what caused the email.
   - Estimate: leave it blank until you have quoted. Blank shows as *Not quoted*, which is
     honest. Do not guess a number to make the screen look complete.
   - Next action + date: one concrete action, one realistic date. "Ask for their photos by
     Thursday", not "follow up".
4. Save and wait for the status to say saved, then reload to confirm it persisted.
   `[CHECK]` exact save wording.

## 3. Reply, then fill in the brief

1. Draft the reply using `operations/replies/enquiry-reply-prompt.md`.
2. Send it **from your own email**, not from Studio. Studio does not send or auto-follow-up.
3. When they answer, come back and fill the delivery desk: outcomes, included, excluded,
   revision rounds, acceptance tests, dependencies.

## 4. When they accept

1. Send the written quote (scope, exclusions, price, 50/50 split, timing).
2. Wait for written acceptance. Then wait for the deposit to actually clear.
3. Only then tick the acceptance and payment milestones — and only against real evidence,
   never because a stage name says so.
4. Record actual money in Business as cumulative cash. Estimates are not cash, and cash minus
   costs is not profit.

## 5. Build and hand over

1. Build in a private repository, not on the client's live domain.
2. Preview link, exact test list, written approval.
3. Launch checks: HTTPS, mobile, contact form actually delivering, rollback recorded.
4. Handover: account ownership, recovery instructions, what is and is not included.

Then, and only then, the record is done.

---

## What this page deliberately does not do

- It does not import email. You create the record by hand after reading a real enquiry.
- It does not verify payments. Check the actual account.
- It does not use the supplier sender. General-service records cannot and should not queue
  supplier mail.
- It does not decide your prices. Those live on Notion page **07 — Pricing & Scope Boundaries**.

## If something breaks

- **Save fails or a conflict warning appears:** export or copy your notes privately before
  reloading, then reload. Do not keep typing into a stale tab.
- **A tool or panel is missing:** reload once. If it is still missing, it is a deployment issue —
  tell me, don't retype the brief somewhere else.
- **Record type is wrong:** create a separate record with the right service. Do not overwrite a
  supplier record to reuse it.
