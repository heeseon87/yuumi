---
name: ww
description: Picture explainer of a topic as a crayon-style HTML artifact, with comic strips where they fit, for someone three years into its field. Use when the user types /yuumi:ww <topic>; plain explain or artifact requests do not load it.
version: 2.0.33
argument-hint: [topic]
---

# ww

Explain like I'm three years into this topic's field, using a HTML artifact with big pictures and few words.

Topic: $ARGUMENTS
If that names no subject, explain the work in this conversation.

Carry one small running example through the whole page, with real names and values when the topic lives in my system. Cut any sentence a picture already says.

The page is a crayon _sketchbook_: drawings and handwriting sit straight on the paper. The crayon goes on the objects only: a colored outline, a pale wash, loose hatching. The paper behind them stays bare, and one color means one thing across the page.

Write the page as `page.html` in a new folder of the working directory, starting from `${CLAUDE_SKILL_DIR}/assets/starter.html`. It gives only the paper, the fonts, the page width (`main`, 1320px) and the crayon; the rest is yours. Finish it with `node "${CLAUDE_SKILL_DIR}/assets/page.mjs" page.html`: it draws the props and strips below, writes `index.html`, which is the file to publish, takes screenshots, desktop and phone, and lists every text or shape that is cut off, overlapped, hidden, crossed by a line or too small. Fix that list, then look at the screenshots for what a script cannot judge.

**Draw the scene, borrow the props, and let the characters speak.**

**The scene** is drawn by hand: the main objects, everything whose state changes, the picture that shows the mechanism.

**A strip** is for an event between the parts, one step after another: a refused request, a lost update, a handover. The real parts of the topic are its characters. Each keeps its real name and the shape that looks most like it, and carries one prop that shows its job: a read-only replica wears glasses, a writer holds a pencil. Three or four panels, one step per panel, and the characters tell it themselves in short balloons. Write it as a `<script type="strip">` where it belongs on the page; the comment that opens `assets/page.mjs`, its first 41 lines, is the whole API. A part that is also in a scene looks the same there: draw it with the colour and the form of its character. The mechanism stays with the scene, so a page has one strip, or none when no part acts on another. When the user asks for a comic, tell the whole page in strips, and draw only what has no order, such as a structure or a comparison, without panels.

**A prop** is an object that only has to be recognised, such as a clock or an envelope. Put `<icon name="clock" x="200" y="120" size="70" color="#dc9a00"/>` (x, y is the centre, size 40 to 110) among the shapes of the crayon group. The props:

- work: pencil brush ruler scissors hammer wrench broom palette clip contract receipt id calc scale medal trophy like hand target flag puzzle dice magnet book folder card
- data: server db table file code terminal window branch nodes org queue layers cpu copy trash link plug pipe switch slider gauge antenna wifi printer
- devices and security: phone camera mic speaker battery bulb key lock gear shield scope lens eye finger mask
- money, charts and time: coin money wallet bag percent tag cart chart pie trend fall clock hourglass calendar
- signs: check cross plus minus up down swap retry upload download play pause infinity question info warn bell chat send star heart zzz
- people, places and transport: user crown grad house building shop bank factory door ladder stairs bridge globe map pin compass signpost car bike truck train plane ship rocket
- the rest: mail parcel container bucket funnel wall cup bowl umbrella bomb bug skull tomb image video music pulse thermo pill dna flask atom brain spark (AI) sun moon mountain tree plant leaf flower paw apple drop fire bolt rain snow wind wave cloud ball golf club

Draw the whole page, render it and look at it. Then make a second pass: Make visuals look better. Publish only after the last render you looked at has no overlapping or cut-off text.
