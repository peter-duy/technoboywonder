#!/usr/bin/env node
/* public-christmas-games — tools/browser-check.mjs
   The acceptance checks that need a real browser. OPTIONAL: the app has no dependencies and neither do the suites
   in docs/. This one script needs Playwright and a Chromium-family browser:

     npm i --no-save playwright          once (then "npx playwright install chromium", or use an installed Chrome/Edge)
     node tools/browser-check.mjs        everything, about ten minutes
     node tools/browser-check.mjs --quick             one short night instead of five
     node tools/browser-check.mjs --only photos,teams blank | photos | limits | teams | midshow | storage | nights | level
     node tools/browser-check.mjs --shots some/folder also saves screenshots there

   Run it in the ASSEMBLED clone: this repository plus the retained media that tools/assemble.mjs brings in.
   It serves this folder itself on a local port under /public-christmas-games/ (the way GitHub Pages will),
   drives the real controls of the page, and talks to nothing but that local server. This build has one voice, the
   recorded narrator, and nothing that makes speech from text: the browser's own text-to-speech is replaced by a
   tripwire that records any attempt to reach it, and every scenario must end with that record empty.
   The players' names used here are made up. */
import http from 'node:http';
import zlib from 'node:zlib';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);
const opt = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : null; };
const ONLY = opt('only')?.split(',') ?? null;
const SHOTS = opt('shots') ? resolve(opt('shots')) : null;
const SPEED = Number(opt('speed') ?? 20);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ------------------------------ what is here ------------------------------ */
if (!existsSync(join(ROOT, 'src', 'main.js'))) { console.error('src/main.js is missing: compile first (npx -p typescript tsc -p tsconfig.json).'); process.exit(2); }
if (!existsSync(join(ROOT, 'assets', 'opening.png')) || !existsSync(join(ROOT, 'assets', 'audio', 'OPEN-01.mp3'))) {
  console.error('The media is not here. This check runs in the assembled clone:\n  node tools/assemble.mjs <path to a checkout of the original>\nthen run it again.');
  process.exit(2);
}
let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  try { ({ chromium } = await import(pathToFileURL(join(process.env.PLAYWRIGHT_DIR ?? '', 'index.mjs')).href)); } catch {
    console.error('Playwright is not installed. It is only needed for this optional check:\n  npm i --no-save playwright\n(or set PLAYWRIGHT_DIR to an installed copy). The suites in docs/ need nothing.');
    process.exit(2);
  }
}

/* ------------------------------ a local server for this folder ------------------------------ */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const PREFIX = '/public-christmas-games/';
const served = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let status = 404; let body = 'Not found';
  const headers = { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' };
  if (req.method === 'GET' && url.pathname.startsWith(PREFIX)) {
    const rel = decodeURIComponent(url.pathname.slice(PREFIX.length)) || 'index.html';
    const file = normalize(join(ROOT, rel));
    if ((file === ROOT || file.startsWith(ROOT + sep)) && !rel.split('/').some((p) => p.startsWith('.') || p === 'node_modules')) {
      try { const s = await stat(file); if (s.isFile()) { body = await readFile(file); status = 200; headers['Content-Type'] = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'; } } catch { /* 404 */ }
    }
  }
  served.push({ method: req.method, path: url.pathname, status });
  res.writeHead(status, headers); res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const BASE = `${ORIGIN}${PREFIX}`;

/* ------------------------------ test pictures, made here ------------------------------ */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(w, h, at) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { const row = y * (w * 4 + 1); for (let x = 0; x < w; x++) { const [r, g, b, a = 255] = at(x, y); raw.set([r, g, b, a], row + 1 + x * 4); } }
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
const RED = [220, 30, 40], GREEN = [30, 170, 70], BLUE = [40, 80, 220], YELLOW = [240, 220, 20], MAGENTA = [210, 30, 200], CYAN = [20, 200, 210];
const bands = (v, n, c) => c[Math.min(2, Math.floor((v / n) * 3))];
const PICS = {
  portrait: { name: 'portrait.png', mimeType: 'image/png', buffer: png(900, 1600, (_x, y) => bands(y, 1600, [RED, GREEN, BLUE])) },
  landscape: { name: 'landscape.png', mimeType: 'image/png', buffer: png(1600, 900, (x) => bands(x, 1600, [YELLOW, MAGENTA, CYAN])) },
  cutout: { name: 'cutout.png', mimeType: 'image/png', buffer: png(400, 400, (x, y) => ((x - 200) ** 2 + (y - 200) ** 2 < 150 ** 2 ? [...RED, 255] : [0, 0, 0, 0])) },
  notAPicture: { name: 'holiday.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is not a picture') },
  textFile: { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
};
const FACE_COLOURS = [RED, GREEN, BLUE, YELLOW, MAGENTA, CYAN, [240, 130, 20], [120, 60, 200], [20, 120, 120], [200, 200, 200], [90, 90, 90], [150, 100, 60]];
const face = (i) => ({ name: `face-${i + 1}.png`, mimeType: 'image/png', buffer: png(240, 300, (x, y) => ((x - 120) ** 2 + (y - 120) ** 2 < 70 ** 2 ? [245, 205, 165] : FACE_COLOURS[i % 12])) });
/** A sideways camera photo: the pixels lie on their side and the file says "turn me a quarter turn" (EXIF orientation 6). Upright it is yellow at the top, cyan at the bottom. */
async function sidewaysJpeg(page) {
  const b64 = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d');
    // Shown a quarter turn clockwise, as the file asks, the left edge of these pixels is the top of the picture:
    // yellow, magenta, cyan then run top to bottom. Shown as stored they would run left to right.
    ['rgb(240,220,20)', 'rgb(210,30,200)', 'rgb(20,200,210)'].forEach((col, i) => { g.fillStyle = col; g.fillRect(Math.round((i * 1600) / 3), 0, 534, 900); });
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); const bytes = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s);
  });
  const jpg = Buffer.from(b64, 'base64');
  const exif = Buffer.from([0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
  return { name: 'sideways.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([jpg.subarray(0, 2), exif, jpg.subarray(2)]) };
}
const near = (px, colour, tol = 60) => px && px.every((v, i) => Math.abs(v - colour[i]) <= tol);

/* ------------------------------ results ------------------------------ */
let passed = 0; const failures = []; let section = '';
const head = (name) => { section = name; console.log(`\n${name}`); };
const check = (ok, what, detail = '') => { if (ok) { passed++; console.log(`  PASS  ${what}`); } else { failures.push(`${section} / ${what}${detail ? `: ${detail}` : ''}`); console.log(`  FAIL  ${what}${detail ? `\n        ${detail}` : ''}`); } return ok; };
const note = (text) => console.log(`        ${text}`);

/* ------------------------------ the page ------------------------------ */
let browser = null;
async function launch() {
  const args = ['--autoplay-policy=no-user-gesture-required', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--disable-default-apps'];
  for (const channel of [undefined, 'chrome', 'msedge']) { try { return await chromium.launch({ headless: true, args, ...(channel ? { channel } : {}) }); } catch { /* try the next browser */ } }
  console.error('No Chromium-family browser could be started. Run: npx playwright install chromium'); process.exit(2);
}
/** A fresh browser profile on the app. Returns the page and what it asked the network for. */
/** The three globals a browser keeps its text-to-speech under, and the method that lists its voices, put together from pieces (docs/verify-public.mjs scans every file for them). */
const TTS_NAMES = [['speech', 'Synthesis'], ['Speech', 'Synthesis', 'Utterance'], ['webkit', 'Speech', 'Synthesis'], ['get', 'Voices']].map((w) => w.join(''));
/** Nothing reached for the device's text-to-speech on this page: not a read of its name, not a word handed to it. */
const silentDevice = async (page, label) => { const r = await page.evaluate(() => window.__tts); check(r.touched.length === 0 && r.said.length === 0, `${label}: the device's text-to-speech was never reached for (tripwire: ${r.touched.length} touches, ${r.said.length} lines)`, JSON.stringify(r).slice(0, 300)); };
const LISTED_CLIPS = new Set(JSON.parse(await readFile(join(ROOT, 'assets', 'audio', 'manifest.json'), 'utf8')).clips.map((c) => c.toLowerCase().replace(/\.mp3$/, '')));
async function open({ width = 1920, height = 1080, speed = SPEED, init = null } = {}) {
  browser ??= await launch();
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const log = { requests: [], errors: [], from: served.length };
  ctx.on('request', (r) => log.requests.push({ url: r.url(), method: r.method() }));
  page.on('pageerror', (e) => log.errors.push(`page error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon/.test(m.text())) log.errors.push(`console: ${m.text()}`); });
  await page.addInitScript((names) => {
    // The tripwire. The browser's text-to-speech is swapped for one that works and keeps a record: every time the page
    // so much as reads one of its names it is in __tts.touched, and anything handed to it to say is in __tts.said.
    // (The names arrive as an argument, put together from pieces, so this file never spells them out.)
    const record = { touched: [], said: [] }; window.__tts = record;
    const synth = { speaking: false, pending: false, paused: false, [names[3]]: () => [{ voiceURI: 'tripwire', name: 'Tripwire', lang: 'en-US', localService: true, default: true }], addEventListener() {}, removeEventListener() {}, resume() {}, pause() {}, cancel() { this.speaking = false; },
      speak(u) { record.said.push(String(u && u.text)); this.speaking = true; setTimeout(() => u.onstart && u.onstart({}), 2); setTimeout(() => { this.speaking = false; u.onend && u.onend({}); }, 12); } };
    const Utterance = function (text) { this.text = text; this.rate = 1; this.pitch = 1; this.volume = 1; this.lang = ''; this.voice = null; };
    for (const [name, value] of [[names[0], synth], [names[1], Utterance], [names[2], synth]]) Object.defineProperty(window, name, { configurable: true, get() { record.touched.push(name); return value; } });
    // Recorded clips are really fetched (so a missing file shows up as a 404) but play as a blink of silence, so a night takes a minute.
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) AC.prototype.decodeAudioData = function (_raw, ok) { const b = this.createBuffer(1, 2205, 44100); if (ok) ok(b); return Promise.resolve(b); };
  }, TTS_NAMES);
  if (init) await page.addInitScript(init);
  const load = async () => { await page.goto(`${BASE}?speed=${speed}`); await page.waitForFunction(() => !!window.__npg); await page.evaluate(() => document.getElementById('ciSkip')?.click()); };
  await load();
  return { ctx, page, log, load, state: () => page.evaluate(() => window.__npg.state()), close: () => ctx.close() };
}
const tap = (page, rx, within = 'body') => page.evaluate(({ src, flags, within }) => {
  const re = new RegExp(src, flags); const root = document.querySelector(within) || document.body;
  const b = [...root.querySelectorAll('button')].find((x) => !x.disabled && !x.hidden && x.getClientRects().length > 0 && re.test((x.textContent || '').trim()));
  if (!b) return false; b.click(); return true;
}, { src: rx.source, flags: rx.flags, within });
async function hold(page, selector, ms = 1500) {
  const el = await page.$(selector); if (!el) return false; await el.scrollIntoViewIfNeeded(); const box = await el.boundingBox(); if (!box) return false;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await sleep(ms); await page.mouse.up(); return true;
}
const holdText = async (page, rx, ms = 1500) => { const id = await page.evaluate(({ src }) => { const b = [...document.querySelectorAll('button')].find((x) => !x.disabled && !x.hidden && x.getClientRects().length > 0 && new RegExp(src).test((x.textContent || '').trim())); if (!b) return null; b.dataset.hold = 'me'; return true; }, { src: rx.source }); if (!id) return false; const ok = await hold(page, 'button[data-hold="me"]', ms); await page.evaluate(() => document.querySelectorAll('button[data-hold="me"]').forEach((b) => delete b.dataset.hold)); return ok; };
async function waitFor(page, fn, arg, what, timeout = 30000) {
  try { await page.waitForFunction(fn, arg, { timeout, polling: 50 }); } catch {
    const at = await page.evaluate(() => ({ phase: window.__npg.state().phase, busy: window.__npg.view.busy, step: window.__npg.view.setupStep, caption: document.getElementById('captionText')?.textContent }));
    throw new Error(`timed out waiting for ${what}: ${JSON.stringify(at)}`);
  }
}
const choose = async (page, selector, file) => { const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click(selector)]); await chooser.setFiles(file); };
/** Where a photo is chosen on this screen: the "Add a photo" button under the name, or the camera badge on the scanner card when the screen is too short for that row. */
const photoControl = (page) => page.evaluate(() => (document.getElementById('photoBtn').getClientRects().length > 0 ? '#photoBtn' : '#scanPick'));
async function startShow(page) { await tap(page, /^Start the show$/); await waitFor(page, () => window.__npg.state().phase === 'PLAYER_SETUP', null, 'the entry screen'); }
/** Type a name, choose a photo if one is given, press Scan, and wait for the player to be in the lineup. */
async function addPlayer(page, name, photo = null) {
  await waitFor(page, () => window.__npg.state().phase === 'PLAYER_SETUP' && window.__npg.view.setupStep === 'idle' && !window.__npg.state().setup.pending, null, `the scanner to be free for ${name}`);
  const before = await page.evaluate(() => window.__npg.state().players.length);
  await page.fill('#nameInput', name);
  if (photo) { await choose(page, await photoControl(page), photo); await waitFor(page, () => !window.__npg.view.photoBusy && window.__npg.photos().includes('draft'), null, `the photo preview for ${name}`); }
  await page.click('#scanBtn');
  await waitFor(page, (n) => window.__npg.state().players.length === n + 1 && window.__npg.view.setupStep === 'idle', before, `${name} to join`);
}
/** Read a stored photo back out of this browser's own store and sample a few pixels of it. */
const readPhoto = (page, key) => page.evaluate(async (key) => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('public-christmas-games'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  if (!db.objectStoreNames.contains('assets')) { db.close(); return null; }
  const blob = await new Promise((res, rej) => { const r = db.transaction('assets').objectStore('assets').get(key); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  db.close(); if (!blob) return null;
  const bmp = await createImageBitmap(blob); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0);
  const at = (fx, fy) => [...g.getImageData(Math.floor(fx * (c.width - 1)), Math.floor(fy * (c.height - 1)), 1, 1).data];
  return { width: bmp.width, height: bmp.height, type: blob.type, bytes: blob.size, top: at(0.5, 0.04).slice(0, 3), bottom: at(0.5, 0.96).slice(0, 3), left: at(0.04, 0.5).slice(0, 3), right: at(0.96, 0.5).slice(0, 3), centre: at(0.5, 0.5).slice(0, 3), corner: at(0.02, 0.02) };
}, key);
const idbKeys = (page) => page.evaluate(async () => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('public-christmas-games'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  if (!db.objectStoreNames.contains('assets')) { db.close(); return []; }
  const keys = await new Promise((res, rej) => { const r = db.transaction('assets').objectStore('assets').getAllKeys(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  db.close(); return keys.map(String);
});
const lsKeys = (page) => page.evaluate(() => Object.keys(localStorage));
/** Does anything stick out of the window, do two lineup cards overlap, is a name cut short? */
const layout = (page) => page.evaluate(() => {
  const W = window.innerWidth, H = window.innerHeight; const out = []; const cut = [];
  const doc = document.documentElement; if (doc.scrollWidth > W + 1 || doc.scrollHeight > H + 1) out.push(`the page scrolls: ${doc.scrollWidth}x${doc.scrollHeight} in ${W}x${H}`);
  const seen = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  for (const el of document.querySelectorAll('.pchip, .btn, .entry, .scanner, .captions p, .pill, .team, .lineup, .entry__note, .entry__photo, .tile, .gbox, .hero, .brow, .bigplate, .choice')) {
    if (!seen(el) || el.closest('[hidden]') || el.closest('.fly-layer') || el.classList.contains('is-arriving')) continue;
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
    if (r.left < -1.5 || r.top < -1.5 || r.right > W + 1.5 || r.bottom > H + 1.5) out.push(`${String(el.className).split(' ').slice(0, 2).join('.')}${el.id ? `#${el.id}` : ''} is outside the window at ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const cards = [...document.querySelectorAll('#lineup .pchip')].filter(seen).map((c) => c.querySelector('.pchip__face').getBoundingClientRect());
  for (let i = 0; i + 1 < cards.length; i++) if (Math.abs(cards[i].top - cards[i + 1].top) < cards[i].height / 2 && cards[i].right > cards[i + 1].left + 1.5) out.push(`lineup cards ${i + 1} and ${i + 2} overlap by ${Math.round(cards[i].right - cards[i + 1].left)}px`);
  for (const n of document.querySelectorAll('.pchip__name')) if (seen(n) && n.scrollWidth > n.clientWidth + 1.5) cut.push(n.textContent);
  return { out, cut };
});
const shot = async (page, name) => { if (!SHOTS) return; await mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, `${name}.png`) }); };
/** What the page asked for: this server only, GET only, nothing missing. */
function networkChecks(t, label) {
  const away = t.log.requests.filter((r) => !r.url.startsWith(ORIGIN) && !/^(blob|data):/.test(r.url));
  check(away.length === 0, `${label}: every request stayed on the app's own address`, away.slice(0, 3).map((r) => r.url).join(' '));
  const writes = t.log.requests.filter((r) => r.method !== 'GET');
  check(writes.length === 0, `${label}: nothing was sent anywhere (GET requests only, ${t.log.requests.length} of them)`, writes.slice(0, 3).map((r) => `${r.method} ${r.url}`).join(' '));
  const missing = served.slice(t.log.from).filter((r) => r.status !== 200);
  check(missing.length === 0, `${label}: every file the app asked for exists`, [...new Set(missing.map((r) => `${r.status} ${r.path}`))].slice(0, 5).join(' '));
  check(t.log.errors.length === 0, `${label}: no errors on the page`, t.log.errors.slice(0, 3).join(' | '));
}

/* ------------------------------ a host that plays the night ------------------------------ */
const snap = (page) => page.evaluate(() => {
  const n = window.__npg; const s = n.state(); const r = n.currentRound(); const sb = n.scoreboard();
  const teamOf = (id) => s.players.find((p) => p.id === id)?.teamId ?? null;
  const p = r?.play ?? null;
  return { phase: s.phase, busy: n.view.busy, pause: !!s.pause, draft: s.draft.status, gv: n.gv.step, pick: !!n.gv.pick, finale: n.gv.finale, score: { A: sb.A, B: sb.B },
    round: r ? { index: r.index, type: r.gameType, play: p, sale: !!r.sale } : null, turnTeam: p && (p.kind === 'SNIPER' || p.kind === 'PONG') ? teamOf(p.order[p.cur]) : p && p.kind === 'MIC' ? teamOf(p.order[p.turn]) : null,
    interlude: s.interlude, swap: s.interlude ? s.swapWindows.find((w) => w.afterRoundIndex === s.interlude.afterRoundIndex) ?? null : null, offer: r ? s.sellOffers.find((o) => o.roundId === r.id) ?? null : null, tiebreak: s.tiebreak,
    sig: JSON.stringify([s.phase, s.session.currentRoundIndex, p?.n ?? -1, p?.stage ?? '', p?.done ?? '', n.gv.step, !!n.gv.pick, s.scoreEvents.length, s.interlude?.index ?? -1, s.swapWindows.length, s.swapWindows.at(-1)?.status ?? '', s.sellOffers.length, s.sellOffers.at(-1)?.status ?? '', s.tiebreak?.status ?? '', n.gv.finale, s.draft.status, s.coldOpen.step, r?.rulesStartedAt ?? 0]) };
});
const clickAny = (page, selector, rnd) => page.evaluate(({ selector, r }) => { const all = [...document.querySelectorAll(selector)].filter((b) => !b.disabled && !b.hidden && b.getClientRects().length > 0); if (!all.length) return false; all[Math.floor(r * all.length)].click(); return true; }, { selector, r: rnd });
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The rulings a host could make, chosen by dice. A scenario can replace any of them. */
const dice = (rnd) => ({
  rps: () => { const x = rnd(); return x < 0.12 ? 'tie' : x < 0.56 ? 'left' : 'right'; },
  cupMatch: () => rnd() < 0.7,
  sniper: () => { const x = rnd(); return x < 0.45 ? 'Hit' : x < 0.88 ? 'Miss' : 'Fault'; },
  ttt: () => { const x = rnd(); return x < 0.2 ? /^Draw/ : x < 0.6 ? /^Santa wins/ : /^Grinch wins/; },
  pong: () => Math.floor(rnd() * 4),
  hands: () => [Math.floor(rnd() * 9), Math.floor(rnd() * 9)],
  wrap: () => { const x = rnd(); return x < 0.2 ? /^Tie/ : x < 0.6 ? /^Santa wins/ : /^Grinch wins/; },
  mic: () => { const x = rnd(); return x < 0.5 ? /^Correct$/ : x < 0.8 ? /^No song: steal$/ : /^Too slow: steal$/; },
  sell: (index) => (index % 3 === 1 ? 'ACCEPT' : 'REFUSE'),
  sudden: () => (rnd() < 0.5 ? /^Santa wins$/ : /^Grinch wins$/),
});
/** Play from wherever the show stands until `until` says stop, or to the winners' podium. Every move is a tap on a real control. */
async function playNight(page, { seed = 7, policy = {}, until = null, onScreen = null, stuckMs = 40000 } = {}) {
  const rnd = mulberry(seed); const rule = { ...dice(rnd), ...policy };
  let lastSig = '', lastMove = Date.now(), last = { what: '', at: 0 }, screen = '';
  const ruling = async (what, fn) => { const need = what === last.what ? 680 : 190; const wait = need - (Date.now() - last.at); if (wait > 0) await sleep(wait); const ok = await fn(); if (ok) last = { what, at: Date.now() }; return ok; };
  for (;;) {
    const s = await snap(page);
    if (s.sig !== lastSig) { lastSig = s.sig; lastMove = Date.now(); }
    if (Date.now() - lastMove > stuckMs) { await shot(page, 'stuck'); throw new Error(`the show did not move for ${stuckMs / 1000} s at ${s.phase}/${s.gv}, busy=${s.busy}, game=${s.round?.type} ${JSON.stringify(s.round?.play)?.slice(0, 200)}`); }
    if (until && (await until(s))) return 'stopped';
    const key = s.phase === 'ROUND_PLAY' && s.round ? `game ${s.round.index + 1} ${s.round.type}${s.pick ? ' pick' : ''}` : s.phase === 'INTERLUDE' ? (s.swap ? 'swap' : 'leaderboard') : s.phase === 'ROUND_INTRO' ? (s.gv === 'sell' ? 'sell offer' : 'rules') : s.phase === 'FINALE' ? `finale ${s.finale}` : s.phase;
    if (onScreen && key !== screen) { screen = key; await sleep(350); await onScreen(key); }
    if (s.pause) { await tap(page, /^Resume the show$/); await sleep(150); continue; }
    let did = false; const p = s.round?.play;
    switch (s.phase) {
      case 'READY_CHECK': did = await tap(page, /^Start$/); break;
      case 'TEAM_DRAFT': if (s.draft === 'REVEALED' && !s.busy) did = await tap(page, /^Lock teams$/); else did = await tap(page, /^Run the delegation again$/); break;
      case 'HUB': did = await tap(page, /^Start game \d$/); break;
      case 'ROUND_INTRO':
        if (s.gv === 'sell' && s.offer?.status === 'LOBBY') did = await ruling('sell', () => tap(page, rule.sell(s.round.index) === 'ACCEPT' ? /^Sell it$/ : /^No deal$/));
        else did = (await tap(page, /^Begin$/)) || (await tap(page, /^Continue$/));
        break;
      case 'ROUND_PLAY': case 'ROUND_RESULT':
        if (s.gv === 'result') { did = await tap(page, /^(Leaderboard|To the finale)$/); break; }
        if (!p) break;
        if (p.done) { did = await tap(page, /^Show the result$/); break; }
        if (p.kind === 'RPS') { const x = rule.rps(s); did = await ruling(x, () => clickAny(page, x === 'tie' ? '#primary' : x === 'left' ? '#dockLeft .btn' : '#dockRight .btn', 0)); }
        else if (p.kind === 'CUP') {
          if (p.turn === null) did = await ruling('order', () => tap(page, rnd() < 0.5 ? /^Go first$/ : /^Go second$/));
          else if (s.pick) did = await ruling('credit', async () => (rnd() < 0.3 ? tap(page, /^Team call$/) : clickAny(page, '#pickA button.pchip, #pickB button.pchip', rnd())));
          else if (await tap(page, /^(Who called it\?|Open the boxes)$/)) did = true;
          else if (p.picks.length < 2 && !['g3.reveal', 'g3.match', 'g3.miss', 'g3.one'].includes(s.busy)) {
            // The host-bot can see the answer, so it can find a pair or miss one on purpose: both paths get played.
            const closed = p.owner.map((o, i) => (o === null && !p.picks.includes(i) ? i : -1)).filter((i) => i >= 0);
            let box = closed[Math.floor(rnd() * closed.length)];
            if (p.picks.length === 1) { const twin = closed.find((i) => p.secret[i] === p.secret[p.picks[0]]); const other = closed.find((i) => p.secret[i] !== p.secret[p.picks[0]]); box = rule.cupMatch(s) || other === undefined ? twin : other; }
            did = await ruling(`box${box}`, () => page.evaluate((i) => { const b = document.querySelectorAll('.vault .gbox')[i]; if (!b || b.disabled) return false; b.click(); return true; }, box));
          }
        } else if (p.kind === 'SNIPER') { const x = rule.sniper(s); did = await ruling(x, () => tap(page, new RegExp(`^${x}$`))); }
        else if (p.kind === 'TTT') did = await ruling('ttt', () => tap(page, rule.ttt(s)));
        else if (p.kind === 'PONG') { const z = rule.pong(s); did = await ruling(`zone${z}`, () => tap(page, [/^Off: 0$/, /^1 point$/, /^2 points$/, /^3 points$/][z])); }
        else if (p.kind === 'HANDS') {
          if (p.stage === 'READY') did = await ruling('go', () => tap(page, /^Start 15 seconds$/));
          else if (p.stage === 'RUN') did = await ruling('time', () => tap(page, /^(Time now|Leg over)$/));
          else { const [a, b] = rule.hands(s); await page.evaluate((v) => { for (const [id, x] of Object.entries(v)) { const el = document.getElementById(id); if (el) { el.value = String(x); el.dispatchEvent(new Event('input', { bubbles: true })); } } }, { bowlA: a, bowlB: b }); did = await ruling('count', () => tap(page, /^Lock the count$/)); }
        } else if (p.kind === 'WRAP') {
          if (p.stage === 'PICK') { if (!s.pick) did = await tap(page, /^Choose the gifts$/); else if (await tap(page, /^Start 2:00$/)) did = true; else did = await ruling(`gift${p.model.A ? 'B' : 'A'}`, () => clickAny(page, p.model.A ? '#pickB button.pchip' : '#pickA button.pchip', rnd())); }
          else if (p.stage === 'RUN') did = await ruling('judge', () => tap(page, /^(Stop: judge now|Judge now)$/));
          else did = await ruling('verdict', () => tap(page, rule.wrap(s)));
        } else if (p.kind === 'MIC') {
          if (p.stage === 'READY') did = await ruling('word', () => tap(page, /^Show the word$/));
          else if (p.stage === 'SING') did = await ruling('sing', () => tap(page, rule.mic(s)));
          else if (!s.pick) did = await tap(page, /^Rule the steal$/);
          else { const x = rnd(); did = await ruling('steal', async () => (x < 0.4 ? clickAny(page, '#pickA button.pchip, #pickB button.pchip', rnd()) : x < 0.7 ? tap(page, /^Team steal$/) : tap(page, /^No steal$/))); }
        }
        break;
      case 'INTERLUDE':
        if (!s.interlude) break;
        if (s.interlude.steps[s.interlude.index] !== 'SWAP') { did = await tap(page, /^(To the swap|On to game \d|Next)$/); break; }
        if (!s.swap) break;
        if (s.swap.status !== 'HUDDLE') { did = await tap(page, /^Next$/); break; }
        if (await tap(page, /^(Make the swap|North Pole chooses)$/)) { did = true; break; }
        for (const t of ['A', 'B']) if (!s.swap.nominations[t]) { did = (await clickAny(page, `#pick${t} button.pchip`, rnd())) || did; await sleep(120); }
        break;
      case 'FINALE':
        if (s.finale === 'podium' && !s.busy) return 'podium';
        if (s.tiebreak && s.tiebreak.status !== 'DECIDED') {
          if (s.tiebreak.status === 'LIVE') did = await ruling('sudden', () => tap(page, rule.sudden(s)));
          else if (await tap(page, /^Show the word$/)) did = true;
          else for (const t of ['A', 'B']) if (!s.tiebreak.singers[t]) { did = (await clickAny(page, `#pick${t} button.pchip`, rnd())) || did; await sleep(120); }
        } else did = (await tap(page, /^Sudden death$/)) || (await tap(page, /^Crown the winners$/));
        break;
      default: break;
    }
    await sleep(did ? 60 : 90);
  }
}
const NAMES = ['Zorblat', 'Quimbix', 'Vexleyo', 'Wumpuss', 'Xanthor', 'Yggdrix', 'Brolgaz', 'Crumhox', 'Dweezle', 'Fjordik', 'Glimbor', 'Hraxxon'];
const hasName = (text, names = NAMES) => names.some((n) => String(text).toLowerCase().includes(n.toLowerCase()));
/** The Sound tab of the host menu: its tiles and its buttons. */
async function soundTab(page) {
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu');
  await page.click('.menu__tabs .tab[data-tab="sound"]'); await sleep(150);
  const seen = await page.evaluate(() => ({ tiles: [...document.querySelectorAll('#menuBody .tile h3')].map((x) => x.textContent.trim()), buttons: [...document.querySelectorAll('#menuBody button')].map((x) => x.textContent.trim()), text: document.getElementById('menuBody').textContent }));
  await tap(page, /^Test$/, '#menuBody'); await sleep(400);
  const test = await page.evaluate(() => window.__npg.voicedLog.at(-1));
  await page.click('#menuClose'); return { ...seen, test };
}
const lineupOf = async (page, count, photos = true) => { for (let i = 0; i < count; i++) await addPlayer(page, NAMES[i], photos && i % 3 !== 2 ? face(i) : null); };

/* ============================== the scenarios ============================== */
const scenarios = {};

scenarios.blank = async () => {
  head('1. First load: nobody is in the app');
  const t = await open(); const { page } = t;
  const first = await page.evaluate(() => ({ phase: window.__npg.state().phase, players: window.__npg.state().players.length, cards: document.querySelectorAll('.pchip').length, pictures: [...document.querySelectorAll('img')].map((i) => i.getAttribute('src')).filter((s) => s && !/^assets\/(opening\.png|backdrops\/backdrop-0\d\.webp)$/.test(s)) }));
  check(first.phase === 'START' && first.players === 0, 'the show opens on the start screen with zero players', JSON.stringify(first));
  check(first.cards === 0 && first.pictures.length === 0, 'no player card and no picture of a person anywhere on the page', JSON.stringify(first));
  check((await idbKeys(page)).length === 0, 'the photo store of this browser is empty');
  check((await lsKeys(page)).every((k) => k.startsWith('public-christmas-games:')), 'everything saved in this browser is under the app\'s own name', (await lsKeys(page)).join());
  await startShow(page);
  const setup = await page.evaluate(() => ({ players: window.__npg.state().players.length, lineupHidden: document.getElementById('lineup').hidden, note: document.getElementById('entryNote').textContent, name: document.getElementById('nameInput').value, label: document.getElementById('entryLabel').textContent }));
  check(setup.players === 0 && setup.lineupHidden && setup.name === '' && /^0 of 12 players/.test(setup.note), 'the entry screen is blank: an empty name field and "0 of 12 players"', JSON.stringify(setup));
  await sleep(600); await shot(page, 'blank-setup');
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu'); await page.click('.menu__tabs .tab[data-tab="players"]');
  const menu = await page.evaluate(() => document.getElementById('menuBody').textContent);
  check(/Players: 0 of 12/.test(menu) && /Nobody yet/.test(menu) && /never uploaded/.test(menu), 'host menu, Players: nobody yet, and it says photos are never uploaded', menu.slice(0, 160));
  await page.click('#menuClose');
  check(!(await tap(page, /^Lineup done/)), 'with nobody in the lineup there is no "Lineup done"');
  networkChecks(t, 'first load'); await t.close();
};

scenarios.photos = async () => {
  head('2. Names and photos: square crop, kept on this device, back after a refresh, removed and reset');
  const t = await open(); const { page } = t; await startShow(page);
  const pid = (name) => page.evaluate((n) => window.__npg.state().players.find((p) => p.nickname === n)?.id ?? null, name);
  const cardHasPicture = (id) => page.evaluate((id) => { const c = document.querySelector(`#lineup .pchip[data-player="${id}"] .pchip__face`); const img = c?.querySelector('img'); return Boolean(c?.classList.contains('has-pic') && img && img.naturalWidth === img.naturalHeight && img.naturalWidth > 0 && img.src.startsWith('blob:')); }, id);
  // A portrait photo: preview first, square, then into the lineup.
  await page.fill('#nameInput', 'port rait'); await choose(page, '#photoBtn', PICS.portrait);
  await waitFor(page, () => !window.__npg.view.photoBusy && window.__npg.photos().includes('draft'), null, 'the preview');
  const preview = await page.evaluate(() => { const img = document.querySelector('.scanner img'); const r = img?.getBoundingClientRect(); return img ? { w: img.naturalWidth, h: img.naturalHeight, shownSquare: Math.abs(r.width - r.height) < 2, blob: img.src.startsWith('blob:') } : null; });
  check(preview && preview.w === 640 && preview.h === 640 && preview.shownSquare && preview.blob, 'a portrait photo previews as a 640 x 640 square before anyone joins', JSON.stringify(preview));
  check((await idbKeys(page)).length === 0, 'a photo that is only being previewed is not stored yet');
  await sleep(600); await shot(page, 'photo-preview');
  // Slide the crop to the top of the picture and back to the middle.
  const previewPixel = () => page.evaluate(async () => { const img = document.querySelector('.scanner img'); const b = await createImageBitmap(await (await fetch(img.src)).blob()); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0); return [...g.getImageData(320, 320, 1, 1).data.slice(0, 3)]; });
  check(near(await previewPixel(), GREEN), 'the crop starts on the middle of the picture');
  await page.click('#cropBack'); await sleep(250); await page.click('#cropBack'); await sleep(350);
  check(near(await previewPixel(), RED), 'the crop arrows slide the square along the picture (now on its top)');
  await page.click('#cropFwd'); await sleep(250); await page.click('#cropFwd'); await sleep(350);
  check(near(await previewPixel(), GREEN), 'and back to the middle');
  await page.click('#scanBtn'); await waitFor(page, () => window.__npg.state().players.length === 1 && window.__npg.view.setupStep === 'idle', null, 'the first player to join');
  await addPlayer(page, 'Lando', PICS.landscape);
  await addPlayer(page, 'Sidney', await sidewaysJpeg(page));
  await addPlayer(page, 'Cut Out', PICS.cutout);
  await addPlayer(page, 'no photo pat');
  const ids = { port: await pid('Port Rait'), land: await pid('Lando'), side: await pid('Sidney'), cut: await pid('Cut Out'), pat: await pid('No Photo Pat') };
  check(Object.values(ids).every(Boolean), 'five players joined, names tidied ("port rait" is shown as "Port Rait")', JSON.stringify(await page.evaluate(() => window.__npg.state().players.map((p) => p.nickname))));
  await sleep(500);
  const a = await readPhoto(page, `photo:${ids.port}`), b = await readPhoto(page, `photo:${ids.land}`), c = await readPhoto(page, `photo:${ids.side}`), d = await readPhoto(page, `photo:${ids.cut}`);
  check(a && a.width === 640 && a.height === 640 && near(a.top, RED) && near(a.centre, GREEN) && near(a.bottom, BLUE), 'portrait photo: stored as a 640 square, cropped from the middle, not stretched', JSON.stringify(a));
  check(b && b.width === 640 && b.height === 640 && near(b.left, YELLOW) && near(b.centre, MAGENTA) && near(b.right, CYAN), 'landscape photo: stored as a 640 square, cropped from the middle, not stretched', JSON.stringify(b));
  check(c && c.width === 640 && c.height === 640 && near(c.top, YELLOW) && near(c.centre, MAGENTA) && near(c.bottom, CYAN), 'a sideways camera photo (EXIF orientation) is stored upright', JSON.stringify(c));
  check(d && d.corner[3] === 255 && d.corner.slice(0, 3).some((v) => v > 20), 'a cut-out with see-through corners gets a solid background, not black', JSON.stringify(d?.corner));
  check([a, b, c, d].every((x) => x && /^image\/(webp|jpeg)$/.test(x.type) && x.bytes < 400_000), 'photos are re-encoded small (WebP or JPEG, under 400 KB each)', [a, b, c, d].map((x) => `${x?.type} ${x?.bytes}`).join(', '));
  check((await idbKeys(page)).sort().join() === [ids.port, ids.land, ids.side, ids.cut].map((x) => `photo:${x}`).sort().join(), 'the photo store holds exactly the four photos, keyed by player');
  const saved = await page.evaluate(() => Object.values(localStorage).join(''));
  check(!/data:image|blob:/.test(saved), 'the saved show holds names and photo keys, never picture data');
  check((await cardHasPicture(ids.port)) && (await cardHasPicture(ids.land)) && !(await cardHasPicture(ids.pat)), 'lineup cards show the photos; the player without one shows initials');
  check((await page.evaluate((id) => document.querySelector(`#lineup .pchip[data-player="${id}"] .pchip__mono`)?.textContent, ids.pat)) === 'NP', 'initials card: "NP" for No Photo Pat');
  await shot(page, 'photo-lineup');
  // Things that are not pictures.
  await page.fill('#nameInput', 'Wrong File'); await choose(page, '#photoBtn', PICS.notAPicture); await sleep(900);
  const bad = await page.evaluate(() => ({ what: document.getElementById('noticeWhat').textContent, hidden: document.getElementById('notice').hidden, draft: window.__npg.photos().includes('draft') }));
  check(!bad.draft && !bad.hidden && /could not be read/i.test(bad.what), 'a file that is not a picture is refused with a clear message', JSON.stringify(bad));
  await choose(page, '#photoBtn', PICS.textFile); await sleep(500);
  check(/not a picture/i.test(await page.evaluate(() => document.getElementById('noticeWhat').textContent)), 'a text file is refused: "That file is not a picture."');
  await page.fill('#nameInput', '');
  // The same name again.
  await page.fill('#nameInput', ' LANDO '); await page.click('#scanBtn');
  await waitFor(page, () => window.__npg.state().setup.pending?.kind === 'ALREADY_IN', null, 'the duplicate to be caught');
  check((await t.state()).players.length === 5, 'the same name typed again ("LANDO") is caught and nobody is added twice');
  await waitFor(page, () => window.__npg.view.setupStep === 'result' && !window.__npg.view.busy, null, 'the duplicate message to finish'); await tap(page, /^Try another name$/);
  await waitFor(page, () => window.__npg.view.setupStep === 'idle', null, 'the scanner to be free again');
  // Refresh: the lineup and the photos come back from this device.
  const before = await page.evaluate(() => window.__npg.state().players.map((p) => `${p.number}:${p.nickname}:${p.avatar.source}`));
  await page.fill('#nameInput', 'Half Typed'); await choose(page, '#photoBtn', face(3)); await waitFor(page, () => window.__npg.photos().includes('draft'), null, 'a preview before the refresh');
  await t.load(); await sleep(700);
  if (await page.evaluate(() => !!window.__npg.state().pause)) await tap(page, /^Resume the show$/);
  await waitFor(page, () => window.__npg.photos().length === 4, null, 'the photos to come back after the refresh');
  const after = await page.evaluate(() => ({ players: window.__npg.state().players.map((p) => `${p.number}:${p.nickname}:${p.avatar.source}`), phase: window.__npg.state().phase, name: document.getElementById('nameInput').value }));
  check(after.phase === 'PLAYER_SETUP' && after.players.join() === before.join(), 'refresh in the middle of entering players: the same five are back, in order', JSON.stringify(after));
  check((await cardHasPicture(ids.port)) && (await cardHasPicture(ids.side)) && (await idbKeys(page)).length === 4, 'their photos are back from this device\'s store, and the half-entered one was not kept');
  // Edit a name and a photo.
  await page.click(`#lineup .pchip[data-player="${ids.pat}"]`); await waitFor(page, () => window.__npg.view.setupStep === 'edit', null, 'edit mode');
  await page.fill('#nameInput', 'patricia'); await choose(page, '#photoBtn', face(5)); await waitFor(page, () => !window.__npg.view.photoBusy && window.__npg.photos().includes('draft'), null, 'the new photo');
  await tap(page, /^Save changes$/); await waitFor(page, () => window.__npg.view.setupStep === 'idle', null, 'the edit to close'); await sleep(400);
  const pat = (await t.state()).players.find((p) => p.id === ids.pat);
  const small = await readPhoto(page, `photo:${ids.pat}`);
  check(pat.nickname === 'Patricia' && pat.avatar.source === 'PHOTO' && small && small.width === 240 && small.height === 240, 'tap a lineup card to edit: a new name and a photo for someone who had none (a small picture stays small: 240 x 240, never blown up)', JSON.stringify([pat, small]));
  await page.click(`#lineup .pchip[data-player="${ids.port}"]`); await waitFor(page, () => window.__npg.view.setupStep === 'edit', null, 'edit mode'); await page.click('#photoClear'); await tap(page, /^Save changes$/); await waitFor(page, () => window.__npg.view.setupStep === 'idle', null, 'the edit to close'); await sleep(400);
  check((await t.state()).players.find((p) => p.id === ids.port).avatar.source === 'INITIALS' && !(await idbKeys(page)).includes(`photo:${ids.port}`), 'removing a player\'s photo deletes it from the device; the card goes back to initials');
  // Remove one player.
  await page.click(`#lineup .pchip[data-player="${ids.land}"]`); await waitFor(page, () => window.__npg.view.setupStep === 'edit', null, 'edit mode'); await tap(page, /^Remove player$/); await sleep(500);
  const left = await t.state();
  check(left.players.length === 4 && !left.players.some((p) => p.id === ids.land) && left.players.map((p) => p.number).join() === '1,2,3,4' && !(await idbKeys(page)).includes(`photo:${ids.land}`), 'remove one player: gone from the lineup, the rest renumbered, their photo deleted from the device');
  // Host menu: rename and change a photo from the Players tab.
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu'); await page.click('.menu__tabs .tab[data-tab="players"]');
  check(/Players: 4 of 12/.test(await page.evaluate(() => document.getElementById('menuBody').textContent)), 'host menu, Players: lists the four, with rename, photo and remove');
  await page.click('#menuClose');
  // Reset everybody.
  await tap(page, /^Reset everybody$/); await sleep(200);
  const dialog = await page.evaluate(() => ({ open: !document.getElementById('confirm').hidden, text: document.getElementById('confirmText').textContent }));
  check(dialog.open && /all 4 players/.test(dialog.text) && /every photo/.test(dialog.text), 'Reset everybody asks first and says what it deletes', dialog.text);
  await page.click('#confirmNo'); check((await t.state()).players.length === 4, '"Keep the lineup" changes nothing');
  await tap(page, /^Reset everybody$/); await sleep(200); await hold(page, '#confirmYes', 1500); await sleep(600);
  const wiped = await page.evaluate(() => ({ players: window.__npg.state().players.length, phase: window.__npg.state().phase, photos: window.__npg.photos().length, cards: document.querySelectorAll('.pchip').length, onPage: /Patricia|Sidney|Cut Out|Port Rait/.test(document.body.innerHTML), stored: Object.entries(localStorage).filter(([k, v]) => /Patricia|Sidney|Cut Out|Port Rait/.test(v)).map(([k]) => k) }));
  check(wiped.players === 0 && wiped.phase === 'PLAYER_SETUP' && wiped.photos === 0 && wiped.cards === 0 && !wiped.onPage, 'Reset everybody (press and hold): an empty lineup, still on the entry screen, no card or name left anywhere in the page', JSON.stringify(wiped));
  check((await idbKeys(page)).length === 0, 'the photo store is empty after the reset');
  check(wiped.stored.length === 0, 'no saved copy on this device still holds a name after the reset', wiped.stored.join());
  await t.load(); await sleep(500); if (await page.evaluate(() => !!window.__npg.state().pause)) await tap(page, /^Resume the show$/);
  check((await t.state()).players.length === 0 && (await idbKeys(page)).length === 0, 'after another refresh it is still blank');
  // Start over from the host menu wipes photos too.
  await addPlayer(page, NAMES[0], face(0)); await addPlayer(page, NAMES[1], face(1));
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu'); await page.click('.menu__tabs .tab[data-tab="show"]'); await tap(page, /^Start over…$/); await sleep(200);
  await hold(page, '#confirmYes', 1500); await waitFor(page, () => window.__npg.state().phase === 'START', null, 'the opening screen');
  check((await t.state()).players.length === 0 && (await idbKeys(page)).length === 0, 'host menu, Start over: back to the opening screen with nobody and no photos');
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu'); await page.click('.menu__tabs .tab[data-tab="show"]');
  check(await holdText(page, /^Hold: delete saved copies$/, 1500), 'host menu, Show: the snapshot Start over keeps can be deleted with "Hold: delete saved copies"'); await sleep(300);
  const kept = await page.evaluate((names) => Object.entries(localStorage).filter(([, v]) => names.some((n) => v.includes(n))).map(([k]) => k), NAMES);
  check(kept.length === 0, 'after that, nothing saved on this device holds a name', kept.join());
  await page.click('#menuClose');
  networkChecks(t, 'names and photos');
  const odd = t.log.requests.filter((r) => r.url.startsWith(ORIGIN)).map((r) => new URL(r.url)).filter((u) => u.hash || (u.search && !/^\?(speed=\d+|v=\d+)$/.test(u.search)));
  check(odd.length === 0, 'no request carried anything in its address beyond the file name (nothing typed or picked can leave that way)', odd.slice(0, 3).map((u) => u.href).join(' '));
  await t.close();
};

scenarios.limits = async () => {
  head('3. Two to twelve players, the thirteenth refused, and the layout at TV and phone sizes');
  const t = await open(); const { page } = t; await startShow(page);
  await addPlayer(page, 'Solo');
  await tap(page, /^Lineup done/); await sleep(500);
  const one = await page.evaluate(() => ({ phase: window.__npg.state().phase, what: document.getElementById('noticeWhat').textContent, cap: document.getElementById('captionText').textContent }));
  check(one.phase === 'PLAYER_SETUP' && /at least two/i.test(one.cap), 'one player cannot start the show: "The Games need at least two contestants."', JSON.stringify(one));
  await page.click('#lineup .pchip'); await waitFor(page, () => window.__npg.view.setupStep === 'edit', null, 'edit mode'); await tap(page, /^Remove player$/); await sleep(300);
  const long = ['Al', 'Maximiliana Featherstone', 'Bo', 'Christopher-James', 'Wren', 'Guadalupe', 'İbrahim', '美咲', 'Zoë', "O'Neill", 'Søren', 'Nguyễn Thị Minh Khai'];
  for (let i = 0; i < 12; i++) await addPlayer(page, long[i], i % 3 !== 2 ? face(i) : null);
  check((await t.state()).players.length === 12, 'twelve players are in, with names in several scripts');
  await page.fill('#nameInput', 'Thirteenth'); await page.click('#scanBtn'); await sleep(700);
  const full = await page.evaluate(() => ({ n: window.__npg.state().players.length, what: document.getElementById('noticeWhat').textContent, fix: document.getElementById('noticeFix').textContent, shown: !document.getElementById('notice').hidden, label: document.getElementById('entryLabel').textContent, note: document.getElementById('entryNote').textContent }));
  check(full.n === 12 && full.shown && full.what === 'The lineup is full: 12 players is the most.' && /Remove someone/.test(full.fix), 'the thirteenth is refused with a clear message', JSON.stringify(full));
  check(/full/i.test(full.label) && /^12 of 12 players/.test(full.note), 'the entry screen itself says the lineup is full');
  await page.fill('#nameInput', ''); await sleep(5600);
  for (const [w, h, what] of [[1920, 1080, 'TV'], [1366, 768, 'laptop'], [844, 390, 'phone on its side'], [390, 844, 'phone upright'], [360, 640, 'small phone upright']]) {
    await page.setViewportSize({ width: w, height: h }); await sleep(900);
    const l = await layout(page); await shot(page, `lineup12-${w}x${h}`);
    check(l.out.length === 0, `twelve players at ${w} x ${h} (${what}): nothing overflows, no cards overlap`, l.out.slice(0, 4).join('; '));
    if (l.cut.length) note(`${w} x ${h}: ${l.cut.length} long name(s) end in an ellipsis on the card (${l.cut.map((n) => `"${n}"`).join(', ')}); captions show them in full`);
  }
  // A phone on its side has no room for the row under the name once there is a lineup: the scanner card is the photo control there.
  await page.setViewportSize({ width: 844, height: 390 }); await sleep(600);
  await page.click('#lineup .pchip >> nth=2'); await waitFor(page, () => window.__npg.view.setupStep === 'edit', null, 'edit mode on the phone');
  const tight = await page.evaluate(() => ({ row: document.getElementById('photoBtn').getClientRects().length > 0, badge: document.getElementById('scanPick').getBoundingClientRect(), drop: document.getElementById('scanDrop').getClientRects().length > 0 }));
  check(!tight.row && tight.badge.width >= 44 && tight.badge.height >= 44 && !tight.drop, 'phone on its side, editing a player: the camera badge on the scanner card is the photo control (44 px or more)', JSON.stringify(tight));
  await choose(page, '#scanPick', face(2)); await waitFor(page, () => !window.__npg.view.photoBusy && window.__npg.photos().includes('draft'), null, 'the photo chosen with the badge');
  check(await page.evaluate(() => document.getElementById('scanDrop').getClientRects().length > 0 && document.querySelector('.scanner img')?.naturalWidth > 0), 'a photo chosen with the badge is previewed, and a second badge can take it away again'); await shot(page, 'phone-edit-photo');
  await page.click('#scanDrop'); await sleep(300);
  check(await page.evaluate(() => !window.__npg.photos().includes('draft') && document.getElementById('scanDrop').getClientRects().length === 0), 'the remove badge takes the photo away');
  await choose(page, '#scanPick', face(2)); await waitFor(page, () => !window.__npg.view.photoBusy && window.__npg.photos().includes('draft'), null, 'the photo chosen again');
  await page.click('#scanBtn'); await waitFor(page, () => window.__npg.view.setupStep === 'idle', null, 'the edit to be saved'); await sleep(300);
  check((await t.state()).players[2].avatar.source === 'PHOTO', 'and saving gives the player that photo');
  check(await page.evaluate(() => document.getElementById('scanPick').getClientRects().length === 0), 'with a full lineup and nobody being edited there is no photo to choose, so the badge is away');
  await page.setViewportSize({ width: 1920, height: 1080 }); await sleep(400);
  networkChecks(t, 'twelve players'); await t.close();
};

scenarios.teams = async () => {
  head('4. Teams: shuffled, uneven, moved by hand; never an empty team');
  for (const count of [2, 5, 12]) {
    const t = await open(); const { page } = t; await startShow(page); await lineupOf(page, count, false); await tap(page, /^Lineup done/);
    await playNight(page, { until: (s) => s.phase === 'TEAM_DRAFT' && s.draft === 'REVEALED' && !s.busy });
    const teams = async () => { const s = await t.state(); return { A: s.players.filter((p) => p.teamId === 'A').map((p) => p.nickname), B: s.players.filter((p) => p.teamId === 'B').map((p) => p.nickname), none: s.players.filter((p) => !p.teamId).length }; };
    const size = (x) => `${x.A.length} v ${x.B.length}`;
    const dock = () => page.evaluate(() => [...document.querySelectorAll('.dock button')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => b.textContent.trim()));
    let x = await teams();
    check(x.none === 0 && x.A.length >= 1 && x.B.length >= 1 && Math.abs(x.A.length - x.B.length) <= 1, `${count} players, shuffled: ${size(x)}, nobody left out, neither team empty`);
    await shot(page, `draft-${count}`);
    const big = x.A.length > x.B.length ? 'A' : x.B.length > x.A.length ? 'B' : null;
    if (big) {
      const small = big === 'A' ? 'B' : 'A'; const label = big === 'A' ? 'Move to Grinch' : 'Move to Santa';
      await page.click(`#team${big} button.pchip`); await sleep(250);
      check((await dock()).includes(label), `uneven teams: a player of the larger team can be sent across ("${label}")`, (await dock()).join(' | '));
      await tap(page, new RegExp(`^${label}$`)); await sleep(350); const y = await teams();
      check(y[small].length === x[small].length + 1 && y[big].length === x[big].length - 1, `the move went through: ${size(x)} became ${size(y)}`); x = y;
    } else {
      await page.click('#teamA button.pchip'); await sleep(250);
      check(!(await dock()).some((b) => /^Move to/.test(b)), 'level teams: no single move is offered (it would unbalance them); trading two is'); await page.click('#teamA button.pchip');
    }
    const a0 = x.A[0], b0 = x.B[0];
    await page.click('#teamA button.pchip'); await page.click('#teamB button.pchip'); await sleep(450);
    const y = await teams(); const cap = await page.evaluate(() => document.getElementById('captionText').textContent);
    check(y.A.includes(b0) && y.B.includes(a0) && size(y) === size(x), `the host trades two by tapping them: ${a0} and ${b0} changed sides`);
    check(cap.includes(a0) && cap.includes(b0), `the caption names both ("${cap}")`);
    await sleep(700);
    const voiced = await page.evaluate(() => window.__npg.voicedLog.filter((e) => e.cueId === 'APP-DRAFT-SWAP-01'));
    check(voiced.length === 1 && voiced[0].clips.join() === 'app-draft-swap-01.s2', 'and the narrator says only the recorded words with no name in them', JSON.stringify(voiced));
    await holdText(page, /^Hold: shuffle again$/, 1500);
    await playNight(page, { until: (s) => s.phase === 'TEAM_DRAFT' && s.draft === 'REVEALED' && !s.busy });
    const z = await teams(); check(z.A.length >= 1 && z.B.length >= 1 && Math.abs(z.A.length - z.B.length) <= 1, `"shuffle again" deals new teams: ${size(z)}`);
    await playNight(page, { until: (s) => s.phase === 'HUB' });
    const s = await t.state(); check(s.draft.status === 'LOCKED' && s.players.every((p) => p.teamId), 'teams locked, on to the scoreboard');
    await silentDevice(page, `${count} players, teams`);
    networkChecks(t, `${count} players`); await t.close();
  }
};

scenarios.midshow = async () => {
  head('4b. After the show has started: a name or a photo can still be corrected, nobody can be added or removed');
  const t = await open(); const { page } = t; await startShow(page); await lineupOf(page, 3, false); await tap(page, /^Lineup done/);
  await playNight(page, { until: (s) => s.phase === 'HUB' }); await sleep(900);
  await page.keyboard.press('h'); await waitFor(page, () => window.__npg.view.menuOpen, null, 'the host menu'); await page.click('.menu__tabs .tab[data-tab="players"]');
  const menu = await page.evaluate(() => ({ text: document.getElementById('menuBody').textContent, buttons: [...document.querySelectorAll('#menuBody button')].map((b) => b.textContent.trim()) }));
  check(/The show has started, so nobody can be added or removed/.test(menu.text) && !menu.buttons.some((b) => /Remove player|Reset everybody/.test(b)), 'host menu, Players, mid-show: no "Remove player" and no "Reset everybody"', menu.buttons.join(' | '));
  await page.fill('#menuBody input[type="text"]', 'renamed rita'); await tap(page, /^Save name$/, '#menuBody'); await sleep(300);
  const first = (await t.state()).players[0];
  check(first.nickname === 'Renamed Rita', 'a name is corrected from the host menu', first.nickname);
  await choose(page, '#menuBody .cast section >> nth=0 >> text=Add a photo', face(4)); await waitFor(page, (id) => window.__npg.photos().includes(id), first.id, 'the new photo');
  await page.click('#menuClose'); await sleep(500);
  const card = await page.evaluate((id) => { const c = document.querySelector(`.screen--hub .pchip[data-player="${id}"]`); return c ? { name: c.querySelector('.pchip__name').textContent, pic: c.querySelector('.pchip__face').classList.contains('has-pic') } : null; }, first.id);
  check(card && card.name === 'Renamed Rita' && card.pic, 'the scoreboard card shows the new name and the new photo at once', JSON.stringify(card));
  check((await t.state()).players.length === 3 && (await t.state()).phase === 'HUB' && (await idbKeys(page)).join() === `photo:${first.id}`, 'nothing else changed: same three players, same place in the show, one photo stored');
  networkChecks(t, 'mid-show edit'); await t.close();
};

scenarios.storage = async () => {
  head('4c. A browser that will not store things: the show still runs, and says so');
  // No photo store (some private windows, an old browser): the photo shows for this session and the host is told it was not kept.
  let t = await open({ init: () => { Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true }); } }); let { page } = t; await startShow(page);
  await addPlayer(page, NAMES[0], face(0)); await sleep(600);
  const told = await page.evaluate(() => ({ what: document.getElementById('noticeWhat').textContent, shown: !document.getElementById('notice').hidden, pic: document.querySelector('#lineup .pchip__face')?.classList.contains('has-pic'), players: window.__npg.state().players.length }));
  check(told.players === 1 && told.pic && told.shown && /could not be saved on this device/.test(told.what), 'no photo store: the player joins, the photo shows now, and a notice says it could not be saved', JSON.stringify(told));
  await addPlayer(page, NAMES[1]); await t.load(); await sleep(600); if (await page.evaluate(() => !!window.__npg.state().pause)) await tap(page, /^Resume the show$/);
  const back = await page.evaluate(() => ({ players: window.__npg.state().players.map((p) => p.nickname), pic: document.querySelector('#lineup .pchip__face')?.classList.contains('has-pic'), mono: document.querySelector('#lineup .pchip__mono')?.textContent }));
  check(back.players.length === 2 && !back.pic && back.mono === 'Z', 'after a refresh the names are back and the unsaved photo falls back to initials, never a blank card', JSON.stringify(back));
  check(t.log.errors.length === 0, 'no errors on the page', t.log.errors.slice(0, 2).join(' | ')); await t.close();
  // No storage at all: nothing can be saved, the show runs from memory.
  t = await open({ init: () => { Storage.prototype.setItem = function () { throw new DOMException('blocked', 'QuotaExceededError'); }; Object.defineProperty(window, 'indexedDB', { value: undefined, configurable: true }); } }); page = t.page; await startShow(page);
  await addPlayer(page, NAMES[0], face(0)); await addPlayer(page, NAMES[1]); await tap(page, /^Lineup done/);
  await playNight(page, { until: (s) => s.phase === 'HUB' });
  check((await t.state()).draft.status === 'LOCKED', 'no storage of any kind: two players are entered, teams are dealt and locked, from memory alone');
  check(t.log.errors.length === 0, 'no errors on the page', t.log.errors.slice(0, 2).join(' | ')); await t.close();
};

/** One whole night through the real controls, and everything that must be true at the end of it. */
async function night({ players, width, height, seed, label, policy, expect = {}, oldVoiceSetting = null, soundMenu = false }) {
  // oldVoiceSetting ('FILL' or 'DEVICE'): this browser was used with the earlier build, and its saved settings chose a device voice, a speed and a pitch.
  const t = await open({ width, height });
  const { page } = t; const names = NAMES.slice(0, players);
  if (oldVoiceSetting) {
    await page.evaluate((narrator) => localStorage.setItem('public-christmas-games:settings', JSON.stringify({ voiceURI: 'tripwire', rate: 1.1, pitch: 1.05, voiceOn: true, sfxOn: true, musicOn: true, muted: false, reduceMotion: null, dimStage: false, voiceSource: narrator })), oldVoiceSetting);
    await t.load();
    const kept = await page.evaluate(() => Object.keys(window.__npg.settings()).sort().join());
    check(kept === 'dimStage,musicOn,muted,reduceMotion,sfxOn,voiceOn', `${label}: the saved choice of a device voice (${oldVoiceSetting}) is dropped on load (settings now: ${kept})`);
  }
  await startShow(page);
  if (soundMenu) {
    const m = await soundTab(page);
    check(m.tiles.join() === 'Announcer,Mix' && !m.buttons.some((b) => /^(Previous|Next)$|device voice|Recorded \+|narrator/i.test(b)) && !/Speed|Pitch|Narrator/.test(m.tiles.join()), `${label}: the Sound tab has no voice picker, no narrator choice, no speed and no pitch (tiles: ${m.tiles.join(', ')})`, JSON.stringify(m.buttons));
    check(/No device voice ever reads a line\./.test(m.text), `${label}: the Sound tab says the narrator is the recording or nothing`);
    check(m.test?.cueId === 'APP-SOUND-01' && m.test.clips.join() === 'app-sound-01', `${label}: its Test button plays the recorded sound check`, JSON.stringify(m.test));
  }
  await lineupOf(page, players); await tap(page, /^Lineup done/);
  const started = Date.now(); const screens = []; const broken = [];
  const cut = new Set();
  const end = await playNight(page, { seed, policy, onScreen: async (key) => { screens.push(key); const l = await layout(page); if (l.out.length) broken.push(`${key}: ${l.out.slice(0, 2).join('; ')}`); if (l.cut.length) { if (width >= 1300) broken.push(`${key}: name cut short: ${l.cut.join(', ')}`); else cut.add(key); } await shot(page, `${label.replace(/\W+/g, '-')}-${String(screens.length).padStart(2, '0')}-${key.replace(/\W+/g, '-')}`); } });
  await sleep(400); await shot(page, `${label.replace(/\W+/g, '-')}-podium`);
  const r = await page.evaluate(() => { const n = window.__npg; const s = n.state(); return { phase: s.phase, finale: n.gv.finale, sb: n.scoreboard(), w: n.winnerStage(), tts: window.__tts, voiced: n.voicedLog, captions: n.spokenLog, rounds: s.rounds.map((x) => ({ status: x.status, sale: !!x.sale })), teams: { A: s.players.filter((p) => p.teamId === 'A').length, B: s.players.filter((p) => p.teamId === 'B').length }, swaps: s.swapWindows.map((x) => x.status), offers: s.sellOffers.map((o) => o.status), tiebreak: s.tiebreak?.status ?? null, podiumCards: document.querySelectorAll('#podiumCast .pchip').length, podiumPictures: document.querySelectorAll('#podiumCast .pchip .has-pic img').length }; });
  const per = r.sb.rounds.map((x) => `${x.A}-${x.B}${x.sold ? '*' : ''}`).join(' ');
  note(`${label}: ${Math.round((Date.now() - started) / 1000)} s, ${per} = ${r.sb.A}-${r.sb.B}, winner ${r.w.winner}${r.w.decidedBy === 'SUDDEN_DEATH' ? ' by sudden death' : ''}, MVP ${r.w.mvp.map((m) => m.nickname).join(' and ') || 'nobody'}, ${r.rounds.filter((x) => x.sale).length} sold, swaps ${r.swaps.join('/')}, ${r.captions.length} captions: ${r.voiced.length} lines from the recorded narrator, ${r.captions.filter((cap) => !cap.spoken).length} captions shown in silence`);
  check(end === 'podium' && r.phase === 'FINALE' && r.rounds.every((x) => x.status === 'COMPLETE'), `${label}: all eight games played to the winners' podium without getting stuck`, `${r.phase} ${JSON.stringify(r.rounds)}`);
  const opener = players < 4 ? 6 + players : 10; const sold = r.rounds.some((x) => x.sale);
  check(r.sb.rounds.every((x, i) => x.A + x.B <= 10 && (x.sold || x.A + x.B === (i === 0 ? opener : 10))) && r.sb.A === r.sb.rounds.reduce((n, x) => n + x.A, 0) && r.sb.B === r.sb.rounds.reduce((n, x) => n + x.B, 0) && (sold || r.sb.A + r.sb.B === 70 + opener), `${label}: the score adds up (${sold ? 'sold games pay 4 plus at most 6' : `${70 + opener} points in all`}${players < 4 ? `; the opening bracket pays ${opener} with ${players} players` : ''})`, per);
  check((r.w.winner === 'A' || r.w.winner === 'B') && r.podiumCards === r.teams[r.w.winner] && r.w.podium.length === r.podiumCards, `${label}: a winner is crowned and the podium shows exactly the winning team (${r.podiumCards})`, JSON.stringify({ winner: r.w.winner, cards: r.podiumCards, teams: r.teams }));
  check(r.w.mvp.length >= 1 || r.w.podium.every((x) => !x.mvpPoints), `${label}: the MVP is named on screen (${r.w.mvp.map((m) => m.nickname).join(', ') || 'no credit earned by anyone'})`);
  check(r.teams.A >= 1 && r.teams.B >= 1, `${label}: neither team was ever emptied by a swap or a sale (${r.teams.A} v ${r.teams.B} at the end)`);
  if (expect.suddenDeath) check(r.w.decidedBy === 'SUDDEN_DEATH' && r.sb.A === r.sb.B && r.tiebreak === 'DECIDED', `${label}: a level score went to sudden death and the host's ruling decided it`, `${r.sb.A}-${r.sb.B} ${r.w.decidedBy}`);
  // Narration: names on screen, never in a voice.
  const shown = r.captions.filter((cap) => hasName(cap.text, names)).length;
  check(shown >= 6, `${label}: players' names are shown in captions (${shown} of ${r.captions.length} captions)`);
  // Joe or silence: nothing reached for the device's text-to-speech, and every voiced line was recorded clips from the clip list.
  check(r.tts.touched.length === 0 && r.tts.said.length === 0, `${label}: JOE OR SILENCE: the device's text-to-speech was never reached for in the whole night (tripwire: ${r.tts.touched.length} touches, ${r.tts.said.length} lines)`, JSON.stringify(r.tts).slice(0, 300));
  const stray = r.voiced.filter((v) => !v.clips.length || !v.clips.every((cl) => LISTED_CLIPS.has(cl)));
  check(r.voiced.length > 40 && stray.length === 0, `${label}: every one of the ${r.voiced.length} voiced lines was recorded clips from the clip list`, stray.slice(0, 3).map((v) => `${v.cueId}: ${v.clips.join('+')}`).join(' | '));
  const silent = r.captions.filter((cap) => !cap.spoken); const silentCues = [...new Set(silent.map((cap) => cap.cueId))];
  check(silent.length > 0 && r.captions.length === r.voiced.length + silent.length, `${label}: every caption was either voiced by a recording or shown in silence (${r.voiced.length} + ${silent.length} = ${r.captions.length}); ${silentCues.length} different lines were silent`, `${r.voiced.length} voiced, ${silent.length} silent, ${r.captions.length} captions`);
  check(!r.voiced.some((v) => v.clips.some((cl) => hasName(cl, names) || /val__name__/.test(cl))), `${label}: no recorded clip chosen was a clip of a name`);
  note(`${label}: the lines shown in silence: ${silentCues.sort().join(' ')}`);
  check(!t.log.requests.some((q) => hasName(decodeURIComponent(q.url), names)), `${label}: no request carried a name`);
  check(broken.length === 0, `${label}: nothing overflowed on any of the ${screens.length} screens at ${width} x ${height}`, broken.slice(0, 4).join(' | '));
  if (cut.size) note(`${label}: on ${cut.size} of those screens the smallest cards end a seven-letter name in an ellipsis (${[...cut].slice(0, 4).join(', ')}${cut.size > 4 ? ', …' : ''}); the caption shows it in full`);
  networkChecks(t, label); await t.close();
}
scenarios.nights = async () => {
  head('5. Whole nights: all eight games, generic players, the recorded narrator or silence, names shown and never spoken');
  const list = flag('quick') ? [{ players: 5, width: 1920, height: 1080, seed: 7, label: '5 players, TV', soundMenu: true, oldVoiceSetting: 'DEVICE' }] : [
    { players: 5, width: 1920, height: 1080, seed: 7, label: '5 players, TV', soundMenu: true },
    { players: 12, width: 390, height: 844, seed: 11, label: '12 players, phone upright' },
    { players: 8, width: 844, height: 390, seed: 23, label: '8 players, phone on its side, an old "recorded + device voice" save', oldVoiceSetting: 'FILL' },
    { players: 3, width: 1366, height: 768, seed: 5, label: '3 players, laptop, an old "device voice only" save', oldVoiceSetting: 'DEVICE', soundMenu: true },
    { players: 2, width: 1920, height: 1080, seed: 3, label: '2 players, TV' },
  ];
  for (const cfg of list) await night(cfg);
};
scenarios.level = async () => {
  head('6. A level night: sudden death decides it');
  // Two players. One wins the opening bracket 5-3; the other hits three canes to two (6-4); everything else is shared. 39 all.
  const behind = (s) => (s.score.A < s.score.B ? 'A' : 'B'); const thrown = {};
  await night({ players: 2, width: 1366, height: 768, seed: 9, label: '2 players, level score', expect: { suddenDeath: true }, policy: {
    rps: () => 'left', cupMatch: () => true,
    sniper: (s) => { const id = s.round.play.order[s.round.play.cur]; thrown[id] = (thrown[id] ?? 0) + 1; return s.turnTeam === behind(s) || thrown[id] < 3 ? 'Hit' : 'Miss'; },
    ttt: () => /^Draw/, pong: () => 2, hands: () => [3, 3], wrap: () => /^Tie/, mic: () => /^Correct$/, sell: () => 'REFUSE',
  } });
};

/* ============================== run ============================== */
const started = Date.now();
try {
  for (const [name, run] of Object.entries(scenarios)) { if (ONLY && !ONLY.includes(name)) continue; try { await run(); } catch (e) { check(false, `${name}: the scenario ran to its end`, e.message); } }
} finally { await browser?.close(); server.close(); }
console.log(`\n${passed} passed, ${failures.length} failed  (${Math.round((Date.now() - started) / 1000)} s, ${served.length} files served)`);
if (failures.length) { console.log(failures.map((f) => ` - ${f}`).join('\n')); process.exit(1); }
