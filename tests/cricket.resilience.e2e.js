// Cricket Quiz v2.2.1 resilience test: a blank page must never happen (Android phones with a slow Firebase CDN, a missing file, an old WebView).
// Firebase DATABASE is never reached (DNS blocked); the Firebase scripts are only delayed / aborted here. Run: python3 -m http.server 8767 (in the repo), then node tests/cricket.resilience.e2e.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/';
const UA = 'Mozilla/5.0 (Linux; Android 9; SM-J600G) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.0.0 Mobile Safari/537.36';
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX || undefined, args: ['--no-sandbox', '--host-resolver-rules=MAP *.firebaseio.com ~NOTFOUND, MAP *.firebasedatabase.app ~NOTFOUND'] });
  async function run(name, routeFn, wait, init) {
    const c = await b.newContext({ userAgent: UA, viewport: { width: 411, height: 860 }, isMobile: true, serviceWorkers: 'block' });
    if (init) await c.addInitScript(init);
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
    await p.route('**/*', r => routeFn(r)); await p.goto(BASE + 'cricket/', { waitUntil: 'commit' }).catch(() => {}); await p.waitForTimeout(wait);
    const st = await p.evaluate(() => ({ home: document.querySelector('#home').innerText.trim(), homeHtml: document.querySelector('#home').innerHTML.length, hasSolo: !!document.querySelector('[data-act=solo]'), fail: !document.getElementById('zfail').hidden ? document.getElementById('zfail').innerText : '', v: window.ZCQ && ZCQ.V }));
    return { p, c, st, errs };
  }
  const pass = r => r.continue(), isFb = r => /gstatic\.com\/firebasejs/.test(r.request().url());
  let t = await run('baseline', pass, 2500); ok(t.st.hasSolo && t.st.v === '2.2.1' && !t.st.fail && !t.errs.length, 'baseline: game UI renders (Solo button), no message, no page errors'); await t.c.close();
  t = await run('fb aborted', r => isFb(r) ? r.abort() : r.continue(), 2500); ok(t.st.hasSolo && !t.st.fail, 'Firebase scripts blocked: game still renders'); await t.c.close();
  t = await run('fb hangs', r => isFb(r) ? new Promise(res => setTimeout(() => { r.abort().catch(() => {}); res(); }, 12000)) : r.continue(), 600);
  ok(/ലോഡ് ആകുന്നു/.test(t.st.home), 'Firebase CDN hanging: the page is NOT blank - it says it is loading (⏳ ഗെയിം ലോഡ് ആകുന്നു…)'); await t.p.waitForTimeout(6500);
  ok(await t.p.evaluate(() => !!document.querySelector('[data-act=solo]')), 'Firebase CDN still hanging after 6 s: the game starts without it (Solo works)'); await t.c.close();
  t = await run('app 404', r => /cricket\/app\.js/.test(r.request().url()) ? r.fulfill({ status: 404, body: 'x' }) : r.continue(), 5000);
  ok(/ഗെയിം ലോഡ് ആയില്ല/.test(t.st.fail) && /Refresh/.test(t.st.fail), 'app.js missing: visible Malayalam message + Refresh button (never blank)'); await t.c.close();
  t = await run('boot throws', r => /cricket\/app\.js/.test(r.request().url()) ? r.fetch().then(res => res.text().then(tx => r.fulfill({ response: res, body: tx.replace("function boot() {", "function boot() { throw new Error('test boot failure');") }))) : r.continue(), 3000);
  ok(/ഗെയിം ലോഡ് ആയില്ല/.test(t.st.fail), 'startup exception: visible Malayalam message instead of a blank page'); await t.c.close();
  t = await run('canswer syntax', r => /cricket\/canswer\.js/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/javascript', body: 'var a = /(?<!x)(/;' }) : r.continue(), 2500);
  ok(t.st.hasSolo && !t.st.fail, 'canswer.js broken: the page still renders'); await t.c.close();
  const oldWebView = () => { const R = RegExp; window.RegExp = function (s, f) { if (typeof s === 'string' && /\\p\{|\(\?<[!=]/.test(s) && !(f === 'g' && s === 'x')) throw new SyntaxError('old webview: ' + s); return new R(s, f); }; window.RegExp.prototype = R.prototype; };
  t = await run('old webview regex', pass, 2500, oldWebView);
  const j = await t.p.evaluate(() => { const q = { q: 'ഇന്ത്യയുടെ തലസ്ഥാനം ഏത്?', o: ['ഡൽഹി', 'മുംബൈ', 'ചെന്നൈ', 'കൊൽക്കത്ത'], a: 0 }; return { a: ZCricketAnswer.judge('ഡൽഹി.', q), w: ZCricketAnswer.judge('മുംബൈ', q), qq: ZCricketAnswer.judgeQuestion('ഇന്ത്യയുടെ തലസ്ഥാനം', q), n: ZCricketAnswer.judge('3.7', { q: 'x', o: ['5.0', '3.7', '1', '2'], a: 1 }) }; });
  ok(t.st.hasSolo && j.a === true && j.w === false && j.qq === true && j.n === true, 'old WebView (no \\p / lookbehind regex): canswer.js still loads and judges correctly ' + JSON.stringify(j)); await t.c.close();
  await b.close(); console.log(fail ? fail + ' FAILED' : 'ALL OK'); process.exit(fail ? 1 : 0);
})();
