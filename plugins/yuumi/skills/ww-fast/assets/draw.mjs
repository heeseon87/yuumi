#!/usr/bin/env node
/* Story text in, crayon page out:  node draw.mjs <folder> < story.txt  writes <folder>/index.html.
   The grammar is in yuumi:ww-fast and yuumi:wwtoon-fast. Every position is computed here from the real
   Gaegu glyph widths, so nothing opens Chrome. The crayon itself comes from yuumi:wwtoon. */
import fs from 'node:fs';
import path from 'node:path';
import { Scene, ICONS, W, setMeasure, esc, rr, circle, clamp, kit } from '../../wwtoon/assets/toon.mjs';

// Gaegu Bold advance widths in 1/100 em, U+0020 to U+007E. It has no kerning, so a sum is exact.
const ASCII = [42, 44.5, 43.7, 73.3, 66.9, 76.2, 75.1, 31.7, 44, 44, 55.1, 62, 34.9, 62, 34.3, 45.9, 57.3, 42.7, 52.2, 53.1, 55.4, 49.1, 48.2, 47.5, 54.3, 51.4, 35, 35, 45, 62, 45, 54.4, 76.5, 53.6, 57.3, 54.7, 57.2, 49.3, 49.9, 62.2, 62.7, 38.5, 38.9, 53.9, 44.7, 71.2, 60.7, 56.7, 48.2, 58.7, 51.3, 51.3, 48.7, 57.8, 54.3, 75.3, 55.4, 48.9, 51.1, 52, 45.9, 52, 58.4, 32, 60, 46.6, 46.3, 42.7, 47.7, 47.8, 35.2, 50.4, 48.7, 30.9, 30.6, 42.8, 30.2, 72.9, 47.4, 42.2, 46.5, 46.8, 38.2, 39.4, 34.7, 48.9, 45.2, 64.8, 46.8, 47.3, 39.9, 42, 38.8, 42, 79.3];
const glyph = c => { const n = c.codePointAt(0); return n < 0x20 ? 0 : n < 0x7f ? ASCII[n - 0x20] : n >= 0xac00 && n <= 0xd7a3 ? 82 : n >= 0x2460 && n <= 0x2473 ? 110 : c === '·' ? 45 : n < 0x250 ? 60 : 90; };
setMeasure(s => [...s].reduce((n, c) => n + glyph(c), 0) / 100);

const COLOURS = ['blue', 'green', 'amber', 'red', 'purple', 'pink', 'teal', 'ink'], MOODS = ['smile', 'worry', 'cry', 'wide', 'angry', 'sleep', 'flat'];
Object.assign(ICONS, {
  server: (o, l) => { o(rr(-28, -34, 56, 20, 4)); o(rr(-28, -10, 56, 20, 4)); o(rr(-28, 14, 56, 20, 4)); l('M-18 -24h2M-18 0h2M-18 24h2', 6); },
  db: (o, l) => { o('M-28 -22V22C-28 38 28 38 28 22V-22Z'); o('M-28 -22a28 11 0 1 1 56 0a28 11 0 1 1 -56 0Z'); l('M-28 0C-28 14 28 14 28 0', 4); },
  cloud: o => o('M-22 22C-42 22 -42 -4 -24 -6C-24 -30 8 -36 14 -16C32 -22 44 -2 32 6C38 16 30 22 20 22Z'),
  user: o => { o('M-28 34C-28 2 28 2 28 34Z'); o(circle(0, -15, 17)); },
  house: (o, l) => { o('M-24 -4H24V32H-24Z'); o('M-34 -2L0 -34L34 -2Z'); l('M-6 32V12H7V32', 4); },
  cart: (o, l) => { o('M-20 -20H34L26 12H-12Z'); l('M-36 -32H-24L-12 12', 5); o(circle(-6, 26, 6)); o(circle(20, 26, 6)); },
  heart: o => o('M0 32C-44 4 -36 -32 -14 -30C-4 -29 0 -20 0 -16C0 -20 4 -29 14 -30C36 -32 44 4 0 32Z'),
  star: o => o('M0 -36L10 -12L36 -10L16 7L23 33L0 18L-23 33L-16 7L-36 -10L-10 -12Z'),
  fire: o => { o('M2 -38C6 -20 28 -10 26 12C24 40 -24 40 -26 12C-26 0 -18 -6 -14 -16C-8 -10 -6 -8 -4 -4C4 -14 4 -26 2 -38Z'); o('M0 6C8 14 12 18 10 25C6 34 -8 34 -10 25C-10 18 -4 14 0 6Z'); },
  bolt: o => o('M8 -38L-24 6H-4L-10 38L24 -8H4Z'),
  chart: (o, l) => { o('M-24 8H-10V28H-24Z'); o('M-4 -8H10V28H-4Z'); o('M16 -28H30V28H16Z'); l('M-34 -34V30H36', 5); },
  queue: o => { for (const x of [-34, -10, 14]) o(rr(x, -14, 20, 28, 4)); },
  cpu: (o, l) => { l('M-10 -34V34M10 -34V34M-34 -10H34M-34 10H34', 5); o(rr(-22, -22, 44, 44, 5)); o(rr(-9, -9, 18, 18, 2)); },
  money: o => { o('M-36 -20H36V20H-36Z'); o(circle(0, 0, 11)); },
  card: (o, l) => { o(rr(-36, -24, 72, 48, 7)); l('M-36 -8H36', 8); l('M-26 12H-8', 4); },
  globe: (o, l) => { o(circle(0, 0, 32)); l('M-32 0H32M0 -32C-20 -14 -20 14 0 32M0 -32C20 -14 20 14 0 32', 4); },
  eye: (o, l) => { o('M-38 0C-18 -30 18 -30 38 0C18 30 -18 30 -38 0Z'); o(circle(0, 0, 11)); },
  link: (o, l) => l('M-6 -10L-20 4C-36 20 -14 40 2 24L10 16M6 10L20 -4C36 -20 14 -40 -2 -24L-10 -16', 7),
  trash: (o, l) => { o('M-24 -18H24L19 34H-19Z'); l('M-32 -20H32M-10 -20V-32H10V-20M-7 -4V20M7 -4V20', 4.5); },
  folder: o => o('M-36 -26H-8L0 -16H36V28H-36Z'),
  file: (o, l) => { o('M-24 -34H10L26 -18V34H-24Z'); l('M-12 -4H14M-12 8H14M-12 20H4', 4); },
  hourglass: (o, l) => { o('M-22 -34H22C22 -10 6 -6 6 0C6 6 22 10 22 34H-22C-22 10 -6 6 -6 0C-6 -6 -22 -10 -22 -34Z'); l('M-28 -34H28M-28 34H28', 6); },
  truck: o => { o('M-38 -22H8V18H-38Z'); o('M8 -10H24L36 4V18H8Z'); o(circle(-20, 20, 8)); o(circle(22, 20, 8)); },
  cup: (o, l) => { l('M22 -4C40 -6 40 18 20 16', 5); o('M-26 -12H24L18 30H-20Z'); l('M-10 -22C-16 -28 -4 -30 -10 -38M8 -22C2 -28 14 -30 8 -38', 4); },
  bulb: (o, l) => { o('M-10 16C-10 4 -26 0 -26 -14C-26 -46 26 -46 26 -14C26 0 10 4 10 16Z'); l('M-10 24H10M-6 33H6', 5); },
  leaf: (o, l) => { o('M-28 26C-34 -20 0 -36 32 -32C34 6 14 32 -28 26Z'); l('M-34 34L14 -14', 4); },
  warn: (o, l) => { o('M0 -34L36 30H-36Z'); l('M0 -12V8M0 19V20', 6); },
  chat: o => o('M-34 -28H34V14H-6L-20 32V14H-34Z'),
  code: (o, l) => l('M-16 -20L-36 0L-16 20M16 -20L36 0L16 20M6 -28L-6 28', 6),
  target: o => { o(circle(0, 0, 34)); o(circle(0, 0, 20)); o(circle(0, 0, 7)); },
  table: (o, l) => { o('M-34 -26H34V28H-34Z'); l('M-34 -8H34M-34 10H34M-10 -26V28', 4); },
  check: (o, l) => l('M-24 0L-8 18L26 -22', 10), cross: (o, l) => l('M-22 -22L22 22M22 -22L-22 22', 10),
  door: (o, l) => { o('M-22 -36H22V34H-22Z'); l('M10 0V2', 7); l('M-34 34H34', 5); },
  tree: o => { o('M-6 10H6V36H-6Z'); o('M0 -36C22 -36 34 -20 28 -6C34 10 14 18 0 14C-14 18 -34 10 -28 -6C-34 -20 -22 -36 0 -36Z'); },
  layers: o => { for (const y of [14, 0, -14]) o(`M0 ${y - 16}L34 ${y}L0 ${y + 16}L-34 ${y}Z`); },
});
const ALIAS = { message: 'chat', database: 'db', disk: 'db', storage: 'db', search: 'lens', glass: 'lens', magnifier: 'lens', page: 'file', document: 'file', log: 'file', timer: 'clock', time: 'clock', email: 'mail', letter: 'mail', envelope: 'mail', package: 'parcel', crate: 'parcel', gift: 'parcel', token: 'key', success: 'check', ok: 'check', error: 'warn', warning: 'warn', alert: 'bell', write: 'pencil', pen: 'pencil', network: 'globe', web: 'globe', memory: 'cpu', chip: 'cpu', list: 'queue', settings: 'gear', security: 'shield', delete: 'trash', bin: 'trash', fast: 'bolt', speed: 'bolt', lightning: 'bolt', hot: 'fire', people: 'user', person: 'user', home: 'house', graph: 'chart', stats: 'chart', coffee: 'cup', idea: 'bulb', refresh: 'retry', loop: 'retry', x: 'cross', stop: 'cross', stack: 'layers', cash: 'money', bill: 'money', ticket: 'tag', label: 'tag', computer: 'screen', laptop: 'screen', monitor: 'screen', human: 'person', client: 'person', note: 'ticket', banknote: 'ticket', cylinder: 'can', bot: 'robot', ai: 'robot', badge: 'seal' };

// Characters: feet at y 0. f = height of the face, fk = its scale, fx = its x.
const poly = (n, a, b, cy) => 'M' + Array.from({ length: 2 * n }, (_, i) => { const q = i % 2 ? b : a, t = i * Math.PI / n - Math.PI / 2; return `${Math.round(q * Math.cos(t))} ${Math.round(cy + q * Math.sin(t))}`; }).join('L') + 'Z';
const BODY = {
  box: { w: 116, h: 126, f: -68, d: o => o(rr(-58, -126, 116, 120, 22)) },
  can: { w: 116, h: 126, f: -52, d: o => { o('M-58 -106V-22C-58 0 58 0 58 -22V-106Z'); o('M-58 -106a58 19 0 1 1 116 0a58 19 0 1 1 -116 0Z', { hatch: .15 }); } },
  bean: { w: 116, h: 126, f: -66, d: o => o('M-58 -36C-58 -156 58 -156 58 -36C58 4 -58 4 -58 -36Z') },
  doc: { w: 116, h: 126, f: -70, d: (o, l) => { o('M-58 -126H30L58 -98V-6H-58Z'); l('M30 -126V-98H58', 4); l('M-40 -28H40M-40 -18H18', 3.5); } },
  person: { w: 108, h: 136, f: -78, fk: .85, legs: false, d: (o, l, s) => { o('M-54 0C-54 -34 -36 -46 0 -46S54 -34 54 0Z'); s.obj(circle(0, -84, 40), '#e09a5b', { sw: 5 }); o('M-42 -80C-46 -142 46 -142 42 -80C30 -106 -16 -112 -42 -80Z', { wash: .5 }); } },
  chest: { w: 160, h: 122, f: -50, d: (o, l) => { o(rr(-80, -122, 160, 116, 12)); l('M-80 -86H80M-9 -86v12h18v-12', 5); } },
  server: { w: 124, h: 136, f: -70, d: (o, l) => { o(rr(-62, -136, 124, 130, 10)); l('M-62 -106H62M-62 -32H62', 4); l('M-46 -121h1M-32 -121h1M-18 -121h1', 8); l('M10 -121H48M-46 -19H48', 4); } },
  coin: { w: 124, h: 130, f: -68, d: (o, l) => { o(circle(0, -68, 62)); l(circle(0, -68, 50), 3); } },
  cloud: { w: 164, h: 112, f: -46, d: o => o('M-50 -8C-90 -8 -90 -62 -54 -64C-56 -112 6 -124 20 -88C52 -104 80 -76 64 -54C92 -44 86 -8 52 -8Z') },
  house: { w: 172, h: 156, f: -52, d: o => { o(rr(-68, -98, 136, 92, 6)); o('M-86 -94L0 -156L86 -94Z', { hatch: .55 }); } },
  tree: { w: 164, h: 162, f: -104, legs: false, d: (o, l, s) => { s.obj('M-15 -2V-62H15V-2Z', 'amber'); o('M-30 -58C-78 -52 -92 -96 -62 -112C-72 -150 -28 -172 0 -154C28 -172 72 -150 62 -112C92 -96 78 -52 30 -58Q0 -46 -30 -58Z'); } },
  ticket: { w: 152, h: 98, f: -52, d: (o, l) => { o(rr(-76, -98, 152, 92, 8)); l('M-62 -70V-84H-46M62 -70V-84H46M-62 -34V-20H-46M62 -34V-20H46', 4); } },
  stamp: { w: 140, h: 142, f: -50, d: o => { o(circle(0, -122, 20)); o('M-13 -106H13L20 -78H-20Z'); o(rr(-62, -80, 124, 62, 10)); o(rr(-70, -20, 140, 14, 4), { hatch: .6 }); } },
  seal: { w: 136, h: 146, f: -80, legs: false, d: o => { o('M-34 -34L-44 0L-24 -8L-10 0L-6 -26Z'); o('M34 -34L44 0L24 -8L10 0L6 -26Z'); o(poly(14, 68, 57, -78)); } },
  parcel: { w: 124, h: 118, f: -44, d: (o, l) => { o('M-62 -86H62V-6H-62Z'); o('M-62 -86L-44 -118H44L62 -86Z', { hatch: .15 }); l('M0 -118V-86', 4); } },
  bulb: { w: 104, h: 144, f: -92, legs: false, d: (o, l) => { o('M-20 -30C-20 -52 -52 -60 -52 -94C-52 -160 52 -160 52 -94C52 -60 20 -52 20 -30Z'); o(rr(-19, -30, 38, 26, 6)); l('M-19 -17H19', 4); } },
  book: { w: 112, h: 126, f: -68, fx: 7, d: (o, l) => { o(rr(-56, -126, 112, 120, 6)); l('M-40 -126V-6', 4); } },
  mail: { w: 148, h: 106, f: -36, fk: .85, d: (o, l) => { o('M-74 -106H74V-6H-74Z'); l('M-74 -106L0 -62L74 -106', 5); } },
  gear: { w: 140, h: 140, f: -68, d: (o, l) => { l('M0 -138V2M-70 -68H70M-49 -117L49 -19M49 -117L-49 -19', 20); o(circle(0, -68, 54)); } },
  shield: { w: 116, h: 140, f: -76, legs: false, d: o => o('M0 -140L58 -122V-70C58 -34 32 -12 0 0C-32 -12 -58 -34 -58 -70V-122Z') },
  star: { w: 150, h: 142, f: -64, fk: .85, d: o => o(poly(5, 78, 46, -64)) },
  drop: { w: 112, h: 150, f: -50, d: o => o('M0 -150C20 -110 56 -88 56 -52C56 12 -56 12 -56 -52C-56 -88 -20 -110 0 -150Z') },
  jar: { w: 116, h: 138, f: -60, d: o => { o(rr(-58, -120, 116, 114, 18)); o(rr(-46, -138, 92, 20, 5), { hatch: .6 }); } },
  ghost: { w: 112, h: 130, f: -76, legs: false, d: o => o('M-56 -4V-76C-56 -148 56 -148 56 -76V-4L37 -20L19 -4L0 -20L-19 -4L-37 -20Z') },
  robot: { w: 132, h: 146, f: -60, d: (o, l) => { l('M0 -116V-134M-62 -74V-48M62 -74V-48', 7); o(circle(0, -138, 7)); o(rr(-54, -116, 108, 110, 14)); } },
  phone: { w: 88, h: 142, f: -76, fk: .9, d: (o, l) => { o(rr(-44, -142, 88, 136, 14)); l('M-12 -128H12M-6 -22H6', 4); } },
  screen: { w: 164, h: 116, f: -72, legs: false, d: o => { o(rr(-66, -116, 132, 92, 8)); o('M-82 -22H82L72 -4H-72Z', { hatch: .5 }); } },
  truck: { w: 168, h: 112, f: -66, fk: .9, fx: -30, legs: false, d: o => { o(rr(-84, -112, 106, 92, 6)); o('M22 -82H58L84 -52V-20H22Z'); o(circle(-50, -14, 14)); o(circle(50, -14, 14)); } },
  rocket: { w: 116, h: 160, f: -82, fk: .85, legs: false, d: (o, l) => { l('M-34 -50L-54 -14L-24 -26M34 -50L54 -14L24 -26', 7); o('M0 -160C50 -120 50 -60 30 -22H-30C-50 -60 -50 -120 0 -160Z'); l('M-12 -14L0 0L12 -14', 6); } },
};
const SPARE = ['box', 'bean', 'can', 'robot', 'ghost', 'jar', 'doc', 'drop', 'parcel', 'cloud'];

// ── text fitting ──
const pieces = (word, size, max) => { if (W(word, size) <= max) return [word]; const out = []; let cur = '';
  for (const p of word.split(/(?<=[-./_:,·=])|(?<=[a-z0-9])(?=[A-Z])/)) for (const q of W(p, size) > max ? [...p] : [p]) { if (cur && W(cur + q, size) > max) { out.push(cur); cur = ''; } cur += q; } return cur ? [...out, cur] : out; };
const greedy = (str, size, max) => { const out = []; let cur = '';
  for (const word of str.split(/\s+/).filter(Boolean)) pieces(word, size, max).forEach((p, i) => { const next = cur ? cur + (i ? '' : ' ') + p : p; if (cur && W(next, size) > max) { out.push(cur); cur = p; } else cur = next; }); return cur ? [...out, cur] : out; };
const widest = (lines, size) => Math.max(0, ...lines.map(s => W(s, size)));
const wrap = (str, size, max) => { const n = greedy(str, size, max).length; const long = Math.max(...str.split(/\s+/).map(q => W(q, size))); let lo = Math.max(W(str, size) / Math.max(n, 1) * .8, long <= max ? long - .01 : 0), hi = max; if (n < 2) return greedy(str, size, max);
  for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2, g = greedy(str, size, mid); if (g.length <= n && widest(g, size) <= mid) hi = mid; else lo = mid; } return greedy(str, size, hi); };
const fitText = (str, max, lines, from, to) => { if (lines === 1) { const size = Math.max(13, Math.min(from, Math.floor(from * max / Math.max(W(str, from), 1) * 10) / 10)); return { size, lines: [str] }; } let size = from; const word = str.split(/\s+/).reduce((a, b) => W(b, 1) > W(a, 1) ? b : a, ''); while (size > to && (wrap(str, size, max).length > lines || W(word, size) > max)) size--; return { size, lines: wrap(str, size, max) }; };
const nameFit = (name, max) => { const size = Math.min(24, 24 * max / W(name, 24)); return size >= 19 ? { size, lines: [name] } : fitText(name, max, 2, 23, 14); };
const byLines = (str, size) => { // the narrowest balloon for each number of lines
  const out = [], word = Math.min(300, Math.max(...str.split(/\s+/).map(q => W(q, size)))); for (let max = Math.min(W(str, size) + 1, 1100), n = 0; n < 7;) { const g = wrap(str, size, max), w = widest(g, size); n = g.length; const lh = size * 1.18; out.push({ lines: g, rx: w / 2 * (n > 1 ? 1.2 : 1.15) + 12, ry: n * lh / 2 * (n > 1 ? 1.27 : 1.4) + 8, size, lh }); let next = w - 1; while (next >= word && greedy(str, size, next).length === n) next -= 3; if (next < word) { if (n > 1 || greedy(str, size, word).length === n) break; next = word; } max = next; } return out; };

const problems = [];
class Draw extends Scene {
  constructor(w, panel, where) { super(w, 400, panel); this.where = where; this.boxes = []; }
  text(x, y, s, o = {}) { const { size = 24, anchor = 'middle' } = o, w = W(s, size), l = x - { start: 0, middle: w / 2, end: w }[anchor]; this.boxes.push([l, y - size * .72, l + w, y + size * .16, s]); super.text(x, y, s, o); }
  block(x, y, str, { size = 24, c, max = 300, lines = 3, min = 18, anchor, halo } = {}) { // top line's baseline at y; returns the height used
    const f = fitText(str, max, lines, size, min), lh = f.size * 1.2; if (halo) f.lines.forEach((s, i) => { const w = W(s, f.size); this.a.push(`<rect x="${Math.round(x - w / 2 - 5)}" y="${Math.round(y + i * lh - f.size * .8)}" width="${Math.round(w + 10)}" height="${Math.round(f.size * 1.08)}" fill="#efe6d3"/>`); });
    f.lines.forEach((s, i) => this.text(x, y + i * lh, s, { size: f.size, c, anchor })); return f.lines.length * lh; }
  pic(x, y, name, c, k) { this.at(x, y, k, () => this.drawIcon(name, c)); }
  reach(a, k, side) { const b = a.body, q = b.w / 2 * k, arm = (a.prop ? 58 : 4) * k; return side < 0 ? [q + arm, q + 4 * k] : [q + 4 * k, q + arm]; }
  actor(x, y, a, k = 1, { side = 1, nameW = 200, bare } = {}) {
    const b = a.body, q = b.w / 2, c = a.colour;
    this.at(x, y, k, () => {
      if (a.prop) this.line(`M${side * (q - 6)} -46Q${side * (q + 12)} -42 ${side * (q + 20)} -56`, c, 8);
      if (b.legs !== false) this.line('M-24 -8V3M24 -8V3', c, 9);
      b.d((d, o) => this.obj(d, c, o), (d, w = 5) => this.line(d, c, w), this);
      this.face(b.fx || 0, b.f, 1.05 * (b.fk || 1), a.mood, a.glasses);
      if (a.cap) this.obj(`M-42 ${8 - b.h}C-38 ${-b.h - 32} 38 ${-b.h - 32} 42 ${8 - b.h}L68 ${10 - b.h}V${19 - b.h}H-42Z`, c, { sw: 5, wash: .4 });
      if (a.prop) this.at(side * (q + 30), -78, .68, () => this.drawIcon(a.prop, c));
    });
    const f = nameFit(a.name, nameW), used = bare ? 0 : f.lines.length * f.size * 1.2; if (!bare) f.lines.forEach((t, i) => this.text(x, y + 31 + i * f.size * 1.2, t, { size: f.size, c }));
    return { x, top: y - (b.h + (a.cap ? 24 : 2)) * k, name: a.name, bottom: y + 8 + used };
  }
  balloonAt(who, o, x, y) { this.balloon({ who, ...o, x, y }); }
  check(name) { // text over text, or past the edge
    const m = this.panel ? 10 : 0; this.boxes.forEach((a, i) => { if (a[0] < m - 1 || a[2] > this.w - m + 1 || a[1] < 0 || a[3] > this.h) problems.push(`${name}: "${a[4]}" is cut off`);
      for (const b of this.boxes.slice(i + 1)) if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 3) problems.push(`${name}: "${a[4]}" overlaps "${b[4]}"`); }); }
}

// ── drawings ──
function place(actors, passes, w, kMax) { // x and scale of each character, leaving room for what passes between
  const gaps = actors.slice(1).map((b, i) => { const p = passes.filter(p => p.at === i); return p.length ? Math.max(96, Math.min(w * .36, ...[Math.max(...p.map(q => q.label ? Math.min(W(q.label, 21), 128) : 0)) + 16])) : 14; });
  const side = i => actors.length > 1 && i === 0 && passes.length ? -1 : 1; let k = kMax, reach, sum;
  for (; k > .5; k -= .02) { reach = actors.map((a, i) => new Draw(w).reach(a, k, side(i))); sum = reach.reduce((n, r) => n + r[0] + r[1], 0) + gaps.reduce((n, g) => n + g, 0) + 40; if (sum <= w) break; }
  const spare = Math.max(0, w - sum) / (actors.length + 1); let x = 20 + spare; const xs = reach.map((r, i) => { const at = x + r[0]; x += r[0] + r[1] + (gaps[i] || 0) + spare; return at; });
  return { k, xs, reach, side };
}
function balloons(says, w, m = 16) { // side by side, or stacked in speaking order; returns the height used and a painter
  if (!says.length) return { h: 0, paint() {} }; const size = 25, B = says.map(s => ({ ...s, o: byLines(s.str, size) })), room = w - 2 * m, pick = (o, max) => o.find(q => 2 * q.rx <= max);
  let row; for (let n = 1; n <= 7 && !row; n++) { const c = B.map(b => b.o[Math.min(n, b.o.length) - 1]); if (c.reduce((t, q) => t + 2 * q.rx + 6, -6) <= room) row = c; }
  if (row) for (const i of row.keys()) for (const q of B[i].o) { const c = row.with(i, q); if (q.lines.length < row[i].lines.length && c.reduce((t, z) => t + 2 * z.rx + 6, -6) <= room) { row = c; break; } }
  const rowH = row ? Math.max(...row.map(q => 2 * q.ry)) : 1e9;
  const tails = [], stack = B.map(b => { let lo = m, hi = w - m; for (const t of tails) if (t < b.x) lo = Math.max(lo, t + 14); else if (t > b.x) hi = Math.min(hi, t - 14); tails.push(b.x); const q = pick(b.o, hi - lo) || b.o.at(-1); return { q, x: clamp(b.x, lo + q.rx, hi - q.rx) }; }), stackH = stack.reduce((n, s) => n + 2 * s.q.ry + 4, -4);
  if (rowH <= stackH + 24 || B.length === 1) return { h: rowH, paint(s, bottom, whos) {
    const order = [...B.keys()].sort((a, b) => B[a].x - B[b].x); let left = m; order.forEach((i, j) => { const q = row[i], rest = order.slice(j + 1).reduce((n, z) => n + 2 * row[z].rx + 6, 0), x = clamp(B[i].x, left + q.rx, w - m - rest - q.rx); left = x + q.rx + 6; s.balloonAt(whos[i], q, x, bottom - q.ry); }); } };
  return { h: stackH, paint(s, bottom, whos) { let y = bottom - stackH; stack.forEach((z, i) => { s.balloonAt(whos[i], z.q, z.x, y + z.q.ry); y += 2 * z.q.ry + 4; }); } };
}
function strip(sec, seed) {
  const P = sec.frames, rows = [], n = P.length; for (let i = 0; i < n;) { const left = n - i, take = left <= 4 ? left : left === 5 ? 3 : left === 6 || left === 9 ? 3 : 4; rows.push(P.slice(i, i + take)); i += take; }
  let no = 0; return rows.map(ps => {
    const w = { 1: 1320, 2: 660 }[ps.length] || 440, plan = ps.map(p => { const g = place(p.actors, p.passes, w, w > 440 ? 1.2 : 1), says = p.actors.map((a, i) => ({ a, x: g.xs[i], str: a.say, i })).filter(s => s.str); return { ...g, says, b: balloons(says, w), head: Math.max(...p.actors.map(a => (a.body.h + (a.cap ? 24 : 2)) * g.k), 60) }; });
    const top = ps.some(p => p.title) ? 62 : 26, floor = Math.max(...plan.map(p => top + p.b.h + 20 + p.head), 300), caps = ps.map(p => p.caption ? fitText(p.caption, w - 48, 2, 24, 20) : null);
    const S = ps.map((p, i) => { const s = new Draw(w, true), g = plan[i]; s.floor = floor; if (p.title) { const t = (n > 1 ? '①②③④⑤⑥⑦⑧⑨⑩⑪⑫'[no++] + ' ' : '') + p.title; s.text(24, 46, t, { anchor: 'start', size: Math.min(27, 27 * (w - 50) / W(t, 27)) }); }
      const whos = p.actors.map((a, j) => { const l = j ? (g.xs[j] - g.xs[j - 1]) : 2 * (g.xs[j] - 20), r = j < g.xs.length - 1 ? g.xs[j + 1] - g.xs[j] : 2 * (w - 20 - g.xs[j]); return s.actor(g.xs[j], floor, a, g.k, { side: g.side(j), nameW: Math.min(l, r) - 8 }); });
      p.actors.slice(1).forEach((_, at) => { const Q = p.passes.filter(q => q.at === at), x1 = g.xs[at] + g.reach[at][1] + 6, x2 = g.xs[at + 1] - g.reach[at + 1][0] - 6, mx = (x1 + x2) / 2; Q.slice(0, 3).forEach((q, j) => {
        const y = Q.length > 1 ? floor - 104 + j * 62 : floor - 44, [a, b] = q.back ? [x2, x1] : [x1, x2]; s.arrow(a, y, b, y, q.colour, { dash: q.dash }); if (q.both) s.arrow(b, y, a, y, q.colour); if (q.blocked) s.at(mx, y, .62, () => s.line('M-20 -20L20 20M20 -20L-20 20', 'red', 8));
        if (Q.length > 1) q.label && s.block(mx, y - 15, q.label, { size: 20, c: q.colour, max: x2 - x1, lines: 1, min: 14 }); else { if (q.icon) s.pic(mx, y - 46, q.icon, q.colour, .8); if (q.label) s.block(mx, y + (q.blocked ? 38 : q.icon ? 28 : -14), q.label, { size: 21, c: q.colour, max: x2 - x1 + 4, lines: q.icon || q.blocked ? 2 : 1, min: 15 }); } }); });
      g.b.paint(s, floor - g.head - 20, g.says.map(q => whos[q.i])); s.low = Math.max(...whos.map(q => q.bottom)); return s; });
    const low = Math.max(...S.map(s => s.low)); S.forEach((s, i) => { if (caps[i]) caps[i].lines.forEach((t, j) => s.text(w / 2, low + 34 + j * caps[i].size * 1.2, t, { size: caps[i].size })); });
    const h = low + (caps.some(Boolean) ? 44 + Math.max(...caps.map(c => c ? c.lines.length * c.size * 1.2 : 0)) - 12 : 22); S.forEach(s => { s.h = Math.round(h); s.check(sec.title); });
    return `<div class="strip" style="--n:${ps.length}">\n${S.map(s => s.svg(seed.n++)).join('\n')}\n</div>`;
  }).join('\n') + (sec.caption ? `\n<p style="font:700 25px/1.35 Gaegu,cursive;text-align:center;margin:14px 0 0">${esc(sec.caption)}</p>` : '');
}
const wide = (sec, h, fn) => { const s = new Draw(1320, false); const end = fn(s) ?? h; s.h = Math.round(end); if (sec.caption) { s.h += 44; s.block(660, s.h - 16, sec.caption, { size: 27, max: 1240, lines: 1 }); } s.check(sec.title); return `<div class="wide">${s.svg()}</div>`; };

function flow(sec) {
  const N = sec.actors, E = sec.passes.filter(e => e.a !== e.b), rank = new Map(N.map(a => [a, 0])), next = new Map(N.map(a => [a, []])), sees = (a, b, seen = new Set()) => a === b || next.get(a).some(q => !seen.has(q) && seen.add(q) && sees(q, b, seen));
  for (const e of E) { e.rev = sees(e.b, e.a); if (!e.rev) next.get(e.a).push(e.b); } for (let i = 0; i < N.length; i++) for (const e of E) if (!e.rev) rank.set(e.b, Math.max(rank.get(e.b), rank.get(e.a) + 1));
  const cols = []; for (const a of N) (cols[rank.get(a)] ??= []).push(a); const C = cols.length, R = Math.max(...cols.map(c => c.length)), k = Math.min(1.25, 1320 / C / 250, R > 2 ? .95 : 1.25), notes = N.some(a => a.say) ? 58 : 0, probe = new Draw(1320);
  const L = cols.map(c => Math.max(...c.map(a => probe.reach(a, k, 1)[0]))), Rt = cols.map(c => Math.max(...c.map(a => probe.reach(a, k, 1)[1]))), solid = [...L, ...Rt].reduce((n, v) => n + v, 0), gap = C > 1 ? Math.min(340, (1320 - solid - 60) / (C - 1)) : 0, X = []; let x = (1320 - solid - gap * (C - 1)) / 2; cols.forEach((_, i) => { X[i] = x + L[i]; x += L[i] + Rt[i] + gap; });
  const room = i => 2 * Math.min(i ? (X[i] - X[i - 1]) / 2 : X[i] - 6, i < C - 1 ? (X[i + 1] - X[i]) / 2 : 1314 - X[i]) - 14, tall = Math.max(...N.map(a => a.body.h)) * k, cell = tall + 56 + notes + (R > 1 ? 26 : 0), H = R * cell;
  const draw = (s, top) => { // returns the highest and lowest point used
    let hi = top, lo = top + H; const at = new Map(); cols.forEach((c, i) => c.forEach((a, j) => at.set(a, { x: X[i], y: top + H * (j + .5) / c.length - cell / 2 + tall, a })));
    const head = q => q.y - q.a.body.h * k - 8, foot = q => q.y + 14 + nameFit(q.a.name, room(rank.get(q.a))).lines.length * 28 + (q.a.say ? notes : 0), pair = e => [N.indexOf(e.a), N.indexOf(e.b)].sort().join(), group = new Map(); for (const e of E) group.set(pair(e), [...(group.get(pair(e)) || []), e]);
    for (const e of E) { const A = at.get(e.a), B = at.get(e.b), d = rank.get(e.b) - rank.get(e.a), c = e.colour, G = group.get(pair(e)), i = G.indexOf(e), go = (x1, y1, x2, y2) => { s.arrow(x1, y1, x2, y2, c, { dash: e.dash }); if (e.both) s.arrow(x2, y2, x1, y1, c); };
      if (Math.abs(d) === 1) { const l = d > 0 ? A : B, r = d > 0 ? B : A, x1 = l.x + s.reach(l.a, k, 1)[1] + 12, x2 = r.x - s.reach(r.a, k, 1)[0] - 14, off = (i - (G.length - 1) / 2) * 54, y1 = l.y - 62 * k + off, y2 = r.y - 62 * k + off, flat = Math.abs(y1 - y2) < 8, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, below = G.length > 1 && i === G.length - 1;
        d > 0 ? go(x1, y1, x2, y2) : go(x2, y2, x1, y1); if (e.blocked) s.at(mx, my, 1, () => s.line('M-20 -20L20 20M20 -20L-20 20', 'red', 8));
        const f = e.label && fitText(e.label, x2 - x1 - 6, 3, 25, 18), hgt = f ? f.lines.length * f.size * 1.2 : 0, up = e.blocked ? 34 : 16;
        if (f) s.block(mx, below ? my + 34 : flat ? my - up - hgt + f.size * 1.2 : my + 8 - hgt / 2 + f.size * .6, e.label, { size: 25, c, max: x2 - x1 - 6, halo: !flat }); if (flat && !below) hi = Math.min(hi, my - up - hgt); if (e.icon && !below && flat && E.filter(q => q.a === e.a && !q.rev).length === 1) { s.pic(mx, my - up - 34 - hgt, e.icon, c, .85); hi = Math.min(hi, my - up - 68 - hgt); } }
      else if (d === 0) { const [u, v] = A.y < B.y ? [A, B] : [B, A], y1 = foot(u) + 6, y2 = head(v) - 4; A.y < B.y ? go(u.x, y1, v.x, y2) : go(v.x, y2, u.x, y1); if (e.label) s.block(u.x + 20, (y1 + y2) / 2 + 8, e.label, { c, max: 200, anchor: 'start', lines: 2 }); }
      else { const up = d > 0, y1 = up ? head(A) : foot(A), y2 = up ? head(B) : foot(B), [p, q] = [rank.get(e.a), rank.get(e.b)].sort((a, b) => a - b), mid = [...at.values()].filter(z => rank.get(z.a) >= p && rank.get(z.a) <= q), apex = up ? Math.min(...mid.map(head)) - 34 : Math.max(...mid.map(foot)) + 34, ctrl = (apex - (y1 + y2) / 8) / .75, x1 = A.x + 14 * Math.sign(d), x2 = B.x - 14 * Math.sign(d), t = up ? -1 : 1;
        s.line(`M${x1} ${y1}C${x1} ${ctrl} ${x2} ${ctrl} ${x2} ${y2}`, c, 6, { dash: e.dash }); s.line(`M${x2 - 12} ${y2 + 14 * t}L${x2} ${y2}L${x2 + 12} ${y2 + 14 * t}`, c); if (e.label) s.block((x1 + x2) / 2, apex + (up ? -12 : 30), e.label, { c, size: 25, max: Math.abs(x2 - x1), lines: 1 }); hi = Math.min(hi, apex - 40); lo = Math.max(lo, apex + 40); } }
    for (const { x, y, a } of at.values()) { const q = s.actor(x, y, a, k, { nameW: room(rank.get(a)) }); if (a.say) s.block(x, q.bottom + 22, a.say, { size: 23, max: room(rank.get(a)), lines: 2 }); } return [hi, lo]; };
  const [hi] = draw(probe, 0); return wide(sec, 0, s => draw(s, 10 - hi)[1] + 6);
}

function hold(sec) { // frames of boxes with things in them; a thing keeps the colour of its first owner, so a move shows
  const F = sec.frames, cols = F.length === 4 ? 2 : Math.min(F.length, 3), k = cols === 1 ? .8 : cols === 2 ? .74 : .6, owner = new Map(), left = Math.max(118 * k + 26, Math.min(190, 40 + Math.max(...F.flatMap(f => f.actors.map(a => W(a.name, 22)))))), most = (1320 - (cols - 1) * 60) / cols - left - 12;
  const items = a => (a.say || '').split(a.say?.includes(',') ? /\s*,\s*/ : /\s+/).filter(Boolean), line = z => Math.max(...F.flatMap(f => f.actors.map(a => items(a).reduce((n, t) => n + Math.max(W(t, z) + 28, z * 2.2) + 10, 18)))), size = [38, 35, 32, 29, 26].find(z => line(z) <= most) || (cols === 3 ? 23 : 27), tray = clamp(line(size), 230, most), fw = left + tray + 12, x00 = (1320 - cols * fw - (cols - 1) * 60) / 2;
  const plan = F.map(f => f.actors.map(a => { const chips = items(a).map(t => { if (!owner.has(t)) owner.set(t, a.colour); const z = Math.min(size, size * (tray - 50) / W(t, size)); return { t, size: z, w: Math.max(W(t, z) + 28, size * 2.2), c: owner.get(t) }; }); let x = 14, y = 0; for (const c of chips) { if (x > 14 && x + c.w > tray - 3) { x = 14; y++; } c.x = x; c.y = y; x += c.w + 10; } const lines = y + 1; return { a, chips, h: Math.max(a.body.h * k + 24 + (q => q.lines.length * q.size * 1.2)(nameFit(a.name, left - 6)), lines * (size + 30) + 22) }; }));
  const rows = []; for (let i = 0; i < F.length; i += cols) rows.push(plan.slice(i, i + cols));
  return wide(sec, 0, s => { let y0 = 6; rows.forEach((row, ri) => { const caps = row.map((_, i) => F[ri * cols + i]), titled = caps.some(f => f.title) ? 52 : 10, n = Math.max(...row.map(r => r.length)), H = Array.from({ length: n }, (_, j) => Math.max(...row.map(r => r[j]?.h || 0)));
    row.forEach((r, i) => { const x0 = x00 + i * (fw + 60), f = caps[i]; if (f.title) s.block(x0 + fw / 2, y0 + 32, (F.length > 1 ? '①②③④⑤⑥⑦⑧⑨'[ri * cols + i] + ' ' : '') + f.title, { size: 29, max: fw - 10, lines: 1 }); let y = y0 + titled;
      r.forEach((p, j) => { const h = H[j]; s.actor(x0 + left / 2, y + h - 12 - (q => q.lines.length * q.size * 1.2)(nameFit(p.a.name, left - 6)), { ...p.a, prop: null }, k, { nameW: left - 6 }); s.obj(rr(x0 + left, y + 6, tray, h - 16, 14), p.a.colour, { hatch: 0, wash: .07, sw: 5 }); const lines = Math.max(0, ...p.chips.map(c => c.y)) + 1, lh = size + 30, cy = y + 6 + (h - 16) / 2 - (lines - 1) * lh / 2;
        for (const c of p.chips) { const y = cy + c.y * lh; s.obj(rr(x0 + left + c.x, y - size * .5 - 9, c.w, size + 18, 8), c.c, { sw: 4.5 }); s.text(x0 + left + c.x + c.w / 2, y + size * .3, c.t, { size: c.size, c: c.c }); } y += h; });
      if (f.caption) s.block(x0 + fw / 2, y0 + titled + H.reduce((n, h) => n + h, 0) + 26, f.caption, { size: 25, max: fw - 10, lines: 2 });
      if (i < row.length - 1) { const y = y0 + titled + H.reduce((n, h) => n + h, 0) / 2; s.arrow(x0 + fw + 8, y, x0 + fw + 52, y); } });
    y0 += titled + H.reduce((n, h) => n + h, 0) + (caps.some(f => f.caption) ? 66 : 16); }); return y0; });
}

function compare(sec) {
  const heads = sec.heads || [{ name: '' }, { name: '' }], rows = sec.rows, split = rows.length > 6 && rows.every(r => W(r.name, 28) < 220 && r.cells.every(c => W(c, 27) < 170)), blocks = split ? [rows.slice(0, Math.ceil(rows.length / 2)), rows.slice(Math.ceil(rows.length / 2))] : [rows], bw = split ? 630 : 1320, big = !split && heads.some(h => h.body);
  const labelW = split ? 220 : Math.min(330, Math.max(120, ...rows.map(r => W(r.name, 30) + 30))), cw = Math.min(410, (bw - labelW - 90) / 2), pad = split ? 0 : (bw - labelW - 2 * cw - 90) / 2, size = 28;
  return wide(sec, 0, s => { let end = 0; blocks.forEach((R, bi) => { const x0 = bi * 690 + pad, xs = [x0 + labelW + cw / 2, x0 + labelW + cw * 1.5 + 70]; let y = 20;
    if (big) { heads.forEach((h, i) => h.body ? s.actor(xs[i], 160, h, .95, { nameW: cw }) : s.block(xs[i], 150, h.name, { size: 34, c: h.colour, max: cw })); y = 216; } else if (heads[0].name) { heads.forEach((h, i) => s.block(xs[i], 40, h.name, { size: 34, c: h.colour, max: cw, lines: 1 })); y = 66; }
    for (const r of R) { const f = r.cells.map(c => fitText(c, cw - 44, 2, size, 20)), n = Math.max(...f.map(q => q.lines.length), wrap(r.name, 30, labelW - 16).length), h = n > 1 ? 92 : 62, my = y + h / 2, l = fitText(r.name, labelW - 16, 2, 30, 22); l.lines.forEach((t, i) => s.text(x0 + 4, my + (i - (l.lines.length - 1) / 2) * l.size * 1.15 + l.size * .33, t, { size: l.size, anchor: 'start' }));
      f.forEach((q, i) => { if (/^[xX✗]$/.test(r.cells[i])) return s.at(xs[i], my, .8, () => s.line('M-20 -20L20 20M20 -20L-20 20', 'red', 8)); if (/^[oO✓]$/.test(r.cells[i])) return s.at(xs[i], my, .8, () => s.line('M-22 0L-6 18L26 -22', 'green', 9)); const w = Math.max(90, widest(q.lines, q.size) + 40), hh = q.lines.length * q.size * 1.2 + 18; s.obj(rr(xs[i] - w / 2, my - hh / 2, w, hh, 8), heads[i].colour, { sw: 5, hatch: 0, wash: .1, base: '#fffdf6' }); q.lines.forEach((t, j) => s.text(xs[i], my + (j - (q.lines.length - 1) / 2) * q.size * 1.2 + q.size * .33, t, { size: q.size, c: heads[i].colour })); });
      y += h + 14; } end = Math.max(end, y); }); return end; });
}

const UNIT = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12, K: 1e3, k: 1e3, M: 1e6, G: 1e9, B: 1e9, T: 1e12, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, ns: 1e-9, us: 1e-6, µs: 1e-6, μs: 1e-6, ms: 1e-3, s: 1, 초: 1, min: 60, 분: 60, h: 3600, 시간: 3600, 일: 86400 };
function bars(sec) {
  const max = Math.max(...sec.rows.map(r => r.n)) || 1, labelW = Math.min(340, Math.max(...sec.rows.map(r => W(r.name, 30) + (r.icon ? 76 : 24)))), h = sec.rows.length > 6 ? 66 : 88, noteW = sec.rows.some(r => r.note) ? 300 : 0, len = 1320 - labelW - noteW - Math.max(...sec.rows.map(r => W(r.raw, 34))) - 50;
  return wide(sec, 0, s => { sec.rows.forEach((r, i) => { const y = 16 + i * h + h / 2, w = Math.max(8, r.n / max * len); if (r.icon) s.pic(32, y, r.icon, r.colour, .75); s.block(r.icon ? 72 : 4, y + 10, r.name, { size: 30, c: r.colour, max: labelW - (r.icon ? 76 : 14), lines: 1, anchor: 'start' });
    s.obj(rr(labelW, y - h * .32, w, h * .64, Math.min(8, w / 2)), r.colour, { hatch: .55 }); s.text(labelW + w + 16, y + 12, r.raw, { size: 34, c: r.colour, anchor: 'start' }); if (r.note) { const x = labelW + w + 30 + W(r.raw, 34), f = fitText(r.note, 1310 - x, 2, 24, 19); f.lines.forEach((t, j) => s.text(x, y + 9 + (j - (f.lines.length - 1) / 2) * f.size * 1.15, t, { size: f.size, anchor: 'start' })); } }); return 24 + sec.rows.length * h; });
}

const when = t => { const m = t.match(/^(\d{4})(?:[-.](\d{1,2}))?(?:[-.](\d{1,2}))?$/); return m && (m[2] || +m[1] > 1500) ? { v: +m[1] + ((m[2] || 1) - 1) / 12 + ((m[3] || 1) - 1) / 365, date: true } : { v: parseFloat(t.replace(/,/g, '')) }; };
function time(sec) {
  if (!sec.rows.some(r => r.spans)) return wide(sec, 0, s => { const n = sec.rows.length, per = n > 7 ? Math.ceil(n / 2) : n; let y = 0; for (let i = 0; i < n; i += per) { const R = sec.rows.slice(i, i + per), cw = 1320 / R.length, y1 = y + (R.some(r => r.icon) ? 92 : 14); s.line(`M10 ${y1 + 62}H1300`, 'ink', 5); s.line(`M1286 ${y1 + 50}L1302 ${y1 + 62}L1286 ${y1 + 74}`, 'ink', 5); let used = 0;
    R.forEach((r, j) => { const x = cw * (j + .5); if (r.icon) s.pic(x, y1 - 44, r.icon, r.colour, 1.05); s.block(x, y1 + 32, r.name, { size: 29, c: r.colour, max: cw - 16, lines: 1 }); s.obj(circle(x, y1 + 62, 10), r.colour, { sw: 5, hatch: .6 }); used = Math.max(used, s.block(x, y1 + 106, r.note || '', { size: 25, max: cw - 26, lines: 4 })); }); y = y1 + 96 + used; } return y + 6; });
  const spans = sec.rows.filter(r => r.spans), all = spans.flatMap(r => r.spans.flatMap(q => [q[0].v, q[1].v])).concat(sec.rows.filter(r => r.now).map(r => r.now.v)), date = spans[0].spans[0][0].date, lo = Math.min(...all), hi = Math.max(...all), labelW = Math.min(300, Math.max(...spans.map(r => W(r.name, 32) + 30))), noteW = Math.min(330, Math.max(0, ...spans.map(r => W(r.note || '', 24) + 20))), X = v => labelW + (v - lo) / (hi - lo || 1) * (1300 - labelW - noteW), h = 72;
  const range = hi - lo, step = date ? (range > 12 ? 5 : range > 1.2 ? 1 : 1 / 12) : [1, 2, 5].map(q => q * 10 ** Math.floor(Math.log10(range / 4))).concat(10 * 10 ** Math.floor(Math.log10(range / 4))).find(q => range / q <= 7), marks = []; for (let v = Math.ceil(lo / step - 1e-6) * step; v <= hi + 1e-6; v += step) marks.push(v);
  return wide(sec, 0, s => { const now = sec.rows.filter(r => r.now), y0 = now.length ? 50 : 14, end = y0 + spans.length * h, every = Math.ceil(marks.length / 9); marks.forEach((v, i) => { if (i % every) return; s.line(`M${X(v)} ${y0}V${end}`, 'ink', 2, { dash: '4 10' }); s.text(X(v), end + 30, date ? (step < 1 ? `${Math.floor(v + 1e-6)}-${String(Math.round((v + 1e-6) % 1 * 12) % 12 + 1).padStart(2, '0')}` : String(Math.round(v))) : `${+v.toFixed(3)}${sec.unit || ''}`, { size: 23 }); });
    const over = (x, y, w, h) => s.a.push(`<rect x="${Math.round(x - 4)}" y="${Math.round(y)}" width="${Math.round(w + 8)}" height="${Math.round(h)}" fill="#efe6d3"/>`);
    spans.forEach((r, i) => { const y = y0 + i * h + h / 2; s.block(4, y + 11, r.name, { size: 32, c: r.colour, max: labelW - 16, lines: 1, anchor: 'start' }); for (const [a, b] of r.spans) s.obj(rr(X(a.v), y - 22, Math.max(X(b.v) - X(a.v), 6), 44, 4), r.colour, { hatch: .5 }); });
    for (const r of now) { const x = X(r.now.v), t = r.note || r.name; s.line(`M${x} ${y0 - 6}V${end}`, 'red', 4, { dash: '12 8' }); s.text(clamp(x, W(t, 24) / 2 + 4, 1316 - W(t, 24) / 2), y0 - 16, t, { size: 24, c: 'red' }); }
    spans.forEach((r, i) => { const y = y0 + i * h + h / 2; if (r.note) { const x = X(Math.max(...r.spans.map(q => q[1].v))) + 14, f = fitText(r.note, 1316 - x, 2, 24, 18); over(x, y - 20, widest(f.lines, f.size), 40); f.lines.forEach((t, j) => s.text(x, y + 8 + (j - (f.lines.length - 1) / 2) * f.size * 1.15, t, { size: f.size, anchor: 'start' })); } });
    return end + 44; });
}

function grid(sec) {
  const n = sec.rows.length, cols = n <= 4 ? n : n <= 6 || n === 9 ? 3 : 4, cw = 1320 / cols, k = cols <= 3 ? 1.6 : 1.35;
  return wide(sec, 0, s => { let y = 0; for (let i = 0; i < n; i += cols) { const R = sec.rows.slice(i, i + cols), off = (1320 - R.length * cw) / 2; let used = 0; R.forEach((r, j) => { const x = off + cw * (j + .5); s.pic(x, y + 44 * k, r.icon || 'star', r.colour, k); let h = 88 * k + 22; h += s.block(x, y + h, r.name, { size: 31, c: r.colour, max: cw - 30, lines: 2 }); if (r.note) h += s.block(x, y + h, r.note, { size: 24, max: cw - 34, lines: 3 }); used = Math.max(used, h); }); y += used + 14; } return y; });
}
function stack(sec) {
  const n = sec.rows.length, h = n > 5 ? 82 : 104, x0 = sec.rows.some(r => r.note) ? 60 : 380; return wide(sec, 0, s => { sec.rows.forEach((r, i) => { const y = 8 + i * h; s.obj(rr(x0, y, 560, h - 10, 12), r.colour, { hatch: .28 }); if (r.icon) s.pic(x0 + 52, y + (h - 10) / 2, r.icon, r.colour, h > 90 ? .95 : .8); const f = fitText(r.name, 420, 2, 32, 22); f.lines.forEach((t, j) => s.text(x0 + 310, y + (h - 10) / 2 + 11 + (j - (f.lines.length - 1) / 2) * f.size * 1.1, t, { size: f.size, c: r.colour })); if (r.note) { const q = fitText(r.note, 650, 2, 27, 21); q.lines.forEach((t, j) => s.text(x0 + 592, y + (h - 10) / 2 + 9 + (j - (q.lines.length - 1) / 2) * q.size * 1.2, t, { size: q.size, anchor: 'start' })); } }); return 8 + n * h; });
}

// ── story text ──
function read(src) {
  const story = { title: '', search: '', sections: [], links: [] }, cast = new Map(); let sec, frame;
  const icon = w => ICONS[w] ? w : ICONS[ALIAS[w]] ? ALIAS[w] : null, body = w => BODY[w] ? w : BODY[ALIAS[w]] ? ALIAS[w] : null;
  const look = str => { const o = {}; for (const w of str.toLowerCase().split(/[\s,]+/).filter(Boolean)) { if (COLOURS.includes(w)) o.colour = w; else if (MOODS.includes(w)) o.mood = w; else if (w === 'glasses' || w === 'cap') o[w] = true; else if (!o.shape && body(w)) { o.shape = body(w); o.first = icon(w); } else if (icon(w)) o.prop = icon(w); } return o; };
  const known = id => { const key = id.toLowerCase().replace(/^@(?=.)/, m => cast.has(id.toLowerCase()) ? m : ''); if (!cast.has(key)) { const n = cast.size; cast.set(key, { name: id, colour: COLOURS[n % 7], body: BODY[SPARE[n % SPARE.length]] }); } return cast.get(key); };
  const actor = (list, id, more = {}) => { const base = known(id); let a = list.find(q => q.base === base); if (!a) list.push(a = { ...base, base }); if (more.mood) a.mood = more.mood; const p = more.prop || more.first; if (p) a.prop = p; if (more.glasses) a.glasses = true; return a; };
  const row = (str, note, lead) => { // "name colour icon"; an icon word alone may belong to the name ("page in memory")
    let words = str.split(/\s+/); const o = {}, low = w => (w || '').toLowerCase(), plain = w => /^[a-z]+$/.test(w); if (lead && words.length > 1 && plain(words[0]) && icon(words[0])) { o.icon = icon(words.shift()); if (COLOURS.includes(words[0])) o.colour = words.shift(); }
    if (!words.length) return { name: '', note, ...o }; let n = words.length; const got = {}; while (n > 1) { const w = low(words[n - 1]); if (COLOURS.includes(w) && !got.colour) got.colour = w; else if (plain(words[n - 1]) && !got.icon && (icon(w) || body(w))) got.icon = icon(w) || ' '; else break; n--; }
    if (got.colour || (got.icon && !/[a-z]/.test(words.slice(0, n).join('')))) { words = words.slice(0, n); if (got.colour) o.colour = got.colour; if (got.icon && got.icon !== ' ') o.icon ??= got.icon; } return { name: words.join(' '), note, ...o }; };
  const guess = rest => { const end = rest.findIndex(l => l.startsWith('##')), L = (end < 0 ? rest : rest.slice(0, end)).filter(l => l && !l.startsWith('_')), some = re => L.some(l => re.test(l)), most = re => L.filter(l => re.test(l)).length * 2 >= L.length;
    if (some(/^=/)) return some(/[-.]>|<[-.]|-x/) || L.some(l => /:\s/.test(l) && l.split(/:\s+/)[1].length > 24) || !L.every(l => l.startsWith('=') || /^\S+(\s+[a-z]+)*\s*:/.test(l)) || L.some(l => /[.!?~…]$/.test(l)) ? 'strip' : 'hold'; if (some(/\d\s*\.\.\s*\d/)) return 'time'; if (some(/^\S+.*([-.]>|<[-.]|-x)/)) return 'flow';
    if (L.some(l => !/:\s/.test(l) && l.includes('|')) || most(/^[^:]+:[^|]+\|/) && !L.every(l => icon(l.split(/[\s:]/)[0]))) return 'compare'; if (most(/^[^:]*\s[\d.,]+\s*\S*(\s+[a-z]+)*\s*(:|$)/)) return 'bars'; if (most(/^\d{4}\b/)) return 'time'; return L.length && L.every(l => icon(l.split(/[\s:]/)[0])) ? 'grid' : L.some(l => cast.has(l.split(/[\s:]/)[0].toLowerCase())) ? 'strip' : 'stack'; };
  const lines = src.split('\n').map(s => s.trim()); lines.forEach((line, no) => {
    const bad = why => problems.push(`line ${no + 1} skipped (${why}): ${line}`); let m; if (!line || line === '```') return;
    if ((m = line.match(/^#\s+(.+)/))) return void (story.title = m[1]); if ((m = line.match(/^>\s*(.+)/))) return void (story.search = m[1]); if ((m = line.match(/^src\s+(https?:\/\/\S+)\s*(.*)/))) return void story.links.push([m[1], m[2] || new URL(m[1]).hostname]);
    if ((m = line.match(/^@(\S+)\s*(.*)/)) && !(sec && /:(\s|$)/.test(line))) { const [name, words = ''] = m[2].includes('|') ? m[2].split(/\s*\|\s*/) : [m[1], m[2]], o = look(words), n = cast.size; cast.set(m[1].toLowerCase(), { name: name || m[1], colour: o.colour || COLOURS[n % 7], body: BODY[o.shape || SPARE[n % SPARE.length]], prop: o.prop, glasses: o.glasses, cap: o.cap }); return; }
    if ((m = line.match(/^##+\s*(\w*)(.*)/))) { if (!DRAW[m[1]]) m = [0, guess(lines.slice(no + 1)), m[1] + m[2]]; const [title, unit] = m[2].trim().split(/\s*\|\s*/); story.sections.push(sec = { kind: m[1], title, unit, frames: [], actors: [], passes: [], rows: [] }); frame = null; return; }
    if (!sec) return bad('no ## section yet'); const framed = sec.kind === 'strip' || sec.kind === 'hold';
    if ((m = line.match(/^=\s*(.*)/))) { const [title, caption] = m[1].split(/\s*\|\s*/); sec.frames.push(frame = { title, caption, actors: [], passes: [] }); return; } if ((m = line.match(/^_\s*(.+)/))) return void (sec.caption = m[1]);
    if (framed && !frame) sec.frames.push(frame = { actors: [], passes: [] }); const box = framed ? frame : sec;
    if ((sec.kind === 'strip' || sec.kind === 'flow') && (m = line.match(/^(\S+?)((?:\s+[a-z]+)*)\s*(<?[-.]+>|<[-.]+|-x)\s*([^\s:]+)\s*([^:]*?)(?::\s*(.*))?$/))) { const [, a, mood, op, b, words, label] = m, flip = op.startsWith('<') && !op.endsWith('>'), o = look(words), known2 = Object.keys(o).length; const A = actor(box.actors, a, look(mood)), B = actor(box.actors, b); box.passes.push({ a: flip ? B : A, b: flip ? A : B, icon: o.prop || o.first || null, colour: o.colour || (flip ? B : A).colour, label: label || (known2 ? '' : words), dash: op.includes('.'), blocked: op === '-x', both: op.startsWith('<') && op.endsWith('>') }); return; }
    const cut = line.search(/:(\s|$)/), head = (cut < 0 ? line : line.slice(0, cut)).trim(), tail = cut < 0 ? '' : line.slice(cut + 1).trim();
    if (sec.kind === 'strip' || sec.kind === 'flow' || sec.kind === 'hold') { const [id, ...words] = head.split(/\s+/), a = actor(box.actors, id, look(words.join(' '))); if (tail) a.say = a.say ? `${a.say} ${tail}` : tail; return; }
    if (sec.kind === 'compare') { const cells = (cut < 0 ? line : tail).split(/\s*\|\s*/); if (cells.length < 2) return bad('needs a | b'); if (cut < 0) sec.heads = cells.slice(0, 2).map((c, i) => cast.has(c.toLowerCase()) ? { ...known(c) } : { colour: ['amber', 'green'][i], ...row(c) }); else sec.rows.push({ name: head, cells: cells.slice(0, 2) }); return; }
    if (sec.kind === 'bars') { m = head.match(/^(.*?)\s+([\d.,]+)\s*([^\s\d]*)((?:\s+[a-z]+)*)$/i); if (!m) return bad('needs: name number'); const o = look(m[4]), unit = COLOURS.includes(m[3]) || icon(m[3]) ? (Object.assign(o, look(m[3])), '') : m[3], r = { name: m[1] || m[2] }; sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...r, ...(o.colour && { colour: o.colour }), icon: o.prop || o.first, n: parseFloat(m[2].replace(/,/g, '')) * (UNIT[unit] || 1), raw: `${m[2]}${unit || (sec.unit ? sec.unit : '')}`, note: tail }); return; }
    if (sec.kind === 'time') { if ((m = head.match(/^now\s+(\S+)/))) return void sec.rows.push({ now: when(m[1]), name: m[1], note: tail || m[1] }); if (/\.\./.test(head)) { const spans = [...head.matchAll(/([\d.,-]*\d)\s*[^\s\d.]*\s*\.\.\s*([\d.,-]*\d)/g)].map(q => [when(q[1]), when(q[2])]), r = row(head.replace(/[\d.,-]*\d[^\s\d.]*\s*\.\..*$/, '').trim()); if (!spans.length) return bad('needs from..to'); sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...r, spans, note: tail }); return; } sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...row(head, tail) }); return; }
    const parts = cut < 0 ? [line] : [head, tail], r = row(parts[0], '', sec.kind === 'grid'); if (sec.kind === 'grid' && r.icon === undefined && icon(parts[0].split(/\s+/)[0])) r.icon = icon(parts[0].split(/\s+/)[0]); if (sec.kind === 'grid' && parts[1]) { const lone = icon(r.name.toLowerCase()), [t, sub] = parts[1].split(/\s*\|\s*/); if (lone || sub !== undefined) { r.icon = lone || r.icon; r.name = t; parts[1] = sub || ''; } } sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...r, note: parts[1] });
  });
  for (const s of story.sections) for (const f of s.frames) { // what passes between two characters needs them side by side
    for (const p of f.passes) { const [i, j] = [f.actors.indexOf(p.a), f.actors.indexOf(p.b)]; if (Math.abs(i - j) > 1) { const [q] = f.actors.splice(j, 1); f.actors.splice(f.actors.indexOf(p.a) + 1, 0, q); } }
    for (const p of f.passes) { const [i, j] = [f.actors.indexOf(p.a), f.actors.indexOf(p.b)]; p.at = Math.min(i, j); p.back = i > j; } f.passes = f.passes.filter(p => p.a !== p.b); f.actors = f.actors.slice(0, s.kind === 'strip' ? 4 : 9); }
  story.sections = story.sections.filter(s => (s.kind === 'strip' || s.kind === 'hold' ? (s.frames = s.frames.filter(f => f.actors.length)) : s.kind === 'flow' ? s.actors : s.rows).length || void problems.push(`"${s.title}" is empty`)); return story;
}
const DRAW = { strip, hold, flow, compare, bars, time, grid, stack };

const dir = path.resolve(process.argv[2] || '.'), src = fs.readFileSync(0, 'utf8'), out = path.join(dir, 'index.html');
fs.mkdirSync(dir, { recursive: true }); fs.rmSync(out, { force: true }); fs.writeFileSync(path.join(dir, 'story.txt'), src);
const story = read(src), seed = { n: 1 }, ko = /[가-힣]/.test(src), today = new Date().toLocaleDateString('sv');
if (!story.sections.length) { console.log(problems.join('\n') || 'nothing to draw'); process.exit(1); }
const links = story.links.map(([u, t]) => `<a href="${esc(u)}">${esc(t)}</a>`).join(' · ');
const footer = links ? `${ko ? '확인한 자료' : 'Sources'} (${today}): ${links}` : ko ? `${today} · 검색 없이 Claude가 아는 내용으로 그렸어요.` : `${today} · Drawn from what Claude knows, without a search.`;
fs.writeFileSync(out, kit().page({ title: story.title, search: story.search, h1: story.title, lang: ko ? 'ko' : 'en', sections: story.sections.map(s => [s.title, DRAW[s.kind](s, seed)]), footer }));
console.log(`${problems.length ? problems.join('\n') : 'ok'}\n${out}`);
