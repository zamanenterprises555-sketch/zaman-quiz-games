# Zaman Quiz Games

ഒരേ ആപ്പിൽ നാല് ഗെയിമുകൾ: **ക്രിക്കറ്റ് ക്വിസ്**, **ഫുട്ബോൾ ക്വിസ്**, **റിപ്പയർ റാലി**, **ട്രഷർ ഹണ്ട്**.
One installable PWA (one `manifest.json`, one `sw.js`) with a simple home screen and the three games, each in its own folder.

Live: https://zamanenterprises555-sketch.github.io/zaman-quiz-games/

| Folder | Game | Source repo (still live, unchanged) |
|---|---|---|
| `cricket/` | Zaman Cricket Quiz | zaman-cricket-quiz |
| `football/` | Zaman Football Quiz | zaman-football-quiz |
| `rally/` | Zaman Repair Rally | zaman-repair-rally |
| `treasure/` | Zaman Treasure Hunt (v1.3.2) | built here: `treasure/src/` + shared admin/question code of `rally/app.js` (`tools/build_treasure.py`) |

* Each game is copied unchanged (rooms, admin / sub-admin logic, verify queue, takeover, score cards …). Only the page head
  (manifest link) and a "🏠 Home" bar were added, and the game's own service-worker registration was removed (`tools/sync_games.py`).
* Same Firebase project and same database paths as the old apps, so existing data, admins and rooms keep working.
* Same origin as the old apps, so browser-saved admin sessions carry over.

## Firebase rules
`database.rules.json` (readable) and `rules-min.json` (one line, < 19,000 chars) contain the rules for **all four** games
(cricket `rooms`/`chat`, rally `rally*`, football `footballRooms`/`footballChat`, treasure `treasureRooms` from `tools/treasure.rules.json`). Publish `rules-min.json` in
Firebase Console → Realtime Database → Rules. Rebuild with `python3 tools/build_rules.py`. No PIN or secret is stored here.

## Tools / tests
* `tools/sync_games.py` – copy the games from their repos and apply the small patches.
* `tools/build_rules.py` – merge + minify the rules.
* `tests/hub.e2e.js` – phone-size checks (home, back bar, one manifest/service worker, room creation) on the Firebase **emulator** only.
  The games' own test suites run against `/cricket/`, `/football/`, `/rally/` via `BASE=…`.

## Treasure Hunt
* Same question store as Repair Rally (rallyQ/, rallyImg/, rallySlot/, rallyPend/, admins rallyAdmin/, rallyAd/…), both ways. Rooms in `treasureRooms/`.
* Read aloud (Web Speech API, ml-IN / en-IN) until every word matches → a typed answer box (no options; checked in the phone by `treasure/answer.js`: English ↔ Malayalam sound, synonyms, numbers/units, small typos; the right answer is shown after a wrong one) → 5 doors, treasure behind door 5. Turn order by reading speed.
* v1.3.0 Final Round (door 5 = treasure door): every player at door 5 gets his OWN question (not the 4 shared ones, not another player's; a small set reshuffles). One try: wrong = no right answer shown, door stays shut, turn passes at once. Right = door 5 opens with the answer time; when everybody had a turn the FASTEST right answer takes the treasure (tie: smaller total reading time, then order). Nobody right = the final round repeats with new questions. New `g` fields (`fq`, `fr`, `fu`, `seed`, `frep`) need no Firebase rules change.
* v1.3.1 Reading check: Unicode bold letters (NFKC), anusvara ം + consonant = nasal conjunct (കംപോണന്റ് = കമ്പോണന്റ്), Malayalam-written English words heard in English letters (കപ്പാസിറ്റർ = capacitor), doubled / close consonants in longer words. Wrong or skipped words still fail.
* v1.3.2 Live listening: the mic streams interim text (shown on screen) and switches off the instant the whole question is read; «⏹️ വായിച്ചു കഴിഞ്ഞു» (ZSpeech.finish, max 600 ms) checks what was heard so far. No silence timer.
* Edit `treasure/src/*.js`, then `python3 tools/build_treasure.py` (also after rally/app.js changes).
* Tests: `node tests/treasure.engine.test.js`; `node tests/treasure.speech.test.js`; `node tests/treasure.answer.test.js`; `tests/treasure.e2e.js` (emulator + fake mic `localStorage.zth_mock=1`, `ZTH.say(text)`).
