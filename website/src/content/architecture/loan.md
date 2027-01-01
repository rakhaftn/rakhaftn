---
title: When does a loan end?
status: published
project: bmn-peminjaman
category: Business workflow
classification: Reconstructed from verified implementation
summary: A request, an administrative decision and a physical handover have different consequences for availability.
nodes:
  - [0, Administrator, Review request]
  - [1, Decision, Approved]
  - [3, Outcome, Rejection]
  - [2, Handover, On loan]
  - [5, Borrower, Return request]
  - [4, Return, Confirmed receipt]
edges:
  - [0, 1, approves, "An administrator approves the submitted application."]
  - [0, 3, declined, "A rejected request ends without a handover."]
  - [1, 2, issues, "Staff record physical handover after approval."]
  - [2, 5, requests, "The borrower requests a return while the asset is on loan."]
  - [5, 4, received, "After the borrower requests a return, staff confirm receipt and close the loan."]
---
## Follow the item as well as the request

The applicant and administrator see different parts of one process. An approval is a decision. Handover records a physical event. A return also needs confirmation by the person who receives the item.

## What the record means

A borrower can request a return before the administrator has received the asset. Treating that request as proof of receipt would give the catalog an unreliable signal. Confirmation records the actual return and produces an audit event.

This view simplifies the implemented lending workflow. It omits draft handling, overdue states, bulk decisions and document preparation. It does not specify an organization’s internal approval policy.
