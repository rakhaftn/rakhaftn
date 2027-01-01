---
status: published
title: Saving the final answer
category: Data flow
project: be-ready
classification: Reconstructed from verified implementation
summary: How an assessment preserves the learner’s choices when the screen switches to results.
nodes:
  - [0, Interaction, Submit answers]
  - [1, Data, Final choices]
  - [2, Client, Save handler]
  - [5, Application, Results handler]
  - [4, Record, Attempt]
  - [3, Records, Responses]
edges:
  - [0, 1, captures, "The submit action takes a snapshot of the answers currently selected."]
  - [1, 2, supplies, "React passes the snapshot directly into the persistence logic."]
  - [2, 5, sends, "The application receives the submitted choices for this assessment."]
  - [5, 4, creates, "The handler records the attempt through Supabase."]
  - [4, 3, links, "The attempt identifies which submission the individual responses belong to."]
---
## The boundary between a choice and a result

A learner may change an answer just before submitting. Reading a saved copy from browser storage could miss that change. Passing the current choices directly avoids relying on the timing of a second update.

## Where recovery differs

The diagram follows ordinary submission through to PostgreSQL. A separate recovery path handles reloads after completion. The client checks whether saving has begun to avoid starting both paths together.

This check is local to the client. It cannot rule out a duplicate attempt from another session. The order of the writes alone also tells us little about what survives if a response fails to save.
