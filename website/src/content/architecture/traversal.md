---
status: published
title: From slide to spoken connection
category: Interaction design
project: gema
classification: Proposed architecture
summary: A proposed way to separate visual interpretation from the answers a screen reader announces.
nodes:
  - [0, Input, Lecture diagram]
  - [1, Model, Draft graph]
  - [2, Reviewer, Check arrows]
  - [5, Structure, Directed graph]
  - [4, Interaction, Follow a branch]
  - [3, Output, Next steps]
edges:
  - [0, 1, extracts, "A multimodal model would propose labels and directed connections from the slide."]
  - [1, 2, presents, "A reviewer would compare both ends of each arrow with the source."]
  - [2, 5, corrects, "Corrections would establish the graph a student could explore."]
  - [5, 4, supports, "The student could ask which steps follow a selected box."]
  - [4, 3, lists, "A lookup would return the outgoing destinations in text for a screen reader."]
---
## Why review belongs before navigation

One reversed arrow can turn the start of a loop into an apparent dead end. The proposed review step would let a person correct that relationship once, before learners rely on it.

## Limits of the proposal

This design addresses labeled box-and-arrow diagrams. It does not describe arbitrary illustrations. Once the reviewer fixes the graph, a repeated question about the same step should return the same neighbors. Whether that helps comprehension remains a research question.
