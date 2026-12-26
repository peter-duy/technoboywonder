# What this repository carries from the original show, and what it must never carry

The public build is made from a private show that had a fixed cast. This file is the list for whoever assembles the repository: what comes across from a checkout of the original, and what stays behind. It names no one. Every path below is a folder, a pattern or a file that has no person's name in it; the exact file-by-file list is printed on your own machine by the tool, because the original's file names are people's names.

## How to assemble

The ZIP holds every code and text file at its place in the repository. It holds no media. Bring the media in from a checkout of the original with the tool, which works from an allow-list and only ever reads the original:

```
node tools/assemble.mjs <path to the original checkout> --dry-run     # says what it would copy
node tools/assemble.mjs <path to the original checkout> --list        # also prints every file left behind
node tools/assemble.mjs <path to the original checkout>               # copies
node docs/verify-public.mjs --original <path to the original checkout>
```

Do **not** copy the original's `assets/` folder by hand, and do not copy the original's `assets/audio/manifest.json`: this repository has its own. The tool refuses to copy anything under `assets/players*`, anything named `assets/cast-*` and any `val__name__` clip, whatever a list says.

## The numbers

Counted against the original at commit `b978d07` (18 Dec 2026).

| | Files | Size |
|---|---|---|
| Asset files in the original | 1,293 | 169.3 MB |
| Carried into this repository | 497 | 86.9 MB |
| Replaced (the clip list, `assets/audio/manifest.json`) | 1 | |
| **Left behind** | **795** | **82.4 MB** |

## Left behind: pictures and video of people (52 files)

None of these is referenced by any code, style or list in this repository. The app has no bundled faces at all: a player's picture is a photo chosen on the player's own device.

| Path or pattern in the original | Files | What it is |
|---|---|---|
| `assets/players-3d/*.webp` | 12 | A rendered portrait of each cast member |
| `assets/players-pixel/*.webp` | 12 | A pixel-art portrait of each cast member |
| `assets/players-pixel-sprites/*` (`.png`, `.webp`) | 13 | Animation sprite sheets of the cast |
| `assets/players-animated/*.mp4` | 11 | Animated clips of the cast |
| `assets/cast-render-sheet.webp` | 1 | All the portraits on one sheet |
| `assets/m1-screens-preview.png`, `assets/m2-screens-preview.png` | 2 | Screenshots of the original show with its cast on screen |
| `assets/depth-stage-mockup.webp` | 1 | A design mock-up with a rendered person in it |

## Left behind: narrator clips (731 of the original's 1,207)

This repository's `assets/audio/manifest.json` lists **476** clips. The original's lists 1,207. The 731 that are not carried:

| Pattern in `assets/audio/` | Clips | Why |
|---|---|---|
| `VAL__name__*.mp3` | 16 | A cast member's name or nickname, said on its own. The app can no longer even form this file name. |
| `<cue-id>__*.mp3` for the 33 cue ids below | 712 | A whole line recorded with a cast member's name in it (one take per person, or per pair of people). The original writes these file names in lower case (`entry-04__…`, `game2-live-01__…`). |
| `app-entry-min-01__four.mp3` | 1 | Says the show needs at least four contestants. The public build needs two. |
| `GAME7-RESULT-02.s1.mp3`, `FINALE-02.s2.mp3` | 2 | Two short pieces whose recordings hold more than their scripted words (false starts before "Team Santa," and "Team Grinch,"). What they say could not be vouched for, so they are not shipped; the app plays the same two words from the leaderboard line's recordings instead (`BOARD-02.s1`, `BOARD-02.s2`). |

The 33 cue ids whose whole-line takes all say a name (every file that starts with one of these, in either case, and `__`):

```
APP-ROUND-SOLD-01    APP-SNIPE-AGAIN-01   APP-SUDDEN-SENDS-01  APP-SWAP-LOT-01      APP-SWAP-SENDS-01
ENTRY-04             ENTRY-05             ENTRY-06             ENTRY-07             ENTRY-09
FINALE-08            GAME2-END-01         GAME2-LIVE-01        GAME2-RESULT-01      GAME2-RESULT-03
GAME2-RESULT-04      GAME2-RESULT-05      GAME4-LIVE-01        GAME4-RESULT-01      GAME4-RESULT-03
GAME4-RESULT-04      GAME6-LIVE-01        GAME8-LIVE-02        GAME9-LIVE-01        INTRO-08
INTRO-09             SELL-03              SELL-04              SELL-05              SWAP-02
SWAP-03              SYS-07               SYS-08
```

Seven more lines show a name but never had a whole-line recording (`APP-DRAFT-ROSTER-01`, `APP-DRAFT-ROSTER-02`, `APP-DRAFT-SWAP-01`, `GAME7-LIVE-01`, `GAME7-LIVE-02`, `GAME7-RESULT-03`, `GAME7-RESULT-04`). Their only recordings are pieces of the fixed words between the names, such as "Team Santa", "Leg" and "Chopsticks ready". Those pieces are kept and are what the narrator says in place of the names.

### What is kept, and why it is safe

| Kind | Clips | Example |
|---|---|---|
| Fixed lines with nothing to fill in | 202 | `OPEN-01.mp3` |
| Lines recorded once per team, number, box letter or game | 173 | `GAME5-RESULT-01__santa.mp3` |
| Pieces of fixed words | 18 | `BOARD-02.s1.mp3` ("Team Santa,") |
| Numbers zero to eighty, "Santa", "Grinch" | 83 | `VAL__say__twenty-six.mp3` |

A whole-line recording is kept only for a line that has no name placeholder in the script, so its words are the script's words and its values are numbers, teams, letters and titles. Every one of the 476 was also run through a speech recogniser: none was heard to contain a name of the original cast, and the 202 fixed lines were heard as their scripted words.

## Left behind: art and music nothing uses (12 files)

| Path in the original | Files | Why |
|---|---|---|
| `assets/backdrops/backdrop-01-opening-selection.webp`, `-03-rps`, `-04-match-the-cup`, `-05-sniper`, `-06-touchdowns`, `-07-grab-the-mic`, `-08-scoreboard`, `-09-final-winner` | 8 | Second copies of the backdrops under longer names. The public build asks for each scene once, as `backdrop-01.webp` to `backdrop-09.webp`. |
| `assets/backdrop-samples/*.webp` | 3 | Early design samples. |
| `assets/music/intermission.mp3` | 1 | Not used by the show (the five-second version is). |

## Carried across (497 files)

| Path | Files |
|---|---|
| `assets/opening.png` | 1 |
| `assets/backdrops/backdrop-01.webp` to `backdrop-09.webp` | 9 |
| `assets/music/backdrop-01.mp3` to `backdrop-09.mp3`, `intermission-5-seconds.mp3` | 10 |
| `assets/music/README-music-links-and-credits.md` (the music licence asks for the credits) | 1 |
| `assets/audio/*.mp3`, exactly the 476 files named in this repository's `assets/audio/manifest.json` | 476 |

All of them are byte-for-byte the original's files. Nothing was recorded, generated or edited for the public build.

## Code and documents of the original that are not in this repository

Every code file here was rewritten for the public build from the original's file of the same name; nothing is copied unread. These original files have no counterpart here and must not be added:

| Original file | Why not |
|---|---|
| `README.md` | Describes the private show and its cast. This repository has its own. |
| `music.js` | An unused helper. |
| `docs/elevenlabs-cues.json` | The recording list, which spells out every name clip. No clips are generated for the public build. |
| `docs/announcer-script.md`, `docs/joe-audio-variants.md`, `docs/player-flow.md`, `docs/winner-screen-plan.md`, `docs/animated-instructions.md`, `docs/milestone-1.md`, `docs/milestone-2.md`, `docs/milestone-3.md`, `docs/morning-report-dec15.md`, `docs/full-build-prompt-and-resources.md`, `docs/claude-starter-prompt.md`, `docs/design-direction.md`, `docs/backdrop-list.md`, `docs/backdrop-art-direction-v2.md` | Working notes of the private show. Several name the cast. |

Kept from the original's `docs/`: `materials-and-setup.md` and `qr-reference.json` (both unchanged); `elevenlabs-lines.txt` (the script: its 274 lines are unchanged, the notes above them are new); `swap-sell-mechanics.md` (two names removed from its opening, a section on small lineups added); `build-cues.mjs`, `verify-m1.mjs` and `verify-m2.mjs` (adapted to the public build).

## Entries removed from the clip list

`assets/audio/manifest.json` in this repository is the original's list minus the 731 entries above, in the same order, with `"words": "v19"` unchanged. No entry was added or renamed. To see the removed entries by name on your own machine:

```
node tools/assemble.mjs <path to the original checkout> --dry-run --list | grep "left: assets/audio/"
```

## After assembling

`node docs/verify-public.mjs --original <path>` then checks, among other things, that no picture of a person is in the folder, that the audio folder and the clip list agree exactly, that every carried file is identical to the original's, that every file left behind is unreferenced, that the counts in this file are still right, and that no name from the original's cast list is written anywhere in the repository: not in code, captions, documents, the clip list or a file name.
