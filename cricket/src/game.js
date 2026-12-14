// ------------------------------------------------------------ dispatch (Solo: local; room: Firebase transaction)
function dispatch(a, silent) {
  a.by = a.by || (S.solo ? 'solo' : S.me); a.now = serverNow();
  if (S.solo) {
    var r = T.reduce(S.room, a, QS);
    if (r.error) { if (!silent) toast(r.error); return Promise.resolve(false); }
    S.room = r.room; LS.set('zcq2_solo', S.room); render(); return Promise.resolve(true);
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
    if (!isNewRoom(s.val())) return toast('ഇത് പഴയ ക്രിക്കറ്റ് റൂം ആണ്. പുതിയ റൂം ഉണ്ടാക്കുക');
    var ses = LS.get('zcq2_session'), tok = (ses && ses.code === code && ses.pid === pid && ses.tok) ? ses.tok : randTok();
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
  LS.set('zcq2_session', { code: code, pid: pid, name: name, left: false, tok: tok, ph: ph });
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
    if (!v) { if (S.tx > 0) return; ref.get().then(function (s2) { if (s2.exists() || ref !== S.ref) return; toast('റൂം ഇല്ലാതായി'); LS.del('zcq2_session'); disconnect(); S.room = null; render(); }).catch(function () {}); return; }
    if (!isNewRoom(v)) { toast('ഇത് പഴയ ക്രിക്കറ്റ് റൂം ആണ്'); LS.del('zcq2_session'); disconnect(); S.room = null; render(); return; }
    if (!first) { first = true; tryJoin(); }
    if (v.ban && v.ban[pid]) { toast('അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കി'); LS.del('zcq2_session'); disconnect(true); S.room = null; render(); return; }
    if (!v.players || !v.players[pid] || !v.players[pid].name) return;
    S.room = T.normalize(v); render();
    if (isRoomAdmPhone() && S.room.adm !== pid && !S.claimFailed && v.players[pid].online) claimRoom(true);
  }, function (e) { toast('റൂം തുറക്കാൻ പറ്റിയില്ല'); console.warn(e); });
}
function disconnect(gone) {
  stopMic();
  if (S.ref) { S.ref.off(); try { S.ref.child('players/' + S.me + '/online').onDisconnect().cancel(); if (!gone && S.room && S.room.players[S.me]) S.ref.child('players/' + S.me + '/online').set(false); } catch (e) {} }
  if (db) { db.ref('.info/connected').off(); db.ref('.info/serverTimeOffset').off(); }
  S.ref = null;
}
function leave() {
  stopMic();
  if (S.solo) { S.room = null; S.solo = false; render(); return; }
  var ses = LS.get('zcq2_session'); if (ses) { ses.left = true; LS.set('zcq2_session', ses); }
  disconnect(); S.room = null; render();
}
function cleanupOld() { // new-format cricket rooms older than 24 hours (old-format rooms are left to the old app)
  if (!db) return;
  db.ref('.info/serverTimeOffset').once('value').then(function (s) {
    return db.ref('rooms').orderByChild('createdAt').endAt(Date.now() + (s.val() || 0) - 864e5 - 120000).limitToFirst(25).once('value');
  }).then(function (snap) { snap.forEach(function (c) { var v = c.val(); if (c.key !== S.code && v && v.gm === T.GM) c.ref.remove().catch(function () {}); }); }).catch(function (e) { console.warn('cleanup', e && e.message); });
}

// ------------------------------------------------------------ solo (a computer team, same rules)
function startSolo() {
  var name = myName() || 'ഞാൻ', n = Math.min(11, Math.max(1, +(($('#soloSize') || {}).value || LS.get('zcq2_size', 3))));
  homeSel(); if (!S.homeSet || !T.playable(QS, S.homeSet)) return toast('കളിക്കാൻ പറ്റുന്ന സെറ്റ് തിരഞ്ഞെടുക്കുക');
  LS.set('zcq2_size', n);
  var t = Date.now(), me = deviceId(), room = T.newRoom({ code: 'SOLO', pid: me, name: name, now: t, solo: true, set: S.homeSet, role: 'a' });
  for (var i = 1; i < n; i++) room.players['m' + i] = { name: '💻 സഹതാരം ' + i, role: 'a', bot: true, skill: 0.6 + Math.random() * 0.25, online: true, joinedAt: t + i };
  for (var j = 1; j <= n; j++) room.players['c' + j] = { name: '💻 കമ്പ്യൂട്ടർ ' + j, role: 'b', bot: true, skill: 0.55 + Math.random() * 0.3, online: true, joinedAt: t + 20 + j };
  room.cap = { a: me, b: 'c1' };
  disconnect(); S.solo = true; S.me = me; S.code = 'SOLO'; S.room = room; S.t = null; S.bot = {}; S.tryAt = {}; S.view = 'home';
  dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
}
function resumeSolo() { var r = LS.get('zcq2_solo'); if (!r) return; disconnect(); S.solo = true; S.me = deviceId(); S.code = 'SOLO'; S.room = T.normalize(r); S.t = null; S.bot = {}; render(); }
function stepKey(r) { var g = r.g, I = T.inn(g) || {}; return [r.code, r.gn || 0, g.inn || 1, I.balls || 0, I.wk || 0, g.phase, (g.cur && g.cur.ref) || '', (g.cur && g.cur.rd) || 0].join('|'); }
function isBot(id) { var p = S.room && S.room.players[id]; return !!(p && p.bot); }
function botTick(now) { // computer captain / bowler / batsman
  var r = S.room, g = r.g, who = T.actor(r); if (!who || !isBot(who)) return;
  var I = T.inn(g), k = stepKey(r), b = S.bot[k], sk = r.players[who].skill || 0.7;
  if (!b) {
    b = S.bot[k] = { at: now + 1200 + Math.random() * 1300 };
    if (g.phase === 'shot') { b.s = T.botShot(sk); b.at = g.cur.at + Math.min(b.s.ms, T.SHOT_MS + 400); }
    if (g.phase === 'verify') b.at = now + 2500 + Math.random() * 3500; // the computer types its answer
  }
  if (b.done || now < b.at) return; b.done = 1;
  var A = function (x) { x.by = who; dispatch(x, true); };
  if (g.phase === 'choose') return A({ type: 'choose', pick: Math.random() < 0.5 ? 'bat' : 'bowl' });
  if (g.phase === 'openers') { var bt = T.team(g, I.bat); return A({ type: 'openers', st: bt[0], ns: bt[1] || '' }); }
  if (g.phase === 'next') return A({ type: 'next', pid: T.unbatted(g, I)[0] });
  if (g.phase === 'bowler') { var bl = T.team(g, I.bowl), pk = bl.filter(function (id) { return id !== I.prev; }); var p = pk.length ? pk[Math.floor(Math.random() * pk.length)] : bl[0]; return A({ type: 'bowler', pid: p, allow: p === I.prev }); }
  if (g.phase === 'bowl') { var pl = T.pool(QS, g.set), un = pl.filter(function (x) { return g.used.indexOf(x) < 0; }); if (!un.length) un = pl; return A({ type: 'bowl', ref: un[Math.floor(Math.random() * un.length)] }); }
  if (g.phase === 'shot') { var s = S.bot[k].s, q = T.qOf(QS, g.cur.ref); if (!s.ok && s.ms < T.SHOT_MS) return A({ type: 'shot', oi: ((q ? q.a : 0) + 1) % 4, ms: s.ms }); if (s.ms > T.SHOT_MS) return; S.bot['v' + r.gn + '|' + g.inn + '|' + I.balls] = s; return A({ type: 'shot', oi: q ? q.a : 0, ms: s.ms }); }
  if (g.phase === 'verify') { var sv = S.bot['v' + r.gn + '|' + g.inn + '|' + I.balls] || { ans: true }; return A({ type: 'vans', ok: sv.ans }); }
}

// ------------------------------------------------------------ my steps
function amAdmin() { return !!S.room && T.isAdmin(S.room, S.solo ? 'solo' : S.me); }
function meActor() { var r = S.room; return !!(r && r.status === 'racing' && T.actor(r) === S.me); }
function myTurn() { var g = S.room && S.room.g; return meActor() && (g.phase === 'shot' || g.phase === 'verify'); }
function curQ() { var g = S.room && S.room.g; return g && g.cur ? T.qOf(QS, g.cur.ref) : null; }
function localTurn() {
  var k = stepKey(S.room).replace(/\|[01]$/, '');
  if (!S.t || S.t.key !== k) { stopMic(); S.t = { key: k, typed: '', qtyped: '' }; }
  return S.t;
}
function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function shownAt(g) { var k = (S.room.gn || 0) + '|' + g.inn + '|' + g.cur.ref + '|' + g.cur.at; if (!S.shown[k]) S.shown[k] = Date.now(); return S.shown[k]; }
function tapOption(oi) {
  var g = S.room.g; if (!myTurn() || g.phase !== 'shot' || S.shotSent === g.cur.at) return;
  S.shotSent = g.cur.at; var ms = Date.now() - shownAt(g);
  dispatch({ type: 'shot', oi: oi, ms: ms });
}
// ---- voice input (Web Speech API, optional): 🎤 fills the question box or the answer box; typing always works
function micSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
function micUi() {
  ['q', 'a'].forEach(function (w) { var b = $('#' + w + 'MicBtn'); if (!b) return; var on = !!(S.mic && S.mic.which === w); b.classList.toggle('rec', on); b.textContent = on ? '⏹ നിർത്തുക' : '🎤'; });
  var n = $('#micNote'); if (n) n.textContent = micNoteText();
}
function stopMic() {
  var m = S.mic; S.mic = null;
  if (m && m.rec) { try { m.rec.onresult = m.rec.onerror = m.rec.onend = null; m.rec.stop(); } catch (e) { try { m.rec.abort(); } catch (e2) {} } }
  micUi();
}
function toggleMic(which) {
  var g = S.room && S.room.g; if (!myTurn() || g.phase !== 'verify' || !micSupported() || S.micDeny) return;
  if (S.mic && S.mic.which === which) return stopMic();
  stopMic(); // the other box's microphone (if on) stops first
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec;
  try { rec = new SR(); rec.lang = 'ml-IN'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1; } catch (e) { S.micDeny = true; render(); return; }
  var t = localTurn(), m = S.mic = { which: which, rec: rec };
  rec.onresult = function (ev) {
    if (S.mic !== m) return;
    var txt = '', i; for (i = 0; i < ev.results.length; i++) txt += (i ? ' ' : '') + (ev.results[i][0] ? ev.results[i][0].transcript : '');
    txt = txt.replace(/\s+/g, ' ').trim(); if (which === 'q') t.qtyped = txt; else t.typed = txt;
    var el = $(which === 'q' ? '#qIn' : '#ansIn'); if (el) el.value = txt;
  };
  rec.onerror = function (ev) {
    if (S.mic !== m) return; var c = ev && ev.error;
    if (c === 'no-speech' || c === 'aborted') return;
    S.mic = null; if (c === 'not-allowed' || c === 'service-not-allowed' || c === 'audio-capture' || c === 'network' || c === 'language-not-supported') { S.micDeny = true; render(); } else micUi();
  };
  rec.onend = function () { if (S.mic === m) { S.mic = null; micUi(); } };
  try { rec.start(); } catch (e) { S.mic = null; S.micDeny = true; render(); return; }
  micUi();
}
var ZC_FALLBACK = { // only if cricket/canswer.js did not load on this phone: the normal checker for the answer, a simple word check for the question idea
  judge: function (a, q) { try { return !!(window.ZAnswer && window.ZAnswer.judge(a, q)); } catch (e) { return false; } },
  judgeQuestion: function (t, q) { var w = String(t || '').toLowerCase().split(/\s+/).filter(function (x) { return x.length > 2; }), s = String(q && q.q || '').toLowerCase(), n = 0; w.forEach(function (x) { if (s.indexOf(x) >= 0) n++; }); return n >= 2 || (w.length === 1 && n === 1); }
};
function submitAnswer() {
  var g = S.room && S.room.g; if (!myTurn() || g.phase !== 'verify') return;
  var q = curQ(), t = localTurn(), qe = $('#qIn'), ae = $('#ansIn'), qv = (qe ? qe.value : t.qtyped || '').trim(), av = (ae ? ae.value : t.typed || '').trim(); if (!q) return;
  if (!qv && !av) { toast('ചോദ്യവും ഉത്തരവും പറയുക / ടൈപ്പ് ചെയ്യുക'); if (qe) qe.focus(); return; }
  stopMic(); // the microphone is always off when the answer goes
  if (S.ansSent === g.cur.at) return; S.ansSent = g.cur.at;
  if (serverNow() - (g.cur.vat || serverNow()) > T.ANS_MS) { toast('⏱️ രണ്ടര മിനിറ്റ് കഴിഞ്ഞു: ഔട്ട്!'); return; } // the tick sends the timeout
  var ZC = window.ZCricketAnswer || ZC_FALLBACK, qOk = !!qv && ZC.judgeQuestion(qv, q), aOk = !!av && ZC.judge(av, q), ok = qOk && aOk; // the idea of the question AND the answer
  t.typed = ''; t.qtyped = '';
  if (!ok) toast(!qOk && !aOk ? '❌ ചോദ്യവും ഉത്തരവും ശരിയായില്ല: ഔട്ട്!' : !qOk ? '❌ ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല: ഔട്ട്!' : '❌ ഉത്തരം തെറ്റായി: ഔട്ട്!');
  dispatch({ type: 'vans', ok: ok, why: ok ? '' : !qOk && !aOk ? 'qa' : !qOk ? 'q' : 'a' });
}
// captain / bowler choices
function cricketAct(a, b) {
  var r = S.room; if (!r) return false;
  if (a === 'choose') { dispatch({ type: 'choose', pick: b.dataset.p }); return true; }
  if (a === 'openers') { var st = $('#selSt').value, ns = $('#selNs') ? $('#selNs').value : ''; if (ns && ns === st) { toast('രണ്ട് വ്യത്യസ്ത ബാറ്റ്സ്മാൻമാരെ തിരഞ്ഞെടുക്കുക'); return true; } S.sel = {}; dispatch({ type: 'openers', st: st, ns: ns }); return true; }
  if (a === 'next') { dispatch({ type: 'next', pid: b.dataset.id }); return true; }
  if (a === 'bowler') {
    var id = b.dataset.id, I = T.inn(r.g), again = id === I.prev && I.balls > 0;
    if (again && !confirm(nm(id) + ' കഴിഞ്ഞ ഓവറും എറിഞ്ഞു. തുടർച്ചയായി അടുത്ത ഓവറും എറിയാൻ ക്യാപ്റ്റനായ നിങ്ങൾ അനുമതി നൽകുന്നോ?')) return true;
    dispatch({ type: 'bowler', pid: id, allow: again }); return true;
  }
  if (a === 'bowlQ') { dispatch({ type: 'bowl', ref: b.dataset.ref }); return true; }
  if (a === 'opt') { tapOption(+b.dataset.oi); return true; }
  if (a === 'cap') { dispatch({ type: 'cap', team: b.dataset.t, pid: b.dataset.id }); return true; }
  if (a === 'qMore') { S.qAll = !S.qAll; render(); return true; }
  return false;
}
// ------------------------------------------------------------ ticking: the 10 s timer, the 2:30 typed-answer timer, auto skip after 60 s (not while typing), computer players
function tick() {
  var r = S.room; if (!r || r.status !== 'racing' || !r.g) return;
  var g = r.g, now = serverNow();
  if (g.phase === 'shot' && g.cur) {
    var el2 = myTurn() ? Date.now() - shownAt(g) : now - g.cur.at, left = Math.max(0, T.SHOT_MS - el2);
    var tn = $('#shotLeft'); if (tn) tn.textContent = (left / 1000).toFixed(1);
    var bar = $('#shotBar'); if (bar) bar.style.width = (100 * Math.min(1, el2 / T.SHOT_MS)) + '%';
    var zr = $('#zoneNow'); if (zr) { var rr = T.runsFor(el2); zr.textContent = rr ? rr + (rr === 1 ? ' റൺ' : ' റൺസ്') : 'ബൗൾഡ്'; }
    if (myTurn() && el2 > T.SHOT_MS && S.shotSent !== g.cur.at) { S.shotSent = g.cur.at; toast('⏱️ 10 സെക്കൻഡ് കഴിഞ്ഞു: ക്ലീൻ ബൗൾഡ്!'); }
    if (T.shotLate(r, now)) {
      var key = 'to:' + stepKey(r), wait = S.solo || T.actor(r) === S.me ? 0 : (r.adm === S.me ? 500 : 2500);
      if (!S.tryAt[key]) S.tryAt[key] = Date.now() + wait;
      if (Date.now() >= S.tryAt[key]) { S.tryAt[key] = Date.now() + 4000; dispatch({ type: 'timeout' }, true); }
    }
  }
  if (g.phase === 'verify' && g.cur) { // typed answer: 2 min 30 s countdown (mm:ss)
    var ea = Math.max(0, now - (g.cur.vat || now)), lf = Math.max(0, T.ANS_MS - ea);
    var al = $('#ansLeft'); if (al) { al.textContent = mmss(lf); al.parentNode.classList.toggle('low', lf <= 30000); }
    var ab = $('#ansBar'); if (ab) ab.style.width = (100 * Math.min(1, ea / T.ANS_MS)) + '%';
    if (myTurn() && ea > T.ANS_MS && S.ansSent !== g.cur.at) { S.ansSent = g.cur.at; stopMic(); toast('⏱️ രണ്ടര മിനിറ്റ് കഴിഞ്ഞു: ഔട്ട്!'); }
    if (T.ansLate(r, now)) {
      var key3 = 'at:' + stepKey(r), wait3 = S.solo || T.actor(r) === S.me ? 0 : (r.adm === S.me ? 500 : 2500);
      if (!S.tryAt[key3]) S.tryAt[key3] = Date.now() + wait3;
      if (Date.now() >= S.tryAt[key3]) { S.tryAt[key3] = Date.now() + 4000; dispatch({ type: 'timeout' }, true); }
    }
  }
  var il = $('#idleLeft'); if (il) il.textContent = Math.max(0, Math.ceil((T.SKIP_MS - (now - (g.act || now))) / 1000));
  if (S.solo) { botTick(now); return; }
  if (T.idle(r, now)) {
    var k2 = 'skip:' + stepKey(r), others = Object.keys(r.players).sort(), idx = others.indexOf(S.me), w2 = r.adm === S.me ? 0 : 3000 + Math.max(0, idx) * 700;
    if (!S.tryAt[k2]) S.tryAt[k2] = Date.now() + w2;
    if (Date.now() >= S.tryAt[k2]) { S.tryAt[k2] = Date.now() + 5000; dispatch({ type: 'skip', phase: g.phase }, true); }
  }
}
