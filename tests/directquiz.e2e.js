const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:18791/';
const SH = '/workspace/quiz-hub/shots/';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const db = { config: { adminPin: '7777' }, directQaApproved: null, directQaPending: null };
function getPath(p) { let o = db; for (const k of p.split('/').filter(Boolean)) { if (o == null) return null; o = o[k]; } return o === undefined ? null : o; }
function setPath(p, v, merge) { const ks = p.split('/').filter(Boolean); let o = db; for (let i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || !o[ks[i]]) o[ks[i]] = {}; o = o[ks[i]]; } const last = ks[ks.length - 1]; if (!ks.length) return; if (merge) { o[last] = Object.assign({}, o[last] || {}, v); } else o[last] = v; }
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const calls = [];
  await c.route(/firebaseio\.com|googleapis/, async route => {
    const req = route.request(); const u = new URL(req.url());
    calls.push(req.method() + ' ' + u.pathname);
    if (!u.pathname.startsWith('/zamanClassroom/')) { return route.fulfill({ status: 403, body: 'blocked-test' }); }
    const p = u.pathname.replace(/^\/zamanClassroom\//, '').replace(/\.json$/, '');
    const m = req.method();
    if (m === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(getPath(p)) });
    const body = req.postData() ? JSON.parse(req.postData()) : null;
    if (m === 'PATCH') setPath(p, body, true);
    else if (m === 'PUT') setPath(p, body, false);
    else if (m === 'DELETE') setPath(p, null, false);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts/i.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  await p.goto(BASE); await p.waitForTimeout(600);
  ok(await p.$$eval('.game', a => a.length) === 4, 'home still has 4 game cards');
  const ex = await p.$$eval('.extra', a => a.map(x => x.textContent.trim().replace(/\s+/g, ' ') + ' -> ' + x.getAttribute('href')));
  ok(ex.length === 2 && /Direct Q&A Quiz/.test(ex[0]) && /Add Q&A List/.test(ex[1]), 'home has new buttons: ' + ex.join(' | '));
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'home no horizontal scroll (portrait)');
  await p.screenshot({ path: SH + 'dq-1-home.png', fullPage: true });
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300);
  const boxes = await p.$$eval('.extra', a => a.map(x => { const r = x.getBoundingClientRect(); return [r.left, r.right, r.top, r.bottom]; }));
  ok(boxes.every(bx => bx[0] >= 0 && bx[1] <= 844), 'landscape: new buttons inside screen');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'home no horizontal scroll (landscape)');
  await p.screenshot({ path: SH + 'dq-2-home-landscape.png', fullPage: true });
  await p.setViewportSize({ width: 390, height: 844 });

  // play with built-in fallback
  await p.click('.extra.dqplay'); await p.waitForURL('**/direct-quiz/'); await p.waitForTimeout(700);
  ok(/Built-in/.test(await p.textContent('#src')), 'empty approved -> built-in questions: ' + await p.textContent('#src'));
  ok(await p.$('input[type=radio]') === null, 'no A/B/C/D options');
  await p.screenshot({ path: SH + 'dq-3-play.png', fullPage: true });
  // answer correctly using checker via UI: read question and map
  const q = await p.textContent('#qText');
  await p.fill('#ansIn', 'zzz wrong'); await p.click('#checkBtn');
  ok(/ശരിയല്ല/.test(await p.textContent('#fb')), 'wrong answer rejected');
  await p.click('#revealBtn');
  ok(!(await p.$eval('#revealBox', e => e.hidden)), 'reveal shows answer: ' + await p.textContent('#revealAns'));
  await p.click('#nextBtn');
  // find a question and answer it with synonym by brute: type reveal text variation
  await p.click('#revealBtn'); const ans = (await p.textContent('#revealAns')).split(',')[0].trim();
  await p.fill('#ansIn', '  ' + ans.toUpperCase() + ' '); await p.click('#checkBtn');
  ok(/ശരി!/.test(await p.textContent('#fb')), 'correct (case/space-insensitive) accepted for "' + ans + '"');
  ok((await p.textContent('#score')) === '1', 'score incremented');
  await p.screenshot({ path: SH + 'dq-4-correct.png', fullPage: true });
  await p.click('#shuffleBtn');

  // student add
  await p.click('.back'); await p.waitForURL(u => !/direct-quiz/.test(u.pathname));
  await p.click('.extra.dqadd'); await p.waitForTimeout(700);
  ok(!(await p.$eval('#add', e => e.hidden)) && (await p.$eval('#play', e => e.hidden)), '?add=1 opens Add Q&A List tab');
  await p.fill('#stuName', 'Ajmal');
  await p.fill('#sQ', 'Test single?'); await p.fill('#sA', 'cap');
  await p.click('#sSave'); await p.waitForTimeout(400);
  ok(/Sent for Teacher Approval/.test(await p.textContent('#addMsg')), 'student single -> pending message');
  await p.fill('#bTxt', 'USB output? = 5V, 5 volt\nചാർജ് സൂക്ഷിക്കുന്നത് | Capacitor\nbad line');
  await p.click('#bPrev');
  ok((await p.$$eval('#bList .item', a => a.length)) === 2 && /വരി 3/.test(await p.textContent('#bList')), 'bulk preview parses = and | and flags bad line');
  await p.click('#bSave'); await p.waitForTimeout(400);
  let pend = Object.values(db.directQaPending || {}).filter(Boolean);
  ok(pend.length === 3 && !db.directQaApproved, 'student submissions went to directQaPending only (' + pend.length + ')');
  ok(pend.every(x => x.authorName === 'Ajmal' && x.authorId && x.createdAt), 'pending records have author + createdAt');
  await p.screenshot({ path: SH + 'dq-5-student-add.png', fullPage: true });

  // admin
  await p.click('#adminOpen'); await p.fill('#pinIn', '1234'); await p.click('#pinOk'); await p.waitForTimeout(300);
  ok(/PIN ശരിയല്ല/.test(await p.textContent('#pinMsg')), 'wrong PIN (default 1234) rejected because server PIN differs');
  await p.fill('#pinIn', '7777'); await p.click('#pinOk'); await p.waitForTimeout(500);
  ok(!(await p.$eval('#adminPanel', e => e.hidden)), 'admin PIN verified against config/adminPin');
  ok((await p.textContent('#pendCount')) === '3', 'admin sees 3 pending');
  await p.screenshot({ path: SH + 'dq-6-admin.png', fullPage: true });
  // edit & approve first pending
  const first = await p.$('#pendList .item');
  await first.$('[data-a=edit]').then(b => b.click());
  await first.$('.eQ').then(e => e.fill('Edited question?'));
  await first.$('.eA').then(e => e.fill('Edited answer, alt'));
  await p.screenshot({ path: SH + 'dq-7-admin-edit.png', fullPage: true });
  await first.$('[data-a=save]').then(b => b.click()); await p.waitForTimeout(500);
  let appr = Object.values(db.directQaApproved || {}); pend = Object.values(db.directQaPending || {}).filter(Boolean);
  ok(appr.length === 1 && appr[0].question === 'Edited question?' && appr[0].answer === 'Edited answer, alt' && appr[0].approvedAt, 'edit question+answer then approve -> directQaApproved');
  ok(pend.length === 2, 'approved item removed from pending');
  // plain approve
  await (await p.$('#pendList .item [data-a=approve]')).click(); await p.waitForTimeout(500);
  // reject
  await (await p.$('#pendList .item [data-a=del]')).click(); await p.waitForTimeout(500);
  appr = Object.values(db.directQaApproved || {}); pend = Object.values(db.directQaPending || {}).filter(Boolean);
  ok(appr.length === 2 && pend.length === 0, 'approve + reject work (approved=' + appr.length + ', pending=' + pend.length + ')');
  // admin bulk direct
  await p.fill('#bTxt', 'Admin Q1 = A1\nAdmin Q2 | A2'); await p.click('#bSave'); await p.waitForTimeout(500);
  appr = Object.values(db.directQaApproved || {});
  ok(appr.length === 4 && appr.every(x => x.id && x.question && x.answer), 'admin bulk list goes directly to approved (' + appr.length + ')');

  // play uses approved
  await p.click('#tabPlay'); await p.reload(); await p.waitForTimeout(700);
  ok(/approve/.test(await p.textContent('#src')) && (await p.textContent('#qNo')).endsWith('/ 4'), 'game loads approved Q&As: ' + await p.textContent('#src') + ' ' + await p.textContent('#qNo'));
  await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'play landscape no horizontal scroll');
  await p.screenshot({ path: SH + 'dq-8-play-landscape.png', fullPage: true });

  ok(calls.every(x => /\/zamanClassroom\//.test(x)), 'all Firebase calls under /zamanClassroom/: ' + [...new Set(calls)].join(', '));
  ok(errs.length === 0, 'no page errors: ' + errs.join(' | '));
  await b.close();
  console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
})();
