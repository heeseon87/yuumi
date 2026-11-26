---
name: artifact-style
description: House style for HTML artifacts - width chosen per page for readability, one sentence per line, crayon theme. Use when the user types /yuumi:artifact-style or another skill (such as yuumi:ww) calls it; plain artifact requests do not load it.
version: 2.0.11
---

# Artifact style

Two parts: the **layout** every artifact follows whatever its theme, and the **crayon theme** used by default.
The user's words win over this skill; this skill wins over the generic `artifact-design` guidance where they differ.

## Steps

1. **Pick the theme.** Crayon, unless the user names another style or the project has its own design system.
   For crayon, start from [`assets/starter.html`](assets/starter.html). It holds the theme only: tokens, fonts, wobble filter and the two grain layers, on an empty page.
2. **Find the topic's own shape, then choose the width** (Layout below). Decide the form from the topic before writing any markup: a route reads as a map, a life cycle as a loop, a split as a fork in the road. Size each text column for its longest sentence before writing the picture.
3. **Write the copy one sentence per line** (Line breaks below).
4. **Render once and hunt wrapped sentences.** Take one screenshot of the local file at a 1720px-wide window (macOS Chrome path shown; use your own Chrome binary elsewhere):
   ```sh
   timeout 60 "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
     --user-data-dir="$SCRATCH/chrome-prof" --screenshot="$SCRATCH/shot.png" --window-size=1720,4000 \
     --virtual-time-budget=4000 "file://$PAGE"
   ```
   Done when no sentence on the page breaks mid-way, no label overlaps a shape, and no part of the page has a large empty area (Layout).
   If one wraps or overlaps, fix it (Line breaks gives the width limit) and render again. Repeat until a render shows no wrap and no overlap; a fix can cause a new one, such as a moved label clipped at the picture edge. Look at the pictures at full size (crop the screenshot), not only the scaled-down whole page.
   Headless Chrome keeps the window at least 500px wide, so a `--window-size=400,…` screenshot is cut at 400px from a 500px layout and looks like overflow when there is none. For a phone check, render at 500px, or compare `innerWidth` with `document.documentElement.scrollWidth` (set them into `document.title` and read it with `--dump-dom`).

## Layout

- Width is chosen per page, and per part, for readability. There is no default or minimum width. Start from what the content holds (the widest picture plus the longest sentence, plus a moderate gap) and pick the width that reads best for it.
- Go wide only when wide reads better: a picture and its text side by side, a long sentence that would otherwise wrap, columns that must be compared at a glance. When the content reads as well or better narrow (a single column of text, a small picture), keep it narrow. Boxes stacked one above another share one width, set by the one that needs the most, and each centers its content inside it; boxes of different widths look ragged. Break this only for a part that is deliberately different, such as one full-bleed picture.
- Whitespace is a tool, not a default. Large empty areas inside a box (a gap wider than the content beside it, an empty right half, padding taller than the text) mean the box is too big: shrink the box or the gap, rather than leaving the space.
- Vary spacing on purpose: tight inside a group that belongs together, more between groups. Pick values per page; no fixed gap or padding is required.
- Let a sentence, row or label that would wrap on a narrow page run on one line.
- The form is free and comes from the topic: any shape or diagram, a single full-width picture, a scene, a comic strip, a timeline, a map, interaction, animation, or a layout of your own. Each page gets a structure built for its topic.
- Fall back to one stacked column only at phone width.

## Line breaks

- One sentence, one line. Break after each sentence-ending period in captions, card text, step cards, table cells and script-generated text: each sentence is its own `<p>`.
- Korean text gets `word-break: keep-all`, so a line breaks only at spaces.
- A sentence that still wraps needs a choice: widen its column when the wider line still reads well, otherwise split the sentence or restructure the layout. Wide is available, up to a hard limit of 1900px.
- Columns are where this slips: a `1fr` text column beside a fixed-width picture, a three-up row of step cards, a narrow side panel of explanations. Size the text track to its longest sentence and the picture track to the picture.
- List-like items inside a card become separate paragraphs with a gap.

## Crayon theme

The crayon theme of [Duet](https://github.com/heeseon87/duet) (`web/src/styles/base.css`, `crayon.css`).

- Colors: paper `#efe6d3`, sheet `#fffcf5`, ink `#2a2520`, blue `#2c55c4`, Claude orange `#c25a2c`, green `#2f6b2a`.
- Fonts: Gowun Dodum for body, Gaegu 700 for headings, JetBrains Mono for code.
- Texture: crooked `--hand` corners, and an SVG `feTurbulence` + `feDisplacementMap` wobble on shapes. Straight lines and brackets stay crisp, without the wobble.
- Paper grain: two layers over the whole screen (`color-dodge` + `multiply`), the tile sized `1280 / devicePixelRatio` CSS px so the grain stays in device pixels at any zoom.
- Grain from the first version, on every crayon artifact. A box that compares textures rises above the page grain (`position: relative; z-index: 1001; isolation: isolate`) so it shows only its own.
- Light paper only: a single light theme, `color-scheme: light`.
- SVG text takes its color from the `fill` attribute; keep `fill` out of the `svg text` CSS rule, or every colored label renders in ink.
