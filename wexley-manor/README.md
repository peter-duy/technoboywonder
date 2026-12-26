# Wexley Manor: how to run the night

A 1920s manor murder mystery for 6 to 10 guests. The TV is the host screen; every guest's phone is a private dossier.
Everything is in one file, `index.html`. Folders sit next to it: `assets/cast/` (the portraits), `assets/voice/` (Grandfather Joe's recordings) and
`assets/music/` (the background music).

## Before guests arrive

1. **Host the file.** Put `index.html` on any static web host, so phones can open the same address as the TV.
   Opened straight from a disk it still runs on the TV, but phones cannot reach it.
2. **Link the phones (recommended).** Follow "The phone bridge" below and paste the address into `SYNC_ENDPOINT`
   in the CONFIG block at the very top of `index.html`. Then portraits light up as guests sit down, phones follow the
   TV by themselves, and accusations arrive from the phones.
   **Without a bridge the night still works:** phones join with the room code, the TV shows an act word that opens each
   act on the phones, and the host enters accusations on the TV. Tabs in the same browser as the TV sync on their own.
3. **Portraits.** The approved portraits live in `assets/cast/`, named exactly:
   `arwen.jpg`, `joe.jpg`, `kaden.jpg`, `kady.jpg`, `kayla.jpg`, `kevin.jpg`, `khoi.jpg`, `my.jpg`, `mykhanh.jpg`, `tali.jpg`.
   Keep that folder beside `index.html` when you host it. Each portrait is shown as supplied; nothing is drawn over it.
   Replacing a file replaces that portrait. A smaller copy of each is also built into `index.html`, used only when the
   folder is not there. Shirley has no portrait and shows a monogram, never a made-up face;
   add `shirley.jpg` to the folder to give one. In the small round spots a head-and-shoulders
   window of the same picture is shown; if a face sits off-centre there, set `x`, `y`, `zoom` in `CAST_PHOTO_TUNE`.
4. **Joe's voice.** All 73 lines are recorded in `assets/voice/` as `joe-<id>.mp3` and play on the TV; every line also
   shows as a caption. Use **Mute Joe** on the TV to silence him.
5. **Music.** "Covert Affair" (see attribution below) loops quietly on the TV only, never on guests' phones. Use
**Mute music** / **Music on** beside **Mute Joe**; the choice is remembered on that screen.
6. **Look around first.** To see a guest's phone without a phone, press **Try a phone on this screen** on the TV.

## The night (about 67 minutes at the standard pace)

1. On the TV choose **This screen is the TV**. Tap portraits until the guest list is right (6 to 10; Shirley starts off).
   Pick interrogation lengths: short 5/5/4 min, standard 8/8/6 min, long 12/12/8 min. Press **Open the doors**.
2. **Lobby.** Guests scan the QR code (or open the address and type the room code) and tap their own name.
   Press **Begin the evening**.
3. **Introductions.** One slide per guest: they stand and introduce their character. Then the house rules.
4. **The body.** Secrets are dealt to the phones. One guest learns they are the killer.
5. **Three acts.** In each act read the evidence cards aloud one at a time (**Next evidence**), then
   **Open the interrogation**: the timer runs, new private cards reach the phones, Joe prompts the room.
   Tap any fact on the TV to pin it. **End interrogation** moves on.
6. **Accusations.** Every guest names the killer, the weapon and the motive on their phone. No phone, or no bridge:
   **Enter one on this screen**. Press **Reveal**.
7. **Reveal.** Step through it: when, how, why, each alibi, then the killer. Then **Show the scores**.
8. **Play again with a new mystery** deals a new room and a different killer; linked phones follow automatically
   (unlinked phones type the new code). Scores add up through the night.

Keys on the TV: Right arrow next, Left arrow back, P pause, M mute Joe, F full screen.
A refresh is safe at any time: the TV and every phone come back where they were.

## House rules (also on the TV)

- One guest is the killer and acted alone.
- Evidence on the TV is always true. The staff never lie.
- Phone cards are true. Innocents may hide their secret but must not lie about where they were or what their cards say.
- The killer may lie about anything.
- The clocks chime every quarter hour from 9:30 to 10:45; at each chime every guest is in exactly one room.
- The killer was alone when taking the weapon, alone in the Study at the fatal chime, and alone hiding the gloves.
  Anyone placed somewhere else, or in company, at one of those chimes is innocent.

## Scoring

| For | Points |
| --- | --- |
| Naming the killer | 100 |
| Naming the weapon | 20 |
| Naming the motive | 20 |
| Sealing any accusation at all | 10 |
| The killer, for each detective who accused somebody else | 30 |

Change the numbers in `SCORING` in the CONFIG block if you like.

## If something goes wrong

- **A phone is behind or not linked:** in its Clues tab, type the act word shown on the TV during the interrogation
  (and the finale word shown at the unmasking).
- **Two phones want the same guest:** the second is asked before it takes the seat.
- **The bridge drops out:** the TV says "Reconnecting" and carries on; phones catch up when it returns, or use the act word.
- **Wrong guest list after the doors opened:** Change guests, then Open the doors again. The room code changes.

## Limits worth knowing

- The room code is the mystery: a guest who reads the page source on purpose could work out the killer. It is built for friends.
- Without a bridge, only tabs in the TV's own browser sync. Other phones use the room code and the act words.
- One phone identity per browser: two tabs in one browser are the same guest.

## Grandfather Joe's lines (73)

File names are exact. Folder: `assets/voice/`.

| File | Caption (what Joe says) |
| --- | --- |
| `joe-welcome.mp3` | Good evening, and welcome to Wexley Manor. I am Grandfather Joe. I have wound the clocks in this house for fifty years, and tonight they are counting down to murder. |
| `joe-lobby.mp3` | Find your seat, friends. Scan the code, choose your name, and keep your phone to yourself. Everybody in this house has a secret. |
| `joe-cast.mp3` | Let us meet tonight’s guests. When your portrait comes up, stand and introduce yourself. In character, if you please. |
| `joe-rules.mp3` | House rules. The evidence on this screen never lies. The staff never lie. The innocent may hide a secret, but must tell the truth about where they were. The killer may lie about everything. |
| `joe-chimes.mp3` | Mind the clocks. They chime every quarter hour, and every one of you knows exactly where you stood at each chime, from half past nine to a quarter to eleven. |
| `joe-body.mp3` | Eleven o’clock. A scream from the study. Augustus Wexley, master of this house, is dead on his own carpet. And nobody has left the grounds. |
| `joe-among.mp3` | The gates are locked. The killer is in this room, holding a phone, wearing an innocent face. |
| `joe-phones.mp3` | Look at your phones now. One of you has just learned something terrible about yourself. |
| `joe-act1.mp3` | Act One. The body in the study. Here is what the Inspector found. |
| `joe-act2.mp3` | Act Two. The household speaks. Cooks and footmen see more than you would think. |
| `joe-act3.mp3` | Act Three. The last thread. Pull it, and the whole lie comes apart. |
| `joe-clue-a.mp3` | A new piece of evidence. |
| `joe-clue-b.mp3` | Take note of this one. |
| `joe-clue-c.mp3` | Now this is interesting. |
| `joe-private.mp3` | New cards have been dealt to your phones. Read them. Guard them. Or trade them, if you dare. |
| `joe-interro1.mp3` | Interrogation is open. Ask each other where you were at every chime. Somebody’s story will not hold. |
| `joe-interro2.mp3` | Second interrogation. You know more now. Press the ones with nobody to vouch for them. |
| `joe-interro3.mp3` | Final interrogation. This is your last chance to break an alibi. |
| `joe-prompt-1.mp3` | Ask someone: who can vouch for you at the fatal chime? |
| `joe-prompt-2.mp3` | Somebody here quarrelled with Wexley tonight. Ask who. |
| `joe-prompt-3.mp3` | If you were alone at any chime, now is the time to explain yourself. |
| `joe-prompt-4.mp3` | Rumors are flying. If you saw something that looks bad for another guest, say it out loud. |
| `joe-prompt-5.mp3` | Ask the quietest person in the room a question. Silence is a kind of alibi, and a poor one. |
| `joe-prompt-6.mp3` | Every guest here wanted something from Wexley. Ask your neighbor what it was. |
| `joe-prompt-7.mp3` | Compare stories. Two people in the same room should remember each other. |
| `joe-prompt-8.mp3` | Remember, the staff never lie. Does anybody’s story disagree with the staff? |
| `joe-prompt-9.mp3` | Who was nearest the weapon? Who was nearest the study? Start there. |
| `joe-prompt-10.mp3` | If somebody changes their story, write it down. |
| `joe-prompt-11.mp3` | You may know another guest’s secret by now. Use it kindly. Or don’t. |
| `joe-prompt-12.mp3` | Look around. Who is enjoying this a little too much? |
| `joe-minute.mp3` | One minute left. |
| `joe-timeup.mp3` | Time. Glasses down, mouths closed. |
| `joe-accuse.mp3` | The hour of accusation. On your phone, name the killer, the weapon and the motive. Choose well. You only get one. |
| `joe-waiting.mp3` | We are still waiting on a few of you. The clock is not. |
| `joe-sealed.mp3` | All accusations are sealed. |
| `joe-reveal.mp3` | Now let us walk through the evening as it truly happened, clue by clue. |
| `joe-r-when.mp3` | First, the when. |
| `joe-r-how.mp3` | Next, the how. |
| `joe-r-why.mp3` | Then, the why. |
| `joe-r-alibis.mp3` | Now we clear the innocent, one alibi at a time. |
| `joe-r-gloves.mp3` | One last trail. The gloves. |
| `joe-r-last.mp3` | And so only one guest is left with nobody to vouch for them. |
| `joe-r-drum.mp3` | The killer of Augustus Wexley is… |
| `joe-chime-1.mp3` | Wexley died as the clocks struck a quarter to ten. |
| `joe-chime-2.mp3` | Wexley died as the clocks struck ten. |
| `joe-chime-3.mp3` | Wexley died as the clocks struck a quarter past ten. |
| `joe-chime-4.mp3` | Wexley died as the clocks struck half past ten. |
| `joe-caught.mp3` | The detectives have their killer. Justice, of a sort. |
| `joe-escaped.mp3` | The killer walked right past you. Wexley Manor keeps another secret. |
| `joe-scores.mp3` | And now, the scores. |
| `joe-winner.mp3` | Tonight’s finest mind. Take a bow. |
| `joe-again.mp3` | Another body? Very well. Shuffle the secrets. |
| `joe-goodnight.mp3` | That is all from Wexley Manor. Wind your clocks, lock your doors, and good night. |
| `joe-killer-kevin.mp3` | Kevin, the Bootlegger! |
| `joe-killer-arwen.mp3` | Arwen, the Silver-Screen Star! |
| `joe-killer-kayla.mp3` | Kayla, the Heir! |
| `joe-killer-tali.mp3` | Tali, the Doctor! |
| `joe-killer-kaden.mp3` | Kaden, the Young Inventor! |
| `joe-killer-kady.mp3` | Kady, the Painter! |
| `joe-killer-khoi.mp3` | Khoi, the Chef! |
| `joe-killer-my.mp3` | My, the Couturier! |
| `joe-killer-mykhanh.mp3` | MyKhanh, the Archaeologist! |
| `joe-killer-shirley.mp3` | Shirley, the Mystery Novelist! |
| `joe-weapon-poker.mp3` | The weapon: the fireplace poker, taken from the Library. |
| `joe-weapon-candle.mp3` | The weapon: the silver candlestick, taken from the Dining Room. |
| `joe-weapon-mallet.mp3` | The weapon: the croquet mallet, taken from the Conservatory. |
| `joe-weapon-knife.mp3` | The weapon: the carving knife, taken from the Kitchen. |
| `joe-weapon-sabre.mp3` | The weapon: the cavalry sabre, taken from the Billiard Room. |
| `joe-weapon-icepick.mp3` | The weapon: the ice pick, taken from the Wine Cellar. |
| `joe-motive-money.mp3` | The motive: money. The killer acted to keep Wexley’s papers from ruining them in the morning. |
| `joe-motive-secret.mp3` | The motive: a secret. The killer acted to keep Wexley from telling what he knew. |
| `joe-motive-revenge.mp3` | The motive: revenge. The killer acted to settle an old wrong. |
| `joe-motive-theft.mp3` | The motive: stolen work. The killer acted to take back what Wexley stole. |

## The phone bridge (Google Sheet + Apps Script)

1. Create a new Google Sheet. Open **Extensions > Apps Script**.
2. Delete the sample code, paste the script below, save.
3. **Deploy > New deployment > Web app.** Execute as: **Me**. Who has access: **Anyone**. Deploy, approve, and copy the
   web app address (it ends in `/exec`).
4. Paste it between the quotes of `SYNC_ENDPOINT: ""` at the top of `index.html` and host the file again.
5. On the TV's guest-list screen press **Test the phone link**.

The same script can be copied from the TV: **How to link phones**.

```javascript
/**
 * WEXLEY MANOR — sync bridge (Google Apps Script, bound to a Google Sheet).
 * The TV posts the public game state; phones read it and post their seat claims and accusations.
 * Setup: Google Sheet > Extensions > Apps Script > paste this file > Deploy > New deployment >
 *        Web app > Execute as: Me > Who has access: Anyone > Deploy. Copy the URL ending in /exec
 *        into CONFIG.SYNC_ENDPOINT at the top of index.html.
 * Text cells carry a short prefix (r_, k_, m_, f_) so Sheets never turns a code like 12E45678 into a number.
 * The sheet gets two tabs: "rooms" (one row per game) and "msgs" (phone messages). Nothing personal is stored:
 * room code, first names of characters, votes.
 */
var ROOMS_TAB = 'rooms', MSGS_TAB = 'msgs', BRIDGE_VERSION = 1, CACHE_SECS = 21600, KEEP_MS = 2 * 24 * 3600 * 1000;

function doGet() { return out_({ ok: true, service: 'wexley-bridge', version: BRIDGE_VERSION, now: Date.now() }); }

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad-json' }); }
  try { return out_(handle_(req)); } catch (err2) { return out_({ ok: false, error: String((err2 && err2.message) || err2) }); }
}

function out_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function tab_(name, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); }
  return sh;
}
function roomsTab_() { return tab_(ROOMS_TAB, ['room', 'hostKey', 'version', 'state', 'updated']); }
function msgsTab_() { return tab_(MSGS_TAB, ['room', 'seq', 'id', 'from', 'body', 'time']); }

function handle_(req) {
  var room = String(req.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  if (!room) return { ok: false, error: 'no-room' };
  var cache = CacheService.getScriptCache(), res = { ok: true, now: Date.now() };
  var isHost = req.role === 'host', hasMsgs = req.msgs && req.msgs.length;
  if (isHost || hasMsgs) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (isHost && !hostOk_(room, String(req.hostKey || ''), cache)) return { ok: false, error: 'not-host' };
      if (hasMsgs) res.acked = appendMsgs_(room, req.msgs, cache);
      if (isHost && req.put) putState_(room, String(req.hostKey), req.put, cache);
    } finally { lock.releaseLock(); }
  }
  var st = getState_(room, cache);
  res.v = st ? st.v : 0;
  if (st && st.v > Number(req.sinceV || 0)) res.state = st.state;
  if (isHost) { var m = getMsgs_(room, Number(req.afterMsg || 0), cache); res.msgs = m.list; res.seq = m.seq; }
  return res;
}

/* ---- rooms ---- */
function findRoom_(room) {
  var sh = roomsTab_(), rows = sh.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === 'r_' + room) return { sh: sh, row: i + 1, hostKey: String(rows[i][1]).slice(2), v: Number(rows[i][2]), json: String(rows[i][3]) };
  return { sh: sh, row: 0 };
}
function hostOk_(room, key, cache) {
  if (!key) return false;
  var known = cache.get('h:' + room);
  if (known === null) { var f = findRoom_(room); known = f.row ? f.hostKey : ''; if (known) cache.put('h:' + room, known, CACHE_SECS); }
  return !known || known === key;       // a brand-new room belongs to whoever opens it first
}
function getState_(room, cache) {
  var hit = cache.get('s:' + room);
  if (hit !== null) return JSON.parse(hit);
  var f = findRoom_(room);
  if (!f.row) return null;
  var st = { v: f.v, state: JSON.parse(f.json) };
  cache.put('s:' + room, JSON.stringify(st), CACHE_SECS);
  return st;
}
function putState_(room, key, state, cache) {
  var json = JSON.stringify(state);
  if (json.length > 45000) throw new Error('state-too-big');
  var f = findRoom_(room), v = (f.row ? f.v : 0) + 1, line = ['r_' + room, 'k_' + key, v, json, Date.now()];
  if (f.row) f.sh.getRange(f.row, 1, 1, 5).setValues([line]);
  else { purge_(); f.sh.appendRow(line); }
  cache.put('h:' + room, key, CACHE_SECS);
  cache.put('s:' + room, JSON.stringify({ v: v, state: state }), CACHE_SECS);
  return v;
}

/* ---- phone messages ---- */
function lastSeq_(room, cache) {
  var hit = cache.get('q:' + room);
  if (hit !== null) return Number(hit);
  var rows = msgsTab_().getDataRange().getValues(), seq = 0;
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === 'r_' + room && Number(rows[i][1]) > seq) seq = Number(rows[i][1]);
  cache.put('q:' + room, String(seq), CACHE_SECS);
  return seq;
}
function appendMsgs_(room, msgs, cache) {
  var sh = msgsTab_(), seq = lastSeq_(room, cache), acked = [];
  for (var i = 0; i < msgs.length && i < 50; i++) {
    var m = msgs[i] || {}, body = JSON.stringify(m.body === undefined ? null : m.body);
    if (body.length > 4000) continue;
    seq++;
    sh.appendRow(['r_' + room, seq, 'm_' + String(m.id || ''), 'f_' + String(m.from || ''), body, Date.now()]);
    acked.push(String(m.id || ''));
  }
  cache.put('q:' + room, String(seq), CACHE_SECS);
  return acked;
}
function getMsgs_(room, after, cache) {
  var seq = lastSeq_(room, cache), list = [];
  if (seq <= after) return { list: list, seq: seq };
  var rows = msgsTab_().getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== 'r_' + room || Number(rows[i][1]) <= after) continue;
    list.push({ seq: Number(rows[i][1]), id: String(rows[i][2]).slice(2), from: String(rows[i][3]).slice(2), body: JSON.parse(String(rows[i][4])) });
  }
  list.sort(function (a, b) { return a.seq - b.seq; });
  return { list: list, seq: seq };
}

/* ---- housekeeping: when a new game opens, drop rows older than two days ---- */
function purge_() {
  var cut = Date.now() - KEEP_MS;
  [[roomsTab_(), 4], [msgsTab_(), 5]].forEach(function (pair) {
    var sh = pair[0], rows = sh.getDataRange().getValues(), keep = [rows[0]];
    for (var i = 1; i < rows.length; i++) { var t = Number(rows[i][pair[1]]); if (!(t < cut)) keep.push(rows[i]); }
    if (keep.length === rows.length) return;
    sh.clearContents();
    sh.getRange(1, 1, keep.length, keep[0].length).setValues(keep);
  });
}
```

Embedded typefaces: Limelight (Sorkin Type Co) and Josefin Sans (The Josefin Sans Project Authors), SIL Open Font License 1.1.

Music: "Covert Affair" by Kevin MacLeod, licensed under [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). File: `assets/music/covert-affair.mp3`; it loops at low volume on the TV screen only, with a **Mute music** / **Music on** toggle beside **Mute Joe**.
