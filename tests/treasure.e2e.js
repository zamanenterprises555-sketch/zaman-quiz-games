// Treasure Hunt e2e on a 390x844 phone. Local server + Firebase EMULATOR only (never the live DB). Fake microphone (zth_mock).
// NODE_PATH=<playwright> PWX=<chrome> BASE=http://127.0.0.1:8766/ SH=/workspace/treasure-shots/ node tests/treasure.e2e.js
const { chromium } = require('playwright'); const crypto = require('crypto');
const BASE = process.env.BASE || 'http://127.0.0.1:8766/', SH = process.env.SH || '/workspace/treasure-shots/';
const DB = 'http://127.0.0.1:9000', NS = '?ns=zaman-6587f-default-rtdb', TEST_PIN = 'test-pin-123'; // emulator only
const hash = pin => crypto.createHash('sha256').update('zrr-admin-v3|' + pin).digest('hex');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const rest = async (method, path, body) => { const r = await fetch(DB + '/' + path + '.json' + NS, { method, headers: { Authorization: 'Bearer owner' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { ok: r.ok, v: await r.json().catch(() => null) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function phone(b, o = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await c.addInitScript(([adm, mock, nosr]) => {
    localStorage.setItem('zrr_emu', JSON.stringify({ h: '127.0.0.1', p: 9000 })); localStorage.setItem('zrr_voice', 'false');
    if (mock) { localStorage.setItem('zth_mock', '1'); localStorage.setItem('zth_micok', '1'); }
    if (adm) localStorage.setItem('zrr_adm', JSON.stringify(adm));
    if (nosr) { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; window.webkitSpeechRecognition = undefined; }
  }, [o.admin ? hash(TEST_PIN) : null, o.mock !== false, !!o.nosr]);
  const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::|fonts|permission_denied/i.test(m.text())) p.errs.push(m.text()); });
  p.on('dialog', d => d.accept());
  return p;
}
const shot = async (p, name, full) => { await p.evaluate(() => { scrollTo(0, 0); const t = document.querySelector('#toast'); if (t) t.hidden = true; }); await p.screenshot({ path: SH + name, fullPage: !!full }); };
const G = p => p.evaluate(() => { const r = ZTH.S.room; if (!r) return null; const g = r.g || {}; return { status: r.status, phase: g.phase, turn: g.turn, rd: g.rd, wa: g.wa, rnd: g.rnd, ti: g.ti, order: g.order, dr: g.dr, rt: g.rt, fr: g.fr || {}, fq: g.fq || {}, last: g.last, win: g.win, me: ZTH.S.me, qs: g.qs }; });
const until = async (p, fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const s = await G(p).catch(() => null); if (s && fn(s)) return s; await p.waitForTimeout(120); } return G(p); };
const curQ = p => p.evaluate(() => { const x = ZTH.T.questionFor(ZTH.S.room, ZTH.S.me, ZTH.qs()); return x && x.q; });
const waitMic = p => p.waitForFunction(() => !!ZTH.Z.waiting(), null, { timeout: 8000 });
const say = (p, t) => p.evaluate(t => ZTH.say(t), t);
const interim = (p, t) => p.evaluate(t => ZTH.interim(t), t);
const noOpts = p => p.$$eval('.opts li, [data-act=ansNow]', a => a.length === 0);
async function readOk(p) { await p.click('[data-act=readNow]'); await waitMic(p); await say(p, (await curQ(p)).q); await p.waitForSelector('#ansIn', { timeout: 8000 }); }
async function answer(p, right, variant) { const q = await curQ(p); let txt = right ? (variant || q.o[q.a]) : null; if (!right) txt = await p.evaluate(q => { const c = [0, 1, 2, 3].filter(i => i !== q.a).map(i => q.o[i]).concat(['ക്ഷ്മ്പ്ല zzqx']); return c.find(x => !window.ZAnswer.judge(x, q)); }, q); await p.fill('#ansIn', txt); await p.press('#ansIn', 'Enter'); }

(async () => {
  await rest('DELETE', ''); await rest('PUT', 'rallyAdmin/h', hash(TEST_PIN));
  const b = await chromium.launch({ executablePath: process.env.PWX, args: ['--no-sandbox'] });
  // ---------------- hub tile
  const H = await phone(b); await H.goto(BASE); await H.waitForTimeout(800);
  const tiles = await H.$$eval('.game', a => a.map(x => x.getAttribute('href')));
  ok(tiles.length === 4 && tiles[3] === 'treasure/', 'hub: 4 games, the 4th is Treasure Hunt: ' + tiles.join(','));
  ok(/v2\.3\.0/.test(await H.textContent('.foot')), 'hub version v2.3.0');
  await shot(H, '1-hub-tile.png');
  await H.click('.game.treasure'); await H.waitForURL('**/treasure/'); await H.waitForTimeout(1200);
  ok(!!(await H.$('#hubBar')) && !!(await H.$('[data-act=solo]')), 'treasure opens from the hub (back bar + solo button)');
  ok(await H.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'treasure home: no horizontal scroll');
  const sets = await H.evaluate(() => ZTH.E.listSets(ZTH.qs()).map(g => g.sets.map(s => s.name + (ZTH.T.playable(ZTH.qs(), s.name) ? '' : '*'))).flat());
  const rsets = await (async () => { const R = await phone(b); await R.goto(BASE + 'rally/'); await R.waitForTimeout(1500); const v = await R.evaluate(() => ZRR.E.listSets(ZRR.qs()).map(g => g.sets.map(s => s.name + (ZRR.E.setPlayable(ZRR.qs(), s.name) ? '' : '*'))).flat()); await R.context().close(); return v; })();
  ok(JSON.stringify(sets) === JSON.stringify(rsets), 'same sets (names + playable) as Repair Rally: ' + sets.join(' | '));

  // ---------------- room: super admin + 2 players
  const A = await phone(b, { admin: true }), P1 = await phone(b), P2 = await phone(b);
  await A.goto(BASE + 'treasure/'); await A.waitForTimeout(1500);
  await A.fill('#nameIn', 'അൻവർ'); if (await A.$('#phoneIn')) await A.fill('#phoneIn', '');
  await A.click('[data-act=create]'); await A.waitForSelector('.code', { timeout: 15000 });
  const code = (await A.textContent('.code')).trim().slice(-6);
  const room0 = (await rest('GET', 'treasureRooms/' + code)).v; ok(room0 && room0.adm === (await A.evaluate(() => ZTH.S.me)), 'super admin created room ' + code + ' (treasureRooms/, he is its admin)');
  const join = async (p, n, ph) => { await p.goto(BASE + 'treasure/?room=' + code); await p.waitForTimeout(800); await p.fill('#nameIn', n); await p.fill('#phoneIn', ph); await p.click('[data-act=join]'); await p.waitForSelector('.code', { timeout: 10000 }); };
  await join(P1, 'റമീസ്', '9847011111'); await join(P2, 'സലീം', '9847022222');
  await A.waitForTimeout(800); await A.click('[data-act=start]');
  let s = await until(A, s => s.phase === 'play'); ok(s.phase === 'play' && s.order.length === 2 && s.qs.length === 5 && new Set(s.qs).size === 5, 'started: 5 different questions, random order of 2 players');
  const s1 = await G(P1), s2 = await G(P2); ok(JSON.stringify(s1.qs) === JSON.stringify(s2.qs), 'the same 5 questions for everyone in the room');
  const id1 = s1.me, id2 = s2.me, pg = id => id === id1 ? P1 : P2;
  const first = pg(s.turn), second = pg(s.order[1]);
  ok(!!(await first.$('[data-act=readNow]')) && !(await second.$('[data-act=readNow]')) && /ഇപ്പോൾ ഊഴം/.test(await second.textContent('#game')), 'only the turn player can read; the other sees whose turn it is');
  ok((await first.$$('.opts li')).length === 0, 'question shown WITHOUT options');
  // wrong reading -> red words
  const q = await curQ(first); const ws = q.q.split(/\s+/);
  await first.waitForTimeout(1500);
  // v1.3.2 live listening: «⏹️ വായിച്ചു കഴിഞ്ഞു» button + live heard text; the button after partial speech marks the missed words red
  await first.click('[data-act=readNow]'); await waitMic(first);
  const part = ws.slice(0, Math.max(1, Math.min(2, ws.length - 1))).join(' ');
  await interim(first, part); await first.waitForTimeout(300);
  ok(/വായിച്ചു കഴിഞ്ഞു/.test(await first.textContent('#doneBtn')) && /⏹️/.test(await first.textContent('#doneBtn')) && await first.isVisible('#doneBtn'), 'listening: the «⏹️ വായിച്ചു കഴിഞ്ഞു» button is visible');
  ok((await first.textContent('#liveHeard')) === part && /കേൾക്കുന്നു/.test(await first.textContent('#game .listening')), 'listening: the live heard text is shown: «' + part + '»');
  ok(!(await first.$('#ansIn')) && await first.evaluate(() => ZTH.Z.listening()), 'a partial interim does not unlock the box; the mic is still on');
  await shot(first, '2b-listening-done-button.png');
  await first.click('#doneBtn'); await first.waitForSelector('#game .qread .redw', { timeout: 5000 });
  const red0 = await first.$$eval('#game .qread .redw', a => a.map(x => x.textContent));
  ok(!(await first.evaluate(() => ZTH.Z.listening())) && !(await first.$('#doneBtn')) && !(await first.$('#ansIn')), '«⏹️ വായിച്ചു കഴിഞ്ഞു» after partial speech: the mic is off at once');
  ok(red0.includes(ws[ws.length - 1]) && !red0.includes(ws[0]) && /കേട്ടത്/.test(await first.textContent('#game .readbad')), 'the missed words turn red (' + red0.join(', ') + ') and «കേട്ടത്: …» is shown');
  await first.click('[data-act=readNow]'); await waitMic(first);
  await say(first, ['തെറ്റായ'].concat(ws.slice(1, -1)).join(' ')); await first.waitForSelector('#game .qread .redw', { timeout: 5000 });
  const red = await first.$$eval('#game .qread .redw', a => a.map(x => x.textContent));
  ok(red.length >= 1 && red.includes(ws[0]) && (await first.$$('.opts li')).length === 0, 'wrong reading: words in red (' + red.join(', ') + '), still no options');
  ok(/വീണ്ടും വായിക്കൂ/.test(await first.textContent('[data-act=readNow]')), 'button says «🔁 വീണ്ടും വായിക്കൂ»');
  await shot(first, '2-question-no-options-red-words.png');
  // correct reading -> typed answer box (no options)
  await first.click('[data-act=readNow]'); await waitMic(first); await interim(first, ws.slice(0, -1).join(' ')); await first.waitForTimeout(250);
  ok(!(await first.$('#ansIn')) && await first.evaluate(() => ZTH.Z.listening()), 'interim text that misses the last word does NOT unlock yet');
  await interim(first, q.q); await first.waitForSelector('#ansIn', { timeout: 5000 });
  ok(!(await first.evaluate(() => ZTH.Z.listening())) && !(await first.$('#doneBtn')), 'interim text that matches every word: the mic stops by itself and the answer box opens (no button tap)');
  ok(await noOpts(first) && !!(await first.$('#ansIn')) && !!(await first.$('#ansBtn')) && (await first.getAttribute('#ansIn', 'placeholder')) === 'ഉത്തരം ടൈപ്പ് ചെയ്യുക...', 'typed answer box unlocked after the correct reading: NO options, NO mic button');
  ok(await first.evaluate(() => document.activeElement && document.activeElement.id === 'ansIn') && !(await first.evaluate(() => ZTH.Z.listening())), 'the answer box is focused and the microphone is not listening');
  const t1 = (await G(A)).rt[s.turn]; ok(typeof t1 === 'number' && t1 > 1500, 'reading time recorded: ' + t1 + ' ms (includes the retry)');
  await first.fill('#ansIn', 'ഡയോ'); await first.waitForTimeout(300); await shot(first, '3-typed-answer-unlocked.png');
  // wrong typed answer -> box hides, the RIGHT ANSWER is shown in writing, read again (no wait), box comes back empty
  const rightTxt = q.o[q.a];
  await answer(first, false); s = await until(A, s => s.wa === 1 && !s.rd, 8000);
  ok(s.wa === 1 && !s.rd, 'wrong typed answer: back to reading (no wait penalty)');
  await first.waitForTimeout(500);
  ok(!(await first.$('#ansIn')) && /ഉത്തരം തെറ്റി/.test(await first.textContent('#game')), 'answer box hidden + «read again» message');
  ok(/ശരിയുത്തരം:/.test(await first.textContent('#game .wrongans')) && (await first.textContent('#game .rightans')) === rightTxt, 'wrong typed answer: the RIGHT answer is shown in writing: «' + rightTxt + '»');
  await shot(first, '3b-wrong-answer-shows-right-answer.png');
  await readOk(first); ok(await noOpts(first) && (await first.inputValue('#ansIn')) === '', 'after the re-read the box is back, empty, still no options');
  ok((await first.textContent('#game .rightans')) === rightTxt, 'the right answer stays on screen while typing it');
  ok((await G(A)).rt[s.turn] === t1, 're-reading after a wrong answer does not change the reading time');
  await answer(first, true, '  ' + rightTxt.toLowerCase() + ' . ');
  s = await until(A, s => s.dr && s.dr[(first === P1 ? id1 : id2)] === 1, 8000);
  ok(s.dr[first === P1 ? id1 : id2] === 1 && s.turn === s.order[1], 'right answer: door 1 opens, turn passes to the next player');
  // second player reads fast
  await readOk(second); await answer(second, true);
  s = await until(A, s => s.rnd === 2, 8000);
  const fastId = s.rt[id1] < s.rt[id2] ? id1 : id2;
  ok(s.rnd === 2 && s.order[0] === fastId && s.turn === fastId, 'round 2 order: fastest reader first (' + s.order.map(i => i === id1 ? 'P1' : 'P2').join(',') + ')');
  const waiter = pg(s.order[1]); await waiter.waitForTimeout(500);
  ok(/വാതിൽ 1 തുറന്നു/.test(await waiter.textContent('#game')) && (await waiter.$$('.order .orow')).length === 2, 'others see «door 1 opened» + the order list with times');
  await shot(waiter, '4-door-opened-typed.png', true);
  await shot(A, '7-admin-room-view.png', true);
  ok(/ശരി:/.test(await A.textContent('#game')) && !!(await A.$('[data-act=skip]')), 'admin sees the question + right answer and a skip button');
  // admin skips one turn
  const before = s.turn; await A.click('[data-act=skip]'); s = await until(A, s => s.turn !== before, 6000);
  ok(s.turn !== before, 'admin skipped a turn');
  // play doors 1-4 until both players stand at door 5 (a lone door-5 player is skipped by the admin so the other can catch up)
  for (let i = 0; i < 40; i++) {
    s = await G(A); if (s.phase !== 'play') break;
    if (s.dr[id1] === 4 && s.dr[id2] === 4 && s.ti === 0 && !Object.keys(s.fr).length) break;
    const p = pg(s.turn);
    if (s.dr[s.turn] === 4) { const t0 = s.turn; await A.click('[data-act=skip]'); await until(A, x => x.turn !== t0, 6000); continue; }
    await p.waitForSelector('[data-act=readNow]', { timeout: 8000 }); await readOk(p); await answer(p, true);
    await until(A, x => x.phase !== 'play' || x.turn !== s.turn || (x.dr[s.turn] || 0) > (s.dr[s.turn] || 0), 8000);
  }
  s = await G(A); ok(s.phase === 'play' && s.dr[id1] === 4 && s.dr[id2] === 4, 'both players stand at door 5 (4 doors opened each), nobody has won yet');
  // ---- FINAL ROUND, attempt A: everybody wrong
  const fq0 = {}; const fqOf = async p => (await G(p)).fq;
  let cur = s.turn, curP = pg(cur), other = cur === id1 ? id2 : id1, otherP = pg(other);
  await curP.waitForSelector('[data-act=readNow]', { timeout: 8000 });
  ok(/നിധി വാതിൽ/.test(await curP.textContent('#game')) && !!(await curP.$('#finBanner')), 'door 5: banner «💰 നിധി വാതിൽ» with the rules for the player');
  ok(/നിങ്ങൾക്ക് മാത്രമുള്ള/.test(await curP.textContent('#finBanner')) && /ശരിയുത്തരം കാണിക്കില്ല/.test(await curP.textContent('#finBanner')) && /ഏറ്റവും വേഗം/.test(await curP.textContent('#finBanner')), 'banner says: own question, no hint on a wrong answer, fastest wins');
  const f1 = (await fqOf(A)); fq0[cur] = f1[cur];
  const shared = s.qs.slice(0, 4); ok(!!f1[cur] && shared.indexOf(f1[cur]) < 0, 'door 5 question is not one of the 4 shared questions');
  await readOk(curP); const rq = await curQ(curP); const rightTxt5 = rq.o[rq.a];
  await answer(curP, false);
  s = await until(A, x => x.turn === other, 8000);
  ok(s.turn === other && s.dr[cur] === 4 && s.fr[cur] && s.fr[cur].k === 'w', 'door 5 wrong answer: door stays shut, the turn passes to the next player at once ' + JSON.stringify({ t: s.turn === other, cur, other, dr: s.dr, fr: s.fr, last: s.last, rd: s.rd }));
  await curP.waitForTimeout(600); const wtxt = await curP.textContent('#game');
  ok(!(await curP.$('.rightans')) && !(await curP.$('.wrongans')) && (rightTxt5.length < 6 || wtxt.indexOf(rightTxt5) < 0), 'door 5 wrong answer: the correct answer is NOT shown anywhere (hint «' + rightTxt5 + '» hidden)');
  ok(/ഉത്തരം തെറ്റി! അടുത്ത കളിക്കാരന് അവസരം/.test(await curP.textContent('#finWrong')), 'door 5 wrong answer: notice «ഉത്തരം തെറ്റി! അടുത്ത കളിക്കാരന് അവസരം.»');
  await shot(curP, '5a-final-round-wrong-no-hint.png', true);
  await otherP.waitForSelector('#finWrong', { timeout: 8000 }).catch(() => {}); ok(/തെറ്റി/.test(await otherP.textContent('#game')) && /നിധി വാതിൽ/.test(await otherP.textContent('#game')), 'the other player sees the wrong-answer notice and the treasure-round note');
  await otherP.waitForSelector('[data-act=readNow]', { timeout: 8000 }); const f2 = await fqOf(A); fq0[other] = f2[other];
  ok(!!f2[other] && f2[other] !== f1[cur] && shared.indexOf(f2[other]) < 0, 'door 5: the other player got a DIFFERENT question');
  await readOk(otherP); await answer(otherP, false);
  s = await until(A, x => x.rnd > s.rnd, 8000);
  ok(s.phase === 'play' && s.dr[id1] === 4 && s.dr[id2] === 4 && !Object.keys(s.fr).length, 'everybody wrong: the final round repeats (results reset, nobody won)');
  // ---- attempt B: the first player answers right but slowly, the second right and fast -> the second wins
  cur = s.turn; curP = pg(cur); other = cur === id1 ? id2 : id1; otherP = pg(other);
  await curP.waitForSelector('[data-act=readNow]', { timeout: 8000 });
  const f3 = await fqOf(A); ok(f3[cur] && f3[cur] !== fq0[cur] && f3[cur] !== fq0[other], 'repeat round: a fresh question (' + (f3[cur] !== fq0[cur]) + ')');
  await curP.waitForTimeout(2500); await readOk(curP); await answer(curP, true);
  s = await until(A, x => x.turn === other, 8000);
  ok(s.phase === 'play' && s.dr[cur] === 5 && s.fr[cur].k === 'r' && s.fr[cur].t >= 2500, 'first right answer opens door 5 (' + (s.fr[cur] && s.fr[cur].t) + ' ms) but the game is NOT over: the other player still gets his turn');
  await otherP.waitForSelector('[data-act=readNow]', { timeout: 8000 });
  const f4 = await fqOf(A); ok(f4[other] && f4[other] !== f3[cur], 'the second player has his own question');
  await readOk(otherP); await answer(otherP, true);
  s = await until(A, s => s.phase === 'done', 8000);
  ok(s.phase === 'done' && s.win === other && s.dr[other] === 5, 'the FASTER right answer wins the treasure even though the other answered first');
  const wp = otherP, lp = curP; await wp.waitForSelector('#result:not([hidden])'); await wp.waitForTimeout(500);
  const rtxt = await wp.textContent('#result'); ok(/നിധി കിട്ടി/.test(rtxt) && /നിധി റൗണ്ടിൽ ഏറ്റവും വേഗം/.test(rtxt), 'treasure win screen (winner)');
  const chips = await wp.$$eval('#result .fchip', a => a.map(x => x.textContent.trim()));
  ok(chips.length === 2 && chips.every(c => /^✅ \d+\.\d സെ$/.test(c)), 'win screen shows both final-round results with times: ' + chips.join(' | '));
  const tw = parseFloat(chips[0].replace(/[^\d.]/g, '')), tl = parseFloat(chips[1].replace(/[^\d.]/g, '')); ok(tw < tl, 'winner time ' + tw + ' s < slower player ' + tl + ' s');
  ok(/നിധി കിട്ടിയില്ല|ഒന്നാമത്|നിധി/.test(await lp.textContent('#result')), 'the other player sees the result screen too');
  await shot(wp, '5-treasure-win.png', true);

  // ---------------- two-way question store (emulator)
  await A.evaluate(() => localStorage.removeItem('zth_session')); await A.goto(BASE + 'treasure/'); await A.waitForTimeout(1500);
  await A.click('[data-act=editor]'); await A.waitForSelector('.tiles', { timeout: 8000 });
  await A.click('[data-act=view][data-v=qs]'); await A.waitForSelector('#edQ', { timeout: 8000 });
  await A.fill('#edQ', 'ട്രഷർ ഹണ്ടിൽ ചേർത്ത ചോദ്യം?'); for (const [k, v] of ['ഒന്ന്', 'രണ്ട്', 'മൂന്ന്', 'നാല്'].entries()) await A.fill('#edO' + k, v);
  await A.check('input[name=edA][value="1"]'); await A.click('[data-act=edSave]'); await A.waitForTimeout(1500);
  const allQ = JSON.stringify((await rest('GET', 'rallyQ')).v || {});
  ok(allQ.includes('ട്രഷർ ഹണ്ടിൽ ചേർത്ത ചോദ്യം?'), 'question added in Treasure Hunt is stored in rallyQ/ (the rally store)');
  const R = await phone(b, { admin: true }); await R.goto(BASE + 'rally/'); await R.waitForTimeout(2000);
  ok(await R.evaluate(() => JSON.stringify(ZRR.qs()).includes('ട്രഷർ ഹണ്ടിൽ ചേർത്ത ചോദ്യം?')), 'Repair Rally shows the question added in Treasure Hunt');
  await R.click('[data-act=editor]'); await R.waitForSelector('.tiles', { timeout: 8000 }); await R.click('[data-act=view][data-v=qs]'); await R.waitForSelector('#edQ', { timeout: 8000 });
  await R.fill('#edQ', 'റാലിയിൽ ചേർത്ത ചോദ്യം?'); for (const [k, v] of ['എ', 'ബി', 'സി', 'ഡി'].entries()) await R.fill('#edO' + k, v);
  await R.check('input[name=edA][value="2"]'); await R.click('[data-act=edSave]');
  await A.waitForFunction(() => JSON.stringify(ZTH.qs()).includes('റാലിയിൽ ചേർത്ത ചോദ്യം?'), null, { timeout: 8000 }).then(() => ok(true, 'Treasure Hunt shows the question added in Repair Rally (live, no reload)'), () => ok(false, 'Treasure Hunt shows the rally question'));

  // ---------------- solo with computer players
  const D = await phone(b); await D.goto(BASE + 'treasure/'); await D.waitForTimeout(1200);
  await D.fill('#nameIn', 'അൻവർ'); if (await D.$('#soloBots')) await D.selectOption('#soloBots', '3').catch(() => D.fill('#soloBots', '3'));
  await D.click('[data-act=solo]'); s = await until(D, s => s.phase === 'play', 5000);
  ok(s.order.length === 4, 'solo: me + 3 computer players in the turn order');
  for (let i = 0; i < 300; i++) { s = await G(D); if (s.rnd === 2 || s.phase !== 'play') break; if (s.turn === s.me && !s.rd && (await D.$('[data-act=readNow]'))) { await D.waitForTimeout(2500); await readOk(D); await answer(D, true); } await D.waitForTimeout(400); } ok(s.rnd === 2, 'solo: computer players took their turns (round 2)');
  ok(s.order.every((id, i) => i === 0 || (s.rt[s.order[i - 1]] < 0 ? 1e12 : s.rt[s.order[i - 1]]) <= (s.rt[id] < 0 ? 1e12 : s.rt[id])), 'solo round 2 is sorted by reading time');
  await D.waitForTimeout(300); await shot(D, '6-solo-computer-players.png', true);
  await D.evaluate(() => { window.__fast = setInterval(() => { Object.values(ZTH.S.bot || {}).forEach(x => { x.at = 0; }); }, 100); });
  for (let i = 0; i < 400; i++) {
    s = await G(D); if (s.phase !== 'play') break;
    if (s.turn === s.me) { await D.waitForSelector('[data-act=readNow]'); await readOk(D); await answer(D, true); }
    await D.waitForTimeout(400);
  }
  s = await until(D, s => s.phase === 'done', 60000); ok(s.phase === 'done' && s.dr[s.win] === 5, 'solo finished: ' + (s.win === s.me ? 'I' : 'a computer player') + ' took the treasure');

  // ---------------- no speech recognition -> open in Chrome message
  const N = await phone(b, { mock: false, nosr: true }); await N.goto(BASE + 'treasure/'); await N.waitForTimeout(1000);
  await N.fill('#nameIn', 'ടെസ്റ്റ്'); if (await N.$('#soloBots')) await N.selectOption('#soloBots', '1').catch(() => {});
  await N.click('[data-act=solo]'); await N.evaluate(() => { setInterval(() => { Object.values(ZTH.S.bot || {}).forEach(x => { x.at = 0; }); }, 100); });
  await until(N, s => s.turn === s.me, 30000); await N.waitForTimeout(400);
  ok(!!(await N.$('#rdIn')) && /ടൈപ്പ് ചെയ്താൽ മതി/.test(await N.textContent('#game')), 'no Web Speech API (v1.4.0): the typing box + note instead of a blocker');

  for (const p of [H, A, P1, P2, R, D, N]) if (p.errs.length) ok(false, 'page errors: ' + p.errs.join(' || '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e && e.stack); process.exit(2); });
