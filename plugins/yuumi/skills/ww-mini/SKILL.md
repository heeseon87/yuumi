---
name: ww-mini
description: Mini yuumi:ww. Picture explainer of a topic as a crayon-style HTML artifact, with comic strips where they fit, written as a short story text that a script draws. Use when the user types /yuumi:ww-mini <topic>; plain explain or artifact requests do not load it.
version: 2.0.31
argument-hint: [topic]
effort: low
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/assets/draw.mjs" *)
---

# ww-mini

`yuumi:ww` in seconds: explain like I'm three years into this topic's field, with big pictures and few words.

Topic: $ARGUMENTS
If that names no subject, explain the work in this conversation.

!`node "${CLAUDE_SKILL_DIR}/assets/draw.mjs" --guide "${CLAUDE_SKILL_DIR}/assets/draw.mjs"`

## The story

Three or four drawings, 30 lines at most, or 40 when two of them are strips. Carry one small running example with real names and values through every drawing, and pick for each point the drawing that shows it without a sentence:

- **What happens, one step after another,** such as a failure, an attack or a misunderstanding between two parts, is a strip: three or four panels, one step each. The characters tell it themselves, in balloons of up to 25 letters. Give the lead characters shapes that look like what they are.
- **What has no order,** such as a comparison, a structure or amounts, is one of the other drawings.

The topic decides the mix: a page may be all strips or have none. When the user asks for a comic, tell everything that has steps in strips.

!`node "${CLAUDE_SKILL_DIR}/assets/draw.mjs" --guide`
