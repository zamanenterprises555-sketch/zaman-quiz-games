# Zaman Quiz Games

ഒരേ ആപ്പിൽ മൂന്ന് ഗെയിമുകൾ: **ക്രിക്കറ്റ് ക്വിസ്**, **ഫുട്ബോൾ ക്വിസ്**, **റിപ്പയർ റാലി**.
One installable PWA (one `manifest.json`, one `sw.js`) with a simple home screen and the three games, each in its own folder.

Live: https://zamanenterprises555-sketch.github.io/zaman-quiz-games/

| Folder | Game | Source repo (still live, unchanged) |
|---|---|---|
| `cricket/` | Zaman Cricket Quiz | zaman-cricket-quiz |
| `football/` | Zaman Football Quiz | zaman-football-quiz |
| `rally/` | Zaman Repair Rally | zaman-repair-rally |

* Each game is copied unchanged (rooms, admin / sub-admin logic, verify queue, takeover, score cards …). Only the page head
  (manifest link) and a "🏠 Home" bar were added, and the game's own service-worker registration was removed (`tools/sync_games.py`).
* Same Firebase project and same database paths as the old apps, so existing data, admins and rooms keep working.
* Same origin as the old apps, so browser-saved admin sessions carry over.

## Firebase rules
`database.rules.json` (readable) and `rules-min.json` (one line, < 19,000 chars) contain the rules for **all three** games
(cricket `rooms`/`chat`, rally `rally*`, football `footballRooms`/`footballChat`). Publish `rules-min.json` in
Firebase Console → Realtime Database → Rules. Rebuild with `python3 tools/build_rules.py`. No PIN or secret is stored here.

## Tools / tests
* `tools/sync_games.py` – copy the games from their repos and apply the small patches.
* `tools/build_rules.py` – merge + minify the rules.
* `tests/hub.e2e.js` – phone-size checks (home, back bar, one manifest/service worker, room creation) on the Firebase **emulator** only.
  The games' own test suites run against `/cricket/`, `/football/`, `/rally/` via `BASE=…`.
