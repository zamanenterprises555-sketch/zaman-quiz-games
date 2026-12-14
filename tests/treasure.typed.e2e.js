// Treasure Hunt v1.4.0 Solo e2e: typing the question (idea) when the microphone is missing / refused / not wanted. No Firebase at all (firebase scripts blocked: nothing is read or written online).
// NODE_PATH=<playwright node_modules> PWX=<chrome> BASE=http://127.0.0.1:8767/ SH=/workspace/cricket-shots/ node tests/treasure.typed.e2e.js
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/', SH = process.env.SH || '/workspace/cricket-shots/';
fs.mkdirSync(SH, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// mode 'none': NO SpeechRecognition. 'mock': a mock one (start / stop / results by window.__say). 'refuse:<code>': start() fails at once with that error (not-allowed, network, audio-capture ...)
async function phone(b, mode) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort());
  await c.addInitScript(m => {
    window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined;
    if (m !== 'none') {
      window.__srs = [];
      window.webkitSpeechRecognition = class { constructor() { window.__srs.push(this); this.started = 0; this.stopped = 0; } start() { this.started++; if (m.indexOf('refuse:') === 0) { const e = m.slice(7); setTimeout(() => { this.onerror && this.onerror({ error: e }); }, 30); } } stop() { this.stopped++; } abort() { this.stopped++; } };
      window.__say = text => { const r = window.__srs[window.__srs.length - 1]; r.onresult({ results: [[{ transcript: text }]] }); };
    }
  }, mode);
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const G = p => p.evaluate(() => { const r = ZTH.S.room; if (!r) return null; const g = r.g || {}; return { status: r.status, phase: g.phase, turn: g.turn, me: ZTH.S.me, rd: g.rd, wa: g.wa, tries: g.tries || 0, doors: (g.dr || {})[ZTH.S.me] || 0 }; });
const curQ = p => p.evaluate(() => { const x = ZTH.T.questionFor(ZTH.S.room, ZTH.S.me, ZTH.qs()); return x && x.q; });
const idea = (p, qq) => p.evaluate(t => { const k = ZTreasureQ.keywords(t).map(x => x.t), n = k.length, need = Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3); return k.slice(0, need).join(' ') + ' എന്താണ്'; }, qq);
async function toMyTurn(p) { // skip the computer player's turns until it is mine
  const t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    const s = await G(p); if (s && s.phase === 'play') { if (s.turn === s.me) return s; await p.evaluate(t => ZTH.dispatch({ type: 'skip', turn: t }, true), s.turn); }
    await p.waitForTimeout(250);
  }
  return null;
}
async function startSolo(b, mode) {
  const p = await phone(b, mode); await p.goto(BASE + 'treasure/'); await p.waitForTimeout(1200);
  await p.fill('#nameIn', 'ഞാൻ'); await p.selectOption('#soloBots', '1').catch(() => {}); await p.click('[data-act=solo]');
  const s = await toMyTurn(p); return { p, s };
}
const toastTxt = p => p.evaluate(() => document.querySelector('#toast') ? document.querySelector('#toast').textContent : '');
const shot = (p, n) => p.evaluate(() => { scrollTo(0, 0); }).then(() => p.screenshot({ path: SH + n }));

(async () => {
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  // ---------------- A: NO SpeechRecognition at all
  { const { p, s } = await startSolo(b, 'none'); ok(!!s, 'A: my turn reached in Solo');
    ok(await p.evaluate(() => !ZTH.Z.supported()), 'A: this browser has no SpeechRecognition');
    ok(!!(await p.$('#rdIn')) && !(await p.$('[data-act=readNow]')) && !(await p.$('[data-act=typeNow]')), 'A: the typing box is shown by itself; no useless mic button');
    ok(/മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി/.test(await p.textContent('#game')) && /ചോദ്യം \(ആശയം മതി\)/.test(await p.textContent('#game .rdform')) && (await p.getAttribute('#rdIn', 'placeholder')) === 'ചോദ്യത്തിന്റെ ആശയം ടൈപ്പ് ചെയ്യൂ…' && /ഉറപ്പിക്കുക ✓/.test(await p.textContent('#rdBtn')), 'A: note «🎤 മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി.», label «ചോദ്യം (ആശയം മതി)», placeholder and «ഉറപ്പിക്കുക ✓» are there');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'rdIn'), 'A: the box has the keyboard focus');
    await shot(p, 'v140-1-no-mic-typing-box.png');
    const q = await curQ(p), s0 = await G(p);
    // wrong idea (an unrelated question) -> like a failed reading
    await p.fill('#rdIn', 'ക്യാമറ ലെൻസ് ഷട്ടർ'); await p.press('#rdIn', 'Enter'); await p.waitForTimeout(400);
    const s1 = await G(p);
    ok(/ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല, വീണ്ടും ശ്രമിക്കൂ/.test(await toastTxt(p)) && s1.rd !== 1 && s1.tries === s0.tries + 1 && !(await p.$('#ansIn')), 'A: a wrong idea = failed reading (toast «ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല, വീണ്ടും ശ്രമിക്കൂ», the same try counter +1, still no answer box)');
    ok(!!(await p.$('#rdIn')), 'A: he can try again (the box is still there)');
    // pasting the right answer into the question box must not pass
    await p.fill('#rdIn', String(q.o[q.a])); await p.click('#rdBtn'); await p.waitForTimeout(300);
    ok((await G(p)).rd !== 1 && !(await p.$('#ansIn')), 'A: the right answer pasted into the question box does NOT pass');
    // empty
    await p.fill('#rdIn', ''); await p.click('#rdBtn'); await p.waitForTimeout(200);
    ok((await G(p)).rd !== 1 && /ആശയം ടൈപ്പ് ചെയ്യൂ/.test(await toastTxt(p)), 'A: an empty box only shows a hint');
    // the idea -> same as a successful reading
    const typed = await idea(p, q.q); await p.fill('#rdIn', typed); await p.press('#rdIn', 'Enter'); await p.waitForSelector('#ansIn', { timeout: 5000 });
    const s2 = await G(p); ok(s2.rd === 1 && !(await p.$('#rdIn')) && /ശരിയായി വായിച്ചു/.test(await p.textContent('#game')), 'A: the right idea («' + typed + '») = successful read: the typed-answer step opens (rd = 1)');
    await shot(p, 'v140-2-idea-ok-answer-box.png');
    // the typed answer continues unchanged
    await p.fill('#ansIn', q.o[q.a]); await p.press('#ansIn', 'Enter'); await p.waitForTimeout(500);
    const s3 = await G(p); ok(s3.doors === 1 || (s3.turn !== s3.me && s3.doors >= 1), 'A: the right typed answer opens door 1 (doors ' + s3.doors + ')');
    ok(p.errs.length === 0, 'A: no page errors ' + p.errs.join(' | ')); await p.context().close(); }
  // ---------------- B: a working (mock) microphone: 🎤 and ⌨️ side by side
  { const { p, s } = await startSolo(b, 'mock'); ok(!!s, 'B: my turn reached');
    ok(!!(await p.$('[data-act=readNow]')) && !!(await p.$('[data-act=typeNow]')) && !(await p.$('#rdIn')), 'B: 🎤 button and «⌨️ ടൈപ്പ് ചെയ്യുക» button are both there, no box yet');
    ok(/ടൈപ്പ് ചെയ്യുക/.test(await p.textContent('[data-act=typeNow]')) && await p.evaluate(() => document.querySelector('[data-act=readNow]').parentElement === document.querySelector('[data-act=typeNow]').parentElement), 'B: the ⌨️ button sits beside the 🎤 button');
    await shot(p, 'v140-3-both-buttons.png');
    // mic still works
    await p.click('[data-act=readNow]'); await p.waitForFunction(() => !!ZTH.Z.waiting(), null, { timeout: 5000 });
    ok(!!(await p.$('[data-act=typeNow]')), 'B: while listening the ⌨️ button is still offered');
    // ⌨️ while listening: the microphone stops, the box opens
    await p.click('[data-act=typeNow]'); await p.waitForSelector('#rdIn', { timeout: 3000 });
    ok(await p.evaluate(() => !ZTH.Z.listening() && __srs[0].stopped >= 1) && !(await p.$('#doneBtn')), 'B: ⌨️ stops the active microphone and opens the box');
    ok(!!(await p.$('[data-act=readNow]')) && !/മൈക്ക് കിട്ടിയില്ല/.test(await p.textContent('#game .qbox')), 'B: the mic button stays available; no «mic failed» note (the mic did not fail)');
    // the mic path still reads the question
    const q = await curQ(p); await p.click('[data-act=readNow]'); await p.waitForFunction(() => !!ZTH.Z.waiting(), null, { timeout: 5000 });
    await p.evaluate(t => window.__say(t), q.q); await p.waitForSelector('#ansIn', { timeout: 5000 });
    ok((await G(p)).rd === 1, 'B: reading aloud with the mic still works (rd = 1)');
    ok(p.errs.length === 0, 'B: no page errors ' + p.errs.join(' | ')); await p.context().close(); }
  // B2: typing with the mic available and idea right -> answer step; typing path stops a mic that is on
  { const { p, s } = await startSolo(b, 'mock'); const q = await curQ(p);
    await p.click('[data-act=typeNow]'); await p.waitForSelector('#rdIn'); await p.click('[data-act=readNow]'); await p.waitForFunction(() => !!ZTH.Z.waiting());
    await p.fill('#rdIn', await idea(p, q.q)); await p.click('#rdBtn'); await p.waitForSelector('#ansIn', { timeout: 5000 });
    ok(await p.evaluate(() => !ZTH.Z.listening()) && (await G(p)).rd === 1, 'B2: submitting the typed idea while the mic is on switches the mic off and opens the answer step');
    ok(p.errs.length === 0, 'B2: no page errors ' + p.errs.join(' | ')); await p.context().close(); }
  // ---------------- C: microphone refused / errors -> the typing box opens by itself
  for (const code of ['not-allowed', 'service-not-allowed', 'audio-capture', 'network']) {
    const { p, s } = await startSolo(b, 'refuse:' + code); ok(!!s && !!(await p.$('[data-act=readNow]')) && !(await p.$('#rdIn')), 'C(' + code + '): 🎤 offered first, no box yet');
    await p.click('[data-act=readNow]'); await p.waitForSelector('#rdIn', { timeout: 5000 });
    ok(/മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി/.test(await p.textContent('#game .qbox')), 'C(' + code + '): the typing box opened by itself with the note «🎤 മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി.»');
    if (code === 'not-allowed') await shot(p, 'v140-4-mic-refused.png');
    const q = await curQ(p); await p.fill('#rdIn', await idea(p, q.q)); await p.press('#rdIn', 'Enter'); await p.waitForSelector('#ansIn', { timeout: 5000 });
    ok((await G(p)).rd === 1, 'C(' + code + '): typing the idea gets him to the answer step');
    ok(p.errs.length === 0, 'C(' + code + '): no page errors ' + p.errs.join(' | ')); await p.context().close();
  }
  // C2: 'no-speech' is NOT a mic failure: only a toast, no forced typing box (he can still tap ⌨️)
  { const { p } = await startSolo(b, 'refuse:no-speech'); await p.click('[data-act=readNow]'); await p.waitForTimeout(500);
    ok(!(await p.$('#rdIn')) && /ഒന്നും കേട്ടില്ല/.test(await toastTxt(p)) && !!(await p.$('[data-act=typeNow]')), 'C2: no-speech = toast only, ⌨️ still offered'); await p.context().close(); }
  // ---------------- D: rules text mentions typing
  { const p = await phone(b, 'none'); await p.goto(BASE + 'treasure/'); await p.waitForTimeout(1000);
    const t = await p.evaluate(() => document.body.innerText + [].map.call(document.querySelectorAll('details.rules'), d => d.textContent).join(' '));
    ok(/മൈക്ക് ഇല്ലെങ്കിലോ പ്രവർത്തിക്കുന്നില്ലെങ്കിലോ/.test(t) && /ടൈപ്പ് ചെയ്യുക/.test(t) && /ആശയം/.test(t), 'D: the Malayalam rules say: no working mic -> «⌨️ ടൈപ്പ് ചെയ്യുക», the idea is enough'); await p.context().close(); }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
