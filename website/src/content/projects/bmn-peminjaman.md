---
status: published
title: BMN Peminjaman
category: Asset lending
stage: Implementation reviewed
summary: A borrowing and return workflow for public assets, from catalog selection to documented handover.
stack: [Next.js, TypeScript, Express, Prisma, PostgreSQL]
caseStudy: true
related: be-ready
flow: [Choose an asset, Request a loan, Review and hand over, Confirm the return]
caption: The successful path requires review before handover. A return request and a confirmed return are separate events.
---
## When is an asset available again?

A borrower can report that an item is ready to return before an administrator has inspected it. If the catalog marks the item available immediately, another person may request something that has yet to arrive.

BMN Peminjaman supports applicants and staff who manage public assets. Its workflow covers catalog selection, applications, approval or rejection, handover and return. The system also supports QR codes, PDF documents, notifications and an audit history.

## My contribution

My work focused on administrative permissions, document numbering and automated verification. I contributed changes to how the application checks responsibility for an item and how it handles document numbers. I also added backend checks and a continuous integration workflow for tests and the frontend build.

## Connecting the interface to the record

The Next.js interface presents an action in the context of a loan. Express services handle the decision, and Prisma connects them to PostgreSQL. A useful distinction here is between what the interface displays and what the service can authorize.

A staff member may be able to see that an item exists without being responsible for managing it. The application has to check that responsibility when someone acts on the record. The same distinction applies to a borrower requesting a return and an administrator confirming it.

## How I checked the work

The added checks cover a sign-in and sign-out journey, permitted request origins, and whether the database structure matches the application schema. Some checks require a prepared test database. The workflow also builds the frontend on a clean Linux runner.

These checks cover different failure modes. A successful interface build cannot establish that a return changes the correct record. I would add a workflow test that follows one item from approval to return and compares its availability with the audit history after each decision.
