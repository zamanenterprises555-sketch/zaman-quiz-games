// Tank War v1.0.5 engine tests: All Sets Shuffled pool (every playable shared set, deduplicated, no repeat until exhausted,
// clean reshuffle), specific set vs All Sets, and admin changing the set on the result screen before the next match.
const assert = require('assert');
const TW = require('../tank-war/twengine.js');

const QS = {
  'OPTIONAL QUESTIONS 1': [
    { q: 'Q1 voltage?', ans: 'Volt' }, { q: 'Q2 current?', ans: 'Ampere' }, { q: 'Q3 resistance?', ans: 'Ohm' }
  ],
  'OPTIONAL QUESTIONS 2': [
    { q: 'Q4 power?', o: ['Watt', 'Volt'], a: 0 }, { q: 'Q2 current?', ans: 'Ampere' }, // duplicate of set 1
    { q: 'Q5 capacitor?', ans: 'Farad' }
  ],
  'OPTIONAL QUESTIONS 3': [
    { q: 'Q6 diode?', ans: 'PN junction' }, { q: '', ans: 'broken' }, { q: 'Q7 frequency?', ans: 'Hertz' }
  ],
  'OPTIONAL QUESTIONS 4': [] // empty / not playable: contributes nothing
};
const ALL = TW.ALL_SET;
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('✓', name); }

test('ALL_SET id and Malayalam label', () => {
  assert.strictEqual(ALL, '__all__');
  assert(/എല്ലാ ചോദ്യങ്ങളും മിക്സ്/.test(TW.ALL_LABEL));
  assert.strictEqual(TW.setLabel(ALL), TW.ALL_LABEL);
  assert.strictEqual(TW.setLabel('OPTIONAL QUESTIONS 2'), 'OPTIONAL QUESTIONS 2');
});

test('All Sets combines every playable set, deduplicated, in a fixed order', () => {
  const p = TW.pool(QS, ALL);
  assert.deepStrictEqual(p.map(x => x.a), ['Volt', 'Ampere', 'Ohm', 'Watt', 'Farad', 'PN junction', 'Hertz']);
  assert.strictEqual(p.length, 7);
  assert(TW.playable(QS, ALL));
  assert.deepStrictEqual(TW.pool(QS, 'all').map(x => x.q), p.map(x => x.q)); // alias
  // order of keys in the object does not matter (same pool on every phone)
  const rev = {}; Object.keys(QS).reverse().forEach(k => { rev[k] = QS[k]; });
  assert.deepStrictEqual(TW.pool(rev, ALL), p);
});

test('newly approved set is included in All Sets automatically', () => {
  const more = Object.assign({}, QS, { 'OPTIONAL QUESTIONS 5': [{ q: 'Q8 inductor?', ans: 'Henry' }] });
  assert.strictEqual(TW.pool(more, ALL).length, 8);
});

test('specific set still gives only its own questions', () => {
  assert.strictEqual(TW.pool(QS, 'OPTIONAL QUESTIONS 1').length, 3);
  assert.strictEqual(TW.pool(QS, 'OPTIONAL QUESTIONS 2').length, 3);
  assert.strictEqual(TW.pool(QS, 'OPTIONAL QUESTIONS 4').length, 0);
  assert(!TW.playable(QS, 'OPTIONAL QUESTIONS 4'));
});

function act(r, a) { const res = TW.reduce(r, a, QS); assert(!res.error, a.type + ' ' + (a.by || '') + ': ' + res.error); return res.room; }
// long chain game with 2 tanks: after each duel both tanks are put back to 'free' (test-only reset of the
// round state; the question deck g.deck / g.deckPos is untouched), so the same game keeps drawing questions.
function chainQuestions(set, n, seed) {
  let r = TW.newRoom({ code: 'TWCH', pid: 'adm', name: 'adm', now: 1000, set, adm: 'adm' });
  ['p1', 'p2'].forEach((id, i) => { r = act(r, { type: 'join', pid: id, name: id, ph: '98765432' + (10 + i), now: 1001 + i }); });
  r = act(r, { type: 'start', by: 'adm', seed, now: 2000 });
  const got = [];
  let now = 3000;
  while (got.length < n) {
    r = act(r, { type: 'selectTarget', by: 'p1', target: 'p2', now: now++ });
    for (const id of ['p1', 'p2']) { const qa = TW.questionFor(r, id, QS); assert(qa, id + ' has a question'); got.push(qa.q + '|' + qa.a); }
    r = JSON.parse(JSON.stringify(r));
    ['p1', 'p2'].forEach(id => { const t = r.g.tanks[id]; t.status = 'free'; t.target = null; t.alive = true; t.qi = null; /* as settleRounds does at the next round */ });
  }
  return got;
}

test('All Sets game: questions come shuffled from every set without repeats until the pool is exhausted, then reshuffle', () => {
  const pool = TW.pool(QS, ALL).map(x => x.q + '|' + x.a);
  const orders = [];
  for (const seed of [1, 7, 12345, 999999]) {
    const got = chainQuestions(ALL, pool.length * 3, seed);
    orders.push(got.slice(0, pool.length).join(','));
    // walk the chain: no question repeats until every question of every set has been used; then a new shuffled round starts
    let seen = new Set(), rounds = 0;
    for (const q of got) {
      if (seen.has(q)) {
        assert.strictEqual(seen.size, pool.length, 'repeat only after all ' + pool.length + ' questions were used (seed ' + seed + '): ' + got.join(', '));
        rounds++; seen = new Set();
      }
      seen.add(q);
    }
    assert(rounds >= 2, 'pool was exhausted and reshuffled at least twice');
  }
  assert(new Set(orders).size > 1, 'different games get different shuffles');
});

test('specific set game only uses that set', () => {
  const got = chainQuestions('OPTIONAL QUESTIONS 1', 9, 5);
  got.forEach(q => assert(/^Q[123] /.test(q), q));
});

test('admin can change the set on the result screen; reset keeps it for the next match', () => {
  let r = TW.newRoom({ code: 'TW105', pid: 'adm', name: 'adm', now: 1000, set: ALL, adm: 'adm' });
  assert.strictEqual(r.set, ALL);
  r = act(r, { type: 'join', pid: 'p1', name: 'p1', ph: '9876543210', now: 1001 });
  r = act(r, { type: 'join', pid: 'p2', name: 'p2', ph: '9876543211', now: 1002 });
  r = act(r, { type: 'start', by: 'adm', seed: 3, now: 2000 });
  assert.strictEqual(TW.pool(QS, r.set).length, 7, 'started with All Sets');
  // cannot change while playing
  assert(TW.reduce(r, { type: 'set', by: 'adm', set: 'OPTIONAL QUESTIONS 1', now: 2100 }, QS).error);
  r = act(r, { type: 'endGame', by: 'adm', now: 2200 });
  assert.strictEqual(r.status, 'finished');
  // non-admin cannot change
  assert(TW.reduce(r, { type: 'set', by: 'p1', set: 'OPTIONAL QUESTIONS 1', now: 2300 }, QS).error);
  r = act(r, { type: 'set', by: 'adm', set: 'OPTIONAL QUESTIONS 2', now: 2300 });
  assert.strictEqual(r.set, 'OPTIONAL QUESTIONS 2');
  r = act(r, { type: 'reset', by: 'adm', now: 2400 });
  assert.strictEqual(r.status, 'lobby');
  assert.strictEqual(r.set, 'OPTIONAL QUESTIONS 2', 'choice made on result screen carried into lobby');
  r = act(r, { type: 'start', by: 'adm', seed: 4, now: 2500 });
  r = act(r, { type: 'selectTarget', by: 'p1', target: 'p2', now: 2600 });
  const qa = TW.questionFor(r, 'p1', QS);
  assert(['Q4 power?', 'Q2 current?', 'Q5 capacitor?'].includes(qa.q), qa.q);
  // and back to All Sets on the next result
  r = act(r, { type: 'endGame', by: 'adm', now: 2700 });
  r = act(r, { type: 'reset', by: 'adm', now: 2800 });
  assert.strictEqual(r.set, 'OPTIONAL QUESTIONS 2', 'reset without change keeps the set');
  r = act(r, { type: 'set', by: 'adm', set: ALL, now: 2900 });
  assert.strictEqual(r.set, ALL);
});

console.log(passed + ' passed');
