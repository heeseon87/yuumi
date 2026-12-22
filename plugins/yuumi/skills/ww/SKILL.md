---
name: ww
description: Picture explainer of a topic as a crayon-style HTML artifact, for someone three years into its field. Use when the user types /yuumi:ww <topic>; plain explain or artifact requests do not load it.
version: 2.0.27
argument-hint: [topic]
---

# ww

Explain like I'm three years into this topic's field, using a HTML artifact with big pictures and few words.

Topic: $ARGUMENTS
If that names no subject, explain the work in this conversation.

Carry one small running example through the whole page, with real names and values when the topic lives in my system. Cut any sentence a picture already says.

Load the `yuumi:artifact-style` skill for the look.

**Draw the scene, borrow the props.** Draw by hand whatever the topic turns on: the main objects, everything whose state changes, the picture that shows the mechanism. An object that only has to be recognised, such as a clock or an envelope, is a prop. Put `<icon name="clock" x="200" y="120" size="70" color="#dc9a00"/>` (x, y is the centre, size 40 to 110) among the shapes of the crayon group, and run `node <this skill>/assets/icons.mjs page.html` before each render to turn the tags into drawings. The props:

- work: pencil brush ruler scissors hammer wrench broom palette clip contract receipt id calc scale medal trophy like hand target flag puzzle dice magnet book folder card
- data: server db table file code terminal window branch nodes org queue layers cpu copy trash link plug pipe switch slider gauge antenna wifi printer
- devices and security: phone camera mic speaker battery bulb key lock gear shield scope lens eye finger mask
- money, charts and time: coin money wallet bag percent tag cart chart pie trend fall clock hourglass calendar
- signs: check cross plus minus up down swap retry upload download play pause infinity question info warn bell chat send star heart zzz
- people, places and transport: user crown grad house building shop bank factory door ladder stairs bridge globe map pin compass signpost car bike truck train plane ship rocket
- the rest: mail parcel container bucket funnel wall cup bowl umbrella bomb bug skull tomb image video music pulse thermo pill dna flask atom brain spark (AI) sun moon mountain tree plant leaf flower paw apple drop fire bolt rain snow wind wave cloud ball golf club

Draw the whole page, render it and look at it. Then make a second pass: Make visuals look better. Publish only after the last render you looked at has no overlapping or cut-off text.
