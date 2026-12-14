/* Zaman Cricket Quiz v2 - match rules. Pure functions, the same for Solo (local) and rooms (Firebase transaction).
 * Questions: the SAME sets as Repair Rally / Treasure Hunt (../rally/questions.js + approved custom sets in rallyQ/), read with
 * the rally engine (window.Engine). Rooms in Firebase rooms/ (the cricket path; rules unchanged: v === 2), marked gm: 'cq2'.
 * Match: 2 teams (a / b), 1-11 players each, captains. Toss -> winner's captain picks bat / bowl. 5 overs (30 balls) per innings,
 * wickets = team size (last man stands alone). Bowling captain picks the bowler for every over (same bowler two overs in a row
 * only with the captain's explicit allow). The bowler picks any unused question of the set.
 * Batting step 1 (shot): 4 options, 10 s. Wrong option or > 10 s = clean bowled. Right option: time sets the runs
 * (<=2 s 6 lofted, <=4 s 4, <=6 s 3, <=8 s 2, <=10 s 1). Step 2 (verify, v2.1.0: NO microphone / reading step): type the answer
 * within 2 min 30 s (ANS_MS), one try. Right = the runs. Wrong or time over = out: caught (6-run lofted shot) or run out (4, 3, 2, 1).
 * The 60 s idle skip does NOT apply during the typed answer (the player has the whole 2:30).
 * Strike changes on 1 and 3 runs and at the end of the over. 2nd innings: the chase wins the moment runs >= target. */
(function (root) {
  'use strict';
  var R = root.Engine || (typeof module !== 'undefined' && module.exports ? require('../rally/engine.js') : null);
  var OVERS = 5, BALLS = 6, MAX_TEAM = 11, ROOM_V = 2, GM = 'cq2', SHOT_MS = 10000, GRACE_MS = 1500, SKIP_MS = 60000, ANS_MS = 150000, MAX_PLAYERS = 40;
  var ZONES = [[2000, 6], [4000, 4], [6000, 3], [8000, 2], [10000, 1]];
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rnd(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pool(qs, name) { var a = (qs || {})[name] || []; return a.map(function (q, i) { return R.isMcq(q) ? name + '|' + (q && q.id ? '#' + q.id : i) : null; }).filter(Boolean); }
  function playable(qs, name) { return !!name && R.setPlayable(qs, name) && pool(qs, name).length >= 6; }
  function runsFor(ms) { for (var i = 0; i < ZONES.length; i++) if (ms <= ZONES[i][0]) return ZONES[i][1]; return 0; }
  function other(t) { return t === 'a' ? 'b' : 'a'; }
  function teamIds(room, t) {
    return Object.keys(room.players || {}).filter(function (id) { return room.players[id].role === t && (id !== room.adm || !!room.ap); })
      .sort(function (x, y) { return (room.players[x].joinedAt || 0) - (room.players[y].joinedAt || 0) || (x < y ? -1 : 1); });
  }
  function newRoom(o) {
    var r = { v: ROOM_V, gm: GM, code: o.code, host: o.pid, createdAt: o.now || 0, solo: !!o.solo, status: 'lobby', set: o.set || 'OPTIONAL QUESTIONS 1', players: {}, cap: {} };
    if (o.adm) r.adm = o.adm; if (o.sa) r.sa = 1;
    r.players[o.pid] = { name: o.name, role: o.adm === o.pid ? 's' : (o.role || 'a'), online: true, joinedAt: o.now || 0 };
    if (R.validPh(o.ph)) r.players[o.pid].ph = o.ph; if (o.th) r.players[o.pid].th = o.th;
    return r;
  }
  function normInn(I) {
    I = I || {}; ['runs', 'wk', 'balls'].forEach(function (k) { I[k] = +I[k] || 0; });
    I.batted = I.batted || []; I.outs = I.outs || {}; I.bs = I.bs || {}; I.bw = I.bw || {}; I.log = I.log || []; I.ov = I.ov || []; I.st = I.st || ''; I.ns = I.ns || ''; I.bowler = I.bowler || ''; I.prev = I.prev || '';
    return I;
  }
  function normalize(room) {
    if (!room) return room;
    room.players = room.players || {}; room.ban = room.ban || {}; room.cap = room.cap || {};
    Object.keys(room.players).forEach(function (id) { var p = room.players[id]; if (!p || !p.name) { delete room.players[id]; return; } if (!p.role) p.role = 's'; });
    var g = room.g;
    if (g) { g.used = g.used || []; g.ta = g.ta || []; g.tb = g.tb || []; g.nm = g.nm || {}; g.I = g.I || []; if (g.I[0]) g.I[0] = normInn(g.I[0]); if (g.I[1]) g.I[1] = normInn(g.I[1]); }
    return room;
  }
  function isAdmin(room, by) { return by === 'solo' || (!!room.adm && by === room.adm); }
  function team(g, t) { return t === 'a' ? g.ta : g.tb; }
  function inn(g) { return g.I[(g.inn || 1) - 1]; }
  function capOf(room, t) { var g = room.g; return (g && g.cap && g.cap[t]) || room.cap[t] || ''; }
  // who must act now (a player id) and what
  function actor(room) {
    var g = room.g; if (!g || room.status !== 'racing') return '';
    var I = inn(g);
    if (g.phase === 'choose') return capOf(room, g.tw);
    if (g.phase === 'openers' || g.phase === 'next') return capOf(room, I.bat);
    if (g.phase === 'bowler') return capOf(room, I.bowl);
    if (g.phase === 'bowl') return I.bowler;
    if (g.phase === 'shot' || g.phase === 'verify') return I.st;
    return '';
  }
  function canAct(room, a) { var who = actor(room); return !!who && (a.by === who || isAdmin(room, a.by) || (room.solo && room.players[who] && room.players[who].bot)); }
  function bowlers(g, I) { return team(g, I.bowl).filter(function (id) { return !(g.nb && g.nb[id]); }); } // v2.5.0: a late joiner bowls only after the captain allows it
  function maxW(g, t) { return team(g, t).length; }
  function unbatted(g, I) { return team(g, I.bat).filter(function (id) { return I.batted.indexOf(id) < 0; }); }
  function oversTxt(balls) { return Math.floor(balls / BALLS) + (balls % BALLS ? '.' + (balls % BALLS) : ''); }
  function startInnings(room, n, bat) {
    var g = room.g; g.inn = n; g.I[n - 1] = normInn({ bat: bat, bowl: other(bat) }); if (g.nb) g.nb = {}; // the innings switch: a late joiner of the old bowling team now bats
    g.phase = 'openers'; autoSteps(room);
  }
  // steps with only one possible choice happen by themselves
  function autoSteps(room) {
    var g = room.g, I = inn(g);
    for (var guard = 0; guard < 4; guard++) {
      if (g.phase === 'openers' && team(g, I.bat).length === 1) { setOpeners(g, I, team(g, I.bat)[0], ''); continue; }
      if (g.phase === 'next' && unbatted(g, I).length === 1 && !I.st) { comeIn(g, I, unbatted(g, I)[0]); continue; }
      if (g.phase === 'bowler' && bowlers(g, I).length === 1) { I.bowler = bowlers(g, I)[0]; I.prev = I.bowler; I.ov = []; g.phase = 'bowl'; continue; }
      break;
    }
  }
  function setOpeners(g, I, st, ns) { I.st = st; I.ns = ns || ''; I.batted.push(st); if (ns) I.batted.push(ns); [st, ns].forEach(function (id) { if (id) I.bs[id] = { r: 0, b: 0 }; }); g.phase = 'bowler'; }
  function comeIn(g, I, id) { I.st = id; I.batted.push(id); I.bs[id] = { r: 0, b: 0 }; if (g.ovEnd) swap(I); g.ovEnd = 0; g.phase = g.needBowler ? 'bowler' : 'bowl'; g.needBowler = 0; }
  function swap(I) { if (I.ns) { var t = I.st; I.st = I.ns; I.ns = t; } }
  function result(room) {
    var g = room.g, I2 = g.I[1], b1 = g.I[0].bat, b2 = I2.bat;
    if (I2.runs >= g.tgt) g.res = { w: b2, by: 'wk', n: maxW(g, b2) - I2.wk };
    else if (I2.runs === g.tgt - 1) g.res = { w: '', by: 'tie', n: 0 };
    else g.res = { w: b1, by: 'runs', n: g.tgt - 1 - I2.runs };
    g.phase = 'done'; room.status = 'finished';
  }
  // one ball is over: k = '6','4','3','2','1','0' (runs) or 'cb','co','ro' (out)
  function ball(room, k, now) {
    var g = room.g, I = inn(g), runs = /^\d$/.test(k) ? +k : 0, out = !/^\d$/.test(k), st = I.st, bw = I.bowler, c = g.cur || {};
    I.balls++; I.runs += runs; I.ov.push(k);
    I.bs[st] = I.bs[st] || { r: 0, b: 0 }; I.bs[st].r += runs; I.bs[st].b++;
    I.bw[bw] = I.bw[bw] || { r: 0, w: 0, b: 0 }; I.bw[bw].r += runs; I.bw[bw].b++; if (out) I.bw[bw].w++;
    I.log.push({ o: Math.floor((I.balls - 1) / BALLS), b: ((I.balls - 1) % BALLS) + 1, bw: bw, bt: st, k: k, ms: c.ms || 0 });
    g.last = { k: k, bt: st, bw: bw, at: now, inn: g.inn, n: I.balls };
    g.cur = null; g.act = now;
    if (runs === 1 || runs === 3) swap(I);
    var overEnd = I.balls % BALLS === 0;
    if (out) { I.wk++; I.outs[st] = k; I.st = ''; }
    // chase over?
    if (g.inn === 2 && I.runs >= g.tgt) { result(room); return; }
    var allOut = I.wk >= maxW(g, I.bat), inningsEnd = allOut || I.balls >= OVERS * BALLS;
    if (inningsEnd) {
      if (g.inn === 1) { g.tgt = I.runs + 1; startInnings(room, 2, I.bowl); g.brk = now; return; }
      result(room); return;
    }
    if (overEnd) I.prev = bw;
    if (out) {
      if (unbatted(g, I).length) { g.phase = 'next'; g.ovEnd = overEnd ? 1 : 0; g.needBowler = overEnd ? 1 : 0; autoSteps(room); return; }
      I.st = I.ns; I.ns = ''; // last man stands alone
    }
    if (overEnd) { swap(I); I.ov = []; I.bowler = ''; g.phase = 'bowler'; autoSteps(room); return; }
    g.phase = 'bowl';
  }
  function qOf(qs, ref) { var x = R.qOf(qs, ref); return x && x.q; }
  function idle(room, now) { var g = room.g; return !!g && room.status === 'racing' && now - (g.act || 0) >= (g.phase === 'verify' ? ANS_MS + GRACE_MS + SKIP_MS : SKIP_MS); }
  function ansLate(room, now) { var g = room.g; return !!g && g.phase === 'verify' && !!g.cur && now - (g.cur.vat || g.cur.at || 0) > ANS_MS + GRACE_MS; }
  function shotLate(room, now) { var g = room.g; return !!g && g.phase === 'shot' && g.cur && now - g.cur.at > SHOT_MS + GRACE_MS; }

  // v2.5.0 (hub): room.ap = the admin plays too (lobby toggle, locked at the start); late join: a newcomer / spectator asks (players[id].rq = 1),
  // the admin approves ('admit') or removes ('kick'); g.jn = the last newcomer (everybody sees «<name> കളിയിൽ ചേർന്നു»), g.lj = late joiners.
  function reduce(roomIn, a, qs) {
    var room = normalize(clone(roomIn)), P = room.players, g = room.g, t = a.type, now = a.now || 0, I = g && g.I.length ? inn(g) : null;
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
      if (!room.solo && room.g && room.status === 'racing' && !a.spec && a.pid !== room.adm && ph && P[a.pid].role === 's') P[a.pid].rq = 1; // v2.5.0 late join: asks the admin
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
        if (pp.role !== a.role && room.cap[pp.role] === who) delete room.cap[pp.role];
        pp.role = a.role;
      } else { if (room.cap[pp.role] === who) delete room.cap[pp.role]; pp.role = 's'; if (who === room.adm) delete room.ap; }
      return done();
    }
    if (t === 'cap') {
      if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം');
      if (!P[a.pid] || P[a.pid].role !== a.team) return err('ആ ടീമിലെ കളിക്കാരനെ തിരഞ്ഞെടുക്കുക');
      room.cap[a.team] = a.pid; return done();
    }
    if (t === 'setSet') { if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം'); if (!playable(qs, a.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു'); room.set = a.set; return done(); }
    if (t === 'kick') {
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      var kp = P[a.pid]; if (!kp || a.pid === room.adm) return err('?');
      if (room.status === 'racing' && g && (g.ta.indexOf(a.pid) >= 0 || g.tb.indexOf(a.pid) >= 0)) {
        // v2.5.0: a late joiner may be removed while he is not batting / bowling now and has not batted in this innings
        if (!(g.lj && g.lj[a.pid]) || (I && (I.st === a.pid || I.ns === a.pid || I.bowler === a.pid || I.batted.indexOf(a.pid) >= 0)) || (g.cur && (g.cur.st === a.pid || g.cur.bw === a.pid))) return err('കളി നടക്കുമ്പോൾ കളിക്കാരനെ നീക്കാൻ പറ്റില്ല. ആദ്യം കളി നിർത്തുക');
        ['ta', 'tb'].forEach(function (k) { var i = g[k].indexOf(a.pid); if (i >= 0) g[k].splice(i, 1); }); if (g.nb) delete g.nb[a.pid]; delete g.lj[a.pid];
      }
      room.ban[a.pid] = 1; if (kp.ph) room.ban['n' + kp.ph] = 1; ['a', 'b'].forEach(function (x) { if (room.cap[x] === a.pid) delete room.cap[x]; }); delete P[a.pid];
      return done();
    }
    if (t === 'ap') { // v2.5.0: «🎮 ഞാനും കളിക്കുന്നു» - the admin plays as a normal player (lobby only; off = the old way)
      if (!isAdmin(room, a.by) || room.solo || !room.adm) return err('അഡ്മിന് മാത്രം');
      if (room.status !== 'lobby') return err('കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല');
      var apl = P[room.adm]; if (!apl) return err('?');
      if (!a.on) { if (room.cap && room.cap[apl.role] === room.adm) delete room.cap[apl.role]; delete room.ap; apl.role = 's'; return done(); }
      if (R.validPh(a.ph)) { if (Object.keys(P).some(function (id) { return id !== room.adm && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); apl.ph = a.ph; }
      if (!R.validPh(apl.ph)) return err('കളിക്കാൻ നിങ്ങളുടെ 10 അക്ക മൊബൈൽ നമ്പർ വേണം');
      room.ap = 1; var tm2 = teamIds(room, 'a').length <= teamIds(room, 'b').length ? 'a' : 'b';
      if (teamIds(room, tm2).length >= MAX_TEAM) { delete room.ap; return err('രണ്ട് ടീമിലും 11 പേർ ആയി'); }
      apl.role = tm2;
      return done();
    }
    if (t === 'req') { // v2.5.0: a spectator / newcomer asks to join the running game; the admin approves ('admit')
      var rp = P[a.by]; if (!rp || room.solo || !g || room.status !== 'racing') return err('?');
      if (a.by === room.adm || (g.ta.indexOf(a.by) >= 0 || g.tb.indexOf(a.by) >= 0)) return err('?');
      if (R.validPh(a.ph)) { if (room.ban['n' + a.ph]) return err('അഡ്മിൻ ഈ നമ്പർ നീക്കിയിരിക്കുന്നു'); if (Object.keys(P).some(function (id) { return id !== a.by && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); rp.ph = a.ph; }
      if (!R.validPh(rp.ph)) return err('കളിക്കാൻ പേരും 10 അക്ക ഫോൺ നമ്പറും വേണം');
      rp.rq = 1; return done();
    }
    if (t === 'admit') { // v2.5.0: the admin lets a newcomer into the running game: team = a.team (default: the smaller team); end of that team's batting order
      if (!isAdmin(room, a.by) || !g || room.status !== 'racing') return err('അഡ്മിന് മാത്രം');
      var np = P[a.pid]; if (!np || !np.rq || a.pid === room.adm || (g.ta.indexOf(a.pid) >= 0 || g.tb.indexOf(a.pid) >= 0)) return err('?');
      var nt = a.team === 'a' || a.team === 'b' ? a.team : (g.ta.length <= g.tb.length ? 'a' : 'b');
      if (team(g, nt).length >= MAX_TEAM) return err('ഈ ടീമിൽ 11 പേർ ആയി');
      team(g, nt).push(a.pid); np.role = nt; delete np.rq; g.nm[a.pid] = String(np.name || '').slice(0, 20);
      g.lj = g.lj || {}; g.lj[a.pid] = 1; g.jn = { id: a.pid, n: String(np.name || '').slice(0, 20), k: (g.jn && +g.jn.k || 0) + 1, at: now };
      if (I && I.bowl === nt && g.phase !== 'done') { g.nb = g.nb || {}; g.nb[a.pid] = 1; } // joins the bowling team: bowls only after the captain allows it (from the next over)
      return done();
    }
    if (t === 'start') {
      if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം');
      var A = teamIds(room, 'a'), B = teamIds(room, 'b');
      if (!A.length || !B.length) return err('രണ്ട് ടീമിലും കുറഞ്ഞത് ഒരാൾ വേണം');
      if (!playable(qs, room.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു');
      if (A.indexOf(room.cap.a) < 0) room.cap.a = A[0]; if (B.indexOf(room.cap.b) < 0) room.cap.b = B[0];
      var r = rnd(a.seed || 1), coin = r() < 0.5 ? 'h' : 't', call = r() < 0.5 ? 'h' : 't';
      g = room.g = { set: room.set, seed: (a.seed || 1) >>> 0, ta: A, tb: B, cap: { a: room.cap.a, b: room.cap.b }, nm: {}, coin: coin, call: call, tw: coin === call ? 'a' : 'b', phase: 'choose', I: [], used: (room.last || []).slice(), inn: 1, startAt: now, act: now };
      if (a.tw === 'a' || a.tw === 'b') g.tw = a.tw; // tests
      A.concat(B).forEach(function (id) { g.nm[id] = String(P[id].name || '').slice(0, 20); });
      room.status = 'racing'; room.gn = (+room.gn || 0) + 1; return done();
    }
    if (t === 'reset') { if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം'); if (g) room.last = g.used.slice(-30); room.status = 'lobby'; room.g = null; return done(); }
    if (!g || room.status !== 'racing') return err('?');
    if (t === 'skip') { // the admin at any time, anybody after 60 s without activity: a captain step is done automatically, a ball = dot ball
      if (a.phase && a.phase !== g.phase) return err('?');
      if (!isAdmin(room, a.by) && !idle(room, now)) return err('അഡ്മിന് മാത്രം');
      g.act = now;
      if (g.phase === 'choose') return reduce(room, { type: 'choose', pick: 'bat', by: 'solo', now: now }, qs);
      if (g.phase === 'openers') { var bt = team(g, I.bat); setOpeners(g, I, bt[0], bt[1] || ''); autoSteps(room); return done(); }
      if (g.phase === 'next') { comeIn(g, I, unbatted(g, I)[0]); autoSteps(room); return done(); }
      if (g.phase === 'bowler') { var bl = bowlers(g, I), pick = bl.filter(function (id) { return id !== I.prev; })[0] || bl[0]; I.bowler = pick; I.ov = []; g.phase = 'bowl'; return done(); }
      if (g.phase === 'bowl' || g.phase === 'shot' || g.phase === 'verify') { if (g.cur && g.cur.ref && g.used.indexOf(g.cur.ref) < 0) g.used.push(g.cur.ref); g.cur = g.cur || {}; ball(room, '0', now); return done(); }
      return err('?');
    }
    if (t === 'timeout') { // the 10 s (shot) or the 2:30 (typed answer) are over (anybody may say it, the rules check the time)
      if (g.phase === 'verify' && ansLate(room, now)) { g.cur.why = 't'; ball(room, g.cur.tr === 6 ? 'co' : 'ro', now); return done(); }
      if (g.phase !== 'shot' || !shotLate(room, now)) return err('?');
      g.cur.ms = now - g.cur.at; ball(room, 'cb', now); return done();
    }
    if (t === 'allowBowl') { // v2.5.0: the bowling captain lets a late joiner bowl (selectable from the next bowler choice = next over)
      if (!I || !(a.by === capOf(room, I.bowl) || room.solo)) return err('ബൗളിംഗ് ടീമിന്റെ ക്യാപ്റ്റന് മാത്രം');
      if (!g.nb || !g.nb[a.pid] || team(g, I.bowl).indexOf(a.pid) < 0) return err('?');
      delete g.nb[a.pid]; return done();
    }
    if (!canAct(room, a)) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
    g.act = now;
    if (t === 'choose') {
      if (g.phase !== 'choose' || (a.pick !== 'bat' && a.pick !== 'bowl')) return err('?');
      g.pick = a.pick; startInnings(room, 1, a.pick === 'bat' ? g.tw : other(g.tw)); return done();
    }
    if (t === 'openers') {
      if (g.phase !== 'openers') return err('?');
      var bt2 = team(g, I.bat);
      if (bt2.indexOf(a.st) < 0) return err('ബാറ്റ്സ്മാനെ തിരഞ്ഞെടുക്കുക');
      if (bt2.length >= 2 && (bt2.indexOf(a.ns) < 0 || a.ns === a.st)) return err('രണ്ട് ബാറ്റ്സ്മാൻമാരെ തിരഞ്ഞെടുക്കുക');
      setOpeners(g, I, a.st, bt2.length >= 2 ? a.ns : ''); autoSteps(room); return done();
    }
    if (t === 'next') {
      if (g.phase !== 'next') return err('?');
      if (unbatted(g, I).indexOf(a.pid) < 0) return err('ഇനി ബാറ്റ് ചെയ്യാത്ത ആളെ തിരഞ്ഞെടുക്കുക');
      comeIn(g, I, a.pid); autoSteps(room); return done();
    }
    if (t === 'bowler') {
      if (g.phase !== 'bowler') return err('?');
      if (team(g, I.bowl).indexOf(a.pid) < 0) return err('ബൗളിംഗ് ടീമിലെ ആളെ തിരഞ്ഞെടുക്കുക');
      if (g.nb && g.nb[a.pid]) return err('ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം');
      if (a.pid === I.prev && I.balls > 0 && !a.allow) return err('ഇതേ ബൗളർ തുടർച്ചയായി രണ്ടാം ഓവർ എറിയാൻ ക്യാപ്റ്റന്റെ അനുമതി വേണം');
      I.bowler = a.pid; I.ov = []; g.cons = a.pid === I.prev && I.balls > 0 ? 1 : 0; g.phase = 'bowl'; return done();
    }
    if (t === 'bowl') {
      if (g.phase !== 'bowl') return err('?');
      var pl = pool(qs, g.set); if (pl.indexOf(a.ref) < 0) return err('ഈ ചോദ്യം ഈ സെറ്റിൽ ഇല്ല');
      if (pl.every(function (x) { return g.used.indexOf(x) >= 0; })) g.used = []; // every question used: the list starts again
      if (g.used.indexOf(a.ref) >= 0) return err('ഈ ചോദ്യം ഇതിനകം എറിഞ്ഞു');
      g.used.push(a.ref); g.cur = { ref: a.ref, at: now, st: I.st, bw: I.bowler }; g.phase = 'shot'; return done();
    }
    if (t === 'shot') {
      if (g.phase !== 'shot' || !g.cur) return err('?');
      var q = qOf(qs, g.cur.ref), ms = typeof a.ms === 'number' && a.ms >= 0 ? Math.min(a.ms, now - g.cur.at + 400) : now - g.cur.at;
      if (ms < 0) ms = 0; g.cur.ms = ms;
      if (!q || +a.oi !== +q.a || ms > SHOT_MS) { ball(room, 'cb', now); return done(); }
      g.cur.tr = runsFor(ms); g.cur.vat = now; g.cur.rd = 1; g.phase = 'verify'; return done(); // straight to the typed answer (no reading step)
    }
    if (t === 'vans') { // step 2: typed answer within 2:30 (one try)
      if (g.phase !== 'verify') return err('?');
      if (ansLate(room, now)) a.ok = false, g.cur.why = 't'; // too late: out
      if (!a.ok) { g.cur.why = a.why === 'q' || a.why === 'qa' ? a.why : 'a'; ball(room, g.cur.tr === 6 ? 'co' : 'ro', now); return done(); }
      ball(room, String(g.cur.tr), now); return done();
    }
    return err('?');
  }
  // computer batsman: an outcome with realistic timing (skill 0..1)
  function botShot(skill, r) {
    r = r || Math.random; var sk = skill || 0.7;
    if (r() > 0.55 + sk * 0.35) return { ok: false, ms: 2500 + r() * 7000 };
    var x = r(), ms = x < 0.08 + sk * 0.1 ? 1200 + r() * 800 : x < 0.35 ? 2100 + r() * 1850 : x < 0.6 ? 4100 + r() * 1850 : x < 0.82 ? 6100 + r() * 1850 : 8100 + r() * 1800;
    return { ok: true, ms: Math.round(ms), ans: r() < 0.78 + sk * 0.17 };
  }
  var api = { OVERS: OVERS, BALLS: BALLS, MAX_TEAM: MAX_TEAM, ROOM_V: ROOM_V, GM: GM, SHOT_MS: SHOT_MS, GRACE_MS: GRACE_MS, SKIP_MS: SKIP_MS, ANS_MS: ANS_MS, ZONES: ZONES,
    pool: pool, playable: playable, runsFor: runsFor, other: other, teamIds: teamIds, newRoom: newRoom, normalize: normalize, isAdmin: isAdmin, actor: actor, inn: inn,
    team: team, capOf: capOf, bowlers: bowlers, unbatted: unbatted, oversTxt: oversTxt, reduce: reduce, idle: idle, shotLate: shotLate, ansLate: ansLate, botShot: botShot, qOf: qOf, clone: clone, shuffle: shuffle, rnd: rnd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CQ = api;
})(this);
