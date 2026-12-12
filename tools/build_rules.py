#!/usr/bin/env python3
"""Build the Firebase rules for ALL FOUR games (three from their own repos + Treasure Hunt from tools/treasure.rules.json):
  database.rules.json  (readable, merged)   rules-min.json (one line, expression whitespace removed, < 21,000 chars)
Cricket 'rooms'/'chat' + Repair Rally v4.2 (everything) + Football 'footballRooms'/'footballChat' (copied verbatim).
Usage: python3 tools/build_rules.py [--src /workspace]"""
import json, os, re, sys
SRC = sys.argv[sys.argv.index('--src') + 1] if '--src' in sys.argv else '/workspace'
HUB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rally = json.load(open(os.path.join(SRC, 'zaman-repair-rally/database.rules.json')))
foot = json.load(open(os.path.join(SRC, 'zaman-football-quiz/database.rules.json')))
cric = json.load(open(os.path.join(SRC, 'zaman-cricket-quiz/database.rules.json')))
R = rally['rules']
for k in ('rooms', 'chat'):  # cricket paths: rally repo already carries the same rules
    assert json.dumps(R[k], sort_keys=True) == json.dumps(cric['rules'][k], sort_keys=True), k
merged = {}
for k, v in R.items(): merged[k] = v
for k in ('footballRooms', 'footballChat'): merged[k] = foot['rules'][k]
# Treasure Hunt: its own rooms only; questions, admins and makers are the rally paths above (shared, unchanged)
for k, v in json.load(open(os.path.join(HUB, 'tools/treasure.rules.json'), encoding='utf-8')).items(): assert k not in merged, k; merged[k] = v
out = {'rules': merged}
def squeeze(e):  # remove spaces outside 'string' and /regex/ literals (never inside); semantics unchanged
    lits = []
    def keep(m): lits.append(m.group(0)); return '\x00%d\x00' % (len(lits) - 1)
    t = re.sub(r"'(?:[^'\\]|\\.)*'|(?<=matches\()/(?:[^/\\\[]|\\.|\[[^\]]*\])*/", keep, e)
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'(?<![A-Za-z0-9_$\x00]) | (?![A-Za-z0-9_$\x00])', '', t)
    return re.sub('\x00(\\d+)\x00', lambda m: lits[int(m.group(1))], t)
def walk(o):
    if isinstance(o, dict): return {k: (squeeze(v) if k.startswith('.') and isinstance(v, str) else walk(v)) for k, v in o.items()}
    if isinstance(o, list): return [walk(x) for x in o]
    return o
mini = walk(out)
def nows(e): return re.sub(r"'(?:[^'\\]|\\.)*'|\s+", lambda m: m.group(0) if m.group(0).startswith("'") else '', e)
def cmp(a, b):
    if isinstance(a, dict): return all(cmp(a[k], b[k]) for k in a) and a.keys() == b.keys()
    if isinstance(a, str): return nows(a) == nows(b)
    return a == b
assert cmp(out, mini)
open(os.path.join(HUB, 'database.rules.json'), 'w', encoding='utf-8').write(json.dumps(out, indent=2, ensure_ascii=False) + '\n')
s = json.dumps(mini, separators=(',', ':'), ensure_ascii=False)
open(os.path.join(HUB, 'rules-min.json'), 'w', encoding='utf-8').write(s)
print('database.rules.json lines:', len(json.dumps(out, indent=2).splitlines()), '| rules-min.json chars:', len(s), 'bytes:', len(s.encode()))
assert len(s) < 21000
