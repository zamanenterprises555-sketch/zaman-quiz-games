// ------------------------------------------------------------ dispatch (Solo: local; room: Firebase transaction)
function clearShootState() {
  if (S.shootTimer) { clearTimeout(S.shootTimer); S.shootTimer = null; }
  S.shooting = false;
  S.shootTarget = null;
}
function clearMemoryTimers() {
  if (S.readTimer) { clearInterval(S.readTimer); S.readTimer = null; }
  if (S.peekTimer) { clearInterval(S.peekTimer); S.peekTimer = null; }
  if (S.judgeAbort) { try { S.judgeAbort.abort(); } catch (e) {} S.judgeAbort = null; }
  S.readLeft = 0; S.readJustDone = false; S.qaHidden = false; S.peekLeft = 0; S.judging = false;
}

function dispatch(a, silent, _retry) {
  a.by = a.by || S.me;
  a.now = serverNow();
  if (S.solo) {
    try {
      var r = T.reduce(S.room, a, QS);
      if (r.error) { if (!silent) toast(r.error); return Promise.resolve(false); }
      S.room = r.room; LS.set('ztw_solo', S.room); handleRoomEvents(S.room); render(); return Promise.resolve(true);
    } catch (e) {
      console.warn('solo dispatch', e);
      if (!silent) toast('⚠️ എന്തോ പിശക് പറ്റി — വീണ്ടും ശ്രമിക്കൂ!');
      return Promise.resolve(false);
    }
  }
  if (!S.ref) {
    if (!silent) toast('റൂം കണക്ഷൻ ഇല്ല. പേജ് റീഫ്രഷ് ചെയ്യൂ.');
    return Promise.resolve(false);
  }
  var err = null; S.tx = (S.tx || 0) + 1;
  var ref = S.ref;
  var attempt = _retry || 0;
  var settled = false;
  // v1.0.7: Match Football/Cricket/Treasure/Rally transaction semantics (return cur when cur===null,
  // applyLocally=true) AND wrap in a hard 4.5s timeout so a network hiccup can NEVER freeze Shoot!
  var txPromise = new Promise(function (resolve, reject) {
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      reject(new Error('tx_timeout'));
    }, 4500);
    try {
      ref.transaction(function (cur) {
        if (cur === null) return cur;
        var r = T.reduce(T.normalize(cur), a, QS);
        if (r.error) { err = r.error; return; }
        err = null; return r.room;
      }, function (txErr, committed, snapshot) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (txErr) reject(txErr);
        else resolve({ committed: committed, snapshot: snapshot });
      });
    } catch (syncErr) {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(syncErr);
      }
    }
  });
  return txPromise.then(function (res) {
    S.tx = Math.max(0, (S.tx || 1) - 1);
    if (res && !res.committed && !err && ref === S.ref && res.snapshot && !res.snapshot.exists()) { roomGone(ref); return false; }
    if (err) { if (!silent) toast(err); return false; }
    if (res && !res.committed) {
      if (attempt < 1 && ref === S.ref) {
        return new Promise(function (resolve) {
          setTimeout(function () { resolve(dispatch(a, silent, attempt + 1)); }, 150);
        });
      }
      if (!silent) toast('⚠️ നീക്കം പൂർത്തിയായില്ല — ഒരിക്കൽ കൂടി അമർത്തൂ!');
      return false;
    }
    return true;
  }).catch(function (e) {
    S.tx = Math.max(0, (S.tx || 1) - 1);
    console.warn('tx', e && e.message);
    if (e && e.message === 'tx_timeout') {
      if (!silent) toast('⚠️ നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — ഒരിക്കൽ കൂടി അമർത്തൂ!');
      return false;
    }
    if (attempt < 1 && ref === S.ref) {
      return new Promise(function (resolve) {
        setTimeout(function () { resolve(dispatch(a, silent, attempt + 1)); }, 180);
      });
    }
    if (!silent) toast('ഇന്റർനെറ്റ് പ്രശ്നം. വീണ്ടും ശ്രമിക്കുക');
    return false;
  });
}

// v1.0.7: NEVER write /prog child nodes into rooms/<code> in multiplayer!
// Writing child /prog nodes mutated rooms/<code> every 350ms and caused Firebase ref.transaction()
// collisions when shooting. Solo keeps local progress; multiplayer displays local progress without RTDB writes.
function pushProgress(pct, force) {
  var r = S.room; if (!r || r.status !== 'playing' || !r.g || !r.g.tanks[S.me]) return;
  pct = Math.max(0, Math.min(100, Math.floor(pct)));
  if (pct === S.lastProgSent) return;
  S.lastProgSent = pct; S.lastProgAt = Date.now();
  if (S.solo) {
    r.g.tanks[S.me].prog = pct;
  }
}

// ------------------------------------------------------------ rooms
function isNewRoom(v) { return !!v && v.gm === T.GM; }
function createRoom() {
  if (!db) return toast('ഇന്റർനെറ്റ് ഇല്ല. സോളോ കളിക്കാം');
  var name = myName(); if (!name) return toast('ആദ്യം നിങ്ങളുടെ പേര് നൽകുക');
  var ph = myPhone(); if (!isRoomAdmPhone() && !T.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)');
  var code = genCode(), pid = deviceId(), tok = randTok(), ref = db.ref(ROOMS + code);
  Promise.all([ref.once('value'), sha(tok)]).then(function (res) {
    if (res[0].exists()) return createRoom();
    homeSel();
    var adm = isRoomAdmPhone();
    var room = T.newRoom({ code: code, pid: pid, name: name, now: serverNow(), th: res[1], set: S.homeSet || ALL, adm: adm ? pid : null, ph: adm ? '' : ph, sa: isAdmPhone() ? 1 : 0 });
    var u = {}; u[ROOMS + code] = room; if (adm) { S.me = pid; admProof(u, PF + code); }
    return db.ref().update(u).then(function () { connect(code, pid, name, tok, false, adm ? '' : ph); });
  }).catch(function (e) { console.warn(e); toast(/permission/i.test(e && e.message) ? 'റൂം ഉണ്ടാക്കാൻ അനുവാദം കിട്ടിയില്ല. സോളോ കളിക്കാം' : 'റൂം ഉണ്ടാക്കാൻ പറ്റിയില്ല'); });
}
function joinRoom(codeIn, spec) {
  if (!db) return toast('ഇന്റർനെറ്റ് ഇല്ല');
  var code = String(codeIn || ($('#codeIn') ? $('#codeIn').value : '')).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  var name = myName(); if (!name) return toast('ആദ്യം നിങ്ങളുടെ പേര് നൽകുക');
  var ph = myPhone(); if (!spec && !isRoomAdmPhone() && !T.validPh(ph)) return toast('കളിക്കാൻ 10 അക്ക മൊബൈൽ നമ്പർ വേണം (6, 7, 8, 9 ൽ തുടങ്ങണം)');
  if (code.length !== 6) return toast('ശരിയായ 6 അക്ഷര റൂം കോഡ് നൽകുക');
  var pid = deviceId();
  db.ref(ROOMS + code).once('value').then(function (s) {
    if (!s.exists()) return toast('ഈ കോഡിൽ റൂം ഇല്ല');
    if (!isNewRoom(s.val())) return toast('ഇത് Tank War റൂം അല്ല. ശരിയായ Tank War കോഡ് നൽകുക');
    var ses = LS.get('ztw_session'), tok = (ses && ses.code === code && ses.pid === pid && ses.tok) ? ses.tok : randTok();
    connect(code, pid, name, tok, spec, spec ? '' : ph);
  }).catch(function () { toast('ജോയിൻ ചെയ്യാൻ പറ്റിയില്ല'); });
}
function useRejoinLink(code, pid, k) {
  if (!db) return;
  db.ref(ROOMS + code).once('value').then(function (s) {
    if (!s.exists() || !isNewRoom(s.val())) return toast('റൂം കണ്ടെത്താനായില്ല');
    var p = s.val().players && s.val().players[pid];
    if (!p) return toast('ഈ റൂമിൽ നിങ്ങളെ കണ്ടെത്തിയില്ല');
    sha(k).then(function (h) {
      if (p.th && p.th !== h) return toast('റീജോയിൻ ലിങ്ക് ശരിയല്ല');
      LS.set('zrr_pid', pid);
      connect(code, pid, p.name, k, p.role !== 'r', p.ph || '');
    });
  }).catch(function () { toast('റീജോയിൻ ചെയ്യാൻ പറ്റിയില്ല'); });
}
// v1.0.1: same safe flow as Cricket / Football / Treasure.
//  - we join only AFTER the first room snapshot arrived (the room is then in this phone's cache);
//  - an empty snapshot is never trusted at once: we read the room again from the server, and only if it is
//    really gone we say so. While our own join is still running we wait for it.
function roomGone(ref) {
  if (ref !== S.ref) return;
  toast('റൂം അവസാനിച്ചു');
  var ses = LS.get('ztw_session'); if (ses) { ses.left = true; LS.set('ztw_session', ses); }
  disconnect(); render();
}
function checkGone(ref) {
  ref.get().then(function (s2) {
    if (ref !== S.ref || s2.exists()) return;
    if ((S.tx || 0) > 0) { setTimeout(function () { if (ref === S.ref && !S.room) checkGone(ref); }, 700); return; }
    roomGone(ref);
  }).catch(function () {});
}
function connect(code, pid, name, tok, spec, ph) {
  disconnect();
  S.solo = false; S.me = pid; S.code = code; S.ref = db.ref(ROOMS + code); S.view = 'home';
  S.lastShotSeq = 0; S.lastResetSeq = 0; S.lastAlertKey = ''; S.lastStatus = '';
  db.ref('.info/serverTimeOffset').on('value', function (s) { S.offset = s.val() || 0; });
  LS.set('ztw_session', { code: code, pid: pid, name: name, tok: tok, ph: ph || '', left: false });
  var ref = S.ref, first = false, joined = false, th = null;
  sha(tok).then(function (h) { th = h; tryJoin(); });
  function tryJoin() {
    if (joined || !first || !th || ref !== S.ref) return; joined = true;
    dispatch({ type: 'join', pid: pid, name: name, th: th, spec: !!spec, ph: ph || '' }, true).then(function () {
      if (ref !== S.ref) return;
      var onRef = db.ref(ROOMS + code + '/players/' + pid + '/online');
      onRef.onDisconnect().set(false);
      onRef.set(true).catch(function () {});
    });
    db.ref('.info/connected').on('value', function (s) {
      if (s.val() === true && ref === S.ref && S.room) dispatch({ type: 'join', pid: pid, name: name, th: th, spec: !!spec, ph: ph || '' }, true);
    });
  }
  ref.on('value', function (s) {
    if (ref !== S.ref) return;
    if (!s.exists()) { if (first || (S.tx || 0) > 0) checkGone(ref); return; }
    var r = T.normalize(s.val());
    if (!isNewRoom(r)) { toast('ഇത് Tank War റൂം അല്ല'); disconnect(true); render(); return; }
    if (!first) { first = true; tryJoin(); }
    if (r.players[pid] && r.players[pid].out) {
      toast('അഡ്മിൻ നിങ്ങളെ റൂമിൽ നിന്ന് നീക്കി');
      var kicked = LS.get('ztw_session'); if (kicked) { kicked.left = true; LS.set('ztw_session', kicked); }
      disconnect(true); render(); return;
    }
    S.room = r;
    handleRoomEvents(r);
    render();
  }, function (e) { console.warn(e); toast('റൂം തുറക്കാൻ പറ്റിയില്ല'); });
}
function disconnect(gone) {
  if (S.ref) { try { S.ref.off(); } catch (e) {} S.ref = null; }
  if (db) { try { db.ref('.info/serverTimeOffset').off(); db.ref('.info/connected').off(); } catch (e) {} }
  clearShootState(); clearMemoryTimers(); S.room = null; S.code = null; S.solo = false; S.typingKey = ''; S.slotKey = ''; S.typedQA = '';
  if (gone) { var ses = LS.get('ztw_session'); if (ses) { ses.left = true; LS.set('ztw_session', ses); } }
}
function leave() {
  if (S.solo) { LS.del('ztw_solo'); disconnect(); render(); return; }
  var ses = LS.get('ztw_session'); if (ses) { ses.left = true; LS.set('ztw_session', ses); }
  var code = S.code, me = S.me;
  var playing = S.room && S.room.status === 'playing' && S.room.g && S.room.g.tanks && S.room.g.tanks[me] && S.room.g.tanks[me].alive;
  if (playing && S.ref) {
    // v1.0.2: leaving mid-game eliminates the tank so the match cannot stall on an absent player.
    dispatch({ type: 'leaveGame' }, true).then(function () {
      if (db && code && me) db.ref(ROOMS + code + '/players/' + me + '/online').set(false).catch(function () {});
      disconnect(); render();
    });
    return;
  }
  if (db && code && me) db.ref(ROOMS + code + '/players/' + me + '/online').set(false).catch(function () {});
  disconnect(); render();
}
function cleanupOld() {
  if (!db) return;
  db.ref('.info/serverTimeOffset').once('value').then(function (s) {
    return db.ref('rooms').orderByChild('createdAt').endAt(Date.now() + (s.val() || 0) - 864e5 - 120000).limitToFirst(25).once('value');
  }).then(function (snap) {
    snap.forEach(function (c) { var v = c.val(); if (isNewRoom(v)) db.ref('rooms/' + c.key).remove().catch(function () {}); });
  }).catch(function () {});
}

// ------------------------------------------------------------ Solo mode (computer tanks)
var BOT_SPEED = [0.65, 0.8, 0.55, 0.9, 0.72, 0.6, 0.85, 0.5, 0.76, 0.68];
function startSolo() {
  var name = myName() || 'ഞാൻ';
  var nb = Math.min(10, Math.max(1, +(($('#soloBots') || {}).value || LS.get('ztw_bots', 3))));
  homeSel(); if (!setOk(S.homeSet)) return toast('കളിക്കാൻ പറ്റുന്ന സെറ്റ് തിരഞ്ഞെടുക്കുക');
  LS.set('ztw_bots', nb); LS.set('ztw_set105', S.homeSet);
  var t = Date.now(), me = deviceId();
  var room = T.newRoom({ code: 'SOLO', pid: me, name: name, now: t, solo: true, set: S.homeSet });
  for (var i = 1; i <= nb; i++) {
    room.players['bot' + i] = { name: '🤖 ടാങ്ക് ' + i, role: 'r', col: i, bot: true, speed: BOT_SPEED[(i - 1) % BOT_SPEED.length], online: true, joinedAt: t + i };
  }
  disconnect(); S.solo = true; S.me = me; S.code = 'SOLO'; S.room = room; S.bot = {}; S.view = 'home';
  S.lastShotSeq = 0; S.lastResetSeq = 0; S.lastAlertKey = ''; S.lastStatus = '';
  dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
}
function resumeSolo() {
  var r = LS.get('ztw_solo'); if (!r) return;
  disconnect(); S.solo = true; S.me = deviceId(); S.code = 'SOLO'; S.room = T.normalize(r); S.bot = {};
  render();
}
function botTick(now) {
  var r = S.room; if (!S.solo || !r || r.status !== 'playing' || !r.g) return;
  var ts = r.g.tanks, changed = false;
  Object.keys(ts).forEach(function (id) {
    var p = r.players[id], t = ts[id];
    if (!p || !p.bot || !t || !t.alive) return;
    var b = S.bot[id] || (S.bot[id] = { nextAct: now + 1800 + Math.random() * 2500 });
    if (t.status === 'free') {
      if (now < b.nextAct) return;
      // Pick any selectable target (prefer counter-target if someone targets this bot)
      var attackers = T.targetingMe(r, id);
      var cands = attackers.length ? attackers : Object.keys(ts).filter(function (tid) { return T.canSelectTarget(r, id, tid); });
      if (!cands.length) { b.nextAct = now + 1200; return; }
      var pick = cands[Math.floor(Math.random() * cands.length)];
      var res = T.reduce(r, { type: 'selectTarget', pid: id, target: pick, now: now }, QS);
      if (!res.error) {
        r = S.room = res.room;
        var qa = T.questionFor(r, id, QS);
        var chars = qa ? (qa.q.length + qa.a.length) : 40;
        var dur = Math.max(9000, Math.min(30000, (chars * 260) / (p.speed || 0.7)));
        b.startedAt = now; b.dur = dur; b.nextAct = now + 1500;
        changed = true;
      }
    } else if (t.status === 'busy') {
      if (t.target === S.me && S.readLeft > 0) { b.startedAt = now; return; }
      if (!b.startedAt || !b.dur) { b.startedAt = now; b.dur = 16000; }
      var pct = Math.min(100, Math.floor(((now - b.startedAt) / b.dur) * 100));
      if (pct !== t.prog) { t.prog = pct; changed = true; }
      var tgt = ts[t.target];
      if (pct >= 100 && tgt && tgt.alive && (tgt.shieldUntil || 0) <= now) {
        var sres = T.reduce(r, { type: 'shoot', pid: id, target: t.target, botBypass: true, now: now }, QS);
        if (!sres.error) {
          r = S.room = sres.room;
          b.startedAt = 0; b.nextAct = now + 2200 + Math.random() * 2000;
          changed = true;
        }
      }
    }
  });
  if (changed) {
    LS.set('ztw_solo', S.room);
    handleRoomEvents(S.room);
    render();
  }
}

// ------------------------------------------------------------ Live Room Events (Sounds, FX, Reset Notices)
function handleRoomEvents(r) {
  if (!r || !r.g) { if (S.shooting) clearShootState(); clearMemoryTimers(); return; }
  if (r.status !== 'playing') { clearMemoryTimers(); }
  if (S.shooting) {
    var stMy = r.g.tanks && r.g.tanks[S.me];
    if (r.status !== 'playing' || !stMy || !stMy.alive || stMy.status !== 'busy' || (S.shootTarget && stMy.target !== S.shootTarget)) {
      clearShootState();
    }
  }
  var g = r.g, now = Date.now();
  // Shot / Explosion FX
  if (g.lastShot && g.lastShot.seq && g.lastShot.seq !== S.lastShotSeq) {
    var firstLoad = S.lastShotSeq === 0 && (serverNow() - (g.lastShot.at || 0) > 6000);
    S.lastShotSeq = g.lastShot.seq;
    if (!firstLoad) {
      S.fxShot = g.lastShot; S.fxUntil = now + 4200;
      SFX.boom();
    }
  }
  // Target died -> reset notice + shield chime
  var myT = g.tanks && g.tanks[S.me];
  if (myT && myT.resetSeq && myT.resetSeq !== S.lastResetSeq) {
    S.lastResetSeq = myT.resetSeq;
    S.noticeMsg = myT.resetMsg || '💥 നിങ്ങളുടെ ടാർഗെറ്റ് പൊട്ടിത്തെറിച്ചു! പുതിയ ടാർഗെറ്റ് തിരഞ്ഞെടുക്കൂ (5s 🛡️ Shield).';
    S.noticeUntil = now + 6000;
    SFX.shield();
  }
  // Target alert chime when new attacker locks onto me
  var attackers = T.targetingMe(r, S.me);
  var aKey = attackers.sort().join(',');
  if (aKey && aKey !== S.lastAlertKey) { SFX.alert(); }
  S.lastAlertKey = aKey;
  // Victory sound
  if (r.status === 'finished' && S.lastStatus === 'playing') { SFX.win(); }
  S.lastStatus = r.status;
}

function amAdmin() { return !!S.room && T.isAdmin(S.room, S.solo ? S.me : S.me); }
