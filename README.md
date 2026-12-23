# yuumi

[한국어](README.ko.md)

yuumi is a plugin marketplace for [Claude Code](https://code.claude.com/docs). Its skills turn Claude's explanations into pictures, find the holes in a plan, and help you understand a change before you review it. It also has a statusline that shows whether you are using up your rate limits too fast.

![Two of the four drawings that /yuumi:ww-mini made about JWTs: a three-panel comic and a flow of five numbered arrows between an app, two servers and a database](docs/images/ww-mini.en.webp)

*From `/yuumi:ww-mini Why JWTs come as an access token and a refresh token`. Two of its four drawings; Claude finished the page in 17 seconds, without the upload.*

## Install

Type these in Claude Code:

```
/plugin marketplace add heeseon87/yuumi
/plugin install yuumi@yuumi
/reload-plugins
```

Then ask about something you are working on:

```
/yuumi:explain why did my last migration lock the table?
```

The marketplace holds a second plugin, [`duet`](#duet), which you only need if you use the Duet app.

## Which command do I need?

| You want to | Command |
|---|---|
| understand something now, without leaving the terminal | [`/yuumi:explain`](#in-the-terminal-explain) |
| get a picture page in about half a minute | [`/yuumi:ww-mini`](#on-a-page-ww-and-ww-mini) |
| get a carefully drawn page that is worth keeping | [`/yuumi:ww`](#on-a-page-ww-and-ww-mini) |
| have every answer of a long session drawn as you go | [`/yuumi:ww-live`](#for-a-whole-session-ww-live) |
| find what a plan forgot, before you build it | [`/yuumi:interview`](#interview-find-the-holes-in-a-plan) |
| fix many places in a long draft | [`/yuumi:edit`](#edit-leave-notes-where-the-text-is-wrong) |
| understand someone else's pull request | [`/yuumi:review`](#review-understand-a-change-before-you-judge-it) |
| see your limits, context and branch at all times | [`/yuumi:statusline-setup`](#statusline) |
| make the terminal look like crayon on paper | [`/yuumi:crayon-theme-setup`](#crayon-terminal-theme) |

## Explanations in pictures

Every one of these takes a topic. Without a topic, the page skills explain the work in the current conversation. When the topic is part of your own system, the pictures use its real names and values.

### In the terminal: `explain`

`/yuumi:explain` opens with the one sentence to remember, then draws the few steps that lead to it. It is written for someone one year into the field. This is the third of five pictures from `/yuumi:explain Why does a database deadlock happen?`:

```
3. Each one now needs the row the other holds, and the waits close into a circle.

  Ann (o_o)
 ┌───────────┐    wants     ┌───────────┐
 │    T1     │─────────────▶│ [LOCK: B] │
 │  waiting  │              └─────┬─────┘
 └───────────┘                    │
       ▲                          │ held by   follow the arrows:
       │ held by                  ▼           you never get out
 ┌─────┴─────┐              ┌───────────┐
 │ [LOCK: A] │◀─────────────│    T2     │
 └───────────┘    wants     │  waiting  │
                            └───────────┘
                              Ben (o_o)
```

### On a page: `ww` and `ww-mini`

These make a web page with big pictures and few words, written for someone three years into the field. Where the parts of a system act on each other step by step, they become characters in a comic strip; the rest is drawn in whatever form shows it best. To get only comics, say so: `/yuumi:ww as a comic: how a TLS handshake works`.

The main difference is who draws:

| | `ww` | `ww-mini` |
|---|---|---|
| Who draws | Claude draws the page itself, looks at it and improves it | Claude writes a short story, and a script draws it from ready-made characters and icons |
| Time | a few minutes | about half a minute |
| Good for | a topic that deserves its own drawings | everyday questions |
| Where it goes | one Claude artifact for each topic | one artifact a day, `mini <date>`, with a tab for each topic |

Artifacts are pages on claude.ai that only you can see until you share them. If your session has no artifact tool, `ww-mini` links the file on your disk.

### For a whole session: `ww-live`

Turn it on, then keep asking as usual. Claude answers in text first. Then it adds a small drawing of the answer to the same page, below your question.

```
/yuumi:ww-live Why does an ETag save bandwidth?
And how is it different from Last-Modified?
```

![A live page: each question is in a speech balloon, with a comic strip or a table below it](docs/images/ww-live.en.webp)

- The drawing took 5 to 8 seconds after each answer in our tests, and 11 to 16 seconds for the first one.
- Claude chooses the drawing for each answer. If you want only comics, say so once, for example "draw everything as a comic from now on".
- `/yuumi:ww-live off` ends it. `/clear` does too.
- Very short replies, such as the one to "thanks", are not drawn.
- **Your questions go on the page.** The first 240 characters of each one are saved to that private artifact. Codes of 24 characters or more are masked, but a short password is not.

### The style alone: `artifact-style`

`/yuumi:artifact-style` gives any page you ask Claude for the same crayon-on-paper look.

## Plans, drafts and reviews

### `interview`: find the holes in a plan

`/yuumi:interview plan.md` reads your plan and asks what it leaves open: what happens when a step dies halfway, how you roll back, what you are deliberately not building. It asks a few questions at a time and builds on your answers. At the end it writes the decisions into the plan itself, not into a separate list of questions and answers.

### `edit`: leave notes where the text is wrong

Write what you want in curly braces, right where you want it:

```markdown
Our cache makes requests faster.
{too vague, give the number from the benchmark}
```

Then run `/yuumi:edit draft.md`. Claude applies each note to the text around it, removes the braces and lists what it changed. You can name several files, and a rename in one is carried over to the others. With no file, it looks for notes in your Markdown files. Braces that belong to the text, such as code or JSON, are left alone.

### `review`: understand a change before you judge it

`/yuumi:review 128` takes a pull request number, a branch, a diff or a file. It starts with why the change was needed, lays out a route through its parts, and asks you to predict what comes next. It does not hand you a verdict, because the judgement is yours. If you want a list of bugs, use Claude Code's own `/code-review`.

## Statusline

![The statusline: version, model, effort, folder and branch on the first line; five-hour limit, weekly limit, session time and context on the second](docs/images/statusline.webp)

Set it up once, then restart Claude Code:

```
/yuumi:statusline-setup
```

The first line shows the Claude Code version, the model with its context size, the effort level, the folder and the git branch. A `⇡` after the version means that a newer one is out.

The second line shows, from left to right:

- **The 5-hour limit and the weekly limit**, each with the time until it resets. The color compares what you have used with the time that has passed. No color means that you are using less than your share so far. Green, amber and orange mean that you are further and further ahead of it. In the picture, 58% is green because about half of the five hours is over.
- **A weekly limit for one model**, if your plan has one.
- **The length of the session.**
- **How full the context is.** It turns amber at 40% and orange at 70%.

The icons need a [Nerd Font](https://www.nerdfonts.com/font-downloads), such as JetBrainsMono Nerd Font, and a terminal with 24-bit color.

<details>
<summary>Install a Nerd Font</summary>

**macOS**

```bash
brew install --cask font-jetbrains-mono-nerd-font
```

**Windows**

```powershell
winget install JanDeDobbeleer.OhMyPosh --source winget
oh-my-posh font install
```

**Linux**

```bash
mkdir -p ~/.local/share/fonts && cd ~/.local/share/fonts
curl -fLO https://github.com/ryanoasis/nerd-fonts/releases/latest/download/JetBrainsMono.zip
unzip JetBrainsMono.zip -d JetBrainsMono && fc-cache -fv
```

Then choose `JetBrainsMono Nerd Font` in your terminal's settings. With WSL, install the font on Windows and choose it in Windows Terminal.

</details>

## Crayon terminal theme

`/yuumi:crayon-theme-setup` puts paper colors and a paper grain on your terminal. It covers Ghostty or cmux, Claude Code, the zsh agnoster prompt and herdr. It shows what it will change first, skips what you do not have, and backs up every file that it edits. To undo it, ask the same command to remove the theme.

The paper grain needs Ghostty 1.3.1 or newer, or cmux.

## Duet

[Duet](https://github.com/heeseon87/duet) is a separate app that shows a design canvas and a code review side by side in your browser. The `duet` plugin connects it to Claude Code in your terminal: Claude can draw and change the design maps, and the comments and decisions that you write in Duet reach Claude.

1. [Install Duet](https://github.com/heeseon87/duet#설치) and start it with `duet` in your repository.
2. In Claude Code, run `/plugin install duet@yuumi`, then `/reload-plugins`.
3. Run `/duet` to connect the session. Nothing is connected until you do.

| Command | What it does |
|---|---|
| `/duet` | connects and lists the maps |
| `/duet <map>` | connects and makes that map the one this terminal works from |
| `/duet new <name> [title]` | makes an empty map |
| `/duet off` | disconnects |

## Requirements

- **Node.js 22 or newer**, on your `PATH`.
- **Google Chrome or Chromium** for `ww`, which uses it to check its own pages. If it is in an unusual place, set `CHROME=/path/to/chrome`. `ww-mini` and `ww-live` do not need it.
- **Operating system:** the statusline supports macOS, Linux and Windows. The picture skills have been tested only on macOS.
- **Duet** has [its own requirements](https://github.com/heeseon87/duet#설치).

## What it does on your computer

- **Hooks.** The `yuumi` plugin runs a small script when a session starts, to keep the statusline up to date. A second one runs with each prompt and at the end of each turn, and does nothing unless you turned on a live page.
- **Files.** The statusline is copied to `~/.claude/hud/`, and `~/.claude/settings.json` points to it. `ww-mini` and `ww-live` keep their stories in `~/.yuumi/mini/` and write the page into your working folder as `mini-<date>.html`.
- **Network.** The statusline asks the npm registry for the latest Claude Code version. To show a weekly limit for one model, it also asks `api.anthropic.com`, with the sign-in that Claude Code already stored on your computer. The token goes nowhere else. On macOS you may see a Keychain question for `node` the first time.

## Update, repair, remove

- **Update:** `/plugin update yuumi@yuumi`. The statusline follows at the next session start.
- **Repair the statusline:** `/yuumi:statusline-doctor` finds what is wrong and fixes what it can.
- **Remove:** Remove the crayon theme first, if you use it. Then run `/plugin uninstall yuumi@yuumi`, delete `statusLine` from `~/.claude/settings.json`, and delete `~/.claude/hud/statusline.mjs`.

**On Windows**, run `/yuumi:statusline-setup` again after you switch to another Node installation.

**From yuumi 1.x**, which was installed with `npx skills`: remove the old `yuumi-*` skills with `npx skills remove -g`, or every skill appears twice.

## Why "yuumi"?

Yuumi is the cat in *League of Legends* who rides on a teammate's back. The teammate does the fighting, and Yuumi helps out from up there and shares the win. With a coding agent, you are the cat.

---

To work on yuumi itself, start with [AGENTS.md](AGENTS.md). MIT license.
