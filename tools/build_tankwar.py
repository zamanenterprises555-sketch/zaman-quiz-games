#!/usr/bin/env python3
"""Build tank-war/app.js = tank-war/src/head.js + the SHARED admin / question code of rally/app.js + tank-war/src/{game,ui,tail}.js + tools/lj_ui.js.
Copies the exact Shared Question Sets & Admin system from rally/app.js so Tank War uses the same Firebase paths (rallyQ/, rallyAdmin/, etc.).
Run again after rally/app.js changes:  python3 tools/build_tankwar.py"""
import os
HUB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = open(os.path.join(HUB, 'rally/app.js'), encoding='utf-8').read()
def cut(a, b, inclusive_end=False):
    i = R.index(a); j = R.index(b, i)
    if inclusive_end: j += len(b)
    assert R.count(a) == 1, a
    return R[i:j]
A = cut('// ------------------------------------------------------------ game admin (PIN lock)', 'function createRoom() {')
B = cut('function syncSubStand() {', '// ------------------------------------------------------------ cross-game standing') +     cut('function standPath() {', '\n', True)
C = cut('// ------------------------------------------------------------ questions, question makers', '// ---- admin: old score cards (by date)')
D = cut("document.addEventListener('change', function (ev) {", '\n});\n', True)
shared = A + B + C + D
def sub(s, old, new):
    assert s.count(old) == 1, (old, s.count(old)); return s.replace(old, new)
shared = sub(shared, "admProof(u, 'r' + r.code);", "admProof(u, PF + r.code);")
shared = sub(shared, 'ഏറ്റെടുത്താൽ അവർക്ക് ഇനി ശരി / തെറ്റ് കൊടുക്കാൻ പറ്റില്ല. സമയവും ക്യൂവും ഇവിടെ തുടരും; സ്കോർ കാർഡ് നിങ്ങളുടെ ലിസ്റ്റിലേക്ക് വരും.', 'ഏറ്റെടുത്താൽ ഈ റൂം ഇനി നിങ്ങൾ നിയന്ത്രിക്കും.')
shared = sub(shared, "var ses = LS.get('zrr_session'); if (ses) { ses.left = true; LS.set('zrr_session', ses); }", "var ses = LS.get('ztw_session'); if (ses) { ses.left = true; LS.set('ztw_session', ses); }")
shared = sub(shared, 'function maybeMigrate() {', 'function maybeMigrate() { return; // Tank War: never modifies existing rally questions\n')
shared = sub(shared, 'റേസ് നടക്കുമ്പോഴും ചേർക്കാം. <b>ഇപ്പോഴത്തെ റേസിലെ ചോദ്യങ്ങൾ മാറില്ല</b>', 'കളി നടക്കുമ്പോഴും ചേർക്കാം. <b>ഇപ്പോഴത്തെ കളിയിലെ ചോദ്യങ്ങൾ മാറില്ല</b>')
assert shared.count("'racing'") == 2, shared.count("'racing'")
shared = shared.replace("'racing'", "'playing'")
src = lambda n: open(os.path.join(HUB, 'tank-war/src', n), encoding='utf-8').read()
out = src('head.js') + '\n// ======================= shared with Repair Rally (copied from rally/app.js by tools/build_tankwar.py) =======================\n' +       shared + '// ======================= end of shared part =======================\n\n' + src('game.js') + src('ui.js') + open(os.path.join(HUB, 'tools/lj_ui.js'), encoding='utf-8').read() + src('tail.js')
open(os.path.join(HUB, 'tank-war/app.js'), 'w', encoding='utf-8').write(out)
print('tank-war/app.js', len(out), 'chars; shared part', len(shared), 'chars')
