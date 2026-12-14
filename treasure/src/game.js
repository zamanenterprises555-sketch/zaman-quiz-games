// ------------------------------------------------------------ dispatch (Solo: local; room: Firebase transaction)
function dispatch(a, silent) {
  a.by = a.by || (S.solo ? 'solo' : S.me); a.now = serverNow();
  if (S.solo) {
    var r = T.reduce(S.room, a, QS);
    if (r.error) { if (!silent) toast(r.error); return Promise.resolve(false); }
    S.room = r.room; LS.set('zth_solo', S.room); render(); return Promise.resolve(true);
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
  }).catch(function (e) { console.warn(e); toast(/permission/i.test(e && e.message) ? 'റൂം ഇപ്പോൾ തയ്യാറായിട്ടില്ല (പുതിയ Firebase നിയമം Publish ചെയ്യണം). സോളോ കളിക്കാം' : 'റൂം ഉണ്ടാക്കാൻ പറ്റിയില്ല'); });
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
    var ses = LS.get('zth_session'), tok = (ses && ses.code === code && ses.pid === pid && ses.tok) ? ses.tok : randTok();
    connect(code, pid, name, tok, spec, spec ? '' : ph);
  }).catch(function (e) { toast(/permission/i.test(e && e.message) ? 'റൂം ഇപ്പോൾ തയ്യാറായിട്ടില്ല' : 'ജോയിൻ ചെയ്യാൻ പറ്റിയില്ല'); });
}
function useRejoinLink(code, pid, k) {
  return Promise.all([db.ref(ROOMS + code).once('value'), sha(k)]).then(function (res) {
    var v = res[0].val(), p = v && v.players && v.players[pid];
    if (!p || !p.th || p.th !== res[1]) { toast('ഈ ലിങ്ക് ശരിയല്ല / റൂം ഇല്ല'); render(); return; }
    LS.set('zrr_pid', pid); connect(code, pid, p.name, k, false, p.ph || '');
  }).catch(function () { toast('ലിങ്ക് തുറക്കാൻ പറ്റിയില്ല'); render(); });
}
function connect(code, pid, name, tok, spec, ph) {
  ph = E.validPh(ph) ? ph : '';
  disconnect();
  S.solo = false; S.claimFailed = false; S.claiming = false; S.code = code; S.me = pid; S.t = null; S.tryAt = {};
  LS.set('zth_session', { code: code, pid: pid, name: name, left: false, tok: tok, ph: ph });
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
    if (!v) { if (S.tx > 0) return; ref.get().then(function (s2) { if (s2.exists() || ref !== S.ref) return; toast('റൂം ഇല്ലാതായി'); LS.del('zth_session'); disconnect(); S.room = null; render(); }).catch(function () {}); return; }
    if (!first) { first = true; tryJoin(); }
    if (v.ban && v.ban[pid]) { toast('അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കി'); LS.del('zth_session'); disconnect(true); S.room = null; render(); return; }
    if (!v.players || !v.players[pid] || !v.players[pid].name) return;
    S.room = T.normalize(v); render();
    if (isRoomAdmPhone() && S.room.adm !== pid && !S.claimFailed && v.players[pid].online) claimRoom(true);
  }, function (e) { toast('റൂം തുറക്കാൻ പറ്റിയില്ല'); console.warn(e); });
}
function disconnect(gone) {
  Z.stop();
  if (S.ref) { S.ref.off(); try { S.ref.child('players/' + S.me + '/online').onDisconnect().cancel(); if (!gone && S.room && S.room.players[S.me]) S.ref.child('players/' + S.me + '/online').set(false); } catch (e) {} }
  if (db) { db.ref('.info/connected').off(); db.ref('.info/serverTimeOffset').off(); }
  S.ref = null;
}
function leave() {
  Z.stop(); try { speechSynthesis.cancel(); } catch (e) {}
  if (S.solo) { S.room = null; S.solo = false; render(); return; }
  var ses = LS.get('zth_session'); if (ses) { ses.left = true; LS.set('zth_session', ses); }
  disconnect(); S.room = null; render();
}
function cleanupOld() { // rooms older than 24 hours
  if (!db) return;
  db.ref('.info/serverTimeOffset').once('value').then(function (s) {
    return db.ref('treasureRooms').orderByChild('createdAt').endAt(Date.now() + (s.val() || 0) - 864e5 - 120000).limitToFirst(25).once('value');
  }).then(function (snap) { snap.forEach(function (c) { if (c.key !== S.code) c.ref.remove().catch(function () {}); }); }).catch(function (e) { console.warn('cleanup', e && e.message); });
}

// ------------------------------------------------------------ solo (computer players take turns like everyone)
var BOT_NAMES = ['ചുവപ്പ്', 'നീല', 'മഞ്ഞ', 'പച്ച', 'ഓറഞ്ച്', 'വയലറ്റ്', 'സിയാൻ', 'പിങ്ക്', 'വെള്ള', 'ബ്രൗൺ'], BOT_SKILL = [0.82, 0.7, 0.6, 0.75, 0.65, 0.55, 0.8, 0.68, 0.58, 0.72];
function startSolo() {
  var name = myName() || 'ഞാൻ', nb = Math.min(10, Math.max(1, +(($('#soloBots') || {}).value || LS.get('zth_bots', 3))));
  homeSel(); if (!S.homeSet || !T.playable(QS, S.homeSet)) return toast('കളിക്കാൻ പറ്റുന്ന സെറ്റ് തിരഞ്ഞെടുക്കുക');
  LS.set('zth_bots', nb);
  var t = Date.now(), me = deviceId(), room = T.newRoom({ code: 'SOLO', pid: me, name: name, now: t, solo: true, set: S.homeSet });
  for (var i = 1; i <= nb; i++) room.players['bot' + i] = { name: '💻 കമ്പ്യൂട്ടർ ' + i, role: 'r', col: i, bot: true, skill: BOT_SKILL[i - 1], online: true, joinedAt: t + i };
  disconnect(); S.solo = true; S.me = me; S.code = 'SOLO'; S.room = room; S.t = null; S.bot = {}; S.tryAt = {}; S.view = 'home';
  dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
}
function resumeSolo() { var r = LS.get('zth_solo'); if (!r) return; disconnect(); S.solo = true; S.me = deviceId(); S.code = 'SOLO'; S.room = T.normalize(r); S.t = null; S.bot = {}; render(); }
function turnKey(r) { var g = r.g; return [r.code, r.gn || 0, g.rnd, g.ti, g.turn].join('|'); }
function botTick(now) { // a computer player reads after a while (better ones faster), then answers (sometimes wrong -> reads again)
  var r = S.room, g = r.g, id = g.turn, p = r.players[id]; if (!p || !p.bot) return;
  var k = turnKey(r) + '|' + (g.wa || 0) + '|' + (g.rd || 0), b = S.bot[k];
  if (!b) { var sk = p.skill || 0.65; b = S.bot[k] = { at: now + (g.rd ? 1500 + Math.random() * 2500 : (g.rc ? 2500 + Math.random() * 3000 : 4000 + (1 - sk) * 14000 + Math.random() * 6000)), ok: Math.random() < sk }; }
  if (b.done || now < b.at) return; b.done = 1;
  if (!g.rd) dispatch({ type: 'read', pid: id }, true); else dispatch({ type: 'ans', pid: id, ok: b.ok }, true);
}

// ------------------------------------------------------------ my turn: read aloud, then say the answer
function amAdmin() { return !!S.room && T.isAdmin(S.room, S.solo ? 'solo' : S.me); }
function myTurn() { var r = S.room, g = r && r.g; return !!(g && g.phase === 'play' && g.turn === S.me && r.status === 'racing'); }
function langOf(texts) { return texts.some(function (x) { return Z.hasMl(x); }) ? 'ml-IN' : 'en-IN'; }
function curQ() { var x = T.questionFor(S.room, S.me, QS); return x && x.q; }
function localTurn() { // local state of my turn (red words, typed text); new for every turn, cleared after every wrong answer
  var r = S.room, g = r.g, k = turnKey(r);
  if (!S.t || S.t.key !== k) { Z.stop(); S.t = { key: k, miss: null, heard: '', listen: '', pk: '', typed: '', qtyped: '', type: false, note: '' }; }
  var pk = (g.rd ? 'a' : 'r') + '|' + (g.wa || 0);
  if (S.t.pk !== pk) {
    S.t.pk = pk; S.t.note = '';
    S.t.typed = ''; S.t.qtyped = ''; if (!g.rd && g.wa) { S.t.miss = null; S.t.heard = ''; } // a clean box for every unlock; the reading starts clean after a wrong answer
  }
  return S.t;
}
function micError(code) {
  if (code === 'stopped') return;
  if (code === 'not-allowed' || code === 'service-not-allowed') { S.micMsg = 'deny'; render(); return; }
  if (code === 'no-speech' || code === 'aborted') return toast('ഒന്നും കേട്ടില്ല. വീണ്ടും ശ്രമിക്കൂ');
  S.micMsg = 'err'; render(); // network, audio-capture, start failure, anything else (v1.4.0): the typing box opens, no blocker
}
function startRead() {
  if (!myTurn() || S.room.g.rd) return; if (!Z.supported()) { S.micMsg = 'nosr'; render(); return; }
  var q = curQ(); if (!q) return; LS.set('zth_micok', 1); S.micMsg = '';
  var t = localTurn(); t.listen = 'read'; t.live = ''; t.fin = 0; render();
  // live: the heard words show on screen; the moment they already read the whole question the mic stops by itself
  Z.listen(langOf([q.q]), {
    onInterim: function (text) { if (S.t !== t || t.listen !== 'read') return; t.live = text; var el = $('#liveHeard'); if (el) el.textContent = text || '…'; },
    isMatch: function (alts) { return Z.checkReading(q.q, alts).ok; }
  }).then(function (res) {
    if (!myTurn() || S.t !== t) return; t.listen = ''; t.fin = 0;
    var c = Z.checkReading(q.q, res.alts); t.miss = c.miss; t.heard = c.heard;
    if (c.ok) dispatch({ type: 'read', pid: S.me }); else { dispatch({ type: 'try', pid: S.me, miss: c.miss.length }, true); render(); }
  }, function (e) { if (S.t === t) { t.listen = ''; t.fin = 0; render(); } micError(e && e.code); });
}
// «⏹️ വായിച്ചു കഴിഞ്ഞു»: the mic goes off now and everything heard so far is checked (missed words turn red)
function finishRead() {
  var t = S.t; if (!t || t.listen !== 'read' || t.fin) return; t.fin = 1;
  var b = $('#doneBtn'); if (b) { b.disabled = true; b.textContent = '⏳ പരിശോധിക്കുന്നു…'; }
  if (!Z.finish()) { t.listen = ''; t.fin = 0; render(); }
}
// v1.4.0: no microphone / microphone does not work: the player TYPES the question in his own words (the IDEA is enough, ZTreasureQ.judgeQuestion)
var ZQ_FALLBACK = { // only if treasure/qidea.js did not load: a simple word check
  judgeQuestion: function (t, q) { var w = String(t || '').toLowerCase().split(/\s+/).filter(function (x) { return x.length > 2; }), s = String(q && q.q || '').toLowerCase(), n = 0; w.forEach(function (x) { if (s.indexOf(x) >= 0) n++; }); return n >= 2 || (w.length === 1 && n === 1); }
};
function typeNow() { // «⌨️ ടൈപ്പ് ചെയ്യുക»: the microphone goes off, the typing box opens
  if (!myTurn() || S.room.g.rd) return; var t = localTurn(); Z.stop(); t.listen = ''; t.fin = 0; t.type = true; t.rdfocus = 1; render();
}
function submitIdea() {
  var g = S.room && S.room.g; if (!myTurn() || g.rd) return;
  var q = curQ(), t = localTurn(), el = $('#rdIn'), v = (el ? el.value : t.qtyped || '').trim(); if (!q) return;
  if (!v) { toast('ചോദ്യത്തിന്റെ ആശയം ടൈപ്പ് ചെയ്യൂ'); if (el) el.focus(); return; }
  Z.stop(); t.listen = ''; t.fin = 0; // the microphone is always off when the typed question goes
  var ok = false; try { ok = !!(window.ZTreasureQ || ZQ_FALLBACK).judgeQuestion(v, q); } catch (e) { ok = false; }
  if (ok) { t.qtyped = ''; t.miss = null; dispatch({ type: 'read', pid: S.me }); return; } // the same as a successful reading
  toast('❌ ചോദ്യത്തിന്റെ ആശയം ശരിയായില്ല, വീണ്ടും ശ്രമിക്കൂ');
  dispatch({ type: 'try', pid: S.me, miss: 0 }, true); render(); // the same as a failed reading: the turn stays, he tries again
}
// typed answer (no options, no microphone): checked in the phone by answer.js against the stored right answer
function submitAnswer() {
  var g = S.room && S.room.g; if (!myTurn() || !g.rd) return;
  var q = curQ(), t = localTurn(), el = $('#ansIn'), v = (el ? el.value : t.typed || '').trim(); if (!q) return;
  if (!v) { toast('ഉത്തരം ടൈപ്പ് ചെയ്യുക'); if (el) el.focus(); return; }
  var ok = window.ZAnswer.judge(v, q); t.said = v; t.typed = '';
  if (!ok) toast((g.dr[S.me] || 0) === T.DOORS - 1 ? '❌ ഉത്തരം തെറ്റി! അടുത്ത കളിക്കാരന് അവസരം.' : '❌ ഉത്തരം തെറ്റി. ചോദ്യം വീണ്ടും വായിക്കൂ');
  dispatch({ type: 'ans', pid: S.me, ok: ok });
}
// ------------------------------------------------------------ ticking: auto skip after 60 s without activity, computer players
function tick() {
  var r = S.room; if (!r || r.status !== 'racing' || !r.g || r.g.phase !== 'play') return;
  var g = r.g, now = serverNow();
  var el = $('#turnClock'); if (el) el.textContent = secTxt(now - (g.ts || now)).replace('ഒഴിവാക്കി', '0');
  var il = $('#idleLeft'); if (il) { var left = Math.max(0, Math.ceil((T.SKIP_MS - (now - (g.act || now))) / 1000)); il.textContent = left; }
  if (S.solo) { botTick(now); if (T.idle(r, now)) dispatch({ type: 'skip', turn: g.turn }, true); return; }
  if (T.idle(r, now)) { // admin phone first, then anybody (a phone that left must not stop the game)
    var key = 'skip:' + turnKey(r), others = Object.keys(r.players).sort(), idx = others.indexOf(S.me), wait = r.adm === S.me ? 0 : 3000 + Math.max(0, idx) * 700;
    if (!S.tryAt[key]) S.tryAt[key] = Date.now() + wait;
    if (Date.now() >= S.tryAt[key]) { S.tryAt[key] = Date.now() + 5000; dispatch({ type: 'skip', turn: g.turn }, true); }
  }
}
