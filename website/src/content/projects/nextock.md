---
status: published
title: Nextock
category: Retail inventory
stage: Local implementation
summary: Inventory, sales and service tickets for a single electronics repair shop.
stack: [JavaScript, Node.js, Express, SQLite]
featured: true
cover: true
caseStudy: true
related: hapiyo
flow: [Start a sale, Check available quantity, Apply stock change, Commit the sale]
caption: The sale owns the transaction. If the requested quantity is unavailable, the stock change fails and the caller can roll back the sale.
---
## One stock count across several workflows

A repair shop may sell an item over the counter or use it while servicing a device. A clerk checking availability needs a consistent answer regardless of which screen last changed the quantity.

Nextock combines a product catalog, a point of sale, stock movements and device service records. The implementation I worked on runs locally for a single shop. A JavaScript interface talks to an Express application on Node.js, with SQLite storing the records.

## My contribution

I consolidated stock increases and deductions that had been handled in multiple controllers. I also worked on the checkout tests. My focus was the handoff between the operation that needs a part and the rule that decides whether the part can leave stock.

## Why the caller owns the transaction

Moving quantity changes into a shared function creates another decision. Should that function commit its changes immediately?

A sale can still fail after the quantity changes. If the stock service commits independently, the caller has to undo a deduction by hand. Instead, the caller passes its active database context into the stock service. The outer operation decides when all related changes are ready to commit.

The deduction checks that enough units remain as part of the update. For example, if only one unit is available, a request for two must fail without leaving a negative balance. This is a business rule shared by the workflows that reduce stock.

## Testing and next steps

The checkout tests cover subtotals, discounts, change due and receipt numbering. They give a starting point for checking that changes to stock handling do not change how a receipt is calculated.

The lesson I take from this work is to separate a reusable rule from the larger operation that uses it. I would extend the regression suite with a failure after a successful deduction and assert that the original stock count is restored.
