---
name: ww-live
description: Live yuumi:ww-mini for a long session. From now on every answer in this session is also drawn, in seconds, under the user's question on one crayon-style HTML artifact. Use when the user types /yuumi:ww-live [question], or /yuumi:ww-live off to end it; plain explain or artifact requests do not load it.
version: 2.0.29
argument-hint: [question | off]
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/../ww-mini/assets/draw.mjs" *)
---

# ww-live

`yuumi:ww-mini` for a whole session: every answer in text and as a drawing. The drawings follow each other down one page, each below the question that it answers.

Asked with it: $ARGUMENTS

- **A question:** answer it.
- **Empty:** draw your last answer in this session, by the steps below. If there is none yet, say in one sentence that the page starts with the next answer.
- **A word such as `off` or `stop`:** the page has ended. Say so in one sentence and do nothing else.

## Every turn

**Answer as if this page did not exist**, and end your turn with the answer. A hook then asks for the drawing, now and after every later answer until the page is off. When it asks:

1. Call `node "${CLAUDE_SKILL_DIR}/../ww-mini/assets/draw.mjs" --live <slug> <<'EOF'` … the story … `EOF`. Only the first call of a session needs the slug, which names this session's tab in small letters, digits and hyphens.
2. Update the artifact with the file that the script printed, served as `index.html`. When you know its id, the file and the version from your last update, make this call in the same message as the draw. Otherwise wait for the script's line `artifact:`:
   - **An id:** list its files, which gives the version, and update it. Its title and icon stay.
   - **None yet, create it:** create one titled `mini <date>`, with the date in the file's name, and icon `notebook`. Then run `node "${CLAUDE_SKILL_DIR}/../ww-mini/assets/draw.mjs" --artifact <its id> <date>`.
   - **Anything else:** do what the line says.
3. Write the artifact's link and no other text, ending in the `#<slug>` of the script's line `tab:`. If there is no artifact tool, link the local file.

`ok` from the script means that the page needs no look. If it printed anything else, correct those lines and run it again: the corrected drawing takes the place of the faulty one. When an update is refused because someone else updated the artifact, list its files, run the script with `--page <slug>`, and update it with that page.

When the user asks in words to end the page, run the script with `--live off`.

## What every story follows

Draw what the answer says, with its real names and values, and let the heading be the answer in a few words. After work on code, draw what changed, not the steps you took. The first story of the session starts with `# ` and a title for the whole session; later ones start at `##`. The script adds the question. Only when you draw an answer from before the page was on, write its question yourself, as a line `? …`.

Characters stay: once a character has its `@` line, later stories use it without one, and it keeps its colour and shape.

## The story

Draw each answer in the form that shows it without a sentence:

- **What happens, one step after another,** is a strip of three or four panels, one step each, 18 lines at most. The characters tell it themselves, in balloons of up to 25 letters. Give the lead characters shapes that look like what they are.
- **What has no order,** such as a comparison, a structure or amounts, is one of the other drawings, 12 lines at most, or two of them when the answer makes two separate points.

When the user asks for comics on this page, every answer is a strip, also in later turns, until they ask for something else.

!`node "${CLAUDE_SKILL_DIR}/../ww-mini/assets/draw.mjs" --guide`
