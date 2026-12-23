#!/usr/bin/env node
/* Finishes a yuumi:ww page:  node page.mjs page.html   writes index.html beside it, one screenshot per section in shots/, and prints whatever is
   cut off, overlapped, unreadable, or not drawn as written. page.html stays as you wrote it. Needs Node 22+ and Chrome (CHROME=/path if elsewhere).
   - A page without the crayon of artifact-style/assets/starter.html gets it, below your <title> and <meta> and above your <style>.
   - <icon name="lock" x="200" y="120" size="70" color="#dc9a00" rotate="0"/> inside a drawing becomes that icon, centred on x, y.
   - <script type="strip"> becomes the comic strip that it describes, in its place on the page:

   <script type="strip">
   const reader = (s, x, o) => s.who(x, 'reader', 'blue', { shape: 'can', glasses: true, ...o });   // later strips can use it too
   strip(                             // three or four panels
     panel(s => {                     // 440 wide (660 in a strip of two); floor, names and balloons place themselves
       s.tag('① 읽기');
       const r = reader(s, 110), w = s.who(330, 'writer', 'green', { shape: 'can', prop: 'pencil', mood: 'worry' });
       s.arrow(r, w, 'blue', { label: 'UPDATE' });
       s.say(r, '저는 읽기 전용이라\n넘길게요!');  s.say(w, '썼어요!');
       s.note('caption along the bottom');
     }), panel(...), panel(...));
   scene(1320, 420, s => { ... });    // one drawing without a frame, for what has no order; you place everything
   </script>

   Colours: blue #2c62c8, green #2c8c45, amber #dc9a00, red #d63a24, purple #7b46b8, pink #cc4486, teal #14807a, ink #33291f, or any #hex. x, y are SVG units, y grows down.
   who(x, name, colour, { shape, mood, wear, prop, side:'L'|'R', glasses, cap, wave, y, k })  y = floor, k = scale; in a panel a big one shrinks to fit
     shape: box can (a database) bean doc chest (these five also take w, h)   people by their hair: person bob bun curly
       cat dog bear rabbit bird fish turtle bee octopus elephant (PostgreSQL) whale (Docker) penguin (Linux) snake (Python) crab (Rust)
       monster ghost bug virus bomb flame   server cloud chip robot container bucket funnel wall gear shield lock key jar
       phone screen camera mic battery clock calendar book folder mail card ticket stamp seal   coin money parcel gift bag cup trophy ball flask bulb
       house building shop bank factory hospital castle globe car bus truck train plane ship rocket balloon
       sun moon planet mountain tree plant leaf flower drop star heart brain apple egg
     mood: smile happy laugh love wow wink cool think flat sleep worry sweat cry sick dizzy wide angry shout
     wear: 'crown scarf', any of glasses cap hat helmet crown grad chef headset tie scarf ribbon halo horns patch
     prop: any icon name, held in the hand on `side` (default R)
   icon(x, y, name, colour, k)   about 70 x 70, centred; every shape above, and
     pencil brush ruler scissors hammer wrench broom palette clip contract receipt id calc scale medal like hand target flag puzzle dice magnet
     db table file code terminal window branch nodes org queue layers cpu copy trash link plug pipe switch slider gauge antenna wifi printer
     wallet percent tag cart chart pie trend fall   check cross plus minus up down swap retry upload download play pause infinity question info warn
     bell chat speaker send eye lens finger mask skull tomb zzz   hourglass pulse thermo pill dna atom spark (AI)   user image video music
     paw bowl fire bolt rain snow wind wave umbrella map pin compass signpost bridge ladder stairs door bike golf club scope
   say(who, 'line\nline', { x, y, size })     card(x, y, 'line\nline', colour, { size, gift })
   text(x, y, str, { size, c, anchor })  arrow(from, to, colour, { label, bend, dash })  from, to = what who, icon or card returned, or x, y
   cross(x, y, k)  check(x, y, k)  line(pathData, colour, width, { dash })  obj(pathData, colour)
   In a panel: free area y 66-228 above the heads, characters y 236-366, names at 398. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { chrome, check, inspect, wipe } from '../../artifact-style/assets/check.mjs';
import { INK, ICONS, BODY, MOODS, WEAR, named, feeling, top, tall, drawFace, rr, circle, clamp } from '../../ww-mini/assets/art.mjs';

const HEX = { blue: ['#2c62c8', '#1f4fae'], green: ['#2c8c45', '#1f7235'], amber: ['#dc9a00', '#8a5d00'], red: ['#d63a24', '#c02f1b'], purple: ['#7b46b8', '#653699'], pink: ['#cc4486', '#ad2f6d'], teal: ['#14807a', '#0d645f'], ink: ['#33291f', '#33291f'] };
const hex = c => (HEX[c] || [c])[0], dark = c => (HEX[c] || [c, c])[1];
const widths = new Map(), unknown = new Set();
let measure; const setMeasure = f => { measure = f; }; // yuumi:ww-mini measures from a table, without Chrome
const W = (s, size) => { if (measure) return measure(s) * size; if (!widths.has(s)) unknown.add(s); return (widths.get(s) ?? s.length * .62) * size; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = n => Math.round(n * 10) / 10;

class Scene { // `checked`: a drawing of page.html, where whatever cannot be drawn as written goes to `bad` and from there to the list of faults
  constructor(w, h, panel) { Object.assign(this, { w, h, panel, a: [], l: [], t: [], says: [], alt: [], bad: new Set(), links: new Map(), k: 1, floor: panel ? 366 : h - 60 }); }
  at(x, y, k, fn, rot = 0) {
    const [a, l, k0] = [this.a, this.l, this.k]; this.a = []; this.l = []; this.k = k0 * k; fn(); this.k = k0;
    const g = q => q.length ? [`<g transform="translate(${r(x)} ${r(y)})${rot ? ` rotate(${rot})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${q.join('')}</g>`] : [];
    this.a = [...a, ...g(this.a)]; this.l = [...l, ...g(this.l)];
  }
  item(kind, name, fn, box, parts) { const a = this.a; this.a = []; fn(); this.a = [...a, `<g data-k="${kind}" data-n="${esc(name)}"${box ? ` data-b="${box.map(r)}"` : ''}${parts && this.checked ? ` data-parts="${JSON.stringify(parts.map(b => b.map(r)))}"` : ''}>${this.a.join('')}</g>`]; }
  hue(c) { if (this.checked && !HEX[c] && !/^(#[\da-f]{3,8}|(rgb|hsl)a?\(.*)$/i.test(c)) this.bad.add(`colour "${c}" is not one of ${Object.keys(HEX).join(' ')}`); }
  asked(what, o, names, numbers = []) { if (!this.checked) return; for (const k of Object.keys(o || {})) if (!names.includes(k)) this.bad.add(`${what} has no option "${k}": ${names.join(' ')}`); if (numbers.some(v => !Number.isFinite(v))) this.bad.add(`${what} needs numbers for its place, not ${numbers.map(v => typeof v === 'object' ? 'an object' : v).join(', ')}`); }
  obj(d, c, { sw = 6, wash = .16, hatch = .3, base = '#fbf6e9' } = {}) {
    this.hue(c); if (/NaN|undefined/.test(d)) this.bad.add('a shape has a place that is not a number'); c = hex(c); sw = Math.max(sw, 3.4 / this.k);
    this.a.push(`<path d="${d}" fill="${base}"/><path d="${d}" fill="${c}" opacity="${wash}"/>${hatch ? `<path d="${d}" fill="${c}" opacity="${hatch}" mask="url(#hatch)"/>` : ''}<path d="${d}" fill="none" stroke="${c}" stroke-width="${r(sw)}" stroke-linejoin="round"/>`);
    if (this.k >= .7) this.l.push(`<path d="${d}" stroke="${c}"/>`);
  }
  line(d, c = 'ink', sw = 6, { op, dash } = {}) { this.hue(c); if (/NaN|undefined/.test(d)) this.bad.add('a line has a place that is not a number'); this.a.push(`<path d="${d}" fill="none" stroke="${hex(c)}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${op ? ` opacity="${op}"` : ''}${dash ? ` stroke-dasharray="${dash === true ? '14 12' : dash}"` : ''}/>`); }
  text(x, y, s, o = {}) {
    const { size = 24, c = 'ink', anchor = 'middle', rot = 0 } = o; this.hue(c); this.asked('text', o, ['size', 'c', 'anchor', 'rot'], [x, y]); s = String(s);
    if (s.includes('\n')) return s.split('\n').forEach((q, i) => this.text(x, y + i * size * 1.2, q, o));
    this.t.push(`<text x="${r(x)}" y="${r(y)}" font-size="${r(size)}" fill="${dark(c)}" text-anchor="${anchor}"${rot ? ` transform="rotate(${rot} ${r(x)} ${r(y)})"` : ''}>${esc(s)}</text>`);
    this.alt.push(s);
  }
  wrap(s, size, max, n) { // the lines as written, or as few as fit; the size gives way down to 18
    const fit = q => { const out = ['']; for (const w of s.split(/\s+/)) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (W(t, q) <= max || !out.at(-1)) out[out.length - 1] = t; else out.push(w); } return out; }, one = Math.min(size, size * max / W(s, size));
    if (!s.includes('\n') && one >= 18) return [[s], one]; let q = Math.min(size, 22), L = s.includes('\n') ? s.split('\n') : fit(q); while (q > 18 && L.length > n) L = fit(--q); q = Math.min(q, ...L.map(t => q * max / W(t, q)));
    if (L.length > n || q < 18) this.bad.add(`"${s.replace(/\n/g, ' ')}" is too long for ${n} lines`); return [L, q]; }
  tag(s, c) { const [L, size] = this.wrap(String(s), 27, this.w - 50, 2); L.forEach((q, i) => this.text(24, L.length > 1 ? 36 + i * 24 : 46, q, { anchor: 'start', size, c })); }
  note(s, c) { const [L, size] = this.wrap(String(s), 24, this.w - 52, 2); this.noted = Math.max(this.noted || 0, L.length); L.forEach((q, i) => this.text(this.w / 2, this.floor + 74 + i * 27, q, { size, c })); }
  face(x, y, k, mood, glasses) { this.at(x, y, k, () => drawFace(this, mood, glasses)); }
  body(b, c, mood, glasses) {
    if (b.legs !== false) this.line('M-24 -8V3M24 -8V3', c, 9); b.d((d, o) => this.obj(d, c, o), (d, w = 5) => this.line(d, c, w), this);
    this.face(b.fx || 0, b.f, 1.05 * (b.fk || 1), mood, glasses); if (b.over) b.over(this, c); }
  dress(a) { for (const w of a.wear || []) this.at(a.body.fx || 0, 0, 1, () => WEAR[w][1](this, w === 'cap' && a.cap || a.colour, top(a.body), a.body.f, a.body.hq || Math.min(a.body.w / 2, 62))); }
  drawIcon(name, c) { // a character without an icon of its own is drawn small, face and all
    const id = typeof name === 'function' || Object.hasOwn(BODY, name) && !Object.hasOwn(ICONS, name) ? name : named(name, ICONS, BODY), f = typeof id === 'function' ? id : ICONS[id], b = BODY[id]; if (!f && !b) throw Error(`no icon "${name}": ${Object.keys({ ...ICONS, ...BODY }).join(' ')}`);
    if (f) return f((d, o) => this.obj(d, c, { sw: 4.5, wash: .2, ...o }), (d, w = 5) => this.line(d, c, w)); const k = 72 / Math.max(b.w, b.h); this.at(0, b.h * k / 2, k, () => this.body(b, c)); }
  icon(x, y, name, c = 'ink', k = 1) { this.asked('icon', {}, [], [x, y, k]); this.item('icon', name, () => this.at(x, y, k, () => this.drawIcon(name, c))); return this.place(x - 36 * k, y - 36 * k, x + 36 * k, y + 36 * k); }
  place(left, top, right, bottom, more) { return { x: (left + right) / 2, y: (top + bottom) / 2, left, top, right, bottom, scene: this, ...more }; }
  who(x, name, c = 'ink', o = {}) {
    const { shape = 'box', mood = 'smile', prop, side = 'R', wear = [], glasses, cap, wave, y = this.floor } = o, odd = (what, v, all) => { if (this.checked) this.bad.add(`who "${name}": ${what} "${v}" is not one of ${all.join(' ')}`); };
    const kind = named(shape, BODY) || (odd('shape', shape, Object.keys(BODY)), 'box'), look = feeling(mood) || (odd('mood', mood, MOODS), 'smile'), words = [wear].flat().flatMap(q => String(q).split(/[\s,]+/)).filter(Boolean), base = BODY[kind], { w = base.w, h = base.h } = o;
    const worn = [...new Set([...cap ? ['cap'] : [], ...words.filter(q => q !== 'glasses').map(q => named(q, WEAR) || odd('wear', q, ['glasses', ...Object.keys(WEAR)])).filter(Boolean)])]; if (!['L', 'R'].includes(side)) odd('side', side, ['L', 'R']);
    const resized = w !== base.w || h !== base.h; if (resized && !base.grow) this.bad.add(`who "${name}": a ${kind} keeps its form, so give it k instead of w and h`);
    const body = resized && base.grow ? { ...base, w, h, f: base.f - (h - base.h) * base.grow, d: (a, l, s) => base.d(a, l, s, w, h) } : base, a = { body, colour: c, wear: worn, cap: cap === true ? c : cap }, high = tall(a);
    const { k = this.panel && !resized ? Math.min(1, Math.floor(100 * Math.min(140 / body.w, 160 / high, prop ? 166 / (body.w + 58) : 1)) / 100) : 1 } = o; // leaves room for a balloon above, and for an arrow between two that hold a prop on the far side
    this.asked('who', o, ['shape', 'mood', 'prop', 'side', 'wear', 'glasses', 'cap', 'wave', 'y', 'k', 'w', 'h'], [x, y, k, w, h]);
    const q = body.w / 2, d = side === 'L' ? -1 : 1, hand = q + (prop ? 58 : wave ? 30 : 6);
    x = clamp(x, (d < 0 ? hand : q + 6) * k + 16, this.w - (d > 0 ? hand : q + 6) * k - 16);
    this.item('who', name || 'character', () => this.at(x, y, k, () => {
      if (prop || wave) this.line(prop ? `M0 -46H${d * (q - 6)}Q${d * (q + 12)} -42 ${d * (q + 20)} -56` : `M0 -56H${d * (q - 6)}Q${d * (q + 18)} -64 ${d * (q + 22)} -92`, c, 8); // from the middle: the body covers what is behind it
      this.body(body, c, look, glasses || words.includes('glasses')); this.dress(a);
      if (prop) this.at(d * (q + 30), -78, .68, () => this.drawIcon(prop, c));
    }), null, [[x - (body.hq || q) * k, y - body.h * k, x + (body.hq || q) * k, y], ...(prop ? [[x + (d * (q + 30) - 25) * k, y - 103 * k, x + (d * (q + 30) + 25) * k, y - 53 * k]] : [])]);
    if (name) { const size = 24, half = W(name, size) / 2 + 20; this.text(clamp(x, half, this.w - half), y + 32, name, { c, size }); }
    const ear = worn.includes('headset') ? Math.max(0, (body.hq || Math.min(q, 62)) + 12 - q) * k : 0, reach = (prop ? 60 : wave ? 30 : 0) * k, who = this.place(x - q * k, y - high * k, x + q * k, y, { x, y: y - 45 * k, name, below: name ? 44 : 8, L: Math.max(ear, d < 0 ? reach : 0), R: Math.max(ear, d > 0 ? reach : 0) }); (this.cast ??= []).push(who); return who;
  }
  say(who, str, o = {}) {
    if (typeof who === 'string') who = this.cast?.find(q => q.name === who) || who; if (!who || who.top == null || who.scene && who.scene !== this) return void this.bad.add(`say("${String(str).replace(/\n/g, ' ')}"): ${who?.name || who} is not a character of this drawing`);
    const { x, y, size } = o; this.asked('say', o, ['x', 'y', 'size']); this.says.push({ who, lines: String(str).split('\n'), x, y, fixed: size }); }
  fit(b, size) {
    const n = b.lines.length, w = Math.max(...b.lines.map(s => W(s, size))); b.size = size; b.lh = size * 1.18;
    b.rx = w / 2 * (n > 1 ? 1.2 : 1.15) + 12; b.ry = n * b.lh / 2 * (n > 1 ? 1.27 : 1.4) + 8;
  }
  layout() { // one row when it fits, otherwise stacked in speaking order
    const m = 18, S = this.says.filter(b => b.x == null), size = n => this.says.forEach(b => this.fit(b, b.fixed || n));
    const inRow = () => S.reduce((n, b) => n + 2 * b.rx + 8, -8) <= this.w - 2 * m, stacks = () => S.reduce((y, b) => y + 2 * b.ry + 3, 66) <= Math.min(...S.map(b => b.who.top)) - 8;
    const sizes = [26, 25, 24, 23, 22, 21, 20], pick = this.panel && S.length ? sizes.find(n => (size(n), inRow() || stacks())) : 26; size(pick || 20);
    const row = inRow();
    if (this.panel && row) { const o = [...S].sort((a, b) => a.who.x - b.who.x); let left = m; o.forEach((b, i) => { const rest = o.slice(i + 1).reduce((n, q) => n + 2 * q.rx + 8, 0); b.x = clamp(b.who.x, left + b.rx, this.w - m - rest - b.rx); left = b.x + b.rx + 8; b.y ??= Math.max(68 + b.ry, 188 - b.ry); }); }
    else { let y = 66; const tails = []; for (const b of S) {
      let lo = m + b.rx, hi = this.w - m - b.rx; for (const q of this.panel ? tails : []) if (q < b.who.x) lo = Math.max(lo, q + 14 + b.rx); else if (q > b.who.x) hi = Math.min(hi, q - 14 - b.rx);
      b.x = lo > hi ? clamp(b.who.x, m + b.rx, this.w - m - b.rx) : clamp(b.who.x, lo, hi); b.y ??= this.panel ? y + b.ry : b.who.top - 26 - b.ry; y = b.y + b.ry + 3; tails.push(b.who.x); } }
    for (const b of this.says) { b.y ??= b.who.top - 26 - b.ry; this.balloon(b); }
  }
  balloon({ who, lines, size, lh, x, y, rx, ry }) {
    const N = 96, n = 2 / 2.35, p = i => { const a = i / N * 2 * Math.PI, f = v => Math.sign(v) * Math.abs(v) ** n; return [x + rx * f(Math.cos(a)), y + ry * f(Math.sin(a))]; };
    const tip = [who.x + clamp((x - who.x) * .12, -10, 10), who.top - 5], bx = tip[0] + (x - tip[0]) * .35, P = Array.from({ length: N }, (_, i) => p(i));
    const hit = P.reduce((m, q, i) => Math.hypot(q[0] - bx, q[1] - tip[1]) < Math.hypot(P[m][0] - bx, P[m][1] - tip[1]) ? i : m, 0), base = P[hit], out = [];
    for (let j = 0; j < N; j++) { const i = (hit + N / 2 + j) % N; if (i === hit) out.push(tip); else if (Math.hypot(P[i][0] - base[0], P[i][1] - base[1]) > 13) out.push(P[i]); }
    this.item('say', lines.join(' '), () => this.a.push(`<path d="M${out.map(q => q.map(r).join(' ')).join('L')}Z" fill="#fffefb" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`), [x - rx, y - ry, x + rx, y + ry]);
    const at = this.alt.length; lines.forEach((s, i) => this.text(x, y - lines.length * lh / 2 + lh * (i + .77), s, { size })); this.alt.splice(at, lines.length, `${who.name || ''}: ${lines.join(' ')}`);
  }
  card(x, y, str, c = 'ink', o = {}) {
    const { size = 24, rot = -1.2, gift } = o; this.asked('card', o, ['size', 'rot', 'gift'], [x, y]); const lines = String(str).split('\n'), lh = size * 1.28, w = Math.max(...lines.map(s => W(s, size))) / 2 + 18, h = lines.length * lh / 2 + 9;
    this.item('card', lines.join(' '), () => this.at(x, y, 1, () => { this.obj(rr(-w, -h, 2 * w, 2 * h, 6), c, { sw: 5, hatch: 0, wash: .09, base: '#fffdf6' }); if (gift) this.line(`M0 ${-h}c-30 -32 -44 -2 0 0c44 -2 30 -32 0 0`, 'amber', 5); }, rot));
    lines.forEach((s, i) => this.text(x, y + (i - (lines.length - 1) / 2) * lh + size * .33, s, { size, c, rot })); return this.place(x - w, y - h, x + w, y + h);
  }
  arrow(...given) { // each end is x, y or something that was drawn; between two of those every further arrow gets a line of its own
    const end = () => typeof given[0] === 'object' && given[0] ? given.shift() : { x: given.shift(), y: given.shift() }, A = end(), B = end(), [c = 'ink', o = {}] = given, { label, bend = 0, dash, sw = 6, size = 23 } = o; let { x: x1, y: y1 } = A, { x: x2, y: y2 } = B; this.asked('arrow', o, ['label', 'bend', 'dash', 'sw', 'size'], [x1, y1, x2, y2]); if (this.checked && ![x1, y1, x2, y2].every(Number.isFinite)) return;
    if ([A, B].some(q => q.scene && q.scene !== this)) return void this.bad.add('an arrow points at something in another drawing');
    if (A.scene || B.scene) { const box = q => ({ L: 0, R: 0, below: 0, left: q.x, right: q.x, top: q.y, bottom: q.y, ...q }), a = box(A), b = box(B), g = q => q.scene ? 10 : 0, key = [A, B].map(q => this.links.get(q) || (this.links.set(q, this.links.size + 1), this.links.get(q))).sort().join(), n = this.links.get(key) || 0; this.links.set(key, n + 1);
      if (a.right < b.left || b.right < a.left) { const s = a.right < b.left ? 1 : -1; x1 = s > 0 ? a.right + a.R + g(A) : a.left - a.L - g(A); x2 = s > 0 ? b.left - b.L - g(B) : b.right + b.R + g(B); const mid = Math.max(a.top, b.top) < Math.min(a.bottom, b.bottom) ? A.scene && B.scene ? Math.min(y1, y2) : A.scene ? y2 : y1 : null; y1 = (mid ?? y1) - n * 46; y2 = (mid ?? y2) - n * 46; if ((x2 - x1) * s < 30) this.bad.add(`no room for the arrow between "${A.name || 'one'}" and "${B.name || 'the other'}"`); }
      else { const s = a.bottom < b.top ? 1 : -1, x = Math.max(a.left, b.left) / 2 + Math.min(a.right, b.right) / 2; x1 = x2 = x + n * 46; y1 = s > 0 ? a.bottom + a.below + g(A) : a.top - g(A); y2 = s > 0 ? b.top - g(B) : b.bottom + b.below + g(B); if ((y2 - y1) * s < 30) this.bad.add(`no room for the arrow between "${A.name || 'one'}" and "${B.name || 'the other'}"`); } }
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, mx = (x1 + x2) / 2 + (y2 - y1) / L * bend, my = (y1 + y2) / 2 - (x2 - x1) / L * bend, ang = Math.atan2(y2 - my, x2 - mx) * 180 / Math.PI;
    const before = this.a; if (this.checked) this.a = []; this.line(`M${r(x1)} ${r(y1)}Q${r(mx)} ${r(my)} ${r(x2)} ${r(y2)}`, c, sw, { dash }); this.at(x2, y2, 1, () => this.line('M-16 -11L0 0L-16 11', c, sw), r(ang)); if (this.checked) this.a = [...before, `<g data-arrow="${[x1, y1, mx, my, x2, y2].map(r)}">${this.a.join('')}</g>`];
    if (label) { const rows = String(label).split('\n'), fit = A.scene && B.scene && !o.size && y1 === y2 ? clamp(size * (L + 12) / Math.max(...rows.map(s => W(s, size))), 20, size) : size; // between two characters it gives way down to 20
      this.text((x1 + x2 + 2 * mx) / 4, (y1 + y2 + 2 * my) / 4 - 14 - (rows.length - 1) * fit * 1.2, label, { size: fit, c }); }
  }
  cross(x, y, k = 1) { this.at(x, y, k, () => this.line('M-24 -24L24 24M24 -24L-24 24', 'red', 8)); }
  check(x, y, k = 1) { this.at(x, y, k, () => this.line('M-22 0L-6 18L26 -22', 'green', 9)); }
  svg(seed) {
    let frame = ''; const { w, h } = this;
    if (this.panel) { const j = i => (Math.sin(seed * 12.99 + i * 78.23) * 43758.5 % 1) * 5; frame = `<path data-frame="1" d="M${r(9 + j(1))} ${r(9 + j(2))}L${r(w - 9 + j(3))} ${r(9 + j(4))}L${r(w - 9 + j(5))} ${r(h - 9 + j(6))}L${r(9 + j(7))} ${r(h - 9 + j(8))}Z" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linejoin="round"/>`; }
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.alt.join('. '))}"${this.panel ? ' data-panel="1"' : ''}${this.checked && this.bad.size ? ` data-bad="${esc(JSON.stringify([...this.bad]))}"` : ''}>\n<g filter="url(#crayon)">${this.a.join('')}${frame}</g>\n<g filter="url(#loose)" fill="none" stroke-width="2" opacity=".6">${this.l.join('')}</g>\n${this.t.join('\n')}\n</svg>`;
  }
}

const STARTER = new URL('../../artifact-style/assets/starter.html', import.meta.url), CSS = `body { margin: 0; color: ${INK}; } h1 { font-size: 46px; line-height: 1.25; margin: 36px 0 10px; } h2 { font-size: 34px; line-height: 1.3; margin: 52px 0 12px; }
svg[role=img] { display: block; width: 100%; height: auto; } .strip { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 14px; } .wide { overflow-x: auto; }
footer { font-size: 15px; margin: 52px 0 30px; } a { color: ${dark('blue')}; }
@media (max-width: 760px) { .strip { grid-template-columns: 1fr; } .wide svg { min-width: 860px; } h1 { font-size: 34px; } h2 { font-size: 28px; } }
`;
function kit() {
  let seed = 1;
  const draw = (w, h, fn, panel) => { const s = new Scene(w, h, panel); s.checked = true; fn(s); s.layout(); if (!s.a.length && s.t.length < 2) s.bad.add('nothing is drawn here'); return s; };
  const strip = (...ps) => { ps = ps.flat(); const S = ps.map(p => p(ps.length)), noted = Math.max(0, ...S.map(s => s.noted || 0)), n = ps.length, cols = n < 5 ? n : n % 4 ? 3 : 4; if (noted) S.forEach(s => s.h = 428 + noted * 34); return `<div class="strip" style="--n:${cols}${n === 1 ? ';max-width:560px;margin:0 auto' : ''}">\n${S.map(s => s.svg(seed++)).join('\n')}\n</div>`; };
  const parts = (sec, bad) => { let [h, ...b] = [sec].flat(); if (typeof h === 'function' || /^\s*<(div|svg)/.test(h)) [h, b] = [null, [h, ...b]]; b = b.flat(9).map(q => typeof q === 'function' ? strip(q) : q); if (!b.some(Boolean)) bad.push(`section "${h}" has no drawing`); return [h, ...b.filter(Boolean)]; }; // the heading may be left out, and a panel may stand alone
  return { W, INK, strip,
    panel: fn => n => draw({ 2: 660, 3: 440 }[n] || 440, 420, fn, true),
    scene: (w, h, fn) => `<div class="wide">${draw(w, h, fn).svg()}</div>`,
    page: ({ title, search = '', h1 = title, lang = 'ko', sections, footer = '', css = '' }) => {
      const bad = []; sections = sections.map(q => parts(q, bad)); const starter = fs.readFileSync(STARTER, 'utf8').replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>\n<meta name="claude:search" content="${esc(search)}">`);
      return `<!DOCTYPE html>\n<html lang="${lang}">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${starter}\n<style>
${CSS}${css}</style>\n<main${bad.length ? ` data-bad="${esc(JSON.stringify(bad))}"` : ''}>\n<h1>${esc(h1)}</h1>\n${sections.map(([h, ...b]) => `<section>${h ? `<h2>${esc(h)}</h2>` : ''}\n${b.join('\n')}\n</section>`).join('\n')}\n<footer>${footer}</footer>\n</main>\n</html>\n`;
    } };
}

export { Scene, W, setMeasure, esc, kit };

// <icon> tags become their drawings. One that cannot be drawn stays where it is, and is named in `bad`.
const TAKES = ['name', 'x', 'y', 'size', 'color', 'rotate'];
const props = (html, bad) => html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<icon\b((?:"[^"]*"|'[^']*'|[^>"'])*)>(?:[^<]*<\/icon>)?/gi, (tag, attrs) => {
  if (attrs === undefined) { if (/^<script/i.test(tag) && /<icon\b/i.test(tag)) bad.add('a <script> on the page makes <icon> tags: write them into the drawing itself, or use s.icon in a strip'); return tag; }
  const a = Object.fromEntries([...attrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'\/>]+))/g)].map(m => [m[1].toLowerCase(), m[2] ?? m[3] ?? m[4]])), id = named(a.name, ICONS), [x, y, size, turn] = [a.x, a.y, a.size ?? 70, a.rotate ?? 0].map(v => v === undefined || v === '' ? NaN : +v);
  const why = !id ? `no icon "${a.name}": use a name from the list in ww/SKILL.md, or draw it yourself` : [x, y, size, turn].some(v => !Number.isFinite(v)) || size <= 0 ? `icon "${a.name}" needs plain numbers: ${tag}` : Object.keys(a).find(k => !TAKES.includes(k)) ? `icon "${a.name}" takes ${TAKES.join(', ')}: ${tag}` : '';
  if (why) { bad.add(why); return tag; }
  const s = new Scene(0, 0); s.at(x, y, Math.round(size / 70 * 1000) / 1000, () => s.drawIcon(id, a.color || 'ink'), turn); return `<g data-icon="${id}">${s.a.join('')}</g>`;
});

// The strips are read once and run as one script, so that a character made in the first can be used in the next. Returns the function that draws the page with the widths known so far, and tells what it could not draw.
function compose(source) {
  const bad = new Set(), strips = [], STRIP = /<!--[\s\S]*?-->|<script\b[^>]*\btype\s*=\s*["']?strip["']?[^>]*>([\s\S]*?)<\/script\s*>/gi;
  for (const m of source.matchAll(STRIP)) if (m[1] !== undefined) strips.push({ code: m[1], line: source.slice(0, m.index).split('\n').length });
  const live = source.replace(/<!--[\s\S]*?-->/g, ''); if ((live.match(/<script\b[^>]*\btype\s*=\s*["']?strip\b/gi) || []).length > strips.length) bad.add('a <script type="strip"> has no </script>, so it is not drawn');
  for (const [, type, code] of live.matchAll(/<script\b[^>]*\btype\s*=\s*["']?([^\s"'>]+)[^>]*>([\s\S]*?)<\/script\s*>/gi)) if (!/^(strip|module|.*(java|ecma)script)$/i.test(type) && /\b(strip|panel|scene)\s*\(/.test(code)) bad.add(`<script type="${type}"> is not drawn: write type="strip"`);
  const where = i => `strip ${i + 1} (line ${strips[i].line})`, NAMES = ['begin', 'strip', 'panel', 'scene', 'W', 'INK'], read = (code, i) => { try { return new Function(...NAMES, code); } catch (e) { throw Error(i === undefined ? `the strips are one script: ${e.message}` : `${where(i)}: ${e.message}`); } };
  const joined = n => strips.slice(0, n).map((s, i) => `begin(${i});\n${s.code}\n;`).join('');
  strips.forEach((s, i) => { read(s.code, i); try { read(joined(i + 1)); } catch (e) { throw Error(`${where(i)}: ${e.message.replace('the strips are one script: ', '')}: the strips are one script, so an earlier one has it`); } }); const all = read(joined());
  const html = props(source, bad), look = CSS.replace('svg[role=img]', ':is(.toon-strip, .toon-wide) svg').replaceAll('.strip', '.toon-strip').replaceAll('.wide', '.toon-wide');
  const starter = /id=["']crayon["']/.test(html) ? '' : fs.readFileSync(STARTER, 'utf8').replace(/<title>.*?<\/title>\s*/, ''), lang = /[가-힣]/.test(html) ? 'ko' : 'en';
  return () => {
    const K = kit(), out = strips.map(() => []); let now = 0; const add = s => { out[now].push(s); return s; };
    globalThis.drawStrips = () => all(i => { now = i; }, (...ps) => add(K.strip(...ps)), K.panel, (w, h, fn) => add(K.scene(w, h, fn)), W, INK);
    try { vm.runInThisContext('drawStrips()', { timeout: 5000 }); } catch (e) { throw Error(`${where(now)}: ${e.message}`); }
    const told = [...bad, ...out.flatMap((s, i) => s.length ? [] : [`${where(i)} draws nothing: call strip(...) or scene(...) in it`])]; let n = 0;
    let page = html.replace(STRIP, (all, code) => code === undefined ? all : out[n++].join('\n').replaceAll('<div class="strip"', '<div class="toon-strip"').replaceAll('<div class="wide"', '<div class="toon-wide"'));
    const own = `${starter}\n<style>\n${look}</style>\n`; if (/<!doctype|<html\b/i.test(page)) { // a whole document: above its first style, or where its content begins
      let at = -1; page.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|(<style\b|<\/head\s*>|<body\b|<main\b)/gi, (m, hit, i) => { if (hit && at < 0) at = i; }); if (at < 0) at = page.match(/^[\s\S]*?(?:<html\b[^>]*>|<!doctype[^>]*>(?!\s*<html\b))/i)[0].length;
      return { page: page.slice(0, at) + own + page.slice(at), told }; }
    const head = page.match(/^(?:\s*(?:<title>[\s\S]*?<\/title>|<(?:meta|link)\b[^>]*>))*/)[0];
    return { page: `<!DOCTYPE html>\n<html lang="${lang}">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${head.trim()}\n${own}${page.slice(head.length)}\n</html>\n`, told };
  };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
const src = path.resolve(process.argv[2] || 'page.html'), html = path.join(path.dirname(src), 'index.html'), rough = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'page-')), 'rough.html'), mine = () => fs.existsSync(html) && fs.readFileSync(html, 'utf8').includes('.toon-strip {'); let made = false;
try {
  if (src === html) throw Error('call your page page.html: index.html is the file that this script writes');
  if (fs.existsSync(html) && !mine()) throw Error(`${html} is someone else's page: put page.html in a new folder`);
  wipe(path.join(path.dirname(src), 'shots')); const draw = compose(fs.readFileSync(src, 'utf8')); fs.writeFileSync(rough, draw().page);
  await chrome(async open => {
    if (unknown.size) { // a rough page first: Chrome measures its words, and index.html is written with the real widths
      const p = await open(rough, 1400);
      const got = await p.run(async ss => { await Promise.race([document.fonts.load('700 100px Gaegu', ss.join('')), new Promise(ok => setTimeout(ok, 8000))]); const x = document.createElement('canvas').getContext('2d'); x.font = '700 100px Gaegu, "Gowun Dodum"'; return [document.fonts.check('700 100px Gaegu'), ss.map(s => x.measureText(s).width / 100)]; }, [...unknown]);
      [...unknown].forEach((s, i) => widths.set(s, got[1][i])); draw();
      const more = [...unknown].filter(s => !widths.has(s)); (await p.run(ss => { const x = document.createElement('canvas').getContext('2d'); x.font = '700 100px Gaegu, "Gowun Dodum"'; return ss.map(s => x.measureText(s).width / 100); }, more)).forEach((w, i) => widths.set(more[i], w)); // lines that were broken anew
      if (!got[0]) console.log('warning: the Gaegu font did not load, so widths are approximate');
    }
    const { page, told } = draw(); fs.writeFileSync(html, page); made = true; await check(open, html, undefined, told);
  });
} catch (e) { if (!made && src !== html && mine()) fs.rmSync(html); /* the page of an earlier run must not be published for this one */ console.log(`${made ? 'not checked' : 'not drawn'}: ${e.message}`); process.exitCode ||= 1; } finally { fs.rmSync(path.dirname(rough), { recursive: true, force: true }); }
}
