#!/usr/bin/env node
/* Draws the borrowed objects of a yuumi:ww page:  node icons.mjs page.html
   Each <icon name="lock" x="200" y="120" size="70" color="#dc9a00" rotate="0"/> becomes its crayon drawing, centred on x, y.
   A tag that cannot be drawn stays where it is and is named here, and again by artifact-style/assets/check.mjs. */
import fs from 'node:fs';
import { Scene } from '../../wwtoon/assets/toon.mjs';
import { ICONS, named } from '../../ww-mini/assets/art.mjs';

const file = process.argv[2], bad = new Set(), TAKES = ['name', 'x', 'y', 'size', 'color', 'rotate']; let n = 0;
if (!file) { console.error('node icons.mjs page.html'); process.exit(1); }
const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<icon\b((?:"[^"]*"|'[^']*'|[^>"'])*)>(?:[^<]*<\/icon>)?/g, (tag, attrs) => {
  if (attrs === undefined) { if (/^<script/.test(tag) && /<icon\b/.test(tag)) bad.add('a <script> on the page makes <icon> tags: write them into the drawing itself'); return tag; }
  const a = Object.fromEntries([...attrs.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'\/>]+))/g)].map(m => [m[1], m[2] ?? m[3] ?? m[4]])), id = named(a.name, ICONS), [x, y, size, turn] = [a.x, a.y, a.size ?? 70, a.rotate ?? 0].map(v => v === undefined || v === '' ? NaN : +v);
  const why = !id ? `no icon "${a.name}": use a name from the list in ww/SKILL.md, or draw it yourself` : [x, y, size, turn].some(v => !Number.isFinite(v)) || size <= 0 ? `icon "${a.name}" needs plain numbers: ${tag}` : Object.keys(a).find(k => !TAKES.includes(k)) ? `icon "${a.name}" takes ${TAKES.join(', ')}: ${tag}` : '';
  if (why) { bad.add(why); return tag; }
  const s = new Scene(0, 0); s.at(x, y, Math.round(size / 70 * 1000) / 1000, () => s.drawIcon(id, a.color || 'ink'), turn); n++; return `<g data-icon="${id}">${s.a.join('')}</g>`;
});
fs.writeFileSync(file, html);
console.log([...bad, `${n} icons drawn`].join('\n')); if (bad.size) process.exitCode = 1;
