# Zaman Quiz Games

ഒരേ ആപ്പിൽ നാല് ഗെയിമുകൾ: **ക്രിക്കറ്റ് ക്വിസ്**, **ഫുട്ബോൾ ക്വിസ്**, **റിപ്പയർ റാലി**, **ട്രഷർ ഹണ്ട്**.
One installable PWA (one `manifest.json`, one `sw.js`) with a simple home screen and the three games, each in its own folder.

Live: https://zamanenterprises555-sketch.github.io/zaman-quiz-games/

| Folder | Game | Source repo (still live, unchanged) |
|---|---|---|
| `cricket/` | Zaman Cricket Quiz (v2.2.1) | built here: cricket/src/ + cricket/cengine.js + shared admin/question code of rally/app.js (tools/build_cricket.py) |
| `football/` | Zaman Football Quiz | zaman-football-quiz |
| `rally/` | Zaman Repair Rally | zaman-repair-rally |
| `treasure/` | Zaman Treasure Hunt (v1.4.0) | built here: `treasure/src/` + shared admin/question code of `rally/app.js` (`tools/build_treasure.py`) |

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
* v1.4.0 (hub v2.3.0) No microphone / microphone does not work: «⌨️ ടൈപ്പ് ചെയ്യുക» beside 🎤 (opens by itself when SpeechRecognition is missing or the mic is refused / errors: not-allowed, service-not-allowed, audio-capture, network, start failure, with the note «🎤 മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി.»). The player types the IDEA of the question (#rdIn, «ചോദ്യം (ആശയം മതി)»); treasure/qidea.js (window.ZTreasureQ.judgeQuestion, a copy of the Cricket idea checker: stop words, Malayalam inflection / signs, number guard, pasted answer / option rejected) decides. Right = same as a successful reading (read), then the typed answer as before; wrong = same as a failed reading (try, «ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല, വീണ്ടും ശ്രമിക്കൂ»). Tests: tests/treasure.qidea.test.js, tests/treasure.typed.e2e.js.
* Edit `treasure/src/*.js`, then `python3 tools/build_treasure.py` (also after rally/app.js changes).
* Tests: `node tests/treasure.engine.test.js`; `node tests/treasure.speech.test.js`; `node tests/treasure.answer.test.js`; `tests/treasure.e2e.js` (emulator + fake mic `localStorage.zth_mock=1`, `ZTH.say(text)`).

## Cricket Quiz v2.2.1 (v2.0.0 rebuilt; v2.1.0 = typed answer within 2:30; v2.1.1 = lenient typed answer; v2.2.0 = two-box check: question idea + answer)
* v2.2.1: fix for a BLANK page on some phones: the Firebase scripts no longer block the page (app.js starts when they are ready, or after 6 s without them), app.js is retried 3 times, a visible Malayalam message + Refresh button replaces any blank screen (failed start, failed draw, nothing started after 15 s), canswer.js regexes are built at run time with plain-range fallbacks for old Android WebViews, answer check falls back if canswer.js is missing; Cricket only.
* v2.2.0: after the shot the batsman fills TWO boxes inside the 2:30 timer - top #qIn = the question (the IDEA is enough, not word for word), bottom #ansIn = the answer - each with its own optional 🎤 button (Web Speech API, ml-IN, interim text; hidden when the browser has no SpeechRecognition or the mic is refused: typing always works) and one «ഉറപ്പിക്കുക ✓» button. cricket/canswer.js judgeQuestion(typedQ, q): stop words (എന്താണ് / what is the ...) dropped, inflected forms match (കപ്പാസിറ്ററിന്റെ = കപ്പാസിറ്റർ), English <-> Malayalam sound words, joined / split words, numbers must not contradict, a pasted option / answer does not count; 1 key word -> 1 match, 2 -> 1, 3-5 -> 2, 6+ -> 3. Runs only if the question idea AND judge(answer) are both right, else OUT with the reason in Malayalam.
* v2.1.1 (kept):* v2.1.1: cricket/canswer.js (window.ZCricketAnswer.judge, Cricket only; treasure/ rally/ football/ untouched): first the normal ZAnswer.judge, then a lenient matcher - punctuation / symbols / zero-width / spacing ignored, Malayalam signs (ി/ീ ു/ൂ െ/േ ൊ/ോ), chandrakkala, anusvara, chillus, typing-sound consonant slips and doubled letters ignored (mlLoose), consonant skeleton (mlSkel, also joined / split words), (brackets) = alternatives, 1-2 typos on longer words. Strict: numbers must be equal (3.7 is never 5.0), every word must be there, and the typed text must score STRICTLY higher for the right option than for each of the 3 wrong options. Tests: node tests/cricket.answer.test.js.
* v2.1.0: the microphone / read-aloud step is gone. Right option within 10 s (shot + runs by speed, lofted 6 / ground 4 shots as before) -> the typed answer comes at once, ANS_MS = 150000 (2 min 30 s) with a live mm:ss countdown. Right = the runs; wrong or time over = OUT (caught on 6, run out otherwise). The 60 s idle skip does not apply while typing. speech.js is still loaded only because answer.js uses its text helpers.
* Same question store and admin system as Repair Rally / Treasure Hunt (rallyQ/, rallyAdmin/, rallyAd/, rallyMk/ ...), both ways; reading check ../treasure/speech.js, typed answer check ../treasure/answer.js.
* Rooms in rooms/ (the existing cricket path, existing rules: v === 2); new rooms carry gm: 'cq2', old-format rooms are refused. No Firebase rules change.
* Team A / Team B (1-11 each) + spectators + admin (does not play). Captains (admin picks, else first player). Coin toss -> toss-winning captain picks bat / bowl. 5 overs per innings, wickets = team size (last man bats alone).
* Bowling captain picks the bowler each over (same bowler two overs in a row only with the captain's explicit allow). The bowler picks any unused question of the set (list restarts when all are used).
* Step 1: 4 options, 10 s. Wrong option or > 10 s = clean bowled. Right: <=2 s 6 (lofted), <=4 s 4, <=6 s 3, <=8 s 2, <=10 s 1.
  Step 2 (all runs): type the answer (ZAnswer) within 2:30, one try. Wrong or time over = caught (6) / run out (4, 3, 2, 1).
* Strike changes on 1, 3 and at the over end. 2nd innings: the chase wins at once when runs >= target; equal = tie.
* Solo: you + computer team mates (Team A, you captain) vs a computer team. Admin skip = captain step automatic / dot ball; 60 s idle = the same.
* Edit cricket/src/*.js, then python3 tools/build_cricket.py. Tests: node tests/cricket.engine.test.js; tests/cricket.solo.e2e.js (Playwright, Solo, Firebase blocked - no online access; mock SpeechRecognition); tests/cricket.e2e.js (rooms, needs the Firebase emulator; updated for v2.1.0 but could not be run here: no Java for the emulator).
