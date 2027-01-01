---
status: published
title: BE-READY
category: Disaster preparedness
stage: Implementation reviewed
summary: Interactive lessons and assessments about how people make decisions during emergencies.
stack: [Next.js, React, TypeScript, Supabase, PostgreSQL]
caseStudy: true
related: gema
flow: [Choose answers, Capture on submit, Save the attempt, Review results]
caption: The submit action captures the learner’s current choices. Recovery after a reload follows a separate path.
---
## The last answer matters

BE-READY combines disaster preparedness with behavioral economics. Learners explore decision biases, respond to scenarios, complete assessments and review their results. A checklist gives them a way to revisit preparedness tasks.

One deceptively small interaction matters throughout that journey. A learner can change the last answer and immediately press Submit. The saved attempt should reflect what the learner saw at that moment.

## My contribution

I worked on sign-in and the assessment completion flow. I changed how answers move from the assessment page into the persistence logic and worked on the fallback for a completed assessment after a reload.

## Choosing the right moment to save

React can render the completed screen while other effects are still catching up. Reading a second copy of the answers from browser storage adds another timing dependency. A completion flag tells the application that the learner is done, but it does not identify which answers the learner submitted.

The submit handler takes a snapshot of the current answers and passes it directly to the save function. The Next.js application records an attempt and its individual responses through Supabase with PostgreSQL. Keeping the attempt distinct from its responses supports both a result summary and a question-level record.

## Recovery and validation

A second path handles a reload after completion. The client tracks whether a save has already started so the normal submission and recovery paths do not both initiate a write during the same interaction. This client guard alone cannot guarantee a single write across independent browser sessions.

I would test a last-second answer change, a double submission and a reload during a save. For each, I would compare the final choices with the stored responses and check the number of attempts. These are proposed checks. I have not verified a complete end-to-end test run for this flow.

The design lesson is to capture the user’s decision at the action that commits it. The screen that follows should display the outcome.
