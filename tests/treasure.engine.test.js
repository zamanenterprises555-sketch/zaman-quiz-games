// node tests/treasure.engine.test.js : Treasure Hunt rules (turns, reading time order, wrong answer -> read again, skip, win)
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const T = require('../treasure/tengine.js'); const E = global.Engine;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const QS = questionSets;
ok(T.playable(QS, 'OPTIONAL QUESTIONS 1') && T.pool(QS, 'OPTIONAL QUESTIONS 1').length === 30, 'set 1: playable, 30 questions');
const custom = E.customSets({ 3: { a: { q: 'x', o: ['1', '2', '3', '4'], a: 0, sl: 0 }, b: { q: 'y', o: ['1', '2', '3', '4'], a: 1, sl: 1 } } });
const QS2 = E.mergeSets(QS, custom); ok(!T.playable(QS2, 'OPTIONAL QUESTIONS 3'), 'custom set with 2 questions: not playable (same rule as rally)');
const p5 = T.pick(QS, 'OPTIONAL QUESTIONS 1', 42); ok(p5.length === 5 && new Set(p5).size === 5, '5 different questions');
ok(JSON.stringify(T.pick(QS, 'OPTIONAL QUESTIONS 1', 42)) === JSON.stringify(p5), 'same seed = same 5 (everyone in a room)');
const p5b = T.pick(QS, 'OPTIONAL QUESTIONS 1', 7, p5); ok(p5b.every(x => p5.indexOf(x) < 0), 'next game avoids the last 5');
let room = T.newRoom({ code: 'ABC123', pid: 'adm', name: 'A', now: 1, adm: 'adm' });
const R = (a) => { const r = T.reduce(room, a, QS); if (!r.error) room = r.room; return r; };
['p1', 'p2', 'p3'].forEach((p, i) => R({ type: 'join', pid: p, name: 'P' + i, ph: '98000000' + (10 + i), now: 2 + i, by: p }));
ok(T.racerIds(room).length === 3 && room.players.adm.role === 's', '3 players, admin does not play');
ok(R({ type: 'start', seed: 5, by: 'p1', now: 10 }).error, 'only the admin starts');
R({ type: 'start', seed: 5, by: 'adm', now: 10 }); let g = room.g;
ok(room.status === 'racing' && g.order.length === 3 && g.turn === g.order[0], 'started: random order, first player has the turn');
const first = g.turn, others = g.order.filter(x => x !== first);
ok(R({ type: 'read', pid: others[0], by: others[0], now: 11 }).error, 'not your turn: refused');
ok(R({ type: 'ans', pid: first, by: first, ok: true, now: 11 }).error, 'cannot answer before reading');
R({ type: 'try', pid: first, by: first, miss: 2, now: 12 }); R({ type: 'read', pid: first, by: first, now: 20 });
ok(room.g.rd === 1 && room.g.rt[first] === 10, 'reading time = shown -> first correct reading (10 ms)');
R({ type: 'ans', pid: first, by: first, ok: false, now: 22 }); ok(room.g.rd === 0 && room.g.turn === first, 'wrong answer: back to reading, same turn');
R({ type: 'read', pid: first, by: first, now: 40 }); ok(room.g.rt[first] === 10, 're-reading after a wrong answer is NOT counted');
R({ type: 'ans', pid: first, by: first, ok: true, now: 41 }); ok(room.g.dr[first] === 1 && room.g.turn === others[0], 'right answer: door 1 opens, turn passes');
// others: second reads in 5 ms, third is skipped by the admin
R({ type: 'read', pid: others[0], by: others[0], now: 46 }); R({ type: 'ans', pid: others[0], by: others[0], ok: true, now: 47 });
ok(R({ type: 'skip', by: others[0], now: 50 }).error, 'a player cannot skip before 60 s');
R({ type: 'skip', by: 'adm', now: 60 }); g = room.g;
ok(g.rnd === 2 && g.order[0] === others[0] && g.order[1] === first && g.order[2] === others[1], 'round 2 order: fastest reader first, skipped last: ' + g.order.join(','));
const idleAt = g.act + T.SKIP_MS; ok(!R({ type: 'skip', by: others[1], now: idleAt + 1 }).error && room.g.turn === first, 'anybody can skip after 60 s without activity');
// play the first player to the treasure
let guard = 0; while (room.status === 'racing' && guard++ < 100) { const t = room.g.turn, n = 100 + guard * 10; R({ type: 'read', pid: t, by: t, now: n }); R({ type: 'ans', pid: t, by: t, ok: true, now: n + 1 }); }
ok(room.status === 'finished' && room.g.win && room.g.dr[room.g.win] === 5 && room.g.rank[0] === room.g.win, 'first to door 5 wins: ' + room.g.win);
R({ type: 'reset', by: 'adm', now: 999 }); ok(room.status === 'lobby' && !room.g, 'admin: next game -> lobby');
// kick mid-game when it is that player's turn
R({ type: 'start', seed: 9, by: 'adm', now: 1000 }); const k = room.g.turn; R({ type: 'kick', pid: k, by: 'adm', now: 1001 });
ok(room.g.turn !== k && room.g.out[k] && !room.players[k], 'kicked player: out, turn passes');
// solo
let s = T.newRoom({ code: 'SOLO', pid: 'me', name: 'me', now: 1, solo: true }); s.players.bot1 = { name: 'b', role: 'r', col: 1, bot: true, online: true, joinedAt: 2 };
s = T.reduce(s, { type: 'start', seed: 3, by: 'solo', now: 5 }, QS).room; ok(s.g.order.length === 2, 'solo: me + computer player in the turn order');
const tb = s.g.turn; ok(!T.reduce(s, { type: 'read', pid: tb, by: 'solo', now: 9 }, QS).error, 'solo: the turn player (also a computer one) can act');

// ======================= v1.3.0 FINAL ROUND (door 5 = treasure door) =======================
(function () {
  const mk = (n, qs, o) => { let rm = T.newRoom({ code: 'FIN' + n, pid: 'adm', name: 'A', now: 1, adm: 'adm' }); const ps = []; for (let i = 1; i <= n; i++) { ps.push('q' + i); rm = T.reduce(rm, { type: 'join', pid: 'q' + i, name: 'Q' + i, ph: '98000001' + String(i).padStart(2, '0'), now: 1 + i, by: 'q' + i }, qs).room; }
    rm = T.reduce(rm, { type: 'start', seed: (o && o.seed) || 11, by: 'adm', now: 100 }, qs).room; return { rm, ps, qs }; };
  const act = (W, a) => { const r = T.reduce(W.rm, Object.assign({ by: a.pid }, a), W.qs); if (!r.error) W.rm = r.room; return r; };
  // one turn of the player whose turn it is: read after readMs, then answer after ansMs (both counted from the turn start)
  const turn = (W, readMs, ok, ansMs) => { const g = W.rm.g, p = g.turn, ts = g.ts; act(W, { type: 'read', pid: p, now: ts + readMs }); return { p, r: act(W, { type: 'ans', pid: p, ok, now: ts + (ansMs || readMs + 500) }) }; };
  const toFinal = (W) => { let guard = 0; while (W.rm.g.rnd < 5 && guard++ < 200) turn(W, 1000 + guard * 7, true); return W.rm.g; };
  const SET = 'OPTIONAL QUESTIONS 1';
  // ---- doors 1-4 unchanged: the same 4 questions for everybody, wrong answer = read again on the same turn
  let W = mk(3, QS); let g = W.rm.g;
  const t1 = g.turn; act(W, { type: 'read', pid: t1, now: g.ts + 500 }); act(W, { type: 'ans', pid: t1, ok: false, now: g.ts + 900 });
  ok(W.rm.g.turn === t1 && W.rm.g.rd === 0 && W.rm.g.dr[t1] === 0 && W.rm.g.wa === 1 && !Object.keys(W.rm.g.fq).length, 'v1.3.0 doors 1-4: wrong answer = same turn, read again, no final question');
  act(W, { type: 'read', pid: t1, now: g.ts + 1500 }); act(W, { type: 'ans', pid: t1, ok: true, now: g.ts + 1600 });
  W.ps.forEach(p => ok(JSON.stringify(T.questionFor(W.rm, p, QS)) === JSON.stringify(T.questionFor({ g: { dr: { x: W.rm.g.dr[p] }, qs: W.rm.g.qs, fq: {} } }, 'x', QS)), 'doors 1-4: ' + p + ' gets the shared question of his door'));
  g = toFinal(W);
  ok(g.rnd === 5 && W.ps.every(p => g.dr[p] === 4), 'v1.3.0 after 4 rounds everybody stands at door 5 (4 doors opened each)');
  // ---- door 5: a different question for every player (never one of the 4 shared ones)
  const seen = {}, final = [];
  let W2 = mk(3, QS, { seed: 21 }); toFinal(W2); const first5 = W2.rm.g.turn; const g5 = () => W2.rm.g;
  const shared = g5().qs.slice(0, 4), refOf = {};
  // everybody's final question is assigned when his turn begins: run the round with wrong answers and collect them
  for (let i = 0; i < 3; i++) { const p = g5().turn; refOf[p] = g5().fq[p]; ok(!!refOf[p], 'door 5: turn starts with an own question for ' + p); if (i === 0) { // wrong answer on door 5
      act(W2, { type: 'read', pid: p, now: g5().ts + 800 }); const before = g5().dr[p];
      const qtxt = T.questionFor(W2.rm, p, QS).q; const res = act(W2, { type: 'ans', pid: p, ok: false, now: g5().ts + 1200 });
      ok(!res.error && W2.rm.g.dr[p] === before && W2.rm.g.dr[p] === 4, 'door 5 wrong answer: door stays shut');
      ok(W2.rm.g.turn !== p && W2.rm.g.status !== 'finished' && W2.rm.status === 'racing', 'door 5 wrong answer: the turn passes at once to the next player');
      ok(W2.rm.g.last.k === 'f' && W2.rm.g.last.id === p && W2.rm.g.fr[p].k === 'w' && !W2.rm.g.wa, 'door 5 wrong answer: marked wrong (k:f), no "read again", nothing that reveals the right answer is stored');
      ok(JSON.stringify(W2.rm.g.last).indexOf(String(qtxt.o[qtxt.a])) < 0, 'door 5 wrong: the right answer is not in the shared state of the turn notice');
    } else { turn(W2, 2000 + i, false, 2500 + i); } }
  ok(new Set(Object.values(refOf)).size === 3 && Object.values(refOf).every(x => shared.indexOf(x) < 0), 'door 5: 3 players = 3 different questions, none of the 4 shared ones');
  // everybody wrong -> the final round repeats with NEW different questions, results reset
  g = g5(); ok(g.rnd === 6 && !Object.keys(g.fr).length && Object.keys(g.fq).length === 1 && W2.rm.status === 'racing' && g.phase === 'play' && g.turn, 'all wrong: final round repeats (round 6), results reset, game goes on');
  ok(W2.ps.every(p => g.dr[p] === 4), 'all wrong: nobody has door 5 open');
  const ref2 = {}; for (let i = 0; i < 3; i++) { const p = g5().turn; ref2[p] = g5().fq[p]; turn(W2, 1500 + i, false, 1700 + i); }
  ok(new Set(Object.values(ref2)).size === 3 && Object.keys(ref2).every(p => ref2[p] !== refOf[p]) && Object.values(ref2).every(x => shared.indexOf(x) < 0), 'repeat round: fresh questions, different for every player and different from the first final round');
  ok(W2.rm.g.rnd === 7 && W2.rm.status === 'racing', 'all wrong twice: repeats again, no hang');
  // ---- everybody gets a turn; the FASTEST right answer wins even if a slower player answered first
  let W3 = mk(3, QS, { seed: 31 }); toFinal(W3); const ord = W3.rm.g.order.slice(); const [A, Bp, C] = [ord[0], ord[1], ord[2]];
  ok(W3.rm.g.turn === A, 'round 5 starts with the fastest reader of round 4');
  turn(W3, 3000, true, 9000);          // A right, slow (9.0 s)
  ok(W3.rm.status === 'racing' && W3.rm.g.dr[A] === 5 && W3.rm.g.fr[A].k === 'r' && W3.rm.g.fr[A].t === 9000 && W3.rm.g.turn === Bp, 'right answer on door 5: door opens, time 9000 ms recorded, game NOT finished, next player plays');
  turn(W3, 1000, false, 1500);         // B wrong
  ok(W3.rm.status === 'racing' && W3.rm.g.turn === C, 'wrong player passes the turn on');
  turn(W3, 800, true, 3000);           // C right, faster (3.0 s)
  g = W3.rm.g; ok(W3.rm.status === 'finished' && g.win === C && g.dr[C] === 5 && g.rank[0] === C && g.rank[1] === A, 'round over: fastest right answer (C 3.0 s) beats the slower one who answered first (A 9.0 s): winner ' + g.win);
  ok(g.fr[A].k === 'r' && g.fr[Bp].k === 'w' && g.fr[C].t === 3000, 'results of the final round are kept for the win screen (A right, B wrong, C right 3000 ms)');
  // time = turn start -> typed answer (includes the reading retries)
  let W4 = mk(2, QS, { seed: 41 }); toFinal(W4); const a4 = W4.rm.g.turn, ts4 = W4.rm.g.ts;
  act(W4, { type: 'try', pid: a4, miss: 2, now: ts4 + 700 }); act(W4, { type: 'read', pid: a4, now: ts4 + 2100 }); act(W4, { type: 'ans', pid: a4, ok: true, now: ts4 + 4100 });
  ok(W4.rm.g.fr[a4].t === 4100, 'final-round time counts from the turn start to the typed answer (4100 ms, retries included)');
  // tie -> smaller total reading time, then order
  let W5 = mk(2, QS, { seed: 51 }); toFinal(W5); const o5 = W5.rm.g.order.slice(); W5.rm.g.tt[o5[0]] = 9999; W5.rm.g.tt[o5[1]] = 10;
  turn(W5, 900, true, 5000); turn(W5, 900, true, 5000); ok(W5.rm.g.win === o5[1], 'equal final times: the smaller total reading time wins');
  // one player only is at door 5 (the other was skipped earlier and plays his own door); only he competes
  let W6 = mk(2, QS, { seed: 61 }); const lag = W6.rm.g.order[1], lead = W6.rm.g.order[0];
  for (let guard = 0; guard < 60 && W6.rm.g.dr[lead] < 4; guard++) { const p = W6.rm.g.turn; if (p === lag) act(W6, { type: 'skip', by: 'adm', now: W6.rm.g.ts + 10 }); else turn(W6, 900, true, 1000); }
  ok(W6.rm.g.dr[lead] === 4 && W6.rm.g.dr[lag] < 4, 'edge: the lagging player stands on a lower door');
  const lagQ = T.questionFor(W6.rm, lag, QS); ok(lagQ && lagQ.ref !== undefined || !!lagQ, 'the lagging player still has his own normal door question');
  let n6 = 0; while (W6.rm.status === 'racing' && n6++ < 40) { const p = W6.rm.g.turn; if (p === lead) turn(W6, 700, true, 1200); else turn(W6, 900, true, 1000); }
  ok(W6.rm.status === 'finished' && W6.rm.g.win === lead && W6.rm.g.dr[lead] === 5 && W6.rm.g.dr[lag] < 5, 'edge: only the player standing at door 5 competes for the treasure; the other keeps playing his own door meanwhile');
  // skip on door 5 = no answer; kick of the right-answer holder removes his result
  let W7 = mk(3, QS, { seed: 71 }); toFinal(W7); const p7 = W7.rm.g.order.slice();
  turn(W7, 500, true, 1000); const k7 = p7[0]; act(W7, { type: 'kick', pid: k7, by: 'adm', now: W7.rm.g.ts + 5 });
  ok(W7.rm.g.out[k7] && !W7.rm.players[k7], 'edge: a player kicked after a right door-5 answer is out');
  act(W7, { type: 'skip', by: 'adm', now: W7.rm.g.ts + 20 }); ok(W7.rm.g.fr[p7[1]].k === 's', 'skip on door 5 is a result "skipped"');
  turn(W7, 600, true, 2000); g = W7.rm.g; ok(W7.rm.status === 'finished' && g.win === p7[2], 'a kicked player cannot win: the remaining right answer wins (' + g.win + ')');
  let W8 = mk(2, QS, { seed: 81 }); toFinal(W8); const t8 = W8.rm.g.turn; act(W8, { type: 'kick', pid: t8, by: 'adm', now: W8.rm.g.ts + 5 });
  ok(W8.rm.status === 'racing' && W8.rm.g.turn && W8.rm.g.turn !== t8, 'edge: kick of the player whose door-5 turn it is passes the turn');
  // ---- small set: not enough unused questions -> start again cleanly, never crash
  const small = JSON.parse(JSON.stringify(QS)); small[SET] = small[SET].slice(0, 8);
  ok(T.playable(small, SET), 'test set with 8 questions is playable');
  let W9 = mk(3, small, { seed: 91 }); toFinal(W9); let rounds = 0, allOk = true;
  while (W9.rm.status === 'racing' && rounds++ < 12) { const refs = []; for (let i = 0; i < 3 && W9.rm.status === 'racing'; i++) { const p = W9.rm.g.turn; refs.push(W9.rm.g.fq[p]); allOk = allOk && !!W9.rm.g.fq[p] && T.pool(small, SET).indexOf(W9.rm.g.fq[p]) >= 0 && W9.rm.g.qs.slice(0, 4).indexOf(W9.rm.g.fq[p]) < 0; turn(W9, 700, false, 900); }
    allOk = allOk && new Set(refs).size === refs.length; }
  ok(allOk && rounds >= 11 && W9.rm.status === 'racing', 'small set (8 questions, 4 free): 11 all-wrong final rounds in a row: questions reshuffle, always valid, different within a round, no crash');
  const tiny = JSON.parse(JSON.stringify(QS)); tiny[SET] = tiny[SET].slice(0, 5); const pl5 = T.playable(tiny, SET);
  if (pl5) { let Wt = mk(3, tiny, { seed: 5 }); toFinal(Wt); let okT = true; for (let i = 0; i < 30 && Wt.rm.status === 'racing'; i++) { const p = Wt.rm.g.turn; okT = okT && !!Wt.rm.g.fq[p]; turn(Wt, 700, false, 900); } ok(okT && Wt.rm.status === 'racing', 'set with only 5 questions (1 free): questions repeat, but never crash or hang'); } else ok(true, 'a 5-question set is not playable here');
  // ---- solo: computer players follow the same rules; random right/wrong never hangs and ends with a winner
  let sol = T.newRoom({ code: 'SOLO', pid: 'me', name: 'me', now: 1, solo: true }); for (let i = 1; i <= 3; i++) sol.players['bot' + i] = { name: 'b' + i, role: 'r', col: i, bot: true, online: true, joinedAt: 1 + i };
  sol = T.reduce(sol, { type: 'start', seed: 77, by: 'solo', now: 10 }, QS).room; let steps = 0, seedR = 7; const rr = () => { seedR = (seedR * 16807) % 2147483647; return seedR / 2147483647; };
  while (sol.status === 'racing' && steps++ < 600) { const gg = sol.g, p = gg.turn, rate = rr() < 0.55; let x = T.reduce(sol, { type: 'read', pid: p, by: 'solo', now: gg.ts + 1000 + Math.floor(rr() * 8000) }, QS); sol = x.room; x = T.reduce(sol, { type: 'ans', pid: p, by: 'solo', ok: p === 'me' ? true : rate, now: sol.g.ts + 9500 + Math.floor(rr() * 3000) }, QS); sol = x.room; }
  ok(sol.status === 'finished' && sol.g.win && sol.g.dr[sol.g.win] === 5 && steps < 600, 'solo with 3 computer players: random answers, final round, ends with a winner (' + steps + ' turns)');
  ok(Object.keys(sol.g.fr).length >= 1, 'solo: final round results are stored');
})();
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
