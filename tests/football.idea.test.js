// node tests/football.idea.test.js : football/fanswer.js judgeAnswer = the IDEA of the answer is enough (Football v2.1.0)
// Uses the 60 sample questions (rally/questions.js) and the read-only live snapshot tests/fixtures/live-rallyq-snapshot.json. Nothing is written anywhere.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, localStorage: { getItem() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
[['treasure', 'speech.js'], ['treasure', 'answer.js'], ['football', 'fanswer.js']].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f[0], f[1]), 'utf8'), ctx));
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
const F = ctx.ZFootballAnswer; let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL ' + m); } };
const isM = q => q && Array.isArray(q.o) && q.o.length > 1 && typeof q.a === 'number' && q.o[q.a] != null;
const sample = []; Object.keys(questionSets).forEach(k => (questionSets[k] || []).forEach(q => { if (isM(q)) sample.push(q); }));
const snap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/live-rallyq-snapshot.json'), 'utf8')).filter(isM);
const need = n => Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3);
const cleanT = s => F.clean(s), hasNum = s => /\d/.test(cleanT(s));
function run(name, qs) {
  let amb = 0, core = 0, coreN = 0, coreAmb = [], unrel = 0, unrelN = 0, wrongOpt = 0, wrongOptN = 0, wrongIdea = 0, wrongIdeaN = 0, num = 0, numN = 0, strictKept = 0;
  qs.forEach((q, qi) => {
    const right = String(q.o[q.a]), kws = F.keywords(right).filter(k => !k.num), all = F.keywords(right);
    ok(F.judge(right, q), name + ': the full right answer still passes: ' + q.q);
    ok(!F.judge('', q) && !F.judge('xyz', q) && !F.judge('ശരി', q), name + ': empty / gibberish refused: ' + q.q);
    // 1. the core idea (the first N / the last N key words of the right answer; also in reverse order) passes
    const n = all.length, nd = need(n);
    // the core idea = the key words that tell the right answer from the wrong options (words a wrong option also has cannot decide);
    // numbers are part of the idea. If the right answer has no such word at all (only order / sign differs), it is ambiguous and skipped.
    const dist = all.filter(k => q.o.every((o, i) => i === q.a || o == null || !(F.idea(k.t, String(o)) || { m: 0 }).m)), nums = all.filter(k => k.num), pickF = dist.length >= nd ? dist : null;
    if (n >= 1 && !/[()\[\]]/.test(right) && !pickF) amb++;
    if (n >= 1 && !/[()\[\]]/.test(right) && pickF) {
      const withN = a => { const out = a.slice(); nums.forEach(k => { if (!out.includes(k)) out.push(k); }); return out; };
      [withN(pickF.slice(0, nd)), withN(pickF.slice(-nd)), withN(pickF.slice(0, nd)).reverse()].forEach(sel => {
        const typed = sel.map(k => k.t).join(' '); coreN++;
        if (F.judge(typed, q)) core++; else coreAmb.push(typed + '  <-  ' + right + '  [' + q.o.filter((_, i) => i !== q.a).join(' / ') + ']');
      });
    }
    // 2. unrelated text (the right answer of another question without a common key word) is refused
    const kset = new Set(all.map(k => k.l));
    for (let d = 1, got = 0; got < 2 && d < qs.length; d++) {
      const o = qs[(qi + d * 7) % qs.length], ot = String(o.o[o.a]); if (o === q) continue;
      if (F.keywords(ot).some(k => kset.has(k.l)) || ot.trim().toLowerCase() === right.trim().toLowerCase() || q.o.some(x => String(x).trim().toLowerCase() === ot.trim().toLowerCase())) continue;
      got++; unrelN++; if (!F.judge(ot, q)) unrel++; else console.log('  unrelated accepted: ' + ot + '  for  ' + right);
    }
    // 3. a wrong option (whole text, and its own core words) is refused
    q.o.forEach((o, i) => {
      if (i === q.a) return; o = String(o); if (o.trim().toLowerCase() === right.trim().toLowerCase()) return;
      const wk = F.keywords(o); if (!wk.length) return;
      const rset = new Set(all.map(k => k.l)); const only = wk.filter(k => !rset.has(k.l));
      wrongOptN++; if (!F.judge(o, q)) wrongOpt++; else console.log('  wrong option accepted: ' + o + '  for  ' + right);
      if (only.length && wk.length - only.length === 0 || only.length >= need(wk.length)) { wrongIdeaN++; const typed = (only.length >= need(wk.length) ? only : wk).slice(0, need(wk.length)).map(k => k.t).join(' '); if (!F.judge(typed, q)) wrongIdea++; else console.log('  idea of a wrong option accepted: ' + typed + '  for  ' + right); }
    });
    // 4. a wrong number is refused (a number of the right answer changed, or a number added to a right idea)
    const sel = all.slice(0, nd).map(k => k.t).join(' ');
    if (hasNum(right)) { const bad = cleanT(right).replace(/\d+(\.\d+)?/, m => String(parseFloat(m) + 1)); numN++; if (!F.judge(bad, q)) num++; else console.log('  wrong number accepted: ' + bad + '  for  ' + right); }
    else if (sel) { numN++; if (!F.judge(sel + ' 99', q)) num++; else console.log('  extra number accepted: ' + sel + ' 99  for  ' + right); }
  });
  console.log(name + ': ' + qs.length + ' questions | core idea passes ' + core + '/' + coreN + ' (' + amb + ' answers skipped: no word tells them from the wrong options)' + ' | unrelated refused ' + unrel + '/' + unrelN + ' | wrong options refused ' + wrongOpt + '/' + wrongOptN + ' | idea of a wrong option refused ' + wrongIdea + '/' + wrongIdeaN + ' | wrong number refused ' + num + '/' + numN);
  return { core, coreN, coreAmb, unrel, unrelN, wrongOpt, wrongOptN, wrongIdea, wrongIdeaN, num, numN };
}
const A = run('sample(60)', sample), B = run('live snapshot', snap);
[A, B].forEach((x, i) => { const nm = i ? 'live' : 'sample';
  ok(x.unrel === x.unrelN, nm + ': unrelated text is always refused'); ok(x.wrongOpt === x.wrongOptN, nm + ': a wrong option is always refused');
  ok(x.wrongIdea === x.wrongIdeaN, nm + ': the idea of a wrong option is always refused'); ok(x.num === x.numN, nm + ': a wrong number is always refused');
  ok(x.core === x.coreN, nm + ': the core idea always passes' + (x.coreAmb.length ? '\n    ' + x.coreAmb.slice(0, 12).join('\n    ') : '')); });
// hand-made cases
const q1 = { q: 'ബാറ്ററി വോൾട്ടേജ്?', o: ['3.7V', '5.0V', '1.5V', '12V'], a: 0 };
ok(F.judge('3.7 V', q1) && F.judge('3.7 വോൾട്ട്', q1) && !F.judge('3.8V', q1) && !F.judge('5.0V', q1) && !F.judge('3.7 5.0', q1), 'numbers exact');
const q2 = { q: 'x', o: ['കറണ്ടിനെ പൂർണമായും കടത്തിവിടുന്നത്', 'കറണ്ടിനെ കടത്തി വിടാത്തത്', 'കറണ്ടിനെ ഭാഗികമായി കടത്തിവിടുന്നത്', 'കറണ്ടിനെ പ്രതിരോധിക്കുന്നത്'], a: 0 };
ok(F.judge('പൂർണമായും കടത്തിവിടും', q2) && F.judge('കറണ്ട് പൂർണമായി കടത്തിവിടുന്നത്', q2), 'idea in own words passes');
ok(!F.judge('ഭാഗികമായി കടത്തിവിടുന്നത്', q2) && !F.judge('കടത്തി വിടാത്തത്', q2) && !F.judge('പ്രതിരോധിക്കുന്നത്', q2), 'idea of a wrong option refused');
const q3 = { q: 'x', o: ['Series circuit', 'Parallel circuit', 'Open circuit', 'Short circuit'], a: 0 };
ok(F.judge('series', q3) && F.judge('circuit series', q3) && !F.judge('circuit', q3) && !F.judge('parallel', q3), 'a word shared with wrong options does not decide');
const q4 = { q: 'x', o: ['Capacitor', 'Capacitor bank', 'Resistor', 'Diode'], a: 0 };
ok(F.judge('capacitor', q4) && F.judge('കപ്പാസിറ്റർ', q4) && !F.judge('capacitor bank', q4), 'a longer wrong option is not the right answer');
const q5 = { q: 'x', o: ['Wi-Fi', 'Bluetooth', 'NFC', 'GPS'], a: 0 };
ok(F.judge('wifi', q5) && F.judge('വൈ ഫൈ', q5) && !F.judge('bluetooth', q5), 'joined / split words, English <-> Malayalam sound words');
console.log('\n' + passes + ' checks passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
