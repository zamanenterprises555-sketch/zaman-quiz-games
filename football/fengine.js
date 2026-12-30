/* Zaman Football Quiz v2 - match rules. Pure functions, the same for Solo (local) and rooms (Firebase transaction).
 * Questions: the SAME sets as Repair Rally / Cricket / Treasure Hunt (../rally/questions.js + approved custom sets in rallyQ/), read with
 * the rally engine (window.Engine). Rooms in Firebase footballRooms/ (the football path; rules unchanged: v === 1, host, status, players),
 * new rooms are marked gm: 'fq2' (old v1 football rooms are refused by the new app).
 * Match (hub v2.4.0):
 * v2.1.0: a typed answer is checked by the idea of the right answer (fanswer.js); after every attack / penalty kick (RES_MS = 5 s, the clock keeps running)
 *  everybody sees the result list: per player right / wrong with the typed and the right answer, timeout, or «attack ended before he answered».
 *  1. computer toss: the ball goes to one team.
 *  2. every member of the team with the ball gets a DIFFERENT question of the chosen set, no options: he types the answer within 1 minute
 *     (ANS_MS), all at the same time, each on his own phone. No answer in 1 minute = wrong.
 *  3. everybody right = GOAL. One wrong = the ball goes to the other team (same rule), until a goal.   [v2.2.0 and before]
 *  4. after a goal the ball goes to the team that conceded.
 * v2.3.0 (hub v2.7.6): SAVE & COUNTER-SHOT ROTATION (replaces 3 and 4):
 *  3. kickoff: the team with the ball (A) answers; everybody right = a SHOT on the other team's (B) goal. NO goal yet: fresh questions go
 *     to B at once, to save and counter-shoot.
 *  4. save & counter-shot: B everybody right = SAVE + COUNTER-SHOT: B saves and the same turn is a shot back at A's goal; then A tries to
 *     save + counter-shoot, and so on, back and forth, as long as every team gets every question right.
 *  4b. on ANY turn (kickoff shot or save & counter-shot): one wrong answer (or no answer in 1 minute) = that team CONCEDES: the other team
 *     gets +1 goal. After a goal the rally is over and the OTHER team (the team that scored) starts the next kickoff (v2.3.1).
 * v2.4.0 (replaces the Save & Counter-Shot rotation):
 *  - every attacker right = a SHOT by the LAST correct answerer. The defending team has 5 s to press Save.
 *    The first defender gets one question: right = save; wrong or no answer in 1 minute = goal for the shooter.
 *    Nobody presses Save = goal for the shooter.
 *  - an attacker answers wrong = SELF-GOAL: the other team +1 goal.
 *  - 1 minute without finishing the attack = the opposing team has 3 s to press Shoot; first press = goal, no press = pass.
 *  - after every chance the other team answers next. Penalties stay as before.
 *  5. 20 minutes on a real clock (answer typing time counts). Half time at 10:00 (the attack in progress finishes first); at half time the
 *     admin may change the set. 2nd half: the team that did not start the 1st half gets the ball. At 20:00 the attack in progress
 *     finishes, then the match ends.
 *  6. questions of the set rotate; a question asked once is never asked again in this match. Not enough new questions for the team =
 *     the clock stops and the admin is asked to change the set.
 *  7. draw at 20:00 = penalty shootout: 5 kicks per team, one player per kick (team members in turn), a question, typed answer in 1 minute,
 *     right = goal. Still level after 5 = sudden death (pairs), at most 10 kicks per team, then a draw. */
(function (root) {
  'use strict';
  var R = root.Engine || (typeof module !== 'undefined' && module.exports ? require('../rally/engine.js') : null);
  var MAX_TEAM = 11, ROOM_V = 1, GM = 'fq2', ANS_MS = 60000, GRACE_MS = 1500, GAME_MS = 20 * 60000, HALF_MS = 10 * 60000,
    TOSS_MS = 4000, RES_MS = 5000, SAVE_MS = 5000, SHOOT_MS = 3000, HT_AUTO_MS = 5 * 60000, PENS = 5, PEN_MAX = 10, MAX_PLAYERS = 40;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rnd(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pool(qs, name) { var a = (qs || {})[name] || []; return a.map(function (q, i) { return R.isMcq(q) ? name + '|' + (q && q.id ? '#' + q.id : i) : null; }).filter(Boolean); }
  function playable(qs, name) { return !!name && R.setPlayable(qs, name) && pool(qs, name).length >= 6; }
  function other(t) { return t === 'a' ? 'b' : 'a'; }
  function teamIds(room, t) {
    return Object.keys(room.players || {}).filter(function (id) { return room.players[id].role === t && (id !== room.adm || !!room.ap); })
      .sort(function (x, y) { return (room.players[x].joinedAt || 0) - (room.players[y].joinedAt || 0) || (x < y ? -1 : 1); });
  }
  function newRoom(o) {
    var r = { v: ROOM_V, gm: GM, code: o.code, host: o.pid, createdAt: o.now || 0, solo: !!o.solo, status: 'lobby', set: o.set || 'OPTIONAL QUESTIONS 1', players: {} };
    if (o.adm) r.adm = o.adm; if (o.sa) r.sa = 1;
    r.players[o.pid] = { name: o.name, role: o.adm === o.pid ? 's' : (o.role || 'a'), online: true, joinedAt: o.now || 0 };
    if (R.validPh(o.ph)) r.players[o.pid].ph = o.ph; if (o.th) r.players[o.pid].th = o.th;
    return r;
  }
  function normalize(room) {
    if (!room) return room;
    room.players = room.players || {}; room.ban = room.ban || {};
    Object.keys(room.players).forEach(function (id) { var p = room.players[id]; if (!p || !p.name) { delete room.players[id]; return; } if (!p.role) p.role = 's'; });
    var g = room.g;
    if (g) {
      g.used = g.used || []; g.ta = g.ta || []; g.tb = g.tb || []; g.nm = g.nm || {}; g.log = g.log || []; g.sc = g.sc || { a: 0, b: 0 }; g.sc.a = +g.sc.a || 0; g.sc.b = +g.sc.b || 0;
      if (g.cur) { g.cur.qs = g.cur.qs || {}; g.cur.ans = g.cur.ans || {}; }
      if (g.pen) { g.pen.a = g.pen.a || []; g.pen.b = g.pen.b || []; }
    }
    return room;
  }
  function isAdmin(room, by) { return by === 'solo' || (!!room.adm && by === room.adm); }
  function team(g, t) { return t === 'a' ? g.ta : g.tb; }
  function teamOf(g, id) { return g.ta.indexOf(id) >= 0 ? 'a' : g.tb.indexOf(id) >= 0 ? 'b' : ''; }
  // the match clock (ms of play): runs from the kick-off of each half, stops at half time / while waiting for a new set
  function clock(g, now) { if (!g) return 0; return g.run ? (g.base || 0) + Math.max(0, now - (g.k || now)) : (g.base || 0); }
  function pause(g, now) { g.base = clock(g, now); g.run = 0; }
  function go(g, now) { g.k = now; g.run = 1; }
  function unused(qs, g) { return pool(qs, g.set).filter(function (x) { return g.used.indexOf(x) < 0; }); }
  function pick(qs, g, n, salt) { var un = unused(qs, g); if (un.length < n) return null; return shuffle(un, rnd(((g.seed || 1) + salt * 7919) >>> 0)).slice(0, n); }
  function finish(room, w, by) { var g = room.g; pause(g, g.at || 0); g.res = { w: w, by: by }; g.phase = 'done'; g.cur = null; room.status = 'finished'; }
  // the next step after a result / the toss / half time
  function nextStep(room, now, qs) {
    var g = room.g; g.at = now;
    if (g.pen) return nextKick(room, now, qs);
    var c = clock(g, now);
    {
    if (g.half === 1 && c >= HALF_MS) { pause(g, now); g.base = HALF_MS; g.phase = 'half'; g.cur = null; return; }
    if (g.half === 2 && c >= GAME_MS) {
      pause(g, now); g.cur = null;
      if (g.sc.a !== g.sc.b) return finish(room, g.sc.a > g.sc.b ? 'a' : 'b', 'goals');
      g.pen = { f: rnd((g.seed || 1) + 99)() < 0.5 ? 'a' : 'b', a: [], b: [] }; g.pen.t = g.pen.f;
      return nextKick(room, now, qs);
    }
    }
    var ids = team(g, g.poss), refs = pick(qs, g, ids.length, (g.att || 0) + 1);
    if (!refs) { pause(g, now); g.phase = 'noq'; g.cur = null; return; }
    if (!g.run) go(g, now);
    g.att = (g.att || 0) + 1;
    var m = {}; ids.forEach(function (id, i) { m[id] = refs[i]; g.used.push(refs[i]); });
    g.shot = ''; g.rl = 0;
    g.cur = { n: g.att, t: g.poss, at: now, qs: m, ans: {}, defs: team(g, other(g.poss)).slice() }; g.phase = 'q';
  }
  function penDone(g) { // winner of the shootout ('a' / 'b'), 'tie', or '' (go on)
    var P = g.pen, na = P.a.length, nb = P.b.length, ga = P.a.filter(Boolean).length, gb = P.b.filter(Boolean).length;
    if (na <= PENS && nb <= PENS) {
      if (ga + (PENS - na) < gb) return 'b'; if (gb + (PENS - nb) < ga) return 'a';
      if (na < PENS || nb < PENS) return '';
    }
    if (na !== nb) return '';
    if (ga !== gb) return ga > gb ? 'a' : 'b';
    return na >= PEN_MAX ? 'tie' : '';
  }
  function nextKick(room, now, qs) {
    var g = room.g, P = g.pen, w = penDone(g);
    if (w) return finish(room, w === 'tie' ? '' : w, w === 'tie' ? 'tie' : 'pens');
    var ids = team(g, P.t), kicker = ids[P[P.t].length % ids.length], refs = pick(qs, g, 1, 1000 + P.a.length + P.b.length);
    if (!refs) { g.phase = 'noq'; g.cur = null; return; }
    g.used.push(refs[0]); var m = {}; m[kicker] = refs[0];
    g.cur = { n: P.a.length + P.b.length + 1, t: P.t, at: now, qs: m, ans: {}, pen: 1 }; g.phase = 'q';
  }
  function playerStats(g) {
    var ps = (g && g.ps) || {}, rows = [], max = 0;
    if (!g) return { rows: rows, fools: [], max: 0 };
    (g.ta || []).map(function (id) { return [id, 'a']; }).concat((g.tb || []).map(function (id) { return [id, 'b']; })).forEach(function (x) {
      var v = ps[x[0]] || {}, row = { id: x[0], t: x[1], goals: +v.goals || 0, saves: +v.saves || 0, own: +v.own || 0 };
      rows.push(row); if (row.own > max) max = row.own;
    });
    return { rows: rows, fools: max ? rows.filter(function (x) { return x.own === max; }).map(function (x) { return x.id; }) : [], max: max };
  }
  function addStat(g, id, key) {
    g.ps = g.ps || {};
    var v = g.ps[id] || (g.ps[id] = { goals: 0, saves: 0, own: 0 });
    v[key] = (+v[key] || 0) + 1;
  }
  // end of a chance: the other team always answers next
  function endChance(room, now, kind, who, why) {
    var g = room.g, c = g.cur, t = c.t, by = '', k = kind;
    if (kind === 'goal' || kind === 'timeoutGoal') { by = kind === 'goal' ? t : other(t); addStat(g, who, 'goals'); k = 'goal'; }
    else if (kind === 'own') { by = other(t); addStat(g, who, 'own'); k = 'goal'; }
    else if (kind === 'save') addStat(g, who, 'saves');
    if (by) g.sc[by]++;
    g.poss = other(t); g.shot = ''; g.rl = 0;
    var l = { k: k, t: t, at: now, n: c.n, pen: 0, qs: c.qs, ans: c.ans, c: clock(g, now), kind: kind };
    if (by) l.by = by;
    if (who) l.p = who;
    if (c.shooter) l.shooter = c.shooter;
    if (c.saver) {
      l.saver = c.saver;
      if (c.sq) { l.sq = c.sq; if (c.sa) l.sa = c.sa; }
    }
    if (why) l.why = why;
    g.last = l;
    var wrong = [], slow = [];
    Object.keys(c.ans || {}).forEach(function (id) { var x = c.ans[id]; if (x.t) slow.push(id); else if (!x.ok) wrong.push(id); });
    var le = { n: c.n, t: t, k: k, c: clock(g, now), w: wrong.slice(0, 11), o: slow.slice(0, 11), kind: kind };
    if (by) le.by = by; if (who) le.p = who;
    g.log.push(le); if (g.log.length > 60) g.log = g.log.slice(-60);
    g.cur = null; g.phase = 'res'; g.until = now + RES_MS; g.at = now;
  }
  function beginSaves(room, now) {
    var g = room.g, c = g.cur;
    c.shooter = c.lastOk || Object.keys(c.qs)[0];
    c.st = 'shot'; c.dl = now + SAVE_MS; g.at = now;
  }
  function beginTimeoutShoot(room, now) {
    var g = room.g, c = g.cur;
    Object.keys(c.qs).forEach(function (id) { if (!c.ans[id]) c.ans[id] = { ok: false, t: 1, ms: ANS_MS, x: '' }; });
    c.st = 'shoot'; c.dl = now + SHOOT_MS; g.at = now;
  }
  function giveSaveQuestion(room, now, qs) {
    var g = room.g, c = g.cur, refs = pick(qs, g, 1, 5000 + (g.att || 0));
    if (!refs) { pause(g, now); g.phase = 'noq'; g.at = now; return false; }
    c.sq = refs[0]; g.used.push(refs[0]); c.st = 'save'; c.saveAt = now; c.dl = now + ANS_MS;
    g.phase = 'q'; g.at = now; return true;
  }
  function resolve(room, now, qs) { // penalty kick is over (penalties unchanged)
    var g = room.g, c = g.cur, ids = Object.keys(c.qs), t = c.t;
    var allOk = ids.every(function (id) { return c.ans[id] && c.ans[id].ok; });
    g.pen[t].push(allOk ? 1 : 0); g.pen.t = other(t);
    if (allOk) { g.ps = g.ps || {}; var v = g.ps[ids[0]] || (g.ps[ids[0]] = { goals: 0, saves: 0, own: 0 }); v.pen = (+v.pen || 0) + 1; }
    g.last = { k: allOk ? 'goal' : 'miss', t: t, at: now, n: c.n, pen: 1, qs: c.qs, ans: c.ans, c: clock(g, now) };
    g.cur = null; g.phase = 'res'; g.until = now + RES_MS; g.at = now;
  }
  function qOf(qs, ref) { var x = R.qOf(qs, ref); return x && x.q; }
  function ansLate(room, now) {
    var g = room.g; if (!g || g.phase !== 'q' || !g.cur) return false;
    var c = g.cur;
    if (c.pen) return now - c.at > ANS_MS + GRACE_MS;
    if (c.st === 'shot' || c.st === 'shoot') return now > c.dl;
    if (c.st === 'save') return now - c.saveAt > ANS_MS;
    return now - c.at > ANS_MS;
  }
  function activeRef(c, id) {
    if (!c) return '';
    if (c.st === 'save') return c.saver === id ? c.sq || '' : '';
    if (c.st) return '';
    return (c.qs && c.qs[id]) || '';
  }
  function stepDue(room, now) { var g = room.g; if (!g || room.status !== 'playing') return false; if (g.phase === 'toss' || g.phase === 'res') return now >= (g.until || 0); if (g.phase === 'half') return now - (g.at || 0) >= HT_AUTO_MS; return false; }
  function attackers(room) { var g = room.g; if (!g || !g.cur) return []; if (g.cur.st === 'save') return [g.cur.saver]; if (g.cur.st) return []; return Object.keys(g.cur.qs); }

  // v2.5.0 (hub): room.ap = the admin plays too (lobby toggle, locked at the start); late join: a newcomer / spectator asks (players[id].rq = 1),
  // the admin approves ('admit') or removes ('kick'); g.jn = the last newcomer (everybody sees «<name> കളിയിൽ ചേർന്നു»), g.lj = late joiners.
  function reduce(roomIn, a, qs) {
    var room = normalize(clone(roomIn)), P = room.players, g = room.g, t = a.type, now = a.now || 0;
    function err(m) { return { error: m }; }
    function done() { return { room: room }; }
    if (t === 'join') {
      if (!a.pid) return err('?');
      var p = P[a.pid], ph = R.validPh(a.ph) ? a.ph : '';
      if (room.ban[a.pid] || (ph && room.ban['n' + ph])) return err('അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കിയിരിക്കുന്നു');
      var dup = ph ? Object.keys(P).filter(function (id) { return id !== a.pid && P[id].ph === ph; })[0] : null;
      if (dup) { if (room.status !== 'lobby' || P[dup].online) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); delete P[dup]; }
      if (p) { p.online = true; if (a.name) p.name = String(a.name).slice(0, 20); if (a.th) p.th = a.th; if (ph && room.status === 'lobby') p.ph = ph; if (!room.solo && p.role !== 's' && !R.validPh(p.ph) && room.status === 'lobby') p.role = 's'; return done(); }
      if (Object.keys(P).length >= MAX_PLAYERS) return err('റൂം നിറഞ്ഞു');
      var tm = teamIds(room, 'a').length <= teamIds(room, 'b').length ? 'a' : 'b';
      var asP = room.status === 'lobby' && !a.spec && a.pid !== room.adm && (room.solo || !!ph) && teamIds(room, tm).length < MAX_TEAM;
      P[a.pid] = { name: String(a.name || 'കളിക്കാരൻ').slice(0, 20), role: asP ? tm : 's', online: true, joinedAt: now };
      if (ph) P[a.pid].ph = ph; if (a.th) P[a.pid].th = a.th;
      if (!room.solo && room.g && room.status === 'playing' && !a.spec && a.pid !== room.adm && ph && P[a.pid].role === 's') P[a.pid].rq = 1; // v2.5.0 late join: asks the admin
      return done();
    }
    if (t === 'role') { // a: team A, b: team B, s: spectator. Self in the lobby, or the admin for anybody.
      var who = a.pid || a.by, pp = P[who];
      if (!pp || room.status !== 'lobby') return err('ലോബിയിൽ മാത്രം മാറ്റാം');
      if (who !== a.by && !isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      if (a.role === 'a' || a.role === 'b') {
        if (who === room.adm && !room.ap) return err('അഡ്മിൻ കളിക്കില്ല. ആദ്യം «🎮 ഞാനും കളിക്കുന്നു» ഓൺ ചെയ്യുക');
        if (R.validPh(a.ph) && who === a.by) { if (Object.keys(P).some(function (id) { return id !== who && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); pp.ph = a.ph; }
        if (!room.solo && !R.validPh(pp.ph)) return err('കളിക്കാൻ പേരും 10 അക്ക ഫോൺ നമ്പറും വേണം');
        if (pp.role !== a.role && teamIds(room, a.role).length >= MAX_TEAM) return err('ഈ ടീമിൽ 11 പേർ ആയി');
        pp.role = a.role;
      } else { pp.role = 's'; if (who === room.adm) delete room.ap; }
      return done();
    }
    if (t === 'setSet') { // lobby, half time, or when the set ran out
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      if (!(room.status === 'lobby' || (room.status === 'playing' && g && (g.phase === 'half' || g.phase === 'noq')))) return err('ഇപ്പോൾ സെറ്റ് മാറ്റാൻ പറ്റില്ല (ഹാഫ് ടൈമിൽ മാറ്റാം)');
      if (!playable(qs, a.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു');
      room.set = a.set; if (g && room.status === 'playing') g.set = a.set;
      return done();
    }
    if (t === 'kick') {
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      var kp = P[a.pid]; if (!kp || a.pid === room.adm) return err('?');
      if (room.status === 'playing' && g && teamOf(g, a.pid)) {
        // v2.5.0: a late joiner may be removed while he is not in the attack / penalty kick now
        if (!(g.lj && g.lj[a.pid]) || (g.cur && g.cur.qs && g.cur.qs[a.pid]) || (g.cur && g.cur.saver === a.pid)) return err('കളി നടക്കുമ്പോൾ കളിക്കാരനെ നീക്കാൻ പറ്റില്ല. ആദ്യം കളി നിർത്തുക');
        ['ta', 'tb'].forEach(function (k) { var i = g[k].indexOf(a.pid); if (i >= 0) g[k].splice(i, 1); }); delete g.lj[a.pid];
      }
      room.ban[a.pid] = 1; if (kp.ph) room.ban['n' + kp.ph] = 1; delete P[a.pid];
      return done();
    }
    if (t === 'ap') { // v2.5.0: «🎮 ഞാനും കളിക്കുന്നു» - the admin plays as a normal player (lobby only; off = the old way)
      if (!isAdmin(room, a.by) || room.solo || !room.adm) return err('അഡ്മിന് മാത്രം');
      if (room.status !== 'lobby') return err('കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല');
      var apl = P[room.adm]; if (!apl) return err('?');
      if (!a.on) { delete room.ap; apl.role = 's'; return done(); }
      if (R.validPh(a.ph)) { if (Object.keys(P).some(function (id) { return id !== room.adm && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); apl.ph = a.ph; }
      if (!R.validPh(apl.ph)) return err('കളിക്കാൻ നിങ്ങളുടെ 10 അക്ക മൊബൈൽ നമ്പർ വേണം');
      room.ap = 1; var tm2 = teamIds(room, 'a').length <= teamIds(room, 'b').length ? 'a' : 'b';
      if (teamIds(room, tm2).length >= MAX_TEAM) { delete room.ap; return err('രണ്ട് ടീമിലും 11 പേർ ആയി'); }
      apl.role = tm2;
      return done();
    }
    if (t === 'req') { // v2.5.0: a spectator / newcomer asks to join the running game; the admin approves ('admit')
      var rp = P[a.by]; if (!rp || room.solo || !g || room.status !== 'playing') return err('?');
      if (a.by === room.adm || (g.ta.indexOf(a.by) >= 0 || g.tb.indexOf(a.by) >= 0)) return err('?');
      if (R.validPh(a.ph)) { if (room.ban['n' + a.ph]) return err('അഡ്മിൻ ഈ നമ്പർ നീക്കിയിരിക്കുന്നു'); if (Object.keys(P).some(function (id) { return id !== a.by && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); rp.ph = a.ph; }
      if (!R.validPh(rp.ph)) return err('കളിക്കാൻ പേരും 10 അക്ക ഫോൺ നമ്പറും വേണം');
      rp.rq = 1; return done();
    }
    if (t === 'admit') { // v2.5.0: the admin lets a newcomer into the running game: team = a.team (default: the smaller team); plays from the next attack (never mid-attack)
      if (!isAdmin(room, a.by) || !g || room.status !== 'playing') return err('അഡ്മിന് മാത്രം');
      var np = P[a.pid]; if (!np || !np.rq || a.pid === room.adm || (g.ta.indexOf(a.pid) >= 0 || g.tb.indexOf(a.pid) >= 0)) return err('?');
      var nt = a.team === 'a' || a.team === 'b' ? a.team : (g.ta.length <= g.tb.length ? 'a' : 'b');
      if (team(g, nt).length >= MAX_TEAM) return err('ഈ ടീമിൽ 11 പേർ ആയി');
      team(g, nt).push(a.pid); np.role = nt; delete np.rq; g.nm[a.pid] = String(np.name || '').slice(0, 20);
      g.lj = g.lj || {}; g.lj[a.pid] = 1; g.jn = { id: a.pid, n: String(np.name || '').slice(0, 20), k: (g.jn && +g.jn.k || 0) + 1, at: now };
      return done();
    }
    if (t === 'start') {
      if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം');
      var A = teamIds(room, 'a'), B = teamIds(room, 'b');
      if (!A.length || !B.length) return err('രണ്ട് ടീമിലും കുറഞ്ഞത് ഒരാൾ വേണം');
      if (!playable(qs, room.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു');
      if (pool(qs, room.set).length < Math.max(A.length, B.length)) return err('ഈ സെറ്റിൽ ടീമിലെ എല്ലാവർക്കും കൊടുക്കാൻ ചോദ്യം പോരാ');
      var r = rnd(a.seed || 1), coin = r() < 0.5 ? 'a' : 'b';
      if (a.tw === 'a' || a.tw === 'b') coin = a.tw; // tests
      g = room.g = { set: room.set, seed: (a.seed || 1) >>> 0, ta: A, tb: B, nm: {}, sc: { a: 0, b: 0 }, tw: coin, first: coin, poss: coin, half: 1, phase: 'toss', until: now + TOSS_MS, at: now, run: 0, base: 0, k: 0, att: 0, used: [], log: [], startAt: now, shot: '', rl: 0, rv: 4, ps: {} };
      A.concat(B).forEach(function (id) { g.nm[id] = String(P[id].name || '').slice(0, 20); });
      room.status = 'playing'; room.gn = (+room.gn || 0) + 1; return done();
    }
    if (t === 'reset') { if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം'); room.status = 'lobby'; room.g = null; return done(); }
    if (!g || room.status !== 'playing') return err('?');
    if (!g.rv) { // a match started with the previous version: continue with alternating chances
      g.rv = 4; g.shot = ''; g.rl = 0; g.ps = g.ps || {};
      if (g.cur && !g.cur.pen) { delete g.cur.sv; delete g.cur.rl; g.cur.defs = team(g, other(g.cur.t)).slice(); }
    }
    if (t === 'next') { // anybody: the toss / result picture is over (the rules check the time); half time ends by itself after 5 minutes
      if (!stepDue(room, now)) return err('?');
      if (g.phase === 'half') return reduce(room, { type: 'resume', by: 'solo', now: now }, qs);
      nextStep(room, now, qs); return done();
    }
    if (t === 'resume') { // admin: start the 2nd half (after an optional set change) / go on with the new set
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      if (g.phase === 'half') { g.half = 2; g.base = HALF_MS; g.poss = other(g.first); g.shot = ''; g.rl = 0; go(g, now); nextStep(room, now, qs); return done(); }
      if (g.phase === 'noq') {
        if (g.cur && g.cur.saver && !g.cur.sq) {
          if (!unused(qs, g).length) return err('ഈ സെറ്റിലും പുതിയ ചോദ്യം ഇല്ല. വേറെ സെറ്റ് തിരഞ്ഞെടുക്കുക');
          go(g, now);
          giveSaveQuestion(room, now, qs); return done();
        }
        if (g.pen) { nextKick(room, now, qs); return g.phase === 'noq' ? err('ഈ സെറ്റിലും പുതിയ ചോദ്യം ഇല്ല. വേറെ സെറ്റ് തിരഞ്ഞെടുക്കുക') : done(); }
        var ids = team(g, g.poss); if (unused(qs, g).length < ids.length) return err('ഈ സെറ്റിലും മതിയായ പുതിയ ചോദ്യം ഇല്ല. വേറെ സെറ്റ് തിരഞ്ഞെടുക്കുക');
        go(g, now); nextStep(room, now, qs); return done();
      }
      return err('?');
    }
    if ((t === 'timeout' || t === 'ans' || t === 'save' || t === 'shoot') && g.cur) {
      if ((a.n != null && a.n !== g.cur.n) || (a.st != null && a.st !== (g.cur.st || 'attack'))) return err('ഈ അവസരം കഴിഞ്ഞു');
    }
    if (t === 'timeout') { // anybody may say the time is over; the rules check the time
      if (!ansLate(room, now)) return err('?');
      var tc = g.cur;
      if (tc.pen) {
        Object.keys(tc.qs).forEach(function (id) { if (!tc.ans[id]) tc.ans[id] = { ok: false, t: 1, ms: ANS_MS, x: '' }; });
        resolve(room, now, qs);
      } else if (tc.st === 'shot') endChance(room, now, 'goal', tc.shooter, 'noSave');
      else if (tc.st === 'save') { tc.sa = { ok: false, t: 1, ms: ANS_MS, x: '' }; endChance(room, now, 'goal', tc.shooter, 'saveTimeout'); }
      else if (tc.st === 'shoot') endChance(room, now, 'pass', '', 'noShoot');
      else beginTimeoutShoot(room, now);
      return done();
    }
    if (t === 'save' || t === 'shoot') {
      var bc = g.cur;
      if (g.phase !== 'q' || !bc || bc.pen || bc.st !== (t === 'save' ? 'shot' : 'shoot')) return err('ഈ അവസരം കഴിഞ്ഞു');
      var bp = a.pid || a.by, bpl = P[bp];
      if (!bpl || teamOf(g, bp) !== other(bc.t) || (bc.defs && bc.defs.indexOf(bp) < 0)) return err('ഇത് എതിർ ടീമിനുള്ള അവസരമാണ്');
      if (!(a.by === bp || (room.solo && (a.by === 'solo' || bpl.bot)))) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (now > bc.dl) {
        if (t === 'save') endChance(room, now, 'goal', bc.shooter, 'noSave');
        else endChance(room, now, 'pass', '', 'noShoot');
        return done();
      }
      if (t === 'shoot') endChance(room, now, 'timeoutGoal', bp, 'timeoutShoot');
      else { bc.saver = bp; giveSaveQuestion(room, now, qs); }
      return done();
    }
    if (t === 'ans') { // one typed answer (checked in the phone), one try
      if (g.phase !== 'q' || !g.cur) return err('?');
      var pid = a.pid || a.by, pl = P[pid];
      if (!activeRef(g.cur, pid)) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (!(a.by === pid || (room.solo && (a.by === 'solo' || (pl && pl.bot))))) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (g.cur.st === 'save') {
        var sv = g.cur;
        if (now - sv.saveAt > ANS_MS) { sv.sa = { ok: false, t: 1, ms: ANS_MS, x: '' }; endChance(room, now, 'goal', sv.shooter, 'saveTimeout'); return done(); }
        sv.sa = { ok: !!a.ok, ms: Math.max(0, now - sv.saveAt), x: String(a.typed == null ? '' : a.typed).replace(/\s+/g, ' ').trim().slice(0, 80) };
        if (sv.sa.ok) endChance(room, now, 'save', pid, '');
        else endChance(room, now, 'goal', sv.shooter, 'saveWrong');
        return done();
      }
      if (g.cur.ans[pid]) return err('ഉത്തരം ഇതിനകം നൽകി');
      var late = ansLate(room, now);
      if (!g.cur.pen && late) { beginTimeoutShoot(room, now); return done(); }
      g.cur.ans[pid] = { ok: !!a.ok && !late, ms: Math.max(0, now - g.cur.at), x: String(a.typed == null ? '' : a.typed).replace(/\s+/g, ' ').trim().slice(0, 80) }; if (late) g.cur.ans[pid].t = 1; // x = what he typed (shown to everybody after the attack)
      var ids2 = Object.keys(g.cur.qs);
      if (g.cur.pen) { resolve(room, now, qs); return done(); }
      if (!g.cur.ans[pid].ok) { endChance(room, now, 'own', pid, 'wrong'); return done(); } // one wrong ends the attack at once: self-goal
      g.cur.lastOk = pid; // transaction order decides who answered last, even when two answers have the same time
      if (ids2.every(function (id) { return !!g.cur.ans[id]; })) beginSaves(room, now);
      return done();
    }
    return err('?');
  }
  function botAns(skill, r) { r = r || Math.random; var sk = skill || 0.7; return { ok: r() < sk, ms: Math.round(5000 + r() * 20000) }; }
  function mmss(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  var api = { SAVE_MS: SAVE_MS, SHOOT_MS: SHOOT_MS, playerStats: playerStats, activeRef: activeRef, MAX_TEAM: MAX_TEAM, ROOM_V: ROOM_V, GM: GM, ANS_MS: ANS_MS, GRACE_MS: GRACE_MS, GAME_MS: GAME_MS, HALF_MS: HALF_MS, TOSS_MS: TOSS_MS, RES_MS: RES_MS, HT_AUTO_MS: HT_AUTO_MS, PENS: PENS, PEN_MAX: PEN_MAX,
    pool: pool, playable: playable, other: other, teamIds: teamIds, newRoom: newRoom, normalize: normalize, isAdmin: isAdmin, team: team, teamOf: teamOf, clock: clock, unused: unused,
    penDone: penDone, reduce: reduce, ansLate: ansLate, stepDue: stepDue, attackers: attackers, botAns: botAns, qOf: qOf, clone: clone, shuffle: shuffle, rnd: rnd, mmss: mmss };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FQ = api;
})(this);
