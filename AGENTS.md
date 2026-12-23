# AGENTS.md

This file provides guidance to Claude Code (claude.ai/code) when working in this repository.

## Repository purpose

`yuumi` is a **Claude Code plugin marketplace** (2.0). Two plugins, listed in `.claude-plugin/marketplace.json`:

- **`plugins/yuumi`** (relative source) — the Tokyo Night statusline (`skills/statusline-setup/assets/statusline.mjs`) and eleven skills: `interview`, `edit`, `explain`, `ww`, `ww-mini`, `ww-live`, `artifact-style`, `review`, `statusline-setup`, `statusline-doctor`, `crayon-theme-setup`. Commands are `/yuumi:<skill>`.
- **`duet`** (`git-subdir` source: `mod/` of [heeseon87/duet](https://github.com/heeseon87/duet)) — the terminal mod for the Duet app. Its code, tests and version live in the duet repo; this repo only lists it.

Users install with `/plugin marketplace add heeseon87/yuumi` then `/plugin install <plugin>@yuumi`. Claude Code only: the 1.x `npx skills` channel (Codex, Cursor, Hermes …) was retired in 2.0, along with the `design`, `explain-detail`, `implement`, `pretty`, `teach-me` and `update` skills. The old `explain-fast` is now `explain`.

## Release workflow

Publishing is "commit + push to `main`". Users update with `/plugin update <plugin>@yuumi`.

**Before every push**, bump the version of each plugin you changed:

- `yuumi`: `plugins/yuumi/.claude-plugin/plugin.json` → `version`, and the `version:` frontmatter in every `plugins/yuumi/skills/<name>/SKILL.md` (all eleven). Keep them uniform.
- `duet`: released from the duet repo (`mod/.claude-plugin/plugin.json` → `version`, then push there). Users get the commit `.claude-plugin/marketplace.json` pins by `sha`, so every mod release also moves that `sha` here to the duet commit that bumped the version, then pushes. A stale `sha` keeps installing the old mod.

`README.md` and `README.ko.md` say the same thing in two languages: change both. Their pictures (`docs/images/`) are real output of the skills.

Supporting files for a skill live **inside that skill's directory** (`assets/`), so the skill can find them from its own base directory.

## Manual verification

Smoke-test a statusline change locally (the script reads stdin JSON, never CLI args):

```bash
echo '{"model":{"display_name":"Opus"},"cwd":"'$PWD'","version":"1.4.0","context_window":{"used_percentage":12,"context_window_size":200000}}' | node plugins/yuumi/skills/statusline-setup/assets/statusline.mjs
```

For end-to-end verification, run `/yuumi:statusline-doctor` inside Claude Code — it checks node availability, the installed copy, exec bit, `settings.json` path, and npx-era leftovers.

## Statusline architecture (`plugins/yuumi/skills/statusline-setup/assets/statusline.mjs`)

Claude Code runs this script on every statusline refresh (interval = 1s), piping session JSON to stdin. Two lines are emitted:

- **Line 1** — powerline segments (`version · model(ctx size) · effort · dir · branch`) joined by the `` arrow glyph with Tokyo Night backgrounds.
- **Line 2** — rate limits (5h / 7d bars) · session duration · context bar, separated by dim ` | `.

Non-obvious invariants — do not "simplify" these without understanding why they exist:

- **Statusline launcher.** On macOS/Linux, `settings.json → statusLine.command` is the quoted `statusline.mjs` path and relies on the shebang (`#!/usr/bin/env node`) so version managers keep working — `statusline-setup` sets the executable bit on the copy. On Windows, setup writes a direct quoted node executable plus quoted `statusline.mjs` path (no shebang). Do **not** route Windows through `statusline.cmd`; the batch wrapper can leave orphaned `cmd.exe` processes when Claude Code is hard-killed. `/yuumi:statusline-doctor` should detect missing exec bits, stale node paths, and legacy config.
- **Allocation-based colors.** The 5h and 7d bars use `getAllocationLevel(usedPercent, elapsed, totalPeriods)`. The threshold is not a fixed percent — it's a moving target based on *elapsed time* inside the window. Level 0 ("이월") means you are under-spending vs. the proportional line; levels 1 → 4 escalate as you burn through faster than the clock. Changes cascade into both `allocationBar` and `colorAllocationPercent`.
- **Session start from transcript.** `getSessionStartFromTranscript` reads the first 2 KB of the transcript file and scans multiple timestamp fields (top-level `timestamp`, `snapshot.timestamp`, `data.timestamp`) to sidestep a bug in the default tail-based parser. Do not convert this to a tail read.
- **Version check is non-blocking.** `getLatestVersion` returns the cached value synchronously and spawns a detached `node -e` registry refresh on cache expiry (1 h TTL at `~/.claude/.claude-code-latest-version.json`). Never `await` / `execSync` the network call, and do not use `npm view`/`shell: true` in the hot path — it would stall every 1 s refresh or create extra Windows shell processes.
- **OAuth token lookup must pick, not just fetch.** The macOS keychain accumulates several entries under the service name `Claude Code-credentials`: one labeled with the real account, one labeled `unknown` whose `accessToken` is an empty string, and older `Claude Code-credentials-<hash>` entries holding expired tokens. A `security find-generic-password -s ... -w` call without `-a` returns an arbitrary one of them, so `readToken` collects several candidates, drops any with an empty `accessToken`, and picks the one that expires latest among the unexpired. Do not collapse this back to a single lookup, and do not hardcode the account label: it differs per machine.
- **The scoped-limit cache expires from the screen.** `getScopedWeeklyLimits` keeps showing a stale cache for a short grace period, then hides the segment past `USAGE_API_MAX_STALE_MS` (10 min). The background refresh fails silently by design (a non-200 response writes nothing), so without this cap a dead token leaves a frozen percentage on screen that looks perfectly healthy. Cap the *display* age; never clear the cache on a failed response, since a transient 500 would discard a good reading.
- **Non-breaking spaces.** Final output replaces literal spaces with ` ` because Claude Code's statusline renderer collapses runs of ASCII spaces.

## Statusline setup and sync (`plugins/yuumi/skills/statusline-setup/assets/`)

The plugin is installed into a versioned cache folder that changes on every `/plugin update`, so `settings.json` must never point into it.

- **`setup.mjs`** (run by `/yuumi:statusline-setup`): copies `statusline.mjs` to the fixed path `~/.claude/hud/statusline.mjs` (backing up a different file to `~/.claude/hud/backup/`), sets the exec bit, points `settings.json` `statusLine` at the copy (Windows: absolute `node.exe` + path), and drops old yuumi `SessionStart` hooks from `settings.json`. Every other key and hook is preserved.
- **`sync.mjs`** (the plugin's `SessionStart` hook, `plugins/yuumi/hooks/hooks.json`): refreshes the copy when it differs from the plugin's. It only touches a copy that is already there **and** is yuumi's own (header `yuumi statusline`, or `Heeseon's Statusline` on old copies), so users who never ran setup, and other tools' statuslines at that path, are left alone. It is silent and always exits 0: a session must never fail because of it.

## Crayon theme setup (`plugins/yuumi/skills/crayon-theme-setup/assets/`)

`setup.mjs` installs a table of pieces (`ghostty`, `claude`, `zsh`, `herdr`), each a list of `copy` and `block` actions, with `--check`, `--remove` and `--only=`.

- **Idempotent both ways.** A second install changes nothing; `--remove` leaves every config byte-identical to before install (except unmarked crayon shader lines from an older hand install, which install folds into the block). A block is `\n# crayon-theme start (yuumi)\n…# crayon-theme end (yuumi)\n` appended to the file, and removal strips exactly that string, so keep the leading `\n` and the marker text stable.
- **Hands off what the user owns.** A piece is skipped when the user already set those colors themselves (`AGNOSTER_DIR_BG` in `~/.zshrc`, a `[theme.custom]` in herdr), and a copied file edited after install survives `--remove`.
- **No app reloads.** The script prints `cmux themes set`, `/theme`, `exec zsh` and `herdr server reload-config` as next steps and runs none of them. Claude Code's theme choice is per session, so the script never writes `theme` into `settings.json`.
- The shader ships with wax off (`WAX_MAX_LIFT = 0.0`) and `PX = 2.0` for Retina; its `custom-shader` line goes last so the paper covers cursor-trail shaders.

## Skills structure

Each skill is `plugins/yuumi/skills/<name>/SKILL.md` (plus `assets/` where needed). Frontmatter `name` is the bare skill name; the plugin adds the `yuumi:` prefix.

`ww-mini` spends its time only on writing a short story text, and decides for each point whether it is told as a comic strip; `ww-mini/assets/draw.mjs` turns it into the page. With a slug it keeps the story in `~/.yuumi/mini/<date>/` and draws the whole day again as one page with a tab per topic; with a folder (`./x`) it writes that topic alone, which is the form for comparing pages. Publishing, grammar and word lists are in `ww-mini/assets/story.md`: `draw.mjs --guide` prints them into the SKILL.md of `ww-mini` and of `ww-live` when one opens, so those hold only their own size and shape.

- **Art.** Characters, icons, faces and things to wear are in `ww-mini/assets/art.mjs`. `ww`, `ww-mini` and `ww-live` draw from it, and it imports nothing. A new one also goes into the word lists of `ww-mini/assets/story.md` and of `ww/assets/page.mjs`, and a new icon into `ww/SKILL.md` too. `node sheet.mjs <folder>` draws them all on one page and names what a list lacks; look at it after a change.
- **Page check.** `artifact-style/assets/check.mjs` finds the faults of any page (`ww/assets/page.mjs` calls it). It must always end, close its Chrome, and say so when it could not check; "no overlaps" has to mean that everything written is visible and in a picture. It photographs one window per section, because Chrome leaves shapes out of a very tall one. After a change to `page.mjs`, the `ww-mini` pages must stay byte-identical.
- **Hand-drawn pages.** `ww` draws the scene by hand and leaves the rest to `ww/assets/page.mjs`: it turns `<icon>` tags into icons and each `<script type="strip">` into a comic strip in its place, and never changes `page.html`. When it cannot draw, it removes its earlier `index.html`, so that an old page is not published. The strips' classes are renamed to `toon-…` there, so that the page's own CSS cannot hit them.
- **Shared parts.** `draw.mjs` serves `ww-mini` and `ww-live`, and imports the crayon from `ww/assets/page.mjs`, which reads `artifact-style/assets/starter.html`. The story grammar is only in `story.md`.
- **Live page.** `ww-live` keeps drawing after its own turn, so it is driven by hooks: `ww-live/assets/hook.mjs` runs on every UserPromptSubmit and Stop of every session (`hooks/hooks.json`) and is silent unless `~/.yuumi/mini/live/<session>.json` exists. It keeps the question word for word: `asked` is what the user has typed and `asking` what the hook asked to draw, so that a question typed during a drawing gets its own. When a turn ends it asks for the drawing of the answer; `draw.mjs --live` adds the answer to the session's tab, a `.live` file beside the day's stories. The hook must never fail or delay a prompt. Do not ask for the drawing any earlier, in the skill text or at the prompt: with the drawing steps in view Claude skipped the text answer.
- **No Chrome.** Glyph widths of Gaegu Bold are a table in `draw.mjs`, so another font needs a new table.
- **Forgiving on purpose.** A second try costs more than ten seconds, so the parser guesses a missing drawing word and an undeclared character instead of failing.

## Runtime requirements users must satisfy

- **Nerd Font terminal** — `statusline.mjs` hard-codes ``, ``, ``, ``, ``, ``, and the powerline arrow ``. If you change a glyph, pick a matching codepoint from the Nerd Fonts cheatsheet.
- **Truecolor (24-bit ANSI)** — the palette uses `\x1b[38;2;R;G;Bm`. 256-color terminals will not render Tokyo Night correctly.
