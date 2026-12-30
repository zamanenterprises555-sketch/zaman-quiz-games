// node tests/football.engine.test.js : Zaman Football Quiz v2 match rules (hub v2.4.0; v2.3.0 save & counter-shot rotation: all right = shot / save, one wrong = the other team scores)
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const F = require('../football/fengine.js');
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
const QS = questionSets, SET = 'OPTIONAL QUESTIONS 1', SET2 = 'OPTIONAL QUESTIONS 2', POOL = F.pool(QS, SET);
ok(F.playable(QS, SET) && POOL.length === 30, 'set 1 playable with 30 questions (same sets as rally)');
ok(F.playable(QS, SET2), 'set 2 playable');
let T = 1000;
function mk(na, nb, opt) {
  opt = opt || {};
  let room = F.newRoom({ code: 'ABC123', pid: 'adm', name: 'Admin', now: 1, adm: 'adm', set: opt.set || SET });
  const R = (a) => { const r = F.reduce(room, Object.assign({ now: a.now != null ? a.now : T }, a), QS); if (!r.error) room = r.room; return r; };
  for (let i = 0; i < na; i++) R({ type: 'join', pid: 'a' + i, name: 'A' + i, ph: '98000000' + (10 + i), by: 'a' + i });
  for (let i = 0; i < nb; i++) R({ type: 'join', pid: 'b' + i, name: 'B' + i, ph: '97000000' + (10 + i), by: 'b' + i });
  for (let i = 0; i < na; i++) R({ type: 'role', role: 'a', pid: 'a' + i, by: 'adm' });
  for (let i = 0; i < nb; i++) R({ type: 'role', role: 'b', pid: 'b' + i, by: 'adm' });
  return { R, get room() { return room; }, set room(v) { room = v; }, get g() { return room.g; } };
}
// start + the toss picture is over
function kick(m, tw) { let r = m.R({ type: 'start', seed: 12345, tw, by: 'adm' }); if (r.error) return r; T += F.TOSS_MS; return m.R({ type: 'next', by: 'a0' }); }
// the current attack: every member answers; wrong = list of player ids who answer wrong
function attack(m, wrongIds) {
  const g = m.g, ids = Object.keys(g.cur.qs); T += 3000;
  // Existing clock tests move the match clock forward; keep this helper's attack within its answer window.
  if (T - g.cur.at > F.ANS_MS - 5000 && !g.cur.pen) g.cur.at = T;
  for (const id of ids) { if (m.g.phase !== 'q' || g.cur.st) break; m.R({ type: 'ans', pid: id, ok: !(wrongIds || []).includes(id), by: id }); T += 500; }
  return m.g.last;
}
function after(m) {
  if (m.g.phase === 'q' && m.g.cur && m.g.cur.st === 'shot') { T = Math.max(T, m.g.cur.dl + 1); m.R({ type: 'timeout', by: 'adm' }); }
  T = Math.max(T + F.RES_MS, m.g.until || 0); return m.R({ type: 'next', by: 'b0' });
}

// ---- lobby: admin system, players, approval
let m = mk(3, 3);
ok(m.room.v === 1 && m.room.gm === 'fq2' && typeof m.room.host === 'string' && m.room.status === 'lobby', 'new room fits the existing footballRooms rules (v 1, host, status) + gm fq2');
ok(F.teamIds(m.room, 'a').length === 3 && F.teamIds(m.room, 'b').length === 3 && m.room.players.adm.role === 's', '3 v 3, admin does not play');
ok(!!m.R({ type: 'start', seed: 1, by: 'a0' }).error, 'only the room admin can start');
ok(!!m.R({ type: 'kick', pid: 'b2', by: 'a0' }).error, 'only the admin removes a player');
ok(!m.R({ type: 'kick', pid: 'b2', by: 'adm' }).error && !m.room.players.b2 && m.room.ban.b2 && m.room.ban.n9700000012, 'admin removes a player (banned by id and phone)');
ok(!!m.R({ type: 'join', pid: 'b2', name: 'x', ph: '9700000012', by: 'b2' }).error, 'removed player cannot join again');
ok(!!m.R({ type: 'join', pid: 'zz', name: 'x', ph: '9700000012', by: 'zz' }).error, 'removed phone number cannot join again');
let nop = m.R({ type: 'join', pid: 'np', name: 'NoPhone', by: 'np' }); ok(!nop.error && m.room.players.np.role === 's', 'no phone number = spectator only');
ok(!!m.R({ type: 'role', role: 'a', by: 'np' }).error, 'needs a phone number to play');
ok(!!m.R({ type: 'setSet', set: SET2, by: 'a0' }).error && !m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && m.room.set === SET2, 'set picked by the admin only');
m.R({ type: 'setSet', set: SET, by: 'adm' });

// ---- toss
m = mk(3, 3); let r0 = m.R({ type: 'start', seed: 777, by: 'adm' });
ok(!r0.error && m.room.status === 'playing' && m.g.phase === 'toss' && (m.g.poss === 'a' || m.g.poss === 'b') && m.g.poss === m.g.tw, 'computer toss gives the ball to one team');
ok(F.clock(m.g, T + 3000) === 0, 'clock does not run during the toss picture');
ok(!!m.R({ type: 'next', by: 'a1', now: T + 1000 }).error, 'toss picture cannot be skipped early');
const tosses = new Set(); for (let s = 1; s < 40; s++) { const x = mk(1, 1); x.R({ type: 'start', seed: s * 99991, by: 'adm' }); tosses.add(x.g.tw); } ok(tosses.size === 2, 'toss can go either way');

// ---- attack: different questions, no repeats
m = mk(3, 3); kick(m, 'a');
let g = m.g, qa = g.cur.qs;
ok(g.phase === 'q' && g.cur.t === 'a' && Object.keys(qa).sort().join() === 'a0,a1,a2', 'every member of the team with the ball gets a question');
ok(new Set(Object.values(qa)).size === 3 && Object.values(qa).every(x => POOL.includes(x)), 'all different questions from the chosen set');
ok(F.clock(g, T + 5000) === 5000, 'clock runs from the kick-off');
ok(!!m.R({ type: 'ans', pid: 'b0', ok: true, by: 'b0' }).error, 'the other team cannot answer');
ok(!!m.R({ type: 'ans', pid: 'a1', ok: true, by: 'a0' }).error, 'nobody answers for somebody else');
// v2.4.0: all correct = SHOT; defenders press Save
let l = attack(m, []);
ok(m.g.cur.st === 'shot' && m.g.sc.a === 0 && m.g.sc.b === 0 && m.g.cur.shooter === 'a2', 'all correct = SHOT on team B, no goal yet; last correct answerer shoots');
ok(m.g.poss === 'a' && m.g.phase === 'q', 'defenders get the Save option immediately');
m.R({ type: 'save', pid: 'b0', by: 'b0' }); ok(m.g.phase === 'q' && m.g.cur.st === 'save' && m.g.cur.saver === 'b0', 'team B: one defender answers the save question');
T += 2000; m.R({ type: 'ans', pid: 'b0', ok: false, by: 'b0' });
ok(m.g.phase === 'res' && m.g.last.k === 'goal' && m.g.last.by === 'a' && m.g.sc.a === 1 && m.g.sc.b === 0 && m.g.poss === 'b', 'save answer wrong = team A goal; team B answers next');
ok(!!m.R({ type: 'ans', pid: 'b2', ok: true, by: 'b2' }).error, 'no answers after the attack is over');
after(m); ok(m.g.cur.t === 'b' && !m.g.cur.st, 'next chance: team B');
l = attack(m, ['b1']); ok(l.kind === 'own' && l.by === 'a' && m.g.sc.a === 2 && m.g.poss === 'a', 'team B one wrong = self-goal, team A goal');
after(m); l = attack(m, ['a1']); ok(l.kind === 'own' && l.by === 'b' && m.g.sc.b === 1 && m.g.poss === 'b', 'team A one wrong = team B goal');
after(m); l = attack(m, []); ok(m.g.cur.st === 'shot' && m.g.cur.t === 'b' && m.g.sc.a === 2, 'B all right = shot on A');
m.R({ type: 'save', pid: 'a0', by: 'a0' }); m.R({ type: 'ans', pid: 'a0', ok: true, by: 'a0' });
ok(m.g.last.k === 'save' && m.g.sc.a === 2 && m.g.sc.b === 1 && m.g.poss === 'a', 'A saves, no goal; A answers next');
// timeout
after(m); const at0 = m.g.cur.at; m.R({ type: 'ans', pid: Object.keys(m.g.cur.qs)[0], ok: true, by: Object.keys(m.g.cur.qs)[0], now: at0 + 5000 });
ok(!!m.R({ type: 'timeout', by: 'b0', now: at0 + 30000 }).error, 'timeout not before 1 minute');
ok(!m.R({ type: 'timeout', by: 'b0', now: at0 + F.ANS_MS + F.GRACE_MS + 10 }).error && m.g.cur.st === 'shoot' && m.g.sc.b === 1, 'timeout after 1 minute = opposing team gets Shoot');
T = at0 + F.ANS_MS + F.GRACE_MS + 10;
const late = mk(1, 1); kick(late, 'a'); const la = late.g.cur.at; late.R({ type: 'ans', pid: 'a0', ok: true, by: 'a0', now: la + F.ANS_MS + F.GRACE_MS + 5 });
ok(late.g.cur.st === 'shoot' && late.g.sc.b === 0, 'an answer after the minute opens the timeout Shoot window, no self-goal');
// no repeats over a whole match
const seen = []; let dup = false;
m = mk(2, 2); kick(m, 'a');
for (let i = 0; i < 15 && m.g.phase === 'q'; i++) { Object.values(m.g.cur.qs).forEach(x => { if (seen.includes(x)) dup = true; seen.push(x); }); attack(m, [Object.keys(m.g.cur.qs)[0]]); after(m); }
ok(!dup && seen.length === 30, 'questions rotate and a question already asked never comes again (all 30 questions of the set, no repeats)');
// set runs out -> admin asked to change the set
ok(m.g.phase === 'noq' && !m.g.run, 'set runs out -> the admin is asked to change the set, clock stopped');
const frozen = F.clock(m.g, T); T += 60000; ok(F.clock(m.g, T) === frozen, 'clock does not run while waiting for a new set');
ok(!!m.R({ type: 'resume', by: 'adm' }).error, 'cannot go on without new questions');
ok(!!m.R({ type: 'setSet', set: SET2, by: 'a0' }).error, 'only the admin changes the set');
ok(!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && m.g.set === SET2 && !m.R({ type: 'resume', by: 'adm' }).error && m.g.phase === 'q' && Object.values(m.g.cur.qs).every(x => x.startsWith(SET2 + '|')), 'admin changes the set -> play goes on with the new set');
ok(F.clock(m.g, T + 1000) === frozen + 1000, 'clock runs again');

// ---- half time at 10:00, set change, 2nd half
m = mk(2, 2); kick(m, 'b'); const k0 = T;
attack(m, []); after(m); // B goal, A ball
ok(!!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error, 'set cannot be changed in the middle of a half');
T = k0 + 9 * 60000 + 50000; attack(m, ['a1']); T += 20000; // attack in progress crosses 10:00
ok(m.g.phase === 'res', 'attack that crossed 10:00 is finished first');
after(m); ok(m.g.phase === 'half' && !m.g.run && F.clock(m.g, T + 99999) === F.HALF_MS, 'HALF TIME at 10:00, clock stopped');
ok(!!m.R({ type: 'next', by: 'a0' }).error, 'half time is not skipped by players');
ok(!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && m.g.set === SET2, 'admin changes the set at half time');
ok(!m.R({ type: 'resume', by: 'adm' }).error && m.g.half === 2 && m.g.phase === 'q' && m.g.cur.t === 'a' && Object.values(m.g.cur.qs).every(x => x.startsWith(SET2 + '|')), '2nd half: the team that did not start gets the ball, new set used');
ok(F.clock(m.g, T + 1000) === F.HALF_MS + 1000, '2nd half clock starts at 10:00');
const hta = mk(1, 1); kick(hta, 'a'); T += F.HALF_MS; attack(hta, []); after(hta); ok(hta.g.phase === 'half', 'half time (auto test)');
ok(!!hta.R({ type: 'next', by: 'a0', now: T + 60000 }).error && !hta.R({ type: 'next', by: 'a0', now: T + F.HT_AUTO_MS + 1 }).error && hta.g.half === 2, 'half time goes on by itself after 5 minutes if the admin does nothing');
T += F.HT_AUTO_MS + 1;

// ---- end at 20:00
m = mk(1, 1); kick(m, 'a'); const s0 = T;
attack(m, []); m.R({ type: 'save', pid: 'b0', by: 'b0' }); m.R({ type: 'ans', pid: 'b0', ok: false, by: 'b0' }); after(m); // 1-0, B next
attack(m, []); m.R({ type: 'save', pid: 'a0', by: 'a0' }); m.R({ type: 'ans', pid: 'a0', ok: true, by: 'a0' }); after(m); // B shot saved, A next
T = s0 + F.HALF_MS + 1000; m.g.cur.at = T;
attack(m, []); m.R({ type: 'save', pid: 'b0', by: 'b0' }); m.R({ type: 'ans', pid: 'b0', ok: true, by: 'b0' }); after(m); m.R({ type: 'resume', by: 'adm' });
T += 9 * 60000 + 30000; ok(m.g.phase === 'q' && m.g.cur.t === 'b', 'still playing at 19:3x');
T += 40000; attack(m, []);
m.R({ type: 'save', pid: 'a0', by: 'a0' }); m.R({ type: 'ans', pid: 'a0', ok: true, by: 'a0' });
ok(m.g.phase === 'res' && m.room.status === 'playing', 'attack in progress at 20:00 finishes');
after(m); ok(m.room.status === 'finished' && m.g.res.w === 'a' && m.g.res.by === 'goals', 'match ends after 20:00, team A wins 1-0');

// ---- draw -> penalties
m = mk(2, 2); kick(m, 'a'); const p0 = T;
T = p0 + F.HALF_MS + 1; attack(m, ['a0']); after(m); m.R({ type: 'resume', by: 'adm' });
T += F.HALF_MS + 1; attack(m, ['a0', 'b0']); after(m);
ok(m.room.status === 'playing' && m.g.pen && m.g.phase === 'q' && m.g.cur.pen === 1 && Object.keys(m.g.cur.qs).length === 1, '0-0 at 20:00 -> penalty shootout, one kicker, one question');
const f = m.g.pen.f, kickers = [];
// first team scores all, second misses all -> ends 3-0 after 3 kicks each (cannot catch up)
for (let i = 0; i < 12 && m.room.status === 'playing'; i++) { const id = Object.keys(m.g.cur.qs)[0]; kickers.push(id); attack(m, m.g.cur.t === f ? [] : [id]); after(m); }
ok(m.room.status === 'finished' && m.g.res.by === 'pens' && m.g.res.w === f && kickers.length === 6, 'shootout ends when the other team cannot catch up (3-0 after 3 each)');
ok(kickers.filter((x, i) => i % 2 === 0).join() === (f === 'a' ? 'a0,a1,a0' : 'b0,b1,b0'), 'team members take the kicks in turn');
// penDone logic
const pd = (a, b) => F.penDone({ pen: { a, b } });
ok(pd([1, 1, 1, 1, 1], [1, 1, 1, 1, 1]) === '' && pd([1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 0]) === 'a' && pd([1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1]) === 'b', 'sudden death after 5 each');
ok(pd([1, 0, 1, 0, 1], [1, 1, 1, 0]) === '' && pd([1, 0, 0, 0, 1], [1, 1, 1, 1]) === 'b', '5-kick rule: early end only when it cannot change');
ok(pd(Array(10).fill(0), Array(10).fill(0)) === 'tie', 'after 10 kicks each still level = draw');
// mixed shootout
m = mk(1, 1); kick(m, 'a'); T += F.HALF_MS + 1; attack(m, ['a0']); after(m); m.R({ type: 'resume', by: 'adm' }); T += F.HALF_MS + 1; attack(m, ['b0']); after(m);
let n = 0; while (m.room.status === 'playing' && n < 40) { const id = Object.keys(m.g.cur.qs)[0]; attack(m, n % 4 === 3 ? [id] : []); after(m); n++; }
ok(m.room.status === 'finished' && ['a', 'b'].includes(m.g.res.w) && m.g.res.by === 'pens', 'shootout with misses ends with a winner (' + n + ' kicks)');
ok(!m.R({ type: 'reset', by: 'adm' }).error && m.room.status === 'lobby' && !m.room.g, 'admin back to the lobby for the next match');

// ---- solo: computer players
let s = F.newRoom({ code: 'SOLO', pid: 'me', name: 'Me', now: 1, solo: true, set: SET, role: 'a' });
s.players.m1 = { name: 'bot', role: 'a', bot: true, skill: 0.8, online: true, joinedAt: 2 }; s.players.c1 = { name: 'cbot', role: 'b', bot: true, skill: 0.7, online: true, joinedAt: 3 };
let rr = F.reduce(s, { type: 'start', seed: 5, tw: 'a', by: 'solo', now: 10 }, QS); s = rr.room; s = F.reduce(s, { type: 'next', by: 'solo', now: 10 + F.TOSS_MS }, QS).room;
ok(s.g.phase === 'q' && Object.keys(s.g.cur.qs).sort().join() === 'm1,me', 'solo: you + computer team mate get questions');
let r1 = F.reduce(s, { type: 'ans', pid: 'm1', ok: true, by: 'm1', now: 9000 }, QS); ok(!r1.error, 'solo: a computer player answers'); s = r1.room;
s = F.reduce(s, { type: 'ans', pid: 'me', ok: true, by: 'solo', now: 9500 }, QS).room; ok(s.g.cur.st === 'shot' && s.g.sc.a === 0 && s.g.cur.shooter === 'me', 'solo: both right = shot on the computer team by the last answerer (no goal yet)');
s = F.reduce(s, { type: 'save', pid: 'c1', by: 'c1', now: 10000 }, QS).room; ok(s.g.cur.st === 'save' && s.g.cur.saver === 'c1', 'solo: computer team tries to save');
s = F.reduce(s, { type: 'ans', pid: 'c1', ok: false, by: 'solo', now: 12000 }, QS).room; ok(s.g.last.k === 'goal' && s.g.last.by === 'a' && s.g.sc.a === 1 && s.g.poss === 'b', 'solo: computer team fails the save = my team goal; computer team answers next');

// ---- v2.1.0: the result list data (everybody sees it after an attack)
ok(F.RES_MS === 5000, 'result pause is 5 s');
m = mk(3, 2); kick(m, 'a'); T += 4000; m.R({ type: 'ans', pid: 'a0', ok: true, typed: '  Thermistor   ', by: 'a0' }); T += 1000; m.R({ type: 'ans', pid: 'a1', ok: false, typed: 'തെറ്റ്', by: 'a1' });
let L = m.g.last; ok(m.g.phase === 'res' && L.k === 'goal' && L.by === 'b' && Object.keys(L.qs).sort().join() === 'a0,a1,a2', 'result: the whole team is listed (all 3 members + their questions)');
ok(L.ans.a0.ok === true && L.ans.a0.x === 'Thermistor' && L.ans.a1.ok === false && L.ans.a1.x === 'തെറ്റ്', 'result: right / wrong + the typed answer of each player');
ok(!L.ans.a2, 'result: a player who had not answered when the attack ended early has no answer (shown as «ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു»)');
ok(F.clock(m.g, m.g.until) - F.clock(m.g, m.g.until - F.RES_MS) === F.RES_MS, 'the 5 s result pause is part of the game clock');
ok(!!m.R({ type: 'ans', pid: 'a2', ok: true, typed: 'x', by: 'a2' }).error, 'the late player cannot answer after the attack ended');
after(m); ok(m.g.cur.t === 'b' && !m.g.cur.sv && !m.g.cur.ans.b0, 'after the goal the other team (B, scored) starts the next kickoff, clean (v2.3.1)');
m = mk(3, 2); kick(m, 'a'); const t0 = m.g.cur.at; m.R({ type: 'ans', pid: 'a0', ok: true, typed: 'ശരി', by: 'a0', now: t0 + 5000 });
m.R({ type: 'timeout', by: 'b0', now: t0 + F.ANS_MS + F.GRACE_MS + 5 });
m.R({ type: 'timeout', by: 'b0', now: t0 + F.ANS_MS + F.GRACE_MS + 5 + F.SHOOT_MS + 1 }); L = m.g.last;
ok(L.k === 'pass' && !L.by && L.ans.a0.ok && !L.ans.a0.t && L.ans.a1.t === 1 && L.ans.a2.t === 1 && L.ans.a1.x === '' && !L.ans.a1.ok, 'result: timeout = ⏳ for the players who did not answer, the right one stays ✅');
m = mk(2, 2); kick(m, 'b'); attack(m, []); ok(m.g.cur.st === 'shot' && m.g.cur.ans.b0.ok && m.g.cur.ans.b1.ok && Object.keys(m.g.cur.ans).length === 2, 'shot: everybody ✅');
m = mk(1, 1); kick(m, 'a'); T += F.HALF_MS; attack(m, []); after(m); m.R({ type: 'resume', by: 'adm' }); T += F.HALF_MS; attack(m, []); after(m);
ok(m.g.pen && m.g.cur.pen === 1, 'penalty setup'); attack(m, ['a0', 'b0']); ok(m.g.last.pen === 1 && Object.keys(m.g.last.qs).length === 1 && m.g.last.ans[Object.keys(m.g.last.qs)[0]], 'result list also exists for a penalty kick (one kicker)');

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
