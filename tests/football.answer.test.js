// node tests/football.answer.test.js : football/fanswer.js (copy of the Cricket lenient checker) on the shared question sets
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, localStorage: { getItem() { return null; } } }; ctx.window = ctx; vm.createContext(ctx);
[['treasure', 'speech.js'], ['treasure', 'answer.js'], ['football', 'fanswer.js'], ['cricket', 'canswer.js']].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f[0], f[1]), 'utf8'), ctx));
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
const F = ctx.ZFootballAnswer, C = ctx.ZCricketAnswer; let fails = 0, n = 0, same = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m); } };
Object.keys(questionSets).forEach(k => (questionSets[k] || []).forEach(q => {
  if (!q || !Array.isArray(q.o) || typeof q.a !== 'number') return; n++;
  ok(F.judge(q.o[q.a], q), 'right answer passes: ' + q.q);
  q.o.forEach((o, i) => { if (i !== q.a && o.trim().toLowerCase() !== q.o[q.a].trim().toLowerCase()) ok(!F.judge(o, q), 'wrong option blocked: ' + o); });
  ok(!F.judge('', q) && !F.judge('xyz', q), 'empty / gibberish blocked');
  const sample = [q.o[q.a], q.o[q.a] + '.', q.o[q.a].toLowerCase(), q.o[(q.a + 1) % q.o.length]]; if (sample.every(s => F.strictJudge(s, q) === C.judge(s, q))) same++;
}));
const q1 = { q: 'ബാറ്ററി വോൾട്ടേജ്?', o: ['3.7V', '5.0V', '1.5V', '12V'], a: 0 };
ok(F.judge('3.7 V', q1) && !F.judge('5.0V', q1) && !F.judge('3.8V', q1), 'numbers strict');
const q2 = { q: 'x', o: ['കപ്പാസിറ്റർ', 'റെസിസ്റ്റർ', 'ഇൻഡക്ടർ', 'ഡയോഡ്'], a: 0 };
ok(F.judge('കപ്പാസിറ്റര്', q2) && F.judge('കപാസിറ്റർ', q2), 'small Malayalam sign / spelling slips are fine');
ok(same === n, 'the strict first pass (strictJudge) gives the same result as the Cricket checker (' + same + '/' + n + ')');
console.log(fails ? fails + ' FAILED' : 'ALL PASS: ' + n + ' questions (right passes, wrong options / empty / gibberish blocked), numbers strict, Malayalam slips ok, strict pass same as Cricket (the idea checker: tests/football.idea.test.js)');
process.exit(fails ? 1 : 0);
