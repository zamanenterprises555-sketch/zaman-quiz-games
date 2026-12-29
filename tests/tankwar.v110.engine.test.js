// Tank War v1.1.0 unit tests: conceptOk shoot, shield enforcement, localConceptFallback
const assert = require('assert');
const TW = require('../tank-war/twengine.js');

const QS = {
  'OPTIONAL QUESTIONS 1': [
    { q: 'മൊബൈൽ ഫോണിൽ ചാർജിംഗ് ഐസിയുടെ പ്രധാന ജോലി എന്താണ്?', ans: 'ബാറ്ററി സുരക്ഷിതമായി ചാർജ് ചെയ്യുക' },
    { q: 'What is a buck converter?', ans: 'Steps down DC voltage' }
  ]
};

let r = TW.newRoom({ code: 'TW110', pid: 'p1', name: 'Anwar', now: 1000, set: 'OPTIONAL QUESTIONS 1' });
r = TW.reduce(r, { type: 'join', pid: 'p2', name: 'Raju', ph: '9876543211', now: 1001 }, QS).room;
r = TW.reduce(r, { type: 'start', by: 'p1', seed: 42, now: 2000 }, QS).room;
r = TW.reduce(r, { type: 'selectTarget', by: 'p1', target: 'p2', now: 2100 }, QS).room;

// 1) Without conceptOk, paraphrased English fails exact match
const failExact = TW.reduce(r, { type: 'shoot', by: 'p1', target: 'p2', text: 'Charging IC regulates voltage to charge battery safely', now: 10000 }, QS);
assert(failExact.error, 'paraphrased text without conceptOk must be rejected by exact check');

// 2) With conceptOk=true, target with active shield MUST still be blocked
const rShield = JSON.parse(JSON.stringify(r));
rShield.g.tanks.p2.shieldUntil = 15000;
const shieldBlocked = TW.reduce(rShield, { type: 'shoot', by: 'p1', target: 'p2', text: 'Charging IC regulates voltage to charge battery safely', conceptOk: true, now: 10000 }, QS);
assert(shieldBlocked.error && /Shield/.test(shieldBlocked.error), 'shield must still block conceptOk shoot');

// 3) With conceptOk=true and no shield, shoot succeeds (+10 pts, +1 kill)
const okConcept = TW.reduce(r, { type: 'shoot', by: 'p1', target: 'p2', text: 'Charging IC regulates voltage to charge battery safely', conceptOk: true, now: 10000 }, QS);
assert(!okConcept.error, 'conceptOk shoot should succeed: ' + okConcept.error);
assert.strictEqual(okConcept.room.g.tanks.p2.alive, false, 'target destroyed');
assert.strictEqual(okConcept.room.g.tanks.p1.kills, 1, '+1 kill');
assert.strictEqual(okConcept.room.g.tanks.p1.pts, 10, '+10 pts');

// 4) localConceptFallback
const fbShort = TW.localConceptFallback('abc', { q: 'What is a buck converter?', a: 'Steps down DC voltage' });
assert.strictEqual(fbShort.ok, false, 'too short rejected by fallback');
const fbGood = TW.localConceptFallback('buck converter steps down DC voltage', { q: 'What is a buck converter?', a: 'Steps down DC voltage' });
assert.strictEqual(fbGood.ok, true, 'overlapping keywords accepted by fallback');

console.log('ALL PASS: tankwar.v110.engine.test.js');
