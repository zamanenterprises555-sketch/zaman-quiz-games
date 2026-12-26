// Tank War v1.0.4 engine tests: mutual duel lock, rounds, Bye (advance without fighting), leave/kick/late join in rounds,
// and the typed-answer comparison fixes for the "typed everything but cannot Shoot" bug.
const assert = require('assert');
const TW = require('../tank-war/twengine.js');

const QS = { 'DIRECT TEST': [
  { q: 'What is Voltage?', ans: 'Electro Motive Force' },
  { q: 'Ohm Law?', o: ['V = IR', 'P = VI'], a: 0 },
  { q: 'കാർബൺ റെസിസ്റ്ററിന്റെ യൂണിറ്റ് എന്താണ്?', ans: 'Ohm (Ω)' }
] };

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('✓', name); }

function game(ids, adm) {
  const first = adm || ids[0];
  let r = TW.newRoom({ code: 'TWV104', pid: first, name: first, now: 1000, set: 'DIRECT TEST', adm: adm || null });
  ids.filter(id => id !== first).forEach((id, i) => { r = TW.reduce(r, { type: 'join', pid: id, name: id, ph: '98765432' + String(10 + i), now: 1001 + i }, QS).room; });
  const res = TW.reduce(r, { type: 'start', by: first, seed: 11, now: 2000 }, QS);
  assert(!res.error, res.error);
  return res.room;
}
function act(r, a) { const res = TW.reduce(r, a, QS); assert(!res.error, a.type + ' ' + (a.by || '') + ': ' + res.error); return res.room; }
function shoot(r, by, now) {
  const t = r.g.tanks[by];
  const qa = TW.questionFor(r, by, QS);
  assert(qa, by + ' has a question');
  return act(r, { type: 'shoot', by, target: t.target, q: qa.q, a: qa.a, now });
}
const st = (r, id) => r.g.tanks[id].status + (r.g.tanks[id].alive ? '' : '/dead') + (r.g.tanks[id].target ? '>' + r.g.tanks[id].target : '');

test('2 players: A picks B -> B locked back to A; duel decides; last tank ends game', () => {
  let r = game(['A', 'B']);
  assert.strictEqual(r.g.round, 1);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  assert.strictEqual(st(r, 'A'), 'busy>B');
  assert.strictEqual(st(r, 'B'), 'busy>A');
  assert.strictEqual(r.g.tanks.A.picked, 1);
  assert.strictEqual(r.g.tanks.B.picked, 0);
  r = shoot(r, 'B', 9000); // the one who was picked can win too
  assert.strictEqual(r.status, 'finished');
  assert.strictEqual(r.g.tanks.B.pts, 10);
});

test('3 players: mutual lock, B cannot pick C, C cannot pick A/B, C gets Bye and advances without fighting', () => {
  let r = game(['A', 'B', 'C']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  assert.strictEqual(st(r, 'B'), 'busy>A', 'B auto-locked onto A');
  assert.strictEqual(TW.canSelectTarget(r, 'B', 'C'), false);
  assert(TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 2200 }, QS).error, 'B cannot pick C');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'A', now: 2200 }, QS).error, 'C cannot pick A');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'B', now: 2200 }, QS).error, 'C cannot pick B');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'A', target: 'C', now: 2200 }, QS).error, 'A cannot switch');
  assert.strictEqual(st(r, 'C'), 'bye');
  assert.strictEqual(r.g.round, 1, 'round waits for the duel');
  assert.strictEqual(r.g.tanks.C.pts, 0, 'Bye gives no points');
  r = shoot(r, 'A', 9000);
  assert.strictEqual(r.g.round, 2, 'next round after the duel');
  assert.strictEqual(st(r, 'A'), 'free');
  assert.strictEqual(st(r, 'C'), 'free', 'Bye player is back in the next round');
  assert.strictEqual(st(r, 'B'), 'dead/dead');
  assert(r.g.feed.some(f => /Bye/.test(f.text)));
  // round 2: A vs C
  r = act(r, { type: 'selectTarget', by: 'C', target: 'A', now: 9500 });
  assert.strictEqual(st(r, 'A'), 'busy>C');
  r = shoot(r, 'C', 20000);
  assert.strictEqual(r.status, 'finished');
});

test('4 players: two duels; winner of first duel waits (done) until the other duel ends', () => {
  let r = game(['A', 'B', 'C', 'D']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  assert.strictEqual(st(r, 'C'), 'free');
  assert.strictEqual(st(r, 'D'), 'free');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'C', target: 'A', now: 2150 }, QS).error);
  assert(TW.reduce(r, { type: 'selectTarget', by: 'D', target: 'B', now: 2150 }, QS).error);
  r = act(r, { type: 'selectTarget', by: 'D', target: 'C', now: 2200 });
  assert.strictEqual(st(r, 'C'), 'busy>D');
  r = shoot(r, 'B', 9000);
  assert.strictEqual(st(r, 'B'), 'done', 'duel winner waits for next round');
  assert.strictEqual(r.g.round, 1);
  assert(TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'C', now: 9100 }, QS).error, 'done player cannot pick again this round');
  assert(TW.reduce(r, { type: 'selectTarget', by: 'B', target: 'D', now: 9100 }, QS).error);
  r = shoot(r, 'C', 9200);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['B', 'C']);
  assert.strictEqual(st(r, 'B'), 'free');
  assert.strictEqual(st(r, 'C'), 'free');
});

test('5 players: two duels + one Bye; Bye player goes to next round; next round has 3 -> Bye again', () => {
  let r = game(['A', 'B', 'C', 'D', 'E']);
  r = act(r, { type: 'selectTarget', by: 'B', target: 'C', now: 2100 });
  r = act(r, { type: 'selectTarget', by: 'E', target: 'D', now: 2200 });
  assert.strictEqual(st(r, 'A'), 'bye');
  r = shoot(r, 'C', 9000);
  assert.strictEqual(st(r, 'A'), 'bye', 'Bye stays while a duel is running');
  assert.strictEqual(r.g.round, 1);
  r = shoot(r, 'D', 9100);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['A', 'C', 'D']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'D', now: 9500 });
  assert.strictEqual(st(r, 'C'), 'bye');
  r = shoot(r, 'A', 20000);
  assert.strictEqual(r.g.round, 3);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['A', 'C']);
});

test('6 players: three duels, no Bye', () => {
  let r = game(['A', 'B', 'C', 'D', 'E', 'F']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'F', now: 2100 });
  r = act(r, { type: 'selectTarget', by: 'B', target: 'E', now: 2200 });
  r = act(r, { type: 'selectTarget', by: 'C', target: 'D', now: 2300 });
  assert(!Object.values(r.g.tanks).some(t => t.status === 'bye'));
  r = shoot(r, 'A', 9000); r = shoot(r, 'E', 9100);
  assert.strictEqual(r.g.round, 1);
  r = shoot(r, 'D', 9200);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['A', 'D', 'E']);
});

test('leave while paired: partner finishes the round; with a Bye player the next round starts', () => {
  let r = game(['A', 'B', 'C']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r = act(r, { type: 'leaveGame', by: 'B', now: 3000 });
  assert.strictEqual(st(r, 'B'), 'dead/dead');
  assert.strictEqual(r.g.round, 2);
  assert.strictEqual(st(r, 'A'), 'free');
  assert.strictEqual(st(r, 'C'), 'free');
  assert.strictEqual(r.g.tanks.A.pts, 0, 'no kill points when opponent leaves');
});

test('leave while paired in 4-player round: partner is done, other duel continues', () => {
  let r = game(['A', 'B', 'C', 'D']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r = act(r, { type: 'selectTarget', by: 'C', target: 'D', now: 2200 });
  r = act(r, { type: 'leaveGame', by: 'A', now: 3000 });
  assert.strictEqual(st(r, 'B'), 'done');
  assert.strictEqual(st(r, 'C'), 'busy>D');
  assert.strictEqual(r.g.round, 1);
  r = shoot(r, 'D', 9000);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['B', 'D']);
});

test('Bye player leaves: remaining duel continues normally', () => {
  let r = game(['A', 'B', 'C']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r = act(r, { type: 'leaveGame', by: 'C', now: 3000 });
  assert.strictEqual(st(r, 'A'), 'busy>B');
  r = shoot(r, 'A', 9000);
  assert.strictEqual(r.status, 'finished');
});

test('admin kick of a paired player releases the partner; kick of Bye player lets round finish', () => {
  let r = game(['A', 'B', 'C'], 'adm1');
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r = act(r, { type: 'kick', by: 'adm1', pid: 'A', now: 3000 });
  assert.strictEqual(r.g.round, 2);
  assert.strictEqual(st(r, 'B'), 'free');
  let r2 = game(['A', 'B', 'C'], 'adm1');
  r2 = act(r2, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r2 = act(r2, { type: 'kick', by: 'adm1', pid: 'C', now: 3000 });
  assert.strictEqual(st(r2, 'A'), 'busy>B');
  r2 = shoot(r2, 'B', 9000);
  assert.strictEqual(r2.status, 'finished');
});

test('late join during a round with a Bye player: Bye is lifted so the new tank can be paired', () => {
  let r = game(['A', 'B', 'C'], 'adm1');
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  assert.strictEqual(st(r, 'C'), 'bye');
  r = act(r, { type: 'join', pid: 'L', name: 'Late', ph: '9876543299', now: 3000 });
  r = act(r, { type: 'admit', by: 'adm1', pid: 'L', now: 3100 });
  assert.strictEqual(st(r, 'L'), 'free');
  assert.strictEqual(st(r, 'C'), 'free', 'Bye lifted');
  r = act(r, { type: 'selectTarget', by: 'L', target: 'C', now: 3200 });
  assert.strictEqual(st(r, 'C'), 'busy>L');
  r = shoot(r, 'A', 9000);
  assert.strictEqual(st(r, 'A'), 'done');
  r = shoot(r, 'C', 9100);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['A', 'C']);
});

test('late join while all are paired: alone new tank gets a Bye', () => {
  let r = game(['A', 'B'], 'adm1');
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  r = act(r, { type: 'join', pid: 'L', name: 'Late', ph: '9876543299', now: 3000 });
  r = act(r, { type: 'admit', by: 'adm1', pid: 'L', now: 3100 });
  assert.strictEqual(st(r, 'L'), 'bye');
  r = shoot(r, 'A', 9000);
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['A', 'L']);
});

test('admin can play (ap) and admin End Game still works in rounds', () => {
  let r = TW.newRoom({ code: 'TWV105', pid: 'adm1', name: 'Admin', now: 1000, set: 'DIRECT TEST', adm: 'adm1' });
  r = act(r, { type: 'ap', by: 'adm1', on: true, now: 1001 });
  ['B', 'C'].forEach((id, i) => { r = act(r, { type: 'join', pid: id, name: id, ph: '987654321' + i, now: 1002 + i }); });
  r = act(r, { type: 'start', by: 'adm1', seed: 3, now: 2000 });
  assert.strictEqual(TW.aliveIds(r).length, 3);
  r = act(r, { type: 'selectTarget', by: 'adm1', target: 'B', now: 2100 });
  assert.strictEqual(st(r, 'B'), 'busy>adm1');
  assert.strictEqual(st(r, 'C'), 'bye');
  r = act(r, { type: 'endGame', by: 'adm1', now: 3000 });
  assert.strictEqual(r.status, 'finished');
});

test('normalize keeps round statuses done/bye (Firebase round-trip)', () => {
  let r = game(['A', 'B', 'C']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  const fb = JSON.parse(JSON.stringify(r)); // like Firebase
  const n = TW.normalize(fb);
  assert.strictEqual(n.g.tanks.C.status, 'bye');
  assert.strictEqual(n.g.round, 1);
  const r2 = shoot(r, 'A', 9000);
  assert.strictEqual(TW.normalize(JSON.parse(JSON.stringify(r2))).g.round, 2);
});

test('Firebase drops picked:0 -> locked-back player still detected by target', () => {
  let r = game(['A', 'B']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  const fb = JSON.parse(JSON.stringify(r));
  assert.strictEqual(TW.normalize(fb).g.tanks.B.target, 'A');
});

test('Solo: bots use the same reducer (no Firebase) - 1 human + 3 bots rounds with Bye', () => {
  let r = TW.newRoom({ code: 'SOLO', pid: 'me', name: 'me', now: 1000, solo: true, set: 'DIRECT TEST' });
  ['bot1', 'bot2', 'bot3'].forEach((id, i) => { r.players[id] = { name: id, role: 'r', col: i + 1, bot: true, online: true, joinedAt: 1001 + i }; });
  r = act(r, { type: 'start', by: 'me', seed: 5, now: 2000 });
  // bot1 picks me -> I am locked onto bot1; bot2 and bot3 are free and can pair
  r = act(r, { type: 'selectTarget', by: 'bot1', pid: 'bot1', target: 'me', now: 2100 });
  assert.strictEqual(st(r, 'me'), 'busy>bot1');
  assert.strictEqual(TW.questionFor(r, 'me', QS) != null, true);
  r = act(r, { type: 'selectTarget', by: 'bot2', pid: 'bot2', target: 'bot3', now: 2200 });
  assert.strictEqual(st(r, 'bot3'), 'busy>bot2');
  const res = TW.reduce(r, { type: 'shoot', pid: 'bot1', target: 'me', botBypass: true, now: 9000 }, QS);
  assert(!res.error);
  r = res.room;
  const res2 = TW.reduce(r, { type: 'shoot', pid: 'bot3', target: 'bot2', botBypass: true, now: 9100 }, QS);
  r = res2.room;
  assert.strictEqual(r.g.round, 2);
  assert.deepStrictEqual(TW.aliveIds(r).sort(), ['bot1', 'bot3']);
});

test('typed answer: trailing/leading spaces, newlines (Enter), double spaces ignored; case still strict', () => {
  assert(TW.sameExact('Electro Motive Force ', 'Electro Motive Force'));
  assert(TW.sameExact(' Electro Motive Force', 'Electro Motive Force'));
  assert(TW.sameExact('Electro Motive Force\n', 'Electro Motive Force'));
  assert(TW.sameExact('Electro  Motive Force', 'Electro Motive Force'));
  assert(TW.sameExact('What is Voltage?\n', 'What is Voltage?'));
  assert(!TW.sameExact('electro motive force', 'Electro Motive Force'), 'English case stays strict');
  assert(!TW.sameExact('Electro Motive Force.', 'Electro Motive Force'), 'punctuation stays strict');
  assert(!TW.sameExact('ElectroMotive Force', 'Electro Motive Force'), 'missing inner space stays wrong');
});

test('typed answer: untypeable fancy bold letters and Ohm sign match plain typing', () => {
  assert(TW.sameExact('Gyroscope', '𝗚𝘆𝗿𝗼𝘀𝗰𝗼𝗽𝗲'));
  assert(TW.sameExact('Display section', '𝗗𝗶𝘀𝗽𝗹𝗮𝘆 𝘀𝗲𝗰𝘁𝗶𝗼𝗻'));
  assert(TW.sameExact('Ohm (Ohm)', 'Ohm (Ω)'));
  assert(TW.sameExact('Ohm (Ω)', 'Ohm (Ω)'));
  assert(!TW.sameExact('gyroscope', '𝗚𝘆𝗿𝗼𝘀𝗰𝗼𝗽𝗲'), 'case strict');
});

test('typed answer: Malayalam chillu / nta / ZWNJ still match, shoot accepts trailing space', () => {
  assert(TW.sameExact('കപ്പാസിറ്ററി\u0D7B\u0D4D\u0D31െ'.replace(/\\u(\w{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))), 'കപ്പാസിറ്ററി\u0D28\u0D4D\u0D31െ'.replace(/\\u(\w{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)))));
  let r = game(['A', 'B']);
  r = act(r, { type: 'selectTarget', by: 'B', target: 'A', now: 2100 });
  const qa = TW.questionFor(r, 'B', QS);
  const res = TW.reduce(r, { type: 'shoot', by: 'B', target: 'A', q: qa.q + ' ', a: qa.a + ' \n', now: 9000 }, QS);
  assert(!res.error, res.error);
  assert.strictEqual(res.room.status, 'finished');
});

test('typed answer: na+virama+ZWJ+ra (drawn as nta conjunct) matches the normally typed nta forms', () => {
  const stored = 'ന്‍റ';   // ന്‍റ  (as stored in shared questions like കംപോണന്‍റ്)
  const nta = 'ന്റ';             // ന്റ
  const chilluVirama = 'ൻ്റ';     // ൻ്റ
  const zwnj = 'ന്‌റ';       // ന്‌റ
  assert(TW.sameExact(nta, stored), 'typed ന്റ must match stored ന്‍റ');
  assert(TW.sameExact(chilluVirama, stored), 'typed ൻ്റ must match stored ന്‍റ');
  assert(TW.sameExact(zwnj, stored));
  assert(TW.sameExact(stored, nta));
  assert(TW.sameExact('ന്‍', 'ൻ'), 'legacy chillu-n at word end still matches atomic chillu');
  assert(!TW.sameExact('ൻറ', nta), 'chillu-n + ra without virama is a different glyph and stays different');
  // Real shared question text, typed the normal way, must enable Shoot in the reducer.
  let r = game(['A', 'B']);
  r = act(r, { type: 'selectTarget', by: 'A', target: 'B', now: 2100 });
  const qa = TW.questionFor(r, 'A', QS);
  const res = TW.reduce(r, { type: 'shoot', by: 'A', target: 'B', q: qa.q, a: qa.a, now: 9000 }, QS);
  assert(!res.error, res.error);
});

console.log('\nALL ' + passed + ' TANK WAR v1.0.4 ENGINE TESTS PASSED!');
