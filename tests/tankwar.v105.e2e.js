// Tank War v1.0.5 e2e (Solo, no Firebase: firebase scripts blocked): default All Sets Shuffled, home set picker,
// Solo result screen "📚 ചോദ്യ സെറ്റ്" dropdown + "▶ വീണ്ടും കളിക്കുക" starts with the newly chosen set.
// NODE_PATH=<playwright node_modules> BASE=http://127.0.0.1:8767/ node tests/tankwar.v105.e2e.js
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8767/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch(process.env.PWX ? { executablePath: process.env.PWX } : {});
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort());
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(BASE + 'tank-war/index.html');
  await p.waitForSelector('[data-act="solo"]');
  // pretend this phone used v1.0.4 and had picked one set: All Sets must still be the new default
  await p.evaluate(() => localStorage.setItem('ztw_set', JSON.stringify('OPTIONAL QUESTIONS 1')));
  await p.reload(); await p.waitForSelector('[data-act="solo"]');

  ok((await p.textContent('body')).includes('v1.0.5'), 'footer shows v1.0.5');
  const homeSel = await p.$eval('.setbtn.sel', e => e.dataset.set);
  ok(homeSel === '__all__', 'home default selection is All Sets Shuffled (got ' + homeSel + ')');
  const allTxt = await p.$eval('.setbtn.allset', e => e.textContent);
  ok(/എല്ലാ ചോദ്യങ്ങളും മിക്സ്/.test(allTxt), 'All Sets button label: ' + allTxt.trim());
  const allN = await p.evaluate(() => ZTW.T.pool(ZTW.qs(), '__all__').length);
  const sum = await p.evaluate(() => Object.keys(ZTW.qs()).reduce((n, k) => n + ZTW.T.pool(ZTW.qs(), k).length, 0));
  ok(allN > 0 && allN <= sum && allTxt.includes('(' + allN + ' ചോദ്യം)'), 'All Sets pool has ' + allN + ' questions (sets total ' + sum + ')');

  await p.click('[data-act="solo"]');
  await p.waitForSelector('#game:not([hidden])');
  let st = await p.evaluate(() => ({ set: ZTW.S.room.set, status: ZTW.S.room.status }));
  ok(st.set === '__all__' && st.status === 'playing', 'solo game starts with All Sets');

  // questions in this game come from the combined pool; pick a target and check the question belongs to some set
  const pick = await p.$('.tw-pick-btn');
  if (pick) await pick.click();
  const q = await p.evaluate(() => { const x = ZTW.T.questionFor(ZTW.S.room, ZTW.S.me, ZTW.qs()); return x && x.q; });
  const inPool = await p.evaluate(q => ZTW.T.pool(ZTW.qs(), '__all__').some(x => x.q === q), q);
  ok(!q || inPool, 'question comes from the All Sets pool');

  await p.click('[data-act="endGame"]');
  await p.waitForSelector('#result:not([hidden])');
  ok(await p.$('#againSet'), 'solo result screen has the question set dropdown');
  const order = await p.evaluate(() => { const s = document.querySelector('#againSet'), btn = document.querySelector('[data-act="soloAgain"]'); return !!(s && btn && (s.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING)); });
  ok(order, 'dropdown is above "▶ വീണ്ടും കളിക്കുക"');
  ok((await p.$eval('#againSet', e => e.value)) === '__all__', 'dropdown pre-selected to the current choice (All Sets)');
  const opts = await p.$$eval('#againSet option', os => os.map(o => o.value));
  ok(opts[0] === '__all__' && opts.includes('OPTIONAL QUESTIONS 2'), 'dropdown lists All Sets + single sets: ' + opts.join(', '));

  await p.selectOption('#againSet', 'OPTIONAL QUESTIONS 2');
  await p.click('[data-act="soloAgain"]');
  await p.waitForSelector('#game:not([hidden])');
  st = await p.evaluate(() => ({ set: ZTW.S.room.set, status: ZTW.S.room.status }));
  ok(st.set === 'OPTIONAL QUESTIONS 2' && st.status === 'playing', 'Play Again uses the set chosen on the result screen (got ' + st.set + ')');
  const pick2 = await p.$('.tw-pick-btn'); if (pick2) await pick2.click();
  const q2 = await p.evaluate(() => { const x = ZTW.T.questionFor(ZTW.S.room, ZTW.S.me, ZTW.qs()); return x && x.q; });
  const in2 = await p.evaluate(q => ZTW.T.pool(ZTW.qs(), 'OPTIONAL QUESTIONS 2').some(x => x.q === q), q2);
  ok(!q2 || in2, 'questions now come only from OPTIONAL QUESTIONS 2');

  await p.click('[data-act="endGame"]');
  await p.waitForSelector('#result:not([hidden])');
  ok((await p.$eval('#againSet', e => e.value)) === 'OPTIONAL QUESTIONS 2', 'dropdown remembers OPTIONAL QUESTIONS 2');
  await p.selectOption('#againSet', '__all__');
  await p.click('[data-act="soloAgain"]');
  await p.waitForSelector('#game:not([hidden])');
  st = await p.evaluate(() => ({ set: ZTW.S.room.set }));
  ok(st.set === '__all__', 'Play Again can switch back to All Sets Shuffled');

  // choice is remembered on home
  await p.click('[data-act="endGame"]'); await p.waitForSelector('#result:not([hidden])');
  await p.click('#result [data-act="leave"]'); await p.waitForSelector('[data-act="solo"]');
  ok((await p.$eval('.setbtn.sel', e => e.dataset.set)) === '__all__', 'home shows the last choice');
  await p.click('.setbtn[data-set="OPTIONAL QUESTIONS 1"]');
  await p.click('[data-act="solo"]'); await p.waitForSelector('#game:not([hidden])');
  ok((await p.evaluate(() => ZTW.S.room.set)) === 'OPTIONAL QUESTIONS 1', 'home picker: single set still works');

  ok(errs.length === 0, 'zero console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
