// Cricket Quiz v2.2.1 Solo e2e (no Firebase at all: firebase scripts are blocked, so nothing is read or written online).
// Checks the 2-box step after the shot (question idea + answer, 2:30), voice buttons (hidden without SpeechRecognition, working with a mock), runs / OUT.
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/cricket-shots/ node tests/cricket.solo.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/cricket-shots/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// sr = false: the browser has NO SpeechRecognition. sr = true: a mock one (start / stop / results fired by window.__say)
async function phone(b, sr) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort()); // never touch Firebase
  await c.addInitScript(on => {
    window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined;
    if (on) {
      window.__srs = [];
      window.webkitSpeechRecognition = class { constructor() { window.__srs.push(this); this.started = 0; this.stopped = 0; } start() { this.started++; } stop() { this.stopped++; } abort() { this.stopped++; } };
      window.__say = text => { const r = window.__srs[window.__srs.length - 1]; r.onresult({ results: [[{ transcript: text }]] }); };
    }
  }, !!sr);
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const G = p => p.evaluate(() => { const r = ZCQ.S.room; if (!r) return null; const g = r.g || {}; const I = g.I && g.I[(g.inn || 1) - 1] || {}; return { status: r.status, phase: g.phase, inn: g.inn, actor: ZCQ.T.actor(r), me: ZCQ.S.me, runs: I.runs, wk: I.wk, balls: I.balls, outs: I.outs, last: g.last, cur: g.cur, tgt: g.tgt }; });
const curQ = p => p.evaluate(() => { const g = ZCQ.S.room.g; return ZCQ.T.qOf(ZCQ.qs(), g.cur.ref); });
const until = async (p, fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await G(p).catch(() => null); if (s && fn(s)) return s; await p.waitForTimeout(120); } return G(p); };
const lk = s => s && s.last ? s.last.inn + '-' + s.last.n : ''; // id of the last finished ball
// the idea of the question in short: its key words (what a batsman would say in a few words) + «എന്താണ്»
const idea = (p, qq) => p.evaluate(t => { const k = ZCricketAnswer.keywords(t).map(x => x.t), n = k.length, need = Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3); return k.slice(0, need).join(' ') + ' എന്താണ്'; }, qq);
async function startSolo(b, sr) {
  const p = await phone(b, sr); await p.goto(BASE + 'cricket/'); await p.waitForTimeout(1200);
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
async function toVerify(p) { // right option -> the 2-box step
  const s = await toMyShot(p), l0 = lk(s); await p.waitForTimeout(1000); const q = await curQ(p);
  await p.click('[data-act=opt][data-oi="' + q.a + '"]'); const v = await until(p, x => x.phase === 'verify'); await p.waitForSelector('#qIn');
  return { q, v, l0 };
}
const toastText = p => p.evaluate(() => (document.querySelector('#toast') || {}).textContent || '');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  // ---- A: no SpeechRecognition in the browser: two boxes, NO mic buttons, typing only; idea + slipped answer = runs
  let p = await startSolo(b, false); await p.waitForFunction(() => window.ZCQ && ZCQ.V === '2.2.1', null, { timeout: 8000 }); ok(true, 'cricket app version 2.2.1');
  const rules = await p.evaluate(() => { const d = document.querySelector('details.rules'); return d ? d.textContent : ''; });
  ok(/2 മിനിറ്റ് 30 സെക്കൻഡ്/.test(rules) && /ചോദ്യം/.test(rules) && /ആശയം/.test(rules) && /ഉത്തരം/.test(rules) && /ഔട്ട്/.test(rules), 'rules text (Malayalam): option in 10 s -> question idea + answer in 2 min 30 s -> runs / OUT');
  let { q, v } = await toVerify(p); const tr = v.cur.tr;
  ok(v.phase === 'verify' && tr >= 1, 'right option -> the 2-box step at once, ' + tr + ' runs to earn');
  ok(!!(await p.$('#qIn')) && !!(await p.$('#ansIn')) && !!(await p.$('#ansBtn')), 'two boxes (#qIn top, #ansIn bottom) + one submit button');
  const lay = await p.evaluate(() => { const a = document.querySelector('#qIn').getBoundingClientRect(), b = document.querySelector('#ansIn').getBoundingClientRect(), s = document.querySelector('#ansBtn').getBoundingClientRect(); return { q: a.top, a: b.top, s: s.top, w: a.width, h: a.height, ph1: document.querySelector('#qIn').placeholder, ph2: document.querySelector('#ansIn').placeholder, labs: [...document.querySelectorAll('label.lbl')].map(x => x.textContent).join('|'), btn: document.querySelector('#ansBtn').textContent }; });
  ok(lay.q < lay.a && lay.a < lay.s && lay.w > 200 && lay.h >= 48, 'question box on top, answer box below, submit last, thumb-sized (' + Math.round(lay.w) + 'x' + Math.round(lay.h) + ')');
  ok(/ചോദ്യം \(ആശയം മതി\)/.test(lay.labs) && /ഉത്തരം/.test(lay.labs) && /ചോദ്യം പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ…/.test(lay.ph1) && /ഉത്തരം പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ…/.test(lay.ph2) && /ഉറപ്പിക്കുക/.test(lay.btn), 'Malayalam labels, placeholders and «ഉറപ്പിക്കുക ✓» button');
  ok(!(await p.$('#qMicBtn')) && !(await p.$('#aMicBtn')) && !(await p.$('.micbtn')), 'no SpeechRecognition: mic buttons are hidden, nothing blocks typing');
  const body = await p.evaluate(() => document.body.innerText);
  ok(!(await p.$('[data-act=readNow]')) && !(await p.$('#doneBtn')) && !/വായിച്ചു കഴിഞ്ഞു/.test(body), 'no old read-aloud buttons');
  const l0 = await p.textContent('#ansLeft'); ok(/^2:(30|29)$/.test(l0), 'countdown starts at 2:30 (shows ' + l0 + ')');
  await p.waitForTimeout(2300); const l1 = await p.textContent('#ansLeft'); ok(/^2:(28|27|26)$/.test(l1), 'one countdown runs down (' + l1 + ')');
  ok((await p.evaluate(() => parseFloat(document.querySelector('#ansBar').style.width))) > 0, 'progress bar fills');
  await p.screenshot({ path: SH + 'v221-1-two-boxes.png' });
  await p.evaluate(() => { ZCQ.S.room.g.cur.vat -= 70000; }); await p.waitForTimeout(1500); // 70 s into the step: no skip at 60 s
  s = await G(p); const l2 = await p.textContent('#ansLeft');
  ok(s.phase === 'verify' && s.balls === 0 && /^1:(1[4-9]|20)$/.test(l2), 'after 70 s the step is still open (no 60 s skip), countdown ' + l2);
  const ideaQ = await idea(p, q.q), slipped = q.o[q.a].replace(/\u0D3F/g, '\u0D40') + ' ,';
  await p.fill('#qIn', ideaQ); await p.press('#qIn', 'Enter');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'ansIn') && (await G(p)).phase === 'verify', 'Enter in the question box moves to the answer box (does not submit)');
  await p.fill('#ansIn', slipped); await p.screenshot({ path: SH + 'v221-2-filled.png' }); await p.press('#ansIn', 'Enter');
  var s = await until(p, x => x.balls === 1);
  ok(s.runs === tr && s.wk === 0 && s.last && s.last.k === String(tr), 'question IDEA («' + ideaQ + '») + answer with a sign slip + punctuation = ' + tr + ' runs (' + (tr === 6 ? 'ഉയർത്തി അടി' : tr === 4 ? 'താഴ്ത്തി അടി' : 'ഓട്ടം') + ')');
  ok(await p.evaluate(() => /സിക്സർ|ഫോർ|റൺ/.test(((document.querySelector('#lastBall') || {}).textContent || '') + ((document.querySelector('.comm') || {}).textContent || ''))), 'shot result / commentary shown');
  ok(p.errs.length === 0, 'A: no page errors ' + p.errs.join('|')); await p.context().close();
  // ---- B: the question box has an unrelated question (right answer in the answer box) = OUT with the reason
  p = await startSolo(b, false); ({ q, v } = await toVerify(p)); let lb = lk(v);
  await p.fill('#qIn', 'zxqv mnbvc lkjhg fdsaq'); await p.fill('#ansIn', q.o[q.a]); await p.press('#ansIn', 'Enter');
  let tt = await toastText(p); s = await until(p, x => lk(x) !== lb && x.last && x.last.bt === x.me);
  ok(/ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല/.test(tt), 'wrong question idea: message «' + tt.trim() + '»');
  ok(s.last && (s.last.k === 'co' || s.last.k === 'ro'), 'wrong question idea = OUT (' + (s.last && s.last.k) + ')'); await p.context().close();
  // ---- B2: right question idea, wrong answer = OUT with the reason
  p = await startSolo(b, false); ({ q, v } = await toVerify(p)); lb = lk(v);
  await p.fill('#qIn', await idea(p, q.q)); await p.fill('#ansIn', q.o[(q.a + 1) % 4]); await p.click('#ansBtn');
  tt = await toastText(p); s = await until(p, x => lk(x) !== lb && x.last && x.last.bt === x.me);
  ok(/ഉത്തരം തെറ്റായി/.test(tt) && s.last && (s.last.k === 'co' || s.last.k === 'ro'), 'right idea + wrong answer = OUT: «' + tt.trim() + '»'); await p.context().close();
  // ---- B3: both wrong / one box empty
  p = await startSolo(b, false); ({ q, v } = await toVerify(p)); lb = lk(v);
  await p.fill('#ansIn', q.o[q.a]); await p.click('#ansBtn'); // question box empty
  tt = await toastText(p); s = await until(p, x => lk(x) !== lb && x.last && x.last.bt === x.me);
  ok(/ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല/.test(tt) && s.last && (s.last.k === 'co' || s.last.k === 'ro'), 'question box empty = OUT: «' + tt.trim() + '»'); await p.context().close();
  p = await startSolo(b, false); ({ q, v } = await toVerify(p)); lb = lk(v);
  await p.fill('#qIn', 'zxqv mnbvc lkjhg'); await p.fill('#ansIn', 'qwerty uiop'); await p.click('#ansBtn');
  tt = await toastText(p); s = await until(p, x => lk(x) !== lb && x.last && x.last.bt === x.me);
  ok(/ചോദ്യവും ഉത്തരവും ശരിയായില്ല/.test(tt) && s.last && (s.last.k === 'co' || s.last.k === 'ro'), 'both wrong = OUT: «' + tt.trim() + '»');
  ok(p.errs.length === 0, 'B: no page errors ' + p.errs.join('|')); await p.context().close();
  // ---- C: 2:30 over without an answer = OUT
  p = await startSolo(b, false); ({ q, v } = await toVerify(p)); const lc = lk(v);
  await p.evaluate(() => { ZCQ.S.room.g.cur.vat -= 151000; }); await p.waitForTimeout(400);
  const toast = await toastText(p); s = await until(p, x => lk(x) !== lc, 8000); const kc = s.last && s.last.k;
  ok(/രണ്ടര മിനിറ്റ് കഴിഞ്ഞു: ഔട്ട്/.test(toast), 'message: ' + toast.trim());
  ok(s.last && (kc === 'co' || kc === 'ro') && s.last.bt === s.me, '2:30 over = OUT (' + kc + ')');
  ok(p.errs.length === 0, 'C: no page errors ' + p.errs.join('|')); await p.context().close();
  // ---- D: SpeechRecognition present (mock): mic buttons beside each box, dictation fills the box, only one mic at a time, edit, submit stops the mic
  p = await startSolo(b, true); ({ q, v } = await toVerify(p)); const trD = v.cur.tr, ld = lk(v);
  ok(!!(await p.$('#qMicBtn')) && !!(await p.$('#aMicBtn')), 'SpeechRecognition present: 🎤 buttons beside the question box and the answer box');
  const near = await p.evaluate(() => { const a = document.querySelector('#qMicBtn').getBoundingClientRect(), i = document.querySelector('#qIn').getBoundingClientRect(), c = document.querySelector('#aMicBtn').getBoundingClientRect(), j = document.querySelector('#ansIn').getBoundingClientRect(); return Math.abs(a.top - i.top) < 6 && a.left >= i.right - 1 && Math.abs(c.top - j.top) < 6 && c.left >= j.right - 1 && a.width >= 44 && a.height >= 44; });
  ok(near, 'each 🎤 button is right beside its box and thumb-sized');
  await p.click('#qMicBtn');
  let st = await p.evaluate(() => ({ n: __srs.length, lang: __srs[0].lang, interim: __srs[0].interimResults, started: __srs[0].started, rec: document.querySelector('#qMicBtn').classList.contains('rec'), txt: document.querySelector('#qMicBtn').textContent, note: document.querySelector('#micNote').textContent }));
  ok(st.n === 1 && st.lang === 'ml-IN' && st.interim === true && st.started === 1, 'tap 🎤 (question): recognition starts, lang ml-IN, interim results on');
  ok(st.rec && /നിർത്തുക/.test(st.txt) && /കേൾക്കുന്നു/.test(st.note), 'clear listening state: red ⏹ നിർത്തുക + «കേൾക്കുന്നു…»');
  const dictQ = await idea(p, q.q); await p.evaluate(t => __say(t), dictQ);
  ok((await p.inputValue('#qIn')) === dictQ, 'dictated speech is written into the question box');
  await p.click('#aMicBtn');
  st = await p.evaluate(() => ({ n: __srs.length, firstStopped: __srs[0].stopped, qrec: document.querySelector('#qMicBtn').classList.contains('rec'), arec: document.querySelector('#aMicBtn').classList.contains('rec') }));
  ok(st.n === 2 && st.firstStopped >= 1 && !st.qrec && st.arec, 'tap 🎤 (answer): the question mic stops, the answer mic starts');
  await p.evaluate(t => __say(t), q.o[q.a].replace(/\u0D3F/g, '\u0D40'));
  ok((await p.inputValue('#ansIn')) === q.o[q.a].replace(/\u0D3F/g, '\u0D40'), 'dictated speech is written into the answer box');
  await p.fill('#qIn', dictQ + ' .'); ok((await p.inputValue('#qIn')) === dictQ + ' .', 'the dictated text can still be edited by hand');
  await p.screenshot({ path: SH + 'v221-3-mic-on.png' });
  await p.click('#ansBtn');
  s = await until(p, x => lk(x) !== ld);
  st = await p.evaluate(() => ({ stopped: __srs[1].stopped }));
  ok(st.stopped >= 1, 'submit stops the microphone');
  ok(s.last && s.last.k === String(trD) && s.runs === trD, 'dictated + edited question idea + dictated answer = ' + trD + ' runs');
  ok(p.errs.length === 0, 'D: no page errors ' + p.errs.join('|')); await p.context().close();
  // ---- E: mic refused: buttons go away, a tiny note, typing works
  p = await startSolo(b, true); ({ q, v } = await toVerify(p)); const le = lk(v);
  await p.click('#qMicBtn'); await p.evaluate(() => __srs[0].onerror({ error: 'not-allowed' })); await p.waitForTimeout(200);
  const note = await p.textContent('#micNote');
  ok(!(await p.$('#qMicBtn')) && !(await p.$('#aMicBtn')) && /മൈക്ക് കിട്ടിയില്ല/.test(note) && !!(await p.$('#qIn')) && !!(await p.$('#ansIn')), 'mic refused: buttons hidden, small note «' + note.trim() + '», boxes still there');
  await p.fill('#qIn', await idea(p, q.q)); await p.fill('#ansIn', q.o[q.a]); await p.click('#ansBtn'); s = await until(p, x => lk(x) !== le);
  ok(s.last && s.last.k === String(v.cur.tr), 'after a refused mic, typing both boxes still scores ' + v.cur.tr + ' runs'); await p.context().close();
  // ---- F: mic on when the 2:30 ends: the microphone stops, OUT
  p = await startSolo(b, true); ({ q, v } = await toVerify(p)); const lf = lk(v);
  await p.click('#aMicBtn'); await p.evaluate(() => { ZCQ.S.room.g.cur.vat -= 151000; }); await p.waitForTimeout(500);
  s = await until(p, x => lk(x) !== lf, 8000); const stF = await p.evaluate(() => ({ stopped: __srs[0].stopped }));
  ok(stF.stopped >= 1 && s.last && (s.last.k === 'co' || s.last.k === 'ro'), 'time over with the mic on: the microphone is stopped, batsman OUT');
  ok(p.errs.length === 0, 'F: no page errors ' + p.errs.join('|')); await p.context().close();
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
