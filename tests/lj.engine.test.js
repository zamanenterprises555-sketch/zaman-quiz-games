// node tests/lj.engine.test.js : hub v2.5.0 - «🎮 ഞാനും കളിക്കുന്നു» (the admin plays too) + late join (admin approves) in all four games' rules
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const E = global.Engine;
const F = require('../football/fengine.js'), C = require('../cricket/cengine.js'), TH = require('../treasure/tengine.js');
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
const QS = questionSets, SET = 'OPTIONAL QUESTIONS 1';
let T = 1000;
function room(eng, opt) {
  let rm = eng.newRoom(Object.assign({ code: 'ABC123', pid: 'adm', name: 'അഡ്മിൻ', now: 1, adm: 'adm' }, opt || {}));
  const R = (a) => { const r = eng.reduce(rm, Object.assign({ now: a.now != null ? a.now : T++ }, a), QS); if (!r.error) rm = r.room; return r; };
  return { R, get r() { return rm; }, set r(v) { rm = v; }, get g() { return rm.g; } };
}
const join = (m, id, ph, extra) => m.R(Object.assign({ type: 'join', pid: id, name: 'N' + id, ph: ph, by: id }, extra || {}));

// =============================== FOOTBALL
console.log('--- Football');
let m = room(F); join(m, 'a0', '9800000010'); join(m, 'a1', '9800000011'); join(m, 'b0', '9700000010'); join(m, 's0', '', { spec: true });
['a0', 'a1'].forEach(id => m.R({ type: 'role', role: 'a', pid: id, by: 'adm' })); m.R({ type: 'role', role: 'b', pid: 'b0', by: 'adm' });
ok(!m.r.ap && m.r.players.adm.role === 's' && F.teamIds(m.r, 'a').concat(F.teamIds(m.r, 'b')).indexOf('adm') < 0, 'toggle OFF by default: the admin does not play (old way)');
ok(!!m.R({ type: 'role', role: 'a', pid: 'adm', by: 'adm' }).error, 'admin cannot take a team slot while the toggle is off');
ok(!!m.R({ type: 'ap', on: true, by: 'a0' }).error, 'only the admin can switch «ഞാനും കളിക്കുന്നു»');
ok(!!m.R({ type: 'ap', on: true, by: 'adm' }).error, 'toggle ON needs the admin\'s 10-digit phone');
ok(!m.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }).error && m.r.ap === 1 && m.r.players.adm.role === 'b', 'toggle ON: the admin gets a slot in the smaller team (B)');
ok(!m.R({ type: 'role', role: 'a', pid: 'adm', by: 'adm' }).error && m.r.players.adm.role === 'a', 'the admin moves his own team in the lobby');
m.R({ type: 'ap', on: false, by: 'adm' }); ok(!m.r.ap && m.r.players.adm.role === 's', 'toggle OFF again: back to spectator admin');
m.R({ type: 'ap', on: true, by: 'adm' }); m.R({ type: 'role', role: 'b', pid: 'adm', by: 'adm' });
m.R({ type: 'start', seed: 7, tw: 'b', by: 'adm' });
ok(m.r.status === 'playing' && m.g.tb.indexOf('adm') >= 0, 'start: the admin is in team B');
ok(!!m.R({ type: 'ap', on: false, by: 'adm' }).error, 'the toggle is locked once the match started');
T += F.TOSS_MS; m.R({ type: 'next', by: 'a0' });
ok(m.g.phase === 'q' && !!m.g.cur.qs.adm, 'the admin gets his own question in his team\'s attack');
ok(!m.R({ type: 'ans', pid: 'adm', ok: true, typed: 'x', by: 'adm' }).error && m.g.cur.ans.adm.ok, 'the admin answers like a normal player');
ok(!!m.R({ type: 'ans', pid: 'b0', ok: true, by: 'adm' }).error, 'the admin cannot answer for another player');
// late join while team B attacks
join(m, 'n1', '9600000010');
ok(m.r.players.n1.role === 's' && m.r.players.n1.rq === 1, 'newcomer with the room code during the match: asks the admin (rq)');
ok(!!m.R({ type: 'req', by: 's0' }).error, 'spectator without phone cannot ask');
ok(!m.R({ type: 'req', ph: '9600000020', by: 's0' }).error && m.r.players.s0.rq === 1, 'a watching spectator asks the same way');
ok(!!m.R({ type: 'admit', pid: 'n1', by: 'a0' }).error, 'only the admin approves');
const attB = Object.keys(m.g.cur.qs).slice();
ok(!m.R({ type: 'admit', pid: 'n1', by: 'adm' }).error && m.g.ta.indexOf('n1') >= 0 && m.r.players.n1.role === 'a' && !m.r.players.n1.rq, 'admin approves: added to the smaller team (A: 2 vs B: 2 -> A)');
ok(m.g.jn && m.g.jn.n === 'Nn1' && m.g.jn.k === 1, 'g.jn: everybody is told «Nn1 കളിയിൽ ചേർന്നു»');
ok(JSON.stringify(Object.keys(m.g.cur.qs)) === JSON.stringify(attB), 'never mid-attack: the running attack keeps its players');
m.R({ type: 'ans', pid: 'b0', ok: true, typed: 'x', by: 'b0' }); ok(m.g.cur.st === 'shot' && m.g.cur.shooter === 'b0', 'team B (admin + b0) all right = shot on team A by the last answerer');
T = m.g.cur.dl + 1; m.R({ type: 'timeout', by: 'a0' }); T += F.RES_MS + 1; m.R({ type: 'next', by: 'a0' });
ok(m.g.phase === 'q' && m.g.cur.t === 'a' && !m.g.cur.st && !!m.g.cur.qs.n1, 'he plays from the next turn of his team (A attacks)');
ok(!!m.R({ type: 'kick', pid: 'n1', by: 'adm' }).error, 'a late joiner in the attack now cannot be removed');
m.R({ type: 'admit', pid: 's0', team: 'b', by: 'adm' }); ok(m.g.tb.indexOf('s0') >= 0 && m.g.jn.k === 2, 'admin may choose the team (B)');
ok(!m.R({ type: 'kick', pid: 's0', by: 'adm' }).error && m.g.tb.indexOf('s0') < 0 && !m.r.players.s0 && m.r.ban.s0, 'the admin can still remove a late joiner (not in the attack)');
ok(!!m.R({ type: 'kick', pid: 'a0', by: 'adm' }).error, 'old players still cannot be removed mid-match (unchanged)');

// =============================== CRICKET
console.log('--- Cricket');
function cplay(m, kind) { // one ball: '1' = single (right + typed right), 'cb' = bowled
  const g = m.g, I = C.inn(g), ref = C.pool(QS, SET).find(x => g.used.indexOf(x) < 0); const bw = I.bowler, st = I.st;
  let r = m.R({ type: 'bowl', ref, by: bw }); if (r.error) return r; const Q = C.qOf(QS, ref);
  if (kind === 'cb') return m.R({ type: 'shot', oi: (Q.a + 1) % 4, ms: 1000, by: st, now: m.g.cur.at + 1000 });
  r = m.R({ type: 'shot', oi: Q.a, ms: 9000, by: st, now: m.g.cur.at + 9000 }); if (r.error) return r;
  return m.R({ type: 'vans', ok: true, by: st, now: m.g.cur.vat + 5000 });
}
m = room(C); join(m, 'a0', '9800000010'); join(m, 'a1', '9800000011'); join(m, 'b0', '9700000010'); join(m, 'b1', '9700000011');
['a0', 'a1'].forEach(id => m.R({ type: 'role', role: 'a', pid: id, by: 'adm' })); ['b0', 'b1'].forEach(id => m.R({ type: 'role', role: 'b', pid: id, by: 'adm' }));
ok(m.r.players.adm.role === 's' && !m.r.ap, 'toggle OFF by default');
m.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); ok(m.r.ap === 1 && m.r.players.adm.role === 'a', 'toggle ON: admin in a team (equal teams -> A)');
m.R({ type: 'cap', team: 'a', pid: 'adm', by: 'adm' }); ok(m.r.cap.a === 'adm', 'the playing admin can even be a captain');
m.R({ type: 'start', seed: 3, tw: 'a', by: 'adm' }); ok(m.g.ta.indexOf('adm') >= 0 && m.g.ta.length === 3, 'start: admin in Team A batting order');
ok(!!m.R({ type: 'ap', on: false, by: 'adm' }).error, 'toggle locked after the start');
m.R({ type: 'choose', pick: 'bat', by: 'adm' }); let I = C.inn(m.g);
ok(I.bat === 'a', 'Team A bats (captain = the admin chose)');
m.R({ type: 'openers', st: 'a0', ns: 'adm', by: 'adm' }); m.R({ type: 'bowler', pid: 'b0', by: 'b0' });
ok(m.g.phase === 'bowl' && I && C.inn(m.g).bowler === 'b0', 'over 1: b0 bowls');
cplay(m, '1');
// late joiner to the BOWLING team (B)
join(m, 'nb', '9600000010'); ok(m.r.players.nb.rq === 1, 'newcomer asks to join');
ok(!m.R({ type: 'admit', pid: 'nb', team: 'b', by: 'adm' }).error && m.g.tb[m.g.tb.length - 1] === 'nb' && m.g.nb && m.g.nb.nb === 1, 'admin puts him in the bowling team: in the team, not allowed to bowl yet (g.nb)');
ok(C.inn(m.g).bowler === 'b0', 'he does NOT bowl at once: the current bowler goes on');
ok(!!m.R({ type: 'allowBowl', pid: 'nb', by: 'adm' }).error, 'the admin (batting captain) cannot allow him: only the bowling captain');
for (let i = 0; i < 5; i++) cplay(m, '1');
ok(m.g.phase === 'bowler', 'over 1 finished: the bowling captain picks the next bowler');
const e1 = m.R({ type: 'bowler', pid: 'nb', by: 'b0' }); ok(!!e1.error && /ക്യാപ്റ്റൻ അനുവദിച്ചാൽ/.test(e1.error), 'without the captain\'s consent he cannot be picked: «ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം»');
ok(C.bowlers(m.g, C.inn(m.g)).indexOf('nb') < 0, 'not in the selectable bowlers list');
ok(!!m.R({ type: 'allowBowl', pid: 'nb', by: 'b1' }).error, 'a normal team-mate cannot allow');
ok(!m.R({ type: 'allowBowl', pid: 'nb', by: 'b0' }).error && !m.g.nb.nb, 'the bowling captain (b0) allows him');
ok(!m.R({ type: 'bowler', pid: 'nb', by: 'b0' }).error && C.inn(m.g).bowler === 'nb', 'now he can bowl the next over');
cplay(m, '1');
// late joiner to the BATTING team (A) = end of the batting order
join(m, 'na', '9600000011'); m.R({ type: 'admit', pid: 'na', team: 'a', by: 'adm' });
ok(m.g.ta[m.g.ta.length - 1] === 'na' && !(m.g.nb && m.g.nb.na), 'admin puts the next one in the batting team: end of the batting order, no bowling limit');
ok(C.unbatted(m.g, C.inn(m.g)).slice(-1)[0] === 'na', 'he bats after the others (last in the unbatted list)');
// innings switch: the bowling-team late joiner bats
while (m.g.inn === 1 && m.r.status === 'racing') { const ph = m.g.phase; if (ph === 'bowl') cplay(m, 'cb'); else m.R({ type: 'skip', by: 'adm' }); }
ok(m.g.inn === 2 && C.inn(m.g).bat === 'b' && C.team(m.g, 'b').indexOf('nb') >= 0, 'innings switch: Team B bats, the late joiner is in its batting order');
// default suggestion = the smaller team
join(m, 'nc', '9600000012'); m.R({ type: 'admit', pid: 'nc', by: 'adm' });
ok(m.g.tb.indexOf('nc') >= 0, 'without a choice: the smaller team (B: 3 vs A: 4)');
ok(m.g.nb && m.g.nb.nc === undefined, 'joining the batting team in innings 2: no bowling limit');

// =============================== TREASURE
console.log('--- Treasure Hunt');
m = room(TH); join(m, 'p1', '9800000010'); join(m, 'p2', '9800000011');
ok(TH.racerIds(m.r).length === 2 && !m.r.ap, 'toggle OFF: 2 players, the admin does not play');
m.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); ok(TH.racerIds(m.r).indexOf('adm') >= 0 && m.r.players.adm.role === 'r', 'toggle ON: the admin has doors too');
m.R({ type: 'start', seed: 5, by: 'adm' }); ok(m.g.all.indexOf('adm') >= 0 && m.g.order.length === 3, 'start: the admin is in the turn order');
ok(!!m.R({ type: 'ap', on: false, by: 'adm' }).error, 'toggle locked after the start');
join(m, 'n1', '9600000010'); ok(m.r.players.n1.rq === 1, 'newcomer asks');
const ord0 = m.g.order.slice(), ti0 = m.g.ti;
ok(!m.R({ type: 'admit', pid: 'n1', by: 'adm' }).error, 'admin approves');
ok(m.g.order.length === 4 && m.g.order[3] === 'n1' && m.g.order.slice(0, 3).join() === ord0.join() && m.g.ti === ti0, 'added at the END of the turn order, the current turn goes on');
ok(m.g.dr.n1 === 0 && TH.questionFor(m.r, 'n1', QS) && m.g.jn.n === 'Nn1', 'starts at door 1; everybody is told');
// play the round: turns until n1
for (let i = 0; i < 3; i++) { const tp = m.g.turn; m.R({ type: 'read', pid: tp, by: tp }); m.R({ type: 'ans', pid: tp, ok: true, by: tp }); }
ok(m.g.turn === 'n1', 'his turn comes after the others in this round');
ok(!m.R({ type: 'kick', pid: 'n1', by: 'adm' }).error && m.g.out.n1 && m.g.turn !== 'n1', 'the admin can still remove him (turn passes)');
// final round running -> a newcomer plays door 1 normally
let m2 = room(TH); join(m2, 'p1', '9800000010'); join(m2, 'p2', '9800000011'); m2.R({ type: 'start', seed: 9, by: 'adm' });
for (let k = 0; k < 8; k++) { const tp = m2.g.turn; m2.R({ type: 'read', pid: tp, by: tp }); m2.R({ type: 'ans', pid: tp, ok: true, by: tp }); }
ok(m2.g.order.every(id => m2.g.dr[id] === 4), 'final round: both players at door 5');
join(m2, 'n2', '9600000010'); m2.R({ type: 'admit', pid: 'n2', by: 'adm' });
ok(m2.g.dr.n2 === 0 && m2.g.order.slice(-1)[0] === 'n2' && TH.questionFor(m2.r, 'n2', QS).q === TH.questionFor(m2.r, 'n2', QS).q, 'during a final round he joins at door 1 as a normal player (does not wait)');
const tp1 = m2.g.turn; m2.R({ type: 'read', pid: tp1, by: tp1 }); m2.R({ type: 'ans', pid: tp1, ok: false, by: tp1 });
const tp2 = m2.g.turn; m2.R({ type: 'read', pid: tp2, by: tp2 }); m2.R({ type: 'ans', pid: tp2, ok: true, by: tp2 });
ok(m2.r.status === 'racing' && m2.g.turn === 'n2', 'the final round waits for the newcomer\'s turn (door 1) before the treasure is decided');
m2.R({ type: 'read', pid: 'n2', by: 'n2' }); m2.R({ type: 'ans', pid: 'n2', ok: true, by: 'n2' });
ok(m2.r.status === 'finished' && m2.g.win === tp2, 'then the fastest right door-5 answer takes the treasure (unchanged rule)');

// =============================== RALLY
console.log('--- Repair Rally');
const gm = E.firstGame(QS, SET);
m = room(E, { set: SET, gm: gm }); join(m, 'r1', '9800000010'); join(m, 'r2', '9800000011');
ok(E.racerIds(m.r).length === 2 && !m.r.ap, 'toggle OFF: the admin has no car (old way)');
ok(!m.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }).error && E.racerIds(m.r).indexOf('adm') >= 0, 'toggle ON: the admin is a racer');
m.R({ type: 'start', seed: 11, by: 'adm' }); ok(!!m.g.cars.adm && m.g.cars.adm.ph === '9900000001', 'start: the admin has a car');
ok(!!m.R({ type: 'ap', on: false, by: 'adm' }).error, 'toggle locked after the start');
T = m.g.startAt + 10; m.R({ type: 'go', by: 'adm' });
const right = id => { const x = E.questionFor(m.r, id, QS); return x.q.a; };
m.R({ type: 'answer', i: right('r1'), by: 'r1', at: T }); m.R({ type: 'answer', i: (right('adm') + 1) % 4, by: 'adm', at: T + 1 });
ok(E.queue(m.r).join() === 'r1', 'the admin\'s own answer is NOT in his queue');
ok(E.adminView(m.r, QS).every(gr => gr.list.every(e => e.id !== 'adm')), 'admin view never lists his own car (no own answer shown)');
ok(!!m.R({ type: 'mark', pid: 'adm', v: E.MK_OK, by: 'adm' }).error, 'the admin cannot approve his own answer');
ok(!m.R({ type: 'mark', pid: 'adm', v: E.MK_OK, auto: 1, by: 'adm' }).error && m.g.cars.adm.pit === 1, 'app check of his own wrong answer: pit stop (even when he says ശരി)');
const pitQ = E.questionFor(m.r, 'adm', QS); ok(pitQ.pit, 'the admin\'s car got a repair question');
m.R({ type: 'answer', i: pitQ.q.a, by: 'adm', at: T + 5, k: pitQ.key });
ok(!!m.R({ type: 'mark', pid: 'adm', v: E.MK_BAD, by: 'adm' }).error, 'pit stop: his own repair answer cannot be judged by himself');
ok(!m.R({ type: 'mark', pid: 'adm', v: E.MK_BAD, auto: 1, by: 'adm' }).error && m.g.cars.adm.pit === 0 && m.g.cars.adm.lr.k === 'fix', 'pit stop: the app checks his repair answer: right = car back on the track');
ok(!m.R({ type: 'mark', pid: 'r1', v: E.MK_OK, by: 'adm' }).error && m.g.cars.r1.mk === 5, 'other players are still judged by the admin (r1: ശരി, 5 marks)');
// late join
join(m, 'n1', '9600000010'); ok(m.r.players.n1.rq === 1 && !m.g.cars.n1, 'newcomer asks; no car yet');
ok(!m.R({ type: 'admit', pid: 'n1', by: 'adm' }).error && m.g.cars.n1 && m.g.cars.n1.d === 0 && m.g.cars.n1.q === 0 && m.g.cars.n1.mk === 0 && m.g.order.slice(-1)[0] === 'n1', 'admin approves: a new car at the start line (0 marks, question 1)');
ok(m.g.cars.n1.ph === '9600000010' && !m.g.cars.n1.dk && m.g.cars.n1.pit === 0, 'the new car matches the Firebase car rules (new car: mk 0, d 0, q 0, pit 0, no dk)');
ok(m.g.jn.n === 'Nn1', 'everybody is told');
m.R({ type: 'answer', i: right('n1'), by: 'n1', at: T + 9 }); ok(E.queue(m.r).indexOf('n1') >= 0, 'his answers go to the admin queue like everybody');
ok(!m.R({ type: 'kick', pid: 'n1', by: 'adm' }).error && m.g.cars.n1.out === 1, 'the admin can still remove him');

console.log('\n' + passes + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
