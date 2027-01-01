---
status: published
title: Which payments belong in the drawer?
category: System analysis
kind: Project engineering note
project: hapiyo
summary: Turning a cashier’s closing balance into a requirement that can be tested under concurrent use.
---
## Define the number before the query

A café manager can ask for the day’s sales while a cashier asks how much cash should be in the drawer. A card payment changes the first answer and leaves the second alone. Summing receipts would collapse that distinction.

For the payment portion of reconciliation, I ask which cash session owns the payment, how the customer paid and whether the session accepted it before closing. Each question rules out a different mistake.

## Draw the difficult interval

Imagine a close operation reading the current total. Before it records the close, another request accepts a cash payment. Both screens could show success while the recorded balance omits a payment. The gap between reading and closing is where the business rule needs protection.

A useful acceptance rule is that a payment accepted into a session must appear in its reconciliation exactly once. If closing wins, the application must prevent a later payment from silently entering the closed session.

## Check the outcome from both sides

Hapiyo’s transaction tests include overlapping checkout and close operations. To interpret a run, start with the payment outcome, identify its session and compare that evidence with the closing record. A response code by itself cannot establish the balance.

Non-cash sales and repeated requests deserve separate checks. One tests classification, the other tests whether a retry changes the financial record twice. A release candidate still needs review by the people who resolve real cash discrepancies.
