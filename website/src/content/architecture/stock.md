---
title: Who commits a stock deduction?
status: published
project: nextock
category: Transaction workflow
classification: Reconstructed from verified implementation
summary: A shared quantity check protects the last unit while the caller remains responsible for completing the sale.
nodes:
  - [0, Caller, Sale transaction]
  - [1, Service, Stock deduction]
  - [2, Decision, Enough units?]
  - [5, Rejected, Insufficient stock]
  - [4, Outcome, Caller rolls back]
  - [3, Accepted, Caller can commit]
edges:
  - [0, 1, delegates, "The sales operation supplies its open database context, the item and the quantity."]
  - [1, 2, checks, "The database update requires an available item with enough units."]
  - [2, 5, "no", "An insufficient balance prevents the deduction and raises a stock error."]
  - [5, 4, aborts, "The failure returns to the caller so the surrounding operation can be rolled back."]
  - [0, 3, on success, "The caller can commit only after deduction and the remaining sale steps succeed."]
---
## Two safeguards with different jobs

Checkout first combines the demand for repeated items. That gives the cashier useful feedback on the whole cart. The stock service still checks availability when it updates the item. An earlier read alone cannot protect the last unit.

## The service cannot finish the sale

The Node.js application passes the active SQLite context into the shared service. A successful deduction does not mean the receipt has been recorded. The left-hand branch summarizes the caller’s success condition. The longer branch follows the insufficient-stock case.

The diagram omits returns, service tickets and unrelated validation failures. A useful regression test would interrupt the sale after deduction and verify that the quantity is restored.
