const fs = require('fs'); global.window = global;
// node tests/football.rotation.test.js : Football Quiz v2.4.0 — shots, saves, self-goals, timeout Shoot, alternating chances
eval(fs.readFileSync(__dirname + '/../rally/questions.js', 'utf8').replace('const questionSets', 'global.questionSets'));
global.Engine = require('../rally/engine.js'); const F = require('../football/fengine.js');
let fails = 0, passes = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; else passes++; };
const QS = questionSets, SET = 'OPTIONAL QUESTIONS 1', SET2 = 'OPTIONAL QUESTIONS 2';
let T = 1000;
function mk(na, nb, opt) {
  opt = opt || {};
  let room = F.newRoom({ code: 'ABC123', pid: 'adm', name: 'Admin', now: 1, adm: 'adm', set: SET });
  const R = (a) => { const r = F.reduce(room, Object.assign({ now: a.now != null ? a.now : T }, a), QS); if (!r.error) room = r.room; return r; };
  for (let i = 0; i < na; i++) R({ type: 'join', pid: 'a' + i, name: 'A' + i, ph: '98000000' + (10 + i), by: 'a' + i });
  for (let i = 0; i < nb; i++) R({ type: 'join', pid: 'b' + i, name: 'B' + i, ph: '97000000' + (10 + i), by: 'b' + i });
  for (let i = 0; i < na; i++) R({ type: 'role', role: 'a', pid: 'a' + i, by: 'adm' });
  for (let i = 0; i < nb; i++) R({ type: 'role', role: 'b', pid: 'b' + i, by: 'adm' });
  if (opt.ap) { R({ type: 'ap', on: true, ph: '9900000001', by: 'adm' }); }
  return { R, get room() { return room; }, set room(v) { room = v; }, get g() { return room.g; } };
}
function kick(m, tw) { const r = m.R({ type: 'start', seed: 12345, tw, by: 'adm' }); if (r.error) return r; T += F.TOSS_MS; return m.R({ type: 'next', by: 'a0' }); }
const vm = require('vm');
const stat = (m, id) => F.playerStats(m.g).rows.find(x => x.id === id) || { goals: 0, saves: 0, own: 0 };
const score = m => m.g.sc.a + '-' + m.g.sc.b;
const act = (m, type, id, extra) => m.R(Object.assign({ type, pid: id, by: id }, extra || {}));
function fresh(na = 3, nb = 2, tw = 'a') { const m = mk(na, nb); const r = kick(m, tw); if (r.error) throw new Error(r.error); return m; }
function shot(m) {
  const ids = Object.keys(m.g.cur.qs).reverse();
  for (const id of ids) { const r = act(m, 'ans', id, { ok: true }); if (r.error) throw new Error(r.error); }
  return ids[ids.length - 1];
}
function expire(m) { T = m.g.cur.dl + 1; return m.R({ type: 'timeout', by: 'adm' }); }
function after(m) { T = Math.max(T, m.g.until || 0); return m.R({ type: 'next', by: 'b0' }); }
function nextOk(m, previous, label) {
  const expected = F.other(previous);
  after(m);
  ok(m.g.phase === 'q' && m.g.cur && m.g.cur.t === expected && !m.g.cur.st, label + ': other team answers next');
}
function finish(m, type) { // finish one chance in a chosen way
  const t = m.g.cur.t, d = F.team(m.g, F.other(t));
  if (type === 'own') act(m, 'ans', Object.keys(m.g.cur.qs)[0], { ok: false });
  else if (type === 'shoot' || type === 'pass') {
    T = m.g.cur.at + F.ANS_MS + 1; m.R({ type: 'timeout', by: 'adm' });
    if (type === 'shoot') act(m, 'shoot', d[0]); else expire(m);
  } else {
    shot(m);
    if (type === 'goal') expire(m);
    else { act(m, 'save', d[0]); act(m, 'ans', d[0], { ok: type === 'save' }); }
  }
  return t;
}

// ---- last correct answerer
let m = fresh(); m.R({ type: 'join', pid: 'spec', name: 'Spectator', by: 'spec', spec: true });
ok(m.g.cur.t === 'a' && !m.g.cur.st, 'toss winner starts');
act(m, 'ans', 'a2', { ok: true }); act(m, 'ans', 'a0', { ok: true });
ok(m.g.phase === 'q' && !m.g.cur.st, 'waiting for every attacker');
act(m, 'ans', 'a1', { ok: true });
ok(m.g.phase === 'q' && m.g.cur.st === 'shot' && m.g.cur.shooter === 'a1' && score(m) === '0-0', 'all correct = shot immediately; last correct answerer is shooter, even at the same timestamp');
ok(!!act(m, 'save', 'a0').error && !!act(m, 'save', 'adm').error && !!act(m, 'save', 'spec').error, 'attackers, admin spectator and spectators cannot save');
ok(!!m.R({ type: 'save', pid: 'b1', by: 'b0' }).error, 'nobody can press Save for another player');
ok(!!act(m, 'ans', 'b0', { ok: true }).error, 'defender must press Save before answering');

// ---- successful save
T += 4000;
let r = act(m, 'save', 'b1');
ok(!r.error && m.g.cur.st === 'save' && m.g.cur.saver === 'b1' && !!m.g.cur.sq, 'first defender to press Save within 5 s gets a question');
ok(!Object.values(m.g.cur.qs).includes(m.g.cur.sq) && m.g.cur.sq.startsWith(SET + '|'), 'save question is a fresh question from the same shared set');
ok(!!act(m, 'save', 'b0').error && !!act(m, 'ans', 'b0', { ok: true }).error, 'only the first saver can answer');
T += 2000; ok(!!m.R({ type: 'timeout', by: 'adm' }).error && m.g.cur.st === 'save', 'the 5 s click timer ends once Save is pressed');
act(m, 'ans', 'b1', { ok: true });
ok(m.g.phase === 'res' && m.g.last.kind === 'save' && score(m) === '0-0' && stat(m, 'b1').saves === 1 && stat(m, 'a1').goals === 0, 'correct save answer = save, no goal');
ok(!m.g.shot, 'successful save is not a counter-shot');
nextOk(m, 'a', 'save');

// ---- no Save click
m = fresh(); let shooter = shot(m); const dl = m.g.cur.dl;
ok(dl === T + 5000, 'Save window is 5 seconds');
T = dl; ok(!!m.R({ type: 'timeout', by: 'adm' }).error, 'Save still possible through the end of 5 seconds');
T = dl + 1; act(m, 'save', 'b0');
ok(m.g.last.kind === 'goal' && m.g.last.by === 'a' && m.g.last.p === shooter && score(m) === '1-0' && stat(m, shooter).goals === 1, 'late Save = goal for the last correct answerer');
ok(!!m.R({ type: 'timeout', by: 'adm' }).error && score(m) === '1-0', 'the same chance cannot score twice');
nextOk(m, 'a', 'goal');
m = fresh(); shooter = shot(m); expire(m);
ok(score(m) === '1-0' && stat(m, shooter).goals === 1, 'no Save click within 5 s = goal to last answerer');

// ---- wrong save
m = fresh(); shooter = shot(m); act(m, 'save', 'b0'); act(m, 'ans', 'b0', { ok: false });
ok(score(m) === '1-0' && stat(m, shooter).goals === 1 && stat(m, 'b0').saves === 0 && stat(m, 'b0').own === 0, 'wrong Save answer = goal to last answerer, not a self-goal');
nextOk(m, 'a', 'wrong save');
m = fresh(); shooter = shot(m); act(m, 'save', 'b0'); T += F.ANS_MS + 1; m.R({ type: 'timeout', by: 'adm' });
ok(score(m) === '1-0' && stat(m, shooter).goals === 1 && stat(m, 'b0').own === 0, 'saver does not answer in 1 minute = goal to shooter');

// ---- self-goal
m = fresh(); act(m, 'ans', 'a0', { ok: true }); act(m, 'ans', 'a2', { ok: false });
ok(m.g.last.kind === 'own' && m.g.last.p === 'a2' && m.g.last.by === 'b' && score(m) === '0-1', 'wrong answer = other team gets a goal');
ok(stat(m, 'a2').own === 1 && stat(m, 'a0').own === 0 && F.playerStats(m.g).rows.every(x => x.goals === 0), 'self-goal recorded only for the player who answered wrong');
ok(!!act(m, 'ans', 'a1', { ok: true }).error, 'attack ends at the wrong answer');
nextOk(m, 'a', 'self-goal');

// ---- 1 minute no answer
m = fresh(); let at = m.g.cur.at;
ok(!!m.R({ type: 'timeout', by: 'b0', now: at + 60000 }).error, 'no timeout during the minute');
T = at + 60001; m.R({ type: 'timeout', by: 'b0' });
ok(m.g.phase === 'q' && m.g.cur.st === 'shoot' && m.g.cur.dl === T + 3000 && score(m) === '0-0', '1 minute with no answer opens a 3 second Shoot window');
ok(!!act(m, 'shoot', 'a0').error && !!act(m, 'shoot', 'adm').error, 'only the opposing team can press Shoot');
T += 2900; r = act(m, 'shoot', 'b1');
ok(!r.error && score(m) === '0-1' && stat(m, 'b1').goals === 1, 'first opposing player pressing Shoot within 3 s scores');
ok(!!act(m, 'shoot', 'b0').error && score(m) === '0-1', 'second Shoot press does not score');
nextOk(m, 'a', 'timeout Shoot');

m = fresh(); finish(m, 'pass');
ok(m.g.last.kind === 'pass' && score(m) === '0-0', 'nobody presses Shoot in 3 s = no goal');
nextOk(m, 'a', 'timeout pass');
m = fresh(); T = m.g.cur.at + 60001; m.R({ type: 'timeout', by: 'b0' }); T += 3001; act(m, 'shoot', 'b0');
ok(score(m) === '0-0' && m.g.last.kind === 'pass' && m.g.poss === 'b', 'late Shoot press = no goal, ball passes');
m = fresh(); act(m, 'ans', 'a0', { ok: true }); T = m.g.cur.at + 60001; act(m, 'ans', 'a1', { ok: false });
ok(m.g.cur.st === 'shoot' && stat(m, 'a1').own === 0 && m.g.cur.ans.a0.ok, 'late answer or unfinished attack opens Shoot without recording a self-goal');

// ---- stale clicks and Firebase round trips
m = fresh(); shot(m); const n0 = m.g.cur.n;
m.room = F.normalize(JSON.parse(JSON.stringify(m.room), (k, v) => v === null ? undefined : v));
finishSave();
function finishSave() { act(m, 'save', 'b0'); act(m, 'ans', 'b0', { ok: true }); }
after(m); shot(m);
ok(!!act(m, 'save', 'a0', { n: n0, st: 'shot' }).error && m.g.cur.st === 'shot', 'a stale button press from an earlier chance is rejected');

// ---- halftime and full time wait for the current chance
m = fresh(1, 1); T += F.HALF_MS + 1000; m.g.cur.at = T; shot(m);
ok(m.g.phase === 'q' && m.g.cur.st === 'shot', 'shot after 10:00 is still played');
act(m, 'save', 'b0'); ok(m.g.cur.st === 'save', 'save can start after 10:00');
act(m, 'ans', 'b0', { ok: true }); after(m);
ok(m.g.phase === 'half' && !m.g.run, 'half time once the chance is over');
ok(!m.R({ type: 'setSet', set: SET2, by: 'adm' }).error && m.g.set === SET2, 'admin changes the set at half time');
m.R({ type: 'resume', by: 'adm' });
ok(m.g.half === 2 && m.g.cur.t === 'b' && Object.values(m.g.cur.qs).every(x => x.startsWith(SET2 + '|')), 'second half starts for the other team with the new set');
T += F.HALF_MS + 1000; T = Math.max(T, m.g.cur.at + 60001); m.R({ type: 'timeout', by: 'a0' });
ok(m.room.status === 'playing' && m.g.cur.st === 'shoot', 'full time waits for the Shoot window');
act(m, 'shoot', 'a0'); after(m);
ok(m.room.status === 'finished', 'match ends after the final chance');
ok(m.g.pen || m.g.res, 'level score still leads to penalties');

// ---- questions run out during a save
m = mk(2, 2); kick(m, 'a');
F.pool(QS, SET).forEach(x => { if (!m.g.used.includes(x)) m.g.used.push(x); });
shot(m); ok(m.g.cur.st === 'shot', 'shot works with the last questions');
r = act(m, 'save', 'b1');
ok(!r.error && m.g.phase === 'noq' && !m.g.run && m.g.cur.saver === 'b1', 'no question left for Save: pause and keep the chosen saver');
ok(!!m.R({ type: 'resume', by: 'adm' }).error, 'cannot resume Save without new questions');
m.R({ type: 'setSet', set: SET2, by: 'adm' }); r = m.R({ type: 'resume', by: 'adm' });
ok(!r.error && m.g.phase === 'q' && m.g.cur.st === 'save' && m.g.cur.saver === 'b1' && m.g.cur.sq.startsWith(SET2 + '|') && m.g.run, 'resume gives the same saver a question from the new set');
act(m, 'ans', 'b1', { ok: true }); ok(m.g.last.kind === 'save', 'resumed save works');

// ---- previous version match continues
m = fresh(1, 1); delete m.g.rv; delete m.g.cur.defs; m.g.shot = 'b'; m.g.cur.sv = 1;
act(m, 'ans', 'a0', { ok: false });
ok(m.g.last.kind === 'own' && m.g.poss === 'b', 'a match from the previous version continues with the new rules');

// ---- solo
let s = F.newRoom({ code: 'SOLO', pid: 'me', name: 'Me', now: 1, solo: true, set: SET, role: 'a' });
s.players.c1 = { name: 'cbot', role: 'b', bot: true, skill: 0.7, online: true, joinedAt: 3 };
const S = (a) => { const x = F.reduce(s, Object.assign({ now: 5000 }, a), QS); if (!x.error) s = x.room; return x; };
S({ type: 'start', seed: 5, tw: 'b', by: 'solo', now: 10 }); S({ type: 'next', by: 'solo', now: 4010 });
S({ type: 'ans', pid: 'c1', ok: true, by: 'c1' });
ok(s.g.cur.st === 'shot' && s.g.cur.shooter === 'c1', 'solo: computer shot');
S({ type: 'save', pid: 'me', by: 'me', now: 6000 }); S({ type: 'ans', pid: 'me', ok: true, by: 'me', now: 7000 });
ok(s.g.last.kind === 'save' && s.g.poss === 'a' && F.playerStats(s.g).rows.find(x => x.id === 'me').saves === 1, 'solo: player saves, then his team answers');

// ---- end screen
function endScreen(room) {
  const ui = fs.readFileSync(__dirname + '/../football/src/ui.js', 'utf8');
  const part = ui.slice(ui.indexOf('function statsHtml(g)'), ui.indexOf('function logHtml(r)'));
  const result = ui.slice(ui.indexOf('function renderResult()'));
  const root = {};
  const ctx = {
    T: F, S: { room, me: 'a0', solo: false }, TN: { a: 'ടീം A', b: 'ടീം B' }, TC: { a: 'A', b: 'B' },
    esc: x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    nm: id => room.players[id] ? room.players[id].name : room.g.nm[id],
    $: () => root, amAdmin: () => true, trophySvg: () => '', resList: () => '', logHtml: () => '', academyBtn: () => ''
  };
  vm.createContext(ctx); vm.runInContext(part + result + '\nrenderResult();', ctx);
  return root.innerHTML;
}
function end(m) {
  m.g.phase = 'res'; m.g.cur = null; m.g.half = 2; m.g.run = 0; m.g.base = F.GAME_MS; m.g.until = T;
  if (m.g.sc.a === m.g.sc.b) m.g.sc.a++; // avoid penalties; this test only ends the match
  after(m);
}
m = fresh(2, 2);
shot(m); expire(m); after(m); // A0 scores? reverse order: a1 then a0
finish(m, 'save'); after(m); // B shoots, a0 saves
finish(m, 'own'); after(m);
let st = F.playerStats(m.g);
ok(st.fools.join() === 'a0' && st.max === 1, 'player with most self-goals gets Fool of The Game');
let html = endScreen(m.room);
end(m);
html = endScreen(m.room);
ok(m.room.status === 'finished' && html.includes('id="playerStats"') && html.includes('Fool of The Game'), 'end screen shows player statistics and Fool of The Game');
ok(st.rows.every(x => html.includes('data-pid="' + x.id + '"')), 'end screen lists every player');
ok(html.includes('<td class="sg">1</td><td class="ss">1</td><td class="so">1</td>'), 'end screen shows goals, saves and self-goals for each player');

m = fresh(2, 2); end(m); html = endScreen(m.room);
ok(F.playerStats(m.g).fools.length === 0 && html.includes('ആരും സെൽഫ് ഗോൾ അടിച്ചില്ല'), 'no Fool of The Game when nobody scored a self-goal');
m = fresh(2, 2); finish(m, 'own'); after(m); finish(m, 'own');
st = F.playerStats(m.g); end(m); html = endScreen(m.room);
const award = html.slice(html.indexOf('id="foolAward"'), html.indexOf('id="playerStats"'));
ok(st.fools.slice().sort().join() === 'a0,b0' && award.includes('A0') && award.includes('B0'), 'tie: end screen shows every tied player as Fool of The Game');

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
