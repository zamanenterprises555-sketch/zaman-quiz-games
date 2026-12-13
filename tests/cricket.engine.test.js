// node tests/cricket.engine.test.js : Zaman Cricket Quiz v2 match rules
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const C = require('../cricket/cengine.js'); const E = global.Engine;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const QS = questionSets, SET = 'OPTIONAL QUESTIONS 1', POOL = C.pool(QS, SET);
ok(C.playable(QS, SET) && POOL.length === 30, 'set 1 playable with 30 questions (same sets as rally)');
ok([[0,6],[1500,6],[2000,6],[2001,4],[4000,4],[5000,3],[6000,3],[7000,2],[8000,2],[9000,1],[10000,1],[10001,0]].every(([m, r]) => C.runsFor(m) === r), 'run zones 0-2:6 2-4:4 4-6:3 6-8:2 8-10:1');
function mk(na, nb, tw) {
  let room = C.newRoom({ code: 'ABC123', pid: 'adm', name: 'Admin', now: 1, adm: 'adm' });
  const R = (a) => { const r = C.reduce(room, Object.assign({ now: a.now || T++ }, a), QS); if (!r.error) room = r.room; return r; };
  for (let i = 0; i < na; i++) R({ type: 'join', pid: 'a' + i, name: 'A' + i, ph: '98000000' + (10 + i), by: 'a' + i });
  for (let i = 0; i < nb; i++) R({ type: 'join', pid: 'b' + i, name: 'B' + i, ph: '97000000' + (10 + i), by: 'b' + i });
  for (let i = 0; i < na; i++) R({ type: 'role', role: 'a', pid: 'a' + i, by: 'adm' });
  for (let i = 0; i < nb; i++) R({ type: 'role', role: 'b', pid: 'b' + i, by: 'adm' });
  return { R, get room() { return room; }, set room(v) { room = v; } };
}
let T = 100;
const q = ref => C.qOf(QS, ref);
function nextRef(m) { const g = m.room.g; return POOL.find(x => g.used.indexOf(x) < 0); }
// play one ball: kind '6','4','3','2','1','cb','cbt','co','ro','ror'
function play(m, kind) {
  const g = m.room.g, I = C.inn(g), ref = nextRef(m); const bw = I.bowler, st = I.st;
  let r = m.R({ type: 'bowl', ref, by: bw }); if (r.error) return r;
  const Q = q(ref); const msOf = { 6: 1000, 4: 3000, 3: 5000, 2: 7000, 1: 9000, co: 1000, ro: 3000, ror: 9000 };
  if (kind === 'cb') return m.R({ type: 'shot', oi: (Q.a + 1) % 4, ms: 1000, by: st, now: m.room.g.cur.at + 1000 });
  if (kind === 'cbt') return m.R({ type: 'shot', oi: Q.a, ms: 10500, by: st, now: m.room.g.cur.at + 10500 });
  r = m.R({ type: 'shot', oi: Q.a, ms: msOf[kind], by: st, now: m.room.g.cur.at + msOf[kind] }); if (r.error) return r;
  // v2.1.0: no reading step, the typed answer comes right after the shot
  return m.R({ type: 'vans', ok: !(kind === 'co' || kind === 'ro' || kind === 'ror'), by: st, now: m.room.g.cur.vat + 5000 });
}
// ---- lobby, captains, toss
let m = mk(3, 3);
ok(C.teamIds(m.room, 'a').length === 3 && C.teamIds(m.room, 'b').length === 3 && m.room.players.adm.role === 's', '2 teams of 3, admin does not play');
ok(m.R({ type: 'cap', team: 'a', pid: 'b0', by: 'adm' }).error, 'captain must be from that team');
m.R({ type: 'cap', team: 'a', pid: 'a1', by: 'adm' }); ok(m.room.cap.a === 'a1', 'admin picks Team A captain');
ok(m.R({ type: 'start', seed: 3, by: 'a0' }).error, 'only the admin starts');
m.R({ type: 'start', seed: 3, by: 'adm', tw: 'a' }); let g = m.room.g;
ok(m.room.status === 'racing' && g.phase === 'choose' && g.cap.a === 'a1' && g.cap.b === 'b0', 'start: toss phase, captains (B auto = first player)');
const coins = new Set(); for (let s = 1; s < 40; s++) { const mm = mk(1, 1); mm.R({ type: 'start', seed: s, by: 'adm' }); coins.add(mm.room.g.tw); } ok(coins.size === 2, 'coin toss: both teams can win the toss');
ok(m.R({ type: 'choose', pick: 'bowl', by: 'b0' }).error, 'only the toss-winning captain chooses');
m.R({ type: 'choose', pick: 'bowl', by: 'a1' }); g = m.room.g;
ok(g.phase === 'openers' && C.inn(g).bat === 'b' && C.inn(g).bowl === 'a', 'toss winner A chose to bowl: B bats');
ok(m.R({ type: 'openers', st: 'b1', ns: 'b1', by: 'b0' }).error, 'openers must be 2 different players');
ok(m.R({ type: 'openers', st: 'b1', ns: 'b2', by: 'a1' }).error, 'only batting captain picks openers');
m.R({ type: 'openers', st: 'b1', ns: 'b2', by: 'b0' }); g = m.room.g;
ok(g.phase === 'bowler' && C.inn(g).st === 'b1' && C.inn(g).ns === 'b2', 'batting captain picked striker + non-striker');
ok(m.R({ type: 'bowler', pid: 'a2', by: 'a0' }).error, 'only bowling captain picks bowler');
m.R({ type: 'bowler', pid: 'a2', by: 'a1' }); ok(m.room.g.phase === 'bowl' && C.inn(m.room.g).bowler === 'a2', 'bowling captain picked bowler');
ok(m.R({ type: 'bowl', ref: POOL[0], by: 'a0' }).error, 'only the bowler bowls');
// ---- scoring
let I = () => C.inn(m.room.g);
play(m, '6'); ok(I().runs === 6 && I().st === 'b1' && I().ov[0] === '6', '0-2 s right option + typed answer = SIX, no strike change');
ok(m.R({ type: 'bowl', ref: m.room.g.used[0], by: 'a2' }).error, 'a used question cannot be bowled again');
play(m, '1'); ok(I().runs === 7 && I().st === 'b2' && I().ns === 'b1', '8-10 s = 1 run, strike changes');
play(m, '3'); ok(I().runs === 10 && I().st === 'b1', '4-6 s = 3 runs, strike changes');
play(m, '2'); ok(I().runs === 12 && I().st === 'b1', '6-8 s = 2 runs, no strike change');
play(m, '4'); ok(I().runs === 16 && I().st === 'b1', '2-4 s = FOUR');
play(m, '1'); g = m.room.g; ok(I().balls === 6 && g.phase === 'bowler' && I().st === 'b2' === false && I().st === 'b1', '6th ball single: strike swaps twice, the same batsman keeps strike for the next over');
ok(m.R({ type: 'bowler', pid: 'a2', by: 'a1' }).error, 'same bowler 2 overs in a row: refused without captain approval');
m.R({ type: 'bowler', pid: 'a2', by: 'a1', allow: true }); ok(I().bowler === 'a2' && m.room.g.cons === 1, 'same bowler allowed with captain approval');
play(m, '2'); play(m, '2'); play(m, '2'); play(m, '2'); play(m, '2'); play(m, '2');
ok(I().balls === 12 && I().st === 'b2', 'over end with even runs: strike swaps');
m.R({ type: 'bowler', pid: 'a0', by: 'a1' });
play(m, 'co'); g = m.room.g; ok(I().wk === 1 && I().outs.b2 === 'co' && g.phase === 'bowl' && I().st === 'b0', '0-2 s right option but wrong answer = CATCH OUT; only one batsman left: he walks in by himself and takes strike');
play(m, 'ro'); ok(I().wk === 2 && I().outs.b0 === 'ro' && I().st === 'b1' && I().ns === '', '2-4 s wrong answer = RUN OUT; last man stands alone');
play(m, '1'); ok(I().st === 'b1', 'alone: no strike change on 1 run');
const before = I().runs; play(m, 'cb'); g = m.room.g;
ok(g.inn === 2 && g.tgt === before + 1 && C.inn(g).bat === 'a' && g.phase === 'openers', 'wrong option = CLEAN BOWLED; all out (3 wickets) -> target ' + g.tgt + ', 2nd innings A bats');
// ---- 2nd innings instant win
m.R({ type: 'openers', st: 'a0', ns: 'a2', by: 'a1' }); m.R({ type: 'bowler', pid: 'b1', by: 'b0' });
play(m, 'cbt'); ok(I().wk === 1 && I().outs.a0 === 'cb', 'more than 10 s = CLEAN BOWLED');
m.R({ type: 'next', pid: 'a1', by: 'a1' });
play(m, 'ror'); ok(I().outs.a1 === 'ro', '8-10 s right option, typed answer wrong = RUN OUT');
let guard = 0; while (m.room.status === 'racing' && guard++ < 40) { if (m.room.g.phase === 'bowler') m.R({ type: 'bowler', pid: C.inn(m.room.g).prev === 'b1' ? 'b2' : 'b1', by: 'b0' }); else play(m, '6'); }
g = m.room.g; ok(m.room.status === 'finished' && g.res.w === 'a' && g.res.by === 'wk' && g.I[1].runs >= g.tgt && g.I[1].runs - 6 < g.tgt, 'chase wins the moment runs >= target: ' + g.I[1].runs + '/' + g.tgt + ' by ' + g.res.n + ' wicket(s)');
m = mk(5, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' }); m.R({ type: 'openers', st: 'a0', ns: 'a1', by: 'a0' });
play(m, 'co'); g = m.room.g; ok(g.phase === 'next' && C.inn(g).outs.a0 === 'co', 'wicket with 3 batsmen left: batting captain must pick the next batsman');
ok(m.R({ type: 'next', pid: 'a1', by: 'a0' }).error, 'next batsman must not have batted');
ok(m.R({ type: 'next', pid: 'a3', by: 'a2' }).error, 'only the batting captain picks the next batsman');
m.R({ type: 'next', pid: 'a3', by: 'a0' }); ok(C.inn(m.room.g).st === 'a3' && m.room.g.phase === 'bowl', 'new batsman takes strike');
play(m, '2'); play(m, '2'); play(m, '2'); play(m, '2'); play(m, 'ro'); g = m.room.g; ok(g.phase === 'next' && g.needBowler === 1, 'wicket on the 6th ball: next batsman first, then the bowler for the new over');
m.R({ type: 'next', pid: 'a2', by: 'a0' }); g = m.room.g; ok(C.inn(g).ns === 'a2' && C.inn(g).st === 'a1' && g.phase === 'bowl', 'new batsman goes to the non-striker end at the over end (1-player bowling team: same bowler goes on)');
// ---- timeout action
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'b' }); m.R({ type: 'choose', pick: 'bat', by: 'b0' }); g = m.room.g;
ok(g.phase === 'bowl' && C.inn(g).st === 'b0' && C.inn(g).ns === '' && C.inn(g).bowler === 'a0', '1-player teams: opener and bowler chosen by themselves, match can start');
m.R({ type: 'bowl', ref: POOL[3], by: 'a0' }); const at = m.room.g.cur.at;
ok(m.R({ type: 'timeout', by: 'a0', now: at + 5000 }).error, 'timeout refused before 10 s');
m.R({ type: 'timeout', by: 'a0', now: at + 11600 }); g = m.room.g;
ok(g.inn === 2 && g.tgt === 1 && g.I[0].outs.b0 === 'cb', 'timeout = clean bowled; 1-player team all out after 1 wicket, target 1');
play(m, 'ro'); g = m.room.g; ok(m.room.status === 'finished' && g.res.by === 'tie', '0 = 0: match TIED');
// 1st team wins by runs
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
play(m, '4'); play(m, 'cb'); play(m, '2'); play(m, 'cb'); g = m.room.g; ok(g.res.w === 'a' && g.res.by === 'runs' && g.res.n === 2, '1st team wins by 2 runs');
// 5 overs = 30 balls
m = mk(2, 2); m.R({ type: 'start', seed: 2, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' }); m.R({ type: 'openers', st: 'a0', ns: 'a1', by: 'a0' });
guard = 0; while (m.room.g.inn === 1 && guard++ < 80) { const gg = m.room.g; if (gg.phase === 'bowler') m.R({ type: 'bowler', pid: C.inn(gg).prev === 'b0' ? 'b1' : 'b0', by: 'b0' }); else play(m, '2'); }
g = m.room.g; ok(g.I[0].balls === 30 && g.tgt === 61 && g.I[0].wk === 0, '1st innings ends after 5 overs (30 balls): target 61');
ok(g.used.length === 30, '30 different questions bowled');
m.R({ type: 'openers', st: 'b0', ns: 'b1', by: 'b0' }); m.R({ type: 'bowler', pid: 'a0', by: 'a0' }); ok(!!nextRef(m) || true, '');
const r31 = m.R({ type: 'bowl', ref: POOL[0], by: 'a0' }); ok(!r31.error && m.room.g.used.length === 1, 'all questions used: the unused list starts again');
// skip
m = mk(2, 2); m.R({ type: 'start', seed: 2, by: 'adm', tw: 'a' });
ok(m.R({ type: 'skip', by: 'b1', now: 200 }).error, 'skip: only admin (or after 60 s idle)');
m.R({ type: 'skip', by: 'adm' }); ok(m.room.g.phase === 'openers', 'admin skip at the toss: bat chosen');
m.R({ type: 'skip', by: 'adm' }); m.R({ type: 'skip', by: 'adm' }); ok(m.room.g.phase === 'bowl', 'admin skip: openers and bowler picked');
m.R({ type: 'skip', by: 'adm' }); ok(C.inn(m.room.g).balls === 1 && C.inn(m.room.g).runs === 0, 'admin skip on a ball = dot ball');
ok(!m.R({ type: 'skip', by: 'b1', now: m.room.g.act + 61000 }).error, 'anybody can skip after 60 s idle');
m.R({ type: 'reset', by: 'adm' }); ok(m.room.status === 'lobby' && !m.room.g, 'reset: back to lobby');
ok(m.R({ type: 'role', role: 'a', pid: 'b0', by: 'b0' }).error === undefined && m.room.players.b0.role === 'a', 'player can change own team in lobby');
// 11 per team
m = mk(11, 1); ok(m.R({ type: 'join', pid: 'x', name: 'X', ph: '9600000001', by: 'x' }) && m.R({ type: 'role', role: 'a', pid: 'x', by: 'x' }).error, 'max 11 players per team');
// Solo: computer team plays through the same rules (by 'solo')
let solo = C.newRoom({ code: 'SOLO', pid: 'me', name: 'Me', now: 1, solo: true, role: 'a' });
solo.players.c1 = { name: 'C1', role: 'b', bot: true, skill: .7, online: true, joinedAt: 2 }; solo.players.c2 = { name: 'C2', role: 'b', bot: true, skill: .7, online: true, joinedAt: 3 };
const S = { room: solo }; const SR = a => { const r = C.reduce(S.room, Object.assign({ now: T++ }, a), QS); if (!r.error) S.room = r.room; return r; };
SR({ type: 'start', seed: 9, by: 'solo', tw: 'b' }); ok(SR({ type: 'choose', pick: 'bowl', by: 'c1' }).error === undefined && C.inn(S.room.g).bat === 'a', 'solo: computer captain may act (bot), chose to bowl -> I bat');
ok(S.room.g.phase === 'bowler', 'solo: I (1 player) open alone, computer picks bowler');
let rng = C.rnd(5), kinds = {}; for (let i = 0; i < 400; i++) { const b = C.botShot(0.7, rng); const k = !b.ok ? 'cb' : (!b.ans) ? (C.runsFor(b.ms) === 6 ? 'co' : 'ro') : String(C.runsFor(b.ms)); kinds[k] = (kinds[k] || 0) + 1; }
ok(['6', '4', '3', '2', '1', 'cb', 'co', 'ro'].every(k => kinds[k] > 0), 'computer batsman: all outcomes happen ' + JSON.stringify(kinds));
// ---- v2.1.0: no mic / reading step, 2:30 typed answer
ok(C.ANS_MS === 150000 && C.SKIP_MS === 60000 && C.SHOT_MS === 10000, 'ANS_MS = 150000 (2:30), SHOT_MS 10 s, SKIP_MS 60 s');
function toVerify(m, ms) { const g0 = m.room.g, I0 = C.inn(g0), ref = nextRef(m); m.R({ type: 'bowl', ref, by: I0.bowler }); const Q = q(ref), at = m.room.g.cur.at;
  const r = m.R({ type: 'shot', oi: Q.a, ms: ms, by: I0.st, now: at + ms }); return { r, Q, at, st: I0.st }; }
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
let v = toVerify(m, 1500); g = m.room.g;
ok(!v.r.error && g.phase === 'verify' && g.cur.tr === 6 && g.cur.rd === 1 && g.cur.vat === v.at + 1500, '10 s shot (1.5 s) -> goes DIRECTLY to the typed answer (no reading step), 6 runs lofted shot earned, 2:30 starts at vat');
ok(m.R({ type: 'vread', ok: true, by: 'a0' }).error, 'vread (mic reading) no longer exists');
ok(m.R({ type: 'vans', ok: true, by: 'b0', now: g.cur.vat + 1000 }).error, 'only the batsman answers');
ok(C.idle(m.room, g.act + 60001) === false && C.idle(m.room, g.cur.vat + 60001) === false && C.idle(m.room, g.cur.vat + 100000) === false, 'SKIP_MS (60 s) does NOT skip during the typed answer (still verify at 60 s and 100 s)');
ok(m.R({ type: 'skip', by: 'b0', now: g.cur.vat + 61000 }).error, 'nobody can skip a typed answer after 60 s (only the admin may)');
ok(m.R({ type: 'timeout', by: 'b0', now: g.cur.vat + 120000 }).error && m.room.g.phase === 'verify', 'timeout refused before 2:30 (at 2:00)');
ok(m.R({ type: 'timeout', by: 'b0', now: g.cur.vat + 150000 }).error, 'timeout refused at exactly 2:30 (grace 1.5 s)');
ok(C.idle(m.room, g.cur.vat + 150000 + 1500 + 60000) === true, 'safety net: idle skip only long after 2:30 + grace + 60 s');
const bef = C.inn(m.room.g).runs;
let r2 = m.R({ type: 'vans', ok: true, by: 'a0', now: g.cur.vat + 149000 }); ok(!r2.error && C.inn(m.room.g).runs === bef + 6 && m.room.g.last.k === '6', 'correct typed answer at 2:29 -> earned 6 runs (lofted shot, SIX)');
// wrong typed answer = OUT
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
v = toVerify(m, 3000); m.R({ type: 'vans', ok: false, by: 'a0', now: m.room.g.cur.vat + 20000 }); g = m.room.g;
ok(g.I[0].wk === 1 && g.I[0].outs.a0 === 'ro' && g.I[0].runs === 0 && g.last.k === 'ro', 'wrong typed answer (2-4 s, 4-run ground shot) = RUN OUT, no runs');
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
v = toVerify(m, 1000); m.R({ type: 'vans', ok: false, by: 'a0', now: m.room.g.cur.vat + 20000 }); ok(m.room.g.I[0].outs.a0 === 'co', 'wrong typed answer on a 6-run lofted shot = CATCH OUT');
// 2:30 over = OUT (timeout action and late vans)
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
v = toVerify(m, 5000); const vat = m.room.g.cur.vat;
ok(m.R({ type: 'timeout', by: 'b0', now: vat + 150000 + 1501 }).error === undefined, '2:30 over: anybody may send the timeout');
g = m.room.g; ok(g.I[0].wk === 1 && g.I[0].outs.a0 === 'ro' && g.I[0].runs === 0 && g.last.k === 'ro', '2:30 timeout = OUT (run out on a 3-run shot), no runs');
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
v = toVerify(m, 1000); const vat2 = m.room.g.cur.vat;
m.R({ type: 'vans', ok: true, by: 'a0', now: vat2 + 151600 }); g = m.room.g; ok(g.I[0].outs.a0 === 'co' && g.I[0].runs === 0, 'a "correct" answer sent after 2:30 + grace is still OUT (server time rule)');
// shot-phase timeout still works and still not during verify before time
m = mk(1, 1); m.R({ type: 'start', seed: 1, by: 'adm', tw: 'a' }); m.R({ type: 'choose', pick: 'bat', by: 'a0' });
v = toVerify(m, 9000); ok(m.room.g.phase === 'verify' && m.room.g.cur.tr === 1, '8-10 s shot -> 1 run earned, typed answer next'); m.R({ type: 'vans', ok: true, by: 'a0', now: m.room.g.cur.vat + 100000 }); ok(C.inn(m.room.g).runs === 1, 'typed answer at 1:40 -> 1 run');
// Solo bots: shot -> vans only
const sk = C.botShot(0.7, C.rnd(3)); ok(!('read' in sk) || sk.ok === false, 'bot shot has no reading outcome');
console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
