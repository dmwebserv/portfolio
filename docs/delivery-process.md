# Email-first delivery process

## 1. Enquiry
The public form captures service, current setup, optional budget/timing, name, email and problem. No phone number is required. A direct mailto alternative exists. FormSubmit remains the external delivery provider; there is no automatic Studio import yet. Until integrated, create/update a Studio record only after reviewing a real enquiry, avoiding duplicates. Never treat a thank-you-page view as a confirmed enquiry or sale.

## 2. Suitability
Reply by email with a short summary and only missing questions. Establish the desired result, content, ownership, budget, deadlines, integrations, data sensitivity and ongoing obligations. Decline or rescope emergency/daytime-critical work beyond actual capacity. Do not require a call by default.

## 3. Written scope and payment
Confirm deliverables, exclusions, revisions, acceptance criteria, dates, customer dependencies, payment milestones, cancellation/refunds, ownership and third-party costs. Do not start unpaid speculative work. Use an agreed payment request only after checking it matches the scope; don't assume existing public Stripe links have been verified.

## 4. Delivery and review
Use the relevant repository and permitted working branch; keep client sites separate for handover. Implement the agreed milestone, test desktop/mobile, keyboard, links and forms with mocked APIs where practical. Send preview to the customer only with approval. Record acceptance and scope changes.

## 5. Launch
Back up, record rollback, deploy deliberately, check actual public version, verify authorisation/privacy and run owner-approved end-to-end tests. Leave a simple account/provider ownership and recovery guide. No production secrets in source/chat. Public source is not a place for customer data.

## 6. Handover / optional care
Customer can stop at handover. If care is chosen, define allowance, exclusions, response times and renewal/cancellation before enrolling. Ops monitoring enrolment is not a payment. Maintain one actionable issue per problem; no need to read every successful check. Reports must distinguish measured observations, proxies, unknowns and actual work performed.

## Enquiry launch verification (pending owner-authorised live test)
1. Confirm domain/site shows the merged version and links match the intended mailbox.
2. Confirm form provider activation/configuration in its authorised account, without sharing secrets.
3. With approval, submit one clearly labelled test enquiry with non-sensitive dummy content.
4. Check provider result, actual receipt and reply route; record each separately. A redirect alone proves none of inbox placement.
5. Check direct email fallback and delete test data under the normal retention process. Do not add tracking or change DNS to fix an unproven diagnosis.
