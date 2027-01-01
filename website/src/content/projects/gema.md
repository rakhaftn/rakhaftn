---
status: published
title: Gema
category: Accessible learning
stage: Research proposal
summary: A proposed way for blind and low-vision students to trace connections in lecture diagrams with a screen reader.
stack: [Next.js, Multimodal AI, Directed graphs]
featured: true
cover: true
caseStudy: true
related: be-ready
flow: [Lecture diagram, Proposed graph, Human verification, Guided traversal]
caption: Proposed research workflow. A reviewer would check each arrow against the slide before a student could navigate the graph.
---
## What a list of labels leaves out

Consider a flowchart where a failed check sends the reader back to an earlier step. A text alternative can name every box and still leave a student unable to tell where that loop begins. The direction of the arrow carries part of the lesson.

Gema is a research proposal about access to digital box-and-arrow diagrams in lecture slides. The question is whether students using a screen reader can understand branches and cycles more accurately when they can explore the relationships directly.

## A graph that someone can check

The proposed design uses a multimodal model to identify labeled boxes and the arrows between them. Each box becomes a node. Each arrow becomes a directed connection with a start and an end.

A reviewer would compare those connections with the original diagram and correct them. A student could then ask what follows a particular step. The system would look up outgoing connections in the verified graph, giving the same answer each time for the same graph.

That division of work matters. Recognizing a label correctly is insufficient if an arrow points the wrong way. A model can help prepare a draft while a person checks the structure that learners will depend on.

## Proposed evaluation

The proposal separates three questions.

- **Extraction:** Which boxes and directed connections did the model identify correctly?
- **Review:** How long does it take a reviewer to find and correct structural errors?
- **Learning:** How accurately and quickly can a student answer questions about the diagram using graph navigation compared with a text description?

These are planned measures. No participant results or accessibility certification are claimed. A useful next step would be to test how easily a learner can return to a previous branch using only the keyboard and a screen reader.
