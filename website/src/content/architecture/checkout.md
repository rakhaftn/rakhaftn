---
title: From cart to ingredient ledger
status: published
project: hapiyo
category: Component architecture
classification: Reconstructed from verified implementation
summary: How checkout turns a list of products into a sale, stock movements and an order within one transaction.
nodes:
  - [0, Interface, Cashier cart]
  - [1, Service, Checkout]
  - [2, Rule, Open session]
  - [5, Record, Sale and lines]
  - [4, Service, Recipe deduction]
  - [3, Records, Stock and order]
edges:
  - [0, 1, submits, "The cashier submits products and quantities. Checkout prepares the lines and prices."]
  - [1, 2, checks, "The transaction checks the cashier’s open session before recording payment."]
  - [2, 5, permits, "An open session allows the service to create the sale and its lines."]
  - [5, 4, supplies, "The service passes the transaction reference and quantities to recipe deduction."]
  - [4, 3, records, "Deduction writes inventory movements. Checkout then creates the order in the same transaction."]
---
## Where the transaction begins

A drink appears once on a receipt but may consume several ingredients. The cashier should never have to record both versions of the event. This view follows the application from the React cart through the NestJS checkout service to the PostgreSQL writes managed by Prisma.

## Why the boundary matters

The checkout service coordinates the operation. The recipe service calculates ingredient requirements within that operation. If an order cannot be recorded after stock has changed, a shared transaction lets the database discard the incomplete work.

The final box groups two kinds of records for readability. It does not represent a second database or a separate service. Later cash reconciliation and notifications are outside this view.
