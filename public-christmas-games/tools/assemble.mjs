#!/usr/bin/env node
/* The North Pole Games (public build) — tools/assemble.mjs
   Brings the retained media into this folder from a checkout of the original show. Plain Node 18+, no dependencies.

     node tools/assemble.mjs <path-to-original-checkout>            copy what this build uses
     node tools/assemble.mjs <path-to-original-checkout> --dry-run  say what would be copied, write nothing
     node tools/assemble.mjs <path-to-original-checkout> --list     also print every original asset that is left behind

   It works from an allow-list, never a delete-list: a file is copied only if this build's own code or its clip
   manifest names it. So nothing that shows or says a person can come across by accident:
     - no player picture of any kind is on the list (this build has no bundled faces at all);
     - a voice clip is copied only if assets/audio/manifest.json in THIS folder lists it, and that manifest holds
       no clip of a name (docs/verify-public.mjs proves it).
   The original checkout is only ever read. Nothing is written into it, renamed in it or deleted from it. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const from = args.find((a) => !a.startsWith('--'));
const dry = args.includes('--dry-run');
const list = args.includes('--list');
if (!from) {
  console.error('Usage: node tools/assemble.mjs <path-to-original-checkout> [--dry-run] [--list]');
  process.exit(2);
}
const original = resolve(from);
const inside = (child, parent) => child === parent || child.startsWith(parent + sep);
if (!existsSync(join(original, 'assets', 'audio', 'manifest.json')) || !existsSync(join(original, 'src'))) {
  console.error(`${original} does not look like a checkout of the original show (no assets/audio/manifest.json).`);
  process.exit(2);
}
if (inside(here, original) || inside(original, here)) {
  console.error('This folder and the original checkout must be two separate folders. Nothing was copied.');
  process.exit(2);
}
if (!existsSync(join(here, 'src', 'games.js')) || !existsSync(join(here, 'src', 'announcer.js'))) {
  console.error('src/games.js and src/announcer.js are missing here. Compile first: npx -p typescript tsc');
  process.exit(2);
}

const G = await import(join(here, 'src', 'games.js'));
const A = await import(join(here, 'src', 'announcer.js'));
const manifest = JSON.parse(readFileSync(join(here, 'assets', 'audio', 'manifest.json'), 'utf8'));

/** Everything this build can ask the server for, as paths under assets/. */
const wanted = new Map(); // path -> why
for (const p of G.backdropManifest()) wanted.set(p, 'backdrop');
for (const f of A.MUSIC_FILES) wanted.set(A.MUSIC_BASE + f, 'music');
wanted.set('assets/music/README-music-links-and-credits.md', 'music credits (the licence asks for them)');
for (const c of manifest.clips) wanted.set(A.VOICE_CLIP_BASE + c, 'announcer clip');

/** Belt and braces: none of these may ever be copied, whatever a list says. */
const never = [/^assets\/players[^/]*\//i, /^assets\/audio\/val__name__/i, /^assets\/cast-/i];

let copied = 0;
let bytes = 0;
const absent = [];
for (const [path, why] of wanted) {
  if (never.some((rx) => rx.test(path))) {
    console.error(`Refusing to copy ${path}: it is a picture or a clip of a person. Nothing more was copied.`);
    process.exit(1);
  }
  const src = join(original, ...path.split('/'));
  if (!existsSync(src) || !statSync(src).isFile()) {
    absent.push(path);
    continue;
  }
  const dst = join(here, ...path.split('/'));
  if (!dry) {
    mkdirSync(dirname(dst), { recursive: true });
    copyFileSync(src, dst);
  }
  copied++;
  bytes += statSync(src).size;
}

/** Every file under the original's assets/ that is not on the list stays behind. */
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const all = walk(join(original, 'assets')).map((f) => relative(original, f).split(sep).join('/'));
const left = all.filter((p) => !wanted.has(p) && p !== 'assets/audio/manifest.json');
const group = (p) => {
  const parts = p.split('/');
  return parts.length > 2 ? `${parts[0]}/${parts[1]}/` : p;
};
const groups = new Map();
for (const p of left) groups.set(group(p), (groups.get(group(p)) ?? 0) + 1);

console.log(`${dry ? 'Would copy' : 'Copied'} ${copied} files, ${(bytes / 1048576).toFixed(1)} MB, from ${original}`);
console.log(`Left behind: ${left.length} of the original's ${all.length} asset files.`);
for (const [g, n] of [...groups].sort()) console.log(`  ${String(n).padStart(4)}  ${g}${g.endsWith('/') ? '…' : ''}`);
if (list) for (const p of left.sort()) console.log(`    left: ${p}`);
if (absent.length) {
  console.error(`\n${absent.length} file(s) this build needs are not in the original checkout:`);
  for (const p of absent) console.error(`  missing: ${p}`);
  process.exit(1);
}
console.log(dry ? '\nDry run: nothing was written.' : '\nDone. Now run: node docs/verify-public.mjs');
