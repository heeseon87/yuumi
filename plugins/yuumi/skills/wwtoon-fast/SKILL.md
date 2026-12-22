---
name: wwtoon-fast
description: Fast yuumi:wwtoon. Comic-strip explainer of a topic as a crayon-style HTML artifact, written as a short story text that a script draws. Use when the user types /yuumi:wwtoon-fast <topic>; plain explain or artifact requests do not load it.
version: 2.0.24
argument-hint: [topic]
effort: low
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/../ww-fast/assets/draw.mjs" *)
---

# wwtoon-fast

`yuumi:wwtoon` in seconds: explain like I'm three years into this topic's field, as a comic strip.

Topic: $ARGUMENTS
If that names no subject, explain the work in this conversation.

**Everything goes in one message**, with these two calls in this order. They run one after the other. The script measures, places and checks the whole page, so write the story straight into it: planning, reading files and rendering only add time.

1. `node "${CLAUDE_SKILL_DIR}/../ww-fast/assets/draw.mjs" "$PWD/<slug>" <<'EOF'` … the story … `EOF`
2. Create the artifact from `<working directory>/<slug>/index.html`, served as `index.html`, with the story's title and a one-word icon. The page already follows the artifact guide.

If the artifact tool still has to be loaded, load it in the same message as call 1; if there is none, link the local file. Then reply with the link and one sentence. `ok` from the script means that nothing overlaps or is cut off, so the page needs no look. If it printed anything else, correct those lines, run it again and update the artifact.

Search first only when the answer depends on what may have changed since your training, such as versions, prices, dates or news: two or three searches in one message, then the story, with a `src` line for each page you used. Otherwise write what you know, and leave out a number you are not sure of.

## The story

Six to eight panels in one or two strips, plus one drawing, 40 lines at most. One small running example with real names and values runs through them, one step per panel, and the characters tell it themselves in balloons of up to 25 letters. Give the lead characters shapes that look like what they are. Whatever has no order, such as a comparison or a structure, is one drawing between the strips.

```
# Page title
> One or two sentences on what the page shows, for search.
@app order-service | blue robot
@db PostgreSQL | teal can lock
src https://… Page name

## strip heading                     panels, numbered for you, three or four to a row
= panel title | caption
me worry: What the character says.
api -> db key: token                an arrow between two characters, with an icon and a label
db -x api: blocked

## hold heading                      who has what, before and after; a thing keeps its first owner's colour, so a move shows
= state title                       (two or three states)
app: P0 P1                          things split at spaces, or at commas if there are any
db sleep:

## flow heading                      who sends what to whom; columns, forks and returns are worked out
app -> api mail: order 1001
api -> db: INSERT
db -> app: row 1

## compare heading
3.5 amber | 4.2 green               (or two cast ids, which draws them)
Tomcat: 10.1 | 11.0                 a lone x or o draws a cross or a check

## bars heading | unit               true to scale; 12ms, 3GB and 442만 are understood
Ironwood 442만 teal: short note

## time heading | unit               either points: "2016-10 coin: what happened"
worker 1 blue 0..55, 58..90: note   or spans, in dates or numbers
now 55: what the red line marks

## grid heading                      up to eight separate things
clock blue: Title | short line

## stack heading                     layers, top first
App code blue code: short note
```

- **Cast** (`@id Name | colour shape prop`): the real parts of the topic, by their real names. One colour means one thing across the page: blue green amber red purple pink teal ink.
- **Shapes**: person box can bean doc book ticket mail stamp seal coin chest parcel jar server screen phone robot ghost gear shield star bulb drop cloud tree house truck rocket. `glasses` and `cap` can be added.
- **Icons and props**: pencil lens key lock clock hourglass mail chat bell phone plug pipe link book file folder table code gear wrench cpu server db cloud globe queue layers chart target eye user house door cart truck parcel coin money card tag flag star heart fire bolt bulb leaf tree cup rocket scope shield bug warn check cross retry trash tomb.
- **Moods**, after an id: smile worry cry wide angry sleep flat.
- `_ text` puts one line under a drawing.
