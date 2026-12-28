// Tank War v1.0.6 engine tests: Single-box Q&A (ചോദ്യം: / ഉത്തരം:), unified canShoot helper,
// Malayalam Gboard normalization (chillu RR, auto-space before ?, ×), and Smart Malayalam Voice Typing burst block.
const assert = require('assert');
const TW = require('../tank-war/twengine.js');

const QS = {
  'V106 TEST': [
    { q: 'കാർബൺ റെസിസ്റ്ററിന്റെ യൂണിറ്റ് എന്താണ്?', ans: 'Ohm (Ω)' },
    { q: 'What is Voltage?', ans: 'Electro Motive Force' },
    { q: 'വൈദ്യുതിയെ കടത്തിവിടുന്ന വസ്തു ഏത്?', ans: 'ചാലകം (Conductor)' }
  ]
};

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('✓', name); }

function makeDuel(seed) {
  let r = TW.newRoom({ code: 'TWV106', pid: 'A', name: 'Anwar', now: 1000, set: 'V106 TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'Bilal', ph: '9876543210', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: seed || 1, now: 2000 }, QS).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS).room;
  return r;
}

test('Single-box matchQA: standard ചോദ്യം: / ഉത്തരം: with newline and spaces', () => {
  const qa = { q: 'What is Voltage?', a: 'Electro Motive Force' };
  assert(TW.matchQA('ചോദ്യം: What is Voltage?\nഉത്തരം: Electro Motive Force', qa).ok);
  assert(TW.matchQA('ചോദ്യം:What is Voltage?\nഉത്തരം:Electro Motive Force', qa).ok);
  assert(TW.matchQA('ചോദ്യം : What is Voltage?  ഉത്തരം : Electro Motive Force ', qa).ok);
  assert(TW.matchQA('  ചോദ്യം: What is Voltage?\r\n\r\nഉത്തരം: Electro Motive Force\n', qa).ok);
});

test('Single-box matchQA: without labels or with only one label', () => {
  const qa = { q: 'What is Voltage?', a: 'Electro Motive Force' };
  assert(TW.matchQA('What is Voltage?\nElectro Motive Force', qa).ok, 'newline without labels');
  assert(TW.matchQA('What is Voltage? Electro Motive Force', qa).ok, 'single line without labels');
  assert(TW.matchQA('ചോദ്യം: What is Voltage?\nElectro Motive Force', qa).ok, 'only Q label');
  assert(TW.matchQA('What is Voltage?\nഉത്തരം: Electro Motive Force', qa).ok, 'only A label');
});

test('Single-box matchQA: partial label typing does not produce bogus mismatch', () => {
  const qa = { q: 'What is Voltage?', a: 'Electro Motive Force' };
  const p1 = TW.parseSingleBox('ചോദ്യ', qa);
  assert.strictEqual(p1.q, '');
  assert.strictEqual(p1.a, '');
  const p2 = TW.parseSingleBox('ചോദ്യം: What is Voltage?\nഉത്ത', qa);
  assert.strictEqual(p2.q, 'What is Voltage?');
  assert.strictEqual(p2.a, '');
});

test('Malayalam normalization: nta, legacy chillu RR (റ+്+ZWJ), ZWJ/ZWNJ, Ohm/Ω, ×/x, Gboard auto-space before ?', () => {
  const qa = { q: 'കാർബൺ റെസിസ്റ്ററിന്റെ യൂണിറ്റ് എന്താണ്?', a: 'Ohm (Ω)' };
  const typed = 'ചോദ്യം: കാ\u0D31\u0D4D\u200Dബൺ റെസിസ്റ്ററി\u0D28\u0D4D\u200D\u0D31െ യൂണിറ്റ് എന്താണ് ?\nഉത്തരം: Ohm ( Ohm )';
  assert(TW.matchQA(typed, qa).ok, 'Malayalam Gboard variants must match');
  assert(TW.sameExact('2 x 3', '2 × 3'), 'multiplication sign matches x');
  assert(!TW.sameExact('ohm (Ohm)', 'Ohm (Ω)'), 'English case stays strict');
});

test('canShoot & reduce(shoot) use the exact same validation and return clear Malayalam reasons', () => {
  let r = makeDuel(1);
  const qa = TW.questionFor(r, 'A', QS);
  assert(qa);

  const bad = TW.canShoot(r, 'A', 'ചോദ്യം: wrong\nഉത്തരം: wrong', QS, 3000);
  assert(!bad.ok);
  assert(/ചോദ്യവും ഉത്തരവും/.test(bad.reason));

  const badA = TW.canShoot(r, 'A', 'ചോദ്യം: ' + qa.q + '\nഉത്തരം: wrong', QS, 3000);
  assert(!badA.ok);
  assert(/ഉത്തരം/.test(badA.reason));

  r.g.tanks.B.shieldUntil = 7500;
  const sh = TW.canShoot(r, 'A', 'ചോദ്യം: ' + qa.q + '\nഉത്തരം: ' + qa.a, QS, 3000);
  assert(!sh.ok);
  assert.strictEqual(sh.shieldLeft, 5);
  assert(/Shield/.test(sh.reason));

  const ok = TW.canShoot(r, 'A', 'ചോദ്യം: ' + qa.q + '\nഉത്തരം: ' + qa.a, QS, 8000);
  assert(ok.ok, ok.reason || 'should be able to shoot');
  const res = TW.reduce(r, { type: 'shoot', by: 'A', target: 'B', text: 'ചോദ്യം: ' + qa.q + '\nഉത്തരം: ' + qa.a, now: 8000 }, QS);
  assert(!res.error, res.error);
  assert.strictEqual(res.room.status, 'finished');
  assert.strictEqual(res.room.g.tanks.A.pts, 10);
  assert.strictEqual(res.room.g.tanks.A.kills, 1);
  assert.strictEqual(res.room.g.tanks.B.alive, false);
});

test('Smart Malayalam Voice Typing burst block: allows hand typing & 1-2 word Gboard suggestions, blocks 3+ words / 25+ chars / dictation', () => {
  assert.strictEqual(TW.isVoiceBurst('ചോദ്യം: ', 'ചോദ്യം: ആ', 'insertText').blocked, false);
  assert.strictEqual(TW.isVoiceBurst('', 'ഇലക്ട്രോമാഗ്നറ്റിക്', 'insertText').blocked, false);
  assert.strictEqual(TW.isVoiceBurst('ചോദ്യം: ', 'ചോദ്യം: ചാർജുള്ള ഏത്', 'insertText').blocked, false);
  assert.strictEqual(TW.isVoiceBurst('ചോദ്യം: ആറ്റത്തിലെ നെഗറ്റീവ്', 'ചോദ്യം: ', 'deleteContentBackward').blocked, false);

  assert.strictEqual(TW.isVoiceBurst('', 'ആ', 'insertFromDictation').blocked, true);
  assert.strictEqual(TW.isVoiceBurst('', 'ആ', 'insertFromPaste').blocked, true);
  assert.strictEqual(TW.isVoiceBurst('', 'ആ', 'insertFromDrop').blocked, true);

  assert.strictEqual(TW.isVoiceBurst('ചോദ്യം: ', 'ചോദ്യം: വോൾട്ടേജ് കറണ്ട് പവർ', 'insertText').blocked, true);
  assert.strictEqual(TW.isVoiceBurst('', 'ആറ്റത്തിലെ നെഗറ്റീവ് ചാർജുള്ള ഏത്', 'insertText').blocked, true);
});

console.log('\nALL ' + passed + ' TANK WAR v1.0.6 ENGINE TESTS PASSED!');
