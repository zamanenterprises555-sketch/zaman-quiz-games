// Football Quiz v2.0.0 (hub v2.4.0) Solo e2e - no Firebase at all: the firebase scripts are blocked, so nothing is read or written online.
// Toss, typed answers (own question each, 1 minute), goal / turnover, 1-minute timeout, half time + set change, penalties, result. Phone screenshots 390x844.
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/quiz-hub/shots/football-v2.4.0/ node tests/football.solo.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/quiz-hub/shots/football-v2.4.0/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
async function phone(b) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort()); // never touch Firebase
  const p = await c.newPage(); p.errs = []; p.fb = [];
  p.on('request', q => { if (/firebaseio\.com/.test(q.url())) p.fb.push(q.url()); });
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const G = p => p.evaluate(() => { const r = ZFQ.S.room; if (!r) return null; const g = r.g || {}; return { status: r.status, phase: g.phase, half: g.half, sc: g.sc, poss: g.poss, set: g.set, cur: g.cur, last: g.last, me: ZFQ.S.me, pen: g.pen, res: g.res, used: g.used }; });
const until = async (p, fn, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await G(p).catch(() => null); if (s && fn(s)) return s; await p.waitForTimeout(150); } return G(p); };
const shot = (p, n) => p.screenshot({ path: SH + n });
const myQ = p => p.evaluate(() => { const g = ZFQ.S.room.g; return ZFQ.T.qOf(ZFQ.qs(), g.cur.qs[ZFQ.S.me]); });
// wait until a question of MY team is live and I still have to answer
const myTurn = (p, ms) => until(p, s => s.status !== 'playing' || (s.phase === 'q' && s.cur && s.cur.qs[s.me] && !s.cur.ans[s.me]), ms || 60000);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  const p = await phone(b);
  await p.goto(BASE + 'football/'); await p.waitForFunction(() => window.ZFQ && ZFQ.V === '2.3.0', null, { timeout: 12000 }).catch(() => {});
  ok(await p.evaluate(() => !!(window.ZFQ && ZFQ.V === '2.3.0')), 'football app v2.3.0 starts without Firebase (Solo works offline)');
  const rules = await p.evaluate(() => (document.querySelector('details.rules') || {}).textContent || '');
  ok(/ടോസ്/.test(rules) && /ഒരു മിനിറ്റ/.test(rules) && /കിക്കോഫ് ഷോട്ട്/.test(rules) && /സേവ് \+ തിരിച്ചടി/.test(rules) && /ഗോൾ വഴങ്ങി/.test(rules) && /20 മിനിറ്റ്/.test(rules) && /ഹാഫ് ടൈം/.test(rules) && /വീണ്ടും വരില്ല/.test(rules) && /പെനാൽറ്റി/.test(rules), 'Malayalam rules on the home screen: toss, 1 minute, all right = goal, one wrong = turnover, 20 min, half time, no repeats, penalties');
  ok(/ഉത്തരത്തിന്റെ ആശയം ശരിയായാൽ മതി; നമ്പറുകൾ കൃത്യമാകണം/.test(rules) && /ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു/.test(rules), 'rules: idea of the answer is enough, numbers exact; result list explained');
  ok(await p.evaluate(() => !!document.querySelector('details.rules[open]')), 'rules open on the home screen');
  ok(await p.evaluate(() => [...document.querySelectorAll('#home img')].length === 0 && !!document.querySelector('.fqhero svg')), 'home pictures are SVG objects only (no photos)');
  ok(await p.evaluate(() => /സൂപ്പർ അഡ്മിൻ|ചോദ്യം ചേർക്കുക \/ ലോഗിൻ/.test(document.querySelector('#home').textContent)), 'question / admin login button (Rally admin system) on the home screen');
  await shot(p, '1-home.png');
  await p.click('[data-act=editor]'); await p.waitForTimeout(400);
  const ed = await p.evaluate(() => document.querySelector('#editor').textContent);
  ok(/PIN/.test(ed) && /അഡ്മിൻ/.test(ed), 'Rally admin / PIN login screen opens in Football'); await shot(p, '2-admin-login.png');
  await p.click('[data-act=home]').catch(() => p.evaluate(() => ZFQ.S && (ZFQ.S.view = 'home')));
  await p.goto(BASE + 'football/'); await p.waitForFunction(() => window.ZFQ, null, { timeout: 12000 });
  // fast computer players for the test (v2.3.0 rotation): everybody always right, answers after 0.8 s; the computer team is made wrong only when the test says so
  await p.evaluate(() => { ZFQ.T.botAns = function () { return { ok: true, ms: 800 }; }; });
  await p.fill('#nameIn', 'ഞാൻ'); await p.selectOption('#soloSize', '2'); await p.click('[data-act=solo]');
  await p.evaluate(() => { const P = ZFQ.S.room.players; Object.keys(P).forEach(id => { if (P[id].bot) P[id].skill = 1; }); });
  await p.evaluate(() => { const g = ZFQ.S.room.g; if (g && g.phase === 'toss') { g.tw = g.first = g.poss = 'a'; } }); // test only: my team (A) wins the toss, so my first turn is the kickoff
  let s = await G(p); ok(s && s.status === 'playing' && s.phase === 'toss' && s.poss === 'a', 'computer toss: my team (A) has the ball for the kickoff');
  await p.waitForSelector('#tossCard'); await shot(p, '3-toss.png');
  // ---- my question: right answer
  s = await myTurn(p); ok(s.phase === 'q' && Object.keys(s.cur.qs).length === 2, 'my team has the ball: 2 players, 2 questions');
  ok(new Set(Object.values(s.cur.qs)).size === 2, 'each player gets a different question');
  await p.waitForSelector('#ansIn'); ok(await p.evaluate(() => !document.querySelector('.opt') && !!document.querySelector('#ansIn')), 'no options: a typing box');
  await shot(p, '4-question.png');
  let q = await myQ(p); const n0 = s.cur.n;
  const idea = await p.evaluate(() => { const g = ZFQ.S.room.g, q = ZFQ.T.qOf(ZFQ.qs(), g.cur.qs[ZFQ.S.me]), F = window.ZFootballAnswer, kw = F.keywords(String(q.o[q.a])), need = Math.min(kw.length, kw.length <= 2 ? 1 : kw.length <= 5 ? 2 : 3); const full = String(q.o[q.a]); for (const sel of [kw.slice(0, need), kw.slice(-need)]) { const t = sel.map(k => k.t).join(' '); if (t && t.length < full.length && F.judge(t, q)) return t; } return full; });
  await p.fill('#ansIn', idea); await p.click('#ansBtn'); console.log('  typed (idea of the answer): ' + idea + '  | right: ' + q.o[q.a]);
  s = await until(p, x => x.last && x.last.n === n0);
  ok(s.last.ans[s.me] && s.last.ans[s.me].ok && s.last.k === 'shot' && s.sc.a === 0 && s.sc.b === 0, 'kickoff: all right (me + team mate) = SHOT on team B, no goal yet');
  await p.waitForSelector('#resCard'); ok(await p.evaluate(() => /⚽ ഷോട്ട്/.test(document.querySelector('#resCard').textContent)), 'shot picture: ⚽ ഷോട്ട്'); await shot(p, '5-shot.png');
  let rl = await p.evaluate(() => [...document.querySelectorAll('#resList .rl')].map(x => ({ c: x.className, t: x.textContent })));
  ok(rl.length === 2 && rl.every(x => /ok/.test(x.c) && /✅/.test(x.t) && /ടൈപ്പ് ചെയ്തത്/.test(x.t) && /ശരിയുത്തരം/.test(x.t)), 'result list after the shot (Solo): both players ✅ with the typed answer and the right answer');
  ok(await p.evaluate(() => /ഞാൻ/.test(document.querySelector('#resList').textContent) && /സഹതാരം/.test(document.querySelector('#resList').textContent)), 'result list names me and the computer team mate');
  await p.evaluate(() => document.querySelector('#resList').scrollIntoView()); await shot(p, '10-resultlist-goal.png');
  ok(s.poss === 'b', 'questions go to team B to save');
  // computer team all right -> save + counter-shot back at my goal
  s = await until(p, x => x.last && x.last.t === 'b'); ok(s.last.k === 'save' && s.poss === 'a' && s.sc.a === 0 && s.sc.b === 0, 'computer team all right = SAVE + COUNTER-SHOT at my goal, still 0-0');
  await p.waitForSelector('#resCard'); ok(await p.evaluate(() => /🧤 സേവ് \+ തിരിച്ചടി/.test(document.querySelector('#resCard').textContent)), 'save picture: 🧤 സേവ് + തിരിച്ചടി'); await shot(p, '5b-save.png');
  // ---- my save turn: wrong answer = my team concedes, team B goal
  s = await myTurn(p); ok(s.cur.sv === 1 && await p.evaluate(() => /സേവ് \+ തിരിച്ചടി/.test(document.querySelector('#game').textContent)), 'my turn is a save + counter-shot turn (shown on screen)');
  const n1 = s.cur.n; q = await myQ(p);
  await p.evaluate(() => Object.keys(ZFQ.S.bot).forEach(k => { const b = ZFQ.S.bot[k]; if (!b.done) b.at += 30000; })); // the computer team mate is still typing
  await p.fill('#ansIn', 'തെറ്റായ ഉത്തരം xyz'); await p.click('#ansBtn');
  s = await until(p, x => x.last && x.last.n === n1);
  ok(s.last.k === 'goal' && s.last.by === 'b' && !s.last.ans[s.me].ok && s.poss === 'a' && s.sc.b === 1 && s.sc.a === 0, 'my wrong answer on the save = my team concedes, team B GOAL; my team kicks off next');
  await p.waitForSelector('#resCard'); ok(await p.evaluate(() => /ഗോൾ വഴങ്ങി/.test(document.querySelector('#resCard').textContent)), 'goal picture: my team conceded');
  ok(await p.evaluate(() => /ശരിയുത്തരം/.test(document.querySelector('#resCard').parentNode.textContent)), 'the right answer is shown after a wrong one'); await shot(p, '6-miss.png');
  await p.waitForSelector('#resCard'); ok(await p.evaluate(() => /ശരിയുത്തരം/.test(document.querySelector('#resCard').parentNode.textContent)), 'the right answer is shown after a wrong one'); await shot(p, '6-miss.png');
  rl = await p.evaluate(() => [...document.querySelectorAll('#resList .rl')].map(x => ({ c: x.className, t: x.textContent })));
  const me = rl.find(x => /ഞാൻ/.test(x.t)), mate = rl.find(x => /സഹതാരം/.test(x.t));
  ok(me && /bad/.test(me.c) && /❌/.test(me.t) && me.t.includes('തെറ്റായ ഉത്തരം xyz') && me.t.includes(q.o[q.a]), 'result list: my ❌ with what I typed and the right answer');
  ok(mate && /off/.test(mate.c) && /ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു/.test(mate.t), 'result list: the team mate who had not answered: «ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു»');
  await p.evaluate(() => document.querySelector('#resList').scrollIntoView()); await shot(p, '11-resultlist-wrong.png');
  // ---- 1 minute without an answer = wrong
  s = await myTurn(p); const n2 = s.cur.n;
  await p.evaluate(() => { const g = ZFQ.S.room.g; g.cur.at -= 62000; });
  s = await until(p, x => x.last && x.last.n === n2, 15000);
  ok(s.last.k === 'goal' && s.last.by === 'b' && s.last.ans[s.me] && s.last.ans[s.me].t === 1 && s.sc.b === 2, 'no answer within 1 minute = wrong = my team concedes, team B goal');
  await p.waitForSelector('#resList'); rl = await p.evaluate(() => [...document.querySelectorAll('#resList .rl')].map(x => ({ c: x.className, t: x.textContent })));
  ok(rl.some(x => /late/.test(x.c) && /⏳/.test(x.t) && /സമയം കഴിഞ്ഞു/.test(x.t) && /ഞാൻ/.test(x.t)), 'result list: ⏳ «സമയം കഴിഞ്ഞു» for my timeout');
  await p.evaluate(() => document.querySelector('#resList').scrollIntoView()); await shot(p, '12-resultlist-timeout.png');
  // ---- half time at 10:00 (the clock is moved forward), set change, 2nd half
  await p.evaluate(() => { const g = ZFQ.S.room.g; g.k -= 10 * 60000; });
  s = await until(p, x => x.phase === 'half', 40000); ok(s.phase === 'half', 'HALF TIME after 10:00');
  ok(await p.evaluate(() => document.querySelector('#clk').textContent.trim() === '10:00'), 'clock shows 10:00 at half time');
  await p.waitForSelector('#resumeBtn'); await shot(p, '7-halftime.png');
  const set2 = await p.evaluate(() => { const b = [...document.querySelectorAll('[data-act=roomSet]')].find(x => x.dataset.set !== ZFQ.S.room.g.set); return b && b.dataset.set; });
  await p.click('[data-act=roomSet][data-set="' + set2 + '"]'); s = await G(p); ok(s.set === set2, 'admin (Solo player) changes the set at half time');
  await p.click('#resumeBtn'); s = await until(p, x => x.half === 2 && x.phase === 'q');
  ok(s.half === 2 && Object.values(s.cur.qs).every(r => r.startsWith(set2 + '|')), '2nd half starts with questions from the new set');
  const used = s.used; ok(new Set(used).size === used.length, 'no question asked twice in the match (' + used.length + ' asked)');
  // ---- full time level -> penalties
  // v2.3.0: full time waits for a rally (shot in the air) to end; end it with a timeout, then make it level 1-1 before the next step
  await p.evaluate(() => { const g = ZFQ.S.room.g; g.k -= 10 * 60000; if (g.phase === 'q' && g.cur) g.cur.at -= 62000; });
  await until(p, x => x.phase !== 'q' || !!x.pen, 20000);
  await p.evaluate(() => { const g = ZFQ.S.room.g; if (!g.pen) { g.sc.a = 1; g.sc.b = 1; g.shot = ''; } });
  s = await until(p, x => !!x.pen && x.phase === 'q', 40000); ok(!!s.pen && s.cur.pen === 1, 'level at 20:00 -> penalty shootout');
  await p.waitForSelector('#scoreboard .pens'); await shot(p, '8-penalties.png');
  // play the shootout: I score my kicks, the computer misses
  await p.evaluate(() => { ZFQ.T.botAns = function (sk, r) { r = r || Math.random; return { ok: r() < 0.5, ms: 800 }; }; const P = ZFQ.S.room.players; Object.keys(P).forEach(id => { if (P[id].bot && P[id].role === 'b') P[id].skill = 0; }); });
  for (let i = 0; i < 80; i++) {
    s = await until(p, x => x.status !== 'playing' || (x.phase === 'q' && x.cur && (x.cur.qs[x.me] ? !x.cur.ans[x.me] : false)), 1500);
    if (s.status !== 'playing') break; if (!s.cur || !s.cur.qs[s.me] || s.cur.ans[s.me]) { console.log('  (penalty wait: phase ' + s.phase + ')'); continue; }
    q = await myQ(p); await p.fill('#ansIn', q.o[q.a]); await p.click('#ansBtn'); await p.waitForTimeout(300);
  }
  s = await until(p, x => x.status === 'finished', 30000);
  ok(s.status === 'finished' && s.res.by === 'pens' && s.res.w === 'a', 'shootout ends, my team wins on penalties');
  await p.waitForSelector('#resultCard'); await shot(p, '9-result.png');
  ok(p.errs.length === 0, 'no page errors' + (p.errs.length ? ': ' + p.errs.slice(0, 3).join(' | ') : ''));
  ok(p.fb.length === 0, 'no Firebase database requests');
  await b.close();
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
