// node tests/football.rotation.test.js : Football Quiz v2.3.0 (hub v2.7.6) SAVE & COUNTER-SHOT ROTATION
// kickoff all right = shot (no goal); the other team all right = save + counter-shot, back and forth;
// one wrong / timeout on ANY turn = that team concedes, the other team +1 goal; next kickoff by the OTHER team, the one that scored (v2.3.1);
// half time / full time / penalties wait for a rally (a shot in the air) to finish; solo, admin plays, late join.
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const F = require('../football/fengine.js');
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
const QS = questionSets, SET = 'OPTIONAL QUESTIONS 1', SET2 = 'OPTIONAL QUESTIONS 2';
let T = 1000;
function mk(na, nb, opt) {
  opt = opt || {};
  let room = F.newRoom({ code: 'ABC123', pid: 'adm', name: 'Admin', now: 1, adm: 'adm', set: SET });
  const R = (a) => { const r = F.reduce(room, Object.assign({ now: a.now != null ? a.now : T }, a), QS); if (!r.error) room = r.room; return r; };
  for (let i = 0; i < na; i++) R({ type: 'join', pid: 'a' + i, name: 'A' + i, ph: '98000000' + (10 + i), by: 'a' + i });
  for (let i = 0; i < nb; i++) R({ type: 'join', pid: 'b' + i, name: 'B' + i, ph: '97000000' + (10 + i), by: 'b' + i });
  for (let i = 0; i < na; i++) R({ type: 'role', role: 'a', pid: 'a' + i, by: 'adm' });
  for (let i = 0; i < nb; i++) R({ type: 'role', role: 'b', pid: 'b' + i, by: 'adm' });
  if (opt.ap) { R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); }
  return { R, get room() { return room; }, set room(v) { room = v; }, get g() { return room.g; } };
}
function kick(m, tw) { const r = m.R({ type: 'start', seed: 12345, tw, by: 'adm' }); if (r.error) return r; T += F.TOSS_MS; return m.R({ type: 'next', by: 'a0' }); }
function turn(m, wrongIds) { // everybody of the active team answers
  const ids = Object.keys(m.g.cur.qs); T += 3000;
  for (const id of ids) { if (m.g.phase !== 'q') break; m.R({ type: 'ans', pid: id, ok: !(wrongIds || []).includes(id), by: id }); T += 500; }
  return m.g.last;
}
function after(m) { T += F.RES_MS; return m.R({ type: 'next', by: 'b0' }); }
const score = m => m.g.sc.a + '-' + m.g.sc.b;

// ---- 1. kickoff shot
let m = mk(3, 2); kick(m, 'a');
ok(m.g.phase === 'q' && m.g.cur.t === 'a' && !m.g.cur.sv && !m.g.shot, 'kickoff: team A (toss winner) starts, not a save turn');
let l = turn(m, []);
ok(l.k === 'shot' && l.t === 'a' && score(m) === '0-0' && m.g.shot === 'a' && l.rl === 1, 'kickoff: all of team A right = SHOT on team B goal, NO goal yet (0-0)');
ok(m.g.poss === 'b', 'fresh questions go to team B');
after(m);
ok(m.g.phase === 'q' && m.g.cur.t === 'b' && m.g.cur.sv === 1 && Object.keys(m.g.cur.qs).sort().join() === 'b0,b1', 'team B turn is a SAVE & COUNTER-SHOT turn, every B member has a question');
const usedA = Object.values(m.g.last.qs); ok(Object.values(m.g.cur.qs).every(x => !usedA.includes(x)), 'team B gets fresh questions (none repeated)');

// ---- 2. save + counter-shot back and forth
l = turn(m, []);
ok(l.k === 'save' && l.t === 'b' && score(m) === '0-0' && m.g.shot === 'b' && l.rl === 2, 'team B all right = SAVE + COUNTER-SHOT: saved, shot now on team A goal, still 0-0');
after(m); ok(m.g.cur.t === 'a' && m.g.cur.sv === 1 && m.g.cur.rl === 2, 'team A now saves + counter-shoots');
l = turn(m, []);
ok(l.k === 'save' && l.t === 'a' && score(m) === '0-0' && m.g.shot === 'a' && l.rl === 3, 'team A all right = SAVE + COUNTER-SHOT back at team B');
ok(m.g.log.filter(x => x.k === 'save').length === 2 && m.g.log.filter(x => x.k === 'shot').length === 1, 'commentary log records the shot and each save + counter-shot');

// ---- 3. wrong on a save turn = the saving team concedes
after(m); ok(m.g.cur.t === 'b' && m.g.cur.sv === 1, 'B save turn');
T += 2000; m.R({ type: 'ans', pid: 'b0', ok: true, by: 'b0' }); ok(m.g.phase === 'q', 'one right answer: waiting for the team mate');
m.R({ type: 'ans', pid: 'b1', ok: false, by: 'b1' }); l = m.g.last;
ok(m.g.phase === 'res' && l.k === 'goal' && l.by === 'a' && l.t === 'b' && l.sv === 1 && score(m) === '1-0', 'save turn: one B player wrong = team B concedes, team A +1 GOAL');
ok(!m.g.shot && !m.g.rl && m.g.poss === 'a', 'rally reset; the other team (A, scored) starts the next kickoff');
ok(m.g.log[m.g.log.length - 1].k === 'goal' && m.g.log[m.g.log.length - 1].by === 'a', 'log: goal for A');
after(m); ok(m.g.phase === 'q' && m.g.cur.t === 'a' && !m.g.cur.sv, 'next kickoff: team A, a kickoff shot (not a save)');

// ---- 4. wrong on a kickoff = the kicking team concedes
l = turn(m, ['a0']);
ok(l.k === 'goal' && l.by === 'b' && !l.sv && score(m) === '1-1' && m.g.poss === 'b' && !m.g.shot, 'kickoff: one A player wrong = team A concedes, team B +1 GOAL; ball goes to team B');

// ---- 5. timeout on kickoff and on save
after(m); let at = m.g.cur.at;
ok(!m.R({ type: 'timeout', by: 'a0', now: at + F.ANS_MS + F.GRACE_MS + 10 }).error, 'timeout accepted after 1 minute');
T = at + F.ANS_MS + F.GRACE_MS + 10; l = m.g.last;
ok(l.k === 'goal' && l.t === 'b' && l.by === 'a' && score(m) === '2-1' && Object.values(l.ans).every(x => x.t === 1) && m.g.poss === 'a', 'kickoff timeout (no answer in 1 minute) = team B concedes, team A goal; ball to team A');
after(m); l = turn(m, []); ok(l.k === 'shot' && m.g.shot === 'a', 'A kickoff all right = shot on B');
after(m); ok(m.g.cur.t === 'b' && m.g.cur.sv === 1, 'B save turn'); at = m.g.cur.at;
m.R({ type: 'ans', pid: 'b0', ok: true, by: 'b0', now: at + 3000 });
m.R({ type: 'timeout', by: 'a0', now: at + F.ANS_MS + F.GRACE_MS + 10 }); T = at + F.ANS_MS + F.GRACE_MS + 10; l = m.g.last;
ok(l.k === 'goal' && l.t === 'b' && l.by === 'a' && l.sv === 1 && score(m) === '3-1' && m.g.poss === 'a' && !m.g.shot, 'save timeout = team B concedes, team A +1 GOAL; team A kicks off next');

// ---- 6. goal for the other side after a long rally, then clean kickoff
after(m); l = turn(m, []); ok(l.k === 'shot', 'A kickoff shot'); after(m); l = turn(m, []); ok(l.k === 'save', 'B save + counter'); after(m); l = turn(m, ['a1']);
ok(l.k === 'goal' && l.by === 'b' && score(m) === '3-2' && m.g.poss === 'b', 'A fails its save after a rally = team B goal; team B kicks off next');
after(m); ok(m.g.cur.t === 'b' && !m.g.cur.sv && !m.g.shot, 'clean kickoff for B');

// ---- 7. half time waits for the rally (shot in the air) to finish
m = mk(1, 1); kick(m, 'a'); const k0 = T;
T = k0 + F.HALF_MS + 5000; m.g.cur.at = T; l = turn(m, []); ok(l.k === 'shot' && m.g.shot === 'a', 'after 10:00: A kickoff all right = shot in the air');
after(m); ok(m.g.phase === 'q' && m.g.cur.t === 'b' && m.g.cur.sv === 1, 'half time waits: B still gets its save turn after 10:00');
l = turn(m, []); ok(l.k === 'save', 'B saves + counter-shoots after 10:00');
after(m); ok(m.g.phase === 'q' && m.g.cur.t === 'a' && m.g.cur.sv === 1, 'rally still goes on after 10:00');
l = turn(m, ['a0']); ok(l.k === 'goal' && l.by === 'b' && score(m) === '0-1', 'rally ends with a goal after 10:00');
after(m); ok(m.g.phase === 'half' && !m.g.run, 'HALF TIME once the rally is over');
ok(!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && m.g.set === SET2, 'admin changes the set at half time');
ok(!m.R({ type: 'resume', by: 'adm' }).error && m.g.half === 2 && m.g.cur.t === 'b' && !m.g.cur.sv && !m.g.shot && Object.values(m.g.cur.qs).every(x => x.startsWith(SET2 + '|')), '2nd half: kickoff for the team that did not start, new set, no shot in the air');

// ---- 8. full time waits for the rally; winner by goals
T += F.HALF_MS + 5000; m.g.cur.at = T; l = turn(m, []); ok(l.k === 'shot', 'after 20:00: kickoff shot');
after(m); ok(m.g.phase === 'q' && m.room.status === 'playing' && m.g.cur.sv === 1, 'full time waits: the save turn is still played after 20:00');
l = turn(m, [Object.keys(m.g.cur.qs)[0]]); ok(l.k === 'goal' && score(m) === '0-2', 'save fails after 20:00 = goal');
after(m); ok(m.room.status === 'finished' && m.g.res.w === 'b' && m.g.res.by === 'goals', 'match ends after the rally: team B wins 0-2');

// ---- 9. level after full time -> penalties (unchanged: right = goal)
m = mk(2, 2); kick(m, 'a');
T += F.HALF_MS + 1; l = turn(m, ['a0']); ok(l.by === 'b', 'A concedes: 0-1'); after(m); ok(m.g.phase === 'half', 'half time'); m.R({ type: 'resume', by: 'adm' });
T += F.HALF_MS + 1; ok(m.g.cur.t === 'b' && !m.g.cur.sv, '2nd half kickoff B'); l = turn(m, ['b0']); ok(l.by === 'a' && score(m) === '1-1', 'B concedes: 1-1');
after(m); ok(m.g.pen && m.g.phase === 'q' && m.g.cur.pen === 1, 'level at 20:00 after the rally -> penalty shootout');
const f = m.g.pen.f;
for (let i = 0; i < 12 && m.room.status === 'playing'; i++) { const id = Object.keys(m.g.cur.qs)[0]; turn(m, m.g.cur.t === f ? [] : [id]); after(m); }
ok(m.room.status === 'finished' && m.g.res.by === 'pens' && m.g.res.w === f, 'penalty shootout unchanged: right = goal, winner decided');
// penalty tie after 10 each
m = mk(1, 1); kick(m, 'a'); T += F.HALF_MS + 1; turn(m, ['a0']); after(m); m.R({ type: 'resume', by: 'adm' }); T += F.HALF_MS + 1; turn(m, []); after(m); turn(m, []); after(m);
ok(!!m.g.pen, 'rally (shot, save) across 20:00 ends in a goal -> 1-1 -> penalties');
let n = 0; while (m.room.status === 'playing' && n < 40) { turn(m, []); after(m); n++; }
ok(m.room.status === 'finished' && m.g.res.by === 'tie' && !m.g.res.w && m.g.pen.a.length === 10 && m.g.pen.b.length === 10, 'all penalty kicks right: 10 each, still level = draw');

// ---- 10. questions run out in the middle of a rally: the save turn continues with the new set
m = mk(2, 2); kick(m, 'a');
let guard = 0;
while (m.g.phase === 'q' && guard++ < 40) { const ids = Object.keys(m.g.cur.qs); turn(m, m.g.shot ? [] : []); after(m); }
ok(m.g.phase === 'noq', 'set runs out (' + guard + ' turns)');
ok(!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && !m.R({ type: 'resume', by: 'adm' }).error && m.g.phase === 'q', 'admin changes the set, play goes on');
if (m.g.shot) ok(m.g.cur.sv === 1 && m.g.shot !== m.g.cur.t, 'a pending shot is still pending after the set change (save turn continues)'); else ok(!m.g.cur.sv, 'no pending shot: kickoff continues');

// ---- 11. admin plays + late join during a save turn
m = mk(2, 1, { ap: true });
ok(m.room.ap === 1, 'admin plays too');
m.R({ type: 'start', seed: 5, tw: 'a', by: 'adm' }); T += F.TOSS_MS; m.R({ type: 'next', by: 'a0' });
l = turn(m, []); ok(l.k === 'shot', 'A shot'); after(m);
ok(m.g.cur.sv === 1 && !!m.g.cur.qs.adm, 'playing admin is in team B save turn with his own question');
m.R({ type: 'join', pid: 'n1', name: 'New', ph: '9600000010', by: 'n1' });
ok(m.room.players.n1 && m.room.players.n1.rq === 1, 'late joiner asks');
ok(!m.R({ type: 'admit', pid: 'n1', team: 'b', by: 'adm' }).error && !m.g.cur.qs.n1, 'late joiner admitted to B, not in the running save turn');
l = turn(m, []); ok(l.k === 'save', 'B (with admin) saves + counter-shoots');
after(m); l = turn(m, ['a0']); ok(l.by === 'b', 'A fails: B goal');
after(m); ok(m.g.cur.t === 'b', 'B (scored) kickoff, v2.3.1'); l = turn(m, []); after(m);
ok(m.g.cur.t === 'a' && m.g.cur.sv === 1, 'A save turn'); l = turn(m, ['a0']); ok(l.by === 'b', 'A fails: B goal'); after(m);
ok(m.g.cur.t === 'b' && !m.g.cur.sv && !!m.g.cur.qs.n1, 'late joiner plays from the next turn of his team');

// ---- 12. solo: same rules
let s = F.newRoom({ code: 'SOLO', pid: 'me', name: 'Me', now: 1, solo: true, set: SET, role: 'a' });
s.players.m1 = { name: 'bot', role: 'a', bot: true, skill: 0.8, online: true, joinedAt: 2 }; s.players.c1 = { name: 'cbot', role: 'b', bot: true, skill: 0.7, online: true, joinedAt: 3 };
s = F.reduce(s, { type: 'start', seed: 5, tw: 'b', by: 'solo', now: 10 }, QS).room; s = F.reduce(s, { type: 'next', by: 'solo', now: 10 + F.TOSS_MS }, QS).room;
ok(s.g.cur.t === 'b' && !s.g.cur.sv, 'solo: computer team kickoff');
s = F.reduce(s, { type: 'ans', pid: 'c1', ok: true, by: 'solo', now: 9000 }, QS).room; ok(s.g.last.k === 'shot' && s.g.shot === 'b', 'solo: computer all right = shot on my goal');
s = F.reduce(s, { type: 'next', by: 'solo', now: 9000 + F.RES_MS }, QS).room; ok(s.g.cur.t === 'a' && s.g.cur.sv === 1, 'solo: my team saves + counter-shoots');
s = F.reduce(s, { type: 'ans', pid: 'me', ok: true, by: 'solo', now: 20000 }, QS).room; s = F.reduce(s, { type: 'ans', pid: 'm1', ok: true, by: 'solo', now: 21000 }, QS).room;
ok(s.g.last.k === 'save' && s.g.shot === 'a' && s.g.sc.a === 0, 'solo: we save + counter-shoot');
s = F.reduce(s, { type: 'next', by: 'solo', now: 21000 + F.RES_MS }, QS).room;
s = F.reduce(s, { type: 'ans', pid: 'c1', ok: false, by: 'solo', now: 30000 }, QS).room;
ok(s.g.last.k === 'goal' && s.g.last.by === 'a' && s.g.sc.a === 1 && s.g.poss === 'a', 'solo: computer fails the save = my goal; my team kicks off next (v2.3.1)');

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
