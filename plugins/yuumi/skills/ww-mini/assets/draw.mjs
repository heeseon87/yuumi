#!/usr/bin/env node
/* Story text in, crayon page out:  node draw.mjs <slug> < story.txt  adds a tab to the day's page and writes it to ./mini-<date>.html.
   The day's stories are kept in ~/.yuumi/mini/<date>/, so every project adds to the same page. The page itself goes to the working folder,
   because the artifact tool takes only files that the session may read.
   node draw.mjs --guide <its path>  prints how to publish, with today's artifact and tabs, and  --guide  alone the grammar, both from story.md;  --artifact <id> <date>  remembers
   the artifact;  --page <slug>  draws the saved stories of the day once more.
   node draw.mjs --live [<slug>] < story.txt  puts one more answer on the live page of this session, which is one tab (yuumi:ww-live); --live off  ends it.
   node draw.mjs ./<folder> < story.txt  writes the topic alone to <folder>/index.html.
   The grammar is in story.md. Every position is computed here from the real
   Gaegu glyph widths, so nothing opens Chrome. What it can draw is in art.mjs; the crayon itself comes from yuumi:ww. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Scene, W, setMeasure, esc, kit } from '../../ww/assets/page.mjs';
import { INK, ICONS, BODY, SPARE, PEOPLE, WEAR, named, feeling as feel, shapeOf, tall, rr as box, circle, clamp } from './art.mjs';

// Gaegu Bold advance widths in 1/100 em, U+0020 to U+007E. It has no kerning, so a sum is exact.
const ASCII = [42, 44.5, 43.7, 73.3, 66.9, 76.2, 75.1, 31.7, 44, 44, 55.1, 62, 34.9, 62, 34.3, 45.9, 57.3, 42.7, 52.2, 53.1, 55.4, 49.1, 48.2, 47.5, 54.3, 51.4, 35, 35, 45, 62, 45, 54.4, 76.5, 53.6, 57.3, 54.7, 57.2, 49.3, 49.9, 62.2, 62.7, 38.5, 38.9, 53.9, 44.7, 71.2, 60.7, 56.7, 48.2, 58.7, 51.3, 51.3, 48.7, 57.8, 54.3, 75.3, 55.4, 48.9, 51.1, 52, 45.9, 52, 58.4, 32, 60, 46.6, 46.3, 42.7, 47.7, 47.8, 35.2, 50.4, 48.7, 30.9, 30.6, 42.8, 30.2, 72.9, 47.4, 42.2, 46.5, 46.8, 38.2, 39.4, 34.7, 48.9, 45.2, 64.8, 46.8, 47.3, 39.9, 42, 38.8, 42, 79.3];
const glyph = c => { const n = c.codePointAt(0); return n < 0x20 ? 0 : n < 0x7f ? ASCII[n - 0x20] : n >= 0xac00 && n <= 0xd7a3 ? 82 : n >= 0x2460 && n <= 0x2473 ? 110 : c === '·' ? 45 : n < 0x250 ? 60 : 90; };
setMeasure(s => [...s].reduce((n, c) => n + glyph(c), 0) / 100);

const COLOURS = ['blue', 'green', 'amber', 'red', 'purple', 'pink', 'teal', 'ink'];

// ── text fitting ──
const parts = word => word.split(/(?<=[-./_:,·=])|(?<=[a-z0-9])(?=[A-Z])/);
const pieces = (word, size, max) => { if (W(word, size) <= max) return [word]; const out = []; let cur = '';
  for (const p of parts(word)) for (const q of W(p, size) > max ? [...p] : [p]) { if (cur && W(cur + q, size) > max) { out.push(cur); cur = ''; } cur += q; } return cur ? [...out, cur] : out; };
const greedy = (str, size, max) => { const out = []; let cur = '';
  for (const word of str.split(/\s+/).filter(Boolean)) pieces(word, size, max).forEach((p, i) => { const next = cur ? cur + (i ? '' : ' ') + p : p; if (cur && W(next, size) > max) { out.push(cur); cur = p; } else cur = next; }); return cur ? [...out, cur] : out; };
const widest = (lines, size) => Math.max(0, ...lines.map(s => W(s, size)));
const wrap = (str, size, max) => { const n = greedy(str, size, max).length; const long = Math.max(...str.split(/\s+/).map(q => W(q, size))); let lo = Math.max(W(str, size) / Math.max(n, 1) * .8, long <= max ? long - .01 : 0), hi = max; if (n < 2) return greedy(str, size, max);
  for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2, g = greedy(str, size, mid); if (g.length <= n && widest(g, size) <= mid) hi = mid; else lo = mid; } return greedy(str, size, hi); };
const fitText = (str, max, lines, from, to) => { if (lines === 1) { const size = Math.max(13, Math.min(from, Math.floor(from * max / Math.max(W(str, from), 1) * 10) / 10)); return { size, lines: [str] }; } let size = from; const word = str.split(/\s+/).reduce((a, b) => W(b, 1) > W(a, 1) ? b : a, ''); while (size > to && (wrap(str, size, max).length > lines || W(word, size) > max)) size--; const whole = Math.floor(max / Math.max(...str.split(/\s+/).flatMap(parts).map(q => W(q, 1)), .01) * 10 - 1) / 10; if (whole < size && whole >= 14) size = whole; return { size, lines: wrap(str, size, max) }; };
const nameFit = (name, max) => { const size = Math.min(24, 24 * max / W(name, 24)); return size >= 19 ? { size, lines: [name] } : fitText(name, max, 2, 23, 14); };
const byLines = (str, size) => { // the narrowest balloon for each number of lines
  const out = [], word = Math.min(300, Math.max(...str.split(/\s+/).map(q => W(q, size)))); for (let max = Math.min(W(str, size) + 1, 1100), n = 0; n < 7;) { const g = wrap(str, size, max), w = widest(g, size); n = g.length; const lh = size * 1.18; out.push({ lines: g, rx: w / 2 * (n > 1 ? 1.2 : 1.15) + 12, ry: n * lh / 2 * (n > 1 ? 1.27 : 1.4) + 8, size, lh }); let next = w - 1; while (next >= word && greedy(str, size, next).length === n) next -= 3; if (next < word) { if (n > 1 || greedy(str, size, word).length === n) break; next = word; } max = next; } return out; };

const problems = [];
const rr = (x, y, w, h, r) => { if (x + w > 1321) problems.push('a box is cut off at the side of the page'); return box(x, y, w, h, r); };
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
      if (a.prop) this.line(`M0 -46H${side * (q - 6)}Q${side * (q + 12)} -42 ${side * (q + 20)} -56`, c, 8); // from the middle: the body covers what is behind it
      this.body(b, c, a.mood, a.glasses); this.dress(a);
      if (a.prop) this.at(side * (q + 30), -78, .68, () => this.drawIcon(a.prop, c));
    });
    const f = nameFit(a.name, nameW), used = bare ? 0 : f.lines.length * f.size * 1.2; if (!bare) f.lines.forEach((t, i) => this.text(x, y + 31 + i * f.size * 1.2, t, { size: f.size, c }));
    return { x, top: y - tall(a) * k, name: a.name, mood: a.mood, bottom: y + 8 + used };
  }
  balloonAt(who, o, x, y) { if (x - o.rx < 2 || x + o.rx > this.w - 2 || y - o.ry < 0) problems.push(`${this.where || 'a panel'}: what ${who.name} says does not fit: "${o.lines.join(' ')}"`); if (who.mood === 'think') y -= 8; // a thought in a cloud, a shout in spikes, anything else in a plain balloon
    if (who.mood !== 'think' && who.mood !== 'shout') return this.balloon({ who, ...o, x, y }); const { lines, size, lh } = o, cloud = who.mood === 'think', rx = o.rx - 8, ry = o.ry - (cloud ? 15 : 9), n2 = v => Math.sign(v) * Math.abs(v) ** .85, p = (t, k = 1) => [x + rx * k * n2(Math.cos(t)), y + ry * k * n2(Math.sin(t))], fix = q => q.map(v => Math.round(v * 10) / 10).join(' '), tip = [who.x + clamp((x - who.x) * .12, -10, 10), who.top - 5];
    const N = Math.round((rx + ry) / (who.mood === 'think' ? 12 : 9)), put = d => this.a.push(`<path d="${d}" fill="#fffefb" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`), P = Array.from({ length: N }, (_, i) => p(i / N * 2 * Math.PI, who.mood === 'think' ? .97 : 1));
    if (who.mood === 'think') { put(`M${fix(P[0])}` + P.map((q, i) => { const z = P[(i + 1) % N], r = Math.hypot(z[0] - q[0], z[1] - q[1]) * .56; return `A${fix([r, r])} 0 0 1 ${fix(z)}`; }).join('') + 'Z'); const from = [clamp(tip[0], x - rx * .6, x + rx * .6), y + ry]; put(circle(...[0, 1].map(i => Math.round(from[i] + (tip[i] - from[i]) * .5)), 5.5)); put(circle(Math.round(tip[0]), Math.round(tip[1] - 1), 3)); }
    else { const near = P.reduce((m, q, i) => Math.hypot(q[0] - tip[0], q[1] - tip[1]) < Math.hypot(P[m][0] - tip[0], P[m][1] - tip[1]) ? i : m, 0); put('M' + P.flatMap((q, i) => [fix(q), i === near ? fix(tip) : fix(p((i + .5) / N * 2 * Math.PI, 1.09))]).join('L') + 'Z'); }
    const at = this.alt.length; lines.forEach((s, i) => this.text(x, y - lines.length * lh / 2 + lh * (i + .77), s, { size })); this.alt.splice(at, lines.length, `${who.name || ''}: ${lines.join(' ')}`); }
  check(name) { // text over text, or past the edge
    const m = this.panel ? 10 : 0; this.boxes.forEach((a, i) => { if (a[0] < m - 1 || a[2] > this.w - m + 1 || a[1] < 0 || a[3] > this.h) problems.push(`${name}: "${a[4]}" is cut off`);
      for (const b of this.boxes.slice(i + 1)) if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 3) problems.push(`${name}: "${a[4]}" overlaps "${b[4]}"`); }); }
}

// ── drawings ──
function place(actors, passes, w, kMax) { // x and scale of each character, leaving room for what passes between
  const gaps = actors.slice(1).map((b, i) => { const p = passes.filter(p => p.at === i); return p.length ? Math.max(96, Math.min(w * .36, ...[Math.max(...p.map(q => q.label ? Math.min(W(q.label, 21), 128) : 0)) + 16])) : 14; });
  const side = i => actors.length > 1 && i === 0 && passes.length ? -1 : 1; let k = kMax, reach, sum = 1e9;
  for (const [tight, least] of [[1, .5], [.74, .4]]) { if (sum <= w) break; if (tight < 1) { k = .62; gaps.forEach((g, i) => { gaps[i] = g * tight; }); } for (; k > least; k -= .02) { reach = actors.map((a, i) => new Draw(w).reach(a, k, side(i))); sum = reach.reduce((n, r) => n + r[0] + r[1], 0) + gaps.reduce((n, g) => n + g, 0) + 40; if (sum <= w) break; } }
  if (sum > w + 20) problems.push(`too wide for one panel: ${actors.map(a => a.name).join(', ')}`);
  const spare = Math.max(0, w - sum) / (actors.length + 1); let x = 20 + spare; const xs = reach.map((r, i) => { const at = x + r[0]; x += r[0] + r[1] + (gaps[i] || 0) + spare; return at; });
  return { k, xs, reach, side };
}
function balloons(says, w, m = 16) { // side by side, or stacked in speaking order; returns the height used and a painter
  if (!says.length) return { h: 0, paint() {} }; const size = 25, B = says.map(s => ({ ...s, o: byLines(s.str, size).map(q => ['think', 'shout'].includes(s.a.mood) ? { ...q, rx: q.rx + 8, ry: q.ry + (s.a.mood === 'think' ? 15 : 9) } : q) })), room = w - 2 * m, pick = (o, max) => o.find(q => 2 * q.rx <= max);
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
    const w = { 1: 1320, 2: 660 }[ps.length] || 440, plan = ps.map(p => { const g = place(p.actors, p.passes, w, w > 440 ? 1.2 : 1), says = p.actors.map((a, i) => ({ a, x: g.xs[i], str: a.say, i })).filter(s => s.str); return { ...g, says, b: balloons(says, w), head: Math.max(...p.actors.map(a => tall(a) * g.k), 60) }; });
    const top = ps.some(p => p.title) ? 62 : 26, floor = Math.max(...plan.map(p => top + p.b.h + 20 + p.head), 300), caps = ps.map(p => p.caption ? fitText(p.caption, w - 48, 2, 24, 20) : null);
    const S = ps.map((p, i) => { const s = new Draw(w, true), g = plan[i]; s.floor = floor; if (p.title) { const [, own, rest] = p.title.match(/^(?:(\d+)[.)]\s+)?(.*)$/), t = (n > 1 ? ('①②③④⑤⑥⑦⑧⑨⑩⑪⑫'[own ? own - 1 : no] || own + '.') + ' ' : '') + rest; no++; s.text(24, 46, t, { anchor: 'start', size: Math.min(27, 27 * (w - 50) / W(t, 27)) }); }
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
const wide = (sec, h, fn) => { const s = new Draw(1320, false); const end = fn(s) ?? h; s.h = Math.round(end); if (sec.caption) { s.h += 44; if (W(sec.caption, 21) <= 1240) s.block(660, s.h - 16, sec.caption, { size: 27, max: 1240, lines: 1 }); else s.h += s.block(660, s.h - 16, sec.caption, { size: 27, max: 1240, lines: 4, min: 21 }) - 26; s.h = Math.round(s.h); } s.check(sec.title); return `<div class="wide">${s.svg()}</div>`; };

// Labels that would run into each other. Every job lists the places it may take, the usual one first; when all of those are free they are kept,
// otherwise the cheapest set is searched, one label at a time. `solid` is what may not be covered, `lines` the arrows a label had better not hide.
function settle(jobs, solid, lines) {
  const meet = (a, b, m = 4) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > -m && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > -m / 2, over = (l, [x1, y1, x2, y2]) => Array.from({ length: 25 }, (_, i) => i / 24).filter(t => (X => X > x1 && X < x2)(l[0] + (l[2] - l[0]) * t) && (Y => Y > y1 && Y < y2)(l[1] + (l[3] - l[1]) * t)).length;
  for (const j of jobs) { for (const c of j.spots) c.own = c.cost + solid.filter(b => meet(b, c.box)).length * 1000 + lines.filter(l => l.e !== j.e).reduce((n, l) => n + over(l, c.box), 0) * 6; j.at = j.spots[0]; }
  const clash = (j, c) => jobs.filter(q => q !== j && meet(q.at.box, c.box)).length * 1000, bad = () => jobs.some(j => solid.some(b => meet(b, j.at.box, -2)) || jobs.some(q => q !== j && meet(q.at.box, j.at.box, -2)));
  if (!bad()) return false; const sum = () => jobs.reduce((n, j) => n + j.at.own + clash(j, j.at) / 2, 0); let best = Infinity, keep;
  for (let r = 0; r < jobs.length * 2; r++) { const row = [...jobs.slice(r % jobs.length), ...jobs.slice(0, r % jobs.length)]; if (r >= jobs.length) row.reverse(); for (const j of jobs) j.at = j.spots[0];
    for (let n = 0; n < 4; n++) for (const j of row) j.at = j.spots.reduce((m, c) => c.own + clash(j, c) < m.own + clash(j, m) ? c : m, j.at); const v = sum(); if (v < best) { best = v; keep = jobs.map(j => j.at); } }
  jobs.forEach((j, i) => { j.at = keep[i]; }); return bad();
}
function flow(sec) {
  const N = sec.actors, E = sec.passes.filter(e => e.a !== e.b), rank = new Map(N.map(a => [a, 0])), next = new Map(N.map(a => [a, []])), sees = (a, b, seen = new Set()) => a === b || next.get(a).some(q => !seen.has(q) && seen.add(q) && sees(q, b, seen));
  for (const e of E) { e.rev = sees(e.b, e.a); if (!e.rev) next.get(e.a).push(e.b); } for (let i = 0; i < N.length; i++) for (const e of E) if (!e.rev) rank.set(e.b, Math.max(rank.get(e.b), rank.get(e.a) + 1));
  const cols = []; for (const a of N) (cols[rank.get(a)] ??= []).push(a); const C = cols.length, R = Math.max(...cols.map(c => c.length)), k0 = Math.min(1.25, 1320 / C / 250, R > 2 ? .95 : 1.25), notes = N.some(a => a.say) ? 58 : 0, probe = new Draw(1320);
  const word = Math.max(0, ...E.filter(e => e.label && Math.abs(rank.get(e.a) - rank.get(e.b)) === 1).map(e => Math.max(...e.label.split(/\s+/).map(q => W(q, 21))))) + 36; let k = k0, L, Rt, solid, gap; for (; ; k -= .02) {
    L = cols.map(c => Math.max(...c.map(a => probe.reach(a, k, 1)[0]))); Rt = cols.map(c => Math.max(...c.map(a => probe.reach(a, k, 1)[1]))); solid = [...L, ...Rt].reduce((n, v) => n + v, 0); gap = C > 1 ? Math.min(340, (1320 - solid - 60) / (C - 1)) : 0; if (C < 2 || gap >= word || k < k0 * .78) break; }
  const X = []; let x = (1320 - solid - gap * (C - 1)) / 2; cols.forEach((_, i) => { X[i] = x + L[i]; x += L[i] + Rt[i] + gap; });
  const room = i => 2 * Math.min(i ? (X[i] - X[i - 1]) / 2 : X[i] - 6, i < C - 1 ? (X[i + 1] - X[i]) / 2 : 1314 - X[i]) - 14, high = Math.max(...N.map(a => tall(a) - 2)) * k; let cell = high + 56 + notes + (R > 1 ? 26 : 0), H = R * cell, tight = false;
  const draw = (s, top) => { // returns the highest and lowest point used, and how many characters an arrow runs through
    let hi = top, lo = top + H, hits = 0; const at = new Map(), from = s.boxes.length, jobs = [], lines = [], pics = [], arcs = [], spot = (e, cx, top, max, o = {}) => { const f = fitText(e.label, max, o.lines || 3, o.size || 24, 18), w = widest(f.lines, f.size), l = o.anchor === 'start' ? cx : o.anchor === 'end' ? cx - w : cx - w / 2, h = f.lines.length * f.size * 1.2; return { x: cx, whole: f.lines.join(' ') === e.label.trim().replace(/\s+/g, ' '), y: o.mid ? top - h / 2 + f.size * .9 : top, max, o, cost: (o.cost || 0) + (25 - f.size) * 6, box: (y => [l, y - f.size * .8, l + w, y + h - f.size * .95])(o.mid ? top - h / 2 + f.size * .9 : top) }; }; cols.forEach((c, i) => c.forEach((a, j) => at.set(a, { x: X[i], y: top + H * (j + .5) / c.length - cell / 2 + high, a })));
    const head = q => q.y - (tall(q.a) - 2) * k - 8, foot = q => q.y + 14 + nameFit(q.a.name, room(rank.get(q.a))).lines.length * 28 + (q.a.say ? notes : 0), pair = e => [N.indexOf(e.a), N.indexOf(e.b)].sort().join(), group = new Map(); for (const e of E) group.set(pair(e), [...(group.get(pair(e)) || []), e]);
    for (const e of E) { const A = at.get(e.a), B = at.get(e.b), d = rank.get(e.b) - rank.get(e.a), c = e.colour, G = group.get(pair(e)), i = G.indexOf(e), go = (x1, y1, x2, y2) => { lines.push(Object.assign([x1, y1, x2, y2], { e })); s.arrow(x1, y1, x2, y2, c, { dash: e.dash }); if (e.both) s.arrow(x2, y2, x1, y1, c); };
      if (Math.abs(d) === 1) { const l = d > 0 ? A : B, r = d > 0 ? B : A, x1 = l.x + s.reach(l.a, k, 1)[1] + 12, x2 = r.x - s.reach(r.a, k, 1)[0] - 14, off = (i - (G.length - 1) / 2) * 54, y1 = l.y - 62 * k + off, y2 = r.y - 62 * k + off, flat = Math.abs(y1 - y2) < 8, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, below = G.length > 1 && i === G.length - 1;
        d > 0 ? go(x1, y1, x2, y2) : go(x2, y2, x1, y1); if (e.blocked) s.at(flat ? mx : x1 + (x2 - x1) * .2, flat ? my : y1 + (y2 - y1) * .2, 1, () => s.line('M-20 -20L20 20M20 -20L-20 20', 'red', 8));
        if (e.blocked && !flat) { const [X, Y] = [x1 + (x2 - x1) * .2, y1 + (y2 - y1) * .2]; pics.push([X - 20, Y - 20, X + 20, Y + 20]); }
        const wing = q => (n => widest(n.lines, n.size) / 2 + 12)(nameFit(q.a.name, room(rank.get(q.a)))), free = [Math.max(x1, l.x + wing(l)), Math.min(x2, r.x - wing(r))], beside = below && my + 40 > Math.min(l.y, r.y) - 6 && free[1] - free[0] > 90, [f1, f2] = beside ? free : [x1, x2], fx = (f1 + f2) / 2; // the lowest label sits between the two names
        const f = e.label && fitText(e.label, f2 - f1 - 6, 3, 25, 18), hgt = f ? f.lines.length * f.size * 1.2 : 0, up = e.blocked ? 34 : 16; if (f && below) lo = Math.max(lo, my + 20 + hgt);
        if (f && flat) s.block(fx, below ? my + 34 : my - up - hgt + f.size * 1.2, e.label, { size: 25, c, max: f2 - f1 - 6 });
        if (f && !flat) { const o = { size: 25, halo: true }, full = f2 - f1 - 6, y = below ? my + 34 : my + 8 - hgt / 2 + f.size * .6, spots = [spot(e, fx, y, full, o)]; // along its own arrow, on it or just under it, on more lines if that helps
          for (const w of [1, .75, .55, .4]) for (const t of [.5, .42, .58, .34, .66, .26, .74, .18, .82]) { const q = spot(e, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, full * w, { ...o, mid: true, cost: 20 + Math.abs(t - .5) * 200 + (1 - w) * 60 }); if (q.whole && q.box[0] > x1 - 6 && q.box[2] < x2 + 6) spots.push(q); } jobs.push({ e, c, spots }); } if (flat && !below) hi = Math.min(hi, my - up - hgt); if (e.icon && !below && flat && E.filter(q => q.a === e.a && !q.rev).length === 1) { s.pic(mx, my - up - 34 - hgt, e.icon, c, .85); pics.push([mx - 30, my - up - 64 - hgt, mx + 30, my - up - 6 - hgt]); hi = Math.min(hi, my - up - 68 - hgt); } }
      else if (d === 0) { const [u, v] = A.y < B.y ? [A, B] : [B, A], y1 = foot(u) + 6, y2 = head(v) - 4; A.y < B.y ? go(u.x, y1, v.x, y2) : go(v.x, y2, u.x, y1); if (e.label) jobs.push({ e, c, spots: [spot(e, u.x + 20, (y1 + y2) / 2 + 8, 200, { anchor: 'start', lines: 2 }), ...[200, 130, 90].flatMap(w => [1, -1].map(z => spot(e, u.x + 20 * z, (y1 + y2) / 2, w, { anchor: z > 0 ? 'start' : 'end', mid: true, cost: 20 + (200 - w) / 4 + (z < 0 ? 10 : 0) })))] }); }
      else { const arc = up => { const n = arcs.filter(q => q === pair(e) + up).length, inside = (14 - 28 * n) * Math.sign(d), y1 = up ? head(A) : foot(A), y2 = up ? head(B) : foot(B), [p, q] = [rank.get(e.a), rank.get(e.b)].sort((a, b) => a - b), mid = [...at.values()].filter(z => rank.get(z.a) >= p && rank.get(z.a) <= q), apex = up ? Math.min(...mid.map(head)) - 34 - 58 * n : Math.max(...mid.map(foot)) + 34 + 58 * n; return { y1, y2, apex, ctrl: (apex - (y1 + y2) / 8) / .75, x1: A.x + inside, x2: B.x - inside }; }; // a second arrow between the same two goes around the first
        const past = up => { const c = arc(up); return [...at.values()].filter(z => z !== A && z !== B && Array.from({ length: 41 }, (_, i) => i / 40).some(t => { const u = 1 - t, X = (u ** 3 + 3 * u * u * t) * c.x1 + (3 * u * t * t + t ** 3) * c.x2, Y = u ** 3 * c.y1 + 3 * u * t * c.ctrl + t ** 3 * c.y2; return Math.abs(X - z.x) < z.a.body.w / 2 * k + 6 && Y > head(z) && Y < foot(z); })).length; }, [over, under] = [past(true), past(false)], up = over === under ? d > 0 : over < under, { y1, y2, apex, ctrl, x1, x2 } = arc(up), t = up ? -1 : 1, on = v => { const u = 1 - v; return [(u ** 3 + 3 * u * u * v) * x1 + (3 * u * v * v + v ** 3) * x2, u ** 3 * y1 + 3 * u * v * ctrl + v ** 3 * y2]; }; hits += Math.min(over, under); arcs.push(pair(e) + up); for (let i = 0; i < 12; i++) lines.push(Object.assign([...on(i / 12), ...on((i + 1) / 12)], { e }));
        s.line(`M${x1} ${y1}C${x1} ${ctrl} ${x2} ${ctrl} ${x2} ${y2}`, c, 6, { dash: e.dash }); s.line(`M${x2 - 12} ${y2 + 14 * t}L${x2} ${y2}L${x2 + 12} ${y2 + 14 * t}`, c); if (e.label) jobs.push({ e, c, spots: [.5, .42, .58, .34, .66, .26, .74].map(v => { const [px, py] = v === .5 ? [(x1 + x2) / 2, apex] : on(v); return spot(e, px, py + (up ? -12 : 30), Math.abs(x2 - x1), { size: 25, lines: 1, cost: Math.abs(v - .5) * 200 }); }) }); hi = Math.min(hi, apex - 40); lo = Math.max(lo, apex + 40); } }
    for (const { x, y, a } of at.values()) { const q = s.actor(x, y, a, k, { nameW: room(rank.get(a)) }); if (a.say) s.block(x, q.bottom + 22, a.say, { size: 23, max: room(rank.get(a)), lines: 2 }); }
    tight = settle(jobs, [...s.boxes.slice(from), ...pics, ...[...at.values()].map(q => { const [l, r] = s.reach(q.a, k, 1); return [q.x - l, head(q) + 8, q.x + r, q.y]; })], lines);
    for (const { e, c, at: q } of jobs) { const { mid, cost, ...o } = q.o; s.block(q.x, q.y, e.label, { ...o, c, max: q.max }); hi = Math.min(hi, q.box[1]); lo = Math.max(lo, q.box[3] + 6); } return [hi, lo, hits]; };
  let best = draw(probe, 0); if (best[2]) { const orders = l => l.length < 2 ? [l] : l.flatMap((q, i) => orders(l.toSpliced(i, 1)).map(r => [q, ...r])), first = cols.map(c => [...c]); let all = [[]]; for (const c of first) all = all.flatMap(z => orders(c).map(o => [...z, o])).slice(0, 400);
    let keep = first; for (const z of all) { z.forEach((c, i) => { cols[i] = c; }); const q = draw(probe, 0); if (q[2] < best[2]) { best = q; keep = z; } if (!q[2]) break; } keep.forEach((c, i) => { cols[i] = c; }); if (best[2]) problems.push(`"${sec.title}": an arrow runs through a character; leave out an arrow or draw two flows`); }
  if (R > 1) for (let n = 0; n < 4 && (best = draw(probe, 0), tight); n++) { cell += 36; H = R * cell; } // still no free place for a label: more air between the rows
  const [hi] = best, was = problems.length, html = wide(sec, 0, s => draw(s, 10 - hi)[1] + 6);
  if (tight && problems.length === was) problems.push(`"${sec.title}": a label covers a character or a mark; leave out an arrow or shorten its label`); return html;
}

function hold(sec) { // frames of boxes with things in them; a thing keeps the colour of its first owner, so a move shows
  const F = sec.frames, cols = F.length === 4 ? 2 : Math.min(F.length, 3), k = cols === 1 ? .8 : cols === 2 ? .74 : .6, owner = new Map(), left = Math.max(118 * k + 26, Math.min(190, 40 + Math.max(...F.flatMap(f => f.actors.map(a => W(a.name, 22)))))), most = (1320 - (cols - 1) * 60) / cols - left - 12;
  const fit = a => Math.min(k, (left - 10) / a.body.w), items = a => (a.say || '').split(a.say?.includes(',') ? /\s*,\s*/ : /\s+/).filter(Boolean), line = z => Math.max(...F.flatMap(f => f.actors.map(a => items(a).reduce((n, t) => n + Math.max(W(t, z) + 28, z * 2.2) + 10, 18)))), size = [38, 35, 32, 29, 26].find(z => line(z) <= most) || (cols === 3 ? 23 : 27), tray = Math.min(most, Math.max(230, line(size))), fw = left + tray + 12, x00 = (1320 - cols * fw - (cols - 1) * 60) / 2;
  const plan = F.map(f => f.actors.map(a => { const chips = items(a).map(t => { if (!owner.has(t)) owner.set(t, a.colour); const z = Math.min(size, size * (tray - 50) / W(t, size)); return { t, size: z, w: Math.max(W(t, z) + 28, size * 2.2), c: owner.get(t) }; }); let x = 14, y = 0; for (const c of chips) { if (x > 14 && x + c.w > tray - 3) { x = 14; y++; } c.x = x; c.y = y; x += c.w + 10; } const lines = y + 1; return { a, chips, h: Math.max((tall(a) - 2) * fit(a) + 24 + (q => q.lines.length * q.size * 1.2)(nameFit(a.name, left - 6)), lines * (size + 30) + 22) }; }));
  const rows = []; for (let i = 0; i < F.length; i += cols) rows.push(plan.slice(i, i + cols));
  return wide(sec, 0, s => { let y0 = 6; rows.forEach((row, ri) => { const caps = row.map((_, i) => F[ri * cols + i]), titled = caps.some(f => f.title) ? 52 : 10, n = Math.max(...row.map(r => r.length)), H = Array.from({ length: n }, (_, j) => Math.max(...row.map(r => r[j]?.h || 0)));
    row.forEach((r, i) => { const x0 = x00 + i * (fw + 60), f = caps[i]; if (f.title) s.block(x0 + fw / 2, y0 + 32, (F.length > 1 ? '①②③④⑤⑥⑦⑧⑨'[ri * cols + i] + ' ' : '') + f.title, { size: 29, max: fw - 10, lines: 1 }); let y = y0 + titled;
      r.forEach((p, j) => { const h = H[j]; s.actor(x0 + left / 2, y + h - 12 - (q => q.lines.length * q.size * 1.2)(nameFit(p.a.name, left - 6)), { ...p.a, prop: null }, fit(p.a), { nameW: left - 6 }); s.obj(rr(x0 + left, y + 6, tray, h - 16, 14), p.a.colour, { hatch: 0, wash: .07, sw: 5 }); const lines = Math.max(0, ...p.chips.map(c => c.y)) + 1, lh = size + 30, cy = y + 6 + (h - 16) / 2 - (lines - 1) * lh / 2;
        for (const c of p.chips) { const y = cy + c.y * lh; s.obj(rr(x0 + left + c.x, y - size * .5 - 9, c.w, size + 18, 8), c.c, { sw: 4.5 }); s.text(x0 + left + c.x + c.w / 2, y + size * .3, c.t, { size: c.size, c: c.c }); } y += h; });
      if (f.caption) s.block(x0 + fw / 2, y0 + titled + H.reduce((n, h) => n + h, 0) + 26, f.caption, { size: 25, max: fw - 10, lines: 2 });
      if (i < row.length - 1) { const y = y0 + titled + H.reduce((n, h) => n + h, 0) / 2; s.arrow(x0 + fw + 8, y, x0 + fw + 52, y); } });
    y0 += titled + H.reduce((n, h) => n + h, 0) + (caps.some(f => f.caption) ? 66 : 16); }); return y0; });
}

const HEADS = ['amber', 'green', 'blue', 'purple'];
function compare(sec) {
  const rows = sec.rows, heads = [...(sec.heads || [])], n = Math.max(2, heads.length, ...rows.map(r => r.cells.length)), gap = n === 2 ? 70 : 30; while (heads.length < n) heads.push({ name: '', colour: HEADS[heads.length] }); for (const r of rows) while (r.cells.length < n) r.cells.push('');
  const split = n === 2 && rows.length > 6 && rows.every(r => W(r.name, 28) < 220 && r.cells.every(c => W(c, 27) < 170)), blocks = split ? [rows.slice(0, Math.ceil(rows.length / 2)), rows.slice(Math.ceil(rows.length / 2))] : [rows], bw = split ? 630 : 1320, big = !split && heads.some(h => h.body);
  const labelW = split ? 220 : Math.min(330, Math.max(120, ...rows.map(r => W(r.name, 30) + 30))), cw = Math.min(410, (bw - labelW - gap * (n - 1) - 20) / n), pad = split ? 0 : (bw - labelW - n * cw - gap * (n - 1) - 20) / 2, size = 28;
  return wide(sec, 0, s => { let end = 0; blocks.forEach((R, bi) => { const x0 = bi * 690 + pad, xs = heads.map((_, i) => x0 + labelW + cw * (i + .5) + gap * i); let y = 20;
    if (big) { const up = Math.max(160, ...heads.map(h => h.body ? tall(h) * .95 + 4 : 0)); heads.forEach((h, i) => h.body ? s.actor(xs[i], up, h, .95, { nameW: cw }) : s.block(xs[i], up - 10, h.name, { size: 34, c: h.colour, max: cw })); y = up + 56; } else if (heads.some(h => h.name)) { heads.forEach((h, i) => s.block(xs[i], 40, h.name, { size: 34, c: h.colour, max: cw, lines: 1 })); y = 66; }
    for (const r of R) { const f = r.cells.map(c => fitText(c, cw - 44, 2, size, 20)), tall = Math.max(...f.map(q => q.lines.length), wrap(r.name, 30, labelW - 16).length), h = tall > 1 ? 92 : 62, my = y + h / 2, l = fitText(r.name, labelW - 16, 2, 30, 22); l.lines.forEach((t, i) => s.text(x0 + 4, my + (i - (l.lines.length - 1) / 2) * l.size * 1.15 + l.size * .33, t, { size: l.size, anchor: 'start' }));
      f.forEach((q, i) => { if (!r.cells[i]) return; if (/^[xX✗]$/.test(r.cells[i])) return s.at(xs[i], my, .8, () => s.line('M-20 -20L20 20M20 -20L-20 20', 'red', 8)); if (/^[oO✓]$/.test(r.cells[i])) return s.at(xs[i], my, .8, () => s.line('M-22 0L-6 18L26 -22', 'green', 9)); const w = Math.max(90, widest(q.lines, q.size) + 40), hh = q.lines.length * q.size * 1.2 + 18; s.obj(rr(xs[i] - w / 2, my - hh / 2, w, hh, 8), heads[i].colour, { sw: 5, hatch: 0, wash: .1, base: '#fffdf6' }); q.lines.forEach((t, j) => s.text(xs[i], my + (j - (q.lines.length - 1) / 2) * q.size * 1.2 + q.size * .33, t, { size: q.size, c: heads[i].colour })); });
      y += h + 14; } end = Math.max(end, y); }); return end; });
}

const UNIT = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12, K: 1e3, k: 1e3, M: 1e6, G: 1e9, B: 1e9, T: 1e12, KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, ns: 1e-9, us: 1e-6, µs: 1e-6, μs: 1e-6, ms: 1e-3, s: 1, 초: 1, min: 60, 분: 60, h: 3600, 시간: 3600, 일: 86400 };
const COUNT = /^(원|명|개|건|회|번|대|곳|자|줄|행|표|톤|권|장|마리|배|주|평|달러|유로|엔|위안|토큰|km|kg)$/, KO = { 천: 1e3, 십만: 1e5, 백만: 1e6, 천만: 1e7, 만: 1e4, 억: 1e8, 조: 1e12 };
const isUnit = w => !/[\s\d]/.test(w) && (/^[!-~°µμ℃₩€£¥]{1,8}$/.test(w) || COUNT.test(w) || w in UNIT || w in KO || /^(년|월|주|주차|분기|시|세|살|점|층|도|위|단계|회차|칸|배속|퍼센트|포인트)$/.test(w) || /^(십만|백만|천만|천|만|억|조)/.test(w) && COUNT.test(w.replace(/^(십만|백만|천만|천|만|억|조)/, '')));
const amount = (num, unit) => { // the number a bar stands for, and what it counts: 3억원 is 3e8 원, 12ms is .012 s
  const n = +num.replace(/,/g, ''), of = (scale, base) => ({ n: n * scale, scale, base }); let m; if (/^([num]?s|µs|μs|초|min|분|h|시간|일)$/.test(unit)) return of(UNIT[unit], 's'); if ((m = unit.match(/^([KkMGT])i?B$/))) return of(UNIT[m[1]], 'B'); if (UNIT[unit]) return of(UNIT[unit], unit === 'B' ? '1e9' : '');
  if ((m = unit.match(/^(십만|백만|천만|천|만|억|조)(.+)$/)) && (COUNT.test(m[2]) || /만|억/.test(m[1]))) return of(KO[m[1]], m[2]); if ((m = unit.match(/^([KkMGT])(bps|bit|b|\/s|[가-힣]+)$/))) return of(UNIT[m[1]], m[2]); return of(KO[unit] || 1, KO[unit] ? '' : unit); };
function bars(sec) {
  for (const r of sec.rows) if (r.base === '1e9') { if (sec.rows.some(q => q.base === 'B')) { r.n /= 1e9; r.base = 'B'; } else r.base = ''; } const bases = [...new Set(sec.rows.map(r => r.base).filter(Boolean))]; if (bases.length > 1) problems.push(`"${sec.title}" compares different things: ${bases.map(b => sec.rows.find(r => r.base === b).raw).join(', ')}`);
  const max = Math.max(...sec.rows.map(r => r.n)) || 1, labelW = Math.min(340, Math.max(...sec.rows.map(r => W(r.name, 30) + (r.icon ? 76 : 24)))), h = sec.rows.length > 6 ? 66 : 88, noteW = sec.rows.some(r => r.note) ? 300 : 0, len = 1320 - labelW - noteW - Math.max(...sec.rows.map(r => W(r.raw, 34))) - 50;
  return wide(sec, 0, s => { sec.rows.forEach((r, i) => { const y = 16 + i * h + h / 2, w = Math.max(8, r.n / max * len); if (r.icon) s.pic(32, y, r.icon, r.colour, .75); s.block(r.icon ? 72 : 4, y + 10, r.name, { size: 30, c: r.colour, max: labelW - (r.icon ? 76 : 14), lines: 1, anchor: 'start' });
    s.obj(rr(labelW, y - h * .32, w, h * .64, Math.min(8, w / 2)), r.colour, { hatch: .55 }); s.text(labelW + w + 16, y + 12, r.raw, { size: 34, c: r.colour, anchor: 'start' }); if (r.note) { const x = labelW + w + 30 + W(r.raw, 34), f = fitText(r.note, 1310 - x, 2, 24, 19); f.lines.forEach((t, j) => s.text(x, y + 9 + (j - (f.lines.length - 1) / 2) * f.size * 1.15, t, { size: f.size, anchor: 'start' })); } }); return 24 + sec.rows.length * h; });
}

const when = t => { const c = t.match(/^(\d{1,2}):(\d{2})$/); if (c) return { v: +c[1] + c[2] / 60, clock: true }; const m = t.match(/^(\d{4})(?:[-.](\d{1,2}))?(?:[-.](\d{1,2}))?$/); return m && (m[2] || +m[1] > 1500) ? { v: +m[1] + ((m[2] || 1) - 1) / 12 + ((m[3] || 1) - 1) / 365, date: true } : { v: parseFloat(t.replace(/,/g, '')) }; };
function time(sec) {
  const spanned = sec.rows.some(r => r.spans), times = sec.rows.flatMap(r => r.now ? [r.now] : (r.spans || []).flat());
  if (times.some(t => !!t.clock !== !!times[0].clock || !!t.date !== !!times[0].date)) problems.push(`"${sec.title}" mixes clock times, dates and numbers`); if (times[0]?.clock && sec.rows.some(r => r.spans?.some(([a, b]) => a.v > b.v))) for (const t of times) if (t.v < 12) t.v += 24;
  for (const r of sec.rows) if (r.now ? !spanned || isNaN(r.now.v) : spanned && !r.spans) problems.push(`"${sec.title}": "${r.name}" ${r.now ? 'needs spans and a value, now 55: note' : 'has no from..to, as the others do'}`); else if (r.spans?.some(([a, b]) => !(a.v <= b.v))) problems.push(`"${sec.title}": "${r.name}" ends before it starts`);
  if (!spanned) return wide(sec, 0, s => { const n = sec.rows.length, per = n > 7 ? Math.ceil(n / 2) : n; let y = 0; for (let i = 0; i < n; i += per) { const R = sec.rows.slice(i, i + per), cw = 1320 / R.length, y1 = y + (R.some(r => r.icon) ? 92 : 14); s.line(`M10 ${y1 + 62}H1300`, 'ink', 5); s.line(`M1286 ${y1 + 50}L1302 ${y1 + 62}L1286 ${y1 + 74}`, 'ink', 5); let used = 0;
    R.forEach((r, j) => { const x = cw * (j + .5); if (r.icon) s.pic(x, y1 - 44, r.icon, r.colour, 1.05); s.block(x, y1 + 32, r.name, { size: 29, c: r.colour, max: cw - 16, lines: 1 }); s.obj(circle(x, y1 + 62, 10), r.colour, { sw: 5, hatch: .6 }); used = Math.max(used, s.block(x, y1 + 106, r.note || '', { size: 25, max: cw - 26, lines: 4 })); }); y = y1 + 96 + used; } return y + 6; });
  const spans = sec.rows.filter(r => r.spans), all = spans.flatMap(r => r.spans.flatMap(q => [q[0].v, q[1].v])).concat(sec.rows.filter(r => r.now).map(r => r.now.v)), { date, clock } = spans[0].spans[0][0], lo = Math.min(...all), hi = Math.max(...all), labelW = Math.min(300, Math.max(...spans.map(r => W(r.name, 32) + 30))), noteW = Math.min(330, Math.max(0, ...spans.map(r => W(r.note || '', 24) + 20))), X = v => labelW + (v - lo) / (hi - lo || 1) * (1300 - labelW - noteW), h = 72;
  const range = hi - lo, whole = /^(월|년|주|주차|분기|단계|회차|층|위|명|개|건|회|번)$/.test(sec.unit), step = clock ? [1 / 12, 1 / 6, .25, .5, 1, 2, 3, 6].find(q => range / q <= 7) || 6 : date ? (range > 12 ? 5 : range > 1.2 ? 1 : 1 / 12) : [1, 2, 5].map(q => q * 10 ** Math.floor(Math.log10(range / 4))).concat(10 * 10 ** Math.floor(Math.log10(range / 4))).find(q => range / q <= 7 && (q >= 1 || !whole)) || 1, marks = []; for (let v = Math.ceil(lo / step - 1e-6) * step; v <= hi + 1e-6; v += step) marks.push(v);
  return wide(sec, 0, s => { const now = sec.rows.filter(r => r.now), y0 = now.length ? 50 : 14, end = y0 + spans.length * h, every = Math.ceil(marks.length / 9); marks.forEach((v, i) => { if (i % every) return; s.line(`M${X(v)} ${y0}V${end}`, 'ink', 2, { dash: '4 10' }); const tick = clock ? `${Math.floor(v + 1e-6) % 24}:${String(Math.round((v + 1e-6) % 1 * 60)).padStart(2, '0')}` : date ? (step < 1 ? `${Math.floor(v + 1e-6)}-${String(Math.round((v + 1e-6) % 1 * 12) % 12 + 1).padStart(2, '0')}` : String(Math.round(v))) : `${+v.toFixed(3)}${sec.unit || ''}`; s.text(clamp(X(v), W(tick, 23) / 2 + 4, 1316 - W(tick, 23) / 2), end + 30, tick, { size: 23 }); });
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
function read(src, before = '') { // before: the cast of earlier answers on a live page, known but not counted as declared
  const story = { title: '', search: '', sections: [], links: [] }, cast = new Map(), declared = [], strangers = new Map(); let sec, frame, now = 0;
  const icon = w => named(w, ICONS, BODY), body = w => named(w, BODY);
  const look = (str, other = []) => { const o = {}; for (const as of str.split(/[\s,]+/).filter(Boolean)) { const w = as.toLowerCase(); if (COLOURS.includes(w)) o.colour = w; else if (feel(w)) o.mood = feel(w); else if (w === 'glasses') o.glasses = true; else if (Object.hasOwn(WEAR, w)) (o.wear ??= []).push(w); else if (body(w) && (!o.shape || PEOPLE.includes(o.shape) && PEOPLE.includes(body(w)))) { o.shape = body(w); o.first = icon(w); } else if (icon(w)) o.prop = icon(w); else other.push(as); } return o; };
  const known = id => { const key = id.toLowerCase().replace(/^@(?=.)/, m => cast.has(id.toLowerCase()) ? m : ''); if (!cast.has(key)) { const n = cast.size; strangers.set(key, [now + 1, id]); cast.set(key, { name: id, colour: COLOURS[n % 7], body: BODY[shapeOf(id) || SPARE[n % SPARE.length]] }); } return cast.get(key); };
  const actor = (list, id, more = {}) => { const base = known(id); let a = list.find(q => q.base === base); if (!a) list.push(a = { ...base, base }); if (more.mood) a.mood = more.mood; const p = more.prop || more.first; if (p) a.prop = p; if (more.glasses) a.glasses = true; if (more.wear) a.wear = [...new Set([...(a.wear || []), ...more.wear])]; return a; };
  const row = (str, note, lead) => { // "name colour icon"; an icon word alone may belong to the name ("page in memory")
    let words = str.split(/\s+/); const o = {}, low = w => (w || '').toLowerCase(), plain = w => /^[a-z]+$/.test(w); if (lead && words.length > 1 && plain(words[0]) && icon(words[0]) && (COLOURS.includes(words[1]) || !/[a-z]/i.test(words.slice(1).join('')))) { o.icon = icon(words.shift()); if (COLOURS.includes(words[0])) o.colour = words.shift(); }
    if (!words.length) return { name: '', note, ...o }; let n = words.length; const got = {}; while (n > 1) { const w = low(words[n - 1]); if (COLOURS.includes(w) && !got.colour) got.colour = w; else if (plain(words[n - 1]) && !got.icon && icon(w) && (!got.colour || !/[a-z]/i.test(words.slice(0, n - 1).join('')))) got.icon = icon(w) || ' '; else break; n--; }
    if (got.colour || (got.icon && !/[a-z]/.test(words.slice(0, n).join('')))) { words = words.slice(0, n); if (got.colour) o.colour = got.colour; if (got.icon && got.icon !== ' ') o.icon ??= got.icon; } return { name: words.join(' '), note, ...o }; };
  const guess = rest => { const end = rest.findIndex(l => l.startsWith('##')), L = (end < 0 ? rest : rest.slice(0, end)).filter(l => l && !l.startsWith('_')), some = re => L.some(l => re.test(l)), most = re => L.filter(l => re.test(l)).length * 2 >= L.length;
    if (some(/^=/)) return some(/[-.]>|<[-.]|-x/) || L.some(l => /:\s/.test(l) && l.split(/:\s+/)[1].length > 24) || !L.every(l => l.startsWith('=') || /^\S+(\s+[a-z]+)*\s*:/.test(l)) || L.some(l => /[.!?~…]$/.test(l)) ? 'strip' : 'hold'; if (some(/\d\s*\.\.\s*\d/)) return 'time'; if (some(/^\S+.*([-.]>|<[-.]|-x)/)) return 'flow';
    if (L.some(l => !/:\s/.test(l) && l.includes('|')) || most(/^[^:]+:[^|]+\|/) && !L.every(l => icon(l.split(/[\s:]/)[0]))) return 'compare'; if (most(/^[^:]*\s[\d.,]+\s*\S*(\s+[a-z]+)*\s*(:|$)/)) return 'bars'; if (most(/^\d{4}\b/)) return 'time'; return L.length && L.every(l => icon(l.split(/[\s:]/)[0])) ? 'grid' : L.some(l => cast.has(l.split(/[\s:]/)[0].toLowerCase())) ? 'strip' : 'stack'; };
  const lines = src.split('\n').map(s => s.trim()), take = (line, no) => { now = no;
    const bad = why => void problems.push(`line ${no + 1} skipped (${why}): ${line}`); let m; if (!line || line === '```') return;
    if ((m = line.match(/^#\s+(.+)/))) return story.title ? bad('the page has a title already; a drawing starts with ##') : void (story.title = m[1]); if ((m = line.match(/^>\s*(.+)/))) return void (story.search = [story.search, m[1]].filter(Boolean).join(' ')); if ((m = line.match(/^src\s+(https?:\/\/\S+)\s*(.*)/))) return void (URL.canParse(m[1]) ? story.links.push([m[1], m[2] || new URL(m[1]).hostname]) : bad('not an address'));
    if ((m = line.match(/^@(\S+)\s*(.*)/)) && !(sec && /:(\s|$)/.test(line))) { const bar = m[2].includes('|'), other = [], [, words = ''] = bar ? m[2].split(/\s*\|\s*/) : ['', m[2]], o = look(words, other), name = bar ? m[2].split(/\s*\|\s*/)[0] : other.join(' '), n = cast.size; if (declared.includes(m[1])) return bad(`@${m[1]} is listed twice`); if (bar && other.length) bad(`"${other.join(' ')}" is not a colour, a shape or an icon`); declared.push(m[1]); cast.set(m[1].toLowerCase(), { name: name || m[1], colour: o.colour || COLOURS[n % 7], body: BODY[o.shape || shapeOf(name) || SPARE[n % SPARE.length]], prop: o.prop, glasses: o.glasses, wear: o.wear }); return; }
    if ((m = line.match(/^##+\s*(\w*)(.*)/))) { if (!DRAW[m[1]]) m = [0, guess(lines.slice(no + 1)), m[1] + m[2]]; const [title, ...after] = m[2].trim().split(/\s*\|\s*/), rest = after.join(', '), aside = rest.match(/\s*(\(.*\))\s*$/), said = aside ? rest.slice(0, aside.index) : rest, scaled = m[1] === 'bars' || m[1] === 'time', unit = scaled && isUnit(said) ? said : '', remark = [said && !unit && scaled ? `(${said})` : '', aside?.[1]].filter(Boolean).join(' '); story.sections.push(sec = { kind: m[1], title: remark ? `${title} ${remark}` : title, unit, ...(said && !scaled && { caption: said }), frames: [], actors: [], passes: [], rows: [] }); frame = null; return; }
    if (!sec) return bad('no ## section yet'); const framed = sec.kind === 'strip' || sec.kind === 'hold';
    if ((m = line.match(/^=\s*(.*)/))) { if (!framed) return bad(`a ${sec.kind} drawing has no panels`); const [title, caption] = m[1].split(/\s*\|\s*/); sec.frames.push(frame = { title, caption, actors: [], passes: [] }); return; } if ((m = line.match(/^_\s*(.+)/))) return void (sec.caption = [sec.caption, m[1]].filter(Boolean).join(' '));
    const acted = sec.kind === 'strip' || sec.kind === 'flow' || sec.kind === 'hold'; if (acted) { const at = line.search(/:(\s|$)/), h = at < 0 ? line : line.slice(0, at); // other ways to write an arrow
      line = h.replace(/↔|⇔|<=+>/g, '<->').replace(/→|⇒|➜|➔|-+>>|=+>|[–—]+>/g, '->').replace(/←|⇐|<=+|<[–—]+/g, '<-').replace(/-{2,}x(?=\s)/, '-x') + line.slice(h.length); }
    if (framed && !frame) sec.frames.push(frame = { actors: [], passes: [] }); const box = framed ? frame : sec;
    if (acted && (m = line.match(/^([^:]*?)\s*(<?[-.]+>|<[-.]+|-x)\s*([^\s:,]+(?:\s*,\s*[^\s:,]+)*)(.*)$/))) { // "a -> b, c" is two arrows
      const [A, B] = [m[1], m[3]].map(q => q.split(/\s*,\s*/)); if (A.length * B.length > 1 && [...A, ...B].every(q => cast.has(q.toLowerCase()) || !declared.length && /^\S+$/.test(q))) return A.forEach(a => B.forEach(b => take(`${a} ${m[2]} ${b}${m[4]}`, no))); }
    if (acted && (m = line.match(/^(\S+?)((?:\s+[a-z]+)*)\s*(<?[-.]+>|<[-.]+|-x)\s*([^\s:]+)\s*([^:]*?)(?::\s*(.*))?$/))) { const [, a, mood, op, b, words, label] = m, flip = op.startsWith('<') && !op.endsWith('>'), other = [], odd = [], o = look(words, other), known2 = Object.keys(o).length, felt = look(mood, odd); if (sec.kind === 'hold') return bad('a hold drawing has no arrows'); if (a.toLowerCase() === b.toLowerCase()) return bad('an arrow needs two different characters'); if (/^(<?[-.]+>|<[-.]+|-x)/.test(words)) return bad('one arrow a line'); const lost = label ? other.filter(w => !/^[a-z]+$/.test(w)) : []; if (odd.length || lost.length) return bad(`"${[...odd, ...lost].join(' ')}" is not understood; a label goes after the colon`); const A = actor(box.actors, a, felt), B = actor(box.actors, b); box.passes.push({ a: flip ? B : A, b: flip ? A : B, icon: o.prop || o.first || icon(o.wear?.[0]), colour: o.colour || (flip ? B : A).colour, label: label || (known2 ? other.join(' ') : words), dash: op.includes('.'), blocked: op === '-x', both: op.startsWith('<') && op.endsWith('>') }); return; }
    const colons = [...line.matchAll(/:(?=\s|$)/g)].map(q => q.index), full = sec.kind === 'time' ? /\.\.\s*[\d-]/ : sec.kind === 'bars' ? /\s[\d.,]+\s*[^\s\d]*(\s+[a-z]+)*$/i : /^/, cut = colons.find(q => full.test(line.slice(0, q))) ?? (full.test(line) && colons.length && sec.kind === 'bars' ? -1 : colons[0] ?? -1), head = (cut < 0 ? line : line.slice(0, cut)).trim(), tail = cut < 0 ? '' : line.slice(cut + 1).trim();
    if (acted) { const [id, ...words] = head.split(/\s+/), other = [], o = look(words.join(' '), other); if (other.length && (cut >= 0 || /^[-–—=.~<>]+$/.test(other[0]))) return bad(`"${other.join(' ')}" is not a mood or a thing to wear`); const a = actor(box.actors, id, o), tail = cut < 0 ? other.join(' ') : line.slice(cut + 1).trim(); if (tail) a.say = a.say ? `${a.say} ${tail}` : tail; return; }
    if (sec.kind === 'compare') { if (/^[\s|:-]+$/.test(line)) return; const cells = (cut < 0 ? line : tail).replace(/^[-|]\s+|\s*\|$/g, '').split(/\s*\|\s*/); if (cut < 0 && sec.heads && cells.length <= sec.heads.length + 1) return void sec.rows.push({ name: cells.length > sec.heads.length ? cells.shift() : '', cells }); if (cells.length < 2 || cells.length > 4) return bad('needs two to four columns, a | b'); if (cut < 0) sec.heads = cells.map((c, i) => cast.has(c.toLowerCase()) ? { ...known(c) } : { colour: HEADS[i], ...row(c) }); else sec.rows.push({ name: head, cells }); return; }
    if (sec.kind === 'bars') { m = head.match(/^(.*?)\s+([\d.,]+)\s*([^\s\d]*)((?:\s+[a-z]+)*)$/i); if (!m || isNaN(+m[2].replace(/,/g, ''))) return bad('needs: name number'); const other = [], o = look(m[4], other), unit = COLOURS.includes(m[3]) || icon(m[3]) ? (Object.assign(o, look(m[3])), '') : m[3], v = amount(m[2], unit); if (other.length) return bad(`"${other.join(' ')}" is not a colour or an icon`);
      let name = m[1], raw = `${m[2]}${unit || (sec.unit ? sec.unit : '')}`, big; while ((big = name.match(/^(|.*\s)([\d.,]+)\s*(조|억|만|일|시간|분|h|min)$/)) && UNIT[big[3]] > v.scale && /일|시간|분|h|min/.test(big[3]) === (v.base === 's')) { v.n += amount(big[2], big[3]).n; v.scale = UNIT[big[3]]; raw = `${big[2]}${big[3]} ${raw}`; name = big[1].trim(); } name = name.replace(/\s*:$/, ''); // "2시간 30분"
      sec.rows.push({ colour: COLOURS[sec.rows.length % 7], name: name || raw, ...(o.colour && { colour: o.colour }), icon: o.prop || o.first, ...v, raw, note: tail }); return; }
    if (sec.kind === 'time') { const units = []; if ((m = head.match(/^now\s+(\S+)\s*(.*)/))) { if (m[2] && !isUnit(m[2])) return bad('needs: now value: note'); return void sec.rows.push({ now: when(m[1]), name: m[1], note: tail || m[1] }); }
      if (/\.\./.test(head)) { const SPAN = /(\d{1,2}:\d{2}|[\d.,-]*\d)\s*([^\s\d.,]*)\s*\.\.\s*(\d{1,2}:\d{2}|[\d.,-]*\d)([^\s\d.,]*)/g, found = [...head.matchAll(SPAN)], spans = found.map(q => [when(q[1]), when(q[3])]); if (!spans.length || spans.length !== head.split('..').length - 1) return bad('needs from..to');
        const r = row(head.slice(0, found[0].index).trim()), other = [], o = look(head.slice(found[0].index).replace(SPAN, ' '), other); for (const u of [...found.flatMap(q => [q[2], q[4]]), ...other]) if (u && !units.includes(u)) units.push(u); // "0ms..5ms": the unit goes on the axis
        if (units.some(u => !isUnit(u))) return bad(`"${units.filter(u => !isUnit(u)).join(' ')}" is not a unit; a note goes after the colon`); if (units.length && !sec.unit) sec.unit = units[0]; if (units.some(u => u !== sec.unit)) return bad(`one unit for the whole drawing, here ${sec.unit}`);
        sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...r, ...(o.colour && { colour: o.colour }), spans, note: tail }); return; } sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...row(head, tail) }); return; }
    const parts = cut < 0 ? [line] : [head, tail], r = row(parts[0], '', sec.kind === 'grid'); if (sec.kind === 'grid' && r.icon === undefined && icon(parts[0].split(/\s+/)[0])) r.icon = icon(parts[0].split(/\s+/)[0]); if (sec.kind === 'grid' && parts[1]) { const lone = icon(r.name.toLowerCase()), [t, ...more] = parts[1].split(/\s*\|\s*/), sub = more.length ? more.join(', ') : undefined; if (lone || sub !== undefined) { r.icon = lone || r.icon; r.name = t; parts[1] = sub || ''; } } sec.rows.push({ colour: COLOURS[sec.rows.length % 7], ...r, note: parts[1] });
  }; const heard = problems.length; for (const l of before.split('\n').filter(Boolean)) { declared.length = 0; take(l, -1); } declared.length = 0; problems.length = heard; lines.forEach(take);
  const orders = l => l.length < 2 ? [l] : l.flatMap((q, i) => orders(l.toSpliced(i, 1)).map(r => [q, ...r])), apart = (row, ps) => ps.filter(p => Math.abs(row.indexOf(p.a) - row.indexOf(p.b)) > 1).length;
  for (const s of story.sections) if (s.kind === 'time' && s.unit && !s.rows.some(r => r.spans)) s.title += ` (${s.unit})`; // points have no axis to print it on
  for (const s of story.sections) s.frames.forEach(f => { // what passes between two characters needs them side by side
    const where = `"${f.title || s.title}"`, seats = s.kind === 'strip' ? 4 : 9; if (!f.actors.length) return void problems.push(`${where} is a panel without a character`); if (f.actors.length > seats) return void problems.push(`${where} has ${f.actors.length} characters, ${seats} at most`);
    const wrote = [...f.actors]; for (const p of f.passes) { const [i, j] = [f.actors.indexOf(p.a), f.actors.indexOf(p.b)]; if (Math.abs(i - j) > 1) { const [q] = f.actors.splice(j, 1); f.actors.splice(f.actors.indexOf(p.a) + 1, 0, q); } }
    if (apart(f.actors, f.passes)) f.actors = orders(wrote).reduce((m, r) => apart(r, f.passes) < apart(m, f.passes) ? r : m); if (apart(f.actors, f.passes)) problems.push(`${where}: its characters cannot all stand next to those they exchange arrows with; use two panels or a flow`);
    for (const p of f.passes) { const [i, j] = [f.actors.indexOf(p.a), f.actors.indexOf(p.b)]; p.at = Math.min(i, j); p.back = i > j; if (f.passes.filter(q => q.at === p.at).length === 4) problems.push(`${where} has more than three arrows between two characters`); } });
  if (declared.length) for (const [key, [no, id]] of strangers) problems.push(declared.some(q => q.toLowerCase() === key) ? `line ${no}: "${id}" is used before its @${id} line` : `line ${no}: "${id}" is not one of the characters (${declared.join(', ')})`);
  story.sections = story.sections.filter(s => (s.kind === 'strip' || s.kind === 'hold' ? (s.frames = s.frames.filter(f => f.actors.length)) : s.kind === 'flow' ? s.actors : s.rows).length || void problems.push(`"${s.title}" is empty`)); return story;
}
// A live page: the answers of one session under each other, each below the question it answers. The file holds { title, turns: [{ asked, src }] }.
const LIVE = `<style>
.ask { display: flex; align-items: center; gap: 20px; margin: 76px 0 0; scroll-margin-top: 20px; } h1 + .ask, style + .ask { margin-top: 26px; } .ask svg { flex: none; width: 78px !important; }
.ask p { position: relative; margin: 0; padding: 10px 24px 12px; max-width: 980px; background: #fffefb; border: 4px solid ${INK}; border-radius: 24px 19px 26px 17px; font: 700 28px/1.35 'Gaegu', 'Gowun Dodum', cursive; overflow-wrap: anywhere; } .ask p + p { margin-top: 8px; }
.ask p:first-child::before { content: ''; position: absolute; left: -13px; top: 22px; width: 18px; height: 18px; background: #fffefb; border: solid ${INK}; border-width: 0 0 4px 4px; transform: rotate(45deg); } .ask + section h2 { margin-top: 26px; }
@media (max-width: 760px) { .ask { gap: 14px; margin-top: 52px; } .ask svg { width: 54px !important; } .ask p { font-size: 22px; padding: 8px 16px 9px; } }
</style>`;
// Opens at the newest answer. After a reload that brought no new one, the reader stays where they were.
const LAST = `const last = at => { const asks = at.querySelectorAll('.ask'), key = 'live' + at.id + asks.length; if (!asks.length) return; let y; try { y = sessionStorage.getItem(key); addEventListener('scroll', () => { if (!at.hidden) sessionStorage.setItem(key, scrollY); }, { passive: true }); } catch {} y ? scrollTo(0, +y) : asks[asks.length - 1].scrollIntoView(); };`;
const castOf = turns => turns.flatMap(t => { let sec; return t.src.split('\n').map(s => s.trim()).filter(s => { if (s.startsWith('##')) sec = true; return /^@\S/.test(s) && !(sec && /:(\s|$)/.test(s)); }); });
const once = asked => [...new Map(asked.map(q => [q.toLowerCase().replace(/[\s?!.~…]+/g, ' ').trim() || q, q])).values()]; // a question asked again, because its answer was cut short or not drawn, stands there once
function live(file, day) {
  const { title, turns } = JSON.parse(file), seed = { n: 1 }, heads = [], sections = [], links = new Map(), ko = /[가-힣]/.test(file), me = new Draw(150, false); me.h = 140; me.actor(75, 131, { name: '', colour: 'amber', body: BODY.person }, 1, { bare: true });
  turns.forEach((t, i) => { const story = read(t.src, castOf(turns.slice(0, i)).join('\n')); for (const [u, n] of story.links) links.set(u, n);
    story.sections.forEach((s, k) => { heads.push(k || !t.asked.length ? '' : `<div class="ask">${me.svg()}<div>${once(t.asked).map(q => `<p>${esc(q)}</p>`).join('')}</div></div>\n`); sections.push([s.title, DRAW[s.kind](s, seed)]); }); });
  const footer = `${ko ? `${day} · 이 세션에서 나온 답을 하나씩 그렸어요.` : `${day} · The answers of one session, drawn one by one.`}${links.size ? `<br>${ko ? '확인한 자료' : 'Sources'}: ${[...links].map(([u, t]) => `<a href="${esc(u)}">${esc(t)}</a>`).join(' · ')}` : ''}`;
  const [top, ...rest] = kit().page({ title, search: `Crayon drawings of the answers in one Claude session: ${title}`, h1: title, lang: ko ? 'ko' : 'en', sections, footer }).split('<section>');
  return { title, live: true, html: top.replace('<h1>', () => `${LIVE}\n<h1>`) + rest.map((s, i) => `${heads[i]}<section>${s}`).join('') };
}
const DRAW = { strip, hold, flow, compare, bars, time, grid, stack };

// One topic as a whole page, or null when nothing in it can be drawn.
function draw(src, day) {
  const story = read(src), seed = { n: 1 }, ko = /[가-힣]/.test(src); if (!story.sections.length) return null;
  const links = story.links.map(([u, t]) => `<a href="${esc(u)}">${esc(t)}</a>`).join(' · ');
  const footer = links ? `${ko ? '확인한 자료' : 'Sources'} (${day}): ${links}` : ko ? `${day} · 검색 없이 Claude가 아는 내용으로 그렸어요.` : `${day} · Drawn from what Claude knows, without a search.`;
  return { title: story.title, html: kit().page({ title: story.title, search: story.search, h1: story.title, lang: ko ? 'ko' : 'en', sections: story.sections.map(s => [s.title, DRAW[s.kind](s, seed)]), footer }) };
}

// The day's page: every topic is a tab, newest first, and #<slug> opens one. Without its script all topics simply follow each other.
const TABS = `<style>
nav { max-width: 1320px; margin: 0 auto; padding: 22px 20px 0; display: flex; flex-wrap: wrap; gap: 10px; } nav a { flex: none; max-width: min(300px, 78vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 7px 16px; border: 3px solid #b9ab8d; border-radius: 14px 11px 15px 10px; color: ${INK}; font: 700 21px/1.3 'Gaegu', 'Gowun Dodum', cursive; text-decoration: none; }
nav a[aria-current] { border-color: ${INK}; background: rgba(245,197,48,.5); } nav a:hover { border-color: ${INK}; } nav a:focus-visible { outline: 3px solid #2c62c8; outline-offset: 2px; }
@media (max-width: 760px) { nav { flex-wrap: nowrap; overflow-x: auto; } }
</style>`;
const PICK = `<script>{
const tabs = [...document.querySelectorAll('nav a')], pick = () => { const now = tabs.find(a => a.hash === location.hash) || tabs[0]; for (const a of tabs) { const on = a === now; document.getElementById(a.hash.slice(1)).hidden = !on; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); } now.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
${LAST} addEventListener('hashchange', () => { pick(); scrollTo(0, 0); last(document.querySelector('article:not([hidden])')); }); pick(); last(document.querySelector('article:not([hidden])')); }</script>`;
function bind(topics, day) {
  if (topics.length === 1) return topics[0].html.replace(/<title>.*?<\/title>/, () => `<title>mini ${day}</title>`).replace('</main>', m => topics[0].live ? `${m}\n<script>{ ${LAST} last(document.querySelector('main')); }</script>` : m);
  const [head, foot] = [topics[0].html.split(/<main[^>]*>/)[0], '</html>\n'], inner = h => h.slice(h.indexOf('>', h.indexOf('<main')) + 1, h.lastIndexOf('</main>'));
  return head.replace(/<title>.*?<\/title>/, () => `<title>mini ${day}</title>`).replace(/(<meta name="claude:search" content=")[^"]*/, (_, m) => m + esc(`Crayon picture explainers of ${day}, one tab per topic: ${topics.map(t => t.title).join(', ')}`.slice(0, 480)))
    + `${TABS}\n<nav>${topics.map(t => `<a href="#${t.slug}" title="${esc(t.title)}">${esc(t.title)}</a>`).join('\n')}</nav>\n<main>\n${topics.map(t => `<article id="${t.slug}">${inner(t.html)}</article>`).join('\n')}\n</main>\n${PICK}\n${foot}`;
}

const arg = process.argv[2] || '.', now = new Date(), day = now.toLocaleDateString('sv'), book = path.join(process.env.YUUMI_MINI || path.join(os.homedir(), '.yuumi', 'mini'), day), note = path.join(book, 'artifact');
const saved = () => fs.existsSync(book) ? fs.readdirSync(book).filter(f => /^\d{6}-.+\.(txt|live)$/.test(f)).sort().reverse().map(f => ({ file: path.join(book, f), slug: path.parse(f).name.slice(7), live: f.endsWith('.live') })) : [];
const nameOf = t => { const s = fs.readFileSync(t.file, 'utf8'); return t.live ? JSON.parse(s).title : s.match(/^#\s+(.*)/m)?.[1].trim() || ''; };
const artifact = () => fs.existsSync(note) ? fs.readFileSync(note, 'utf8').trim() : '';
let out = path.resolve(`mini-${day}.html`); const put = (file, text) => { fs.writeFileSync(`${file}.${process.pid}`, text); fs.renameSync(`${file}.${process.pid}`, file); };
// Several sessions may draw at once, and only one may create the day's artifact: the one whose tab is in the file `claim`.
function whose(slug = '') {
  if (artifact()) return `artifact: ${artifact()}`; const claim = path.join(book, 'claim'), mine = () => { try { fs.writeFileSync(claim, slug, { flag: 'wx' }); return true; } catch { return false; } }, create = `none yet, create it, then run --artifact <its id> ${day}`;
  if (mine()) return `artifact: ${create}`; let age, who; try { age = Date.now() - fs.statSync(claim).mtimeMs; who = fs.readFileSync(claim, 'utf8'); } catch { return whose(slug); } // it was settled just now
  if (who === slug) return `artifact: ${create}`; if (age < 180000) return `artifact: another session is creating it. If you have an artifact tool, wait 20 seconds and run --page ${slug}; if not, link the file now`;
  try { fs.renameSync(claim, `${claim}.${process.pid}`); fs.rmSync(`${claim}.${process.pid}`); } catch {} if (!mine()) return whose(slug); // that session never finished
  return `artifact: a session began it and never said which. If your artifacts list one titled "mini ${day}", run --artifact <its id> ${day} and --page ${slug}, and update it. Otherwise: ${create}`;
}
// Draws the day from its saved stories; again if another session saved one meanwhile, because both may write this file.
function bindDay(told, ready = {}) {
  for (let seen = ''; ;) {
    const list = saved(), key = list.map(t => t.file).join(); if (key === seen) return told; seen = key;
    put(out, bind(list.flatMap(t => { try { const p = ready[t.slug] ||= (t.live ? live : draw)(fs.readFileSync(t.file, 'utf8'), day); if (p) return [{ ...p, slug: t.slug }]; } catch {} const gone = `the tab "${t.slug}" could not be drawn again and is missing`; if (!told.includes(gone)) told.push(gone); return []; }), day));
  }
}
const today = () => `artifact: ${artifact() || 'none yet'}\ntabs: ${saved().map(t => `${t.slug} (${nameOf(t)})`).join(', ') || 'none yet'}`;
if (arg === '--guide') { // the parts of story.md: with a path how to draw and publish, without one the grammar, which yuumi:ww-live prints too; the path is the caller's own spelling, which is the one its allowed-tools line permits
  const [how, grammar] = fs.readFileSync(new URL('story.md', import.meta.url), 'utf8').split('## The story\n');
  console.log((process.argv[3] ? how : grammar).replaceAll('{draw}', () => `"${process.argv[3]}"`).replace('{today}', today).trim());
} else if (arg === '--artifact') { // the day is said, because midnight may have passed since the page was drawn
  const [, , , id, of] = process.argv; if (!id || !/^\d{4}-\d\d-\d\d$/.test(of)) { console.log('say which: --artifact <its id> <the date of the page>'); process.exit(1); }
  const dir = path.join(book, '..', of); fs.mkdirSync(dir, { recursive: true }); put(path.join(dir, 'artifact'), id); fs.rmSync(path.join(dir, 'claim'), { force: true }); console.log('ok');
} else if (arg === '--live') { // the answer to the question that hook.mjs of yuumi:ww-live kept, under the earlier ones of this session
  const id = process.env.CLAUDE_CODE_SESSION_ID || 'session', at = path.join(book, '..', 'live', `${id}.json`), want = process.argv[3];
  if (want === 'off') { fs.rmSync(at, { force: true }); console.log('ok, the live page is off'); process.exit(); }
  const kept = () => fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, 'utf8')) : null, on = kept(), state = on || { turn: 1, asked: [] }; let asked = state.asking?.length ? state.asking : state.asked; // asking: what the hook asked to draw; asked: what the user has typed since
  const src = fs.readFileSync(0, 'utf8').replace(/^\s*\?\s+(.+)$/m, (_, q) => { if (!asked.length) asked = [q.trim()]; return ''; });
  const free = s => { let n = 1, t = s; while (saved().some(q => q.slug === t)) t = `${s}-${++n}`; return t; }, old = state.day === day && saved().find(t => t.live && t.slug === state.slug);
  if (!old) state.slug = free(state.slug || (/^[a-z0-9][a-z0-9-]{0,50}$/.test(want) ? want : `live-${id.slice(0, 4)}`));
  const doc = old ? JSON.parse(fs.readFileSync(old.file, 'utf8')) : { title: '', turns: [] }, prev = doc.turns.at(-1), again = prev?.bad && prev.turn === state.turn; if (again) { asked = prev.asked; doc.turns.pop(); } // the corrected one
  const older = !old ? state.cast || [] : again ? prev.src.split('\n').slice(0, prev.carried || 0) : [], before = [...older, ...castOf(doc.turns)];
  const story = read(src, before.join('\n')), seed = { n: 1 }; story.sections.forEach(s => DRAW[s.kind](s, seed)); const told = [...problems];
  if (!story.sections.length) { console.log(told.join('\n') || 'nothing to draw'); process.exitCode = 1; }
  else {
    doc.title ||= story.title || state.title || asked[0]?.slice(0, 40) || 'live'; const own = castOf([{ src }]), ids = new Set(own.map(l => l.split(/\s/)[0].toLowerCase())), carried = older.filter(l => !ids.has(l.split(/\s/)[0].toLowerCase()));
    doc.turns.push({ turn: state.turn, asked, ...(told.length && { bad: true }), ...(carried.length && { carried: carried.length }), src: [...carried, src.trim()].join('\n') });
    const dir = state.dir && fs.existsSync(state.dir) ? state.dir : process.cwd(), cast = new Map(castOf(doc.turns).map(l => [l.split(/\s/)[0].toLowerCase(), l]));
    fs.mkdirSync(book, { recursive: true }); put(old?.file || path.join(book, `${now.toTimeString().slice(0, 8).replaceAll(':', '')}-${state.slug}.live`), JSON.stringify(doc, null, 1));
    const last = kept(), waits = again || state.asking?.length ? last?.asked : last?.asked.filter(q => !asked.includes(q)); // the hook may have written meanwhile: a new question waits for its own drawing, and `off` stays off
    fs.mkdirSync(path.dirname(at), { recursive: true }); if (last || !on) put(at, JSON.stringify({ ...(last || state), slug: state.slug, title: doc.title, day, dir, drew: true, asking: [], asked: waits || [], cast: [...cast.values()].slice(-24) }));
    out = path.join(dir, `mini-${day}.html`); console.log(`${bindDay(told).join('\n') || 'ok'}\n${out}\n${whose(state.slug)}\ntab: #${state.slug}`);
  }
} else if (arg === '--page' && saved().length) { console.log(`${bindDay([]).join('\n') || 'ok'}\n${out}\n${whose(process.argv[3])}`);
} else if (/[\\/]|^\.+$/.test(arg)) { // a folder: this topic alone
  const dir = path.resolve(arg), src = fs.readFileSync(0, 'utf8'), out = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true }); fs.rmSync(out, { force: true }); fs.writeFileSync(path.join(dir, 'story.txt'), src);
  const page = draw(src, day); if (page) fs.writeFileSync(out, page.html); else process.exitCode = 1;
  console.log(`${problems.join('\n') || (page ? 'ok' : 'nothing to draw')}${page ? `\n${out}` : ''}`);
} else if (!/^[a-z0-9][a-z0-9-]{0,59}$/.test(arg)) { console.log(`"${arg}" cannot name a tab: use small letters, digits and hyphens`); process.exitCode = 1;
} else { // a slug: one more tab on the day's page, or the same tab again
  const src = fs.readFileSync(0, 'utf8'), page = draw(src, day), told = [...problems], old = saved().find(t => t.slug === arg), name = s => s.match(/^#\s+(.*)/m)?.[1].trim() || '', was = old && nameOf(old);
  if (!page) { console.log(told.join('\n') || 'nothing to draw'); process.exitCode = 1; }
  else if (old && (old.live || was !== name(src) && process.argv[3] !== '--replace')) { console.log(`nothing was saved: "${arg}" is already the tab "${was}". Take another slug for another topic${old.live ? '' : ', or add --replace after the slug to replace that tab'}`); process.exitCode = 1; }
  else {
    fs.mkdirSync(book, { recursive: true }); put(old?.file || path.join(book, `${now.toTimeString().slice(0, 8).replaceAll(':', '')}-${arg}.txt`), src);
    console.log(`${bindDay(told, { [arg]: page }).join('\n') || 'ok'}\n${out}\n${whose(arg)}`);
  }
}
