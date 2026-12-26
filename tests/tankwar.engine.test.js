const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const TW = require('../tank-war/twengine.js');

// Load actual shared rally/questions.js
const qSrc = fs.readFileSync(path.join(__dirname, '../rally/questions.js'), 'utf8');
const sandbox = {};
vm.runInNewContext(qSrc + '; this.questionSets = questionSets;', sandbox);
const QS = Object.assign({}, sandbox.questionSets, {
  'DIRECT TEST': [
    { q: 'What is Voltage?', ans: 'Electro Motive Force' },
    { q: 'Ohm Law?', o: ['V = IR', 'P = VI'], a: 0 }
  ]
});

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓', name);
}

test('extractQA handles both MCQ (rally/questions.js) and direct Q&A', () => {
  const p1 = TW.pool(QS, 'OPTIONAL QUESTIONS 1');
  assert(p1.length >= 20, 'Should load rally OPTIONAL QUESTIONS 1');
  assert(p1[0].q.length > 0 && p1[0].a.length > 0);
  const p2 = TW.pool(QS, 'DIRECT TEST');
  assert.strictEqual(p2.length, 2);
  assert.strictEqual(p2[0].a, 'Electro Motive Force');
  assert.strictEqual(p2[1].a, 'V = IR');
});

test('room matches Firebase rooms/$code validation (v: 2, gm: tw1) & Admin ap toggle', () => {
  let r = TW.newRoom({ code: 'AB12CD', pid: 'adm1', name: 'Anwar', now: 1000, adm: 'adm1', sa: 1, set: 'DIRECT TEST' });
  assert.strictEqual(r.v, 2);
  assert.strictEqual(r.gm, 'tw1');
  assert.strictEqual(r.ap, false);
  assert.strictEqual(TW.racerIds(r).length, 0); // admin not playing by default

  let res = TW.reduce(r, { type: 'ap', by: 'adm1', on: true, ph: '9876543210', now: 1010 }, QS);
  assert(!res.error);
  r = res.room;
  assert.strictEqual(r.ap, true);
  assert.strictEqual(TW.racerIds(r).length, 1);
});

test('v1.0.4 mutual duel lock: A picks B -> B auto-locked onto A; C gets Bye (was: Free/Busy + Counter-Target)', () => {
  let r = TW.newRoom({ code: 'TW0001', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 42, now: 2000 }, QS).room;

  // A targets B (B is free -> allowed)
  let res = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS);
  assert(!res.error);
  r = res.room;
  assert.strictEqual(r.g.tanks.A.status, 'busy');
  assert.strictEqual(r.g.tanks.A.target, 'B');
  assert.deepStrictEqual(TW.targetingMe(r, 'B'), ['A']); // Target Alert for B!
  // v1.0.4: B is automatically locked back onto A
  assert.strictEqual(r.g.tanks.B.status, 'busy');
  assert.strictEqual(r.g.tanks.B.target, 'A');
  assert.strictEqual(typeof r.g.tanks.B.qi, 'number', 'locked-back player gets own question');

  // C tries to target A (A is in a duel with B -> MUST BE BLOCKED!)
  let blocked = TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'A', now: 2200 }, QS);
  assert(blocked.error, 'Busy player not targeting C must be locked');

  // B is locked onto A and cannot pick C
  let counter = TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 2300 }, QS);
  assert(counter.error, 'Locked player cannot pick anyone else');
  assert.strictEqual(r.g.tanks.C.status, 'bye', 'C has no opponent this round -> Bye');
});

test('Strict exact Q&A matching (case + punctuation), 1-Hit Kill, 5s Shield & third-party Reset', () => {
  let r = TW.newRoom({ code: 'TW0002', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 99, now: 2000 }, QS).room;

  // v1.0.4: A targets B -> B is locked onto A (C gets a Bye). Third-party sharing is no longer possible.
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS).room;
  assert(TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'B', now: 2150 }, QS).error, 'C cannot share B');
  assert.strictEqual(r.g.tanks.B.target, 'A');

  const qa = TW.questionFor(r, 'A', QS);
  // Wrong case must fail
  let bad = TW.reduce(r, { type: 'shoot', by: 'A', target: 'B', q: qa.q.toLowerCase(), a: qa.a, now: 3000 }, QS);
  assert(bad.error, 'Lowercase mismatch must fail');

  // Exact match succeeds -> B dies in 1 hit, A gets +10 pts + 5s shield, C resets to free + 5s shield!
  let ok = TW.reduce(r, { type: 'shoot', by: 'A', target: 'B', q: qa.q, a: qa.a, now: 3000 }, QS);
  assert(!ok.error);
  r = ok.room;
  assert.strictEqual(r.g.tanks.B.alive, false);
  assert.strictEqual(r.g.tanks.A.pts, 10);
  assert.strictEqual(r.g.tanks.A.kills, 1);
  // v1.0.4: duel over -> round 2 starts at once (A winner + C bye), both free again
  assert.strictEqual(r.g.round, 2);
  assert.strictEqual(r.g.tanks.A.status, 'free');
  assert.strictEqual(r.g.tanks.A.shieldUntil, 8000);
  assert.strictEqual(r.g.tanks.C.status, 'free');
  assert.strictEqual(r.g.tanks.C.target, null);

  // Round 2: C selects A and tries to shoot while A is still shielded (at t=5000 < 8000) -> MUST FAIL
  r = TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'A', now: 4000 }, QS).room;
  assert.strictEqual(r.g.tanks.A.target, 'C', 'A locked back onto C');
  const qaC = TW.questionFor(r, 'C', QS);
  let shBlock = TW.reduce(r, { type: 'shoot', by: 'C', target: 'A', q: qaC.q, a: qaC.a, now: 5000 }, QS);
  assert(shBlock.error, 'Cannot shoot shielded tank');
});

test('STRICTLY Highest-Points Winner (NO survivor bonus, NO survivor-based winner) - v1.0.4 rounds', () => {
  let r = TW.newRoom({ code: 'TW0003', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  ['B', 'C', 'D', 'E'].forEach((id, i) => { r = TW.reduce(r, { type: 'join', pid: id, name: id, ph: '987654321' + i, now: 1001 + i }, QS).room; });
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 7, now: 2000 }, QS).room;
  const shoot = (by, target, now) => {
    const qa = TW.questionFor(r, by, QS);
    const res = TW.reduce(r, { type: 'shoot', by, target, q: qa.q, a: qa.a, now }, QS);
    assert(!res.error, by + ' shoot: ' + res.error);
    r = res.room;
  };

  // Round 1 (5 players): A beats B (+10), C beats D (+10), E gets a Bye
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'D', now: 2200 }, QS).room;
  assert.strictEqual(r.g.tanks.E.status, 'bye');
  shoot('A', 'B', 3000);
  assert.strictEqual(r.g.round, 1, 'round waits for the other duel');
  shoot('C', 'D', 3100);
  assert.strictEqual(r.g.round, 2);

  // Round 2 (A, C, E): A beats C (+10 -> A has 20), E Bye
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'C', now: 4000 }, QS).room;
  assert.strictEqual(r.g.tanks.E.status, 'bye');
  shoot('A', 'C', 9000);
  assert.strictEqual(r.g.tanks.A.pts, 20);
  assert.strictEqual(r.g.round, 3);

  // Round 3: E beats A (+10) and is the ONLY survivor
  r = TW.reduce(r, { type: 'selectTarget', by: 'E', target: 'A', now: 15000 }, QS).room;
  shoot('E', 'A', 16000);

  // Match auto-ends, E gets NO survivor bonus (still 10 pts), and A (20 pts) is strictly the Winner!
  assert.strictEqual(r.status, 'finished');
  assert.strictEqual(r.g.endReason, 'last_tank');
  assert.strictEqual(r.g.tanks.E.pts, 10, 'No survivor bonus allowed');
  assert.strictEqual(r.g.winner, 'A', 'Highest points (A=20) must win over survivor (E=10)');
  assert.strictEqual(r.g.rank[0], 'A');
});

test('Late Join spawns alive free tank with 5s Shield & Admin End Game declares points winner', () => {
  let r = TW.newRoom({ code: 'TW0004', pid: 'adm1', name: 'Admin', now: 1000, adm: 'adm1', set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'A', name: 'A', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543213', now: 1003 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'adm1', seed: 12, now: 2000 }, QS).room;

  // Late joiner L joins mid-game
  r = TW.reduce(r, { type: 'join', pid: 'L', name: 'Late', ph: '9876543214', now: 3000 }, QS).room;
  assert(r.players.L.rq > 0);
  r = TW.reduce(r, { type: 'admit', by: 'adm1', pid: 'L', now: 3500 }, QS).room;
  assert.strictEqual(r.g.tanks.L.alive, true);
  assert.strictEqual(r.g.tanks.L.status, 'free');
  assert.strictEqual(r.g.tanks.L.shieldUntil, 8500);

  // B kills C (+10 pts)
  r = TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 4000 }, QS).room;
  let qaB = TW.questionFor(r, 'B', QS);
  r = TW.reduce(r, { type: 'shoot', by: 'B', target: 'C', q: qaB.q, a: qaB.a, now: 5000 }, QS).room;

  // Admin ends game early while 3 tanks (A, B, L) are still alive
  r = TW.reduce(r, { type: 'endGame', by: 'adm1', now: 6000 }, QS).room;
  assert.strictEqual(r.status, 'finished');
  assert.strictEqual(r.g.endReason, 'admin');
  assert.strictEqual(r.g.winner, 'B');
});


test('v1.0.2 strict busy lock: busy player cannot switch, counter, or cancel', () => {
  let r = TW.newRoom({ code: 'TW0102', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 3, now: 2000 }, QS).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS).room;
  assert.strictEqual(TW.canSelectTarget(r, 'A', 'C'), false);
  const sw = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'C', now: 2200 }, QS);
  assert(sw.error, 'busy player must not switch target');
  assert.strictEqual(r.g.tanks.A.target, 'B');
  const cancel = TW.reduce(r, { type: 'cancelTarget', by: 'A', now: 2300 }, QS);
  assert(cancel.error, 'busy player must not cancel');
  // v1.0.4: B was locked onto A automatically. B is busy and cannot switch.
  assert.strictEqual(r.g.tanks.B.status, 'busy');
  assert.strictEqual(r.g.tanks.B.target, 'A');
  const busyCounter = TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 2500 }, QS);
  assert(busyCounter.error, 'busy counter-targeter stays locked');
});

test('v1.0.2 mid-game leave eliminates tank, frees attackers with shield, and can finish', () => {
  let r = TW.newRoom({ code: 'TW0103', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 4, now: 2000 }, QS).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'B', now: 2100 }, QS).room;
  r = TW.reduce(r, { type: 'leaveGame', by: 'B', now: 3000 }, QS).room;
  assert.strictEqual(r.g.tanks.B.alive, false);
  assert.strictEqual(r.g.tanks.B.status, 'dead');
  assert.strictEqual(r.players.B.online, false);
  // v1.0.4: B left during the duel C vs B -> C finished the round; A had a Bye -> round 2, C free again
  assert.strictEqual(r.g.tanks.C.shieldUntil, 8000);
  assert.strictEqual(r.g.round, 2);
  assert.strictEqual(r.g.tanks.C.status, 'free');
  assert.strictEqual(r.status, 'playing');
  r = TW.reduce(r, { type: 'leaveGame', by: 'C', now: 4000 }, QS).room;
  assert.strictEqual(r.status, 'finished');
  assert.strictEqual(r.g.endReason, 'last_tank');
});

test('v1.0.2 kicked player cannot rejoin', () => {
  let r = TW.newRoom({ code: 'TW0104', pid: 'adm1', name: 'Admin', now: 1000, adm: 'adm1', set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'kick', by: 'adm1', pid: 'B', now: 1100 }, QS).room;
  assert.strictEqual(r.players.B.out, true);
  const again = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1200 }, QS);
  assert(again.error, 'kicked player must be rejected');
  assert.strictEqual(r.players.B.out, true);
});

test('v1.0.2 invisible joiners, curly quotes and dashes match, English case stays strict', () => {
  const qs = { 'NORM': [
    { q: 'നെറ്റ്\u200cവർക്ക് “GND” – test?', ans: 'ഉത്തരം\u200d' }
  ] };
  const qa = TW.pool(qs, 'NORM')[0];
  assert(qa.q.indexOf('\u201c') < 0 && qa.q.indexOf('\u2013') < 0, 'display uses typeable quotes and dash');
  assert(qa.q.indexOf('"GND"') >= 0 && qa.q.indexOf('-') >= 0);
  assert(TW.sameExact('നെറ്റ്വർക്ക് "GND" - test?', qa.q), 'typed without joiners and with straight quotes matches');
  assert(TW.sameExact('ഉത്തരം', qa.a));
  assert(!TW.sameExact('നെറ്റ്വർക്ക് "gnd" - test?', qa.q), 'English case stays strict');
  let r = TW.newRoom({ code: 'TW0105', pid: 'A', name: 'A', now: 1000, set: 'NORM' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 1, now: 2000 }, qs).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, qs).room;
  const shown = TW.questionFor(r, 'A', qs);
  const shot = TW.reduce(r, { type: 'shoot', by: 'A', target: 'B', q: 'നെറ്റ്വർക്ക് "GND" - test?', a: 'ഉത്തരം', now: 3000 }, qs);
  assert(!shot.error, shot.error || 'normalized exact shot should kill');
  assert.strictEqual(shot.room.g.tanks.B.alive, false);
  assert(shown.q.length > 0);
});


test('v1.0.4 shared targets are impossible: C cannot also target B (was: shared target feed)', () => {
  let r = TW.newRoom({ code: 'TW0106', pid: 'A', name: 'A', now: 1000, set: 'DIRECT TEST' });
  r = TW.reduce(r, { type: 'join', pid: 'B', name: 'B', ph: '9876543211', now: 1001 }, QS).room;
  r = TW.reduce(r, { type: 'join', pid: 'C', name: 'C', ph: '9876543212', now: 1002 }, QS).room;
  r = TW.reduce(r, { type: 'start', by: 'A', seed: 5, now: 2000 }, QS).room;
  r = TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 }, QS).room;
  assert.deepStrictEqual(TW.sharedWith(r, 'A'), []);
  assert(TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'B', now: 2200 }, QS).error, 'C cannot target B');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 2250 }, QS).error, 'B cannot target C');
  assert.deepStrictEqual(TW.sharedWith(r, 'A'), []);
  assert(r.g.feed[0].text.indexOf('Bye') >= 0, r.g.feed[0].text);
});


test('v1.0.3 Malayalam nta chillu and legacy ZWJ chillu match visually identical text', () => {
  const src = 'കപ്പാസിറ്ററി\u0D28\u0D4D\u0D31െ യൂണിറ്റ് എന്താണ്?';
  const typed = 'കപ്പാസിറ്ററി\u0D7B\u0D4D\u0D31െ യൂണിറ്റ് എന്താണ്?';
  assert(src !== typed);
  assert(TW.sameExact(typed, src), 'atomic chillu nta must match na+virama+ra');
  assert(TW.sameExact(src, typed), 'reverse must also match');
  const pairs = [
    ['\u0D23\u0D4D\u200D', '\u0D7A'],
    ['\u0D28\u0D4D\u200D', '\u0D7B'],
    ['\u0D30\u0D4D\u200D', '\u0D7C'],
    ['\u0D32\u0D4D\u200D', '\u0D7D'],
    ['\u0D33\u0D4D\u200D', '\u0D7E']
  ];
  pairs.forEach(([legacy, atomic]) => {
    assert(TW.sameExact(legacy, atomic), 'legacy chillu must match atomic chillu');
    assert(TW.sameExact(atomic, legacy));
  });
  assert(!TW.sameExact('Farad', 'farad'), 'English case stays strict');
});

console.log('\nALL ' + passed + ' TANK WAR ENGINE TESTS PASSED!');
