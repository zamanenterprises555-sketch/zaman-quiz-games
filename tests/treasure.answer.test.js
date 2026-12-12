// Typed-answer checker tests (treasure/answer.js). 100% offline. node tests/treasure.answer.test.js
// tests/fixtures/live-rallyq-snapshot.json = a read-only copy of the questions in the live rallyQ/ (taken 2026-12-12); nothing is written anywhere.
const A = require('./_answer_load.js'); const fs = require('fs'); const path = require('path');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m); } return c; };
let pass = 0; const P = (t, a) => { if (ok(A.fit(t, a) > 0, 'should PASS: «' + t + '» for «' + a + '»')) pass++; };
const F = (t, a) => { if (ok(A.fit(t, a) === 0, 'should FAIL: «' + t + '» for «' + a + '»')) pass++; };
// ---- English <-> Malayalam sound, both ways
[['Cathode', 'കാഥോഡ്'], ['Cathode', 'കാതോഡ്'], ['കാഥോഡ്', 'Cathode'], ['Anode', 'ആനോഡ്'], ['ആനോഡ്', 'Anode'], ['Diode', 'ഡയോഡ്'], ['ഡയോഡ്', 'Diode'], ['Resistor', 'റെസിസ്റ്റർ'], ['റെസിസ്റ്റർ', 'Resistor'],
 ['Capacitor', 'കപ്പാസിറ്റർ'], ['കപ്പാസിറ്റർ', 'Capacitor'], ['Negative', 'നെഗറ്റീവ്'], ['നെഗറ്റീവ്', 'negative'], ['Positive', 'പോസിറ്റീവ്'], ['പോസിറ്റീവ്', 'Positive'], ['Voltage', 'വോൾട്ടേജ്'], ['വോൾട്ടേജ്', 'voltage'],
 ['Current', 'കറന്റ്'], ['കറണ്ട്', 'Current'], ['Ground', 'ഗ്രൗണ്ട്'], ['ഗ്രൗണ്ട്', 'Ground'], ['Transistor', 'ട്രാൻസിസ്റ്റർ'], ['coil', 'കോയിൽ'], ['കോയിൽ', 'Coil'], ['Electron', 'ഇലക്ട്രോൺ'], ['ഇലക്ട്രോൺ', 'Electron'], ['Thermistor', 'തെർമിസ്റ്റർ']].forEach(x => P(x[0], x[1]));
// ---- Manglish (English words in Malayalam sound, written with English letters)
[['kapasitor', 'കപ്പാസിറ്റർ'], ['kapasitor', 'Capacitor'], ['resistor', 'റെസിസ്റ്റർ'], ['diyod', 'ഡയോഡ്'], ['kathod', 'Cathode'], ['voltej', 'Voltage']].forEach(x => P(x[0], x[1]));
// ---- Malayalam <-> English word list / synonyms
[['negative', 'നെഗറ്റീവ്'], ['-ve', 'നെഗറ്റീവ്'], ['minus', 'നെഗറ്റീവ്'], ['മൈനസ്', 'negative'], ['positive', 'പോസിറ്റീവ്'], ['+ve', 'പോസിറ്റീവ്'], ['plus', 'പോസിറ്റീവ്'], ['പ്ലസ്', 'Positive'], ['resistance', 'പ്രതിരോധം'], ['പ്രതിരോധം', 'Resistance'],
 ['electricity', 'വൈദ്യുതി'], ['current', 'വൈദ്യുതി'], ['heat', 'താപം'], ['light', 'വെളിച്ചം'], ['sound', 'ശബ്ദം'], ['charging', 'ചാർജിംഗ്'], ['ചാർജിങ്', 'charging'], ['ground', 'ഗ്രൗണ്ട്'], ['gnd', 'Ground'], ['earth', 'Ground'],
 ['yes', 'അതെ'], ['ശരി', 'yes'], ['true', 'അതെ'], ['no', 'അല്ല'], ['തെറ്റ്', 'no'], ['false', 'അല്ല'], ['copper', 'ചെമ്പ്'], ['gold', 'സ്വർണ്ണം'], ['Semi Conductor', 'അർദ്ധചാലകം'], ['conductor', 'ചാലകം'], ['insulator', 'കുചാലകം']].forEach(x => P(x[0], x[1]));
// ---- (brackets) = alternatives
['cathode', 'കാഥോഡ്', 'negative', 'നെഗറ്റീവ്', 'Cathode (നെഗറ്റീവ്)', 'minus', '-ve'].forEach(t => P(t, 'Cathode (നെഗറ്റീവ്)'));
['semiconductor', 'semi conductor', 'അർദ്ധചാലകം', 'Semi Conductor (അർദ്ധചാലകം)'].forEach(t => P(t, 'Semi Conductor (അർദ്ധചാലകം)'));
['led', 'LED', 'light emitting diode', 'LED (Light Emitting Diode)'].forEach(t => P(t, 'LED (Light Emitting Diode)'));
['rtc', 'real time clock'].forEach(t => P(t, 'Real Time Clock (RTC)')); ['ohm', 'ohms', 'ഓം'].forEach(t => P(t, 'Ohm (Ω)')); P('ohm', "ഓംസ് (Ohm's) റേഞ്ചിൽ");
['voltage', 'electro motive force', 'വോൾട്ടേജ്'].forEach(t => P(t, 'Voltage (Electro Motive Force)'));
// ---- numbers and units
[['3.7', '3.7V'], ['3.7V', '3.7'], ['3.7 volt', '3.7V'], ['3.7 വോൾട്ട്', '3.7V'], ['3.7v', '3.7 വോൾട്ട്'], ['3.70', '3.7 V'], ['5', '5 volt'], ['മൂന്ന്', '3'], ['three', '3'], ['3', 'മൂന്ന്'], ['136,137', '136,137'], ['136 137', '136,137']].forEach(x => P(x[0], x[1]));
[['3.7', '5.0'], ['3.7v', '5v'], ['3.7 volt', '3.8V'], ['1', '2'], ['3', '4'], ['136,137', '121,122'], ['4', '3'], ['0 ohm മുതൽ 1000 ohm വരെ', '0 ohm മുതൽ 20 ലക്ഷം ohm വരെ']].forEach(x => F(x[0], x[1]));
// ---- typos / vowel marks / chillu / trailing
[['capasitor', 'Capacitor'], ['resistr', 'Resistor'], ['tranzistor', 'Transistor'], ['Cathod', 'Cathode'], ['voltge', 'Voltage'], ['thermister', 'Thermistor'], ['gyroscop', 'Gyroscope'], ['gyro scope', 'Gyroscope'], ['GYROSCOPE', 'Gyroscope'], ['  diode ', 'Diode'], ['diode.', 'Diode'],
 ['എന്തു', 'എന്ത്'], ['എന്ത്', 'എന്തു'], ['ഡയോഡ', 'ഡയോഡ്'], ['ഡയോഡ്', 'ഡയോഡ'], ['റെസിസ്റ്റര്', 'റെസിസ്റ്റർ'], ['റസിസ്റ്റർ', 'റെസിസ്റ്റർ'], ['കപ്പാസിറ്റര്', 'കപ്പാസിറ്റർ'], ['കപാസിറ്റർ', 'കപ്പാസിറ്റർ'], ['ഹൈ പവർ റസിസ്റ്റർ', 'ഹൈ പവർ റെസിസ്‌റ്റർ'], ['ടന്റാലം കപ്പാസിറ്റർ', 'ടൻ്റാലം കപ്പാസിറ്റർ'], ['പൂർണമായും', 'പൂർണ്ണമായും'], ['𝗚𝘆𝗿𝗼𝘀𝗰𝗼𝗽𝗲', 'Gyroscope'], ['Soli sensor', 'Soli SENSOR'], ['gps', 'GPS']].forEach(x => P(x[0], x[1]));
// ---- short codes and different words must stay different
[['AC', 'DC'], ['DC', 'AC'], ['ac', 'dc'], ['CPU', 'RAM'], ['IR', 'LED'], ['RF കോയിൽ', 'AF കോയിൽ'], ['AF കോയിൽ', 'RF കോയിൽ'], ['Anode', 'Cathode'], ['Cathode', 'Anode'], ['കാഥോഡ്', 'ആനോഡ്'], ['anode', 'കാഥോഡ്'], ['diode', 'resistor'], ['ഡയോഡ്', 'റെസിസ്റ്റർ'], ['capacitor', 'resistor'], ['കപ്പാസിറ്റർ', 'ട്രാൻസിസ്റ്റർ'],
 ['positive', 'negative'], ['പോസിറ്റീവ്', 'നെഗറ്റീവ്'], ['+ve voltage', '-ve voltage'], ['yes', 'no'], ['അതെ', 'അല്ല'], ['voltage', 'current'], ['Photo Diode', 'IR Diode'], ['Zener Diode', 'Rectifier Diode'], ['Semi Conductor', 'Conductor'], ['Conductor', 'Insulator'],
 ['Henry', 'Farad'], ['Ohm', 'Henry'], ['Base', 'Collector'], ['', 'Diode'], ['   ', 'Diode'], ['diode', ''], ['SMD Coil', 'SMD Diode'], ['Power ic', 'Charging ic'], ['Cpu', 'Ram'], ['GND_S3', 'GND_S1'], ['SMPS–3rd line', 'SMPS–4th line']].forEach(x => F(x[0], x[1]));
// ---- every word typed must be used, and order matters
F('Photo', 'Photo Diode'); F('Semi Conductor Diode', 'Semi Conductor'); F('DC-യെ കടത്തിവിടുകയും AC-യെ ബ്ലോക്ക് ചെയ്യുകയും ചെയ്യുന്നു', 'AC-യെ കടത്തിവിടുകയും DC-യെ ബ്ലോക്ക് ചെയ്യുകയും ചെയ്യുന്നു');
P('AC-യെ കടത്തിവിടുകയും DC-യെ ബ്ലോക്ക് ചെയ്യുകയും ചെയ്യുന്നു', 'AC-യെ കടത്തിവിടുകയും DC-യെ ബ്ലോക്ക് ചെയ്യുകയും ചെയ്യുന്നു');
// ---- judge(): the right option must pass, every wrong option must fail (local questions + a read-only copy of the live ones)
function load() {
  const vm = require('vm'), c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '../rally/questions.js'), 'utf8') + ';this.QS=questionSets', c);
  const out = []; Object.entries(c.QS).forEach(([k, a]) => a.forEach(q => { if (q.o && q.o.length === 4) out.push({ set: k, o: q.o, a: q.a }); }));
  const fx = path.join(__dirname, 'fixtures/live-rallyq-snapshot.json'); if (fs.existsSync(fx)) JSON.parse(fs.readFileSync(fx, 'utf8')).forEach(q => out.push({ set: q.set, o: q.o, a: q.a }));
  return out;
}
const qs = load(); let right = 0, wrongBlocked = 0, wrongTotal = 0, rawWrong = 0;
qs.forEach(x => {
  const q = { o: x.o, a: x.a };
  if (A.judge(x.o[x.a], q)) right++; else ok(false, 'right answer rejected: ' + x.set + ' «' + x.o[x.a] + '»');
  x.o.forEach((o, i) => { if (i === x.a) return; wrongTotal++; if (!A.judge(o, q)) wrongBlocked++; else ok(false, 'WRONG option accepted: ' + x.set + ' «' + o + '» for «' + x.o[x.a] + '»'); if (A.fit(o, x.o[x.a]) > 0) rawWrong++; });
});
console.log('questions checked: ' + qs.length + ' | right option passes: ' + right + '/' + qs.length + ' | wrong options blocked: ' + wrongBlocked + '/' + wrongTotal + ' (even without the closest-option rule: ' + (wrongTotal - rawWrong) + '/' + wrongTotal + ') | pair checks ok: ' + pass);
ok(qs.length >= 60 && right === qs.length && wrongBlocked === wrongTotal, 'strictness over all questions');
// closest-option rule: a typo that is nearer to a wrong option than to the right one must fail
ok(!A.judge('Front end mobile', { o: ['Front end module', 'Front end mobile', 'Front end mobility', 'Front end mole'], a: 0 }), 'typed wrong option «mobile» is not accepted as «module»');
ok(A.judge('front end modul', { o: ['Front end module', 'Front end mobile', 'Front end mobility', 'Front end mole'], a: 0 }), 'a typo that only fits the right option passes');
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
