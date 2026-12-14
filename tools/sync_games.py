#!/usr/bin/env python3
"""Copy the three games from their own repos into this hub and apply the few shell patches.
Usage: python3 tools/sync_games.py [--src /workspace]   (repos: zaman-cricket-quiz, zaman-football-quiz, zaman-repair-rally) (cricket/ is built here since v2.0.0: tools/build_cricket.py)
Only these things differ from the source repos (nothing in the game logic):
  index.html : manifest/apple-touch-icon -> hub files, shell.css + shell.js, one 'back to home' bar
  app.js     : the game's own service worker registration is removed (the hub has ONE service worker: ../sw.js)
  not copied : sw.js, manifest.json, icon-*.png, tests, shots, firebase files, logs
Data paths (Firebase), localStorage keys and rules are untouched, so existing rooms, PINs and admins keep working."""
import os, re, shutil, sys
SRC = sys.argv[sys.argv.index('--src') + 1] if '--src' in sys.argv else '/workspace'
HUB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = {'rally': 'zaman-repair-rally'}  # football/ is built here since hub v2.4.0 (tools/build_football.py), cricket/ since v2.0.0, treasure/ is built here too
FILES = ['index.html', 'app.js', 'engine.js', 'questions.js', 'style.css', 'icon.svg']
BAR = '<a class="hubbar" id="hubBar" href="../"><span>🏠 ഹോം · എല്ലാ ഗെയിമുകളും</span></a>\n'
def sub(s, pat, rep, count=1, regex=False):
    n = len(re.findall(pat, s)) if regex else s.count(pat)
    assert n == count, (pat, n)
    return re.sub(pat, rep, s) if regex else s.replace(pat, rep)
for g, repo in GAMES.items():
    d = os.path.join(HUB, g); os.makedirs(d, exist_ok=True)
    for f in FILES: shutil.copyfile(os.path.join(SRC, repo, f), os.path.join(d, f))
    p = os.path.join(d, 'index.html'); s = open(p, encoding='utf-8').read()
    s = sub(s, '<link rel="manifest" href="manifest.json">', '<link rel="manifest" href="../manifest.json">')
    s = sub(s, '<link rel="apple-touch-icon" href="icon-192.png">', '<link rel="apple-touch-icon" href="../icon-192.png">')
    s = sub(s, '</head>', '<link rel="stylesheet" href="../shell.css?v=1">\n</head>')
    s = sub(s, '<body>\n', '<body>\n' + BAR)
    s = sub(s, '</body>', '<script src="../shell.js?v=1"></script>\n</body>')
    open(p, 'w', encoding='utf-8').write(s)
    p = os.path.join(d, 'app.js'); s = open(p, encoding='utf-8').read()
    s = sub(s, r"[^\n]*navigator\.serviceWorker\.register\('sw\.js'\)[^\n]*", "  /* hub: one service worker for all games (../sw.js, registered by ../shell.js) */", 1, True)
    open(p, 'w', encoding='utf-8').write(s)
    print('synced', g, 'from', repo)
