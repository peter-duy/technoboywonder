#!/usr/bin/env node
/* public-christmas-games — docs/verify-public.mjs
   The audit of the public build. Plain Node 20+, no dependencies.

     node docs/verify-public.mjs                                  what can be checked from this folder alone
     node docs/verify-public.mjs --original <path to a checkout of the original>
                                                                  also: no name, nickname or picture file of the
                                                                  original cast is anywhere in this folder, every
                                                                  file brought over is byte-identical, and every file
                                                                  left behind is unreferenced
     node docs/verify-public.mjs --tsc <path to tsc>              use this TypeScript compiler for the TS/JS check

   What it proves:
     1. the build is whole and its JavaScript is the TypeScript, compiled (when a compiler is at hand);
     2. the app starts with nobody in it and ships no picture of a person;
     3. the only voice is the recorded narrator: no text-to-speech of the device is anywhere in the folder, a line
        with no recording is a silent caption, and no recorded clip says a name;
     4. nothing leaves the device: no upload, no tracker, no outside address;
     5. every file the app can ask for is in the assembled folder, and nothing left behind is asked for;
     6. the storage and cache names are this app's own;
     7. (with --original) none of the original cast's names is written anywhere here.
   The original cast's names are not in this file in any form. With --original they are read from that checkout
   at run time, used for the scan, and never printed. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : null; };
const ORIGINAL = opt('original') ? resolve(opt('original')) : null;

let passed = 0, skipped = 0; const failures = []; let section = '';
const head = (name) => { section = name; console.log(`\n${name}`); };
const test = (name, fn) => { try { const r = fn(); if (r === 'skip') return; passed++; console.log(`  PASS  ${name}`); } catch (e) { failures.push(`${section} / ${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); } };
const testAsync = async (name, fn) => { try { await fn(); passed++; console.log(`  PASS  ${name}`); } catch (e) { failures.push(`${section} / ${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); } };
const skip = (name, why) => { skipped++; console.log(`  SKIP  ${name}\n        ${why}`); return 'skip'; };
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
const eq = (a, b, msg) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: got ${JSON.stringify(a)?.slice(0, 300)}, wanted ${JSON.stringify(b)?.slice(0, 300)}`); };
const note = (text) => console.log(`        ${text}`);
const read = (rel) => readFileSync(join(root, ...rel.split('/')), 'utf8');
const has = (rel) => existsSync(join(root, ...rel.split('/')));
const walk = (dir, base = dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === '.git' || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(dir, e.name), base) : [relative(base, join(dir, e.name)).split(sep).join('/')])) : []);
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
const TEXT = /\.(ts|js|mjs|html|css|md|txt|json|webmanifest|gitignore)$|^\.gitignore$/i;
const files = walk(root);
const textFiles = files.filter((f) => TEXT.test(f));

const S = await import(pathToFileURL(join(root, 'src', 'state.js')).href);
const G = await import(pathToFileURL(join(root, 'src', 'games.js')).href);
const A = await import(pathToFileURL(join(root, 'src', 'announcer.js')).href);
const manifest = JSON.parse(read('assets/audio/manifest.json'));
const assembled = has('assets/opening.png') && has('assets/audio/OPEN-01.mp3');
const mainTs = read('src/main.ts'), announcerTs = read('src/announcer.ts'), stateTs = read('src/state.ts'), gamesTs = read('src/games.ts'), swJs = read('sw.js'), html = read('index.html'), css = read('css/styles.css');
/** Source text with comments taken out, so a rule about code is not tripped by a sentence about it. */
const code = (src) => src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

/* ============================== 1. THE BUILD ============================== */
head('1. The build is whole; the JavaScript is the TypeScript, compiled');
test('every file of the app is here', () => {
  const need = ['index.html', 'sw.js', 'tsconfig.json', 'css/styles.css', 'README.md', 'DELETIONS.md', 'VERIFICATION.md', 'assets/audio/manifest.json', 'tools/assemble.mjs', 'docs/elevenlabs-lines.txt', 'docs/build-cues.mjs', 'docs/verify-m1.mjs', 'docs/verify-m2.mjs', ...['state', 'games', 'announcer', 'main'].flatMap((m) => [`src/${m}.ts`, `src/${m}.js`])];
  eq(need.filter((f) => !has(f)), [], 'missing files');
});
test('syntax: every script parses (node --check)', () => {
  const scripts = ['sw.js', ...files.filter((f) => /^(src\/[^/]+\.js|docs\/[^/]+\.mjs|tools\/[^/]+\.mjs)$/.test(f))];
  for (const f of scripts) { try { execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }); } catch (e) { throw new Error(`${f}: ${String(e.stderr).split('\n').slice(0, 3).join(' ')}`); } }
  note(`${scripts.length} scripts`);
});
test('TypeScript and JavaScript are in step: compiling src/*.ts gives the committed src/*.js, byte for byte', () => {
  const candidates = [opt('tsc'), join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc'), 'tsc'].filter(Boolean);
  let tsc = null; let version = '';
  for (const c of candidates) { try { version = execFileSync(c, ['--version'], { stdio: 'pipe', shell: process.platform === 'win32' }).toString().trim(); tsc = c; break; } catch { /* next */ } }
  if (!tsc) return skip('TypeScript and JavaScript are in step', 'no TypeScript compiler found. Install one (npm i --no-save typescript) or pass --tsc <path>, then run again.');
  const out = mkdtempSync(join(tmpdir(), 'pcg-tsc-'));
  try {
    execFileSync(tsc, ['-p', join(root, 'tsconfig.json'), '--rootDir', join(root, 'src'), '--outDir', out], { stdio: 'pipe', shell: process.platform === 'win32' });
    for (const m of ['state', 'games', 'announcer', 'main']) ok(readFileSync(join(out, `${m}.js`), 'utf8') === read(`src/${m}.js`), `src/${m}.js is not what src/${m}.ts compiles to. Compile again: tsc -p tsconfig.json`);
  } catch (e) { throw new Error(e.stdout ? `the compiler reported: ${String(e.stdout).slice(0, 400)}` : e.message); } finally { rmSync(out, { recursive: true, force: true }); }
  note(`${version}: four modules identical`);
});
test('the narration in src/announcer.ts is docs/elevenlabs-lines.txt, word for word (274 cues)', () => {
  const out = execFileSync(process.execPath, [join(root, 'docs', 'build-cues.mjs'), '--check'], { stdio: 'pipe' }).toString();
  ok(/274 cues, up to date/.test(out), out.trim());
});

/* ============================== 2. NOBODY IS IN IT ============================== */
head('2. The app starts with nobody in it and ships no picture of a person');
test('a new show has zero players and there is no cast list to draw on', () => {
  const s = S.createInitialState({ sessionId: 'v', roundIds: S.GAME_ORDER.map((_, i) => `v-${i}`) }, 1);
  eq([s.players.length, 'roster' in s], [0, false], 'first state');
  for (const gone of ['ROSTER', 'matchRoster', 'suggestNickname', 'renderPath', 'renderManifest', 'RENDER_STYLES']) ok(!(gone in S), `src/state.js still exports ${gone}`);
  eq([S.MIN_PLAYERS, S.MAX_PLAYERS], [2, 12], 'player limits');
});
test('no bundled faces: no player picture, sprite or clip folder in this folder, and no code that asks for one', () => {
  const people = files.filter((f) => /^assets\/(players[^/]*|cast[^/]*|.*sprite[^/]*)(\/|$)/i.test(f) || /^assets\/[^/]*(cast|player|sprite)[^/]*\.(png|webp|jpe?g|gif|mp4|webm)$/i.test(f));
  eq(people, [], 'picture files of people');
  for (const [name, src] of [['src/main.ts', mainTs], ['src/state.ts', stateTs], ['src/games.ts', gamesTs], ['src/announcer.ts', announcerTs], ['sw.js', swJs], ['index.html', html], ['css/styles.css', css]])
    ok(!/players-(3d|pixel|animated)|players-pixel-sprites|cast-render|\.mp4\b/i.test(code(src)), `${name} still refers to a bundled player picture`);
  const pictures = files.filter((f) => /\.(png|webp|jpe?g|gif|svg|avif|mp4|webm|mov)$/i.test(f));
  const allowed = new Set(G.backdropManifest());
  eq(pictures.filter((f) => !allowed.has(f)), [], 'picture files other than the opening art and the nine backdrops');
  note(`${pictures.length} picture files in this folder${pictures.length ? ': the opening art and backdrops only' : ' (media not assembled here)'}`);
});
test('a photo is opened in the page and kept in the browser: the code that handles it never hands it to the network', () => {
  const src = code(mainTs);
  ok(/putAsset\(photoAssetId\(/.test(src) && /createImageBitmap/.test(src) && /URL\.revokeObjectURL/.test(src), 'the photo pipeline is not where it is expected');
  ok(!/FormData|XMLHttpRequest|sendBeacon|WebSocket|EventSource|\.postMessage\([^)]*blob/i.test(src), 'src/main.ts has a way to send data out');
  ok(!/\bfetch\s*\(/.test(src), 'src/main.ts calls fetch');
  ok(/accept="image\/\*"/.test(html) && !/capture=/.test(html), 'the file picker in index.html is not a plain picture picker');
});

/* ============================== 3. NO VOICE SAYS A NAME ============================== */
head('3. Names are shown, never spoken');
const cues = Object.keys(A.SCRIPT);
const nameCues = cues.filter(A.showsName);
test(`the clip list has no clip of a name (${manifest.clips.length} clips)`, () => {
  const byLower = new Map(cues.map((id) => [id.toLowerCase(), id])); const bad = [];
  const numbers = new Set(Array.from({ length: 81 }, (_, n) => A.numberWords(n).toLowerCase().replace(/\s+/g, '-')));
  for (const f of manifest.clips) {
    const key = f.replace(/\.mp3$/i, '').toLowerCase().replace(/~\d$/, '');
    if (/^val__/.test(key)) { const word = key.replace(/^val__say__/, ''); if (!/^val__say__/.test(key) || !(numbers.has(word) || word === 'santa' || word === 'grinch')) bad.push(`${f}: a value clip that is not a number or a team`); continue; }
    const id = byLower.get(A.cueOfClip(key)); if (!id) { bad.push(`${f}: not a line of the script`); continue; }
    if (A.showsName(id) && !/\.s\d+$/.test(key) && !/\.g(__|$)/.test(key)) bad.push(`${f}: a whole-line take of a line that shows a name`);
    // A variant's values are the line's own values: team names, numbers, letters, game titles. Check them against what the app can ask for.
  }
  eq(bad, [], 'clips that must not ship');
  ok(!manifest.clips.some((f) => /val__name__/i.test(f)), 'a val__name__ clip is listed');
  const kinds = { fixed: 0, variants: 0, pieces: 0, values: 0 };
  for (const f of manifest.clips) kinds[/^val__/i.test(f) ? 'values' : /\.s\d+(~\d)?\.mp3$/i.test(f) ? 'pieces' : /__/.test(f) ? 'variants' : 'fixed']++;
  note(`${kinds.fixed} fixed lines, ${kinds.variants} lines recorded per team/number/letter/game, ${kinds.pieces} pieces of fixed words, ${kinds.values} numbers and team names`);
});
test('the script\'s placeholders are a closed list: six carry a name and are never voiced, the rest are numbers, teams, letters and titles', () => {
  const used = [...new Set(cues.flatMap((id) => [...A.SCRIPT[id].matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1])))].sort();
  const values = ['count_words', 'game_number_words', 'game_title', 'games_played', 'grinch_average_words', 'grinch_count_words', 'grinch_game_points_words', 'grinch_points_words', 'leg_words', 'letter', 'losing_team', 'offer_text', 'other_team', 'points_words', 'santa_average_words', 'santa_count_words', 'santa_game_points_words', 'santa_points_words', 'sell_words', 'supplies', 'swap_words', 'team', 'winning_team'];
  eq([...A.NAME_PLACEHOLDERS].sort(), ['entered_name', 'mvp_nickname', 'names', 'nickname', 'player_a', 'player_b'], 'the placeholders that carry a name');
  eq(used.filter((k) => !A.NAME_PLACEHOLDERS.includes(k)), values, 'the placeholders that carry a value. A new one must be looked at: can a name ever be put in it?');
  // A whole-line take exists only for a line whose every placeholder is on the value list.
  for (const f of manifest.clips) { const key = f.replace(/\.mp3$/i, '').toLowerCase(); if (/^val__/.test(key) || !key.includes('__') || /\.g__/.test(key)) continue; const id = cues.find((c) => c.toLowerCase() === key.split('__')[0]); ok(id && [...A.SCRIPT[id].matchAll(/\{([a-z_]+)\}/g)].every((m) => values.includes(m[1])), `${f}: a recorded variant of a line with a name in it`); }
});
test(`every line that shows a name (${nameCues.length} of ${cues.length}) has a name-free spoken form or is a caption only; a marker name never reaches a voice`, () => {
  eq([...nameCues].sort(), [...Object.keys(A.SPOKEN), ...A.SHOWN_ONLY].sort(), 'name lines = spoken forms + caption-only lines');
  const MARK = 'Qqzzvx';
  for (const id of cues) {
    const keys = [...A.SCRIPT[id].matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]);
    const values = Object.fromEntries(keys.filter((k) => !A.NAME_PLACEHOLDERS.includes(k)).map((k) => [k, /team/.test(k) ? 'Santa' : 'three']));
    const names = Object.fromEntries(keys.filter((k) => A.NAME_PLACEHOLDERS.includes(k)).map((k) => [k, MARK]));
    for (const l of [A.line(id, { ...values, team: 'Santa', other_team: 'Grinch' }, names), A.line(id, { ...values, ...names, team: 'Grinch' }, names)]) {
      const voiced = JSON.stringify([l.speech, l.clipKeys, l.segments ?? [], l.standIn ?? []]).toLowerCase();
      ok(!voiced.includes(MARK.toLowerCase()) && !voiced.includes('val__name__'), `${id}: the name reached what a voice is given`);
      eq(l.caption.includes(MARK), nameCues.includes(id), `${id}: caption`);
    }
  }
  for (const [id, form] of Object.entries(A.SPOKEN)) ok(![...form.text.matchAll(/\{([a-z_]+)\}/g)].some((m) => A.NAME_PLACEHOLDERS.includes(m[1])), `${id}: its spoken form asks for a name`);
  const stand = new Set(Object.values(A.SPOKEN).flatMap((f) => f.standIn ?? []).filter((k) => /^[a-z0-9-]+\.s\d$/.test(k)).concat(Object.values(A.TEAM_CALL)));
  const listed = new Set(manifest.clips.map((f) => f.replace(/\.mp3$/i, '').toLowerCase()));
  eq([...stand].filter((k) => !listed.has(k)), [], 'stand-in clips that are not in the clip list');
});
test('src/main.ts never puts a name where spoken values go: every line(…) and who(…) call is checked', () => {
  const src = code(mainTs); const bad = []; let calls = 0;
  const NAMEY = /\bnick\(|\.nickname\b|\bnickname\b|\bplayer_a\b|\bplayer_b\b|\bmvp_nickname\b|\bnames\b|\bentered\b|\bentered_name\b|\.value\b|\bplayerById\(|\bpending\b/;
  for (const m of src.matchAll(/\b(line|who)\(/g)) {
    // The call's arguments, split at the top level.
    let depth = 0, end = -1, quote = null; const args = ['']; const start = m.index + m[0].length;
    for (let i = start; i < src.length; i++) { const c = src[i];
      if (quote) { args[args.length - 1] += c; if (c === '\\') { args[args.length - 1] += src[++i]; continue; } if (c === quote) quote = null; continue; }
      if (c === '\'' || c === '"' || c === '`') { quote = c; args[args.length - 1] += c; continue; }
      if (c === '(' || c === '[' || c === '{') depth++;
      if (c === ')' || c === ']' || c === '}') { if (depth === 0) { end = i; break; } depth--; }
      if (c === ',' && depth === 0) { args.push(''); continue; }
      args[args.length - 1] += c; }
    if (end < 0) continue;
    const before = src.slice(Math.max(0, m.index - 12), m.index);
    if (/function\s+$|const\s+$|\.\s*$/.test(before) || /=>\s*$/.test(before) && m[1] === 'who') continue; // a declaration, not a call
    if (m[1] === 'line' && /^\s*cueId:|^\s*$/.test(args[0])) continue;
    calls++;
    // line(cue, values, names): values is the 2nd argument. who(cue, playerId, extra): extra is the 3rd; the name is added inside who().
    const spoken = m[1] === 'line' ? args[1] ?? '' : args[2] ?? '';
    if (m[1] === 'who' && /^\s*cue\s*$/.test(args[0])) continue;
    if (NAMEY.test(spoken)) bad.push(`${m[1]}(${args.map((a) => a.trim()).join(', ').slice(0, 110)})`);
  }
  eq(bad, [], 'calls that pass something name-like as a spoken value');
  ok(calls > 150, `only ${calls} calls were found: the scan is not reading the file`);
  // The one helper that takes a player: it must put the name in the names argument and only the team among the values.
  const who = /const who = \(cue: string, id: string, extra: Record<string, string> = \{\}\): Line => \{([\s\S]*?)\n\};/.exec(mainTs);
  ok(who && /return line\(cue, \{ \.\.\.\(team \? \{ team: teamWord\(team\) \} : \{\}\), \.\.\.extra \}, \{ nickname: nick\(id\) \}\);/.test(who[1]), 'who() no longer has the shape this check knows: values = team and extra, names = nickname');
  note(`${calls} calls`);
});
test('no name clip key can be built, and every line built by hand in src/main.ts has nothing to voice', () => {
  ok(!/val__name__/.test(code(announcerTs)) && !/val__name__/.test(code(mainTs)), 'a name clip key can still be built');
  for (const m of code(mainTs).matchAll(/speech:\s*([^,}]+)/g)) ok(/^''$|^""$/.test(m[1].trim()), `a hand-built line in src/main.ts has speech: ${m[1].trim()}`);
});

/* ============================== 3b. JOE OR SILENCE ============================== */
head('3b. Joe or silence: the recorded narrator is the only voice; no device text-to-speech anywhere');
/* The names of the browser's text-to-speech are put together from pieces here, so that this file passes its own scan:
   a plain search of the whole folder for any of them finds nothing at all, this file included. */
const TTS_WORDS = [['speech', 'Synthesis'], ['Speech', 'Synthesis', 'Utterance'], ['webkit', 'Speech'], ['get', 'Voices'], ['voices', 'changed'], ['responsive', 'Voice']].map((w) => w.join(''));
const TTS_RX = new RegExp(TTS_WORDS.join('|'), 'i');
const shipped = files.filter((f) => /^(index\.html|sw\.js|css\/.+\.css|src\/.+\.(ts|js))$/.test(f));
test(`NO DEVICE VOICE IN SHIPPED CODE: none of ${TTS_WORDS.length} text-to-speech names appears in the page, the styles, the service worker or src/ (comments included)`, () => {
  eq(shipped.length, 11, `the shipped code files (${shipped.join(', ')})`);
  const hits = [];
  for (const f of shipped) read(f).split('\n').forEach((text, n) => { const m = TTS_RX.exec(text); if (m) hits.push(`${f}:${n + 1}: ${m[0]}`); });
  eq(hits, [], 'text-to-speech in shipped code. This build is the recorded narrator or silence: take it out');
  note(`${shipped.length} files scanned raw, case-insensitive: ${shipped.join(', ')}`);
});
test('and nowhere else in the folder either: not in a tool, a test, a document or a file name', () => {
  const hits = [];
  for (const f of files) { if (TTS_RX.test(f)) hits.push(`${f} (file name)`); if (TEXT.test(f) && TTS_RX.test(read(f))) hits.push(f); }
  eq(hits, [], 'files that name a text-to-speech interface');
  note(`${files.length} file names and ${textFiles.length} text files scanned`);
});
test('the engine has one voice driver, the clip player: no speech driver, no voice picker, no narrator or voice setting, no beep in place of a voice', () => {
  for (const gone of ['createWebSpeechDriver', 'pickVoice', 'STALL_MS', 'VOICE_RETRY_MS']) ok(!(gone in A), `src/announcer.js still exports ${gone}`);
  eq(Object.keys(S.DEFAULT_SETTINGS).sort(), ['dimStage', 'musicOn', 'muted', 'reduceMotion', 'sfxOn', 'voiceOn'], 'the settings');
  eq(Object.keys(S.clampSettings({ voiceSource: 'DEVICE', voiceURI: 'x', rate: 1, pitch: 1 })).sort(), Object.keys(S.DEFAULT_SETTINGS).sort(), 'a save from the earlier build that chose a device voice loads without that choice');
  const a = code(announcerTs), m = code(mainTs);
  ok(/export interface DirectorEnv \{\s*clock: Clock;\s*clips: ClipDriver;\s*sfx: SfxDriver;\s*hooks: DirectorHooks;\s*\}/.test(a), 'the director is handed something other than a clock, the clip player, the sound effects and its hooks');
  eq((a.match(/this\.env\.clips\.play\(/g) ?? []).length, 1, 'places where the director starts a voice');
  ok(!/SpeechDriver|voiceSource|voiceURI|\.speech\.|retryVoice|'beep'/.test(a), 'src/announcer.ts still has a part of the device voice');
  ok(!/audio\.speech|voiceSource|voiceURI|retryVoice|settings\.rate|settings\.pitch|Device voice|device voice only/.test(m), 'src/main.ts still has a voice picker or a narrator choice');
  ok(/No device voice ever reads a line\./.test(m), 'the Sound tab no longer says what the narrator is');
  ok(!/<select[^>]*voice|id="voice/i.test(html), 'index.html has a voice picker');
});
await testAsync('a line with no recording is a caption held for its reading time, silent, for every line of the script', async () => {
  // The real engine with a clip player that has no clips at all, on a clock that jumps: every line must end by itself with nothing voiced.
  let checked = 0; const sounds = [];
  for (const id of cues) {
    const timers = []; let now = 0; const clock = { now: () => now, setTimeout: (fn, ms) => timers.push({ fn, at: now + ms }), clearTimeout: () => {} };
    const captions = []; const voiced = [];
    const director = new A.AudioDirector({ clock, clips: { has: () => false, play: (k) => sounds.push(`clip ${k}`), stop() {} }, sfx: { unlock: () => true, ready: () => true, play: (n) => sounds.push(`sfx ${n}`), duck() {}, freeze() {}, setMix() {} }, hooks: { onCaption: (e) => captions.push(e), onStatus() {}, onVoiced: (e) => voiced.push(e) } }, { ...S.DEFAULT_SETTINGS });
    const keys = [...A.SCRIPT[id].matchAll(/\{([a-z_]+)\}/g)].map((x) => x[1]); const v = Object.fromEntries(keys.map((k) => [k, 'two'])); const l = A.line(id, v, v);
    let outcome = null; director.speak(l).then((o) => (outcome = o));
    for (let i = 0; i < 40 && outcome === null; i++) { await new Promise((r) => setImmediate(r)); const t = timers.shift(); if (t) { now = t.at; t.fn(); } }
    ok(outcome === 'ended', `${id}: the line did not end by itself`); ok(captions.length > 0 && captions.every((c) => !c.spoken), `${id}: no caption, or a caption marked as voiced`);
    const held = captions.reduce((n, c) => n + A.readingMs(c.text), 0); ok(now === held, `${id}: held ${now} ms, its captions need ${held} ms`); eq(voiced, [], `${id}: voiced`); checked++;
  }
  eq(sounds, [], 'something sounded for a line with no recording');
  note(`${checked} lines: caption only, held for the reading time, nothing played`);
});
test('returning players get it: the service worker\'s shell cache is past the build that had the device voice', () => {
  const n = Number(/const SHELL_CACHE = 'pcg-shell-(\d+)'/.exec(swJs)?.[1]);
  ok(n >= 2, `the shell cache is pcg-shell-${n}. The build with the device voice was pcg-shell-1: the number must be higher so its saved copy is deleted`);
  note(`shell cache pcg-shell-${n}`);
});

/* ============================== 4. NOTHING LEAVES THE DEVICE ============================== */
head('4. No backend, no tracker, no outside address');
test('the app only ever asks for its own files: no outside address in code or page, no form that posts, no tracker', () => {
  const sources = [['index.html', html], ['css/styles.css', css], ['sw.js', swJs], ['src/main.ts', mainTs], ['src/state.ts', stateTs], ['src/games.ts', gamesTs], ['src/announcer.ts', announcerTs]];
  const outside = [];
  for (const [name, src] of sources) for (const m of code(src).matchAll(/\b(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s'"`)]*/gi)) { if (/^http:\/\/www\.w3\.org\/(2000\/svg|1999\/xlink)$/.test(m[0])) continue; outside.push(`${name}: ${m[0]}`); }
  eq(outside, [], 'outside addresses in code (the SVG namespace aside)');
  ok(!/<script[^>]+src=["'](?:https?:)?\/\//i.test(html) && !/<link[^>]+href=["'](?:https?:)?\/\//i.test(html) && !/<(img|iframe|video|audio|source)[^>]+src=["'](?:https?:)?\/\//i.test(html), 'index.html loads something from another site');
  ok(!/<form[^>]+action=/i.test(html) && !/method=["']post/i.test(html), 'a form in index.html posts somewhere');
  ok(!/@import|url\(\s*["']?(?:https?:)?\/\//i.test(code(css)), 'the stylesheet loads something from another site');
  for (const [name, src] of sources) ok(!/gtag|google-analytics|googletagmanager|plausible|mixpanel|segment\.com|sentry|hotjar|facebook|doubleclick|amplitude/i.test(code(src)), `${name} mentions a tracker`);
  for (const [name, src] of sources) ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|navigator\.share|document\.cookie/.test(code(src)), `${name} has a channel out`);
  // fetch is used for two things only: the clip list and the clips (announcer), and the site's own files (service worker).
  const fetches = sources.flatMap(([name, src]) => [...code(src).matchAll(/\bfetch\(([^)]*)\)/g)].map((m) => `${name}: fetch(${m[1].trim()})`));
  ok(fetches.every((f) => /^(src\/announcer\.ts|sw\.js): /.test(f)), `fetch outside the clip loader and the service worker: ${fetches.filter((f) => !/^(src\/announcer\.ts|sw\.js): /.test(f)).join(' ; ')}`);
  ok(fetches.filter((f) => f.startsWith('src/announcer.ts')).every((f) => /VOICE_CLIP_BASE|MUSIC_BASE|url\b|manifest/i.test(f)), `the announcer fetches something unexpected: ${fetches.join(' ; ')}`);
  note(`${fetches.length} fetch calls, all for the site's own files`);
});
test('no key, token or secret anywhere in the folder', () => {
  const bad = [];
  for (const f of textFiles) { if (f === 'docs/verify-public.mjs') continue; const t = read(f); if (/api[_-]?key\s*[:=]\s*['"][A-Za-z0-9_-]{12,}|xi-api-key|authorization:\s*bearer|\bsk[-_][A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(t)) bad.push(f); }
  eq(bad, [], 'files with something that looks like a key');
});

/* ============================== 5. EVERY FILE ASKED FOR IS THERE ============================== */
head('5. Every file the app can ask for exists; nothing else is referenced');
const wanted = [...G.backdropManifest(), ...A.MUSIC_FILES.map((f) => A.MUSIC_BASE + f), ...manifest.clips.map((c) => A.VOICE_CLIP_BASE + c)];
test('the page, the stylesheet and the service worker name only files of this folder', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^data:/.test(u)).map((u) => u.replace(/\?.*$/, ''));
  eq(refs.filter((u) => !has(u)), [], 'files index.html names that are missing');
  const shell = /const SHELL = \[([^\]]+)\]/.exec(swJs)[1].split(',').map((x) => x.trim().replace(/^'|'$/g, '')).filter((x) => x !== './');
  eq(shell.filter((u) => !has(u)), [], 'files the service worker saves that are missing');
  const cssUrls = [...code(css).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]).filter((u) => !/^data:/.test(u));
  eq(cssUrls.filter((u) => !has(join('css', u).split(sep).join('/')) && !has(u.replace(/^\.\.\//, ''))), [], 'files the stylesheet names that are missing');
  // Any 'assets/…' path written out in code is one of the wanted files or a folder they live in.
  const literal = new Set([mainTs, gamesTs, announcerTs, stateTs, swJs, html].flatMap((src) => [...code(src).matchAll(/['"`](assets\/[A-Za-z0-9_./-]*)['"`]/g)].map((m) => m[1])));
  const strays = [...literal].filter((p) => !wanted.includes(p) && !wanted.some((w) => w.startsWith(p)) && p !== 'assets/audio/manifest.json');
  eq(strays, [], 'asset paths in code that are not on the list of files this build uses');
});
test(`the ${wanted.length} media files this build uses are all here, and no other media is`, () => {
  if (!assembled) return skip('the media files are all here', 'the media has not been assembled in this folder (node tools/assemble.mjs <original>). The lists were checked on their own.');
  eq(wanted.filter((f) => !has(f)), [], 'missing media files');
  const here = files.filter((f) => f.startsWith('assets/') && f !== 'assets/audio/manifest.json' && f !== 'assets/music/README-music-links-and-credits.md');
  eq(here.filter((f) => !wanted.includes(f)), [], 'media files in this folder that nothing uses');
  const mp3 = files.filter((f) => /^assets\/audio\/.*\.mp3$/i.test(f)).map((f) => f.slice('assets/audio/'.length));
  eq([mp3.filter((f) => !manifest.clips.includes(f)), manifest.clips.filter((f) => !mp3.includes(f))], [[], []], 'the clip folder and the clip list disagree');
  note(`${here.length} media files, ${(here.reduce((n, f) => n + statSync(join(root, f)).size, 0) / 1048576).toFixed(1)} MB`);
});
test('the music credit the licence asks for is shown in the app and kept beside the music', () => {
  ok(/CC BY 4\.0/.test(A.MUSIC_CREDIT) && /MUSIC_CREDIT/.test(mainTs), 'the music credit is not shown in the app');
  if (assembled) ok(has('assets/music/README-music-links-and-credits.md'), 'assets/music/README-music-links-and-credits.md is missing');
});

/* ============================== 6. ITS OWN STORAGE ============================== */
head('6. Storage and cache names are this app\'s own');
test('saved shows, photos and offline files are kept under names no other app on the same address uses', () => {
  ok(Object.values(S.KEYS).every((k) => k.startsWith('public-christmas-games:')), `storage keys: ${Object.values(S.KEYS).join()}`);
  eq(S.IDB.name, 'public-christmas-games', 'photo store');
  const caches = [...swJs.matchAll(/const (SHELL_CACHE|ASSET_CACHE) = '([^']+)'/g)].map((m) => m[2]);
  eq(caches.length, 2, 'cache names'); ok(caches.every((c) => /^pcg-(shell|assets)-\d+$/.test(c)), `cache names: ${caches.join()}`);
  // The clean-up may only ever delete caches that begin with this app's own prefix.
  const purge = /caches\s*\.keys\(\)\s*\.then\(\(keys\) => Promise\.all\(keys\.filter\(\(k\) => ([^\n]+?)\)\.map\(\(k\) => caches\.delete\(k\)\)\)\)/.exec(swJs);
  ok(purge && [...purge[1].matchAll(/startsWith\('([^']+)'\)/g)].every((m) => m[1].startsWith('pcg-')) && /startsWith/.test(purge[1]), 'the service worker could delete a cache that is not its own');
  eq((swJs.match(/caches\.delete\(/g) ?? []).length, 1, 'places where a cache is deleted');
  ok(!/npg-/.test(code(swJs)) && !/npg-/.test(code(mainTs)), 'a cache name of another app is mentioned in code');
  eq([S.SCHEMA_VERSION, Object.keys(S.MIGRATIONS).length], [5, 0], 'schema and migrations');
});

/* ============================== 7. WITH THE ORIGINAL AT HAND ============================== */
head('7. Against a checkout of the original (--original)');
if (!ORIGINAL) { skip('no name of the original cast is written anywhere in this folder', 'pass --original <path> to run this part. Nothing about the original cast is stored in this repository, so the scan needs the original to know what to look for.'); }
else if (!existsSync(join(ORIGINAL, 'src', 'state.ts')) || !existsSync(join(ORIGINAL, 'assets', 'audio', 'manifest.json'))) { test('the path given with --original is a checkout of the original', () => ok(false, `${ORIGINAL} has no src/state.ts or assets/audio/manifest.json`)); }
else {
  const oAssets = walk(join(ORIGINAL, 'assets')).map((f) => `assets/${f}`);
  // The cast, read from the original at run time: the roster in its src/state.ts, and the names it has a recording of.
  const oState = readFileSync(join(ORIGINAL, 'src', 'state.ts'), 'utf8');
  const oClips = JSON.parse(readFileSync(join(ORIGINAL, 'assets', 'audio', 'manifest.json'), 'utf8')).clips;
  const rosterText = /export const ROSTER[^=]*=\s*\[([\s\S]*?)\n\];/.exec(oState)?.[1] ?? '';
  const fold = (s) => s.replace(/[đĐ]/g, 'd').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tokens = new Set();
  for (const m of rosterText.matchAll(/'([^']+)'|"([^"]+)"/g)) for (const w of fold(m[1] ?? m[2]).split(/[^a-z]+/)) if (w.length >= 3) tokens.add(w);
  for (const c of oClips) { const m = /^val__name__(.+?)(~\d)?\.mp3$/i.exec(c); if (m) for (const w of fold(m[1]).split(/[^a-z]+/)) if (w.length >= 3) tokens.add(w); }
  test(`the original's cast list was read (${tokens.size} name words, from its roster and from the names it has a recording of)`, () => ok(rosterText.length > 50 && tokens.size >= 12, 'the roster could not be read from the original\'s src/state.ts'));
  test('none of those names is written anywhere in this folder: not in code, captions, docs, the clip list or a file name', () => {
    const rx = new RegExp(`(?<![a-z0-9])(${[...tokens].sort((a, b) => b.length - a.length).join('|')})(?![a-z0-9])`, 'g');
    // Two contexts are not the cast: the composer in the music credit (required by the licence), and the GitHub account in the site address.
    const allow = (text, at, word) => { const around = text.slice(Math.max(0, at - 40), at + word.length + 40); return /kevin macleod/.test(around) || /peter-duy(\.github\.io|\/)/.test(around) || /incompetech/.test(around); };
    const hits = new Map(); let scanned = 0;
    for (const f of files) {
      const places = [[fold(f), 'file name']]; if (TEXT.test(f)) places.push([fold(read(f)), 'text']);
      for (const [text, where] of places) { scanned++; for (const m of text.matchAll(rx)) if (!allow(text, m.index, m[1])) hits.set(`${f} (${where})`, (hits.get(`${f} (${where})`) ?? 0) + 1); }
    }
    // The names themselves are never printed: only where one was found, and how many times.
    eq([...hits].map(([f, n]) => `${f}: ${n}`), [], 'places where a name of the original cast appears');
    note(`${files.length} file names and ${textFiles.length} text files scanned`);
  });
  test('every media file here is byte-identical to the original\'s, and comes from the allow-list', () => {
    if (!assembled) return skip('media byte-identical', 'the media has not been assembled in this folder.');
    const differ = wanted.filter((f) => !existsSync(join(ORIGINAL, f)) || sha(join(ORIGINAL, f)) !== sha(join(root, f)));
    eq(differ, [], 'media files that differ from the original or are not in it');
    note(`${wanted.length} files compared by SHA-256`);
  });
  test('everything left behind is unreferenced: pictures of people, name clips and unused art are not asked for by any code or list', () => {
    const left = oAssets.filter((f) => !wanted.includes(f) && f !== 'assets/audio/manifest.json' && f !== 'assets/music/README-music-links-and-credits.md');
    const haystack = [mainTs, gamesTs, announcerTs, stateTs, swJs, html, css, JSON.stringify(manifest)].join('\n').toLowerCase();
    const asked = left.filter((f) => haystack.includes(f.toLowerCase()) || (!/^assets\/audio\//.test(f) && haystack.includes(`'${f.split('/').pop().toLowerCase()}'`)));
    eq(asked.length, 0, `files left behind that are still referenced (${asked.length})`);
    const oManifest = JSON.parse(readFileSync(join(ORIGINAL, 'assets', 'audio', 'manifest.json'), 'utf8')).clips;
    const dropped = oManifest.filter((c) => !manifest.clips.includes(c));
    eq(manifest.clips.filter((c) => !oManifest.includes(c)), [], 'clips listed here that the original does not have (nothing new may be recorded)');
    const byKind = { nameValue: dropped.filter((c) => /^val__name__/i.test(c)).length, nameLine: dropped.filter((c) => !/^val__/i.test(c) && A.showsName(cues.find((id) => id.toLowerCase() === A.cueOfClip(c.toLowerCase())) ?? '')).length };
    note(`${left.length} of the original's ${oAssets.length} asset files are left behind; ${dropped.length} clips dropped from the list: ${byKind.nameValue} clips of a name on its own, ${byKind.nameLine} takes of lines that say a name, ${dropped.length - byKind.nameValue - byKind.nameLine} other`);
    if (has('DELETIONS.md')) { const d = read('DELETIONS.md'); for (const n of [left.length, dropped.length, byKind.nameValue, byKind.nameLine, manifest.clips.length, oManifest.length]) ok(new RegExp(`(?<![0-9,])${n.toLocaleString('en-US').replace(',', ',?')}(?![0-9])`).test(d), `DELETIONS.md does not give the count ${n}`); }
  });
  test('the original checkout is untouched by anything in this folder', () => {
    let status;
    try { status = execFileSync('git', ['-C', ORIGINAL, 'status', '--porcelain'], { stdio: 'pipe' }).toString(); } catch { return skip('the original checkout is untouched', 'git is not available here, or the original is not a git checkout.'); }
    eq(status.trim(), '', 'changes in the original checkout');
    note(`git status in the original: clean (HEAD ${execFileSync('git', ['-C', ORIGINAL, 'rev-parse', '--short', 'HEAD'], { stdio: 'pipe' }).toString().trim()})`);
  });
}

console.log(`\n${passed} passed, ${failures.length} failed${skipped ? `, ${skipped} skipped` : ''}`);
if (failures.length) { console.log(failures.map((f) => ` - ${f}`).join('\n')); process.exit(1); }
