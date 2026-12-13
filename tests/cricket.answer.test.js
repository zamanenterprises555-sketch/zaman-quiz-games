// node tests/cricket.answer.test.js : Cricket Quiz lenient typed answer checker + question idea checker (cricket/canswer.js). 100% offline, nothing is read or written online.
const A = require('./_answer_load.js'); // treasure/answer.js (read only): step 1 of the Cricket checker
global.window = global; global.ZAnswer = A; global.ZSpeech = require('./_speech_load.js'); // treasure/speech.js (read only): the English <-> Malayalam sound helpers
const C = require('../cricket/canswer.js');
let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL ' + m); } };
const mk = (right, wrongs) => { const o = [right].concat(wrongs); return { q: 'x', o: o, a: 0 }; };
const W = ['ബ്ലൂടൂത്ത്', 'വൈഫൈ', 'ക്യാമറ']; // some other (wrong) options
// P: typed is accepted by BOTH the lenient layer alone and the full judge. F: refused by both.
const P = (typed, right, wrongs) => { const q = mk(right, wrongs || W); ok(C.lenient(typed, q) && C.judge(typed, q), 'should PASS: «' + typed + '» for «' + right + '»'); };
const F = (typed, right, wrongs) => { const q = mk(right, wrongs || W); ok(!C.lenient(typed, q) && !C.judge(typed, q), 'should FAIL: «' + typed + '» for «' + right + '»'); };
// ---- vowel sign slips ി/ീ ു/ൂ െ/േ ൊ/ോ
[['ബാറ്ററി', 'ബാറ്ററീ'], ['ബാറ്ററീ', 'ബാറ്ററി'], ['ചൂട്', 'ചുട്'], ['ചുട്', 'ചൂട്'], ['കേബിൾ', 'കെബിൾ'], ['കെബിൾ', 'കേബിൾ'], ['ഫോൺ', 'ഫൊൺ'], ['ഫൊൺ', 'ഫോൺ'], ['കോയിൽ', 'കൊയിൽ'], ['ബൂട്ട്', 'ബുട്ട്'], ['സെൻസർ', 'സേൻസർ'], ['സർക്യൂട്ട്', 'സർക്യുട്ട്'], ['ഡിസ്പ്ലേ', 'ഡിസ്പ്ലെ'], ['ഡിസ്പ്ലേ', 'ഡിസ്പ്ലൈ']].forEach(x => P(x[1], x[0]));
// ---- missing / extra chandrakkala (്) and anusvara (ം)
[['ചാർജ്', 'ചാർജ'], ['ചാർജ', 'ചാർജ്'], ['ഗ്രൗണ്ട്', 'ഗ്രൗണ്ട'], ['ഗ്രൗണ്ട്', 'ഗ്രൗണട്'], ['പ്രതിരോധം', 'പ്രതിരോധ'], ['പ്രതിരോധ', 'പ്രതിരോധം'], ['അർദ്ധചാലകം', 'അർദ്ധചാലക'], ['ഊർജ്ജം', 'ഊർജ്ജ'], ['ആറ്റം', 'ആറ്റ'], ['ലോഹം', 'ലോഹ'], ['സ്മാർട്ട്', 'സ്മാർട്'], ['കറന്റ്', 'കറന്റ']].forEach(x => P(x[1], x[0]));
// ---- chillu slips ൻ/ന്, ർ/ര്, ൽ/ല്, ൺ/ണ്, ൾ/ള്
[['സിഗ്നൽ', 'സിഗ്നല്'], ['സിഗ്നൽ', 'സിഗ്നൽ'], ['കപ്പാസിറ്റർ', 'കപ്പാസിറ്റര്'], ['കപ്പാസിറ്റർ', 'കപ്പാസിറ്റർ'], ['ഫോൺ', 'ഫോണ്'], ['ഫോൺ', 'ഫോൻ'], ['കോയിൽ', 'കോയില്'], ['സെൻസർ', 'സെന്സര്'], ['സെൻസർ', 'സെന്\u200Dസര്\u200D'], ['റെസിസ്റ്റർ', 'റെസിസ്റ്റര്'], ['മോട്ടോർ', 'മോട്ടോര്'], ['ചാലകം', 'ചാലകം'], ['തൊഴിൽ', 'തൊഴില്'], ['കുട്ടികൾ', 'കുട്ടികള്'], ['ഇൻപുട്ട്', 'ഇന്പുട്ട്']].forEach(x => P(x[1], x[0]));
// ---- short Malayalam words (2-3 letters) with sign slips
[['നീല', 'നില'], ['തീ', 'തി'], ['പുക', 'പൂക'], ['മരം', 'മര'], ['കല്ല്', 'കല്'], ['ചെവി', 'ചെവീ'], ['പൂ', 'പു'], ['കണ്ണ്', 'കണ്'], ['വായു', 'വായൂ'], ['ഗോൾ', 'ഗൊൾ'], ['ചൂട്', 'ചൂടു']].forEach(x => P(x[1], x[0], ['വെള്ളം', 'ചുവപ്പ്', 'മണ്ണ്']));
// ---- punctuation, symbols, spacing, joined / split words
[['Wi-Fi', 'wifi'], ['Wi-Fi', 'wi fi'], ['Wi-Fi', 'WIFI.'], ['Wi-Fi', 'wi_fi'], ['Wi-Fi', 'Wi–Fi'], ['AC/DC', 'ac dc'], ['AC/DC', 'ACDC'], ['AC/DC', 'ac-dc'], ['Real Time Clock (RTC)', 'real time clock.'], ['Real Time Clock (RTC)', 'rtc.'], ['Real Time Clock (RTC)', 'realtimeclock'], ['Real Time Clock (RTC)', '(rtc)'],
 ['സ്മാർട്ട് ഫോൺ', 'സ്മാർട്ട്ഫോൺ'], ['സ്മാർട്ട്ഫോൺ', 'സ്മാർട്ട് ഫോൺ'], ['സ്മാർട്ട് ഫോൺ', 'സ്മാർട്ട്, ഫോൺ.'], ['ടച്ച് സ്ക്രീൻ', 'ടച്ച്\u200Cസ്ക്രീൻ'], ['ടച്ച് സ്ക്രീൻ', '"ടച്ച് സ്ക്രീൻ"'], ['ടച്ച് സ്ക്രീൻ', 'ടച്ച്-സ്ക്രീൻ!'], ['ബാറ്ററി ചാർജിംഗ്', 'ബാറ്ററിചാർജിംഗ്'], ['ബാറ്ററി', ' ബാറ്ററി '], ['ബാറ്ററി', 'ബാറ്ററി?'], ['ബാറ്ററി', '(ബാറ്ററി)'], ['ബാറ്ററി', '(ബാറ്ററി'], ['Smart Phone', 'smartphone'], ['Smart Phone', 'Smart-Phone'], ['Smart Phone', 'smart  phone ;']].forEach(x => P(x[1], x[0]));
// ---- (brackets) alternatives
[['Cathode (നെഗറ്റീവ്)', 'cathode'], ['Cathode (നെഗറ്റീവ്)', 'നെഗറ്റിവ്'], ['Cathode (നെഗറ്റീവ്)', 'cathode നെഗറ്റീവ്'], ['Semi Conductor (അർദ്ധചാലകം)', 'അർദ്ധചാലക'], ['Semi Conductor (അർദ്ധചാലകം)', 'semiconductor.'], ['ഹെഡ്ഫോൺ (ഇയർഫോൺ)', 'ഇയർഫൊൺ'], ['ഹെഡ്ഫോൺ (ഇയർഫോൺ)', 'ഹെഡ് ഫോൺ']].forEach(x => P(x[1], x[0]));
// ---- doubled consonant slips
[['കപ്പാസിറ്റർ', 'കപാസിറ്റർ'], ['കപ്പാസിറ്റർ', 'കപ്പാസിറ്ററ്'], ['കപ്പാസിറ്റർ', 'കപാസിറ്റര്'], ['ബൂട്ട്', 'ബൂട്'], ['ബൂട്ട്', 'ബൂട്ടു'], ['ബാറ്ററി', 'ബാററി'], ['ബാറ്ററി', 'ബാറ്റരി'], ['പ്ലഗ്ഗ്', 'പ്ലഗ്'], ['ഫ്ലാഷ്', 'ഫ്ലാഷ്'], ['ചാർജ്ജർ', 'ചാർജർ'], ['മെമ്മറി', 'മെമറി'], ['ഡിസ്ചാർജ്', 'ഡിസ്ചാർജ്ജ്'], ['സ്പീക്കർ', 'സ്പീകർ']].forEach(x => P(x[1], x[0]));
// ---- English words: spacing / case / punctuation slips
[['Gyroscope', 'gyro scope'], ['Gyroscope', 'GYROSCOPE!'], ['Proximity Sensor', 'proximity-sensor'], ['Proximity Sensor', 'proximitysensor']].forEach(x => P(x[1], x[0], ['Accelerometer', 'Magnetometer', 'Barometer']));
// ---- numbers stay strict
P('3.7', '3.7V', ['5.0V', '4.2V', '1.5V']); P('3.70 v', '3.7V', ['5.0V', '4.2V', '1.5V']);
[['5.0', '3.7V'], ['5.0V', '3.7V'], ['3.8', '3.7V'], ['37', '3.7V'], ['3.7 5.0', '3.7V'], ['4.2 വോൾട്ട്', '3.7V'], ['വോൾട്ട്', '3.7V'], ['ബാറ്ററി 5', 'ബാറ്ററി 3']].forEach(x => F(x[0], x[1], ['5.0V', '4.2V', '1.5V']));
P('3.7 വോൾട്ടേജ്', 'വോൾട്ടേജ് 3.7', ['വോൾട്ടേജ് 5.0', 'വോൾട്ടേജ് 4.2']); F('വോൾട്ടേജ് 5.0', 'വോൾട്ടേജ് 3.7', ['വോൾട്ടേജ് 5.0', 'വോൾട്ടേജ് 4.2']);
P('1000', '1,000', ['1,500', '2,000']); F('1500', '1,000', ['1,500', '2,000']);
// ---- anti-cheat: wrong option typed, gibberish, empty, too short, missing words, ties
['ബ്ലൂടൂത്ത്', 'ബ്ലൂടൂത്', 'ബ്ലൂടൂത്ത്.', 'വൈഫൈ', 'വൈഫൈ.', 'ക്യാമറ', 'ക്യാമറാ', 'Bluetooth'].forEach(t => F(t, 'ബാറ്ററി'));
['qwerty', 'asdf', 'zzzz', 'xyz xyz', 'ഹ്ഹ്ഹ്', 'അഅഅഅ', 'ക്ക', 'ഒരു ഉത്തരം', '???', '...', '-', '', '   ', '\n', null, undefined, 'ബ', 'ബ്', 'a', '൧', ',', 'ബാറ്ററിയും മോട്ടോറും ഡിസ്പ്ലേയും'].forEach(t => F(t, 'ബാറ്ററി'));
['Wi', 'Fi', 'wifi bluetooth'].forEach(t => F(t, 'Wi-Fi Direct', ['Bluetooth', 'NFC', 'GPS']));       // every typed word must be used / no extra words
F('ചാർജ്', 'ചാർജിംഗ് ഐസി', ['ഡിസ്പ്ലേ', 'ബാറ്ററി', 'ക്യാമറ']);                                       // half of the answer is not enough
F('നിലാ', 'നില', ['നീലാ', 'നാല', 'നൂല']); F('നീലാ', 'നില', ['നീലാ', 'നാല', 'നൂല്']);               // ties with a wrong option: refused
F('മൂന്ന്', 'ഒന്ന്', ['രണ്ട്', 'മൂന്ന്', 'നാല്']); F('രണ്ട്', 'ഒന്ന്', ['രണ്ട്', 'മൂന്ന്', 'നാല്']);   // typing a wrong option, however well
F('ആനോഡ്', 'കാഥോഡ്', ['ആനോഡ്', 'ഡയോഡ്', 'ട്രാൻസിസ്റ്റർ']); F('ആനോഡ', 'കാഥോഡ്', ['ആനോഡ്', 'ഡയോഡ്', 'ട്രാൻസിസ്റ്റർ']);
F('കപ്പാസിറ്റർ', 'റെസിസ്റ്റർ', ['കപ്പാസിറ്റർ', 'ഡയോഡ്', 'ട്രാൻസിസ്റ്റർ']); F('കപാസിറ്റര്', 'റെസിസ്റ്റർ', ['കപ്പാസിറ്റർ', 'ഡയോഡ്', 'ട്രാൻസിസ്റ്റർ']);
// right answer that is a single letter: that one letter is allowed
P('A', 'A', ['B', 'C', 'D']); F('B', 'A', ['B', 'C', 'D']); P('a.', 'A', ['B', 'C', 'D']);
// ---- full judge: the normal checker still decides first (English <-> Malayalam sound etc. keep working)
[['Capacitor', 'കപ്പാസിറ്റർ'], ['kapasitor', 'കപ്പാസിറ്റർ'], ['നെഗറ്റീവ്', 'negative'], ['3.7 വോൾട്ട്', '3.7V']].forEach(x => { const q = mk(x[1], x[1] === '3.7V' ? ['5.0V', '4.2V', '1.5V'] : W); ok(C.judge(x[0], q) === true && A.judge(x[0], q) === true, 'step 1 (treasure checker unchanged): «' + x[0] + '» for «' + x[1] + '»'); });
ok(C.judge('ബാറ്ററീ', mk('ബാറ്ററി', W)) === true, 'full judge: a vowel sign slip is accepted');
ok(C.judge('x', null) === false && C.judge('x', { o: [], a: 0 }) === false && C.judge('x', { o: ['y'], a: 5 }) === false, 'broken question: false, no crash');
// ---- helpers
ok(C.mlLoose('കപ്പാസിറ്റർ') === C.mlLoose('കപാസിറ്റര്') && C.mlSkel('സ്മാർട്ട് ഫോൺ') === C.mlSkel('സ്മാർട്ട്ഫോൺ') && C.mlSkel('ഫോൺ') === C.mlSkel('ഫൊണ്'), 'mlLoose / mlSkel give the same text for sign / chillu / spacing slips');
ok(C.clean('A,b. c-d/e:f;(g)[h]\'i"j!k?l+m%n&o*p=q~r\u200B\u200C s') === 'a b c d e f g h i j k l m n o p q r s', 'clean(): punctuation, symbols and zero-width characters are gone, one space between words');
ok(C.numsEqual('3.7V', '3.70') && !C.numsEqual('3.7', '5.0') && !C.numsEqual('3.7', '3.7 5'), 'numsEqual: numeric value, never another number');
// ---- the live questions: every right answer typed with slips is accepted, every wrong option typed is refused (read-only snapshot)
const fs = require('fs'), path = require('path');
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/live-rallyq-snapshot.json'), 'utf8'));
let qs = [], wrongAcc = 0, rightRef = 0, tot = 0;
(function walk(o) { if (!o || typeof o !== 'object') return; if (Array.isArray(o.o) && o.o.length === 4 && typeof o.a === 'number') { qs.push(o); return; } Object.keys(o).forEach(k => walk(o[k])); })(snap);
qs.forEach(q => { tot++; q.o.forEach((o, i) => { if (i === q.a) { if (!C.judge(o, q)) rightRef++; } else if (C.judge(o, q) && !(A.judge(o, q))) wrongAcc++; }); });
ok(qs.length > 0, 'live snapshot has questions (' + qs.length + ')');
ok(wrongAcc === 0, 'no wrong option of any live question is accepted by the Cricket layer (anti-cheat), count ' + wrongAcc);
ok(rightRef === 0, 'every right answer typed exactly is accepted (' + rightRef + ' refused)');
// slips on every right answer: Malayalam long/short vowel + chandrakkala slips must be accepted unless they collide with a wrong option
let slipOk = 0, slipAll = 0, slipBad = [];
qs.forEach(q => { const r = String(q.o[q.a]); if (!/[\u0D0D-\u0D7F]/.test(r)) return; const t = r.replace(/\u0D40/g, '\u0D3F').replace(/\u0D42/g, '\u0D41').replace(/\u0D47/g, '\u0D46').replace(/\u0D4B/g, '\u0D4A').replace(/[,.()]/g, ''); if (t === r) return; slipAll++; if (C.judge(t, q)) slipOk++; else slipBad.push(r + ' <- ' + t); });
ok(slipAll === 0 || slipOk / slipAll >= 0.9, 'vowel-length slips of live right answers accepted: ' + slipOk + '/' + slipAll + (slipBad.length ? ' e.g. ' + slipBad.slice(0, 3).join(' ; ') : ''));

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
