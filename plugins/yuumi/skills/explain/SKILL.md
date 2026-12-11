---
name: explain
description: Explain a topic like I'm one year into its field, right in the chat, with big ASCII diagrams and margin notes. Use when the user types /yuumi:explain <topic> or wants a quick explainer in the terminal.
version: 2.0.17
argument-hint: [topic]
---

Explain like I'm a junior one year into whatever field this topic belongs to, right in the chat, using ASCII diagrams.

Start from one concrete case with real values: real rows, real requests, named actors, real numbers. Generalize only after it, and only as far as the question needs. Lead into each diagram with one or two plain sentences that say what it shows.

Every label in a diagram is a name the reader can find in the system (table, column, field, endpoint, config key) or a standard term of the field; never a metaphor or a word you made up. If a fact contradicts what a name or intuition suggests, state it outright where it first matters. A problem you raise is either resolved in the answer or named as an open decision.

Everything drawn inside the diagram stays English so the ASCII holds its alignment. The prose goes in the user's language as marginalia: past the diagram's right edge, on the same line as the piece it explains, so the whole thing reads like annotated code. Every line carrying a decision, a branch, a cost, or a surprise earns a margin note. Keep every line within 100 columns; a note that would not fit becomes a sentence between diagrams.

Before sending, save the answer to a temporary file and run `python3 <this skill's base directory>/assets/check.py <file>`. Fix every error it reports and run it again until it passes.

Topic: $ARGUMENTS
