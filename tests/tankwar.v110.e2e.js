// Tank War v1.1.0 E2E (Headless Chrome Playwright + live zaman-tank-judge Worker)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8769/';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch(process.env.PWX ? { executablePath: process.env.PWX } : { headless: true });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.route(/gstatic\.com|googleapis\.com|firebaseio\.com/, r => r.abort());
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => {
    if (m.type() === 'error' && !/favicon|net::|fonts|firebase|ERR_FAILED/i.test(m.text())) errs.push('console: ' + m.text());
  });
  p.on('dialog', d => d.accept());

  // --- Phase A: Verify default 30s reading lock ---
  await p.goto(BASE + 'tank-war/index.html');
  await p.waitForSelector('[data-act="solo"]');
  ok((await p.textContent('body')).includes('v1.1.0'), 'footer shows v1.1.0');

  await p.click('[data-act="solo"]');
  await p.waitForSelector('#game:not([hidden])');
  await p.waitForSelector('.tw-pick-btn');
  await p.click('.tw-pick-btn');
  await p.waitForSelector('#twStation');

  const lock30 = await p.evaluate(() => ({
    disabled: document.querySelector('#twQAIn').disabled,
    shootDisabled: document.querySelector('#twShootBtn').disabled,
    banner: document.querySelector('#twReadBanner').textContent,
    blurred: document.querySelector('#twQARef').classList.contains('blurred'),
    peekHidden: document.querySelector('#twPeekBtn').hidden,
  }));
  ok(lock30.disabled === true, 'default 30s reading lock disables #twQAIn');
  ok(lock30.shootDisabled === true, 'default 30s reading lock disables #twShootBtn');
  ok(/30s|29s/.test(lock30.banner), 'default 30s countdown shown in banner: ' + lock30.banner);
  ok(lock30.blurred === false, '#twQARef is clear & visible during reading lock');
  ok(lock30.peekHidden === true, '#twPeekBtn is hidden during reading lock');

  // --- Phase B: Full interactive flow with ?readSec=2 + real live Worker AI judge ---
  await p.goto(BASE + 'tank-war/index.html?readSec=2');
  await p.waitForSelector('[data-act="solo"]');
  await p.evaluate(() => localStorage.removeItem('ztw_solo'));
  await p.reload();
  await p.waitForSelector('[data-act="solo"]');

  await p.click('[data-act="solo"]');
  await p.waitForSelector('#game:not([hidden])');
  await p.waitForSelector('.tw-pick-btn');

  // Inject a real Malayalam smartphone-repair Q&A into the active set so we can test English conceptual grading deterministically
  await p.evaluate(() => {
    const sets = ZTW.qs();
    Object.keys(sets).forEach(k => {
      if (Array.isArray(sets[k])) {
        sets[k].forEach(item => {
          item.q = 'മൊബൈൽ ഫോണിൽ ചാർജിംഗ് ഐസിയുടെ പ്രധാന ജോലി എന്താണ്?';
          item.opts = ['ചാർജറിൽ നിന്ന് വരുന്ന വോൾട്ടേജ് നിയന്ത്രിച്ച് ബാറ്ററി സുരക്ഷിതമായി ചാർജ് ചെയ്യുക', 'വൈഫൈ', 'സ്പീക്കർ', 'ക്യാമറ'];
          item.a = 0;
        });
      }
    });
  });

  await p.click('.tw-pick-btn');
  await p.waitForSelector('#twStation');

  ok(await p.$eval('#twQAIn', el => el.disabled) === true, '?readSec=2 locks #twQAIn initially');
  await p.waitForTimeout(2500);

  const afterRead = await p.evaluate(() => ({
    disabled: document.querySelector('#twQAIn').disabled,
    blurred: document.querySelector('#twQARef').classList.contains('blurred'),
    banner: document.querySelector('#twReadBanner').textContent,
    peekHidden: document.querySelector('#twPeekBtn').hidden,
  }));
  ok(afterRead.disabled === false, '#twQAIn unlocks when reading countdown reaches 0');
  ok(afterRead.blurred === false, '#twQARef stays visible after 0s until first character is typed');
  ok(afterRead.peekHidden === true, '#twPeekBtn still hidden before typing starts');

  // Type first character -> must immediately hide/blur #twQARef & show #twPeekBtn
  await p.type('#twQAIn', 'W', { delay: 40 });
  const afterFirstChar = await p.evaluate(() => ({
    blurred: document.querySelector('#twQARef').classList.contains('blurred'),
    overlayHidden: document.querySelector('#twQAOverlay').hidden,
    peekHidden: document.querySelector('#twPeekBtn').hidden,
  }));
  ok(afterFirstChar.blurred === true, 'typing first char immediately blurs #twQARef');
  ok(afterFirstChar.overlayHidden === false, 'overlay "🙈 ഓർമ്മയിൽ നിന്ന് എഴുതൂ" becomes visible');
  ok(afterFirstChar.peekHidden === false, '👁️ Peek button becomes visible after first char');

  // Click 👁️ Peek -> reveals #twQARef & disables #twQAIn for 3s, then re-hides & re-enables
  await p.click('#twPeekBtn');
  await p.waitForTimeout(200);
  const duringPeek = await p.evaluate(() => ({
    blurred: document.querySelector('#twQARef').classList.contains('blurred'),
    disabled: document.querySelector('#twQAIn').disabled,
    val: document.querySelector('#twQAIn').value,
    btnTxt: document.querySelector('#twPeekBtn').textContent,
  }));
  ok(duringPeek.blurred === false, 'clicking Peek reveals #twQARef');
  ok(duringPeek.disabled === true, 'clicking Peek disables #twQAIn during 3s');
  ok(duringPeek.val === 'W', 'typed text preserved during Peek');
  ok(/വായിക്കുന്നു/.test(duringPeek.btnTxt), 'Peek countdown shown: ' + duringPeek.btnTxt);

  await p.waitForTimeout(3300);
  const afterPeek = await p.evaluate(() => ({
    blurred: document.querySelector('#twQARef').classList.contains('blurred'),
    disabled: document.querySelector('#twQAIn').disabled,
    val: document.querySelector('#twQAIn').value,
  }));
  ok(afterPeek.blurred === true, 'after 3s Peek, #twQARef re-blurs automatically');
  ok(afterPeek.disabled === false, 'after 3s Peek, #twQAIn re-enables automatically');
  ok(afterPeek.val === 'W', 'typed text still intact after Peek');

  // Clear shield on target if any, then test WRONG/GIBBERISH rejection via live Worker AI
  await p.evaluate(() => {
    const myT = ZTW.S.room.g.tanks[ZTW.S.me];
    if (myT && myT.target && ZTW.S.room.g.tanks[myT.target]) ZTW.S.room.g.tanks[myT.target].shieldUntil = 0;
  });
  await p.fill('#twQAIn', '');
  await p.type('#twQAIn', 'wrong gibberish answer about wifi speaker xyz123', { delay: 15 });
  ok(await p.$eval('#twShootBtn', b => !b.disabled), '#twShootBtn enabled after >=10 chars');
  await p.click('#twShootBtn');
  await p.waitForFunction(() => !ZTW.S.judging, { timeout: 10000 });
  const afterWrong = await p.evaluate(() => ({
    kills: ZTW.S.room.g.tanks[ZTW.S.me].kills,
    pts: ZTW.S.room.g.tanks[ZTW.S.me].pts,
    toastHidden: document.querySelector('#toast').hidden,
    toastText: document.querySelector('#toast').textContent,
  }));
  ok(afterWrong.kills === 0 && afterWrong.pts === 0, 'wrong/gibberish text does NOT shoot (kills=0, pts=0)');
  ok(!afterWrong.toastHidden && /[\u0D00-\u0D7F]/.test(afterWrong.toastText), 'Malayalam hint toast shown: ' + afterWrong.toastText);

  // Now type ENGLISH conceptual meaning of the Malayalam Q&A -> must pass live Worker AI and kill target!
  await p.fill('#twQAIn', '');
  await p.type('#twQAIn', 'What is the main job of charging IC in a mobile phone? It controls voltage from charger and safely charges the battery.', { delay: 10 });
  await p.click('#twShootBtn');
  await p.waitForFunction(() => {
    const t = ZTW.S.room && ZTW.S.room.g && ZTW.S.room.g.tanks[ZTW.S.me];
    return t && t.kills >= 1;
  }, { timeout: 12000 });

  const afterRight = await p.evaluate(() => ({
    kills: ZTW.S.room.g.tanks[ZTW.S.me].kills,
    pts: ZTW.S.room.g.tanks[ZTW.S.me].pts,
  }));
  ok(afterRight.kills === 1 && afterRight.pts === 10, 'English concept of Malayalam Q&A passed live AI judge and destroyed target (+10 pts, +1 kill)');
  ok(errs.length === 0, 'zero console/page errors' + (errs.length ? ' -> ' + errs.join('; ') : ''));

  await b.close();
  process.exit(fails ? 1 : 0);
})();
