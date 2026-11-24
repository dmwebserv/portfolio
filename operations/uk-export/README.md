# UK export website operating kit

Status: prepared, not sent. Public changes are not deployed. Start with Shibiao; do not build further unsolicited demos until this test has run.

## Workflow
1. QA the public offer and demo on desktop and phone. Use screenshots only as unofficial concepts, not endorsements.
2. Deploy approved site changes. Check HTTPS, demo, proposal and email links on the public domain.
3. Send a personal test email; check reply routing, signature and authentication headers. Do not infer delivery from an SMTP success alone.
4. Verify recipient is a relevant corporate business contact, its country and applicable marketing rules. Public addresses are not blanket consent. UK PECR corporate-subscriber rules differ from sole traders/partnerships; named work contacts can still involve personal data. Overseas rules may differ. Keep a legitimate-interests assessment where applicable. Never use employer-confidential data or imply buying interest. Do not contact if permission/eligibility is uncertain.
5. Send ONE manually reviewed message using templates/outreach.md. Record it in prospects.csv. No tracking pixels, purchased lists or bulk automation.
6. At most one follow-up after 7–10 days; none after objection or opt-out. Record suppression and check before future contact. Delete unnecessary prospect personal data after 90 days without engagement; retain only minimum suppression information needed to honour objections.
7. Interested reply: use discovery questions, then send a completed scope/acceptance email and invoice. No build until written acceptance and cleared deposit.
8. Build in client-owned hosting/domain accounts; request collaborator invitations, never passwords by email. Review factual claims and rights to materials.
9. Two consolidated revision rounds. Written approval, final invoice, cleared payment, then custom-domain launch and handover.
10. Test enquiries end-to-end using approved providers and privacy disclosures. Begin 14-day defect correction window. Offer care only if useful.

## Decisions made
- £295: one page, up to 6 sections and 6 product families, one language, one contact route.
- £695: up to 5 static pages OR one expanded page up to 10 sections, up to 12 product families, 2 specification tables and 6 supplied PDFs. Agree format in writing. Not a stock database or ecommerce system.
- Two revision rounds; a round is one consolidated list within agreed scope.
- Target 5–7 working days / 7–10 working days respectively after deposit, complete approved content and access. Feedback delays pause the schedule.
- Deposit £147.50 / £347.50; same balance before launch, following approval.
- Client-owned static hosting; no recurring build fee, provider fees billed directly to client. Choose a provider whose current terms permit commercial use (e.g. Cloudflare Pages). GitHub Pages is for these read-only concepts, not a blanket promise of free client business hosting.
- £695 includes standard available non-premium .co.uk registration for first year up to £20; confirm actual availability and price before acceptance. Client owns registration. £295 uses an existing domain or client-funded new one.
- £35/month care: up to 30 minutes minor content changes monthly, no rollover, routine link/form checks and standard .co.uk renewal up to £20/year while subscribed. External hosting/mailbox charges excluded. Monthly in advance, cancel before next renewal. No compulsory care.
- No-care: client pays registrar/provider renewal fees directly and manages updates; ad hoc changes quoted before work.
- No SEO ranking, enquiry, revenue, deliverability or compliance-certification guarantees. No invented UK office, UK stock, standards or certifications.
- No mailbox, certified translation, paid advertising, logo design, custom apps, ecommerce, bulk product entry or technical validation included.

## Account-dependent launch gates
- Confirm business invoice identity, service address and VAT status. Never invent a VAT number or charge VAT without the appropriate basis.
- Create GBP deposit/balance invoices in Danny's actual Stripe account; enable only supported and verified methods. Confirm international tax treatment/accounting advice as needed. Do not reuse unrelated homepage payment links.
- Verify email authentication and a public contact address. Source screenshot shows sales@wfastener.com, while prospect domain is lfastener.com: recheck before sending.
- Verify FormSubmit activation/routing and third-party privacy suitability if keeping the proposal form. Direct email remains the reliable fallback. No test submission to a prospect.
- Review existing privacy/refund/general terms alongside project scope; these templates are operational drafts, not a legal compliance opinion.
- Confirm outreach jurisdiction and employer conflict-of-interest rules. No employer materials/accounts used.

## Success test
Send one researched message, one optional follow-up, and log replies, qualified discussions and paid deposits. A click is not a sale. After 3–5 relevant prospects, reassess offer/message before investing in more demo production. Do not lower prices automatically in response to silence.

## File guide
- `templates/outreach.md`: first email, follow-up and interested reply.
- `templates/contact-assessment.md`: contact eligibility/privacy decision record.
- `templates/agreement-and-invoices.md`: written scope, acceptance and invoice setup.
- `templates/onboarding-and-handover.md`: content request, build/launch checks and client emails.
- `templates/care-plan.md`: optional recurring service agreement.
- `prospects.csv`: starter template only; copy into `private/` or your private spreadsheet before adding personal/customer data. Never commit real contact history, objections or invoices.
- `QA.md`: actual checks completed and outstanding gates.
- Public `uk-export-terms.html`: customer-facing scope linked from proposal/general policies.
- `../sellbird/`: optional outreach tooling — a Sellbird config for this ICP, the first-email rules, and the CSV→Studio bridge with its test. See `../sellbird/README.md`. It changes nothing about the manual gates above; it only automates discovery and drafting.

Production hosting excludes `operations/` and `scripts/` via GitHub Pages `_config.yml`. This is not access control: repository files may still be public on GitHub, so never store confidential data here.
