#!/usr/bin/env node
/* Crayon comic pages. Write only the story in page.mjs, then run:  node toon.mjs page.mjs
   It writes index.html beside page.mjs, one screenshot per section in shots/, and prints whatever is cut off,
   overlapped, unreadable, or not drawn as written. Needs Node 22+ and Chrome (CHROME=/path if elsewhere).

   export default ({ page, strip, panel, scene }) => page({
     title: 'Tab title', search: 'one or two English sentences on what the page shows', h1: 'Heading',
     sections: [                      // first section may leave out its heading: [null, ...]
       ['Section heading', strip(     // three or four panels
         panel(s => {                 // 440 wide (660 in a strip of two); floor, names and balloons place themselves
           s.tag('① 읽기');
           const r = s.who(110, 'reader', 'blue', { shape: 'can', glasses: true });
           const w = s.who(330, 'writer', 'green', { shape: 'can', prop: 'pencil', mood: 'worry' });
           s.arrow(r, w, 'blue', { label: 'UPDATE' });
           s.say(r, '저는 읽기 전용이라\n넘길게요!');  s.say(w, '썼어요!');
           s.note('caption along the bottom');
         }), panel(...), panel(...))],
       ['A comparison', scene(1320, 420, s => { ... })],   // one drawing, no frame, free placement
     ],
     footer: 'HTML with the source links' });

   Colours: blue green amber red purple pink teal ink. x, y are SVG units, y grows down.
   who(x, name, colour, { shape, mood, prop, side:'L'|'R', glasses, cap, wave, y, k, w, h })  y = floor, k = scale
     shape: box can bean doc person chest   mood: smile worry cry wide angry sleep flat
     prop: any icon name, held in the hand on `side` (default R)
   icon(x, y, name, colour, k)   about 70 x 70, centred
     pencil lens key lock clock mail plug pipe book gear shield phone rocket retry parcel bell bug coin flag tag tomb wrench scope
   say(who, 'line\nline', { x, y, size })     card(x, y, 'line\nline', colour, { size, gift })
   text(x, y, str, { size, c, anchor })  arrow(from, to, colour, { label, bend, dash })  from, to = what who, icon or card returned, or x, y
   cross(x, y, k)  check(x, y, k)  line(pathData, colour, width, { dash })  obj(pathData, colour)
   In a panel: free area y 66-228 above the heads, characters y 236-366, names at 398. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chrome, check, inspect } from '../../artifact-style/assets/check.mjs';

const HEX = { blue: ['#2c62c8', '#1f4fae'], green: ['#2c8c45', '#1f7235'], amber: ['#dc9a00', '#8a5d00'], red: ['#d63a24', '#c02f1b'], purple: ['#7b46b8', '#653699'], pink: ['#cc4486', '#ad2f6d'], teal: ['#14807a', '#0d645f'], ink: ['#33291f', '#33291f'] };
const hex = c => (HEX[c] || [c])[0], dark = c => (HEX[c] || [c, c])[1], INK = HEX.ink[0];
const widths = new Map(), unknown = new Set();
let measure; const setMeasure = f => { measure = f; }; // yuumi:ww-fast measures from a table, without Chrome
const W = (s, size) => { if (measure) return measure(s) * size; if (!widths.has(s)) unknown.add(s); return (widths.get(s) ?? s.length * .62) * size; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = n => Math.round(n * 10) / 10, clamp = (v, a, b) => a > b ? (a + b) / 2 : Math.min(Math.max(v, a), b);
const rr = (x, y, w, h, q) => `M${x + q} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`;
const circle = (x, y, q) => `M${x - q} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0Z`;

const ICONS = { // o = filled shape, l = line
  pencil: (o, l) => { o('M-9 -36H9V20L0 38L-9 20Z'); l('M-9 20H9M-9 -24H9', 4); },
  lens: (o, l) => { l('M12 14L30 34', 8); o(circle(-6, -6, 24)); },
  key: (o, l) => { o(circle(-19, 0, 15)); l('M-4 0H32M20 0V14M32 0V16', 6); },
  lock: (o, l) => { l('M-16 -4V-16C-16 -38 16 -38 16 -16V-4', 6); o(rr(-26, -6, 52, 38, 6)); l('M0 8V18'); },
  clock: (o, l) => { o(circle(0, 0, 30)); l('M0 -17V0L12 8'); },
  mail: (o, l) => { o('M-34 -23H34V23H-34Z'); l('M-34 -23L0 5L34 -23', 4.5); },
  plug: (o, l) => { l('M-10 -18V-34M10 -18V-34M0 24V36', 6); o('M-24 -18H24V6C20 30 -20 30 -24 6Z'); },
  pipe: (o, l) => { l('M-8 -8H10M-8 8H10', 6); o('M-36 -22H-8V22H-36Z'); o('M8 -22H36V22H8Z'); },
  book: (o, l) => { o('M-34 -28H-1V28H-34Z'); o('M1 -28H34V28H1Z'); l('M-25 -12H-11M-25 2H-11M11 -12H25M11 2H25', 3.5); },
  gear: (o, l) => { l('M0 -34V34M-34 0H34M-24 -24L24 24M24 -24L-24 24', 10); o(circle(0, 0, 23)); o(circle(0, 0, 8)); },
  shield: (o, l) => { o('M0 -34L28 -24V0C28 18 14 30 0 36C-14 30 -28 18 -28 0V-24Z'); l('M-11 0L-2 10L13 -10'); },
  phone: (o, l) => { o(rr(-19, -34, 38, 68, 8)); l('M-8 -25H8M-3 25H3', 4); },
  rocket: (o, l) => { l('M-12 8L-26 28L-10 22M12 8L26 28L10 22'); o('M0 -36C20 -18 20 8 12 22H-12C-20 8 -20 -18 0 -36Z'); l('M-5 28L0 36L5 28'); },
  retry: (o, l) => l('M24 -10A26 26 0 1 0 26 10M8 -10H26V-28', 7),
  parcel: (o, l) => { o('M-30 -18H30V30H-30Z'); l('M-30 -18L-18 -34H18L30 -18M-8 -34V-4H8V-34', 4.5); },
  bell: (o, l) => { o('M-28 18C-18 8 -24 -28 0 -30C24 -28 18 8 28 18Z'); l('M-6 28Q0 34 6 28M0 -30V-36'); },
  bug: (o, l) => { l('M-32 -12L-16 -4M-34 8H-18M-28 28L-14 18M32 -12L16 -4M34 8H18M28 28L14 18M-8 -24L-14 -34M8 -24L14 -34', 4.5); o('M0 -26C24 -26 24 32 0 32C-24 32 -24 -26 0 -26Z'); l('M0 -10V30', 3.5); },
  coin: (o, l) => { o(circle(0, 0, 28)); l('M-13 -10L-6 12L0 -6L6 12L13 -10', 4.5); },
  flag: (o, l) => { l('M-20 36V-34', 6); o('M-20 -34L30 -20L-20 -2Z'); },
  tag: (o, l) => { o('M-34 -20H8L34 2L8 24H-34Z'); o(circle(10, 2, 5)); },
  tomb: (o, l) => { o('M-26 32V-8C-26 -42 26 -42 26 -8V32Z'); l('M0 -18V10M-12 -8H12'); },
  wrench: (o, l) => { l('M-20 30L8 -6', 13); l('M4 -34Q-6 -14 10 -4Q28 0 32 -20', 9); },
  scope: (o, l) => { l('M-6 14L-18 36M0 12L12 36'); o('M-34 12L14 -26L30 -6L-20 28Z'); },
};

const SHAPES = ['box', 'can', 'bean', 'doc', 'person', 'chest'], FACES = ['smile', 'worry', 'cry', 'wide', 'angry', 'sleep', 'flat'];

class Scene { // `checked`: a page.mjs drawing, where whatever cannot be drawn as written goes to `bad` and from there to the list of faults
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
  face(x, y, k, mood, glasses) { this.at(x, y, k, () => {
    const dot = (q, y, n) => this.a.push(`<circle cx="${q}" cy="${y}" r="${n}" fill="${INK}"/>`);
    for (const q of [-29, 29]) this.a.push(`<ellipse cx="${q}" cy="10" rx="8" ry="5.5" fill="#d9513a" opacity=".38"/>`);
    if (mood === 'sleep') this.line('M-22 -3Q-15 4 -8 -3M8 -3Q15 4 22 -3', INK, 4);
    else if (mood === 'cry') { this.line('M-22 -2Q-15 -10 -8 -2M8 -2Q15 -10 22 -2', INK, 4); this.line('M-17 6V18M17 6V18', '#5b8fe0', 5); }
    else for (const q of [-15, 15]) { if (mood === 'wide') this.a.push(`<circle cx="${q}" cy="-3" r="8" fill="#fff" stroke="${INK}" stroke-width="3.5"/>`); dot(q, -3, mood === 'wide' ? 3 : 5); }
    if (mood === 'worry') this.line('M-23 -11L-9 -17M23 -11L9 -17', INK, 3.5); if (mood === 'angry') this.line('M-23 -17L-9 -10M23 -17L9 -10', INK, 3.5);
    if (glasses) this.line(circle(-16, -3, 14) + circle(16, -3, 14), INK, 3.6);
    this.line({ sleep: 'M-5 12Q0 16 5 12', worry: 'M-9 16Q-4 9 0 14Q5 18 9 12', cry: 'M-9 19Q0 8 9 19', wide: circle(0, 15, 5), angry: 'M-9 17Q0 9 9 17', flat: 'M-9 14H9' }[mood] || 'M-10 11Q0 21 10 11', INK, 4);
  }); }
  drawIcon(name, c) { const f = typeof name === 'function' ? name : ICONS[name]; if (!f) throw Error(`no icon "${name}": ${Object.keys(ICONS).join(' ')}`); f((d, o) => this.obj(d, c, { sw: 4.5, wash: .2, ...o }), (d, w = 5) => this.line(d, c, w)); }
  icon(x, y, name, c = 'ink', k = 1) { this.asked('icon', {}, [], [x, y, k]); this.item('icon', name, () => this.at(x, y, k, () => this.drawIcon(name, c))); return this.place(x - 36 * k, y - 36 * k, x + 36 * k, y + 36 * k); }
  place(left, top, right, bottom, more) { return { x: (left + right) / 2, y: (top + bottom) / 2, left, top, right, bottom, scene: this, ...more }; }
  who(x, name, c = 'ink', o = {}) {
    const { shape = 'box', mood = 'smile', prop, side = 'R', glasses, cap, wave, y = this.floor, k = 1, w = shape === 'chest' ? 160 : 116, h = 126 } = o; this.asked('who', o, ['shape', 'mood', 'prop', 'side', 'glasses', 'cap', 'wave', 'y', 'k', 'w', 'h'], [x, y, k, w, h]);
    if (this.checked) for (const [what, v, all] of [['shape', shape, SHAPES], ['mood', mood, FACES], ['side', side, ['L', 'R']]]) if (!all.includes(v)) this.bad.add(`who "${name}": ${what} "${v}" is not one of ${all.join(' ')}`);
    const q = w / 2, d = side === 'L' ? -1 : 1, hand = q + (prop ? 58 : wave ? 30 : 6);
    x = clamp(x, (d < 0 ? hand : q + 6) * k + 16, this.w - (d > 0 ? hand : q + 6) * k - 16);
    this.item('who', name || 'character', () => this.at(x, y, k, () => {
      if (prop || wave) this.line(prop ? `M${d * (q - 4)} -46Q${d * (q + 12)} -42 ${d * (q + 20)} -56` : `M${d * (q - 4)} -56Q${d * (q + 18)} -64 ${d * (q + 22)} -92`, c, 8);
      if (shape !== 'person') this.line('M-26 -8V3M26 -8V3', c, 9);
      if (shape === 'can') { this.obj(`M${-q} ${20 - h}V-22C${-q} 0 ${q} 0 ${q} -22V${20 - h}Z`, c); this.obj(`M${-q} ${20 - h}a${q} 19 0 1 1 ${w} 0a${q} 19 0 1 1 ${-w} 0Z`, c, { hatch: .15 }); }
      else if (shape === 'bean') this.obj(`M${-q} -36C${-q} ${-h - 30} ${q} ${-h - 30} ${q} -36C${q} 4 ${-q} 4 ${-q} -36Z`, c);
      else if (shape === 'doc') { this.obj(`M${-q} ${-h}H${q - 28}L${q} ${28 - h}V-6H${-q}Z`, c); this.line(`M${q - 28} ${-h}V${28 - h}H${q}`, c, 4); this.line(`M${18 - q} -26H${q - 18}M${18 - q} -16H${q - 40}`, c, 3.5, { op: .7 }); }
      else if (shape === 'person') { this.obj('M-54 0C-54 -34 -36 -46 0 -46S54 -34 54 0Z', c); this.obj(circle(0, -84, 40), '#e09a5b', { sw: 5 }); this.obj('M-42 -80C-46 -142 46 -142 42 -80C30 -106 -16 -112 -42 -80Z', c, { wash: .5 }); }
      else { this.obj(rr(-q, -h, w, h - 6, shape === 'chest' ? 12 : 22), c); if (shape === 'chest') this.line(`M${-q} ${38 - h}H${q}M-9 ${38 - h}v12h18v-12`, c, 5); }
      this.face(0, shape === 'person' ? -78 : shape === 'can' || shape === 'chest' ? 72 - h : -h / 2 - 6, shape === 'person' ? .85 : 1.05, mood, glasses);
      if (cap) this.obj(`M-44 ${2 - h}C-40 ${-h - 38} 40 ${-h - 38} 44 ${2 - h}L72 ${4 - h}V${14 - h}H-44Z`, cap === true ? c : cap, { sw: 5, wash: .4 });
      if (prop) this.at(d * (q + 30), -78, .68, () => this.drawIcon(prop, c));
    }), null, [shape === 'person' ? [x - 44 * k, y - 126 * k, x + 44 * k, y] : [x - q * k, y - h * k, x + q * k, y], ...(prop ? [[x + (d * (q + 30) - 25) * k, y - 103 * k, x + (d * (q + 30) + 25) * k, y - 53 * k]] : [])]);
    if (name) { const size = 24, half = W(name, size) / 2 + 20; this.text(clamp(x, half, this.w - half), y + 32, name, { c, size }); }
    const reach = (prop ? 60 : wave ? 30 : 0) * k, who = this.place(x - q * k, y - (h + (cap ? 34 : shape === 'bean' ? 0 : 4)) * k, x + q * k, y, { x, y: y - 45 * k, name, below: name ? 44 : 8, L: d < 0 ? reach : 0, R: d > 0 ? reach : 0 }); (this.cast ??= []).push(who); return who;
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
    if (label) this.text((x1 + x2 + 2 * mx) / 4, (y1 + y2 + 2 * my) / 4 - 14 - (String(label).split('\n').length - 1) * size * 1.2, label, { size, c });
  }
  cross(x, y, k = 1) { this.at(x, y, k, () => this.line('M-24 -24L24 24M24 -24L-24 24', 'red', 8)); }
  check(x, y, k = 1) { this.at(x, y, k, () => this.line('M-22 0L-6 18L26 -22', 'green', 9)); }
  svg(seed) {
    let frame = ''; const { w, h } = this;
    if (this.panel) { const j = i => (Math.sin(seed * 12.99 + i * 78.23) * 43758.5 % 1) * 5; frame = `<path data-frame="1" d="M${r(9 + j(1))} ${r(9 + j(2))}L${r(w - 9 + j(3))} ${r(9 + j(4))}L${r(w - 9 + j(5))} ${r(h - 9 + j(6))}L${r(9 + j(7))} ${r(h - 9 + j(8))}Z" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linejoin="round"/>`; }
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.alt.join('. '))}"${this.panel ? ' data-panel="1"' : ''}${this.checked && this.bad.size ? ` data-bad="${esc(JSON.stringify([...this.bad]))}"` : ''}>\n<g filter="url(#crayon)">${this.a.join('')}${frame}</g>\n<g filter="url(#loose)" fill="none" stroke-width="2" opacity=".6">${this.l.join('')}</g>\n${this.t.join('\n')}\n</svg>`;
  }
}

function kit() {
  let seed = 1;
  const draw = (w, h, fn, panel) => { const s = new Scene(w, h, panel); s.checked = true; fn(s); s.layout(); if (!s.a.length && s.t.length < 2) s.bad.add('nothing is drawn here'); return s; };
  const strip = (...ps) => { ps = ps.flat(); const S = ps.map(p => p(ps.length)), noted = Math.max(0, ...S.map(s => s.noted || 0)), n = ps.length, cols = n < 5 ? n : n % 4 ? 3 : 4; if (noted) S.forEach(s => s.h = 428 + noted * 34); return `<div class="strip" style="--n:${cols}${n === 1 ? ';max-width:560px;margin:0 auto' : ''}">\n${S.map(s => s.svg(seed++)).join('\n')}\n</div>`; };
  const parts = (sec, bad) => { let [h, ...b] = [sec].flat(); if (typeof h === 'function' || /^\s*<(div|svg)/.test(h)) [h, b] = [null, [h, ...b]]; b = b.flat(9).map(q => typeof q === 'function' ? strip(q) : q); if (!b.some(Boolean)) bad.push(`section "${h}" has no drawing`); return [h, ...b.filter(Boolean)]; }; // the heading may be left out, and a panel may stand alone
  return { W, INK, strip,
    panel: fn => n => draw({ 2: 660, 3: 440 }[n] || 440, 420, fn, true),
    scene: (w, h, fn) => `<div class="wide">${draw(w, h, fn).svg()}</div>`,
    page: ({ title, search = '', h1 = title, lang = 'ko', sections, footer = '', css = '' }) => {
      const bad = []; sections = sections.map(q => parts(q, bad)); const starter = fs.readFileSync(new URL('../../artifact-style/assets/starter.html', import.meta.url), 'utf8').replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>\n<meta name="claude:search" content="${esc(search)}">`);
      return `<!DOCTYPE html>\n<html lang="${lang}">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n${starter}\n<style>
body { margin: 0; color: ${INK}; } h1 { font-size: 46px; line-height: 1.25; margin: 36px 0 10px; } h2 { font-size: 34px; line-height: 1.3; margin: 52px 0 12px; }
svg[role=img] { display: block; width: 100%; height: auto; } .strip { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); gap: 14px; } .wide { overflow-x: auto; }
footer { font-size: 15px; margin: 52px 0 30px; } a { color: ${dark('blue')}; }
@media (max-width: 760px) { .strip { grid-template-columns: 1fr; } .wide svg { min-width: 860px; } h1 { font-size: 34px; } h2 { font-size: 28px; } }
${css}</style>\n<main${bad.length ? ` data-bad="${esc(JSON.stringify(bad))}"` : ''}>\n<h1>${esc(h1)}</h1>\n${sections.map(([h, ...b]) => `<section>${h ? `<h2>${esc(h)}</h2>` : ''}\n${b.join('\n')}\n</section>`).join('\n')}\n<footer>${footer}</footer>\n</main>\n</html>\n`;
    } };
}

export { Scene, ICONS, INK, W, setMeasure, hex, dark, esc, rr, circle, clamp, kit, chrome, inspect };

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
const src = path.resolve(process.argv[2] || 'page.mjs'), html = path.join(path.dirname(src), 'index.html');
const { default: story } = await import(pathToFileURL(src).href), rough = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'toon-')), 'rough.html');
try { fs.writeFileSync(rough, story(kit())); await chrome(async open => { // a rough page first: Chrome measures its words, and index.html is written with the real widths
  const p = await open(rough, 1400);
  const got = await p.run(async ss => { await document.fonts.load('700 100px Gaegu', ss.join('')); const x = document.createElement('canvas').getContext('2d'); x.font = '700 100px Gaegu, "Gowun Dodum"'; return [document.fonts.check('700 100px Gaegu'), ss.map(s => x.measureText(s).width / 100)]; }, [...unknown]);
  [...unknown].forEach((s, i) => widths.set(s, got[1][i])); story(kit());
  const more = [...unknown].filter(s => !widths.has(s)); (await p.run(ss => { const x = document.createElement('canvas').getContext('2d'); x.font = '700 100px Gaegu, "Gowun Dodum"'; return ss.map(s => x.measureText(s).width / 100); }, more)).forEach((w, i) => widths.set(more[i], w)); // lines that were broken anew
  fs.writeFileSync(html, story(kit())); if (!got[0]) console.log('warning: the Gaegu font did not load, so widths are approximate');
  await check(open, html);
}); } finally { fs.rmSync(path.dirname(rough), { recursive: true, force: true }); }
}
