#!/usr/bin/env node
/* Look at a page before a reader does:  node check.mjs page.html
   It writes shots/1.png, 2.png ... (one per <section>, a tall one goes on in 2b.png, 2c.png; rest-1.png is a drawing
   between sections) and shots/phone.png beside the page, and prints every text
   or shape that is cut off, crossed by a line, hidden, overlapped or too small. Needs Node 22+ and Chrome (CHROME=/path if elsewhere). */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Runs in the page. data-k, data-parts, data-arrow and data-bad come from ww/assets/page.mjs; any other page is judged by its shapes alone.
export function inspect(least) {
  const out = new Set(), D = document, W = D.documentElement.clientWidth, short = s => { s = s.trim().replace(/\s+/g, ' '); return s.length > 40 ? s.slice(0, 38) + '…' : s; };
  const shown = e => { const c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && !e.closest('defs, symbol, mask, pattern, clipPath, marker'); };
  const alpha = (e, root) => { let o = 1; for (let q = e; q && q !== root.parentNode; q = q.parentElement) o *= +getComputedStyle(q).opacity; return o; };
  const sections = [...D.querySelectorAll('section')], drawings = [...D.querySelectorAll('svg')].filter(s => !s.parentElement.closest('svg') && s.getBoundingClientRect().width > 60);
  const name = svg => { const s = svg.closest('section'), mine = s ? drawings.filter(q => q.closest('section') === s) : drawings; return `${s ? `shot ${sections.indexOf(s) + 1}, ` : ''}drawing ${mine.indexOf(svg) + 1}`; };
  const lap = (a, b) => [Math.min(a[2], b[2]) - Math.max(a[0], b[0]), Math.min(a[3], b[3]) - Math.max(a[1], b[1])], inside = (a, b) => a[0] >= b[0] - 3 && a[1] >= b[1] - 6 && a[2] <= b[2] + 3 && a[3] <= b[3] + 6;
  // text can be turned, so its box is four corners
  const apart = (a, b) => { for (const P of [a, b]) for (let i = 0; i < 4; i++) { const [p, q] = [P[i], P[(i + 1) % 4]], n = [p[1] - q[1], q[0] - p[0]], L = Math.hypot(...n) || 1, on = Q => Q.map(z => (z[0] * n[0] + z[1] * n[1]) / L), A = on(a), B = on(b); if (Math.min(Math.max(...A), Math.max(...B)) - Math.max(Math.min(...A), Math.min(...B)) < 2) return true; } return false; };
  const within = (x, y, P) => { let s = 0; for (let i = 0; i < 4; i++) { const [p, q] = [P[i], P[(i + 1) % 4]], c = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); s += Math.sign(c); } return Math.abs(s) === 4; };
  for (const e of D.querySelectorAll('main[data-bad]')) for (const m of JSON.parse(e.dataset.bad)) out.add(m);
  for (const e of D.querySelectorAll('icon')) out.add(`<icon name="${e.getAttribute('name')}"> is still a tag: render page.html with ww/assets/page.mjs`);
  if (D.querySelector('script[type=strip]')) out.add('a strip is still a script: render page.html with ww/assets/page.mjs');
  for (const e of D.querySelectorAll('[data-icon]')) if (!(e instanceof SVGElement)) out.add(`icon "${e.dataset.icon}" is outside a drawing, where nothing shows: put its tag inside the <svg>`);
  const unpainted = new Map(); for (const e of D.querySelectorAll('svg :is(path, line, rect, circle, ellipse, polyline, polygon, text, g)')) for (const k of ['stroke', 'fill']) { const v = e.getAttribute(k); const own = v?.match(/^var\(\s*(--[\w-]+)\s*\)$/); if (v && (!CSS.supports(k, v) || own && !getComputedStyle(e).getPropertyValue(own[1]).trim())) { const m = `${e.closest('[data-icon]') ? `icon "${e.closest('[data-icon]').dataset.icon}"` : `<${e.localName}>`} has a colour that does not exist: "${v}"`; unpainted.set(m, 1); } }
  for (const m of unpainted.keys()) out.add(m);
  let small = [];
  for (const svg of drawings) {
    const R = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal?.width ? svg.viewBox.baseVal : { x: 0, y: 0, width: R.width, height: R.height }, z = vb.width / R.width, say = m => out.add(`${name(svg)}: ${m}`);
    for (const m of JSON.parse(svg.dataset.bad || '[]')) say(m);
    const frame = getComputedStyle(svg).overflow === 'visible' ? [0, -1e9, W, 1e9] : [R.left, R.top, R.right, R.bottom], sides = ['left', 'top', 'right', 'bottom'], rim = svg.dataset.panel ? 11 : 0;
    const cut = (P, what, least, rim = 0) => { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), over = [frame[0] - Math.min(...xs), frame[1] - Math.min(...ys), Math.max(...xs) - frame[2], Math.max(...ys) - frame[3]].map(v => v * z + rim), i = over.indexOf(Math.max(...over)); if (over[i] > least) say(`${what} is cut off at the ${sides[i]} by ${Math.round(over[i])}`); };
    const quad = (b, M, top = 0, side = 0) => [[b.x + side, b.y + b.height * top], [b.x + b.width - side, b.y + b.height * top], [b.x + b.width - side, b.y + b.height * (1 - top)], [b.x + side, b.y + b.height * (1 - top)]].map(([x, y]) => { const p = new DOMPoint(x, y).matrixTransform(M); return [p.x, p.y]; });
    const flat = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))].map((v, i) => (v - (i % 2 ? R.top : R.left)) * z);
    const T = []; for (const t of svg.querySelectorAll('text')) { if (!shown(t) || !t.textContent.trim() || alpha(t, svg) < .15) continue; // one entry per printed line
      const M = t.getScreenCTM(), n = t.getNumberOfChars(), lines = []; let line; for (let i = 0; i < n; i++) { const b = t.getExtentOfChar(i); if (!b.width) continue; if (line && Math.abs(b.y - line.y) < b.height * .5 && b.x >= line.x - 1) line.width = Math.max(line.width, b.x + b.width - line.x); else lines.push(line = { x: b.x, y: b.y, width: b.width, height: b.height, from: i }); line.to = i; }
      for (const b of lines) T.push({ e: t, n: `text "${short(t.textContent.slice(b.from, b.to + 1))}"`, q: quad(b, M, .18, 2), px: b.height / 1.25 * Math.hypot(M.a, M.b) }); }
    for (const t of T) t.b = flat(t.q);
    small.push(...T.filter(t => t.px < least).map(t => [t.px, `${name(svg)}: ${t.n}`]));
    const S = [...svg.querySelectorAll('path, line, rect, circle, ellipse, polyline, polygon, use, image')].filter(e => shown(e) && !e.closest('[clip-path], [data-frame]')).map(e => { const c = getComputedStyle(e), o = alpha(e, svg); return { e, stroke: c.stroke !== 'none' && parseFloat(c.strokeWidth) > 0 && o * c.strokeOpacity >= .35, solid: c.fill !== 'none' && !/^rgba.*, 0\)$/.test(c.fill) && c.mask === 'none' && o * c.fillOpacity > .85 }; });
    const hides = (s, x, y) => s.solid && s.e.isPointInFill?.(new DOMPoint(x, y).matrixTransform(s.e.getScreenCTM().inverse())), after = (a, b) => a.compareDocumentPosition(b) & 4;
    for (const t of T) cut(t.q, t.n, 2, rim);
    for (const { e, stroke, solid } of S) { if (!stroke && !solid) continue; const to = e.localName === 'use' && e.href.baseVal; if (to && to[0] === '#' && !D.getElementById(to.slice(1))) { say(`<use> points at "${to}", which is not on the page`); continue; }
      const M = e.getScreenCTM(), b = e.getBBox(); if (!M || !(b.width || b.height)) continue; const Q = quad(b, M); if (b.width * M.a / (R.width || 1) < .97 && !e.closest('[data-k]')) cut(Q, `a ${e.localName === 'path' ? 'line or shape' : e.localName}`, 5);
      if (!stroke || !e.getTotalLength) continue; const near = T.filter(t => { const [w, h] = lap(flat(Q), t.b); return w > -6 && h > -6; }); if (!near.length) continue; const hits = new Map(), L = e.getTotalLength(); // a line through a text, unless something solid lies between them
      for (let i = 0; i <= L; i += 4) { const p = e.getPointAtLength(i).matrixTransform(M); for (const t of near) if (within(p.x, p.y, t.q) && !S.some(s => s.e !== e && after(e, s.e) && after(s.e, t.e) && hides(s, p.x, p.y))) hits.set(t, (hits.get(t) || 0) + 1); }
      for (const [t, n] of hits) if (n > 1) say(`a line runs through ${t.n}`); }
    T.forEach((a, i) => { for (const b of T.slice(i + 1)) if (!apart(a.q, b.q)) say(`${a.n} overlaps ${b.n}`);
      const [x, y] = [0, 1].map(k => a.q.reduce((s, p) => s + p[k], 0) / 4); if (S.some(s => after(a.e, s.e) && hides(s, x, y))) say(`${a.n} is hidden under a shape`); });
    for (const e of svg.querySelectorAll('[data-icon]')) { const b = e.getBoundingClientRect(), later = S.filter(s => s.solid && after(e, s.e) && !e.contains(s.e)); let n = 0; for (let i = 0; i < 25; i++) if (later.some(s => hides(s, b.left + b.width * (.1 + .2 * (i % 5)), b.top + b.height * (.1 + .2 * Math.floor(i / 5))))) n++; if (n > 22) say(`icon "${e.dataset.icon}" is hidden under a shape`); }
    const I = [...svg.querySelectorAll('[data-k]')].map(e => ({ k: e.dataset.k, n: `${e.dataset.k} "${e.dataset.n}"`, b: e.dataset.b ? e.dataset.b.split(',').map(Number) : (b => flat([[b.left, b.top], [b.right, b.bottom]]))(e.getBoundingClientRect()), parts: JSON.parse(e.dataset.parts || 'null') }));
    for (const i of I) { const [x0, y0, x1, y1] = i.b.map((v, j) => v / z + (j % 2 ? R.top : R.left)); cut([[x0, y0], [x1, y1]], i.n, 2, rim); }
    T.forEach(a => I.forEach(b => { const [x, y] = lap(a.b, b.b); if (x > 4 && y > 4 && (b.k === 'who' || b.k === 'icon' || !inside(a.b, b.b))) say(`${a.n} runs across ${b.n}`); }));
    I.forEach((a, i) => I.slice(i + 1).forEach(b => { const [x, y] = lap(a.b, b.b); if (x > 9 && y > 9 && !(a.k === 'card' && inside(b.b, a.b))) say(`${a.n} covers ${b.n}`); }));
    // arrows: the tip must reach something, the line must not cross a character, and no two lie on each other
    const A = [...svg.querySelectorAll('[data-arrow]')].map(e => { const [x1, y1, cx, cy, x2, y2] = e.dataset.arrow.split(',').map(Number); return { e, n: `the arrow from ${Math.round(x1)},${Math.round(y1)} to ${Math.round(x2)},${Math.round(y2)}`, x2, y2, P: Array.from({ length: 61 }, (_, i) => { const t = i / 60, u = 1 - t; return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]; }), L: Math.hypot(x2 - x1, y2 - y1) }; });
    const things = A.length ? [...I.map(i => i.b), ...T.map(t => t.b), ...S.filter(s => !s.e.closest('[data-arrow], [data-k]')).map(s => flat(quad(s.e.getBBox(), s.e.getScreenCTM())))] : [];
    const deep = (p, b, d) => p[0] > b[0] + d && p[0] < b[2] - d && p[1] > b[1] + d && p[1] < b[3] - d;
    A.forEach((a, i) => { if (!things.some(b => deep([a.x2, a.y2], b, -60))) say(`${a.n} ends in empty paper`);
      for (const t of I) { const ends = [a.P[0], a.P[60]].filter(p => deep(p, t.b, 14)).length, n = Math.max(...(t.parts || [t.b]).map(b => a.P.filter(p => deep(p, b, 12)).length)); if (n * a.L / 60 > 12 && !(t.k === 'card' && ends === 2)) say(`${a.n} runs through ${t.n}`); }
      for (const b of A.slice(i + 1)) if (a.P.filter(p => b.P.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 9)).length > 36) say(`${a.n} lies on ${b.n}`); });
  }
  if (small.length) { small.sort((a, b) => a[0] - b[0]); out.add(`${small.length} texts are under ${least}px here, the smallest ${small[0][0].toFixed(1)}px in ${small[0][1]}`); }
  if (D.documentElement.scrollWidth > W + 1) out.add(`the page is ${D.documentElement.scrollWidth}px wide on a ${W}px screen`);
  for (const e of D.body.querySelectorAll('*')) if (!(e instanceof SVGElement) && e.clientWidth && /hidden|clip/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 2) out.add(`"${short(e.textContent)}" is wider than its box`);
  return [...out];
}

export async function chrome(fn) {
  const bin = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => fs.existsSync(p));
  if (!bin) throw Error('Chrome not found: set CHROME=/path/to/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'toon-')), proc = spawn(bin, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${prof}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const gone = new Promise(ok => proc.once('exit', ok)), sleep = (ms, v) => new Promise(ok => setTimeout(ok, ms, v).unref()); let ws, send, stopped, stop;
  const halt = new Promise((_, no) => { stop = s => { stopped = s; no(Error('stopped')); }; }), signals = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 }; halt.catch(() => {}); for (const s in signals) process.once(s, stop); // whoever stops this script stops its Chrome too
  try {
    const url = await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.once('error', no); proc.once('exit', () => no(Error('Chrome quit: ' + s))); sleep(30000).then(() => no(Error('Chrome did not start in 30 s'))); });
    ws = new WebSocket(url); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(Error('Chrome quit while it was starting')); });
    let id = 0; const wait = new Map(), events = [], drop = why => { for (const [, no] of wait.values()) no(Error(why)); wait.clear(); }; ws.onclose = () => drop('Chrome quit before the check was done');
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Inspector.targetCrashed') drop('the page crashed its Chrome tab'); if (m.id) { if (!wait.has(m.id)) return; const [ok, no] = wait.get(m.id); wait.delete(m.id); m.error ? no(Error(m.error.message)) : ok(m.result); } else for (const f of events) f(m); };
    send = (method, params = {}, sessionId, most = 30000) => new Promise((ok, no) => { const n = ++id, timer = setTimeout(() => { wait.delete(n); no(Error(`the page did not answer in ${most / 1000} s: a script on it may never end`)); }, most), end = f => v => { clearTimeout(timer); f(v); }; if (ws.readyState !== 1) return end(no)(Error('Chrome quit before the check was done')); wait.set(n, [end(ok), end(no)]); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
    const open = async (file, width) => {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' }), { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), cmd = (m, p, most) => send(m, p, sessionId, most), errors = new Set(), pending = new Map();
      const size = height => cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Log.enable'); await cmd('Inspector.enable'); await cmd('Network.enable'); await size(1000);
      const loaded = new Promise(ok => events.push(m => { if (m.sessionId !== sessionId) return; const p = m.params; if (m.method === 'Page.loadEventFired') ok(1); if (m.method === 'Network.requestWillBeSent') pending.set(p.requestId, p.request.url); if (/^Network\.loadingF/.test(m.method)) pending.delete(p.requestId); if (m.method === 'Runtime.exceptionThrown') errors.add((p.exceptionDetails.exception?.description || p.exceptionDetails.text).split('\n')[0]); if (m.method === 'Log.entryAdded' && p.entry.level === 'error') errors.add(p.entry.text); }));
      await cmd('Page.navigate', { url: pathToFileURL(file).href });
      if (!await Promise.race([loaded, sleep(15000)])) { const late = `after 15 s the page still waits for ${[...pending.values()].join(', ') || 'something'}`; if (!(await cmd('Runtime.evaluate', { expression: "document.readyState !== 'loading'" }, 5000)).result.value) throw Error(late); errors.add(late); }
      const run = async (f, arg) => { const v = await cmd('Runtime.evaluate', { expression: `(${f})(${JSON.stringify(arg) ?? ''})`, awaitPromise: true, returnByValue: true }); if (v.exceptionDetails) throw Error(v.exceptionDetails.exception?.description || v.exceptionDetails.text); return v.result.value; };
      await run(() => Promise.race([document.fonts.ready.then(() => 1), new Promise(ok => setTimeout(ok, 5000))])); return { cmd, run, size, errors };
    };
    return await Promise.race([fn(open), halt]);
  } finally {
    for (const s in signals) process.removeListener(s, stop);
    const timer = setTimeout(() => proc.kill(), 3000); if (send && ws.readyState === 1) send('Browser.close').catch(() => {}); else proc.kill();
    await gone; clearTimeout(timer); ws?.close(); proc.stderr.destroy(); // Chrome may start its updater, which keeps this pipe open for minutes
    fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); if (stopped) process.exitCode = signals[stopped];
  }
}

// The bands to photograph, one per section. The first and last take in the heading and the footer; a drawing between sections gets its own; what is too tall for Chrome is cut above a drawing.
const bands = () => {
  const H = document.documentElement.scrollHeight, at = e => { const b = e.getBoundingClientRect(); return [b.top + scrollY, b.bottom + scrollY]; }, most = 3000, out = [];
  const S = [...document.querySelectorAll('section')].map(at).filter(([a, b]) => b > a), art = [...document.querySelectorAll('svg, img, canvas')].filter(e => e.getBoundingClientRect().width > 60 && !e.parentElement.closest('svg')).map(at);
  const cut = (name, a, b, tall) => { for (let i = 0; b - a > 0; i++) { let to = b; if (b - a > tall) to = Math.max(0, ...art.map(([t]) => t).filter(t => t > a + tall / 3 && t <= a + tall)) || a + tall; out.push({ name: name(i), y: a, height: to - a }); a = to; } };
  if (!S.length) { cut(i => `${i + 1}`, 0, H, 1500); return out; }
  const gaps = []; let end = 0; for (const [a, b] of [...S].sort((p, q) => p[0] - q[0])) { if (a > end) gaps.push([end, a]); end = Math.max(end, b); } if (H > end) gaps.push([end, H]);
  const first = S.reduce((p, q) => q[0] < p[0] ? q : p), last = S.reduce((p, q) => q[1] > p[1] ? q : p);
  if (first[1] <= most) { first[0] = 0; } if (H - last[0] <= most) last[1] = H;
  S.forEach(([a, b], n) => cut(i => `${n + 1}${i ? String.fromCharCode(97 + i) : ''}`, a, b, most));
  let k = 0; for (const [a, b] of gaps) if (art.some(([t, u]) => t >= a - 1 && u <= b + 1) && !S.some(([t, u]) => t <= a + 1 && u >= b - 1)) cut(() => `rest-${++k}`, a, b, most);
  return out;
};

export const wipe = shots => { if (fs.existsSync(shots)) for (const f of fs.readdirSync(shots)) if (/^(\d+[a-z]?|rest-\d+|phone)\.png$/.test(f)) fs.unlinkSync(path.join(shots, f)); }; // pictures of an earlier page must not outlive a check that fails

// Screenshots beside the page, and the list of faults: at 1400px, and what only a phone shows.
export async function check(open, html, shots = path.join(path.dirname(html), 'shots'), told = []) { // told: faults that the caller knows already
  wipe(shots); const [d, m] = await Promise.all([open(html, 1400), open(html, 390)]);
  const [bad, phone, plan] = await Promise.all([d.run(inspect, 11), m.run(inspect, 9), d.run(bands)]);
  await m.size(1500); fs.mkdirSync(shots, { recursive: true });
  const snap = async (q, name, clip) => fs.writeFileSync(path.join(shots, name), Buffer.from((await q.cmd('Page.captureScreenshot', { clip })).data, 'base64'));
  await d.cmd('Page.bringToFront'); for (const p of plan) { // one window per band: in a window as tall as a long page, Chrome leaves out some crayon shapes
    let b = p; for (let i = 0; i < 2; i++) { await d.size(Math.ceil(b.height) + 1); b = (await d.run(bands)).find(q => q.name === p.name) || b; } // a page that measures itself by the window moves
    await d.run(y => { scrollTo({ top: y, behavior: 'instant' }); return new Promise(ok => { requestAnimationFrame(() => requestAnimationFrame(() => ok())); setTimeout(ok, 1000); }); }, b.y); await snap(d, `${p.name}.png`, { x: 0, y: b.y, width: 1400, height: b.height, scale: 1 }); }
  await snap(m, 'phone.png');
  const list = [...[...d.errors].slice(0, 5).map(e => `page error: ${e.slice(0, 200)}`), ...told, ...bad.filter(b => !told.length || !/ is still a (tag|script): /.test(b)), ...phone.filter(p => / texts are under | screen$/.test(p) && !bad.includes(p)).map(p => `phone: ${p}`)];
  console.log(list.length ? list.join('\n') : 'no overlaps, nothing cut off'); console.log(`${html}\n${shots}: ${plan.map(p => p.name).join(' ')} phone (.png)`); return list;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { const html = path.resolve(process.argv[2] || 'index.html'); wipe(path.join(path.dirname(html), 'shots')); try { if (!fs.existsSync(html)) throw Error(`there is no ${html}`); await chrome(open => check(open, html)); } catch (e) { console.log(`not checked: ${e.message}`); process.exitCode ||= 1; } }
