// speech.js unit tests: Malayalam reading check (v1.1.1 tolerates small Google STT spelling slips). node tests/treasure.speech.test.js
const Z = require('./_speech_load.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const chk = (q, h) => Z.checkReading(q, [h]);
const P = (q, h, why) => { const r = chk(q, h); ok(r.ok, why + ': «' + q + '» heard «' + h + '» -> ' + (r.ok ? 'pass' : 'fail miss=' + JSON.stringify(r.miss))); };
const F = (q, h, miss, why) => { const r = chk(q, h); ok(!r.ok && JSON.stringify(r.miss) === JSON.stringify(miss), why + ': «' + q + '» heard «' + h + '» -> ' + (r.ok ? 'PASS (should fail)' : 'fail miss=' + JSON.stringify(r.miss)) + ' expected miss ' + JSON.stringify(miss)); };
const Q = 'ഇതിൽ വരയുള്ള ഭാഗമാണ് _______?';
P(Q, 'ഇതിൽ വരെയുള്ള ഭാഗമാണ്', 'Anwar live case (െ inserted)');
P(Q, 'ഇതിൽ വരയുള്ള ഭാഗമാണ്?', 'exact');
P('ഇത് എന്ത് ആണ്?', 'ഇത് എന്തു ആണ്', 'trailing ് / ു');
P('ഇത് എന്തു ആണ്?', 'ഇത് എന്ത് ആണ്', 'trailing ു / ്');
P('കണ്ടൻസർ എവിടെയാണ്?', 'കണ്ടൻസർ എവിടെ ആണ്', 'STT split a word in two');
P('കണ്ടൻസർ എവിടെയാണ്?', 'കണ്ടൻ സർ എവിടെയാണ്', 'STT split a compound');
P(Q, 'ഇതിൽ വര ഉള്ള ഭാഗമാണ്', 'STT split വരയുള്ള');
P(Q, 'ഇതിൽവരെയുള്ള ഭാഗമാണ്', 'STT joined two words');
P('ഇത് ഏത് ഭാഗമാണ്?', 'ഇത് ഏത് ഭാഗം ആണ്', 'STT split ഭാഗമാണ്');
F(Q, 'ഇതിൽ വര ഉണ്ട് ഭാഗമാണ്', [1], 'split halves that are not the word');
F('കണ്ടൻസർ എവിടെയാണ്?', 'കണ്ടൻസർ എവിടെ പോയി', [1], 'split with a different second half');
P(Q, 'ഇതിൽ വരയുള്ള ഭാഗമാണ്', 'chillu / spacing');
P('ഡയോഡിന്റെ ആനോഡ് ഏതാണ്?', 'ഡയോഡിന്റെ ആനോഡ് ഏതാണു', 'trailing ്');
P('റെസിസ്റ്ററിന്റെ വില എത്രയാണ്?', 'റെസിസ്റ്ററിന്റെ വില എത്രയാണു', 'trailing');
P('ഇതിൽ കാണുന്ന ഭാഗം ഏതാണ്?', 'ഇതില് കാണുന്ന ഭാഗം ഏതാണ്', 'trailing ൽ');
F(Q, 'ഇതിൽ വരച്ച ഭാഗമാണ്', [1], 'different word');
F(Q, 'ഇതിൽ ഭാഗമാണ്', [1], 'skipped word');
F(Q, 'ഇതിൽ വരെയുള്ള', [2], 'last word skipped');
F('ഇത് എന്ത് ആണ്?', 'ഇത് എങ്ങനെ ആണ്', [1], 'different question word');
F('കറുത്ത കേബിൾ ഏതാണ്?', 'ചുവന്ന കേബിൾ ഏതാണ്', [0], 'different colour word');
F('പവർ സപ്ലൈ ഓൺ ചെയ്യുക', 'പവർ സപ്ലൈ ഓഫ് ചെയ്യുക', [2], 'on vs off (short Latin-origin words)');
// different short words with same consonants must not pass
ok(!Z.same('കട', 'കാട'), 'short word vowel change കട/കാട stays different');
ok(!Z.same('എന്ത്', 'എന്ന്'), 'different consonant എന്ത്/എന്ന് stays different');
ok(!Z.same('പവർ', 'പേര്'), 'പവർ/പേര് stays different');
ok(!Z.same('വരയുള്ള', 'വരച്ചുള്ള'), 'different consonant inside വരയുള്ള/വരച്ചുള്ള');
ok(Z.same('വരയുള്ള', 'വരെയുള്ള'), 'same(): വരയുള്ള ~ വരെയുള്ള');
ok(Z.same('എന്ത്', 'എന്തു'), 'same(): എന്ത് ~ എന്തു');

// ======================= v1.3.1 =======================
const S = (a, b, why) => ok(Z.same(Z.norm(a), Z.norm(b)), why + ': ' + a + ' ~ ' + b);
const N = (a, b, why) => ok(!Z.same(Z.norm(a), Z.norm(b)), why + ': ' + a + ' !~ ' + b);
P('ഈ കാണുന്നത് എന്ത് കംപോണന്റ് ആണ്?', 'ഈ കാണുന്നത് എന്ത് കമ്പോണന്റാണ്', 'Anwar live screenshot case (ംപ + ആണ് joined = മ്പാണ്)');
P('ഈ കാണുന്നത് എന്ത് കംപോണന്റ് ആണ്?', 'ഈ കാണുന്നത് എന്ത് കംപോണന്റ് ആണ്', 'screenshot question exact');
S('കംപോണന്റ്', 'കമ്പോണന്റ്', 'anusvara labial');
S('സംതോഷം', 'സന്തോഷം', 'anusvara dental');
S('പംകജ്', 'പങ്കജ്', 'anusvara velar');
S('സംഖ്യ', 'സങ്ഖ്യ', 'anusvara velar ഖ');
S('സംജയ്', 'സഞ്ജയ്', 'anusvara palatal');
S('കംടകം', 'കണ്ടകം', 'anusvara retroflex');
S('അംബിക', 'അമ്പിക', 'anusvara + ബ');
S('കംപോണന്റ്', 'കമ്പോണന്റ്', 'again');
P('സംതോഷം ഉണ്ടോ?', 'സന്തോഷം ഉണ്ടോ', 'anusvara in a sentence');
S('കപ്പാസിറ്റർ', 'capacitor', 'Malayalam-written English heard in English');
S('ഡയോഡ്', 'diode', 'diode');
S('വോൾട്ടേജ്', 'voltage', 'voltage');
S('ബാറ്ററി', 'battery', 'battery');
S('ഐസി', 'ic', 'acronym ic'); S('എസി', 'ac', 'acronym ac'); S('ഡിസി', 'dc', 'acronym dc');
P('കപ്പാസിറ്റർ ഏതാണ്?', 'capacitor ഏതാണ്', 'sentence with English heard word');
P('ഡയോഡ് വോൾട്ടേജ് എത്ര?', 'diode voltage എത്ര', 'two English heard words');
N('ഡയോഡ്', 'audio', 'diode is not audio'); N('ഡയോഡ്', 'data', 'diode is not data');
N('ചിപ്പ്', 'usb', 'chip is not usb'); N('കറന്റ്', 'ground', 'current is not ground');
N('റെസിസ്റ്റർ', 'transistor', 'resistor is not transistor'); N('കപ്പാസിറ്റർ', 'resistor', 'capacitor is not resistor');
N('ഐസി', 'ac', 'ic is not ac');
S('𝗡𝗲𝘁𝘄𝗼𝗿𝗸', 'network', 'Unicode bold letters');
P('𝗡𝗲𝘁𝘄𝗼𝗿𝗸 ഏത്?', 'network ഏത്', 'Unicode bold in the question');
P('𝗡𝗲𝘁𝘄𝗼𝗿𝗸 ഏത്?', 'നെറ്റ്‌വർക്ക് ഏത്', 'Unicode bold heard in Malayalam letters');
// STT consonant / geminate slips in longer words
P('കണക്ടർ ഏതാണ്?', 'കനക്ടർ ഏതാണ്', 'ണ / ന');
P('വോൾട്ടേജ് എത്രയാണ്?', 'വോല്ട്ടേജ് എത്രയാണ്', 'ള / ല');
P('ചാർജർ ഏതാണ്?', 'ചാർജ്ജർ ഏതാണ്', 'geminate');
P('ബാറ്ററി എവിടെ?', 'ബട്ടറി എവിടെ', 'റ്റ / ട്ട');
P('റെസിസ്റ്റർ ഏതാണ്?', 'രെസിസ്ടർ ഏതാണ്', 'റ / ര and geminate');
P('മൊബൈൽ ഫോൺ ഏത്?', 'മോബൈൽ ഫോൺ ഏത്', 'vowel marks');
// still strict: wrong words, skipped words, short words
F('ഇതിൽ വരയുള്ള ഭാഗമാണ്', 'ഇതിൽ വരച്ച ഭാഗമാണ്', [1], 'different word');
F('ഡയോഡ് എവിടെയാണ്', 'ഡയോഡ് എവിടെ', [1], 'skipped word');
F('ഈ കാണുന്നത് എന്ത് കംപോണന്റ് ആണ്?', 'ഈ കാണുന്നത് കമ്പോണന്റാണ്', [2], 'skipped എന്ത്');
F('ഈ കാണുന്നത് എന്ത് കംപോണന്റ് ആണ്?', 'ഈ കാണുന്നത് എന്ത് റെസിസ്റ്ററാണ്', [3, 4], 'different component');
F('കണക്ടർ ഏതാണ്?', 'കപ്പാസിറ്റർ ഏതാണ്', [0], 'different word');
F('ബാറ്ററി എവിടെ?', 'ബട്ടൺ എവിടെ', [0], 'battery is not button');
F('ചാർജർ ഏതാണ്?', 'ചാർട്ട് ഏതാണ്', [0], 'charger is not chart');
F('ഇത് പവർ ആണ്', 'ഇത് പേര് ആണ്', [1], 'short words stay strict (പവർ / പേര്)');
N('കണ്ണ്', 'കന്ന്', 'short words stay strict (ണ / ന)');
N('കലം', 'കളം', 'short words stay strict (ല / ള)');
N('പണം', 'പനം', 'short words stay strict');

// ======================= v1.3.2 live streaming recognition =======================
const fs = require('fs'), vm = require('vm'), path = require('path');
function load(mock) {
  const ctx = { console, setTimeout, clearTimeout, localStorage: { getItem: () => (mock ? '1' : null) } }; ctx.window = ctx;
  class FakeSR { constructor() { FakeSR.last = this; this.log = []; } start() { this.log.push('start'); } stop() { this.log.push('stop'); } abort() { this.log.push('abort'); } }
  if (!mock) ctx.webkitSpeechRecognition = FakeSR; ctx.FakeSR = FakeSR; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../treasure/speech.js'), 'utf8'), ctx); return { Z: ctx.ZSpeech, SR: FakeSR };
}
const seg = (alts, fin) => { const a = alts.map(x => ({ transcript: x })); a.isFinal = !!fin; return a; };
const emit = (SR, results) => SR.last.onresult({ results });
const wait = ms => new Promise(r => setTimeout(r, ms));
const settle = p => { const o = { s: 'pending' }; p.then(v => { o.s = 'res'; o.v = v; }, e => { o.s = 'rej'; o.e = e; }); return o; };
(async () => {
  const Q = 'ഇത് എന്ത് ആണ്';
  // interim text is shown, the session stays open (no silence timer) until the whole question is heard
  let L = load(false), live = [], p = L.Z.listen('ml-IN', { onInterim: (t, a) => live.push(t), isMatch: a => L.Z.checkReading(Q, a).ok }), o = settle(p);
  ok(L.SR.last.interimResults === true && L.SR.last.continuous === true, 'recognizer: interimResults + continuous');
  emit(L.SR, [seg(['ഇത്'])]); await wait(1500); emit(L.SR, [seg(['ഇത്', 'ഇതു']), seg(['എന്ത്'])]);
  await wait(10); ok(o.s === 'pending' && live.length === 2 && live[1] === 'ഇത് എന്ത്', 'interim: live text «' + live[1] + '», still listening after a 1.5 s pause (no silence cut)');
  ok(L.SR.last.log.indexOf('abort') < 0, 'interim not matching: mic stays on');
  emit(L.SR, [seg(['ഇത്'], true), seg(['എന്ത്'], true), seg(['ആണ്'])]); await wait(10);
  ok(o.s === 'res' && o.v.alts[0] === 'ഇത് എന്ത് ആണ്' && L.SR.last.log.indexOf('abort') >= 0 && !L.Z.listening(), 'isMatch on an INTERIM result: resolved at once and the mic is aborted');
  // finish(): final arrives -> immediate
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); emit(L.SR, [seg(['ഇത് എന്ത്'])]);
  let t0 = Date.now(); ok(L.Z.finish() === true && L.SR.last.log.indexOf('stop') >= 0, 'finish() calls recognizer.stop()'); await wait(50); emit(L.SR, [seg(['ഇത് എന്ത് ആണ്'], true)]); await wait(10);
  ok(o.s === 'res' && Date.now() - t0 < 300 && o.v.alts[0] === 'ഇത് എന്ത് ആണ്', 'finish(): final result within 600 ms resolves at once with the final text');
  // finish(): onend -> immediate
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); emit(L.SR, [seg(['ഇത്'])]); L.Z.finish(); L.SR.last.onend(); await wait(10);
  ok(o.s === 'res' && o.v.alts[0] === 'ഇത്', 'finish(): onend resolves with the latest interim text');
  // finish(): nothing from Chrome -> resolves at ~600 ms with the latest text and aborts
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); emit(L.SR, [seg(['ഇത്', 'ഇതു'])]); t0 = Date.now(); L.Z.finish(); await wait(300);
  ok(o.s === 'pending', 'finish(): waits for Chrome (not before 600 ms)'); await wait(450); const dt = Date.now() - t0;
  ok(o.s === 'res' && dt >= 550 && dt < 1000 && o.v.alts[0] === 'ഇത്' && L.SR.last.log.indexOf('abort') >= 0, 'finish(): at 600 ms resolves with the latest alternatives and aborts (' + dt + ' ms)');
  // finish(): nothing heard
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); L.Z.finish(); await wait(750);
  ok(o.s === 'rej' && o.e.code === 'no-speech', 'finish(): nothing heard -> no-speech');
  // natural end after speech: resolves, not no-speech; end without speech: no-speech
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); emit(L.SR, [seg(['ഇത് എന്ത്'])]); L.SR.last.onend(); await wait(10);
  ok(o.s === 'res' && o.v.alts[0] === 'ഇത് എന്ത്', 'onend after speech was heard: resolves with it');
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); L.SR.last.onend(); await wait(10); ok(o.s === 'rej' && o.e.code === 'no-speech', 'onend without any speech: no-speech');
  L = load(false); p = L.Z.listen('ml-IN', {}); o = settle(p); L.Z.stop(); await wait(10); ok(o.s === 'rej' && o.e.code === 'stopped' && L.SR.last.log.indexOf('abort') >= 0, 'stop() still cancels (stopped)');
  // clean accumulation: duplicates, cumulative text, alternatives of the latest result
  ok(JSON.stringify(L.Z.collect([seg(['ഇത് എന്ത്']), seg(['ഇത് എന്ത്'])], 5)) === JSON.stringify(['ഇത് എന്ത്']), 'accumulate: Android duplicate segment is not doubled');
  ok(L.Z.collect([seg(['ഇത്']), seg(['ഇത് എന്ത്'])], 5)[0] === 'ഇത് എന്ത്', 'accumulate: cumulative segment is not doubled');
  ok(JSON.stringify(L.Z.collect([seg(['ഇത്'], true), seg(['എന്ത്', 'എന്തു', 'എന്ത്'])], 5)) === JSON.stringify(['ഇത് എന്ത്', 'ഇത് എന്തു']), 'accumulate: final + latest alternatives, no repeats');
  ok(L.Z.collect([seg(['a'], true), seg(['b'], true), seg(['c', 'd', 'e', 'f', 'g', 'h'])], 3).length === 3, 'accumulate: at most maxAlternatives variants');
  // test microphone: say() resolves at once; interim() feeds onInterim + isMatch; finish() uses the saved interim
  L = load(true); let li = []; p = L.Z.listen('ml-IN', { onInterim: t => li.push(t), isMatch: a => L.Z.checkReading(Q, a).ok }); o = settle(p);
  ok(L.Z.waiting() === 'ml-IN' && L.Z.interim('ഇത്') === true, 'mock: waiting + interim()'); await wait(5); ok(o.s === 'pending' && li[0] === 'ഇത്', 'mock interim shows live text');
  L.Z.interim('ഇത് എന്ത് ആണ്'); await wait(5); ok(o.s === 'res' && !L.Z.listening(), 'mock interim that matches: auto-resolved');
  L = load(true); p = L.Z.listen('ml-IN', {}); o = settle(p); L.Z.interim('ഇത് എന്ത്'); L.Z.finish(); await wait(5); ok(o.s === 'res' && o.v.alts[0] === 'ഇത് എന്ത്', 'mock finish(): uses the latest interim text');
  L = load(true); p = L.Z.listen('ml-IN', {}); o = settle(p); L.Z.finish(); await wait(5); ok(o.s === 'rej' && o.e.code === 'no-speech', 'mock finish() with nothing heard: no-speech');
  L = load(true); p = L.Z.listen('ml-IN', {}); o = settle(p); ok(L.Z.say('ഇത് എന്ത്') === true, 'mock say()'); await wait(5); ok(o.s === 'res' && o.v.alts[0] === 'ഇത് എന്ത്', 'mock say() resolves at once');
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();

