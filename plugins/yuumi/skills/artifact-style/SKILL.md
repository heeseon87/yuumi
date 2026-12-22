---
name: artifact-style
description: Crayon sketchbook style for HTML artifacts. Use when the user types /yuumi:artifact-style or another skill (yuumi:ww, yuumi:wwtoon) calls it; plain artifact requests do not load it.
version: 2.0.26
---

A crayon _sketchbook_ page: drawings and handwriting sit straight on the paper.

The crayon goes on the objects only: a colored outline, a pale wash, loose hatching. The paper behind them stays bare, and one color means one thing across the page.

Start the page from `assets/starter.html`. It gives only the paper, the fonts, the page width (`main`, 1320px) and the crayon; the rest is yours.

Render with `node <this skill>/assets/check.mjs page.html`. It takes the screenshots, desktop and phone, and lists every text or shape that is cut off, overlapped, hidden, crossed by a line or too small. Fix that list, then look at the screenshots for what a script cannot judge.
