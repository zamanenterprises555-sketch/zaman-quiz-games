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
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
