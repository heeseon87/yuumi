All topics of one day share one artifact, `mini <date>`, with a tab for each. Today so far:

{today}

**The first message holds both of these calls**, in this order. The script measures, places and checks the whole page, so write the story straight into it: planning, reading files and rendering only add time.

1. If today has an artifact, list its files: that gives the version to update. The version has to be read before the page is drawn, or a tab that another session adds in between is lost. If the artifact tools still have to be loaded, load them here instead, and after the draw list the files and then run `node {draw} --page <slug>`.
2. `node {draw} <slug> <<'EOF'` … the story … `EOF`. The slug names the tab, in small letters, digits and hyphens. Take one that is not in the list above; the same slug with the same title corrects that tab.

Then publish the file that the script printed, served as `index.html`. Its line `artifact:` decides how, also when it differs from the list above:

- **An id:** update that artifact with the version you read. Its title and icon stay. If you have not read its version yet, or the update is refused because someone else updated it, list its files, run `node {draw} --page <slug>`, and update it with the new page.
- **None yet, create it:** create one titled `mini <date>`, with the date in the file's name, and icon `notebook`. Then run `node {draw} --artifact <its id> <date>`, so that the next topic finds it. Do the same when the artifact was deleted.
- **Anything else:** do what the line says.

The page already follows the artifact guide. If there is no artifact tool, link the local file. Then reply with the artifact's link, ending in `#<slug>` so that it opens this tab, and one sentence. `ok` from the script means that everything in the story is on the page and nothing overlaps or is cut off, so the page needs no look. If it printed anything else, correct those lines and run it again with the same slug before you publish.

Search first only when the answer depends on what may have changed since your training, such as versions, prices, dates or news: two or three searches in one message, then the story, with a `src` line for each page you used. Otherwise write what you know, and leave out a number you are not sure of.

## The story

```
# Page title
> One or two sentences on what the page shows, for search.
@app order-service | blue robot
@db PostgreSQL | teal can lock
src https://… Page name

## hold heading                      who has what, before and after; a thing keeps its first owner's colour, so a move shows
= state title                       (two or three states)
app: P0 P1                          things split at spaces, or at commas if there are any
db sleep:

## flow heading                      who sends what to whom; columns, forks and returns are worked out
app -> api mail: order 1001
api -> db: INSERT
db -> app: row 1

## compare heading
3.5 amber | 4.2 green               two to four columns (or cast ids, which draws them)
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

## strip heading                     panels, numbered for you, three or four to a row, up to four characters in each
= panel title | caption
me worry: What the character says.
api -> db key: token                an arrow between two characters, with an icon and a label
db -x api: blocked
```

- **Cast** (`@id Name | colour shape prop`): the real parts of the topic, by their real names. One colour means one thing across the page: blue green amber red purple pink teal ink. Pick the shape that looks like the part, and a different one for each part.
- **Shapes**
  - people, told apart by their hair: person bob bun curly
  - animals and mascots: cat dog bear rabbit bird fish turtle bee octopus, elephant (PostgreSQL), whale (Docker), penguin (Linux), snake (Python), crab (Rust)
  - trouble: monster ghost bug virus bomb flame
  - systems: server can (a database) cloud chip robot container bucket funnel wall gear shield lock key jar box bean
  - devices and paper: phone screen camera mic battery clock calendar doc book folder mail card ticket stamp seal
  - places and transport: house building shop bank factory hospital castle globe, car bus truck train plane ship rocket balloon
  - nature: sun moon planet mountain tree plant leaf flower drop star heart brain apple egg
  - things: coin money chest parcel gift bag cup trophy ball flask bulb
- **To wear**, after the shape: glasses cap hat helmet crown grad chef headset tie scarf ribbon halo horns patch.
- **Icons and props** (every shape above is one too)
  - work: pencil brush ruler scissors hammer wrench broom palette clip contract receipt id calc scale medal like hand target flag puzzle dice magnet
  - data: db table file code terminal window branch nodes org queue layers cpu copy trash link plug pipe switch slider gauge antenna wifi printer
  - money and charts: wallet percent tag cart chart pie trend fall
  - signs: check cross plus minus up down swap retry upload download play pause infinity question info warn bell chat speaker send eye lens finger mask skull tomb zzz
  - time and health: hourglass pulse thermo pill dna atom spark (AI)
  - outdoors: paw bowl fire bolt rain snow wind wave umbrella map pin compass signpost bridge ladder stairs door bike golf club scope user image video music
- **Moods**, after an id: smile happy laugh love wow wink cool think flat sleep worry sweat cry sick dizzy wide angry shout. `think` puts the line in a thought cloud and `shout` in a spiky balloon.
- `_ text` puts one line under a drawing.
