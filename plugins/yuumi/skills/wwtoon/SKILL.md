---
name: wwtoon
description: Comic-strip explainer of a topic as a crayon-style HTML artifact, for someone three years into its field. Use when the user types /yuumi:wwtoon <topic>; plain explain or artifact requests do not load it.
version: 2.0.26
argument-hint: [topic]
---

# wwtoon

`yuumi:ww`, told as a comic strip.

Topic: $ARGUMENTS

Load the `yuumi:ww` skill with this topic and follow all of it, drawing the page as comic strips that look like `assets/strip.jpg`.

- **Cast.** The real parts of the topic are the characters. Each keeps its real name, has a face and the shape that looks most like it, and carries one prop that shows its job: a read-only replica wears glasses, a writer holds a pencil.
- **Panels.** One step per panel, three or four to a row, stacked on a phone. The characters tell the story themselves, in short speech balloons.
- **Between strips.** Whatever has no order, such as a structure or a comparison, is one drawing without panels.

Draw with `assets/toon.mjs`: read the comment that opens it (its first 42 lines are the whole API), write the story in a `page.mjs` in a new folder of the working directory, and run `node <this skill>/assets/toon.mjs page.mjs`. It places the names and balloons, takes the screenshots, and lists whatever is cut off, overlapped, unreadable or not drawn as you wrote it. Fix that list before you look at the screenshots.
