// hub v2.5.0 view e2e (Firebase blocked, nothing online): «🎮 ഞാനും കളിക്കുന്നു» + late join in all four games.
// Room states are built in the page with each game's REAL rules (reduce) and drawn for the admin, players, newcomers and spectators.
// Real multi-phone rooms need the Firebase emulator (no Java here).
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/quiz-hub/shots/v2.5.0/ node tests/lj.view.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/quiz-hub/shots/v2.5.0/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
// in-page helper: build a room with the game's engine, then draw it for "who"
const PAGE_HELPER = function (G, eng, who, steps) {
  const W = window[G], T = W[eng], QS = W.qs(); let now = Date.now() - 15000;
  const opt = { code: 'TEST42', pid: 'adm', name: 'അഡ്മിൻ', now: now, adm: 'adm' }; if (G === 'ZRR') { opt.set = 'OPTIONAL QUESTIONS 1'; opt.gm = T.firstGame(QS, opt.set); }
  let room = T.newRoom(opt);
  const R = (a) => { const r = T.reduce(room, Object.assign({ now: now }, a), QS); if (r.error) throw new Error(a.type + ': ' + r.error); room = r.room; now += 50; return room; };
  const J = (id, name, ph, spec) => R({ type: 'join', pid: id, name: name, ph: ph, spec: !!spec, by: id });
  const ctx = { R, J, T, QS, get room() { return room; }, get now() { return now; }, set now(v) { now = v; } };
  steps(ctx);
  W.S.solo = false; W.S.me = who; W.S.code = 'TEST42'; W.S.room = room; W.S.panelKey = null; W.S.admKey = null; W.S.boardSeq = null;
  if (G === 'ZRR') { const gm = document.querySelector('#game'); if (gm) gm.innerHTML = ''; }
  W.render();
  return { status: room.status, phase: room.g && room.g.phase };
};
async function view(p, G, eng, who, stepsSrc) {
  return p.evaluate(([helper, G, eng, who, stepsSrc]) => { const f = eval('(' + helper + ')'); const steps = eval('(' + stepsSrc + ')'); return f(G, eng, who, steps); }, [PAGE_HELPER.toString(), G, eng, who, stepsSrc]);
}
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : ''; }, sel);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);
const rulesOk = async (p) => { const t = await p.evaluate(() => [...document.querySelectorAll('.rules')].map(e => e.textContent).join(' ')); return /ഞാനും കളിക്കുന്നു/.test(t) && /(കളി|റേസ്) തുടങ്ങിയ ശേഷവും ചേരാം/.test(t); };
const shot = async (p, n, sel) => { if (sel) await p.evaluate(s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await p.screenshot({ path: SH + n }); };

(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  let fb = 0; await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => { fb++; return r.abort(); });
  const errs = [];
  async function open(path, G) { const p = await c.newPage(); p.on('pageerror', e => errs.push(path + ': ' + e.message)); await p.goto(BASE + path); await p.waitForFunction(g => window[g] && window[g].render, G, { timeout: 15000 }); return p; }

  // ================= FOOTBALL
  let p = await open('football/', 'ZFQ'); const FB = 'ZFQ';
  const fLobby = String(function (x) { x.J('a0', 'അൻവർ', '9800000010'); x.J('a1', 'ഫിർദൗസ്', '9800000011'); x.J('b0', 'സലീം', '9700000010'); x.R({ type: 'role', role: 'a', pid: 'a0', by: 'adm' }); x.R({ type: 'role', role: 'a', pid: 'a1', by: 'adm' }); x.R({ type: 'role', role: 'b', pid: 'b0', by: 'adm' }); });
  let s = await view(p, FB, 'T', 'adm', fLobby);
  ok(s.status === 'lobby' && /ഓഫ്/.test(await txt(p, '#apBtn')) && /അഡ്മിൻ · കളിക്കില്ല/.test(await txt(p, '#lobby')), 'Football lobby: admin toggle «🎮 ഞാനും കളിക്കുന്നു» is OFF by default');
  const fAp = fLobby.replace(/}\s*$/, "x.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); }");
  s = await view(p, FB, 'T', 'adm', fAp);
  ok(/ഓൺ/.test(await txt(p, '#apBtn')) && /അഡ്മിൻ \(ഞാൻ\)|അഡ്മിൻ/.test(await txt(p, '.team.tb')) && /🎮 കളിക്കുന്നു/.test(await txt(p, '#lobby')), 'Football lobby: toggle ON, the admin has a slot in Team B');
  await shot(p, 'lj-football-1-toggle.png', '#apCard');
  ok(await rulesOk(p), 'Football: the Malayalam rules mention both features');
  s = await view(p, FB, 'T', 'a0', fAp); ok(!(await has(p, '#apCard')), 'Football: players do not see the admin toggle');
  const fRun = fAp.replace(/}\s*$/, "x.R({ type: 'start', seed: 4242, tw: 'b', by: 'adm' }); x.now += x.T.TOSS_MS; x.R({ type: 'next', by: 'a0' }); x.J('n1', 'പുതിയ ആൾ', '9600000010'); x.J('s0', 'കാണി', '', true); }");
  s = await view(p, FB, 'T', 'adm', fRun);
  ok(s.phase === 'q' && await has(p, '#ansCard') && !(await has(p, '.adq')), 'Football: the playing admin gets his own answer box; the admin-only answers list is hidden (no leak)');
  ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#ljReq [data-act=ljAdmit]')]; return b.length === 2 && b.some(x => /⭐/.test(x.textContent)) && !!document.querySelector('#ljReq [data-act=kick]'); }), 'Football: admin sees «🙋 കളിയിൽ ചേരാൻ ചോദിക്കുന്നവർ» with Team A / Team B (⭐ smaller) + remove');
  await shot(p, 'lj-football-2-request.png', '#ljReq');
  s = await view(p, FB, 'T', 'n1', fRun); ok(await has(p, '#ljWait') && !(await has(p, '#ansIn')), 'Football: the newcomer waits for the admin');
  s = await view(p, FB, 'T', 's0', fRun); ok(await has(p, '#ljAsk') && await has(p, '#ljPh') && await has(p, '#ljReqBtn'), 'Football: a spectator sees «🙋 കളിയിൽ ചേരണം» (+ phone box)');
  const fJoined = fRun.replace(/}\s*$/, "x.R({ type: 'admit', pid: 'n1', by: 'adm' }); }");
  s = await view(p, FB, 'T', 'a1', fJoined);
  ok(/പുതിയ ആൾ/.test(await txt(p, '#ljJoined')) && /കളിയിൽ ചേർന്നു/.test(await txt(p, '#ljJoined')), 'Football: everybody sees «പുതിയ ആൾ കളിയിൽ ചേർന്നു»');
  await shot(p, 'lj-football-3-latejoin.png', '#ljJoined');
  await p.close();

  // ================= CRICKET
  p = await open('cricket/', 'ZCQ'); const CQ = 'ZCQ';
  const cLobby = String(function (x) { ['a0', 'a1', 'b0', 'b1'].forEach((id, i) => { x.J(id, ['അൻവർ', 'ഫിർദൗസ്', 'സലീം', 'ജാഫർ'][i], (i < 2 ? '98000000' : '97000000') + (10 + i)); x.R({ type: 'role', role: id[0], pid: id, by: 'adm' }); }); x.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); });
  s = await view(p, CQ, 'T', 'adm', cLobby);
  ok(/ഓൺ/.test(await txt(p, '#apBtn')) && /അഡ്മിൻ/.test(await txt(p, '.team.ta')), 'Cricket lobby: toggle ON, the admin is in Team A');
  await shot(p, 'lj-cricket-1-toggle.png', '#apCard');
  ok(await rulesOk(p), 'Cricket: the Malayalam rules mention both features');
  const cRun = cLobby.replace(/}\s*$/, "x.R({ type: 'start', seed: 3, tw: 'a', by: 'adm' }); x.R({ type: 'choose', pick: 'bat', by: 'a0' }); x.R({ type: 'openers', st: 'a0', ns: 'adm', by: 'a0' }); x.R({ type: 'bowler', pid: 'b0', by: 'b0' }); x.J('n1', 'പുതിയ ആൾ', '9600000010'); }");
  s = await view(p, CQ, 'T', 'adm', cRun);
  ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#ljReq [data-act=ljAdmit]')].map(x => x.textContent); return b.length === 2 && /🏏 ബാറ്റിംഗ് ടീമിൽ/.test(b[0]) && /🎯 ബൗളിംഗ് ടീമിൽ/.test(b[1]) && b.some(t => /⭐/.test(t)); }), 'Cricket: admin approves with «🏏 ബാറ്റിംഗ് ടീമിൽ» / «🎯 ബൗളിംഗ് ടീമിൽ» (⭐ = smaller team)');
  await shot(p, 'lj-cricket-2-request.png', '#ljReq');
  const cBowl = cRun.replace(/}\s*$/, "x.R({ type: 'admit', pid: 'n1', team: 'b', by: 'adm' }); }");
  s = await view(p, CQ, 'T', 'n1', cBowl);
  ok(/ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം/.test(await txt(p, '#ljBowlMe')), 'Cricket: the bowling-team newcomer sees «ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം»');
  s = await view(p, CQ, 'T', 'b0', cBowl);
  ok(await has(p, '#ljBowl [data-act=ljAllowBowl]') && /പുതിയ ആൾ/.test(await txt(p, '#ljJoined')), 'Cricket: the bowling captain gets «✅ ബൗൾ ചെയ്യാൻ അനുവദിക്കുക»; everybody sees «… കളിയിൽ ചേർന്നു»');
  await shot(p, 'lj-cricket-3-latejoin-captain.png', '#ljBowl');
  const cOver = cBowl.replace(/}\s*$/, "for (let i = 0; i < 6; i++) { const g = x.room.g, I = x.T.inn(g), ref = x.T.pool(x.QS, g.set).find(r => g.used.indexOf(r) < 0), Q = x.T.qOf(x.QS, ref); x.R({ type: 'bowl', ref: ref, by: I.bowler }); x.R({ type: 'shot', oi: Q.a, ms: 9000, by: I.st, now: x.room.g.cur.at + 9000 }); x.now = x.room.g.cur.vat + 2000; x.R({ type: 'vans', ok: true, by: x.T.inn(x.room.g).st }); } }");
  s = await view(p, CQ, 'T', 'b0', cOver);
  ok(s.phase === 'bowler' && await p.evaluate(() => [...document.querySelectorAll('#bowlerPick button')].some(b => b.disabled && /പുതിയ ആൾ/.test(b.textContent) && /അനുവദിച്ചില്ല/.test(b.textContent))), 'Cricket: next over: he is not selectable as bowler until the captain allows');
  s = await view(p, CQ, 'T', 'adm', cRun.replace('x.J(\'n1\'', "x.R({ type: 'bowl', ref: x.T.pool(x.QS, x.room.g.set)[0], by: 'b0' }); x.J('n1'"));
  ok(s.phase === 'shot' && !/ശരി:/.test(await txt(p, '#shotCard')), 'Cricket: the playing admin (non-striker) does not see the admin-only right answer');
  await p.close();

  // ================= TREASURE
  p = await open('treasure/', 'ZTH'); const TH = 'ZTH';
  const tLobby = String(function (x) { x.J('p1', 'അൻവർ', '9800000010'); x.J('p2', 'ഫിർദൗസ്', '9800000011'); x.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); });
  s = await view(p, TH, 'T', 'adm', tLobby);
  ok(/ഓൺ/.test(await txt(p, '#apBtn')) && /🎮 കളിക്കുന്നു/.test(await txt(p, '#lobby')), 'Treasure lobby: toggle ON, the admin is a player');
  await shot(p, 'lj-treasure-1-toggle.png', '#apCard');
  ok(await rulesOk(p), 'Treasure: the Malayalam rules mention both features');
  const tRun = tLobby.replace(/}\s*$/, "x.R({ type: 'start', seed: 5, by: 'adm' }); if (x.room.g.turn === 'adm') { x.R({ type: 'read', pid: 'adm', by: 'adm' }); x.R({ type: 'ans', pid: 'adm', ok: true, by: 'adm' }); } x.J('n1', 'പുതിയ ആൾ', '9600000010'); }");
  s = await view(p, TH, 'T', 'adm', tRun);
  ok(await has(p, '#ljReq [data-act=ljAdmit]') && !(await has(p, '.admq')), 'Treasure: admin sees the join request; the playing admin does not see the door question/answer (no leak)');
  await shot(p, 'lj-treasure-2-request.png', '#ljReq');
  const tJoined = tRun.replace(/}\s*$/, "x.R({ type: 'admit', pid: 'n1', by: 'adm' }); }");
  s = await view(p, TH, 'T', 'p1', tJoined);
  ok(/പുതിയ ആൾ/.test(await txt(p, '#ljJoined')) && await p.evaluate(() => { const rows = [...document.querySelectorAll('.order .orow')]; return /പുതിയ ആൾ/.test(rows[rows.length - 1].textContent); }), 'Treasure: newcomer joined, last in the turn order, everybody told');
  await shot(p, 'lj-treasure-3-latejoin.png', '.order');
  await p.close();

  // ================= RALLY
  p = await open('rally/', 'ZRR'); const RR = 'ZRR';
  const rLobby = String(function (x) { x.J('r1', 'അൻവർ', '9800000010'); x.J('r2', 'ഫിർദൗസ്', '9800000011'); x.R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); });
  s = await view(p, RR, 'E', 'adm', rLobby);
  ok(/ഓൺ/.test(await txt(p, '#apBtn')) && /കാർ ഉണ്ട്/.test(await txt(p, '#lobby')), 'Rally lobby: toggle ON, the admin has a car');
  await shot(p, 'lj-rally-1-toggle.png', '#apCard');
  ok(await rulesOk(p), 'Rally: the Malayalam rules mention both features');
  // race: r1 is on question 2 and answered it; the admin is still on question 1 -> the admin panel hides that question
  const rRun = rLobby.replace(/}\s*$/, "x.R({ type: 'start', seed: 11, by: 'adm' }); x.now = x.room.g.startAt + 10; x.R({ type: 'go', by: 'adm' }); const rt = id => x.T.questionFor(x.room, id, x.QS).q.a; x.R({ type: 'answer', i: rt('r1'), by: 'r1', at: x.now }); x.R({ type: 'mark', pid: 'r1', v: 1, by: 'adm' }); x.R({ type: 'answer', i: rt('r1'), by: 'r1', at: x.now }); x.J('n1', 'പുതിയ ആൾ', '9600000010'); }");
  s = await view(p, RR, 'E', 'adm', rRun);
  ok(await has(p, '#lockQ') && !/ആപ്പിലെ ശരിയുത്തരം/.test(await txt(p, '#adm')), 'Rally: the playing admin judges r1, but r1\'s question (not yet reached by the admin) is hidden 🔒');
  ok(await has(p, '#ljReq [data-act=ljAdmit]'), 'Rally: admin sees the join request');
  await shot(p, 'lj-rally-2-request.png', '#ljReq');
  const rSelf = rRun.replace(/}\s*$/, "x.R({ type: 'answer', i: 0, by: 'adm', at: x.now }); }");
  s = await view(p, RR, 'E', 'adm', rSelf);
  ok(await has(p, '#selfCheck') && await p.evaluate(() => !document.querySelector('#adm [data-act=mark][data-id=adm]')), 'Rally: after his own answer: «ആപ്പ് തന്നെ പരിശോധിക്കുന്നു», no ശരി / തെറ്റ് buttons for himself');
  const rJoined = rRun.replace(/}\s*$/, "x.R({ type: 'admit', pid: 'n1', by: 'adm' }); }");
  s = await view(p, RR, 'E', 'r1', rJoined); // r1 waits for the admin = the race bar is on screen
  ok(/പുതിയ ആൾ/.test(await txt(p, '#ljJoined')) && await p.evaluate(() => [...document.querySelectorAll('#racebar .lane')].some(l => /പുതിയ ആൾ/.test(l.textContent))), 'Rally: a new car at the start line, everybody told');
  await shot(p, 'lj-rally-3-latejoin.png', '#ljJoined');
  s = await view(p, RR, 'E', 'n1', rJoined); ok(await has(p, '.qcard'), 'Rally: the newcomer gets question 1 at once');
  await p.close();

  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  ok(true, 'Firebase blocked (' + fb + ' requests aborted), nothing written online');
  await b.close();
  console.log('\n' + passes + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
