# The North Pole Games

An announcer-led Christmas game night for one room. Eight party games, eighty points, Team Santa against Team Grinch. The games are played for real, in the room; this page runs the show around them: it takes the lineup, deals the teams, explains each game, keeps the clocks, narrates, and keeps the score.

It starts with nobody in it. You type your own players' names and, if you like, pick a photo for each from the device you are holding. Names and photos stay on that device. Nothing is uploaded: there is no server to upload to.

- **Play it:** https://peter-duy.github.io/public-christmas-games/
- **Players:** 2 to 12
- **Needs:** one phone, tablet or laptop (mirrored to a TV if you have one) and a few household props, listed in [docs/materials-and-setup.md](docs/materials-and-setup.md)

## Adding your players

1. Open the page and tap **Start the show**.
2. Type a name (up to 24 characters; a first name is enough) and tap **Scan**.
3. To give the player a face, tap **Add a photo** before you scan and choose a picture from the device. On a small screen the same control is the camera badge on the scanner card; tapping the card itself works too.
   - The photo is cropped to a square from the middle. The two arrows slide the square along the picture if the face is off to one side.
   - The **✕** button (**Remove**) takes the photo away again. A photo is optional: a player without one gets a card with their initials.
4. The player joins the lineup at the bottom of the screen. Repeat for everyone, then tap **Lineup done**.

Rules of the lineup:

- **Two players at least, twelve at most.** With one player "Lineup done" is refused. A thirteenth is refused with the message *The lineup is full: 12 players is the most.*
- **Each name once.** Typing a name that is already in the lineup (in any mix of capitals or accents) does not add a second player. Add an initial if two people share a name.
- **Change someone:** tap their card in the lineup. You can change the name, change or remove the photo, or tap **Remove player**.
- **Reset everybody:** press and hold. The lineup is emptied and every photo is deleted from the device.
- After the show has started, the host menu (hold the red Santa badge, top left, or press **H**) has a **Players** tab where a name or a photo can still be corrected. Nobody can be added or removed mid-show.

## Your names and photos never leave the device

- A photo is opened by the page itself, turned upright, cropped square, shrunk to at most 640 × 640 pixels and re-encoded. That copy is kept in the browser's own storage on the device (IndexedDB). Re-encoding also leaves behind whatever the camera wrote into the original file, such as the place and time it was taken.
- Names, teams and scores are kept in the same browser (local storage), so a refresh or a closed tab does not lose the night.
- **Nothing is sent anywhere.** The page has no backend, no account, no analytics and no tracking, and it requests nothing but its own files (the page, the artwork, the music and the narrator's recordings). The repository contains no player's photo and never will: there is nowhere in it for one to go.
- Because everything is kept per device and per browser, players added on one phone do not appear on another, and private browsing may forget them when the window closes.

To remove people from a device:

| What you want | Where | What it does |
|---|---|---|
| Take one person out | Tap their card, **Remove player** | Removes them and deletes their photo. |
| Empty the lineup | **Reset everybody** (press and hold), on the entry screen | Removes every player, deletes every photo and every saved copy of the lineup. |
| Begin a new night | Host menu, **Show**, **Start over…** | Removes players, teams and scores and deletes every photo. One snapshot of names and scores is kept so a mistaken tap can be undone. |
| Leave no trace | Host menu, **Show**, **Hold: delete saved copies** | Deletes that snapshot and the backup of the last save. Clearing the site's data in the browser does the same and more. |

## Teams

After the opening speech the app shuffles everyone into Team Santa (red) and Team Grinch (green). The teams are always within one player of each other and neither can be empty. Before you lock them, the host can still decide who goes where:

- **Trade two:** tap a player on each team and they change places.
- **Move one:** with an odd number of players, tap someone on the larger team, then **Move to Santa** or **Move to Grinch**.
- **Hold: shuffle again** deals new teams.
- Host menu, **Pairs**, before the shuffle: mark two players to be kept together or kept apart.
- **Lock teams** starts the night. From then on, sides change only in the two swaps.

## The eight games

Every game is worth ten points. Supplies and room setup are in [docs/materials-and-setup.md](docs/materials-and-setup.md).

| # | Game | How it is played | Scoring |
|---|---|---|---|
| 1 | Christmas Rock Paper Scissors | A knockout bracket, best of three throws. | Champion's team 5, runner-up 3, each losing semifinalist 1 |
| 2 | Match the Cup | Eight cups, four hidden pairs; teams take turns picking two. | 2 a pair, 2 bonus for most pairs; two pairs each is 5–5 |
| 3 | Candy Cane Sniper | Three underhand throws each into a bucket. | Ten split by each team's hit rate |
| 4 | Team Tic Tac Toe | A cup-flip relay onto a real grid; the host taps the winner. | Winner 7, other team 3; a draw is 5 each |
| 5 | Ball Roll | One roll each along a table into taped zones. | Ten split by each team's average roll |
| 6 | Chopstick Cup | Fifteen-second chopstick relay legs. | Ten split by items per player |
| 7 | Wrap a Teammate | Two minutes to gift-wrap a teammate; the host judges. | Winner 7, other team 3; a tie is 5 each |
| 8 | Grab the Mic | The app picks the singer and shows a word; sing three words of a song. | Ten split by songs landed |

Two twists run through the night, both explained by the narrator and written up in [docs/swap-sell-mechanics.md](docs/swap-sell-mechanics.md):

- **Swap:** after games 2 and 4 each team sends one of its own across to the other side.
- **Sell:** before games 2 to 8 one player on the trailing team may sell the game: their team banks 4 points, they sit the game out, and the other team plays for 6 at most.

At the end the higher score wins, a level score goes to one sudden-death word, and the Most Valuable Player is named.

With a very small lineup, three things are worth knowing: the opening bracket pays 8 points with two players and 9 with three (there are no losing semifinalists to take the last points), a team of one is never offered a sale, and in Wrap a Teammate a team of one wraps itself.

## The narrator: Joe, or silence

The show is narrated by recorded lines ("Grandfather Joe"), with captions for every line. **He is the only voice this app has. It is Joe or silence:**

- a line that has a recording plays the recording;
- a line that has no recording is shown as its caption, held long enough to read, and nothing is heard. The show moves on by itself exactly as it does for a spoken line, and Freeze, Replay, Skip and the timers behave the same;
- there is **no text-to-speech** anywhere in the app. The device's own voice is never used: not for a line without a recording, not for a name, not when a recording fails to load, and not through any setting. There is no voice picker and no narrator choice, because there is nothing to choose.

Music and sound effects are separate from the narrator and have their own switches (host menu, **Sound**, **Mix**).

**Players' names are shown on screen and are never spoken.** There is no recording of any name in this app. Where a line shows a name, the narrator says a name-free recording of the same moment when one exists: the card says *"Ada… Team Santa!"* and the voice says *"Team Santa!"*; the caption says *"Bo takes the throw!"* and the voice calls the team. Where no recorded words fit, the line is its caption alone.

What is silent in practice: lines that show a name and have no recorded team call (for example *"Identity confirmed. Welcome, Ada!"*), the two team lists at the end of the draft, the line that asks for at least two contestants, and a score read-out for a split that was never recorded (a sold game, or the opening bracket with two or three players). Every one of the 202 fixed lines of the script has its recording.

## Running the show

- The big button at the bottom is always the next step. **Freeze** pauses everything, **Replay** says the last line again, **Skip** jumps past narration, **Undo** takes back the last ruling.
- Keyboard: **Enter** or **Space** next step, **U** undo, **R** replay, **S** skip, **M** mute, **H** host menu, **Esc** freeze.
- Host menu: **Sound** (the narrator on or off, a sound check, music, effects), **Players**, **Pairs**, **Score** (corrections and the ledger), **Show** (reduce motion, self-test, offline copy, end the game early, start over).
- The page keeps working without a connection once it has loaded fully one time; the host menu shows the progress of the offline copy.
- The camera is used for one thing only, and only if you tap **Start scanner** on the ready screen: reading the on-screen code when the phone is mirrored to a TV. Nothing is recorded, and **Start** does the same job without it.

## For developers

Plain HTML, CSS and TypeScript. No framework, no bundler, no dependencies, no build service: GitHub Pages serves the repository as it is.

```
index.html            the one page
css/styles.css        all styles
src/state.ts          the show's state: reducer, score ledger, timers, saving
src/games.ts          the eight games' rules and scoring, the ready code
src/announcer.ts      the script, the narration rules, audio
src/main.ts           screens, flow, photos
src/*.js              the same four files, compiled, committed next to their sources
sw.js                 offline copy
assets/               artwork, music and the narrator's recordings (see DELETIONS.md)
docs/                 the script, the rule write-ups and the check scripts
tools/                assembling the media, and an optional browser check
```

Change a `.ts` file, then compile so the `.js` beside it matches:

```
npx -p typescript tsc -p tsconfig.json
```

Checks (Node 20 or later, nothing to install):

```
node docs/build-cues.mjs --check    # the script in src/announcer.ts is docs/elevenlabs-lines.txt
node docs/verify-m1.mjs             # state, draft, ledger, narration rules, audio engine
node docs/verify-m2.mjs             # all eight games, whole nights, 2 to 12 players
node docs/verify-public.mjs         # the public build's audit: nobody in it, Joe or silence (fails on any text-to-speech), no voice says a name, nothing leaves the device
```

`tools/browser-check.mjs` drives the real page in a browser (adding players with photos, refresh, reset, twelve players, whole nights). It is optional and needs Playwright. [VERIFICATION.md](VERIFICATION.md) has the results and the manual test steps; [DELETIONS.md](DELETIONS.md) says exactly which media this repository carries and which it must never carry.

## Credits

Music: Kevin MacLeod (incompetech.com), licensed under CC BY 4.0. Track titles and links are in `assets/music/README-music-links-and-credits.md`.
