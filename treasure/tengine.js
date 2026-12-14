/* Zaman Treasure Hunt - game rules (v1). Pure functions, the same for Solo (local) and rooms (Firebase transaction).
 * Questions: the SAME sets as Repair Rally (../rally/questions.js + approved custom sets in rallyQ/), read with the
 * rally engine (window.Engine). A set is playable exactly when it is playable in the rally. Every game draws 5 random
 * questions of the chosen set (the same 5 for everyone in a room) = 5 doors; the treasure is behind door 5.
 * Turns: one player at a time, in an order. Round 1: random order. Next rounds: the fastest reader of the last turn
 * first. A turn = read the question aloud until it matches (time counted from the question shown to the FIRST correct
 * reading), then say the answer: right = the player's next door opens and the turn passes; wrong = read again (not
 * counted in the time) and answer again. No activity for 60 s: the turn is skipped (the admin can skip at any time).
 * v1.3.0 FINAL ROUND (door 5 = treasure door): every player standing at door 5 gets his OWN question (not one of the 4 shared
 * ones, not another player's). One try per turn: wrong = no right answer shown, door stays shut, the turn passes at once.
 * Right = door 5 opens for him with his answer time (turn start -> typed answer), but the game goes on until every player of
 * the round had his turn. Then the FASTEST right answer takes the treasure. Nobody right -> the final round repeats with new
 * questions. Players still at doors 1-4 play those doors normally meanwhile. */
(function (root) {
  'use strict';
  var R = root.Engine || (typeof module !== 'undefined' && module.exports ? require('../rally/engine.js') : null); // rally engine: sets, phone checks, colors
  var DOORS = 5, MAX_RACERS = 11, MIN_RACERS = 2, ROOM_V = 1, SKIP_MS = 60000, MAX_PLAYERS = 40;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rnd(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // all multiple-choice questions of a set -> refs "SET|index" or "SET|#id" (same refs as the rally)
  function pool(qs, name) {
    var a = (qs || {})[name] || [];
    return a.map(function (q, i) { return R.isMcq(q) ? name + '|' + (q && q.id ? '#' + q.id : i) : null; }).filter(Boolean);
  }
  function playable(qs, name) { return !!name && R.setPlayable(qs, name) && pool(qs, name).length >= DOORS; }
  // 5 random questions; questions of the last game(s) in this room are used only when nothing else is left
  function pick(qs, name, seed, avoid) {
    var r = rnd(seed), all = shuffle(pool(qs, name), r), av = {}; (avoid || []).forEach(function (x) { av[x] = 1; });
    var fresh = all.filter(function (x) { return !av[x]; }), old = all.filter(function (x) { return av[x]; });
    return fresh.concat(old).slice(0, DOORS);
  }
  function racerIds(room) {
    return Object.keys(room.players || {}).filter(function (id) { return room.players[id].role === 'r' && (id !== room.adm || !!room.ap); })
      .sort(function (a, b) { return (room.players[a].joinedAt || 0) - (room.players[b].joinedAt || 0) || (a < b ? -1 : 1); });
  }
  function freeColor(room) { var used = {}; racerIds(room).forEach(function (id) { used[room.players[id].col] = 1; }); for (var i = 0; i < R.COLORS.length; i++) if (!used[i]) return i; return 0; }
  function newRoom(o) {
    var r = { v: ROOM_V, code: o.code, host: o.pid, createdAt: o.now || 0, solo: !!o.solo, status: 'lobby', set: o.set || 'OPTIONAL QUESTIONS 1', players: {} };
    if (o.adm) r.adm = o.adm; if (o.sa) r.sa = 1;
    r.players[o.pid] = { name: o.name, role: o.adm === o.pid ? 's' : 'r', col: 0, online: true, joinedAt: o.now || 0 };
    if (R.validPh(o.ph)) r.players[o.pid].ph = o.ph; if (o.th) r.players[o.pid].th = o.th;
    return r;
  }
  function normalize(room) {
    if (!room) return room;
    room.players = room.players || {}; room.ban = room.ban || {};
    Object.keys(room.players).forEach(function (id) { var p = room.players[id]; if (!p || !p.name) { delete room.players[id]; return; } if (!p.role) p.role = 's'; if (p.col == null) p.col = 0; });
    var g = room.g;
    if (g) { g.qs = g.qs || []; g.order = g.order || []; g.all = g.all || []; g.dr = g.dr || {}; g.rt = g.rt || {}; g.tt = g.tt || {}; g.wr = g.wr || {}; g.nm = g.nm || {}; g.fq = g.fq || {}; g.fr = g.fr || {}; g.fu = g.fu || []; g.all.forEach(function (id) { g.dr[id] = +g.dr[id] || 0; g.tt[id] = +g.tt[id] || 0; g.wr[id] = +g.wr[id] || 0; }); }
    return room;
  }
  function isAdmin(room, by) { return by === 'solo' || (!!room.adm && by === room.adm); }
  // the question a player reads now: their own next door
  function questionFor(room, id, qs) { var g = room.g; if (!g) return null; var d = +g.dr[id] || 0; if (d >= DOORS) return null; if (d === DOORS - 1 && g.fq && g.fq[id]) return R.qOf(qs, g.fq[id]); return R.qOf(qs, g.qs[d]); }
  function atFinal(g, id) { return (+g.dr[id] || 0) === DOORS - 1; }
  // order for the next round: fastest last reading first; skipped (-1) or no time at the end (then the old order)
  function nextOrder(g, ids) {
    var prev = g.order.slice();
    return ids.slice().sort(function (a, b) {
      var A = g.rt[a], B = g.rt[b], ka = typeof A === 'number' && A >= 0 ? A : Infinity, kb = typeof B === 'number' && B >= 0 ? B : Infinity;
      return ka - kb || prev.indexOf(a) - prev.indexOf(b);
    });
  }
  function inGame(room, id) { var g = room.g; return g.all.indexOf(id) >= 0 && !(g.out && g.out[id]); }
  // the player's own door-5 question: not one of the 4 shared ones, not used by anybody in this or an earlier final round (when a small set
  // runs out, the used list starts again but this round's questions stay taken; if there are more players than questions, questions repeat)
  function assignFinal(room, id, qs) {
    var g = room.g; g.fq = g.fq || {}; g.fu = g.fu || []; if (g.fq[id]) return;
    var base = pool(qs, g.set).filter(function (x) { return g.qs.slice(0, DOORS - 1).indexOf(x) < 0; });
    var cur = Object.keys(g.fq).map(function (k) { return g.fq[k]; });
    var avail = base.filter(function (x) { return g.fu.indexOf(x) < 0 && cur.indexOf(x) < 0; });
    if (!avail.length) { g.fu = []; avail = base.filter(function (x) { return cur.indexOf(x) < 0; }); }
    if (!avail.length) avail = base.length ? base : g.qs.slice();
    var h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    var pick = shuffle(avail, rnd(((g.seed || 1) + h + (+room.gn || 0) * 7919 + g.fu.length * 104729 + cur.length * 13) >>> 0))[0];
    g.fq[id] = pick; g.fu.push(pick);
  }
  function beginTurn(room, now, qs) { var g = room.g; g.turn = g.order[g.ti] || ''; g.ts = now; g.act = now; g.rd = 0; g.rc = 0; g.tries = 0; g.wa = 0; g.miss = 0; if (g.turn && atFinal(g, g.turn)) assignFinal(room, g.turn, qs); }
  // end of a round: the fastest right door-5 answer takes the treasure; only wrong / skipped answers: the final round starts again
  function endRound(room) {
    var g = room.g, fr = g.fr || {}, ids = Object.keys(fr).filter(function (id) { return fr[id].k === 'r' && inGame(room, id); });
    if (ids.length) {
      ids.sort(function (a, b) { return (fr[a].t - fr[b].t) || ((g.tt[a] || 0) - (g.tt[b] || 0)) || (g.order.indexOf(a) - g.order.indexOf(b)) || (a < b ? -1 : 1); });
      finish(room, ids[0]); return true;
    }
    if (Object.keys(fr).length) { g.fr = {}; g.fq = {}; g.frep = (+g.frep || 0) + 1; }
    return false;
  }
  function advance(room, now, qs) {
    var g = room.g;
    for (var guard = 0; guard < 50; guard++) {
      g.ti++;
      if (g.ti >= g.order.length) { // new round: fastest reader first
        if (endRound(room)) return;
        var ids = g.all.filter(function (id) { return inGame(room, id); });
        if (!ids.length) { finish(room, null); return; }
        g.order = nextOrder(g, ids); g.ti = 0; g.rnd = (g.rnd || 1) + 1;
      }
      if (inGame(room, g.order[g.ti])) break;
    }
    beginTurn(room, now, qs);
  }
  function ranking(room) {
    var g = room.g;
    return g.all.slice().sort(function (a, b) {
      if (g.win === a) return -1; if (g.win === b) return 1;
      var oa = g.out && g.out[a] ? 1 : 0, ob = g.out && g.out[b] ? 1 : 0;
      var fa = g.fr && g.fr[a] && g.fr[a].k === 'r' ? g.fr[a].t : Infinity, fb = g.fr && g.fr[b] && g.fr[b].k === 'r' ? g.fr[b].t : Infinity;
      if (fa !== fb) return fa < fb ? -1 : 1;
      return oa - ob || (g.dr[b] || 0) - (g.dr[a] || 0) || (g.tt[a] || 0) - (g.tt[b] || 0) || (a < b ? -1 : 1);
    });
  }
  function finish(room, winner) { var g = room.g; if (winner) g.win = winner; g.phase = 'done'; g.turn = ''; room.status = 'finished'; g.rank = ranking(room); }
  function canAct(room, a) { var g = room.g; return !!g && g.phase === 'play' && a.pid === g.turn && (a.by === a.pid || room.solo); }
  function idle(room, now) { var g = room.g; return !!g && g.phase === 'play' && now - (g.act || 0) >= SKIP_MS; }

  // v2.5.0 (hub): room.ap = the admin plays too (lobby toggle, locked at the start); late join: a newcomer / spectator asks (players[id].rq = 1),
  // the admin approves ('admit') or removes ('kick'); g.jn = the last newcomer (everybody sees «<name> കളിയിൽ ചേർന്നു»), g.lj = late joiners.
  function reduce(roomIn, a, qs) {
    function done() { return { room: room }; }
    var room = normalize(clone(roomIn)), P = room.players, g = room.g, t = a.type, now = a.now || 0;
    function err(m) { return { error: m }; }
    if (t === 'join') {
      if (!a.pid) return err('?');
      var p = P[a.pid], ph = R.validPh(a.ph) ? a.ph : '';
      if (room.ban[a.pid] || (ph && room.ban['n' + ph])) return err('അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കിയിരിക്കുന്നു');
      var dup = ph ? Object.keys(P).filter(function (id) { return id !== a.pid && P[id].ph === ph; })[0] : null;
      if (dup) { if (room.status !== 'lobby' || P[dup].online) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); delete P[dup]; }
      if (p) {
        p.online = true; if (a.name) p.name = String(a.name).slice(0, 20); if (a.th) p.th = a.th;
        if (ph && room.status === 'lobby') p.ph = ph;
        if (!room.solo && p.role === 'r' && !R.validPh(p.ph) && room.status === 'lobby') p.role = 's';
        return { room: room };
      }
      if (Object.keys(P).length >= MAX_PLAYERS) return err('റൂം നിറഞ്ഞു');
      var asR = room.status === 'lobby' && racerIds(room).length < MAX_RACERS && !a.spec && a.pid !== room.adm && (room.solo || !!ph);
      P[a.pid] = { name: String(a.name || 'കളിക്കാരൻ').slice(0, 20), role: asR ? 'r' : 's', col: asR ? freeColor(room) : 0, online: true, joinedAt: now };
      if (ph) P[a.pid].ph = ph; if (a.th) P[a.pid].th = a.th;
      if (!room.solo && room.g && room.status === 'racing' && !a.spec && a.pid !== room.adm && ph && P[a.pid].role === 's') P[a.pid].rq = 1; // v2.5.0 late join: asks the admin
      return { room: room };
    }
    if (t === 'role') {
      var who = a.pid || a.by, pp = P[who];
      if (!pp || room.status !== 'lobby') return err('ലോബിയിൽ മാത്രം മാറ്റാം');
      if (who !== a.by && !isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      if (a.role === 'r') {
        if (who === room.adm && !room.ap) return err('അഡ്മിൻ കളിക്കില്ല. ആദ്യം «🎮 ഞാനും കളിക്കുന്നു» ഓൺ ചെയ്യുക');
        if (R.validPh(a.ph) && who === a.by) { if (Object.keys(P).some(function (id) { return id !== who && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); if (room.ban['n' + a.ph]) return err('അഡ്മിൻ ഈ നമ്പർ നീക്കിയിരിക്കുന്നു'); pp.ph = a.ph; }
        if (!room.solo && !R.validPh(pp.ph)) return err('കളിക്കാൻ പേരും 10 അക്ക ഫോൺ നമ്പറും വേണം');
        if (pp.role === 'r') return { room: room };
        if (racerIds(room).length >= MAX_RACERS) return err('11 കളിക്കാർ ആയി. കാണിയായി ഇരിക്കാം');
        pp.col = freeColor(room); pp.role = 'r';
      } else { pp.role = 's'; if (who === room.adm) delete room.ap; }
      return { room: room };
    }
    if (t === 'setSet') {
      if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം');
      if (!playable(qs, a.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു');
      room.set = a.set; return { room: room };
    }
    if (t === 'kick') {
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      var kp = P[a.pid]; if (!kp || a.pid === room.adm) return err('?');
      room.ban[a.pid] = 1; if (kp.ph) room.ban['n' + kp.ph] = 1; delete P[a.pid];
      if (g && g.phase === 'play' && g.all.indexOf(a.pid) >= 0) {
        g.out = g.out || {}; g.out[a.pid] = 1;
        if (!g.all.some(function (id) { return inGame(room, id); })) finish(room, null);
        else if (g.turn === a.pid) advance(room, now, qs);
      }
      return { room: room };
    }
    if (t === 'ap') { // v2.5.0: «🎮 ഞാനും കളിക്കുന്നു» - the admin plays as a normal player (lobby only; off = the old way)
      if (!isAdmin(room, a.by) || room.solo || !room.adm) return err('അഡ്മിന് മാത്രം');
      if (room.status !== 'lobby') return err('കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല');
      var apl = P[room.adm]; if (!apl) return err('?');
      if (!a.on) { delete room.ap; apl.role = 's'; return done(); }
      if (R.validPh(a.ph)) { if (Object.keys(P).some(function (id) { return id !== room.adm && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); apl.ph = a.ph; }
      if (!R.validPh(apl.ph)) return err('കളിക്കാൻ നിങ്ങളുടെ 10 അക്ക മൊബൈൽ നമ്പർ വേണം');
      room.ap = 1; if (racerIds(room).length >= MAX_RACERS) { delete room.ap; return err('11 കളിക്കാർ ആയി'); }
      apl.col = freeColor(room); apl.role = 'r';
      return done();
    }
    if (t === 'req') { // v2.5.0: a spectator / newcomer asks to join the running game; the admin approves ('admit')
      var rp = P[a.by]; if (!rp || room.solo || !g || room.status !== 'racing') return err('?');
      if (a.by === room.adm || inGame(room, a.by)) return err('?');
      if (R.validPh(a.ph)) { if (room.ban['n' + a.ph]) return err('അഡ്മിൻ ഈ നമ്പർ നീക്കിയിരിക്കുന്നു'); if (Object.keys(P).some(function (id) { return id !== a.by && P[id].ph === a.ph; })) return err('ഈ ഫോൺ നമ്പർ ഇതിനകം ഈ റൂമിൽ ഉണ്ട്'); rp.ph = a.ph; }
      if (!R.validPh(rp.ph)) return err('കളിക്കാൻ പേരും 10 അക്ക ഫോൺ നമ്പറും വേണം');
      rp.rq = 1; return done();
    }
    if (t === 'admit') { // v2.5.0: the admin lets a newcomer in: door 1, added at the END of this round's turn order (also during a final round:
      // he simply plays door 1 like everybody still at doors 1-4)
      if (!isAdmin(room, a.by) || !g || room.status !== 'racing' || g.phase !== 'play') return err('അഡ്മിന് മാത്രം');
      var np = P[a.pid]; if (!np || !np.rq || a.pid === room.adm || g.all.indexOf(a.pid) >= 0) return err('?');
      if (g.order.length >= MAX_RACERS || g.all.filter(function (id) { return inGame(room, id); }).length >= MAX_RACERS) return err('11 കളിക്കാർ ആയി');
      np.col = freeColor(room); np.role = 'r'; delete np.rq;
      g.all.push(a.pid); g.order.push(a.pid); g.dr[a.pid] = 0; g.tt[a.pid] = 0; g.wr[a.pid] = 0; g.nm[a.pid] = String(np.name || '').slice(0, 20);
      g.lj = g.lj || {}; g.lj[a.pid] = 1; g.jn = { id: a.pid, n: String(np.name || '').slice(0, 20), k: (g.jn && +g.jn.k || 0) + 1, at: now };
      return done();
    }
    if (t === 'start') {
      if (!isAdmin(room, a.by) || room.status !== 'lobby') return err('അഡ്മിന് മാത്രം');
      var ids = racerIds(room); if (ids.length < (room.solo ? 1 : MIN_RACERS)) return err('കുറഞ്ഞത് 2 കളിക്കാർ വേണം');
      if (!playable(qs, room.set)) return err('ഈ സെറ്റ് ഉടൻ വരുന്നു');
      var r = rnd(a.seed || 1), q5 = pick(qs, room.set, a.seed || 1, room.last);
      g = room.g = { set: room.set, qs: q5, all: ids, order: shuffle(ids, r), ti: 0, rnd: 1, dr: {}, rt: {}, tt: {}, wr: {}, nm: {}, fq: {}, fr: {}, fu: [], seed: (a.seed || 1) >>> 0, phase: 'play', startAt: now };
      ids.forEach(function (id) { g.dr[id] = 0; g.tt[id] = 0; g.wr[id] = 0; g.nm[id] = String(P[id].name || '').slice(0, 20); });
      room.last = q5; room.status = 'racing'; room.gn = (+room.gn || 0) + 1;
      beginTurn(room, now, qs); return { room: room };
    }
    if (t === 'try') { // a reading that did not match yet (keeps the turn alive)
      if (!canAct(room, a)) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (g.rd) return err('?'); g.tries = (+g.tries || 0) + 1; g.act = now; g.miss = Math.max(0, Math.min(99, +a.miss || 0)); return { room: room };
    }
    if (t === 'read') { // the reading matched: options open. Only the FIRST correct reading of a turn counts for speed.
      if (!canAct(room, a)) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (g.rd) return { room: room };
      g.rd = 1; g.act = now; g.miss = 0;
      if (!g.rc) { var ms = Math.max(0, now - (g.ts || now)); g.rc = 1; g.rt[a.pid] = ms; g.tt[a.pid] = (+g.tt[a.pid] || 0) + ms; }
      return { room: room };
    }
    if (t === 'ans') {
      if (!canAct(room, a)) return err('ഇപ്പോൾ നിങ്ങളുടെ ഊഴം അല്ല');
      if (!g.rd) return err('ആദ്യം ചോദ്യം ഉറക്കെ വായിക്കൂ');
      g.act = now;
      if (atFinal(g, a.pid)) { // door 5: ONE try. Wrong: no hint, the door stays shut, the turn passes. Right: door opens, time counted, the round goes on.
        g.fr = g.fr || {};
        if (!a.ok) { g.fr[a.pid] = { k: 'w' }; g.wr[a.pid] = (+g.wr[a.pid] || 0) + 1; g.last = { id: a.pid, k: 'f', at: now }; }
        else { var fms = Math.max(0, now - (g.ts || now)); g.dr[a.pid] = DOORS; g.fr[a.pid] = { k: 'r', t: fms }; g.last = { id: a.pid, k: 'd', n: DOORS, t: fms, at: now }; }
        advance(room, now, qs); return { room: room };
      }
      if (!a.ok) { g.rd = 0; g.wa = (+g.wa || 0) + 1; g.wr[a.pid] = (+g.wr[a.pid] || 0) + 1; g.last = { id: a.pid, k: 'w', at: now }; return { room: room }; }
      g.dr[a.pid] = (+g.dr[a.pid] || 0) + 1; g.last = { id: a.pid, k: 'd', n: g.dr[a.pid], at: now };
      advance(room, now, qs); return { room: room };
    }
    if (t === 'skip') { // the admin, or anybody after 60 s without activity
      if (!g || g.phase !== 'play') return err('?');
      if (a.turn && a.turn !== g.turn) return err('?');
      if (!isAdmin(room, a.by) && !idle(room, now)) return err('അഡ്മിന് മാത്രം');
      var sk = g.turn; if (sk && !g.rc) g.rt[sk] = -1; g.last = { id: sk, k: 's', at: now };
      if (sk && atFinal(g, sk)) { g.fr = g.fr || {}; g.fr[sk] = { k: 's' }; }
      advance(room, now, qs); return { room: room };
    }
    if (t === 'reset') {
      if (!isAdmin(room, a.by)) return err('അഡ്മിന് മാത്രം');
      room.status = 'lobby'; room.g = null; return { room: room };
    }
    return err('?');
  }
  var api = { DOORS: DOORS, MAX_RACERS: MAX_RACERS, MIN_RACERS: MIN_RACERS, ROOM_V: ROOM_V, SKIP_MS: SKIP_MS, pool: pool, playable: playable, pick: pick, racerIds: racerIds,
    newRoom: newRoom, normalize: normalize, isAdmin: isAdmin, questionFor: questionFor, ranking: ranking, reduce: reduce, idle: idle, inGame: inGame, clone: clone, shuffle: shuffle, rnd: rnd };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TH = api;
})(this);
