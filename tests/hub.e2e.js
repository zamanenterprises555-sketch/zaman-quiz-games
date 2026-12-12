// Hub checks on a 390x844 phone. Local server + Firebase EMULATOR only (never the live DB).
// NODE_PATH=<playwright> PWX=<chrome> BASE=http://127.0.0.1:8766/ SH=<shots dir>/ node tests/hub.e2e.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8766/', SH = process.env.SH || __dirname + '/../../shots/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(() => { const e = JSON.stringify({ h: '127.0.0.1', p: 9000 }); ['zcq_emu', 'zfq_emu', 'zrr_emu'].forEach(k => localStorage.setItem(k, e)); localStorage.setItem('zrr_voice', 'false'); });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|permission_denied/i.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE); await p.waitForTimeout(800);
  const links = await p.$$eval('.game', a => a.map(x => ({ h: x.getAttribute('href'), t: x.querySelector('b').textContent, w: x.getBoundingClientRect().width, hh: x.getBoundingClientRect().height })));
  ok(links.length === 4, 'home has exactly 4 game buttons: ' + links.map(l => l.t).join(' | '));
  ok(links.every(l => l.w > 300 && l.hh >= 70), 'buttons are big (full width, ≥70px high)');
  ok(await p.$$eval('img', a => a.every(i => i.complete && i.naturalWidth > 0)), 'all home images loaded');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll on home');
  const mf = await (await p.request.get(BASE + 'manifest.json')).json();
  ok(mf.start_url && mf.display === 'standalone' && mf.icons.length >= 3, 'one manifest (standalone, icons) start_url=' + mf.start_url);
  ok((await p.$$eval('link[rel=manifest]', a => a.length)) === 1, 'home links exactly one manifest');
  await p.screenshot({ path: SH + '1-home.png' });
  const games = [
    ['cricket', 'ക്രിക്കറ്റ് ക്വിസ്', '2-cricket.png'], ['football', 'ഫുട്ബോൾ ക്വിസ്', '3-football.png'], ['rally', 'റിപ്പയർ റാലി', '4-rally.png']];
  for (const [g, title, shot] of games) {
    await p.goto(BASE); await p.click('.game.' + g); await p.waitForURL('**/' + g + '/'); await p.waitForTimeout(1500);
    ok(await p.$('#hubBar') !== null, g + ': opens with the back-to-home bar');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), g + ': no horizontal scroll');
    await p.screenshot({ path: SH + shot });
    await p.click('#hubBar'); await p.waitForURL(u => !/(cricket|football|rally)\/$/.test(u.pathname)); 
    ok(await p.$$eval('.game', a => a.length) === 4, g + ': back bar returns to the home with 4 buttons');
  }
  // each game still works as a room host (emulator): create room from the hub copy
  for (const [g] of games) {
    await p.goto(BASE + g + '/'); await p.waitForTimeout(1200);
    await p.fill('#nameIn', 'ടെസ്റ്റ്'); if (await p.$('#phoneIn')) await p.fill('#phoneIn', '9800000001'); await p.click('[data-act=create]').catch(() => {});
    const code = await p.waitForSelector('.code', { timeout: 15000 }).then(e => e.textContent()).catch(() => null);
    ok(code && /[A-Z0-9]{6}/.test(code), g + ': room created on emulator from the hub copy (' + (code || 'none').trim() + ')');
    if (g === 'cricket') await p.screenshot({ path: SH + '5-cricket-room.png' });
    await p.evaluate(() => { try { localStorage.removeItem('zcq_me'); } catch (e) {} });
  }
  // PWA: one service worker (served over http://127.0.0.1 = secure context)
  await p.goto(BASE); await p.waitForTimeout(500);
  const swUrls = await p.evaluate(async () => { const r = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; return (await navigator.serviceWorker.getRegistrations()).map(x => x.scope); });
  ok(swUrls.length === 1 && swUrls[0] === BASE, 'one service worker, scope = whole hub: ' + swUrls.join(','));
  ok(await p.evaluate(async () => (await caches.keys()).some(k => /^zqg-/.test(k))), 'cache created (zqg-…)');
  await p.goto(BASE + 'football/'); await p.waitForTimeout(800);
  ok((await p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)) === 1, 'opening a game does not add a second service worker');
  ok(errs.length === 0, 'no page errors ' + errs.join(' || '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
