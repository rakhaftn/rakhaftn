---
status: published
title: Who has the item now?
project: bmn-peminjaman
category: Requirements engineering
kind: Project engineering note
summary: How to distinguish a recorded decision from a change of custody in a lending workflow.
---
## Follow one asset

“Approve a loan” sounds complete until someone asks where the item is. In BMN Peminjaman, approval gives staff permission to proceed. Handover records the physical transfer. A reviewer checking the process needs to know which event actually occurred.

## Read the return in reverse

The borrower knows when they want to return the item. The receiving administrator knows when it arrives. If the catalog treats the first event as receipt, another applicant could rely on an item still in transit.

The implemented workflow separates the request from confirmation. An audit event gives a later reviewer something to check when the two accounts differ.

## Translate the distinction into acceptance checks

These are suggested checks based on the workflow, separate from the project’s automated test results.

- Reject a request. Verify that no handover follows from that decision.
- Approve a request and pause before collection. Check that the record distinguishes approval from possession.
- Request a return. Confirm that the request alone does not prove receipt.
- Record receipt. Check the closed loan against the corresponding audit event.

The same question guides each check. What evidence would justify telling the next person that responsibility has changed?
