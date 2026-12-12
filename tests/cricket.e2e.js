// Cricket Quiz v2 e2e on a 390x844 phone. Local server + Firebase EMULATOR only (never the live DB). Fake microphone (zth_mock).
// NODE_PATH=<playwright> PWX=<chrome> BASE=http://127.0.0.1:8766/ SH=/workspace/cricket-shots/ node tests/cricket.e2e.js
const { chromium } = require('playwright'); const crypto = require('crypto'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8766/', SH = process.env.SH || '/workspace/cricket-shots/';
const DB = 'http://127.0.0.1:9000', NS = '?ns=zaman-6587f-default-rtdb', TEST_PIN = 'test-pin-123'; // emulator only
fs.mkdirSync(SH, { recursive: true });
const hash = pin => crypto.createHash('sha256').update('zrr-admin-v3|' + pin).digest('hex');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const rest = async (method, path, body) => { const r = await fetch(DB + '/' + path + '.json' + NS, { method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { ok: r.ok, v: await r.json().catch(() => null) }; };
async function phone(b, o = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(([adm]) => {
    localStorage.setItem('zrr_emu', JSON.stringify({ h: '127.0.0.1', p: 9000 })); localStorage.setItem('zrr_voice', 'false');
    localStorage.setItem('zth_mock', '1'); localStorage.setItem('zth_micok', '1');
    if (adm) localStorage.setItem('zrr_adm', JSON.stringify(adm));
  }, [o.admin ? hash(TEST_PIN) : null]);
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|permission_denied/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const shot = async (p, name, full) => { await p.evaluate(() => { scrollTo(0, 0); const t = document.querySelector('#toast'); if (t) t.hidden = true; }); await p.screenshot({ path: SH + name, fullPage: !!full }); };
const G = p => p.evaluate(() => { const r = ZCQ.S.room; if (!r) return null; const g = r.g || {}; const I = g.I && g.I[(g.inn || 1) - 1] || {}; return { status: r.status, phase: g.phase, inn: g.inn, actor: ZCQ.T.actor(r), me: ZCQ.S.me, tw: g.tw, runs: I.runs, wk: I.wk, balls: I.balls, st: I.st, bowler: I.bowler, tgt: g.tgt, res: g.res, last: g.last, cur: g.cur }; });
const until = async (p, fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await G(p).catch(() => null); if (s && fn(s)) return s; await p.waitForTimeout(120); } return G(p); };
const curQ = p => p.evaluate(() => { const g = ZCQ.S.room.g; return ZCQ.T.qOf(ZCQ.qs(), g.cur.ref); });
const noSplit = p => p.evaluate(() => !/(^|[\s>])[\u0D3E-\u0D4D\u0D57\u0D02\u0D03]/.test(document.body.innerText) && !/[\u0C80-\u0CFF\u0B80-\u0BFF]/.test(document.body.innerText));
const noImgs = p => p.evaluate(() => [...document.querySelectorAll('#game img, #result img, #lobby img')].length === 0);

(async () => {
  await rest('DELETE', ''); await rest('PUT', 'rallyAdmin/h', hash(TEST_PIN));
  // a custom (rallyQ) question in set 7: must show in cricket too (shared question store)
  await rest('PUT', 'rallyQ/7/xcq1', { q: 'ക്രിക്കറ്റ് ടെസ്റ്റ് ചോദ്യം: ബാറ്ററിയുടെ വോൾട്ടേജ് അളക്കുന്നത് ഏത് ഉപകരണം കൊണ്ട്?', o: ['മൾട്ടിമീറ്റർ', 'സോൾഡറിംഗ് അയൺ', 'ട്വീസർ', 'ബ്ലോവർ'], a: 0, sl: 0, t: 1 });
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  const H = await phone(b); await H.goto(BASE); await H.waitForTimeout(800);
  const tiles = await H.$$eval('.game', a => a.map(x => x.getAttribute('href')));
  ok(tiles.length === 4 && tiles[0] === 'cricket/', 'hub: 4 games, cricket first');
  ok(/v2\.0\.0/.test(await H.textContent('.foot')), 'hub version v2.0.0');
  await H.click('.game.cricket'); await H.waitForURL('**/cricket/'); await H.waitForTimeout(1500);
  ok(await H.evaluate(() => window.ZCQ && ZCQ.V === '2.0.0' && !!document.querySelector('[data-act=solo]')), 'cricket v2.0.0 opens from the hub');
  ok(await H.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'cricket home: no horizontal scroll');
  ok(await noSplit(H), 'home: no split Malayalam letters');
  await shot(H, '1-cricket-home.png');
  const sets = await H.evaluate(() => ZCQ.E.listSets(ZCQ.qs()).map(g => g.sets.map(s => s.name + (ZCQ.T.playable(ZCQ.qs(), s.name) ? '' : '*'))).flat());
  const R = await phone(b); await R.goto(BASE + 'rally/'); await R.waitForTimeout(1500);
  const rsets = await R.evaluate(() => ZRR.E.listSets(ZRR.qs()).map(g => g.sets.map(s => s.name + (ZRR.E.setPlayable(ZRR.qs(), s.name) ? '' : '*'))).flat()); await R.context().close();
  ok(JSON.stringify(sets) === JSON.stringify(rsets), 'same 7 sets (names + playable) as Repair Rally: ' + sets.join(' | '));
  ok(await H.evaluate(() => (ZCQ.qs()['OPTIONAL QUESTIONS 7'] || []).some(q => q && /ക്രിക്കറ്റ് ടെസ്റ്റ് ചോദ്യം/.test(q.q))), 'shared rallyQ: a custom question added in the rally store shows in cricket');
  ok(await H.evaluate(() => !!document.querySelector('[data-act=editor]')), 'same «ചോദ്യം ചേർക്കുക» admin entry as the rally');

  // ---------------- room: super admin + 1 player per team + spectator
  const A = await phone(b, { admin: true }), P1 = await phone(b), P2 = await phone(b), SP = await phone(b);
  await A.goto(BASE + 'cricket/'); await A.waitForTimeout(1500);
  await A.fill('#nameIn', 'അൻവർ'); await A.fill('#phoneIn', '');
  await A.click('[data-act=create]'); await A.waitForSelector('.code', { timeout: 15000 });
  const code = (await A.textContent('.code')).trim().slice(-6);
  const room0 = (await rest('GET', 'rooms/' + code)).v;
  ok(room0 && room0.v === 2 && room0.gm === 'cq2' && room0.adm === (await A.evaluate(() => ZCQ.S.me)), 'super admin created room ' + code + ' in rooms/ (v 2, gm cq2), he is its admin');
  ok(!!(await rest('GET', 'rallyProof/c' + code)).v, 'admin proof rallyProof/c' + code + ' written (shared admin system)');
  const join = async (p, n, ph, spec) => { await p.goto(BASE + 'cricket/?room=' + code); await p.waitForTimeout(800); await p.fill('#nameIn', n); await p.fill('#phoneIn', ph); await p.click(spec ? '[data-act=joinSpec]' : '[data-act=join]'); await p.waitForSelector('.code', { timeout: 10000 }); };
  await join(P1, 'റമീസ്', '9847011111'); await join(P2, 'സലീം', '9847022222'); await join(SP, 'കാണി', '', true);
  await A.waitForTimeout(1000);
  const roles = await A.evaluate(() => { const r = ZCQ.S.room; return Object.keys(r.players).map(id => r.players[id].name + ':' + r.players[id].role).join(','); });
  ok(/റമീസ്:a/.test(roles) && /സലീം:b/.test(roles) && /കാണി:s/.test(roles), 'players spread to Team A / Team B, spectator stays spectator: ' + roles);
  // admin moves the spectator to team B and back, picks captains
  const spId = await SP.evaluate(() => ZCQ.S.me);
  await A.click('[data-act=role][data-id="' + spId + '"][data-r=b]'); await A.waitForTimeout(700);
  ok(await A.evaluate(id => ZCQ.S.room.players[id].role === 's', spId), 'spectator without a phone number cannot be put in a team (number needed)');
  const p2id = await P2.evaluate(() => ZCQ.S.me);
  ok(await A.$('[data-act=cap][data-t=b]') !== null, 'admin sees 👑 captain buttons');
  await A.click('[data-act=cap][data-t=b][data-id="' + p2id + '"]'); await A.waitForTimeout(600);
  ok(await A.evaluate(id => ZCQ.S.room.cap.b === id, p2id), 'admin picked Team B captain');
  await shot(A, '2a-lobby-teams.png', true);
  await A.click('[data-act=start]');
  let s = await until(A, s => s.phase === 'choose');
  ok(s.status === 'racing' && s.phase === 'choose', 'toss done, toss winner: team ' + s.tw);
  const byId = {}; for (const p of [P1, P2]) byId[await p.evaluate(() => ZCQ.S.me)] = p;
  const tossCap = byId[s.actor];
  await tossCap.waitForSelector('[data-act=choose]'); await tossCap.waitForTimeout(1300);
  ok(await SP.$('#tossCard') !== null && await SP.$('[data-act=choose]') === null, 'everyone sees the toss; only the toss-winning captain chooses');
  await shot(tossCap, '2-toss-and-teams.png');
  await tossCap.click('[data-act=choose][data-p=bat]');
  s = await until(A, s => s.phase === 'bowl');
  ok(s.phase === 'bowl' && s.st === (await tossCap.evaluate(() => ZCQ.S.me)), '1-player teams: opener and bowler set by themselves; toss winner bats');
  const bat = tossCap, bowl = tossCap === P1 ? P2 : P1;
  await bowl.waitForSelector('[data-act=bowlQ]'); ok(await bat.$('[data-act=bowlQ]') === null, 'only the bowler sees the question list');
  await shot(bowl, '3-bowler-pick-question.png');
  await bowl.click('[data-act=bowlQ]');
  await bat.waitForSelector('[data-act=opt]', { timeout: 8000 });
  await bat.waitForTimeout(250);
  await shot(bat, '4-batsman-10s-shot.png');
  ok((await bat.$$('[data-act=opt]')).length === 4 && (await SP.waitForSelector('#shotCard').then(() => true).catch(() => false)), 'striker gets 4 options + 10 s timer; spectator watches live');
  let q = await curQ(bat);
  await bat.click('[data-act=opt][data-oi="' + q.a + '"]');
  s = await until(A, s => s.phase === 'verify');
  ok(s.phase === 'verify' && s.cur.tr >= 1, 'right option within 10 s -> step 2, target ' + s.cur.tr + ' runs (' + s.cur.ms + ' ms)');
  const tr1 = s.cur.tr;
  ok(await bat.$('[data-act=opt]') === null && !!(await bat.$('[data-act=readNow]')), 'step 2: question without options + read button');
  await bat.click('[data-act=readNow]'); await bat.waitForFunction(() => !!ZCQ.Z.waiting(), null, { timeout: 8000 });
  await bat.evaluate(t => ZCQ.interim(t), q.q.split(' ').slice(0, 2).join(' ')); await bat.waitForTimeout(200);
  ok(!!(await bat.$('#doneBtn')) && /\S/.test(await bat.textContent('#liveHeard')), 'live heard text + «⏹️ വായിച്ചു കഴിഞ്ഞു» button');
  await bat.evaluate(t => ZCQ.say(t), q.q); await bat.waitForSelector('#ansIn', { timeout: 8000 });
  await bat.fill('#ansIn', q.o[q.a]);
  await shot(bat, '5-step2-read-and-type.png');
  await bat.press('#ansIn', 'Enter');
  s = await until(A, s => s.balls === 1);
  ok(s.runs === tr1 && s.wk === 0, 'read right + typed right = ' + tr1 + ' runs');
  await SP.waitForTimeout(800);
  ok(/\d+\/0/.test(await SP.textContent('#scoreboard')), 'spectator scoreboard shows live score');
  // ball 2: right option, wrong reading -> out (1-player team = all out)
  await bowl.waitForSelector('[data-act=bowlQ]'); await bowl.click('[data-act=bowlQ]');
  await bat.waitForSelector('[data-act=opt]'); q = await curQ(bat);
  await bat.click('[data-act=opt][data-oi="' + q.a + '"]'); await bat.waitForSelector('[data-act=readNow]');
  await bat.click('[data-act=readNow]'); await bat.waitForFunction(() => !!ZCQ.Z.waiting(), null, { timeout: 8000 });
  await bat.evaluate(() => ZCQ.say('തികച്ചും വേറെ വാക്കുകൾ മാത്രം'));
  s = await until(A, s => s.inn === 2);
  const l = s.last; ok(s.inn === 2 && s.tgt === tr1 + 1 && (l.k === 'co' || l.k === 'ro'), 'wrong reading = ' + (l.k === 'co' ? 'CATCH OUT' : 'RUN OUT') + '; all out -> 2nd innings, target ' + s.tgt);
  await SP.waitForTimeout(600); await shot(SP, '6-live-scoreboard.png', true);
  ok(await noSplit(SP) && await noImgs(SP), 'live screen: no split letters, no pictures');
  // 2nd innings: bowl -> wrong option = clean bowled -> 1st team wins
  await bat.waitForSelector('[data-act=bowlQ]'); await bat.click('[data-act=bowlQ]');
  await bowl.waitForSelector('[data-act=opt]'); q = await curQ(bowl);
  await bowl.click('[data-act=opt][data-oi="' + ((q.a + 1) % 4) + '"]');
  s = await until(A, s => s.status === 'finished');
  ok(s.status === 'finished' && s.res.by === 'runs' && s.res.n === tr1, 'wrong option = clean bowled, all out -> 1st team wins by ' + tr1 + ' runs');
  await bat.waitForSelector('#resultCard'); await shot(bat, '7-match-result.png', true);
  ok(await noSplit(bat), 'result: no split letters');
  // reset back to lobby
  await A.click('#result [data-act=reset]'); s = await until(P1, s => s.status === 'lobby'); ok(s.status === 'lobby', 'admin: next match -> lobby');

  // ---------------- Solo vs computer (1 player each): toss, bowl to the computer, bat
  const S1 = await phone(b); await S1.goto(BASE + 'cricket/'); await S1.waitForTimeout(1200);
  await S1.fill('#nameIn', 'ഞാൻ'); await S1.selectOption('#soloSize', '1'); await S1.click('[data-act=solo]');
  let t0 = Date.now(), steps = { bowl: 0, bat: 0 }, kinds = new Set();
  while (Date.now() - t0 < 150000) {
    const st = await G(S1); if (!st) break; if (st.status === 'finished') break;
    if (st.actor === st.me) {
      if (st.phase === 'choose') await S1.click('[data-act=choose][data-p=bowl]').catch(() => {});
      else if (st.phase === 'bowl') { await S1.click('[data-act=bowlQ]').catch(() => {}); steps.bowl++; }
      else if (st.phase === 'shot') { const qq = await curQ(S1); await S1.click('[data-act=opt][data-oi="' + ((qq.a + 1) % 4) + '"]').catch(() => {}); steps.bat++; }
    }
    if (st.last) kinds.add(st.last.k);
    await S1.waitForTimeout(300);
  }
  s = await G(S1);
  ok(s.status === 'finished' && steps.bowl >= 1 && steps.bat >= 1, 'solo: full match vs computer finished (I bowled ' + steps.bowl + ', batted ' + steps.bat + '), result ' + JSON.stringify(s.res));
  const comm = await S1.evaluate(() => { const g = ZCQ.S.room.g; return g.I[0].log.concat(g.I[1].log).map(l => l.k); });
  ok(comm.length >= 2, 'solo ball-by-ball log: ' + comm.join(','));
  await shot(S1, '8-solo-result.png', true);
  for (const p of [H, A, P1, P2, SP, S1]) if (p.errs.length) console.log('errors:', p.errs.join(' | '));
  ok([H, A, P1, P2, SP, S1].every(p => p.errs.length === 0), 'no page errors');
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
