// Football Quiz v2.0.0 room screens WITHOUT Firebase: room states are built with the real rules (fengine.js) inside the page and drawn
// for the admin, a player and a spectator (Firebase scripts blocked; nothing online). Real multi-phone rooms need the Firebase emulator (no Java here).
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/quiz-hub/shots/football-v2.4.0/ node tests/football.rooms.view.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/quiz-hub/shots/football-v2.4.0/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort());
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + 'football/'); await p.waitForFunction(() => window.ZFQ && ZFQ.render, null, { timeout: 12000 });
  // build a room: admin 'adm', team A a0 a1 a2, team B b0 b1, spectator s0; me = who
  const view = (who, steps) => p.evaluate(([who, steps]) => {
    const T = ZFQ.T, QS = ZFQ.qs(); let now = Date.now(); let room = T.newRoom({ code: 'TEST42', pid: 'adm', name: 'അഡ്മിൻ', now: now - 1000, adm: 'adm' });
    const R = a => { const r = T.reduce(room, Object.assign({ now: now }, a), QS); if (r.error) throw new Error(a.type + ': ' + r.error); room = r.room; };
    [['a0', 'അൻവർ', '9800000010'], ['a1', 'ഫിർദൗസ്', '9800000011'], ['a2', 'റഹീം', '9800000012'], ['b0', 'സലീം', '9700000010'], ['b1', 'ജാഫർ', '9700000011']].forEach(x => R({ type: 'join', pid: x[0], name: x[1], ph: x[2], by: x[0] }));
    R({ type: 'join', pid: 's0', name: 'കാണി', by: 's0' });
    ['a0', 'a1', 'a2'].forEach(id => R({ type: 'role', role: 'a', pid: id, by: 'adm' })); ['b0', 'b1'].forEach(id => R({ type: 'role', role: 'b', pid: id, by: 'adm' }));
    if (steps >= 1) { R({ type: 'start', seed: 4242, tw: 'a', by: 'adm' }); now += T.TOSS_MS; R({ type: 'next', by: 'a0' }); now -= 20000; room.g.cur.at = now - 20000; }
    if (steps >= 2) R({ type: 'ans', pid: 'a0', ok: true, by: 'a0' });
    if (steps >= 3) { R({ type: 'ans', pid: 'a1', ok: true, by: 'a1' }); R({ type: 'ans', pid: 'a2', ok: true, by: 'a2' }); }
    if (steps >= 4) { now += T.RES_MS; R({ type: 'next', by: 'a0' }); room.g.k -= T.HALF_MS + 60000; R({ type: 'ans', pid: 'b0', ok: false, by: 'b0' }); now += T.RES_MS; R({ type: 'next', by: 'a0' }); }
    ZFQ.S.solo = false; ZFQ.S.me = who; ZFQ.S.code = 'TEST42'; ZFQ.S.room = room; ZFQ.render();
    return { status: room.status, phase: room.g && room.g.phase };
  }, [who, steps]);
  let s = await view('adm', 0);
  ok(s.status === 'lobby' && await p.evaluate(() => /നിങ്ങൾ അഡ്മിൻ/.test(document.querySelector('#lobby').textContent) && document.querySelectorAll('#lobby [data-act=kick]').length === 6 && !!document.querySelector('#lobby [data-act=start]')), 'lobby (admin): admin note, remove buttons for every player, start button');
  ok(await p.evaluate(() => /9800000010|98000 00010/.test(document.querySelector('#lobby').textContent)), 'admin sees the phone numbers');
  await p.screenshot({ path: SH + 'r1-lobby-admin.png', fullPage: true });
  s = await view('a1', 0);
  ok(await p.evaluate(() => /മാച്ച് തുടങ്ങാൻ കാത്തിരിക്കുന്നു/.test(document.querySelector('#lobby').textContent) && !document.querySelector('#lobby [data-act=start]') && !document.querySelector('#lobby [data-act=kick]') && !/9800000010|98000 00010/.test(document.querySelector('#lobby').textContent)), 'lobby (player): waits for the admin, no start / remove buttons, no phone numbers');
  await p.screenshot({ path: SH + 'r2-lobby-player.png' });
  s = await view('a1', 1);
  ok(s.phase === 'q' && await p.evaluate(() => !!document.querySelector('#ansIn') && !document.querySelector('.adq')), 'attack (player of team A): own question + typing box; does not see the other questions');
  await p.screenshot({ path: SH + 'r3-attack-player.png' });
  s = await view('a0', 2);
  ok(await p.evaluate(() => !!document.querySelector('#doneCard') && !document.querySelector('#ansIn')), 'after answering: waits for team mates');
  s = await view('adm', 2);
  ok(await p.evaluate(() => document.querySelectorAll('.att .adq').length === 3 && !!document.querySelector('#watchCard')), 'admin sees each attacker\'s question and right answer + who answered');
  await p.screenshot({ path: SH + 'r4-attack-admin.png' });
  s = await view('b0', 2);
  ok(await p.evaluate(() => !document.querySelector('#ansIn') && !document.querySelector('.adq') && /ടീം A ആക്രമിക്കുന്നു/.test(document.querySelector('#game').textContent)), 'other team: watches, no questions shown');
  s = await view('a1', 3);
  ok(s.phase === 'res' && await p.evaluate(() => /ഗോൾ/.test(document.querySelector('#resCard').textContent)), 'everybody right: GOAL picture for everybody');
  s = await view('s0', 4);
  ok(s.phase === 'half' && await p.evaluate(() => /ഹാഫ് ടൈം/.test(document.querySelector('#game').textContent) && !document.querySelector('#resumeBtn')), 'half time (spectator): waits, no buttons');
  s = await view('adm', 4);
  ok(await p.evaluate(() => !!document.querySelector('#resumeBtn') && document.querySelectorAll('#game [data-act=roomSet]').length >= 2 && !!document.querySelector('[data-act=reset]')), 'half time (admin): set picker + start 2nd half + stop match');
  await p.screenshot({ path: SH + 'r5-halftime-admin.png' });
  ok(await p.evaluate(() => !!document.querySelector('#chatBtn')), 'room chat button in the top bar');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
