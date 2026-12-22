#!/usr/bin/env node
/* Every character, icon, face and accessory on one page:  node sheet.mjs <folder>  writes <folder>/index.html. */
import fs from 'node:fs';
import path from 'node:path';
import { Scene, kit, setMeasure } from '../../wwtoon/assets/toon.mjs';
import { ICONS, BODY, MOODS, WEAR } from './art.mjs';

for (const f of ['../SKILL.md', '../../wwtoon-mini/SKILL.md', '../../wwtoon/assets/toon.mjs', '../../ww/SKILL.md']) { const list = new Set(fs.readFileSync(new URL(f, import.meta.url), 'utf8').split('*/')[0].match(/[a-z]+/g)), gone = (f.includes('/ww/') ? Object.keys(ICONS) : [BODY, ICONS, WEAR].flatMap(Object.keys).concat(MOODS)).filter(w => !list.has(w)); if (gone.length) console.log(`${f} does not list ${gone.join(' ')}`); }
setMeasure(s => s.length * .5);
const COLOURS = ['blue', 'green', 'amber', 'red', 'purple', 'pink', 'teal'], dir = path.resolve(process.argv[2] || '.');
const sheet = (list, cols, cell, draw) => { const s = new Scene(1320, Math.ceil(list.length / cols) * cell, false), w = 1320 / cols; list.forEach((v, i) => draw(s, v, w * (i % cols + .5), cell * Math.floor(i / cols), COLOURS[i % 7])); return `<div class="wide">${s.svg()}</div>`; };
const figure = (s, x, floor, a, k) => s.at(x, floor, k, () => { s.body(a.body, a.colour, a.mood, a.glasses); s.dress(a); });
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'index.html'), kit().page({ title: 'Sheet', search: 'Everything draw.mjs can draw.', h1: 'What draw.mjs can draw', lang: 'en', footer: '', sections: [
  ['Characters', sheet(Object.keys(BODY), 8, 196, (s, n, x, y, colour) => { figure(s, x, y + 150, { body: BODY[n], colour }, .82); s.text(x, y + 182, n, { size: 24 }); })],
  ['Icons', sheet(Object.keys(ICONS), 12, 116, (s, n, x, y, colour) => { s.at(x, y + 42, 1, () => s.drawIcon(n, colour)); s.text(x, y + 102, n, { size: 21 }); })],
  ['Faces', sheet(MOODS, 9, 196, (s, mood, x, y, colour) => { figure(s, x, y + 150, { body: BODY.box, colour, mood }, .95); s.text(x, y + 182, mood, { size: 24 }); })],
  ['Things to wear', sheet(Object.keys(WEAR).flatMap(w => ['person', 'box', 'can', 'cat'].map(b => [w, b])), 8, 240, (s, [w, b], x, y, colour) => { const a = { body: BODY[b], colour, wear: [w] }; figure(s, x, y + 196, a, .9); s.text(x, y + 226, w, { size: 24 }); })],
] }));
