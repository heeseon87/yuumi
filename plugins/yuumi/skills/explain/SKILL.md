---
name: explain
description: Explain a topic like I'm one year into its field, right in the chat, as a few big ASCII cartoons with very few words. Use when the user types /yuumi:explain <topic> or wants a quick explainer in the terminal.
version: 2.0.33
argument-hint: [topic]
---

Explain like I'm a junior one year into the field this topic belongs to, right in the chat, as ASCII cartoons. A cartoon amplifies by simplifying: it draws the one thing that makes the point, big, and everything else shrinks to a blank shape or leaves the picture.

Open with the one sentence I should walk away with, then draw the few steps that lead there. Each step is one picture, and its heading is that step as a full sentence in my language. The pictures carry one small running example with real names and values, taken from my system when the topic lives there. End with one line that names what you left out, so I can ask for it.

**Draw things, so that I look before I read.** Every part of the topic gets a shape that looks like what it is and keeps that shape in every picture: a person as `(o_o)`, a server as a box, a database as a can, a queue as a pipe with items in it. Where a few characters cannot make the likeness, as with a lock, the drawing is a box with the name in it: `[LOCK: A]`, held by A. What happens shows in the shapes too: an empty slot, a full one, a blocked arrow, a pile that grew, a bar twice as long. A state that has no shape is one word on the part itself: `waiting`, `idle`, `dead`. A face only says that this is a person, and stays `(o_o)`. Draw with plain ASCII plus box-drawing, block and arrow characters (┌ ─ ┐ │ ╭ ╮ █ ░ ▼); an emoji shifts the columns.

**Spend detail only on the point.** The part the heading talks about is drawn in full; its neighbours are an empty box with a name, and many of the same thing are two or three and a `⋮`. A picture shows only what is new in it.

**Few words.** Inside the drawing, labels of a word or two in English, so the columns hold. Beside it, past the right edge, a short margin note in my language where the picture cannot say it alone. The heading and the margin notes are all the text a picture has.

Topic: $ARGUMENTS
