---
status: published
title: Hapiyo
category: Café operations
stage: Release candidate
summary: A café checkout system that connects each sale to ingredient stock and the cashier’s closing balance.
stack: [TypeScript, NestJS, React, PostgreSQL, Prisma]
featured: true
cover: true
caseStudy: true
related: nextock
flow: [Build the cart, Read prices and recipes, Record sale and deductions, Reconcile the drawer]
caption: Checkout records the sale and ingredient changes together. Closing later reconciles the cash payments for that session.
---
## One order, two balances

A cashier sees a drink on the receipt. The stockroom sees several ingredients leaving inventory. At closing time, the person counting the drawer needs a third view of the same event. A card payment counts as revenue but puts no cash in the drawer.

The requirement was to connect those views without asking café staff to enter the sale twice. Cashiers need to take payment, stock staff need a movement history, and managers need a way to investigate a difference at close.

## My contribution

I worked on the checkout and cash-session logic, including how the cart reads prices and recipes. I grouped those lookups across the cart and kept a consistent order for inventory updates. I also worked on opening and closing cash sessions and the tests around them.

## From specification to checkout

The requirements separate recipe deductions, cancellations and stock history. Those distinctions matter when translating a receipt into database writes. Two drinks may share an ingredient, and a cashier may add the same item to the cart more than once.

The React interface sends the order to a NestJS application. The checkout service combines repeated quantities and uses the recipe rules to determine deductions. A PostgreSQL transaction through Prisma keeps the sale and ingredient changes together. If the operation fails, staff should never have to reconcile a recorded sale against a missing deduction.

## The closing-time race

Consider a cashier accepting payment at the same moment a colleague closes the session. Reading a total and closing later can leave a gap where a payment is accepted but never counted.

The transaction suite includes a test that submits the two operations concurrently. It also exercises duplicate requests, repeated cart items, non-cash payments and independent review of a surplus. Each scenario checks a business outcome that a successful HTTP response alone cannot establish.

## What I learned

A single “total” is ambiguous until the team agrees on payment method, time window and ownership. My approach is to write the reconciliation rule before deciding how to aggregate the records.

The reviewed version is a release candidate. Technical checks and business acceptance are separate milestones. A useful next step is to walk through cash discrepancies with the people responsible for closing.
