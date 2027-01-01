---
status: published
title: What follows this box?
category: Accessibility
kind: Research proposal
project: gema
summary: How Gema would test whether navigating individual connections helps a reader understand a diagram.
---
## A question about direction

Imagine a lecture slide with three steps. A learner submits a draft, a reviewer checks it, and an accepted draft goes to publication. A rejected draft returns to editing. Hearing the names of the steps leaves a crucial question open. Can the learner reach publication without passing through review again?

This illustrative example captures the problem Gema proposes to study for blind and low-vision students. A spoken description unfolds in a fixed order. A reader checking a loop may want to revisit one junction several times.

## Separate recognition from navigation

The proposed model would identify boxes and arrows. A person would check the draft against the slide. For the rejection path, that means verifying the source, destination and direction even if every label is correct.

The navigation layer could then answer a narrower question by looking up the outgoing connections of a selected node. The model would have no need to reinterpret the slide each time the learner asks where to go next.

## What the comparison would measure

- **Extraction accuracy.** Compare recognized boxes and directed connections separately. Correct text can coexist with reversed arrows.
- **Review effort.** Measure the time needed to inspect and correct a draft. An accurate final graph can still demand considerable preparation.
- **Comprehension.** Compare response accuracy and time for diagram questions using graph navigation and a text description.

## What remains open

A faster answer might reflect easier navigation or a missed branch. Time and correctness need to be interpreted together. These measures belong to a proposed evaluation. No learner outcomes are reported here.
