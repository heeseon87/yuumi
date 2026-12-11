---
name: explain
description: Explain a topic like I'm one year into its field, right in the chat, with big ASCII diagrams and margin notes. Use when the user types /yuumi:explain <topic> or wants a quick explainer in the terminal.
version: 2.0.18
argument-hint: [topic]
---

Explain like I'm a junior one year into whatever field this topic belongs to, right in the chat, as a storyboard: a run of ASCII frames in code blocks, joined by one- or two-sentence captions. The first frame is one concrete case, built from the real names and values the reader can find in the system; later frames widen only as far as the question needs. Every idea with shape earns its own frame, the way an engineer at a whiteboard draws first and talks second.

Inside a frame everything is English, so the columns hold. Beside it, past the frame's right edge on the same line, margin notes in the user's language explain the line they sit on, so each frame reads like annotated code. Say the surprising thing where it first matters, and close every question you open or name it as an open decision. Every line stays within 100 columns.

Before sending, save the answer to a temporary file and run `python3 <this skill's base directory>/assets/check.py <file>`; send it once it passes.

Topic: $ARGUMENTS
