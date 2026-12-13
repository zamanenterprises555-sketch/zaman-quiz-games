// Cricket Quiz v2.1.0 Solo e2e (no Firebase at all: firebase scripts are blocked, so nothing is read or written online).
// Checks: no mic / reading step, typed answer right after the shot, 2:30 countdown, correct = runs, wrong = OUT, 2:30 over = OUT.
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/cricket-shots/ node tests/cricket.solo.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/cricket-shots/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function phone(b) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort()); // never touch Firebase
  const p = await c.newPage(); p.errs = []; p.dlg = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const G = p => p.evaluate(() => { const r = ZCQ.S.room; if (!r) return null; const g = r.g || {}; const I = g.I && g.I[(g.inn || 1) - 1] || {}; return { status: r.status, phase: g.phase, inn: g.inn, actor: ZCQ.T.actor(r), me: ZCQ.S.me, runs: I.runs, wk: I.wk, balls: I.balls, outs: I.outs, last: g.last, cur: g.cur, tgt: g.tgt }; });
const curQ = p => p.evaluate(() => { const g = ZCQ.S.room.g; return ZCQ.T.qOf(ZCQ.qs(), g.cur.ref); });
const until = async (p, fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await G(p).catch(() => null); if (s && fn(s)) return s; await p.waitForTimeout(120); } return G(p); };
const lk = s => s && s.last ? s.last.inn + '-' + s.last.n : ''; // id of the last finished ball
async function startSolo(b) {
  const p = await phone(b); await p.goto(BASE + 'cricket/'); await p.waitForTimeout(1200);
  await p.fill('#nameIn', 'ഞാൻ'); await p.selectOption('#soloSize', '1'); await p.click('[data-act=solo]');
  return p;
}
async function toMyShot(p) { // play until I am the batsman and a question is thrown
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    const s = await G(p); if (!s || s.status === 'finished') return null;
    if (s.actor === s.me) {
      if (s.phase === 'choose') await p.click('[data-act=choose][data-p=bat]').catch(() => {});
      else if (s.phase === 'bowl') await p.click('[data-act=bowlQ]').catch(() => {});
      else if (s.phase === 'shot') return s;
    }
    await p.waitForTimeout(250);
  }
  return null;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  // ---- A: right option -> straight to typed answer (no mic), 2:30 countdown, 60 s idle does not skip, right answer = runs
  let p = await startSolo(b); await p.waitForFunction(() => window.ZCQ && ZCQ.V === '2.1.1', null, { timeout: 8000 }); ok(true, 'cricket app version 2.1.1');
  const rules = await p.evaluate(() => { const d = document.querySelector('details.rules'); return d ? d.textContent : ''; });
  ok(/2 മിനിറ്റ് 30 സെക്കൻഡ്/.test(rules) && /ടൈപ്പ് ചെയ്യണം/.test(rules) && /ഔട്ട്/.test(rules) && !/ഉറക്കെ|മൈക്ക്|🎤/.test(rules), 'rules text (Malayalam): 10 s option -> 2 min 30 s typed answer -> runs / OUT; no mic text');
  let s = await toMyShot(p); ok(!!s, 'I am the batsman: question thrown (10 s options)');
  await p.waitForTimeout(1200); const q = await curQ(p);
  await p.screenshot({ path: SH + 'v210-1-shot.png' });
  await p.click('[data-act=opt][data-oi="' + q.a + '"]');
  s = await until(p, x => x.phase === 'verify'); const tr = s.cur.tr;
  ok(s.phase === 'verify' && tr >= 1 && s.cur.rd === 1, 'right option (' + s.cur.ms + ' ms) -> typed answer step at once, ' + tr + ' runs to earn');
  await p.waitForSelector('#ansIn', { timeout: 3000 });
  const body = await p.evaluate(() => document.body.innerText);
  ok(!(await p.$('[data-act=readNow]')) && !(await p.$('#doneBtn')) && !(await p.$('.micask')) && !(await p.$('.mic')) && !/ഉറക്കെ|മൈക്ക്|വായിച്ചു/.test(body), 'no mic / read-aloud button, no mic banner, no «ഉറക്കെ വായിക്കൂ» text');
  ok(await p.evaluate(() => typeof window.ZSpeech === 'object' && !window.ZSpeech.waiting()), 'microphone never started');
  const l0 = await p.textContent('#ansLeft'); ok(/^2:(30|29)$/.test(l0), 'countdown starts at 2:30 (shows ' + l0 + ')');
  await p.waitForTimeout(2300); const l1 = await p.textContent('#ansLeft'); ok(/^2:(28|27|26)$/.test(l1), 'countdown runs down (' + l1 + ')');
  ok((await p.evaluate(() => parseFloat(document.querySelector('#ansBar').style.width))) > 0, 'progress bar fills');
  await p.screenshot({ path: SH + 'v210-2-typed-answer.png' });
  await p.evaluate(() => { ZCQ.S.room.g.cur.vat -= 70000; }); await p.waitForTimeout(1500); // 70 s into the typed answer: no auto skip at 60 s
  s = await G(p); const l2 = await p.textContent('#ansLeft');
  ok(s.phase === 'verify' && s.balls === 0 && /^1:(1[4-9]|20)$/.test(l2), 'after 70 s the typed answer is still open (no 60 s skip), countdown ' + l2);
  const slipped = q.o[q.a].replace(/\u0D3F/g, '\u0D40') + ' ,'; // v2.1.1: sign slip + punctuation + spacing must not make him OUT
  await p.fill('#ansIn', slipped); await p.press('#ansIn', 'Enter');
  s = await until(p, x => x.balls === 1);
  ok(s.runs === tr && s.wk === 0 && s.last && s.last.k === String(tr), 'correct typed answer (with a sign slip and punctuation) within 2:30 = ' + tr + ' runs (' + (tr === 6 ? 'ഉയർത്തി അടി' : tr === 4 ? 'താഴ്ത്തി അടി' : 'ഓട്ടം') + ')');
  ok(await p.evaluate(() => /സിക്സർ|ഫോർ|റൺ/.test(((document.querySelector('#lastBall') || {}).textContent || '') + ((document.querySelector('.comm') || {}).textContent || ''))), 'shot result / commentary shown (lofted / ground shot text)');
  ok(p.errs.length === 0, 'A: no page errors ' + p.errs.join('|'));
  await p.context().close();
  // ---- B: wrong typed answer = OUT
  p = await startSolo(b); s = await toMyShot(p); const lb = lk(s); await p.waitForTimeout(900); const qb = await curQ(p);
  await p.click('[data-act=opt][data-oi="' + qb.a + '"]'); await p.waitForSelector('#ansIn');
  await p.fill('#ansIn', 'തികച്ചും തെറ്റായ ഉത്തരം xyzq'); await p.press('#ansIn', 'Enter');
  s = await until(p, x => lk(x) !== lb);
  const k = s.last && s.last.k; ok(s.last && (k === 'co' || k === 'ro') && s.last.bt === s.me, 'wrong typed answer = OUT (' + k + ', ' + (k === 'co' ? 'ക്യാച്ച് ഔട്ട്' : 'റൺ ഔട്ട്') + ')');
  ok(p.errs.length === 0, 'B: no page errors ' + p.errs.join('|')); await p.context().close();
  // ---- C: 2:30 over without an answer = OUT
  p = await startSolo(b); s = await toMyShot(p); const lc = lk(s); await p.waitForTimeout(900); const qc = await curQ(p);
  await p.click('[data-act=opt][data-oi="' + qc.a + '"]'); await p.waitForSelector('#ansIn');
  await p.evaluate(() => { ZCQ.S.room.g.cur.vat -= 151000; }); await p.waitForTimeout(400);
  const toast = await p.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
  s = await until(p, x => lk(x) !== lc, 8000); const kc = s.last && s.last.k;
  ok(/രണ്ടര മിനിറ്റ് കഴിഞ്ഞു: ഔട്ട്/.test(toast), 'message: ' + toast.trim());
  ok(s.last && (kc === 'co' || kc === 'ro') && s.last.bt === s.me, '2:30 over = OUT (' + kc + ')');
  ok(p.errs.length === 0, 'C: no page errors ' + p.errs.join('|')); await p.context().close();
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
