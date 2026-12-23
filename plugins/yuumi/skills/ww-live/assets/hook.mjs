#!/usr/bin/env node
/* The hook of yuumi:ww-live, for UserPromptSubmit, Stop and the upload of an artifact. It runs in every session, so it is silent and quick unless the session's live page is on,
   and it never fails a prompt. The command turns the page on by writing ~/.yuumi/mini/live/<session>.json, and with `off` it removes that file.
   A prompt is only kept there, word for word, for draw.mjs --live to put above the drawing. Claude answers as if there were no page; when the turn
   ends, the Stop hook asks for the drawing of that answer. Asked any earlier, Claude draws and leaves the text answer out. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8')), root = process.env.YUUMI_MINI || path.join(os.homedir(), '.yuumi', 'mini'), file = path.join(root, 'live', `${input.session_id}.json`);
  const on = fs.existsSync(file), state = on ? JSON.parse(fs.readFileSync(file, 'utf8')) : { turn: 0, asked: [] };
  const keep = () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.${process.pid}`, JSON.stringify(state)); fs.renameSync(`${file}.${process.pid}`, file); };
  const tell = text => console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: input.hook_event_name, additionalContext: text } }));
  // What the page shows of a prompt: no pasted blocks, no long codes that may be secrets, and only the start of a long one.
  const said = text => { const s = text.replace(/<([a-z]+(?:[-_][a-z]+)+)\b[^>]*>[\s\S]*?<\/\1\s*>/g, ' ').replace(/\b(?=[\w-]*\d)(?=[\w-]*[a-z])[\w-]{24,}\b/gi, '•••').replace(/\s+/g, ' ').trim(); return s.length > 240 ? `${s.slice(0, 240)}…` : s; };
  if (input.hook_event_name === 'UserPromptSubmit') {
    const prompt = (input.prompt || '').trim(), mine = prompt.match(/^\/(?:yuumi:)?ww-live(?![\w:-])\s*([\s\S]*)/);
    if (mine && /^(off|stop|끄기|꺼|꺼줘|그만)$/i.test(mine[1].trim())) fs.rmSync(file, { force: true });
    else if (mine || on) {
      const asked = said(mine ? mine[1] : prompt); if (!mine && !asked) process.exit(0); // a notification, not the user
      state.quiet = /^\/(?:yuumi:)?(ww|ww-mini)(?![\w:-])/.test(prompt); // that skill draws its own page
      state.asked = state.quiet ? [] : [...(mine ? [] : state.asked), asked].filter(Boolean).slice(-3); state.drew = false; if (mine) state.asking = []; state.known = state.tasks || []; keep();
    }
  } else if (input.hook_event_name === 'PostToolUse' && on && !state.quiet && input.tool_input.files?.some(f => f.path === path.join(state.dir || '', `mini-${state.day}.html`))) {
    // The upload's answer is about 1,700 characters that would stay in the conversation for every drawing. Claude needs three things of it: the id, the version for the next update, and the link.
    // The turn is not ended here with `continue: false`, although only the link is left to write: no Stop hook would run then, and terminals that wait for one show the session as busy for ever.
    const { slug, version, url } = JSON.parse(input.tool_response[0].text);
    if (slug && version && url) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', updatedToolOutput: [{ type: 'text', text: `${input.tool_input.slug ? '' : `id ${slug}\n`}version ${version}\n${url}#${state.slug}` }] } }));
  } else if (input.hook_event_name === 'Stop' && on && !state.quiet) {
    // Too short to draw, such as the reply to a thank-you. While work goes on in the background, a reply is often only "I will tell you when it is done".
    // Only work that ends by itself, and began after the question: a dev server or the watch that Claude Code keeps on an updated artifact runs on through every answer.
    const tasks = input.background_tasks || [], busy = tasks.some(t => ['shell', 'subagent', 'workflow', 'cloud session'].includes(t.type) && !(state.known || []).includes(t.id)), again = input.stop_hook_active, short = (input.last_assistant_message || '').trim().length < (busy ? 300 : 80);
    state.tasks = tasks.map(t => t.id);
    // `asked` still holds a question here only when it is new: also one that the user typed while the last answer was being drawn.
    if (short || !state.asked.length && (again || state.drew)) { state.drew = false; state.asking = []; if (!busy) state.asked = []; keep(); }
    else {
      state.asking = [...(again && state.asking || []), ...state.asked].slice(-3); state.asked = []; state.drew = false; state.turn++; keep();
      const draw = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'ww-mini', 'assets', 'draw.mjs'), day = new Date().toLocaleDateString('sv'), note = path.join(root, day, 'artifact'), id = fs.existsSync(note) && fs.readFileSync(note, 'utf8').trim();
      const call = `\`node "${draw}" --live${state.slug ? '' : ' <slug>'} <<'EOF'\` … the story … \`EOF\``;
      tell(`The user has your answer. Now add it to the live page of this session (yuumi:ww-live), ${id && state.day === day && state.dir
        ? `with two calls in one message, in this order: ${call}, and the update of artifact ${id} with ${path.join(state.dir, `mini-${day}.html`)} served as index.html, on the version that your last update returned.`
        : `with this call: ${call}. Then do what its line "artifact:" says.`} What happens step by step is a strip of three or four panels, at most 18 lines; anything else is another drawing of at most 12 lines, two when the answer makes two separate points. If the user asked for comics on this page, it is a strip in any case. The script puts the question above it.${state.cast?.length ? ` Characters already on the page, to use without a new @ line: ${state.cast.join(', ')}.` : ''} Then write only the link to the artifact${state.slug ? `, ending in #${state.slug}` : ''}: do not repeat the answer.`);
    }
  }
} catch { /* a broken state must not stop a prompt */ }
