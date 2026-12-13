// node tests/cricket.answer.test.js : Cricket Quiz lenient typed answer checker (cricket/canswer.js). 100% offline, nothing is read or written online.
const A = require('./_answer_load.js'); // treasure/answer.js (read only): step 1 of the Cricket checker
global.window = global; global.ZAnswer = A;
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
console.log((fails ? fails + ' FAILED of ' : 'ALL PASS: ') + n + ' checks');
process.exit(fails ? 1 : 0);
