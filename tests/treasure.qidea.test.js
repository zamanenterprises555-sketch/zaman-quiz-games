// node tests/treasure.qidea.test.js : Treasure Hunt QUESTION IDEA checker (treasure/qidea.js, window.ZTreasureQ.judgeQuestion). 100% offline, nothing is read or written online.
// For players without a working microphone: they type the idea of the question. The same cases as the Cricket idea checker + the live questions (read-only snapshot).
const A = require('./_answer_load.js'); // treasure/answer.js (read only): ZAnswer.CANON
global.window = global; global.ZAnswer = A; global.ZSpeech = require('./_speech_load.js'); // treasure/speech.js (read only): the English <-> Malayalam sound helpers
const C = require('../treasure/qidea.js');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
ok(C === window.ZTreasureQ && typeof C.judgeQuestion === 'function', 'treasure/qidea.js exposes window.ZTreasureQ.judgeQuestion (and does not touch window.ZCricketAnswer)');
const fs = require('fs'), path = require('path');
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/live-rallyq-snapshot.json'), 'utf8'));
let qs = [];
(function walk(o) { if (!o || typeof o !== 'object') return; if (Array.isArray(o.o) && o.o.length === 4 && typeof o.a === 'number') { qs.push(o); return; } Object.keys(o).forEach(k => walk(o[k])); })(snap);
ok(qs.length > 0, 'live snapshot has questions (' + qs.length + ')');
// ======================= v2.2.0: judgeQuestion = the IDEA of the question is enough =======================
const mq = (qq, right, wrongs) => ({ q: qq, o: [right].concat(wrongs || ['ഒന്നാമത്തെ തെറ്റ്', 'രണ്ടാമത്തെ തെറ്റ്', 'മൂന്നാമത്തെ തെറ്റ്']), a: 0 });
const QP = (typed, qq, right, wrongs) => ok(C.judgeQuestion(typed, mq(qq, right, wrongs)) === true, 'question idea should PASS: «' + typed + '» for «' + qq + '»');
const QF = (typed, qq, right, wrongs) => ok(C.judgeQuestion(typed, mq(qq, right, wrongs)) === false, 'question idea should FAIL: «' + typed + '» for «' + qq + '»');
const cond = 'ചാലകം എന്ന് പറഞ്ഞാൽ എന്താണ്?', condA = 'കറണ്ടിനെ പൂർണമായും കടത്തിവിടുന്നത്';
const nonpol = 'നോൺ പോളറൈസ്ഡ് കപ്പാസിറ്റർ എന്നതുകൊണ്ട് എന്താണ് ഉദ്ദേശിക്കുന്നത് ?', nonpolA = 'പോസിറ്റീവ് നെഗറ്റീവ് ഇല്ലാത്തത്';
const capq = 'കപ്പാസിറ്റർ ചാർജ് ചെയ്യുന്നത് എങ്ങനെ?', capA = 'ഇലക്ട്രോൺ ശേഖരിച്ച്';
// -- the whole question, with sign / punctuation / spacing slips
[cond, 'ചാലകം എന്ന് പറഞ്ഞാൽ എന്താണ്', 'ചാലകം എന്ന് പറഞ്ഞാല് എന്താണ്?', 'ചാലകം, എന്ന് പറഞ്ഞാൽ എന്താണ് ...', 'ചാലകം എന്നു പറഞ്ഞാൽ എന്താണു', 'ചാലകം   എന്ന്   പറഞ്ഞാൽ!'].forEach(t => QP(t, cond, condA));
[nonpol, 'നോൺ പോളറൈസ്ഡ് കപ്പാസിറ്റർ എന്നതുകൊണ്ട് എന്താണ് ഉദ്ദേശിക്കുന്നത്', 'നോണ് പോളറൈസ്ഡ് കപ്പാസിറ്റര് എന്നത് കൊണ്ട് എന്താണ്'].forEach(t => QP(t, nonpol, nonpolA));
// -- short paraphrase = the core idea only
['ചാലകം', 'ചാലകം എന്താണ്', 'എന്താണ് ചാലകം', 'ചാലകം എന്നാൽ', 'ചാലകം ഏതാണ്?'].forEach(t => QP(t, cond, condA));
['നോൺ പോളറൈസ്ഡ് കപ്പാസിറ്റർ', 'പോളറൈസ്ഡ് കപ്പാസിറ്റർ', 'കപ്പാസിറ്റർ നോൺ പോളറൈസ്ഡ്', 'non polarized capacitor', 'നോൺ പോളറൈസ്ഡ്'].forEach(t => QP(t, nonpol, nonpolA));
['കപ്പാസിറ്റർ ചാർജ്', 'ചാർജ് ആകുന്നത്', 'കപ്പാസിറ്റർ എങ്ങനെ', 'capacitor charge'].forEach(t => QP(t, capq, capA));
// -- inflected Malayalam forms (suffix stemming)
['കപ്പാസിറ്ററിന്റെ ചാർജിംഗ്', 'കപ്പാസിറ്ററിൽ ചാർജ്', 'ചാർജിംഗിൽ', 'കപ്പാസിറ്ററിന്റെ'].forEach(t => QP(t, capq, capA));
QP('സെൻസറിന്റെ ഉപയോഗം', 'മൊബൈൽ സെൻസർ എന്തിന് ഉപയോഗിക്കുന്നു', 'ദിശ അറിയാൻ'); QP('സെൻസറിന്റെ', 'സെൻസർ എന്നത് എന്ത്', 'ദിശ അറിയാൻ');
QP('ബൂട്ടിംഗ് ഫോൺ', 'ഫോൺ ബൂട്ട് ആകാത്തതിന്റെ കാരണം', 'കപ്പാസിറ്റർ'); QP('ബൂട്ട് ആകാത്ത ഫോൺ', 'ഫോൺ ബൂട്ടിംഗ് പ്രശ്നം എന്താണ്', 'കപ്പാസിറ്റർ');
QP('ചാലകങ്ങൾ', 'ചാലകം എന്ന് പറഞ്ഞാൽ എന്താണ്', condA); QP('ചാലകത്തിന്റെ', 'ചാലകം എന്ന് പറഞ്ഞാൽ എന്താണ്', condA);
// -- joined / split words
QP('സ്മാർട്ട്ഫോൺ ബാറ്ററി', 'സ്മാർട്ട് ഫോൺ ബാറ്ററി എത്ര വോൾട്ട്', '3.7'); QP('സ്മാർട്ട് ഫോൺ ബാറ്ററി', 'സ്മാർട്ട്ഫോൺ ബാറ്ററി എത്ര വോൾട്ട്', '3.7'); QP('wifi signal', 'Wi-Fi സിഗ്നൽ എന്താണ്', 'റേഡിയോ തരംഗം'); QP('വൈഫൈ സിഗ്നൽ', 'വൈ ഫൈ സിഗ്നൽ എന്താണ്', 'റേഡിയോ തരംഗം');
// -- English words in the question, English <-> Malayalam sound
['capacitor', 'Capacitor charge', 'കപ്പാസിറ്റർ', 'kapasitor', 'capacitors'].forEach(t => QP(t, 'What is a capacitor used for?', 'Stores charge', ['Cuts power', 'Makes light', 'Gives heat']));
QP('കപ്പാസിറ്റർ ചാർജ്', 'What is capacitor charge?', 'electrons'); QP('LED light', 'What is an LED?', 'ലൈറ്റ് എമിറ്റിംഗ് ഡയോഡ്');
// -- numbers must not contradict
QP('ബാറ്ററി 3.7', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']); QP('ബാറ്ററി വോൾട്ടേജ് 3.70', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']); QP('ബാറ്ററി വോൾട്ടേജ്', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']);
QF('ബാറ്ററി 5.0', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']); QF('ബാറ്ററി വോൾട്ടേജ് 5', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']); QF('3.7 5.0 ബാറ്ററി', 'ബാറ്ററിയുടെ വോൾട്ടേജ് 3.7 ആണോ', 'അതെ', ['അല്ല']);
// -- NEGATIVE: empty, tiny, gibberish, only question words, unrelated question, another topic
['', '   ', '\n', null, undefined, 'ab', '?', 'ചാ', '...'].forEach(t => QF(t, cond, condA));
['qwerty', 'asdfgh', 'zzzz xxxx', 'ഹ്ഹ്ഹ്ഹ്', 'അഅഅഅ', 'ഒരു ചോദ്യം', 'എന്താണ് എങ്ങനെ', 'what is the', 'ആണ് ഒരു ഈ'].forEach(t => QF(t, cond, condA));
['ക്യാമറ എങ്ങനെ പ്രവർത്തിക്കുന്നു', 'ബാറ്ററി എത്ര വോൾട്ട്', 'ഡിസ്പ്ലേ എന്താണ്', 'what is a camera', 'റെസിസ്റ്റർ'].forEach(t => QF(t, cond, condA));
['ചാലകം ചാലകം'].forEach(t => QP(t, cond, condA));
QF('കപ്പാസിറ്റർ', nonpol, nonpolA); QF('നോൺ', nonpol, nonpolA); QF('ചാർജ്', 'സെൻസർ ഡാറ്റ ചാർജ് ബാറ്ററി ഫോൺ ഡിസ്പ്ലേ പ്രശ്നം', 'x'); // 6+ key words need 3, 3-5 need 2
QF('ഡിസ്പ്ലേ പ്രശ്നം', 'സെൻസർ ഡാറ്റ ചാർജ് ബാറ്ററി ഫോൺ ഡിസ്പ്ലേ പ്രശ്നം', 'x'); QP('ഡിസ്പ്ലേ പ്രശ്നം ഫോൺ', 'സെൻസർ ഡാറ്റ ചാർജ് ബാറ്ററി ഫോൺ ഡിസ്പ്ലേ പ്രശ്നം', 'x');
// -- NEGATIVE: the answer / a wrong option pasted into the question box
QF(condA, cond, condA); QF('കറണ്ടിനെ കടത്തി വിടാത്തത്', cond, condA, ['കറണ്ടിനെ കടത്തി വിടാത്തത്', 'ഭാഗികമായി', 'ഒന്നുമില്ല']); QF(nonpolA, nonpol, nonpolA); QF('SMD Resistor', 'ചിത്രത്തിൽ കാണുന്ന കംപോണൻ്റ് ഏത് ?', 'SMD Resistor', ['SMD Capacitor', 'Coil', 'Diode']);
QF('കറണ്ടിനെ പൂർണമായും കടത്തിവിടുന്നത്', 'കറണ്ടിനെ കടത്തിവിടുന്ന വസ്തു ഏത്', condA); // answer pasted although it shares one word with the question
QF('Af കോയിൽ', 'ഇത് എന്ത് കോയിലാണ്?', 'Array കോയിൽ', ['Af കോയിൽ', 'RF കോയിൽ', 'Boosting കോയിൽ']); QP('കോയിൽ', 'ഇത് എന്ത് കോയിലാണ്?', 'Array കോയിൽ', ['Af കോയിൽ', 'RF കോയിൽ', 'Boosting കോയിൽ']);
QF(condA + ' കറണ്ടിനെ ഭാഗികമായി കടത്തിവിടുന്നത് മുഴുവൻ', cond, condA);
// -- image questions (nothing but «which component»): that component word is the idea
QP('കമ്പോണന്റ്', 'ചിത്രത്തിൽ കാണുന്ന കംപോണൻ്റ് ഏത് ?', 'SMD Resistor'); QP('ഏത് കംപോണന്റ്', 'ചിത്രത്തിൽ കാണുന്ന കംപോണന്‍റ് ഏത് ആണ് ?', 'SMD Resistor'); QF('റെസിസ്റ്റർ', 'ചിത്രത്തിൽ കാണുന്ന കംപോണൻ്റ് ഏത് ?', 'SMD Resistor');
QP('റസിസ്റ്റർ തരം', 'ചിത്രത്തിൽ കാണുന്നത് ഏത് തരം റസിസ്റ്റർ ആണ് ?', 'SMD'); QP('റെസിസ്റ്റർ', 'ചിത്രത്തിൽ കാണുന്നത് ഏത് തരം റസിസ്റ്റർ ആണ് ?', 'SMD');
// -- broken question objects: false, no crash
ok(C.judgeQuestion('ചാലകം', null) === false && C.judgeQuestion('ചാലകം', {}) === false && C.judgeQuestion('ചാലകം', { q: 5 }) === false, 'judgeQuestion with a broken question: false, no crash');
// -- stop words are not key words
ok(C.keywords('ചാലകം എന്ന് പറഞ്ഞാൽ എന്താണ്?').map(k => k.t).join() === 'ചാലകം' && C.keywords('What is the use of a capacitor in a phone?').map(k => k.t).join() === 'capacitor,phone', 'stop words (എന്താണ്, what, is, the, of, in ...) are not key words');
// -- both boxes together (what submitAnswer does): the idea AND the answer
const both = (qt, at, q) => C.judgeQuestion(qt, q) && C.judge(at, q);
const qc = mq(cond, condA, ['കറണ്ടിനെ കടത്തി വിടാത്തത്', 'കറണ്ടിനെ ഭാഗികമായി കടത്തിവിടുന്നത്', 'കറണ്ടിനെ പ്രതിരോധിക്കുന്നത്']);
ok(both('ചാലകം എന്താണ്', 'കറണ്ടിനെ പൂർണ്ണമായും കടത്തി വിടുന്നത്.', qc) === true, 'both boxes right (idea + answer with slips) = runs');
ok(!both('ക്യാമറ എന്താണ്', condA, qc) && !both('ചാലകം', 'കറണ്ടിനെ കടത്തി വിടാത്തത്', qc) && !both('', condA, qc) && !both('ചാലകം', '', qc), 'wrong idea, wrong answer or an empty box = OUT');
// -- live questions (read-only snapshot): paraphrased core idea passes, unrelated / pasted text fails
{
  let core = 0, slip = 0, verb = 0, unrel = 0, pasteR = 0, pasteW = 0, pwTot = 0, bothOk = 0; const N = qs.length;
  qs.forEach((q, i) => {
    const k = C.keywords(q.q).map(x => x.t), n = k.length, need = Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3);
    if (C.judgeQuestion(k.slice(0, need).join(' ') + ' എന്താണ്', q)) core++;
    if (C.judgeQuestion(k.slice(-need).join(' ').replace(/\u0D3F/g, '\u0D40'), q)) slip++;
    if (C.judgeQuestion(q.q, q)) verb++;
    if (C.judgeQuestion(qs[(i + 37) % N].q, q)) unrel++;
    if (C.judgeQuestion(String(q.o[q.a]), q)) pasteR++;
    q.o.forEach((o, j) => { if (j !== q.a) { pwTot++; if (C.judgeQuestion(String(o), q)) pasteW++; } });
    if (C.judgeQuestion(k.slice(0, need).join(' ') + ' എന്താണ്', q) && C.judge(String(q.o[q.a]), q)) bothOk++;
  });
  ok(core === N, 'live questions: the core words (+ എന്താണ്) pass for every question (' + core + '/' + N + ')');
  ok(slip >= N - 2, 'live questions: core words with a sign slip pass (' + slip + '/' + N + ')');
  ok(verb === N, 'live questions: the whole question typed passes (' + verb + '/' + N + ')');
  ok(unrel <= 3, 'live questions: another (unrelated) question is refused (accepted ' + unrel + '/' + N + ')');
  ok(pasteR <= 2 && pasteW <= 2, 'live questions: the right answer / a wrong option pasted into the question box is refused (right ' + pasteR + '/' + N + ', wrong ' + pasteW + '/' + pwTot + ')');
  ok(bothOk === N, 'live questions: idea + exact right answer = runs for every question (' + bothOk + '/' + N + ')');
}

console.log((fails ? fails + ' FAILED of ' : 'ALL PASS: ') + n + ' checks');
process.exit(fails ? 1 : 0);
