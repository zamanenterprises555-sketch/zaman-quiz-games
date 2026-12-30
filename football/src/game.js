// ------------------------------------------------------------ dispatch (Solo: local; room: Firebase transaction)
function dispatch(a, silent) {
  a.by = a.by || (S.solo ? 'solo' : S.me); a.now = serverNow();
  if (S.solo) {
    var r = T.reduce(S.room, a, QS);
    if (r.error) { if (!silent) toast(r.error); return Promise.resolve(false); }
    S.room = r.room; LS.set('zfq2_solo', S.room); render(); return Promise.resolve(true);
  }
  if (!S.ref) return Promise.resolve(false);
  var err = null; S.tx = (S.tx || 0) + 1;
  return S.ref.transaction(function (cur) {
    if (cur === null) return cur;
    var r = T.reduce(T.normalize(cur), a, QS);
    if (r.error) { err = r.error; return; }
    err = null; return r.room;
  }).then(function () { S.tx--; if (err) { if (!silent) toast(err); return false; } return true; })
    .catch(function (e) { S.tx--; console.warn('tx', e && e.message); if (!silent) toast('ഇന്റർനെറ്റ് പ്രശ്നം. വീണ്ടും ശ്രമിക്കുക'); return false; });
}

// ------------------------------------------------------------ rooms
function isNewRoom(v) { return !!v && v.gm === T.GM; }
function createRoom() {
  if (!db) return toast('ഇന്റർനെറ്റ് ഇല്ല. സോളോ കളിക്കാം');
  var name = myName(); if (!name) return toast('ആദ്യം നിങ്ങളുടെ പേര് നൽകുക');
  var ph = myPhone(); if (!isRoomAdmPhone() && !E.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)');
  var code = genCode(), pid = deviceId(), tok = randTok(), ref = db.ref(ROOMS + code);
  Promise.all([ref.once('value'), sha(tok)]).then(function (res) {
    if (res[0].exists()) return createRoom();
    homeSel();
    var adm = isRoomAdmPhone(), room = T.newRoom({ code: code, pid: pid, name: name, now: serverNow(), th: res[1], set: S.homeSet || firstPlayable(), adm: adm ? pid : null, ph: adm ? '' : ph, sa: isAdmPhone() ? 1 : 0 });
    var u = {}; u[ROOMS + code] = room; if (adm) { S.me = pid; admProof(u, PF + code); }
    return db.ref().update(u).then(function () { connect(code, pid, name, tok, false, adm ? '' : ph); });
  }).catch(function (e) { console.warn(e); toast(/permission/i.test(e && e.message) ? 'റൂം ഉണ്ടാക്കാൻ അനുവാദം കിട്ടിയില്ല. സോളോ കളിക്കാം' : 'റൂം ഉണ്ടാക്കാൻ പറ്റിയില്ല'); });
}
function joinRoom(codeIn, spec) {
  if (!db) return toast('ഇന്റർനെറ്റ് ഇല്ല');
  var code = String(codeIn || ($('#codeIn') ? $('#codeIn').value : '')).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  var name = myName(); if (!name) return toast('ആദ്യം നിങ്ങളുടെ പേര് നൽകുക');
  var ph = myPhone(); if (!spec && !isRoomAdmPhone() && !E.validPh(ph)) return toast('കളിക്കാൻ 10 അക്ക മൊബൈൽ നമ്പർ വേണം (6, 7, 8, 9 ൽ തുടങ്ങണം)');
  if (code.length !== 6) return toast('ശരിയായ 6 അക്ഷര റൂം കോഡ് നൽകുക');
  var pid = deviceId();
  db.ref(ROOMS + code).once('value').then(function (s) {
    if (!s.exists()) return toast('ഈ കോഡിൽ റൂം ഇല്ല');
    if (!isNewRoom(s.val())) return toast('ഇത് പഴയ ഫുട്ബോൾ റൂം ആണ്. പുതിയ റൂം ഉണ്ടാക്കുക');
    var ses = LS.get('zfq2_session'), tok = (ses && ses.code === code && ses.pid === pid && ses.tok) ? ses.tok : randTok();
    connect(code, pid, name, tok, spec, spec ? '' : ph);
  }).catch(function (e) { toast('ജോയിൻ ചെയ്യാൻ പറ്റിയില്ല'); });
}
function useRejoinLink(code, pid, k) {
  return Promise.all([db.ref(ROOMS + code).once('value'), sha(k)]).then(function (res) {
    var v = res[0].val(), p = isNewRoom(v) && v.players && v.players[pid];
    if (!p || !p.th || p.th !== res[1]) { toast('ഈ ലിങ്ക് ശരിയല്ല / റൂം ഇല്ല'); render(); return; }
    LS.set('zrr_pid', pid); connect(code, pid, p.name, k, false, p.ph || '');
  }).catch(function () { toast('ലിങ്ക് തുറക്കാൻ പറ്റിയില്ല'); render(); });
}
function connect(code, pid, name, tok, spec, ph) {
  ph = E.validPh(ph) ? ph : '';
  disconnect();
  S.solo = false; S.claimFailed = false; S.claiming = false; S.code = code; S.me = pid; S.t = null; S.tryAt = {}; S.bot = {};
  LS.set('zfq2_session', { code: code, pid: pid, name: name, left: false, tok: tok, ph: ph });
  S.ref = db.ref(ROOMS + code);
  var onl = S.ref.child('players/' + pid + '/online'), ref = S.ref, joined = false, th = null, first = false;
  sha(tok).then(function (h) { th = h; tryJoin(); });
  db.ref('.info/serverTimeOffset').on('value', function (s) { S.offset = s.val() || 0; });
  function tryJoin() {
    if (joined || !first || !th || ref !== S.ref) return; joined = true;
    dispatch({ type: 'join', pid: pid, name: name, th: th, spec: !!spec, ph: ph });
    db.ref('.info/connected').on('value', function (s) { if (s.val() === true && ref === S.ref) { onl.onDisconnect().set(false); dispatch({ type: 'join', pid: pid, name: name, th: th, spec: !!spec, ph: ph }, true); } });
  }
  ref.on('value', function (snap) {
    if (ref !== S.ref) return;
    var v = snap.val();
    if (!v) { if (S.tx > 0) return; ref.get().then(function (s2) { if (s2.exists() || ref !== S.ref) return; toast('റൂം ഇല്ലാതായി'); LS.del('zfq2_session'); disconnect(); S.room = null; render(); }).catch(function () {}); return; }
    if (!isNewRoom(v)) { toast('ഇത് പഴയ ഫുട്ബോൾ റൂം ആണ്'); LS.del('zfq2_session'); disconnect(); S.room = null; render(); return; }
    if (!first) { first = true; tryJoin(); chatStart(code); }
    if (v.ban && v.ban[pid]) { toast('അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കി'); LS.del('zfq2_session'); disconnect(true); S.room = null; render(); return; }
    if (!v.players || !v.players[pid] || !v.players[pid].name) return;
    S.room = T.normalize(v); render();
    if (isRoomAdmPhone() && S.room.adm !== pid && !S.claimFailed && v.players[pid].online) claimRoom(true);
  }, function (e) { toast('റൂം തുറക്കാൻ പറ്റിയില്ല'); console.warn(e); });
}
function disconnect(gone) {
  if (S.ref) { S.ref.off(); try { S.ref.child('players/' + S.me + '/online').onDisconnect().cancel(); if (!gone && S.room && S.room.players[S.me]) S.ref.child('players/' + S.me + '/online').set(false); } catch (e) {} }
  if (db) { db.ref('.info/connected').off(); db.ref('.info/serverTimeOffset').off(); }
  chatStop(); S.ref = null;
}
function leave() {
  if (S.solo) { S.room = null; S.solo = false; render(); return; }
  var ses = LS.get('zfq2_session'); if (ses) { ses.left = true; LS.set('zfq2_session', ses); }
  disconnect(); S.room = null; render();
}
function cleanupOld() { // football rooms (new and old format) older than 24 hours, and their chat: the same clean-up as the old football app
  if (!db) return;
  db.ref('.info/serverTimeOffset').once('value').then(function (s) {
    return db.ref('footballRooms').orderByChild('createdAt').endAt(Date.now() + (s.val() || 0) - 864e5 - 120000).limitToFirst(25).once('value');
  }).then(function (snap) { snap.forEach(function (c) { if (c.key === S.code) return; c.ref.remove().then(function () { return db.ref(CHAT + c.key).remove(); }).catch(function () {}); }); }).catch(function (e) { console.warn('cleanup', e && e.message); });
}

// ------------------------------------------------------------ room chat (free text, locked while a question is live: the existing footballChat rules)
function chatLocked() { var g = S.room && S.room.g; return !!(S.room && S.room.status === 'playing' && g && g.phase === 'q'); }
function chatStart(code) {
  chatStop(); if (!db) return;
  S.chat = []; S.chatUnread = 0; S.chatSeen = LS.get('zfq_chatseen_' + code, 0);
  S.chatRef = db.ref(CHAT + code); S.chatQ = S.chatRef.limitToLast(100);
  S.chatQ.on('child_added', function (s) {
    var m = s.val(); if (!m || typeof m.text !== 'string') return;
    m.key = s.key; S.chat.push(m); if (S.chat.length > 100) S.chat.shift();
    if (S.chatOpen) { S.chatSeen = Math.max(S.chatSeen, m.ts || 0); LS.set('zfq_chatseen_' + code, S.chatSeen); }
    else if (m.pid !== S.me && (m.ts || 0) > S.chatSeen) S.chatUnread++;
    renderChat(true);
  }, function () {});
  S.chatQ.on('child_removed', function (s) { S.chat = S.chat.filter(function (m) { return m.key !== s.key; }); renderChat(true); });
}
function chatStop() { if (S.chatQ) S.chatQ.off(); S.chatQ = null; S.chatRef = null; S.chat = []; S.chatUnread = 0; S.chatOpen = false; var b = $('#chat'); if (b) { b.innerHTML = ''; b.hidden = true; } }
function chatSend() {
  var el = $('#chatIn'); if (!el || !S.chatRef || !S.room) return;
  if (chatLocked()) { toast('ചോദ്യം നടക്കുമ്പോൾ ചാറ്റ് പൂട്ടിയിരിക്കുന്നു'); return; }
  var text = el.value.replace(/\s+/g, ' ').trim().slice(0, 300); if (!text) return;
  if (S.chatBusy) return; S.chatBusy = true; setTimeout(function () { S.chatBusy = false; }, 800);
  var r = S.room, p = r.players[S.me] || {}, tm = S.me === r.adm ? 'അഡ്മിൻ' : (p.role === 'a' || p.role === 'b') ? TN[p.role] : 'കാണി';
  el.value = ''; updateChatCount();
  var ref = S.chatRef;
  ref.push({ pid: S.me, name: String(p.name || '').slice(0, 24), tm: String(tm).slice(0, 30), text: text, ts: firebase.database.ServerValue.TIMESTAMP }).then(function () {
    if (S.chat.length >= 100) { var oldest = S.chat[0].key; ref.orderByKey().endAt(oldest).once('value').then(function (s) { s.forEach(function (c) { if (c.key !== oldest) c.ref.remove(); }); }); }
  }).catch(function () { toast(chatLocked() ? 'ചോദ്യം നടക്കുമ്പോൾ ചാറ്റ് പൂട്ടിയിരിക്കുന്നു' : 'മെസേജ് അയക്കാൻ പറ്റിയില്ല'); });
}
function updateChatCount() { var el = $('#chatIn'), c = $('#chatCount'); if (el && c) c.textContent = el.value.length + '/300'; }
function applyChatLock() {
  var locked = chatLocked(), form = document.querySelector('.chatform'), inp = $('#chatIn'), btn = document.querySelector('.chatform [data-act=chatSend]'), note = $('#chatLockNote');
  if (form) form.classList.toggle('locked', locked);
  if (inp) { inp.disabled = locked; inp.placeholder = locked ? 'ചോദ്യം നടക്കുമ്പോൾ ചാറ്റ് പൂട്ടിയിരിക്കുന്നു' : 'മെസേജ് എഴുതുക…'; }
  if (btn) btn.disabled = locked;
  if (note) note.hidden = !locked;
}
function renderChat(fromData) {
  var box = $('#chat'), btn = $('#chatBtn');
  var inRoom = !!(S.room && !S.solo && S.chatRef);
  if (btn) { btn.hidden = !inRoom; var b = $('#chatBadge'); if (b) { b.textContent = S.chatUnread > 9 ? '9+' : String(S.chatUnread); b.hidden = !S.chatUnread || S.chatOpen; } }
  if (!box) return;
  if (!inRoom || !S.chatOpen) { box.hidden = true; return; }
  box.hidden = false;
  var list = $('#chatList');
  if (!list) {
    box.innerHTML = '<div class="chathead"><b>💬 റൂം ചാറ്റ്</b><span class="small">എല്ലാവർക്കും കാണാം</span><button class="btn sec sm" data-act="chatToggle">അടയ്ക്കുക</button></div>' +
      '<div id="chatList" class="chatlist"></div><div class="chatform"><input id="chatIn" maxlength="300" placeholder="മെസേജ് എഴുതുക…" autocomplete="off"><button class="btn sm" data-act="chatSend">അയക്കുക</button></div>' +
      '<div class="chatlock" id="chatLockNote" hidden>🔒 ചോദ്യം നടക്കുമ്പോൾ ചാറ്റ് പൂട്ടിയിരിക്കുന്നു</div><div class="small" id="chatCount" style="text-align:right">0/300</div>';
    list = $('#chatList');
  }
  applyChatLock();
  var atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  list.innerHTML = S.chat.length ? S.chat.map(function (m) {
    return '<div class="msg' + (m.pid === S.me ? ' mine' : '') + '"><div class="who">' + esc(m.name) + ' <span>· ' + esc(m.tm || '') + '</span></div><div class="tx">' + esc(m.text) + '</div></div>';
  }).join('') : '<div class="small" style="text-align:center;padding:10px">ഇതുവരെ മെസേജ് ഇല്ല</div>';
  if (atBottom || !fromData) list.scrollTop = list.scrollHeight;
}
function chatToggle() {
  S.chatOpen = !S.chatOpen;
  if (S.chatOpen) { S.chatUnread = 0; S.chat.forEach(function (m) { S.chatSeen = Math.max(S.chatSeen, m.ts || 0); }); LS.set('zfq_chatseen_' + S.code, S.chatSeen); }
  else $('#chat').innerHTML = '';
  renderChat(false);
}

// ------------------------------------------------------------ solo (you + computer team mates vs a computer team, same rules)
function startSolo() {
  var name = myName() || 'ഞാൻ', n = Math.min(5, Math.max(1, +(($('#soloSize') || {}).value || LS.get('zfq2_size', 2))));
  homeSel(); if (!S.homeSet || !T.playable(QS, S.homeSet)) return toast('കളിക്കാൻ പറ്റുന്ന സെറ്റ് തിരഞ്ഞെടുക്കുക');
  LS.set('zfq2_size', n);
  var t = Date.now(), me = deviceId(), room = T.newRoom({ code: 'SOLO', pid: me, name: name, now: t, solo: true, set: S.homeSet, role: 'a' });
  for (var i = 1; i < n; i++) room.players['m' + i] = { name: '💻 സഹതാരം ' + i, role: 'a', bot: true, skill: 0.78 + Math.random() * 0.15, online: true, joinedAt: t + i };
  for (var j = 1; j <= n; j++) room.players['c' + j] = { name: '💻 കമ്പ്യൂട്ടർ ' + j, role: 'b', bot: true, skill: 0.6 + Math.random() * 0.25, online: true, joinedAt: t + 20 + j };
  disconnect(); S.solo = true; S.me = me; S.code = 'SOLO'; S.room = room; S.t = null; S.bot = {}; S.tryAt = {}; S.view = 'home';
  dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
}
function resumeSolo() { var r = LS.get('zfq2_solo'); if (!r) return; disconnect(); S.solo = true; S.me = deviceId(); S.code = 'SOLO'; S.room = T.normalize(r); S.t = null; S.bot = {}; render(); }
function stepKey(r) { var g = r.g; return [r.code, r.gn || 0, g.phase, (g.cur && g.cur.n) || 0, (g.cur && g.cur.pen) || 0, g.half || 1, (g.cur && g.cur.st) || ''].join('|'); }
function stamp() { var g = S.room && S.room.g, c = g && g.cur; return c ? { n: c.n, st: c.st || 'attack' } : {}; }
function actNow(type, extra) { return Object.assign({ type: type }, stamp(), extra || {}); }
function canDefend() {
  var r = S.room, g = r && r.g, c = g && g.cur;
  if (!c || g.phase !== 'q' || (c.st !== 'shot' && c.st !== 'shoot')) return false;
  return T.teamOf(g, S.me) === T.other(c.t) && (!c.defs || c.defs.indexOf(S.me) >= 0);
}
function botTick(now) { // computer players follow the same rules in Solo
  var r = S.room, g = r.g; if (!g || g.phase !== 'q' || !g.cur) return;
  var c = g.cur;
  if (c.st === 'shot' || c.st === 'shoot') {
    var bk = stepKey(r) + '|button', bb = S.bot[bk];
    if (!bb) {
      var teamBots = (c.defs || T.team(g, T.other(c.t))).filter(function (id) { return T.teamOf(g, id) === T.other(c.t) && r.players[id] && r.players[id].bot; });
      var win = c.st === 'shot' ? T.SAVE_MS : T.SHOOT_MS;
      var human = T.teamOf(g, S.me) === T.other(c.t);
      // leave the human player time to press the button when his computer team mate could also press it
      var delay = c.st === 'shot' ? (human ? 3000 + Math.random() * 1500 : 1200 + Math.random() * 2800) : (human ? 2000 + Math.random() * 700 : 1000 + Math.random() * 1500);
      bb = S.bot[bk] = { at: c.dl - win + delay, id: teamBots.length && Math.random() < 0.8 ? teamBots[Math.floor(Math.random() * teamBots.length)] : '' };
    }
    if (!bb.done && bb.id && now >= bb.at && now <= c.dl) {
      bb.done = 1;
      dispatch(actNow(c.st === 'shot' ? 'save' : 'shoot', { pid: bb.id, by: bb.id }), true);
    }
    return;
  }
  T.attackers(r).forEach(function (id) {
    var p = r.players[id]; if (!p || !p.bot) return;
    if (c.st === 'save' ? !!c.sa : !!c.ans[id]) return;
    var start = c.st === 'save' ? c.saveAt : c.at;
    var k = stepKey(r) + '|' + id, b = S.bot[k];
    if (!b) { var x = T.botAns(p.skill); b = S.bot[k] = { at: start + x.ms, ok: x.ok }; }
    if (b.done || now < b.at) return; b.done = 1;
    var bq = T.qOf(QS, T.activeRef(c, id)), wrong = bq ? bq.o.filter(function (x, i) { return i !== bq.a; }) : [], tx = bq ? (b.ok ? String(bq.o[bq.a]) : String(wrong[Math.floor(Math.random() * Math.max(1, wrong.length))] || '—')) : '';
    dispatch(actNow('ans', { pid: id, ok: b.ok, typed: tx, by: id }), true);
  });
}

// ------------------------------------------------------------ my steps
function amAdmin() { return !!S.room && T.isAdmin(S.room, S.solo ? 'solo' : S.me); }
function myQRef() { var g = S.room && S.room.g; return g && g.phase === 'q' && g.cur ? T.activeRef(g.cur, S.me) : ''; }
function myTurn() { var g = S.room && S.room.g; return !!myQRef() && !(g.cur.st === 'save' ? g.cur.sa : g.cur.ans[S.me]); }
function curQ() { var ref = myQRef(); return ref ? T.qOf(QS, ref) : null; }
function localTurn() {
  var k = stepKey(S.room);
  if (!S.t || S.t.key !== k) S.t = { key: k, typed: '' };
  return S.t;
}
function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
var ZF_FALLBACK = { judge: function (a, q) { try { return !!(window.ZAnswer && window.ZAnswer.judge(a, q)); } catch (e) { return false; } } }; // only if football/fanswer.js did not load
function answerStart(c) { return c.st === 'save' ? c.saveAt : c.at; }
function submitAnswer() {
  var g = S.room && S.room.g; if (!myTurn()) return;
  var q = curQ(), t = localTurn(), ae = $('#ansIn'), av = (ae ? ae.value : t.typed || '').trim(); if (!q) return;
  if (!av) { toast('ഉത്തരം ടൈപ്പ് ചെയ്യുക'); if (ae) ae.focus(); return; }
  var sk = stepKey(S.room); if (S.ansSent === sk) return; S.ansSent = sk;
  if (serverNow() - answerStart(g.cur) > T.ANS_MS) { toast('⏱️ ഒരു മിനിറ്റ് കഴിഞ്ഞു'); return; } // the tick sends the timeout
  var ZF = window.ZFootballAnswer || ZF_FALLBACK, ok = false; try { ok = !!ZF.judge(av, q); } catch (e) { ok = false; }
  S.myRes = { key: sk, ok: ok, typed: av, right: q.o[q.a] };
  t.typed = '';
  toast(ok ? '✅ ശരി!' : '❌ തെറ്റായി. ശരിയുത്തരം: ' + q.o[q.a], ok);
  dispatch(actNow('ans', { pid: S.me, ok: ok, typed: av }));
}
// ------------------------------------------------------------ ticking: answer, Save and Shoot timers, the match clock, results, computer players
function tick() {
  var r = S.room; if (!r || r.status !== 'playing' || !r.g) return;
  var g = r.g, now = serverNow();
  var ck = $('#clk'); if (ck) ck.textContent = clockTxt(g, now);
  if (g.phase === 'q' && g.cur) {
    var ea = Math.max(0, now - answerStart(g.cur)), lf = Math.max(0, T.ANS_MS - ea);
    var al = $('#ansLeft'); if (al) { al.textContent = mmss(lf); al.parentNode.classList.toggle('low', lf <= 15000); }
    var ab = $('#ansBar'); if (ab) ab.style.width = (100 * Math.min(1, ea / T.ANS_MS)) + '%';
    var bl = $('#btnLeft');
    if (bl && (g.cur.st === 'shot' || g.cur.st === 'shoot')) {
      bl.textContent = String(Math.max(0, Math.ceil((g.cur.dl - now) / 1000)));
      var dbn = $('#defenseBtn'); if (dbn && now > g.cur.dl) dbn.disabled = true;
    }
    if (myTurn() && ea > T.ANS_MS && S.ansSent !== stepKey(r)) { S.ansSent = stepKey(r); toast('⏱️ ഒരു മിനിറ്റ് കഴിഞ്ഞു'); }
    if (T.ansLate(r, now)) {
      var quick = g.cur.st === 'shot' || g.cur.st === 'shoot';
      var key = 'to:' + stepKey(r), wait = quick || S.solo || g.cur.qs[S.me] ? 0 : (r.adm === S.me ? 500 : 2500);
      if (!S.tryAt[key]) S.tryAt[key] = Date.now() + wait;
      if (Date.now() >= S.tryAt[key]) { S.tryAt[key] = Date.now() + (quick ? 1500 : 4000); dispatch(actNow('timeout'), true); }
    }
  }
  if (T.stepDue(r, now)) {
    var k2 = 'nx:' + stepKey(r), ids = Object.keys(r.players).sort(), idx = ids.indexOf(S.me), w2 = S.solo || r.adm === S.me ? 0 : 1200 + Math.max(0, idx) * 400;
    if (!S.tryAt[k2]) S.tryAt[k2] = Date.now() + w2;
    if (Date.now() >= S.tryAt[k2]) { S.tryAt[k2] = Date.now() + 4000; dispatch({ type: 'next' }, true); }
  }
  if (S.solo) botTick(now);
}
