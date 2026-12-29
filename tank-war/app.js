/* Zaman Tank War v1.1.0 - Battle Royale Exact Q&A Typing Quiz
 * Firebase RTDB: rooms/ (v: 2, gm: 'tw1') - no Firebase rules change needed.
 * SHARED WITH REPAIR RALLY (one question store, both ways): ../rally/questions.js + rallyQ/, rallyImg/,
 * rallySlot/, rallyPend/, rallyAdmin/, rallyProof/, rallyAd/, rallyAdI/, rallySProof/, rallyMk/, rallyMkI/, rallyMProof/.
 * Built by tools/build_tankwar.py from tank-war/src/ + shared rally/app.js + tools/lj_ui.js. */
(function () {
'use strict';
var firebaseConfig = {
  apiKey: "AIzaSyBKQQRIcz1eEsz-V0r8WYsOCXBjAsR6XNQ",
  authDomain: "zaman-6587f.firebaseapp.com",
  databaseURL: "https://zaman-6587f-default-rtdb.firebaseio.com",
  projectId: "zaman-6587f",
  storageBucket: "zaman-6587f.firebasestorage.app",
  messagingSenderId: "985807833692",
  appId: "1:985807833692:web:4d331bd0b2e8db0fcdb499"
};
var ACADEMY = 'https://zamanenterprises555-sketch.github.io/zaman-smartphone-repair-academy/';
var ROOMS = 'rooms/', PF = 'w'; // admin proofs: rallyProof/w{CODE}, rallySProof/w{CODE}
var APP_V = '1.1.0';
var JUDGE_URL = 'https://zaman-tank-judge.angadi-valanchery.workers.dev/api/judge';
var READ_SECONDS = 30;
function getReadSeconds() {
  try {
    if (typeof window.ZTW_READ_SECONDS === 'number' && isFinite(window.ZTW_READ_SECONDS) && window.ZTW_READ_SECONDS >= 0) return Math.floor(window.ZTW_READ_SECONDS);
    var p = new URLSearchParams(location.search).get('readSec');
    if (p !== null && p !== '' && isFinite(+p) && +p >= 0) return Math.floor(+p);
  } catch (e) {}
  return READ_SECONDS;
}
var E = window.Engine, T = window.TW, BASE_QS = (typeof questionSets !== 'undefined') ? questionSets : {}, QS = BASE_QS;
var db = null;
try { if (window.firebase) { firebase.initializeApp(firebaseConfig); db = firebase.database(); var emu = null; try { emu = JSON.parse(localStorage.getItem('zrr_emu') || 'null'); } catch (e) {} if (emu && emu.h) db.useEmulator(emu.h, emu.p); } } catch (e) { db = null; }

var $ = function (s) { return document.querySelector(s); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var LS = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};
var S = {
  cq: null, qErr: false, img: {}, imgWait: {}, ed: { set: 0, editId: null, img: null, imgChanged: false, a: -1 },
  view: 'home', room: null, me: null, solo: false, ref: null, code: null, offset: 0,
  homeSet: null, pend: null, slots: null, makers: null, mkInfo: null, won: null,
  rulesOld: false, mkTab: '', rules42: false, admins: null, tryAt: {}, bot: {},
  typedQA: '', typingKey: '', slotKey: '', composing: false, shooting: false, shootTimer: null, shootTarget: null,
  readLeft: 0, readTimer: null, readJustDone: false, qaHidden: false, peekLeft: 0, peekTimer: null, judging: false, judgeAbort: null,
  lastProgSent: -1, lastProgAt: 0,
  lastShotSeq: 0, fxShot: null, fxUntil: 0,
  lastResetSeq: 0, noticeMsg: '', noticeUntil: 0,
  lastAlertKey: '', lastStatus: '',
  muted: !!LS.get('ztw_mute', false)
};
window.ZTW = { S: S, T: T, E: E, V: APP_V, qs: function () { return QS; }, dispatch: function (a, s) { return dispatch(a, s); }, render: function () { render(); } };

function deviceId() { var id = LS.get('zrr_pid'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); LS.set('zrr_pid', id); } return id; }
function serverNow() { return Date.now() + (S.solo ? 0 : S.offset); }
function toast(msg, ok) { var t = $('#toast'); if (!t) return; t.textContent = msg; t.className = 'toast' + (ok ? ' ok' : ''); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2900); }
function col(i) { return E.COLORS[(+i || 0) % E.COLORS.length]; }
function nm(id) { var p = S.room && S.room.players && S.room.players[id]; return p ? p.name : '—'; }
function pcol(id) { var p = S.room && S.room.players && S.room.players[id]; return p ? p.col : 0; }
function phTxt(p) { return p ? String(p).replace(/^(\d{5})(\d{5})$/, '$1 $2') : ''; }
function baseUrl() { return location.origin + location.pathname; }
function firstPlayable() { var ks = Object.keys(QS); for (var i = 0; i < ks.length; i++) if (T.playable(QS, ks[i])) return ks[i]; return ks[0] || 'OPTIONAL QUESTIONS 1'; }
// v1.0.5: default question choice = all sets mixed
var ALL = T.ALL_SET;
function setOk(s) { return !!s && T.playable(QS, s); }
function homeSel() {
  if (!S.homeSet || !setOk(S.homeSet)) S.homeSet = LS.get('ztw_set105') || ALL; // old v1.0.4 choice is not reused: All Sets is the new default
  if (!setOk(S.homeSet)) S.homeSet = setOk(ALL) ? ALL : firstPlayable();
}
function setText(s) { return T.setLabel(s) + ' (' + T.pool(QS, s).length + ' ചോദ്യം)'; }
function myName() { var ip = $('#nameIn'), v = T.cleanName(ip ? ip.value : LS.get('zrr_name', '')); if (v) LS.set('zrr_name', v); return v; }
function myPhone() { var ip = $('#phoneIn'), v = T.cleanPh(ip ? ip.value : LS.get('zrr_phone', '')); if (v) LS.set('zrr_phone', v); return v; }
function genCode() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
function randTok() { var a = new Uint8Array(12); (crypto.getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; })); return Array.prototype.map.call(a, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); }
function sha(s) {
  if (crypto && crypto.subtle) return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return x.toString(16).padStart(2, '0'); }).join(''); });
  var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Promise.resolve((h >>> 0).toString(16).padStart(8, '0'));
}

// Pure Web Audio API Sound Effects (₹0, zero external files, mute toggle)
var SFX = (function () {
  var ctx = null;
  function ac() {
    if (S.muted) return null;
    try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; }
  }
  function tone(freq, dur, type, vol, delay) {
    var c = ac(); if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol || 0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur);
  }
  return {
    lock: function () { tone(520, 0.08, 'triangle', 0.12, 0); tone(780, 0.1, 'triangle', 0.12, 0.07); },
    alert: function () { tone(880, 0.11, 'sawtooth', 0.09, 0); tone(660, 0.13, 'sawtooth', 0.09, 0.13); },
    shield: function () { tone(440, 0.12, 'sine', 0.1, 0); tone(660, 0.15, 'sine', 0.1, 0.08); },
    boom: function () {
      var c = ac(); if (!c) return;
      var t0 = c.currentTime;
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t0); o.frequency.exponentialRampToValueAtTime(34, t0 + 0.36);
      g.gain.setValueAtTime(0.24, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.4);
      // noise burst
      var len = Math.floor(c.sampleRate * 0.28), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      var n = c.createBufferSource(), ng = c.createGain();
      n.buffer = buf; ng.gain.setValueAtTime(0.22, t0); ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      n.connect(ng); ng.connect(c.destination); n.start(t0);
    },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, i * 0.11); }); }
  };
})();

// ======================= shared with Repair Rally (copied from rally/app.js by tools/build_tankwar.py) =======================
// ------------------------------------------------------------ game admin (PIN lock)
// The PIN itself is never stored. The phone keeps only its SHA-256 hash; Firebase keeps the same hash in
// rallyAdmin/h (nobody can read it). Every admin write carries a rallyProof/{id} = {k: hash, t: now}
// in the same update, and the Firebase rules accept it only when k matches. See database.rules.json.
function pinHash(pin) { return sha('zrr-admin-v3|' + String(pin)); }
function admHash() { return LS.get('zrr_adm', null); }
function isAdmPhone() { return !!admHash(); }
function TS() { return firebase.database.ServerValue.TIMESTAMP; }
// v4.2 sub-admins: added by the super admin with their own phone + PIN. The phone keeps only
// sha('zrr-subadm-v42|' + phone + '|' + PIN); it works only while rallyAdI/{that hash} exists, so when the super
// admin removes someone (or gives a new PIN) the old PIN stops working at once (Firebase rules, not only the screen).
function saHash(ph, pin) { return sha('zrr-subadm-v42|' + ph + '|' + String(pin)); }
function saSes() { return isAdmPhone() ? null : LS.get('zrr_sa', null); }
function isSub() { return !!saSes(); }
function isRoomAdmPhone() { return isAdmPhone() || isSub(); }
function sproof(d) { var a = saSes() || {}, o = { k: a.ah, p: a.ph, t: TS() }; if (d) o.d = String(d); return o; }
function admProof(u, id) { if (isAdmPhone()) u['rallyProof/' + id] = proof(); else u['rallySProof/' + id] = sproof(S.me || deviceId()); } // id: 'r' + CODE (take a room) or 'm' + CODE (decisions)
function saFail(e) {
  if (!/permission/i.test(e && e.message)) return toast('ഇന്റർനെറ്റ് പ്രശ്നം. വീണ്ടും ശ്രമിക്കുക');
  var a = saSes(); if (!a) return;
  db.ref('rallyAdI/' + a.ah).once('value').then(function (s) { if (!s.exists()) saLogout('നിങ്ങളെ അഡ്മിൻ സ്ഥാനത്ത് നിന്ന് മാറ്റി / PIN മാറ്റി'); else toast('പറ്റിയില്ല. വീണ്ടും ശ്രമിക്കുക'); }).catch(function () {});
}
function watchSa() {
  var a = saSes(); if (!db || !a || S.saRef) return;
  S.saRef = db.ref('rallyAdI/' + a.ah);
  S.saRef.on('value', function (s) { if (!s.exists()) saLogout('നിങ്ങളെ അഡ്മിൻ സ്ഥാനത്ത് നിന്ന് മാറ്റി / PIN മാറ്റി. അൻവറിനോട് ചോദിക്കുക'); else { var v = s.val(); if (v.n !== a.n) { a.n = v.n; LS.set('zrr_sa', a); } } }, function () { S.saRef = null; });
}
function saLogout(msg) {
  if (S.saRef) S.saRef.off(); S.saRef = null; LS.del('zrr_sa');
  if (mkSes()) { if (S.mkiRef) S.mkiRef.off(); S.mkiRef = null; LS.del('zrr_mk'); S.mkInfo = null; }
  if (['maker', 'cards'].indexOf(S.view) >= 0) S.view = 'editor'; if (msg) toast(msg); render();
}
function proof(id) { return { k: admHash(), t: TS() }; }
function admFail(e) {
  if (S.qErr) return toast('Firebase നിയമം ഇനിയും പുതുക്കിയിട്ടില്ല (README കാണുക)');
  if (/permission/i.test(e && e.message)) { LS.del('zrr_adm'); render(); return toast('PIN മാറിയിരിക്കുന്നു. വീണ്ടും അഡ്മിൻ തുറക്കുക'); }
  toast('ഇന്റർനെറ്റ് പ്രശ്നം. വീണ്ടും ശ്രമിക്കുക');
}
function admUnlock() {
  if (!db) return toast('ഇന്റർനെറ്റ് വേണം');
  var pin = ($('#pinIn') || {}).value || ''; if (pin.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം / അക്ഷരം');
  pinHash(pin).then(function (h) {
    return db.ref('rallyProof/u' + deviceId()).set({ k: h, t: TS() }).then(function () { LS.set('zrr_adm', h); LS.del('zrr_sa'); toast('👑 സൂപ്പർ അഡ്മിൻ തുറന്നു', true); watchExtra(); render(); });
  }).catch(function (e) { toast(S.qErr ? 'Firebase നിയമം ഇനിയും പുതുക്കിയിട്ടില്ല' : /permission/i.test(e && e.message) ? 'PIN തെറ്റാണ്' : 'ഇന്റർനെറ്റ് പ്രശ്നം'); });
}
function admCreate() {
  if (!db) return toast('ഇന്റർനെറ്റ് വേണം');
  var p1 = ($('#pinNew1') || {}).value || '', p2 = ($('#pinNew2') || {}).value || '';
  if (p1.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം / അക്ഷരം'); if (p1 !== p2) return toast('രണ്ട് PIN-ഉം ഒന്നല്ല');
  pinHash(p1).then(function (h) {
    return db.ref('rallyAdmin/h').set(h).then(function () { return db.ref('rallyProof/u' + deviceId()).set({ k: h, t: TS() }); }).then(function () { LS.set('zrr_adm', h); toast('🛡️ അഡ്മിൻ PIN ഉണ്ടാക്കി. ഇത് മറക്കരുത്, ആർക്കും പറയരുത്', true); render(); });
  }).catch(function (e) { toast(S.qErr ? 'Firebase നിയമം ഇനിയും പുതുക്കിയിട്ടില്ല' : /permission/i.test(e && e.message) ? 'PIN നേരത്തെ ഉണ്ടാക്കിയിട്ടുണ്ട്. ആ PIN നൽകി തുറക്കുക' : 'ഇന്റർനെറ്റ് പ്രശ്നം'); });
}
function admChangePin() {
  var p1 = ($('#pinCh1') || {}).value || '', p2 = ($('#pinCh2') || {}).value || '';
  if (p1.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം / അക്ഷരം'); if (p1 !== p2) return toast('രണ്ട് PIN-ഉം ഒന്നല്ല');
  pinHash(p1).then(function (h) {
    var old = admHash();
    var u = { 'rallyAdmin/h': h, 'rallyProof/pin': proof() };
    // standing, question makers and score cards live under the PIN hash: move them to the new PIN
    return Promise.all(['rallyStand/', 'rallyMk/', 'rallyCards/', 'rallyAd/'].map(function (pth) { return db.ref(pth + old).once('value').then(function (s) { if (s.exists() && h !== old) { u[pth + h] = s.val(); u[pth + old] = null; } }); }))
      .then(function () { return db.ref().update(u); }).then(function () { LS.set('zrr_adm', h); stopMakers(); stopAdmins(); toast('👑 സൂപ്പർ അഡ്മിൻ PIN മാറ്റി. പഴയ PIN ഇനി ഒരിടത്തും പ്രവർത്തിക്കില്ല', true); render(); });
  }).catch(admFail);
}
function admLock() { LS.del('zrr_adm'); stopMakers(); stopAdmins(); toast('ഈ ഫോണിൽ അഡ്മിൻ പൂട്ടി', true); S.view = 'editor'; render(); }
// make this (PIN-unlocked) phone the admin of the room it is in
function canClaim(r, auto) { // super: any room (automatically only when nobody else is running it); sub-admin: not a super admin room
  if (!r || S.solo || !isRoomAdmPhone() || r.adm === S.me) return false;
  if (isSub() && r.sa === 1) return false;
  if (!auto || !r.adm) return true;
  var ap = r.players[r.adm]; if (!ap || !ap.online) return true; // the admin phone left
  return isAdmPhone() && r.sa === 1; // another phone of the super admin
}
function takeoverHtml() { // super admin only: take a room another admin is running (lobby or mid-race). No rules change: rallyProof/r{CODE} already can change adm + sa at any time.
  if (!isAdmPhone() || !canClaim(S.room)) return '';
  var r = S.room, who = r.adm && r.players[r.adm] ? esc(nm(r.adm)) : '';
  return '<div class="card takebox" id="takeBox"><p>👑 ഈ റൂം ഇപ്പോൾ ' + (who ? '<b>' + who + '</b>' : 'മറ്റൊരു അഡ്മിൻ') + ' നടത്തുകയാണ്. ഏറ്റെടുത്താൽ ഈ റൂം ഇനി നിങ്ങൾ നിയന്ത്രിക്കും.</p><button class="btn gold" data-act="claimRoom">👑 ഈ റൂം ഞാൻ ഏറ്റെടുക്കാം</button></div>';
}
function claimRoom(auto) {
  var r = S.room; if (!S.ref || !canClaim(r, auto) || S.claiming) return;
  S.claiming = true; var u = {}; u[ROOMS + r.code + '/adm'] = S.me; admProof(u, PF + r.code); if (isAdmPhone() && r.sa !== 1) u[ROOMS + r.code + '/sa'] = 1;
  if (r.status === 'lobby' && r.players[S.me]) u[ROOMS + r.code + '/players/' + S.me + '/role'] = 's'; // admin = controller only, no car
  db.ref().update(u).then(function () { S.claiming = false; toast(isAdmPhone() ? '👑 നിങ്ങൾ ഈ റൂമിന്റെ അഡ്മിൻ' : '🛡️ നിങ്ങൾ ഈ റൂമിന്റെ അഡ്മിൻ', true); }).catch(function (e) { S.claimFailed = true; S.claiming = false; if (isSub()) saFail(e); else admFail(e); });
}

// ------------------------------------------------------------ custom questions (Firebase rallyQ/, images in rallyImg/)
function applyCustom(raw) {
  S.cq = raw || {}; QS = E.mergeSets(BASE_QS, E.customSets(S.cq));
}
function watchCustom() {
  var cached = LS.get('zrr_cq', null); if (cached) applyCustom(cached);
  if (!db) return;
  db.ref('rallyQ').on('value', function (s) {
    S.qErr = false; var raw = s.val() || {}; applyCustom(raw); LS.set('zrr_cq', raw);
    if (!S.room) maybeMigrate(); // old (v3) questions get slots even while the admin is typing
    if (!S.room) softRender(); else if (S.room.status !== 'playing') render();
  }, function (e) { S.qErr = /permission/i.test(e && e.message); if (S.view === 'editor') render(); });
}
function imgSrc(id) { return S.img[id] || ''; }
function loadImg(id) {
  if (!id || S.img[id] || S.imgWait[id]) return;
  if (/[\/.]/.test(id)) { S.img[id] = id; return; } // a file path (questions.js picture questions)
  if (!db) return;
  S.imgWait[id] = 1;
  db.ref('rallyImg/' + id).once('value').then(function (s) { delete S.imgWait[id]; var v = s.val(); if (!v) return; S.img[id] = v; fillImgs(); }).catch(function () { delete S.imgWait[id]; });
}
function fillImgs() {
  var els = document.querySelectorAll('img[data-img]');
  for (var i = 0; i < els.length; i++) { var id = els[i].dataset.img, v = imgSrc(id); if (v && els[i].getAttribute('src') !== v) { els[i].src = v; els[i].parentNode.classList.remove('loading'); } else if (!v) loadImg(id); }
}
function imgHtml(id, cls) { if (!id) return ''; loadImg(id); var v = imgSrc(id); return '<div class="' + (cls || 'qimg') + (v ? '' : ' loading') + '"><img data-img="' + esc(id) + '" alt="ചോദ്യ ചിത്രം"' + (v ? ' src="' + v + '"' : '') + '></div>'; }
function prefetchRace() {
  var g = S.room && S.room.g; if (!g || S.prefetched === g.qo.join()) return; S.prefetched = g.qo.join();
  g.qo.forEach(function (ref) { var q = E.qOf(QS, ref).q; if (q && q.img) loadImg(q.img); });
}
// phone photo -> small JPEG data URL (max 800 px, about 100 kB) so it fits the free Firebase plan
function compressImg(file) {
  return new Promise(function (res, rej) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var max = 800, w = im.naturalWidth, h = im.naturalHeight, data = '';
      for (var pass = 0; pass < 6; pass++) {
        var k = Math.min(1, max / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch); cx.drawImage(im, 0, 0, cw, ch);
        data = cv.toDataURL('image/jpeg', 0.72 - pass * 0.07);
        if (data.length <= 140000) break; max = Math.round(max * 0.8);
      }
      URL.revokeObjectURL(url); res(data);
    };
    im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
    im.src = url;
  });
}

function syncSubStand() {
  if (!db || !isAdmPhone() || !S.rules42) return Promise.resolve(0);
  var AH = admHash(), sp = standPath(), n = 0;
  return db.ref('rallyAd/' + AH).once('value').then(function (s) {
    var ads = s.val() || {}, ahs = Object.keys(ads).map(function (ph) { return (ads[ph] || {}).ah; }).filter(Boolean);
    return Promise.all(ahs.map(function (ah) { return db.ref('rallyCardsA/' + ah).once('value').then(function (x) { return { ah: ah, c: x.val() || {} }; }).catch(function () { return { ah: ah, c: {} }; }); }));
  }).then(function (list) {
    var todo = []; list.forEach(function (x) { Object.keys(x.c).forEach(function (k) { var c = x.c[k]; if (c && !c.sd) todo.push({ ah: x.ah, k: k, c: c }); }); });
    if (!todo.length) return 0;
    return Promise.all([db.ref(sp + '/p').once('value'), db.ref(sp + '/g').once('value')]).then(function (res) {
      var cur = res[0].val() || {}, gs = res[1].val() || {}, u = {}, add = {};
      todo.sort(function (a, b) { return (a.c.t || 0) - (b.c.t || 0); }).forEach(function (x) {
        var c = x.c, gk = String(c.gk || ''); u['rallyCardsA/' + x.ah + '/' + x.k + '/sd'] = 1;
        if (!/^[A-Z0-9]{6}_\d+$/.test(gk) || gs[gk] || add[gk]) return; add[gk] = 1; n++;
        u[sp + '/g/' + gk] = { t: +c.lt || +c.t || 0, gm: +c.gm || 1 };
        (Array.isArray(c.st) ? c.st : Object.keys(c.st || {}).map(function (k) { return c.st[k]; })).forEach(function (y) {
          if (!y || !E.validPh(y.ph)) return; var o = cur[y.ph] || {};
          cur[y.ph] = { n: String(y.n || o.n || '').slice(0, 20), m: (+o.m || 0) + (+y.m || 0), c: (+o.c || 0) + 1, lc: String(c.code), lp: 'sub', lt: +c.lt || +c.t || 0 };
          u[sp + '/p/' + y.ph] = cur[y.ph];
        });
      });
      u['rallyProof/pin'] = proof(); u['rallyProof/cs'] = proof();
      return db.ref().update(u).then(function () { if (n) toast('⭐ അഡ്മിൻമാർ നടത്തിയ ' + n + ' കളി സ്റ്റാൻഡിംഗിൽ ചേർത്തു', true); return n; });
    });
  }).catch(function (e) { console.warn('syncSubStand', e && e.message); return 0; });
}
function standPath() { return 'rallyStand/' + admHash(); }
// ------------------------------------------------------------ questions, question makers, approval, score cards (v4)
// Admin (PIN phone): makers + their PINs, set for each maker, approve / edit / delete, all questions.
// Maker (own phone + own PIN, not the admin PIN): adds questions only into the set the admin gave; they wait in
// rallyPend/ until the admin approves. An approved question takes one of the 30 slots of its set (rallySlot/).
function setCount(n) { return Object.keys((S.cq || {})[n] || {}).length; }
function customList() { // [{n, name, count, ok}] for sets 3, 4, ... that exist, plus the one new questions go to
  var raw = S.cq || {}, out = [], nx = E.nextCustomSet(raw);
  Object.keys(raw).map(Number).filter(function (n) { return n >= E.FIRST_CUSTOM; }).sort(function (a, b) { return a - b; }).forEach(function (n) {
    var c = Object.keys(raw[n] || {}).length; if (c) out.push({ n: n, name: E.optName(n), count: c, ok: E.setPlayable(QS, E.optName(n)) });
  });
  if (nx && !out.some(function (x) { return x.n === nx.n; })) out.push({ n: nx.n, name: nx.name, count: 0, ok: false });
  return out;
}
function customProgress(short) {
  return '<div class="prog">' + customList().map(function (x) {
    var pct = Math.min(100, Math.round(x.count / E.SET_SIZE * 100));
    return '<div class="pg"><div class="pgt"><span>' + esc(x.name) + '</span><b>' + Math.min(x.count, E.SET_SIZE) + '/' + E.SET_SIZE + (x.ok ? ' · ✓ ' + E.setGames(QS, x.name).filter(function (y) { return y.ok; }).length + '/' + E.GAMES + ' കളി തയ്യാർ' : ' · ഉടൻ വരുന്നു') + '</b></div><div class="pgb"><i style="width:' + pct + '%"></i></div></div>';
  }).join('') + (short ? '' : '<p class="small">OPTIONAL QUESTIONS 1, 2 മാറില്ല. ഒരു സെറ്റിൽ അംഗീകരിച്ച 30 ചോദ്യം മാത്രം (കൂടുതൽ പറ്റില്ല). 30 ചോദ്യം = 6 കളി, ഓരോ കളിയിലും 5 ചോദ്യം. 5 ചോദ്യം തികഞ്ഞ കളി കളിക്കാം.</p>') + '</div>';
}
function softRender() { // do not redraw under the user's finger while typing; redraw when the field is left
  var ae = document.activeElement;
  if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && ae.type !== 'radio' && ae.type !== 'checkbox' && $('#editor').contains(ae)) { S.needRender = true; return; }
  render();
}
document.addEventListener('focusout', function () { if (S.needRender) setTimeout(function () { var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; if (S.needRender) { S.needRender = false; render(); } }, 60); });
function pageTop(title, back) {
  return '<div class="row edtop"><button class="btn sec sm" data-act="view" data-v="' + (back || 'home') + '">← ' + (back === 'editor' ? 'അഡ്മിൻ' : 'ഹോം') + '</button><h2>' + title + '</h2></div>' +
    (S.rulesOld ? '<div class="card warn">പുതിയ Firebase rules (v4) ഇനിയും Publish ചെയ്തിട്ടില്ല. database.rules.json Firebase console-ൽ Publish ചെയ്താലേ ചോദ്യം ഉണ്ടാക്കുന്നവർ, അംഗീകാരം, സ്കോർ കാർഡ്, റൂം റേസ് എന്നിവ പ്രവർത്തിക്കൂ.</div>' : '') +
    (!db ? '<div class="card warn">ഇന്റർനെറ്റ് വേണം.</div>' : '');
}
function dropWon() { if (!S.won) return; var ses = LS.get('ztw_session'); if (ses) { ses.left = true; LS.set('ztw_session', ses); } S.won = null; if (S.ref && !S.room) disconnect(true); }
function goView(v) {
  if (v !== 'won') dropWon();
  if (['makers', 'approve', 'qs', 'admins'].indexOf(v) >= 0 && !isAdmPhone()) v = 'editor'; // super admin only
  if (v === 'cards' && !isRoomAdmPhone()) v = 'editor';
  if (v === 'maker' && !mkSes()) v = 'editor';
  if (v === 'stand') return openStanding();
  if (S.room) { if (S.room.status === 'playing' && !confirm('റൂം വിടണോ?')) return; leave(); }
  if (v === 'makers' || v === 'editor' || v === 'admins') { watchMakers(); watchAdmins(); }
  if (v === 'cards') { S.cardOpen = null; loadCards(); }
  if (v !== 'home') watchExtra();
  if (v !== S.edView || v === 'home') { edReset(v === 'maker' ? 'mk' : 'adm'); S.edView = v; }
  S.view = v; render(); try { window.scrollTo(0, 0); } catch (e) {}
}
function tile(v, ic, t, sub, badge) { return '<button class="tile" data-act="view" data-v="' + v + '"><span class="ti">' + ic + '</span><span class="tt"><b>' + t + '</b><small>' + esc(sub) + '</small></span>' + (badge ? '<i class="tb">' + badge + '</i>' : '') + '</button>'; }
function renderEditor() {
  var h = pageTop(isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ' : isSub() ? '🛡️ അഡ്മിൻ' : '📝 ലോഗിൻ', 'home');
  if (isSub()) { $('#editor').innerHTML = h + subMenuHtml(); watchSa(); return; }
  if (S.qErr) h += '<div class="card warn">Firebase നിയമം (rules) ഇനിയും പുതുക്കിയിട്ടില്ല. പുതിയ database.rules.json Firebase console-ൽ Publish ചെയ്യണം.</div>';
  if (!isAdmPhone()) {
    var m = mkSes();
    h += '<div class="card"><h3>📱 ഫോൺ + PIN ലോഗിൻ</h3><p class="small">🛡️ അഡ്മിൻമാരും ✍️ ചോദ്യം ഉണ്ടാക്കുന്നവരും: അൻവർ ചേർത്ത നിങ്ങളുടെ ഫോൺ നമ്പറും നിങ്ങളുടെ PIN-ഉം.</p>' + (m ? '<p>' + esc(m.n) + ' (📱 ' + esc(phTxt(m.ph)) + ') ആയി ലോഗിൻ ചെയ്തിരിക്കുന്നു.</p><button class="btn" data-act="view" data-v="maker">✍️ എന്റെ ചോദ്യങ്ങൾ</button>' :
      '<label class="lbl">മൊബൈൽ നമ്പർ</label><input id="mkPh" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" value="' + esc(LS.get('zrr_phone', '')) + '"><label class="lbl">നിങ്ങളുടെ PIN</label><input id="mkPin" type="password" inputmode="numeric" autocomplete="current-password"><button class="btn" data-act="mkLogin">ലോഗിൻ</button>') + '</div>';
    h += '<div class="card"><h3>👑 സൂപ്പർ അഡ്മിൻ (അൻവർ മാത്രം)</h3><p class="mut">ചോദ്യം അംഗീകരിക്കാനും അഡ്മിൻമാരെയും ചോദ്യം ഉണ്ടാക്കുന്നവരെയും ചേർക്കാനും സൂപ്പർ അഡ്മിൻ PIN വേണം.</p>' +
      '<label class="lbl">സൂപ്പർ അഡ്മിൻ PIN</label><input id="pinIn" type="password" autocomplete="current-password" placeholder="PIN"><button class="btn" data-act="admUnlock">തുറക്കുക</button></div>' +
      '<details class="card"><summary>ആദ്യമായി: അഡ്മിൻ PIN ഉണ്ടാക്കുക</summary><p class="small">ഒരിക്കൽ മാത്രം. കുറഞ്ഞത് 6 അക്കം / അക്ഷരം. PIN Firebase-ൽ സൂക്ഷിക്കില്ല (അതിന്റെ hash മാത്രം).</p>' +
      '<label class="lbl">പുതിയ PIN</label><input id="pinNew1" type="password" autocomplete="new-password"><label class="lbl">PIN വീണ്ടും</label><input id="pinNew2" type="password" autocomplete="new-password"><button class="btn gold" data-act="admCreate">PIN ഉണ്ടാക്കുക</button></details>';
    $('#editor').innerHTML = h; return;
  }
  watchMakers(); watchAdmins(); watchExtra(); maybeMigrate();
  var np = pendList().length, nmk = Object.keys(S.makers || {}).length, nad = Object.keys(S.admins || {}).length;
  h += '<div class="tiles">' + tile('approve', '⏳', 'അംഗീകരിക്കാനുള്ള ചോദ്യങ്ങൾ', S.pend ? (np ? np + ' ചോദ്യം കാത്തിരിക്കുന്നു' : 'ഇപ്പോൾ ഒന്നും ഇല്ല') : '…', np) +
    tile('admins', '🛡️', 'അഡ്മിൻമാർ', !S.rules42 ? 'പുതിയ Firebase rules വേണം' : S.admins ? nad + ' പേർ' : '…') +
    tile('makers', '👥', 'ചോദ്യം ഉണ്ടാക്കുന്നവർ', S.makers ? nmk + ' പേർ' : '…') +
    tile('qs', '📝', 'ചോദ്യങ്ങൾ / സെറ്റുകൾ', 'ചേർക്കുക, മാറ്റുക, മായ്ക്കുക') +
    tile('stand', '🏆', 'സ്റ്റാൻഡിംഗ്', 'എല്ലാ കളികളിലെയും മാർക്ക്') +
    tile('cards', '📜', 'പഴയ സ്കോർ കാർഡുകൾ', 'എല്ലാ അഡ്മിൻമാരുടെയും കളികൾ') + '</div>';
  if (!S.rules42 && !S.rulesOld) h += '<div class="card warn">പുതിയ Firebase rules (v4.2) ഇനിയും Publish ചെയ്തിട്ടില്ല. അത് ചെയ്ത് ആപ്പ് റീഫ്രഷ് ചെയ്താലേ «🛡️ അഡ്മിൻമാർ», ഒരു സമയം ഒരു ഉത്തരം (verify queue) എന്നിവ പ്രവർത്തിക്കൂ. ബാക്കി എല്ലാം ഇപ്പോഴത്തെ പോലെ പ്രവർത്തിക്കും.</div>';
  h += '<div class="card"><h3>സെറ്റുകൾ</h3>' + customProgress(true) + '</div>';
  h += '<details class="card" id="superPin"><summary><b>👑 സൂപ്പർ അഡ്മിൻ PIN മാറ്റുക</b></summary><p class="small">പുതിയ PIN ആർക്കും പറയരുത്. മാറ്റിയാൽ പഴയ PIN ഇനി ഒരു ഫോണിലും പ്രവർത്തിക്കില്ല (പഴയ PIN അറിയുന്ന ആൾ പുറത്താകും). ചോദ്യങ്ങൾ, അഡ്മിൻമാർ, ചോദ്യം ഉണ്ടാക്കുന്നവർ, സ്കോർ കാർഡുകൾ, സ്റ്റാൻഡിംഗ് എല്ലാം അതുപോലെ ഉണ്ടാകും. മാറ്റിയ ശേഷം «🛡️ അഡ്മിൻമാർ», «👥 ചോദ്യം ഉണ്ടാക്കുന്നവർ» ലിസ്റ്റ് നോക്കി അറിയാത്തവരെ ഒഴിവാക്കുക.</p>' +
    '<label class="lbl">പുതിയ PIN (കുറഞ്ഞത് 6)</label><input id="pinCh1" type="password" autocomplete="new-password"><label class="lbl">പുതിയ PIN വീണ്ടും</label><input id="pinCh2" type="password" autocomplete="new-password"><button class="btn gold" data-act="admChange">👑 PIN മാറ്റുക</button></details>' +
    '<details class="card"><summary><b>⚙️ ഈ ഫോൺ</b></summary><p class="small">ഈ ഫോണിൽ സൂപ്പർ അഡ്മിൻ തുറന്നിരിക്കുന്നു. നിങ്ങളുടെ മറ്റൊരു ഫോണിൽ അതേ PIN നൽകി തുറക്കാം.</p>' +
    '<button class="btn sec" data-act="admLock">🔒 ഈ ഫോണിൽ അഡ്മിൻ പൂട്ടുക</button></details>';
  $('#editor').innerHTML = h;
}
// questions list + add form (admin)
function renderQs() {
  if (!S.ed.o) edReset('adm');
  if (S.ed.skipKeep) S.ed.skipKeep = false; else if ($('#edQ')) edKeep();
  maybeMigrate();
  var nx = E.nextCustomSet(S.cq || {}), editing = !!S.ed.editId;
  var h = pageTop('📝 ചോദ്യങ്ങൾ', 'editor');
  h += '<div class="card"><h3>സെറ്റുകൾ</h3>' + customProgress(false) + '</div>';
  h += edFormHtml(editing, nx);
  var sets = customList().filter(function (x) { return x.count; });
  if (sets.length) {
    if (!sets.some(function (x) { return x.n === S.ed.set; })) S.ed.set = sets[sets.length - 1].n;
    var m = (S.cq || {})[S.ed.set] || {}, ids = Object.keys(m).sort();
    h += '<div class="card"><h3>അംഗീകരിച്ച ചോദ്യങ്ങൾ</h3><div class="row wrap">' + sets.map(function (x) { return '<button class="setbtn' + (x.n === S.ed.set ? ' sel' : '') + '" data-act="edSet" data-n="' + x.n + '">സെറ്റ് ' + x.n + ' (' + x.count + ')</button>'; }).join('') + '</div>' +
      ids.map(function (id, k) { var q = m[id] || {}, o = q.o || [];
        return '<div class="edq"><div class="edqh"><b>' + (k + 1) + '.</b> ' + (q.img ? '🖼️ ' : '') + esc(q.q) + '</div><div class="small">ശരി: ' + esc(o[q.a]) + ' · ' + (q.bn ? '✍️ ' + esc(q.bn) : '🛡️ അഡ്മിൻ') + '</div><div class="row"><button class="btn sec sm" data-act="edEdit" data-n="' + S.ed.set + '" data-id="' + esc(id) + '">✏️ മാറ്റുക</button><button class="btn sec sm" data-act="edDel" data-n="' + S.ed.set + '" data-id="' + esc(id) + '">🗑️ മായ്ക്കുക</button></div></div>';
      }).join('') + '</div>';
  }
  $('#editor').innerHTML = h;
}
function edReset(mode) { S.ed.skipKeep = true; S.ed.mode = mode || S.ed.mode || 'adm'; S.ed.kind = ''; S.ed.editId = null; S.ed.editN = 0; S.ed.hadImg = false; S.ed.img = null; S.ed.imgChanged = false; S.ed.a = -1; S.ed.q = ''; S.ed.o = ['', '', '', '']; S.ed.by = ''; S.ed.bn = ''; }
function edKeep() { // keep what is typed when the page re-renders
  var q = $('#edQ'); if (!q) return; S.ed.q = q.value; S.ed.o = [0, 1, 2, 3].map(function (k) { return ($('#edO' + k) || {}).value || ''; });
  var ch = document.querySelector('input[name=edA]:checked'); S.ed.a = ch ? +ch.value : -1;
}
function edFormHtml(editing, nx) {
  var mode = S.ed.mode || 'adm', title, dest = '', info = S.mkInfo || {};
  if (mode === 'mk') { title = editing ? '✏️ എന്റെ ചോദ്യം മാറ്റുക' : '➕ പുതിയ ചോദ്യം'; dest = editing ? (S.ed.kind === 'q' ? '<p class="small">ഇത് അംഗീകരിച്ച ചോദ്യമാണ്. മാറ്റി സേവ് ചെയ്താൽ വീണ്ടും അഡ്മിൻ അംഗീകരിക്കണം.</p>' : '') : '<p class="small">ഇത് പോകുന്നത്: <b>' + esc(E.optName(+info.s)) + '</b>. അഡ്മിൻ അംഗീകരിച്ചാലേ റേസിൽ വരൂ.</p>'; }
  else if (mode === 'pend') { title = '✏️ മാറ്റുക (✍️ ' + esc(S.ed.bn) + ')'; dest = '<p class="small">സേവ് ചെയ്ത ശേഷം «✅ അംഗീകരിക്കുക» അമർത്തുക.</p>'; }
  else { title = editing ? '✏️ ചോദ്യം മാറ്റുക (' + esc(E.optName(S.ed.editN)) + ')' : '➕ പുതിയ ചോദ്യം'; dest = editing ? '' : '<p class="small">ഇത് പോകുന്നത്: <b>' + esc(nx ? nx.name : '') + '</b> (' + ((nx ? nx.count : 0) + 1) + '/' + E.SET_SIZE + ')</p>'; }
  var h = '<div class="card edform"><h3>' + title + '</h3>' + dest +
    '<label class="lbl">ചിത്രം (വേണമെങ്കിൽ)</label><div class="warnimg">⚠️ മനുഷ്യർ, കുട്ടികൾ, മൃഗങ്ങൾ തുടങ്ങി ജീവനുള്ള ഒന്നിന്റെയും ചിത്രം ചേർക്കരുത്. കമ്പോണന്റ്, സർക്യൂട്ട്, ഉപകരണം, ഫോൺ ഭാഗങ്ങൾ മാത്രം.</div>' +
    '<input id="edFile" type="file" accept="image/*" hidden>';
  var curImg = S.ed.imgChanged ? S.ed.img : (editing && S.ed.hadImg ? imgSrc(S.ed.editId) || 'wait' : null);
  if (editing && S.ed.hadImg && !S.ed.imgChanged) loadImg(S.ed.editId);
  if (curImg) h += '<div class="edimg">' + (curImg === 'wait' ? imgHtml(S.ed.editId, 'qimg') : '<div class="qimg"><img id="edPrev" src="' + curImg + '" alt="ചോദ്യ ചിത്രം"></div>') + '<div class="row"><button class="btn sec sm" data-act="edPick">🖼️ ചിത്രം മാറ്റുക</button><button class="btn sec sm" data-act="edNoImg">ചിത്രം വേണ്ട</button></div></div>';
  else h += '<button class="btn sec" data-act="edPick">🖼️ ഫോണിൽ നിന്ന് ചിത്രം തിരഞ്ഞെടുക്കുക</button>';
  h += '<label class="lbl">ചോദ്യം</label><textarea id="edQ" maxlength="400" placeholder="ഉദാ: ഇത് ഏത് കമ്പോണന്റ് ആണ്?">' + esc(S.ed.q || '') + '</textarea>' +
    '<label class="lbl">4 ഉത്തരങ്ങൾ · ശരിയുത്തരത്തിന് ടിക്ക് ഇടുക</label>' + [0, 1, 2, 3].map(function (k) {
      return '<label class="edopt"><input type="radio" name="edA" value="' + k + '"' + (S.ed.a === k ? ' checked' : '') + '><span class="k">' + (k + 1) + '</span><input id="edO' + k + '" maxlength="150" placeholder="ഉത്തരം ' + (k + 1) + '" value="' + esc(S.ed.o[k] || '') + '"><em>ശരി</em></label>';
    }).join('') +
    '<button class="btn" data-act="edSave" id="edSaveBtn">' + (mode === 'mk' && !editing ? '📤 അഡ്മിന് അയക്കുക' : '💾 സേവ് ചെയ്യുക') + '</button>' + (editing ? '<button class="btn sec" data-act="edCancel">റദ്ദാക്കുക</button>' : '') + '</div>';
  return h;
}
// add a question during a race (admin): the same form in a sheet; the running race keeps its questions
function openRaceEditor() { if (!isAdmPhone()) return toast('അഡ്മിൻ PIN വേണം'); watchExtra(); edReset('adm'); S.sheet = 'addq'; renderSheet(); }
function closeSheet() { S.sheet = null; var sh = $('#sheet'); sh.hidden = true; sh.innerHTML = ''; edReset('adm'); }
function renderSheet() {
  if (S.sheet !== 'addq') return;
  if (S.ed.skipKeep) S.ed.skipKeep = false; else if ($('#edQ')) edKeep();
  var nx = E.nextCustomSet(S.cq || {}), sh = $('#sheet'), top = sh.firstChild ? sh.firstChild.scrollTop : 0;
  sh.innerHTML = '<div class="sheetin edsheet"><div class="row sheeth"><h3>➕ ചോദ്യം ചേർക്കുക</h3><button class="btn sec sm" data-act="sheetClose">✕ അടയ്ക്കുക</button></div>' +
    '<p class="small">കളി നടക്കുമ്പോഴും ചേർക്കാം. <b>ഇപ്പോഴത്തെ കളിയിലെ ചോദ്യങ്ങൾ മാറില്ല</b>; പുതിയ ചോദ്യം അടുത്ത സെറ്റിലേക്ക് പോകും (30 തികഞ്ഞാലേ ആ സെറ്റ് കളിക്കാൻ പറ്റൂ).</p>' + customProgress(true) + edFormHtml(false, nx) + '</div>';
  sh.hidden = false; sh.firstChild.scrollTop = top;
}
function edRefresh() { if (S.sheet) renderSheet(); else render(); }
function edFields() {
  edKeep(); var e = S.ed, q = (e.q || '').replace(/\s+/g, ' ').trim(), o = e.o.map(function (x) { return String(x || '').replace(/\s+/g, ' ').trim(); });
  if (!q) { toast('ചോദ്യം എഴുതുക'); return null; }
  if (o.some(function (x) { return !x; })) { toast('4 ഉത്തരവും എഴുതുക'); return null; }
  if (!(e.a >= 0 && e.a <= 3)) { toast('ശരിയുത്തരത്തിന് ടിക്ക് ഇടുക'); return null; }
  return { q: q, o: o, a: e.a, hasImg: e.imgChanged ? !!e.img : !!e.hadImg };
}
function edBusy(on) { S.edBusy = on; var btn = $('#edSaveBtn'); if (btn) { btn.disabled = on; if (on) btn.textContent = 'സേവ് ചെയ്യുന്നു…'; } }
function edSave() {
  if (S.edBusy) return;
  if (S.ed.mode === 'mk') return mkSaveQ();
  if (S.ed.mode === 'pend') return pendSave();
  var f = edFields(); if (!f) return; var e = S.ed;
  if (!S.slots) return toast('ലോഡ് ചെയ്യുന്നു… ഒരു നിമിഷം കഴിഞ്ഞ് വീണ്ടും');
  var n, id, row = { q: f.q, o: f.o, a: f.a, t: TS(), img: f.hasImg ? null : null }, u = {};
  if (e.editId) {
    n = e.editN; id = e.editId; var old = ((S.cq || {})[n] || {})[id] || {};
    if (old.sl != null) row.sl = String(old.sl); if (old.by) { row.by = old.by; row.bn = old.bn || ''; }
  } else {
    var nx = E.nextCustomSet(S.cq || {}); if (!nx) return toast('സെറ്റ് ഇല്ല');
    n = nx.n; id = db.ref('rallyQ').push().key; var free = E.freeSlots(S.cq, S.slots, n);
    if (!free.length) return toast(E.optName(n) + ' നിറഞ്ഞു (30/30)');
    row.sl = free[0]; u['rallySlot/' + n + '/' + row.sl] = id;
  }
  row.img = f.hasImg ? id : null;
  u['rallyQ/' + n + '/' + id] = row; u['rallyProof/' + id] = proof();
  if (e.imgChanged) u['rallyImg/' + id] = e.img || null;
  edBusy(true);
  db.ref().update(u).then(function () {
    edBusy(false); if (e.imgChanged && e.img) S.img[id] = e.img; else if (e.imgChanged) delete S.img[id];
    var cnt = setCount(n);
    toast('സേവ് ചെയ്തു: ' + E.optName(n) + ' (' + cnt + '/' + E.SET_SIZE + ')' + (cnt >= E.SET_SIZE && !e.editId ? ' · സെറ്റ് തികഞ്ഞു, ഇനി അടുത്ത സെറ്റ്' : ''), true);
    S.ed.set = n; if (S.sheet) { closeSheet(); return; } edReset('adm'); render();
  }).catch(function (er) { edBusy(false); var b = $('#edSaveBtn'); if (b) b.textContent = '💾 സേവ് ചെയ്യുക'; if (!e.editId && /permission/i.test(er && er.message)) { reloadSlots(); return toast('ആ സ്ഥാനം ഇപ്പോൾ മറ്റൊരു ചോദ്യം എടുത്തു. വീണ്ടും സേവ് അമർത്തുക'); } admFail(er); });
}
function reloadSlots() { if (db) db.ref('rallySlot').once('value').then(function (s) { S.slots = s.val() || {}; }).catch(function () {}); }
function edEdit(n, id) {
  var q = ((S.cq || {})[n] || {})[id]; if (!q) return;
  edReset('adm'); S.ed.editId = id; S.ed.editN = n; S.ed.q = q.q; S.ed.o = [0, 1, 2, 3].map(function (k) { return (q.o || {})[k] || ''; }); S.ed.a = +q.a; S.ed.hadImg = !!q.img;
  S.panelKey = ''; render(); try { $('.edform').scrollIntoView(); } catch (e) {}
}
function edDel(n, id) {
  if (!confirm('ഈ ചോദ്യം മായ്ക്കണോ?')) return;
  var q = ((S.cq || {})[n] || {})[id] || {}, u = {}; u['rallyQ/' + n + '/' + id] = null; u['rallyImg/' + id] = null; u['rallyProof/' + id] = proof();
  if (q.sl != null) u['rallySlot/' + n + '/' + q.sl] = null;
  db.ref().update(u).then(function () { toast('മായ്ച്ചു', true); if (S.ed.editId === id) edReset('adm'); render(); }).catch(admFail);
}
// old questions (before v4) get a slot once, so a set can never go over 30. Nothing is deleted.
function maybeMigrate() { return; // Tank War: never modifies existing rally questions

  if (S.migrating || S.migFail || !db || !isAdmPhone() || !S.cq || !S.slots || S.rulesOld) return;
  var u = {}, del = {}, cnt = 0;
  Object.keys(S.cq).forEach(function (n) {
    if (!/^\d{1,3}$/.test(n) || +n < E.FIRST_CUSTOM) return;
    var m = S.cq[n] || {}, sl = S.slots[n] || {}, used = {};
    Object.keys(sl).forEach(function (k) { used[k] = 1; var id = sl[k]; if (!m[id] || String(m[id].sl) !== k) del['rallySlot/' + n + '/' + k] = null; }); // stale slot
    Object.keys(m).forEach(function (id) { if (m[id] && m[id].sl != null) used[String(m[id].sl)] = 1; });
    var free = []; for (var k = 0; k < E.SET_SIZE; k++) if (!used[String(k)]) free.push(String(k));
    Object.keys(m).sort().filter(function (id) { return m[id] && m[id].sl == null; }).forEach(function (id) {
      var k = free.shift(); if (k == null) return;
      u['rallyQ/' + n + '/' + id + '/sl'] = k; u['rallySlot/' + n + '/' + k] = id; u['rallyProof/' + id] = proof(); cnt++;
    });
  });
  if (!cnt && !Object.keys(del).length) return; // nothing to do (checked again whenever questions or slots change)
  S.migrating = true;
  (Object.keys(del).length ? db.ref().update(del) : Promise.resolve()).then(function () { return cnt ? db.ref().update(u) : null; })
    .then(function () { S.migrating = false; if (cnt) toast('പഴയ ' + cnt + ' ചോദ്യങ്ങൾക്ക് സെറ്റിൽ സ്ഥാനം കൊടുത്തു (ഒന്നും മായ്ച്ചില്ല)', true); })
    .catch(function (e) { S.migrating = false; S.migFail = true; console.warn('migrate', e && e.message); });
}
function watchExtra() {
  if (!db || S.extraOn || (!isAdmPhone() && !mkSes())) return; S.extraOn = true;
  db.ref('rallyPend').on('value', function (s) { S.pend = s.val() || {}; if (!S.room) softRender(); }, function (e) { S.extraOn = false; if (/permission/i.test(e && e.message)) { S.rulesOld = true; if (!S.room) render(); } });
  db.ref('rallySlot').on('value', function (s) { S.slots = s.val() || {}; if (!S.room) { maybeMigrate(); softRender(); } }, function () {});
}
function pendList() {
  var out = []; Object.keys(S.pend || {}).forEach(function (n) { var m = S.pend[n] || {}; Object.keys(m).forEach(function (id) { if (m[id]) out.push({ n: +n, id: id, q: m[id] }); }); });
  return out.sort(function (a, b) { return (+a.q.t || 0) - (+b.q.t || 0) || (a.id < b.id ? -1 : 1); });
}
function optArr(o) { return [0, 1, 2, 3].map(function (k) { return String((o || {})[k] == null ? '' : o[k]); }); }
function qView(q) { var o = optArr(q.o); return imgHtml(q.img) + '<div class="qtext">' + esc(q.q) + '</div><ol class="olist">' + o.map(function (x, k) { return '<li' + (k === +q.a ? ' class="good"' : '') + '>' + (k === +q.a ? '✅ ' : '') + esc(x) + '</li>'; }).join('') + '</ol>'; }

// ---- admin: approval list
function renderApprove() {
  if (S.ed.mode === 'pend' && S.ed.editId) { if (S.ed.skipKeep) S.ed.skipKeep = false; else if ($('#edQ')) edKeep(); }
  var h = pageTop('⏳ അംഗീകരിക്കാൻ', 'editor'), list = pendList();
  h += '<p class="small">ചോദ്യം ഉണ്ടാക്കുന്നവർ അയച്ചവ. «✅ അംഗീകരിക്കുക» അമർത്തിയാലേ സെറ്റിൽ ചേരൂ, റേസിൽ വരൂ. ഒരു സെറ്റിൽ 30 മാത്രം.</p>';
  if (S.ed.mode === 'pend' && S.ed.editId) h += edFormHtml(true);
  if (!S.pend) h += '<div class="card wait">ലോഡ് ചെയ്യുന്നു…</div>';
  else if (!list.length) h += '<div class="card"><p class="mut">ഇപ്പോൾ ഒന്നും കാത്തിരിക്കുന്നില്ല.</p></div>';
  h += list.map(function (x) {
    var q = x.q, c = setCount(x.n), full = !E.freeSlots(S.cq, S.slots, x.n).length;
    return '<div class="card pq"><div class="pqh"><span class="tag gold">സെറ്റ് ' + x.n + ' · ' + Math.min(c, E.SET_SIZE) + '/' + E.SET_SIZE + '</span> ✍️ <b>' + esc(q.bn) + '</b> <small class="ph">📱 ' + esc(phTxt(q.by)) + '</small></div>' + qView(q) +
      '<div class="row abtn"><button class="btn" data-act="apOk" data-n="' + x.n + '" data-id="' + esc(x.id) + '"' + (full ? ' disabled' : '') + '>✅ അംഗീകരിക്കുക</button></div><div class="row"><button class="btn sec sm" data-act="apEdit" data-n="' + x.n + '" data-id="' + esc(x.id) + '">✏️ മാറ്റുക</button><button class="btn sec sm" data-act="apDel" data-n="' + x.n + '" data-id="' + esc(x.id) + '">🗑️ മായ്ക്കുക</button></div>' +
      (full ? '<p class="small warnt">സെറ്റ് ' + x.n + ' നിറഞ്ഞു (30/30). ഇനി ഈ സെറ്റിൽ അംഗീകരിക്കാൻ പറ്റില്ല.</p>' : '') + '</div>';
  }).join('');
  $('#editor').innerHTML = h;
}
function apOk(n, id, again) {
  var q = ((S.pend || {})[n] || {})[id]; if (!q) return;
  if (!S.slots) return toast('ലോഡ് ചെയ്യുന്നു…');
  var free = E.freeSlots(S.cq, S.slots, n); if (!free.length) return toast('സെറ്റ് ' + n + ' നിറഞ്ഞു (30/30)');
  var sl = free[0], u = {};
  u['rallyQ/' + n + '/' + id] = { q: q.q, o: optArr(q.o), a: +q.a, t: TS(), by: q.by, bn: q.bn, sl: sl, img: q.img ? id : null };
  u['rallySlot/' + n + '/' + sl] = id; u['rallyPend/' + n + '/' + id] = null; u['rallyProof/' + id] = proof();
  db.ref().update(u).then(function () { toast('✅ അംഗീകരിച്ചു: സെറ്റ് ' + n + ' (' + setCount(n) + '/' + E.SET_SIZE + ')', true); })
    .catch(function (e) {
      if (!again && /permission/i.test(e && e.message)) return db.ref('rallySlot').once('value').then(function (s) { S.slots = s.val() || {}; apOk(n, id, true); }); // the slot was taken a moment ago: next free one
      admFail(e);
    });
}
function apEdit(n, id) {
  var q = ((S.pend || {})[n] || {})[id]; if (!q) return;
  edReset('pend'); S.ed.editId = id; S.ed.editN = n; S.ed.q = q.q; S.ed.o = optArr(q.o); S.ed.a = +q.a; S.ed.hadImg = !!q.img; S.ed.by = q.by; S.ed.bn = q.bn;
  render(); try { $('.edform').scrollIntoView(); } catch (e) {}
}
function apDel(n, id) {
  var q = ((S.pend || {})[n] || {})[id]; if (!q || !confirm('ഈ ചോദ്യം മായ്ക്കണോ? (✍️ ' + (q.bn || '') + ')')) return;
  var u = {}; u['rallyPend/' + n + '/' + id] = null; u['rallyImg/' + id] = null; u['rallyProof/' + id] = proof();
  db.ref().update(u).then(function () { toast('മായ്ച്ചു', true); if (S.ed.editId === id) edReset('pend'); render(); }).catch(admFail);
}
function pendSave() {
  var f = edFields(); if (!f) return; var e = S.ed, n = e.editN, id = e.editId, u = {};
  u['rallyPend/' + n + '/' + id] = { q: f.q, o: f.o, a: f.a, t: TS(), by: e.by, bn: e.bn, img: f.hasImg ? id : null };
  if (e.imgChanged) u['rallyImg/' + id] = e.img || null;
  u['rallyProof/' + id] = proof(); edBusy(true);
  db.ref().update(u).then(function () { edBusy(false); if (e.imgChanged && e.img) S.img[id] = e.img; toast('സേവ് ചെയ്തു. ഇനി «✅ അംഗീകരിക്കുക»', true); edReset('pend'); render(); })
    .catch(function (er) { edBusy(false); admFail(er); });
}

// ---- admin: question makers (name, phone, own PIN, set)
function genPin() { var a = new Uint32Array(1); crypto.getRandomValues(a); return String(100000 + a[0] % 900000); }
function mkHash(ph, pin) { return sha('zrr-maker-v4|' + ph + '|' + String(pin)); }
function watchMakers() {
  if (!db || !isAdmPhone() || S.mkRef) return;
  S.mkRef = db.ref('rallyMk/' + admHash());
  S.mkRef.on('value', function (s) { S.makers = s.val() || {}; if (!S.room) softRender(); }, function (e) { S.mkRef = null; S.makers = null; if (/permission/i.test(e && e.message)) S.rulesOld = true; if (!S.room) render(); });
}
function stopMakers() { if (S.mkRef) S.mkRef.off(); S.mkRef = null; S.makers = null; }
function mkCounts(ph) {
  var p = 0, a = 0;
  Object.keys(S.pend || {}).forEach(function (n) { var m = S.pend[n] || {}; Object.keys(m).forEach(function (id) { if (m[id] && m[id].by === ph) p++; }); });
  Object.keys(S.cq || {}).forEach(function (n) { var m = S.cq[n] || {}; Object.keys(m).forEach(function (id) { if (m[id] && m[id].by === ph) a++; }); });
  return { p: p, a: a };
}
function setOptions(sel) {
  var hi = E.FIRST_CUSTOM; Object.keys(S.cq || {}).concat(Object.keys(S.pend || {})).forEach(function (n) { if (/^\d{1,3}$/.test(n)) hi = Math.max(hi, +n); });
  Object.keys(S.makers || {}).forEach(function (ph) { var s = +(S.makers[ph] || {}).s; if (s) hi = Math.max(hi, s); });
  var h = ''; for (var n = E.FIRST_CUSTOM; n <= hi + 1; n++) { var c = setCount(n); h += '<option value="' + n + '"' + (String(n) === String(sel) ? ' selected' : '') + '>സെറ്റ് ' + n + ' (' + Math.min(c, E.SET_SIZE) + '/' + E.SET_SIZE + (c >= E.SET_SIZE ? ' · നിറഞ്ഞു' : '') + ')</option>'; }
  return h + '<option value="">സെറ്റ് ഇല്ല (ചേർക്കാൻ പറ്റില്ല)</option>';
}
function renderMakers() {
  watchAdmins();
  var keep = {}; ['mkN', 'mkP', 'mkK'].forEach(function (k) { var el = $('#' + k); if (el) keep[k] = el.value; });
  if (!S.newPin) S.newPin = genPin(); S.mkSel = S.mkSel || {};
  var h = pageTop('👥 ചോദ്യം ഉണ്ടാക്കുന്നവർ', 'editor');
  if (S.pinShow) {
    var ps = S.pinShow, msg = 'Zaman Repair Rally: ചോദ്യം ഉണ്ടാക്കാൻ ' + baseUrl() + ' തുറന്ന് «📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ» അമർത്തുക. ഫോൺ: ' + ps.ph + ' · PIN: ' + ps.pin;
    h += '<div class="card pinshow"><b>✅ ' + esc(ps.n) + ' (📱 ' + esc(phTxt(ps.ph)) + ')</b><div class="pinline">PIN: <span class="bigpin">' + esc(ps.pin) + '</span></div><p class="small">ഈ PIN ഇപ്പോൾ മാത്രം കാണും. ' + esc(ps.n) + '-ന് പറഞ്ഞുകൊടുക്കുക / അയക്കുക. മറന്നാൽ «🔑 പുതിയ PIN».</p>' +
      '<div class="row"><a class="btn sec sm" target="_blank" rel="noopener" href="https://wa.me/91' + esc(ps.ph) + '?text=' + encodeURIComponent(msg) + '">WhatsApp-ൽ അയക്കുക</a><button class="btn sec sm" data-act="pinHide">ശരി, മറയ്ക്കുക</button></div></div>';
  }
  var list = Object.keys(S.makers || {}).sort(function (a, b) { return String((S.makers[a] || {}).n).localeCompare(String((S.makers[b] || {}).n)); });
  h += '<div class="card"><h3>👥 ആളുകൾ (' + list.length + ')</h3>' + (!S.makers ? '<p class="mut">ലോഡ് ചെയ്യുന്നു…</p>' : !list.length ? '<p class="mut">ഇതുവരെ ആരെയും ചേർത്തിട്ടില്ല. താഴെ ചേർക്കുക.</p>' : list.map(function (ph) {
    var m = S.makers[ph] || {}, c = mkCounts(ph), isAd = !!(S.admins || {})[ph];
    return '<div class="mkrow"><label class="mkl"><input type="checkbox" class="mksel" value="' + esc(ph) + '"' + (S.mkSel[ph] ? ' checked' : '') + '><span class="mkn"><b>' + (isAd ? '🛡️ ' : '') + esc(m.n) + '</b><small>📱 ' + esc(phTxt(ph)) + ' · ⏳ ' + c.p + ' · ✅ ' + c.a + '</small></span><span class="tag' + (m.s ? ' gold' : '') + '">' + (m.s ? 'സെറ്റ് ' + esc(m.s) : 'സെറ്റ് ഇല്ല') + '</span></label>' +
      (isAd ? '<p class="small">🛡️ അഡ്മിൻ: PIN മാറ്റാനും ഒഴിവാക്കാനും «🛡️ അഡ്മിൻമാർ» സ്ക്രീൻ.</p></div>' : '<div class="row mkact"><button class="btn sec sm" data-act="mkPin" data-ph="' + esc(ph) + '">🔑 പുതിയ PIN</button><button class="btn sec sm" data-act="mkDel" data-ph="' + esc(ph) + '">🗑️ നീക്കുക</button></div></div>');
  }).join('')) + '</div>';
  if (list.length) h += '<div class="card"><h3>🔢 സെറ്റ് കൊടുക്കുക</h3><p class="small">മുകളിൽ ആളുകളെ ടിക്ക് ചെയ്യുക, സെറ്റ് തിരഞ്ഞെടുക്കുക. അവർക്ക് ആ സെറ്റിൽ മാത്രം ചോദ്യം ചേർക്കാം.</p><select id="mkSet">' + setOptions(S.mkSetSel || (E.nextCustomSet(S.cq || {}) || {}).n) + '</select><button class="btn gold" data-act="mkAssign">✓ ടിക്ക് ചെയ്തവർക്ക് സെറ്റ് കൊടുക്കുക</button></div>';
  h += '<div class="card"><h3>➕ പുതിയ ആളെ ചേർക്കുക</h3><label class="lbl">പേര്</label><input id="mkN" maxlength="20" placeholder="ഉദാ: റമീസ്"><label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="mkP" type="tel" inputmode="numeric" maxlength="14" placeholder="ഉദാ: 98xxxxxxxx">' +
    '<label class="lbl">ഈ ആളുടെ PIN (അഡ്മിൻ PIN അല്ല)</label><input id="mkK" inputmode="numeric" maxlength="12" value="' + esc(S.newPin) + '"><p class="small">6 അക്കം. വേണമെങ്കിൽ മാറ്റാം. ചേർത്ത ശേഷം ഒരിക്കൽ മാത്രം കാണും.</p><button class="btn" data-act="mkAdd">ചേർക്കുക</button></div>';
  $('#editor').innerHTML = h;
  Object.keys(keep).forEach(function (k) { var el = $('#' + k); if (el && keep[k] !== undefined && !S.mkClear) el.value = keep[k]; });
  S.mkClear = false;
}
function mkWrite(ph, n, pin, s, old) {
  return mkHash(ph, pin).then(function (mh) {
    var u = {}; u['rallyMk/' + admHash() + '/' + ph] = { n: n, mh: mh, s: s || '', t: TS() }; u['rallyMkI/' + mh] = { ph: ph, n: n, s: s || '' };
    if (old && old.mh && old.mh !== mh) u['rallyMkI/' + old.mh] = null;
    u['rallyProof/mk'] = proof(); return db.ref().update(u);
  });
}
function mkAdd() {
  var n = (($('#mkN') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 20), ph = E.cleanPh(($('#mkP') || {}).value), pin = (($('#mkK') || {}).value || '').trim();
  if (!n) return toast('പേര് എഴുതുക'); if (!E.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക'); if (pin.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം');
  var old = (S.makers || {})[ph]; if (old && !confirm('ഈ നമ്പർ നേരത്തെ ഉണ്ട് (' + old.n + '). പേരും PIN-ഉം മാറ്റണോ?')) return;
  mkWrite(ph, n, pin, old ? old.s : '', old).then(function () { S.pinShow = { n: n, ph: ph, pin: pin }; S.newPin = genPin(); S.mkClear = true; toast('✅ ' + n + ' ചേർത്തു', true); render(); try { window.scrollTo(0, 0); } catch (e) {} }).catch(admFail);
}
function mkNewPin(ph) {
  var m = (S.makers || {})[ph]; if (!m || !confirm(m.n + '-ന് പുതിയ PIN കൊടുക്കണോ? പഴയ PIN ഇനി പ്രവർത്തിക്കില്ല.')) return;
  var pin = genPin();
  mkWrite(ph, m.n, pin, m.s, m).then(function () { S.pinShow = { n: m.n, ph: ph, pin: pin }; toast('🔑 പുതിയ PIN ഉണ്ടാക്കി', true); render(); try { window.scrollTo(0, 0); } catch (e) {} }).catch(admFail);
}
function mkRemove(ph) {
  var m = (S.makers || {})[ph]; if (!m || !confirm(m.n + '-നെ നീക്കണോ? ഇനി ലോഗിൻ ചെയ്യാൻ പറ്റില്ല. ചേർത്ത ചോദ്യങ്ങൾ മായില്ല.')) return;
  var u = {}; u['rallyMk/' + admHash() + '/' + ph] = null; if (m.mh) u['rallyMkI/' + m.mh] = null; u['rallyProof/mk'] = proof();
  db.ref().update(u).then(function () { delete S.mkSel[ph]; if (S.pinShow && S.pinShow.ph === ph) S.pinShow = null; toast('നീക്കി', true); }).catch(admFail);
}
function mkAssign() {
  var s = ($('#mkSet') || {}).value || '', sel = Object.keys(S.mkSel || {}).filter(function (ph) { return S.mkSel[ph] && (S.makers || {})[ph]; });
  if (!sel.length) return toast('ആദ്യം ആളുകളെ ടിക്ക് ചെയ്യുക');
  var u = {}; sel.forEach(function (ph) { var m = S.makers[ph]; u['rallyMk/' + admHash() + '/' + ph + '/s'] = s; if (m.mh) u['rallyMkI/' + m.mh + '/s'] = s; });
  u['rallyProof/mk'] = proof(); S.mkSetSel = s;
  db.ref().update(u).then(function () { toast(sel.length + ' പേർക്ക് ' + (s ? 'സെറ്റ് ' + s : 'സെറ്റ് ഇല്ല'), true); S.mkSel = {}; render(); }).catch(admFail);
}

// ---- 🛡️ sub-admins (super admin only): name + phone + own PIN (shown once), 🔑 new PIN, ❌ remove
function watchAdmins() {
  if (!db || !isAdmPhone() || S.adRef || !S.rules42) return;
  S.adRef = db.ref('rallyAd/' + admHash());
  S.adRef.on('value', function (s) { S.admins = s.val() || {}; if (!S.room) softRender(); }, function () { S.adRef = null; S.admins = null; if (!S.room) render(); });
}
function stopAdmins() { if (S.adRef) S.adRef.off(); S.adRef = null; S.admins = null; }
function subMenuHtml() {
  var a = saSes() || {}, m = mkSes();
  return '<div class="card mkme"><div><b>🛡️ ' + esc(a.n) + '</b> · 📱 ' + esc(phTxt(a.ph)) + '</div><p class="small">നിങ്ങൾക്ക് ചെയ്യാവുന്നത്: റൂം ഉണ്ടാക്കാം, റേസ് തുടങ്ങാം, ഉത്തരങ്ങൾക്ക് ✅ ശരി / ❌ തെറ്റ്, 🏆 വിജയി, ▶ അടുത്ത കളി. നിങ്ങൾ നടത്തിയ കളികളുടെ സ്കോർ കാർഡ് കാണാം. അൻവർ തന്ന സെറ്റിൽ ചോദ്യം ഉണ്ടാക്കാം; അൻവർ അംഗീകരിച്ചാലേ അത് റേസിൽ വരൂ.</p></div>' +
    '<div class="tiles">' + (m ? tile('maker', '✍️', 'എന്റെ ചോദ്യങ്ങൾ', 'അൻവർ തന്ന സെറ്റിൽ മാത്രം') : '') + tile('cards', '📜', 'ഞാൻ നടത്തിയ കളികൾ', 'സ്കോർ കാർഡുകൾ') + '</div>' +
    '<button class="btn" data-act="home">🏁 റൂം ഉണ്ടാക്കാൻ ഹോമിലേക്ക്</button><button class="btn sec" data-act="saLogout">ലോഗ്ഔട്ട്</button>';
}
function renderAdmins() {
  var keep = {}; ['adN', 'adP', 'adK'].forEach(function (k) { var el = $('#' + k); if (el) keep[k] = el.value; });
  if (!S.adNewPin) S.adNewPin = genPin();
  var h = pageTop('🛡️ അഡ്മിൻമാർ', 'editor');
  if (!S.rules42) { $('#editor').innerHTML = h + '<div class="card warn">ആദ്യം പുതിയ Firebase rules (v4.2) Firebase console-ൽ paste ചെയ്ത് Publish ചെയ്യുക. അതിനു ശേഷം ഈ ആപ്പ് റീഫ്രഷ് ചെയ്യുക. അപ്പോൾ ഇവിടെ അഡ്മിൻമാരെ ചേർക്കാം.</div>'; return; }
  if (S.adPinShow) {
    var ps = S.adPinShow, msg = 'Zaman Repair Rally അഡ്മിൻ: ' + baseUrl() + ' തുറന്ന് «📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ» → «📱 ഫോൺ + PIN ലോഗിൻ». ഫോൺ: ' + ps.ph + ' · PIN: ' + ps.pin + ' (ആർക്കും പറയരുത്)';
    h += '<div class="card pinshow"><b>✅ 🛡️ ' + esc(ps.n) + ' (📱 ' + esc(phTxt(ps.ph)) + ')</b><div class="pinline">PIN: <span class="bigpin">' + esc(ps.pin) + '</span></div><p class="small">ഈ PIN ഇപ്പോൾ ഒരിക്കൽ മാത്രം കാണും. ' + esc(ps.n) + '-ന് മാത്രം അയക്കുക. മറന്നാൽ «🔑 പുതിയ PIN».</p>' +
      '<div class="row"><a class="btn sec sm" target="_blank" rel="noopener" href="https://wa.me/91' + esc(ps.ph) + '?text=' + encodeURIComponent(msg) + '">WhatsApp-ൽ അയക്കുക</a><button class="btn sec sm" data-act="adPinHide">ശരി, മറയ്ക്കുക</button></div></div>';
  }
  var ads = S.admins || {}, list = Object.keys(ads).sort(function (a, b) { return String((ads[a] || {}).n).localeCompare(String((ads[b] || {}).n)); });
  h += '<div class="card"><h3>🛡️ അഡ്മിൻമാർ (' + list.length + ')</h3><p class="small">👑 സൂപ്പർ അഡ്മിൻ: അൻവർ മാത്രം. ഇവർക്ക് റൂം നടത്താം, ശരി / തെറ്റ്, 🏆, അടുത്ത കളി, അവർ നടത്തിയ കളികളുടെ സ്കോർ കാർഡ്. ചോദ്യം അംഗീകരിക്കാനോ ആളെ ചേർക്കാനോ സെറ്റ് കൊടുക്കാനോ പറ്റില്ല.</p>' +
    (!S.admins ? '<p class="mut">ലോഡ് ചെയ്യുന്നു…</p>' : !list.length ? '<p class="mut">ഇതുവരെ ആരെയും ചേർത്തിട്ടില്ല. താഴെ ചേർക്കുക.</p>' : list.map(function (ph) {
      var a = ads[ph] || {}, mk = (S.makers || {})[ph];
      return '<div class="mkrow adrow"><div class="mkn"><b>🛡️ ' + esc(a.n) + '</b><small>📱 ' + esc(phTxt(ph)) + ' · ചോദ്യം: ' + (mk && mk.s ? 'സെറ്റ് ' + esc(mk.s) : 'സെറ്റ് ഇല്ല') + '</small></div>' +
        '<div class="row mkact"><button class="btn sec sm" data-act="adPin" data-ph="' + esc(ph) + '">🔑 പുതിയ PIN</button><button class="btn red sm" data-act="adDel" data-ph="' + esc(ph) + '">❌ ഒഴിവാക്കുക</button></div></div>';
    }).join('')) + '<p class="small">ചോദ്യം ഉണ്ടാക്കാനുള്ള സെറ്റ് «👥 ചോദ്യം ഉണ്ടാക്കുന്നവർ» സ്ക്രീനിൽ കൊടുക്കുക (🛡️ അടയാളം ഉള്ളവർ).</p></div>';
  h += '<div class="card"><h3>➕ പുതിയ അഡ്മിനെ ചേർക്കുക</h3><label class="lbl">പേര്</label><input id="adN" maxlength="20" placeholder="ഉദാ: ഫൈസൽ"><label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="adP" type="tel" inputmode="numeric" maxlength="14" placeholder="ഉദാ: 98xxxxxxxx">' +
    '<label class="lbl">ഈ അഡ്മിന്റെ PIN (സൂപ്പർ അഡ്മിൻ PIN അല്ല)</label><input id="adK" inputmode="numeric" maxlength="12" value="' + esc(S.adNewPin) + '"><p class="small">6 അക്കം. ചേർത്ത ശേഷം ഒരിക്കൽ മാത്രം കാണും. Firebase-ൽ hash മാത്രം.</p><button class="btn" data-act="adAdd">🛡️ അഡ്മിനായി ചേർക്കുക</button></div>';
  $('#editor').innerHTML = h;
  Object.keys(keep).forEach(function (k) { var el = $('#' + k); if (el && keep[k] !== undefined && !S.adClear) el.value = keep[k]; });
  S.adClear = false;
}
// one update: admin list + login index + the same phone/PIN as question maker (+ cards moved to the new PIN path)
function adWrite(ph, n, pin, old) {
  var AH = admHash(), mk = (S.makers || {})[ph];
  return Promise.all([saHash(ph, pin), mkHash(ph, pin), old && old.ah ? db.ref('rallyCardsA/' + old.ah).once('value') : Promise.resolve(null)]).then(function (res) {
    var ah = res[0], mh = res[1], cards = (res[2] && res[2].val()) || {}, u = {}, set = (mk && mk.s) || '';
    u['rallyAd/' + AH + '/' + ph] = { n: n, ah: ah, t: TS() }; u['rallyAdI/' + ah] = { ph: ph, n: n };
    if (old && old.ah && old.ah !== ah) { u['rallyAdI/' + old.ah] = null; Object.keys(cards).forEach(function (k) { u['rallyCardsA/' + old.ah + '/' + k] = null; u['rallyCardsA/' + ah + '/' + k] = cards[k]; }); }
    u['rallyMk/' + AH + '/' + ph] = { n: n, mh: mh, s: set, t: TS() }; u['rallyMkI/' + mh] = { ph: ph, n: n, s: set };
    if (mk && mk.mh && mk.mh !== mh) u['rallyMkI/' + mk.mh] = null;
    u['rallyProof/ad'] = proof(); u['rallyProof/mk'] = proof(); u['rallyProof/cs'] = proof();
    return db.ref().update(u);
  });
}
function adAdd() {
  if (!S.rules42 || !S.admins || !S.makers) return toast('ഒരു നിമിഷം, ലോഡ് ചെയ്യുന്നു…');
  var n = (($('#adN') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 20), ph = E.cleanPh(($('#adP') || {}).value), pin = (($('#adK') || {}).value || '').trim();
  if (!n) return toast('പേര് എഴുതുക'); if (!E.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക'); if (pin.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം');
  var old = S.admins[ph]; if (old && !confirm('ഈ നമ്പർ നേരത്തെ അഡ്മിൻ ആണ് (' + old.n + '). പേരും PIN-ഉം മാറ്റണോ? പഴയ PIN ഇനി പ്രവർത്തിക്കില്ല.')) return;
  if (!old && S.makers[ph] && !confirm('ഈ നമ്പർ ഇപ്പോൾ ചോദ്യം ഉണ്ടാക്കുന്ന ആളാണ് (' + S.makers[ph].n + '). അഡ്മിനാക്കണോ? ഇനി ഈ പുതിയ PIN മാത്രം.')) return;
  adWrite(ph, n, pin, old).then(function () { S.adPinShow = { n: n, ph: ph, pin: pin }; S.adNewPin = genPin(); S.adClear = true; toast('✅ ' + n + ' അഡ്മിനായി', true); render(); try { window.scrollTo(0, 0); } catch (e) {} }).catch(admFail);
}
function adNewPin(ph) {
  var a = (S.admins || {})[ph]; if (!a || !S.makers || !confirm(a.n + '-ന് പുതിയ PIN കൊടുക്കണോ? പഴയ PIN ഉടൻ പ്രവർത്തിക്കാതാകും.')) return;
  var pin = genPin();
  adWrite(ph, a.n, pin, a).then(function () { S.adPinShow = { n: a.n, ph: ph, pin: pin }; toast('🔑 പുതിയ PIN ഉണ്ടാക്കി', true); render(); try { window.scrollTo(0, 0); } catch (e) {} }).catch(admFail);
}
function adRemove(ph) {
  var a = (S.admins || {})[ph]; if (!a || !confirm(a.n + '-നെ അഡ്മിൻ സ്ഥാനത്ത് നിന്ന് ഒഴിവാക്കണോ? അവരുടെ PIN ഉടൻ പ്രവർത്തിക്കാതാകും. അവർ നടത്തിയ കളികളുടെ സ്കോർ കാർഡ് നിങ്ങളുടെ ലിസ്റ്റിൽ തുടരും. അവർ ഉണ്ടാക്കിയ ചോദ്യങ്ങൾ മായില്ല.')) return;
  var AH = admHash();
  syncSubStand().then(function () { return db.ref('rallyCardsA/' + a.ah).once('value'); }).then(function (s) {
    var cards = s.val() || {}, u = {}, mk = (S.makers || {})[ph];
    u['rallyAd/' + AH + '/' + ph] = null; u['rallyAdI/' + a.ah] = null;
    Object.keys(cards).forEach(function (k) { var c = cards[k]; c.by = c.by || a.n; u['rallyCardsA/' + a.ah + '/' + k] = null; u['rallyCards/' + AH + '/a' + k] = c; });
    if (mk) { u['rallyMk/' + AH + '/' + ph] = null; if (mk.mh) u['rallyMkI/' + mk.mh] = null; }
    u['rallyProof/ad'] = proof(); u['rallyProof/mk'] = proof(); u['rallyProof/cs'] = proof();
    return db.ref().update(u);
  }).then(function () { if (S.adPinShow && S.adPinShow.ph === ph) S.adPinShow = null; toast('❌ ' + a.n + ' ഇനി അഡ്മിൻ അല്ല', true); render(); }).catch(admFail);
}

// ---- maker: login with own phone + PIN, add / edit / delete own questions
function mkSes() { return LS.get('zrr_mk', null); }
function mproof(n) { var m = mkSes() || {}, o = { k: m.mh, p: m.ph, t: TS() }; if (n) o.n = String(n); return o; }
function mkLogin() {
  if (!db) return toast('ഇന്റർനെറ്റ് വേണം');
  var ph = E.cleanPh(($('#mkPh') || {}).value), pin = (($('#mkPin') || {}).value || '').trim();
  if (!E.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക'); if (pin.length < 6) return toast('PIN കുറഞ്ഞത് 6 അക്കം');
  Promise.all([saHash(ph, pin), mkHash(ph, pin)]).then(function (hs) {
    var ah = hs[0], mh = hs[1];
    return db.ref('rallyAdI/' + ah).once('value').then(function (s) { return s.val(); }, function () { return null; }).then(function (a) {
      if (!a || a.ph !== ph) return makerLogin(ph, mh);
      var u = {}; u['rallySProof/l' + ph] = { k: ah, p: ph, t: TS() };
      return db.ref().update(u).then(function () {
        LS.set('zrr_sa', { ph: ph, ah: ah, n: a.n }); watchSa();
        return db.ref('rallyMkI/' + mh).once('value').then(function (m) { var v = m.val(); if (v && v.ph === ph) { LS.set('zrr_mk', { ph: ph, mh: mh, n: v.n }); S.mkInfo = v; watchMk(); watchExtra(); } }).catch(function () {});
      }).then(function () { toast('🛡️ അഡ്മിൻ ആയി ലോഗിൻ ചെയ്തു: ' + a.n, true); goView('editor'); });
    });
  }).catch(function (e) { var m = e && e.message || ''; toast(m === 'nouser' ? 'നമ്പർ അല്ലെങ്കിൽ PIN തെറ്റാണ് (അൻവറിനോട് ചോദിക്കുക)' : /permission/i.test(m) ? (S.rulesOld ? 'Firebase rules പുതുക്കിയിട്ടില്ല' : 'നമ്പർ അല്ലെങ്കിൽ PIN തെറ്റാണ്') : 'ഇന്റർനെറ്റ് പ്രശ്നം'); });
}
function makerLogin(ph, mh) {
  return db.ref('rallyMkI/' + mh).once('value').then(function (s) {
    var v = s.val(); if (!v || v.ph !== ph) throw new Error('nouser');
    var u = {}; u['rallyMProof/m' + ph + '_login'] = { k: mh, p: ph, t: TS() };
    return db.ref().update(u).then(function () { LS.set('zrr_mk', { ph: ph, mh: mh, n: v.n }); S.mkInfo = v; watchMk(); watchExtra(); toast('✍️ ലോഗിൻ ചെയ്തു: ' + v.n, true); goView('maker'); });
  });
}
function watchMk() {
  var m = mkSes(); if (!db || !m || S.mkiRef) return;
  S.mkiRef = db.ref('rallyMkI/' + m.mh);
  S.mkiRef.on('value', function (s) { var v = s.val(); if (!v) { mkLogout(); return toast('അഡ്മിൻ നിങ്ങളുടെ PIN മാറ്റി / നീക്കി. പുതിയ PIN-ന് അഡ്മിനോട് ചോദിക്കുക'); } S.mkInfo = v; if (!S.room) softRender(); }, function () { S.mkiRef = null; });
}
function mkLogout() { if (S.mkiRef) S.mkiRef.off(); S.mkiRef = null; LS.del('zrr_mk'); S.mkInfo = null; if (S.view === 'maker') S.view = 'editor'; edReset('adm'); render(); }
function renderMaker() {
  var m = mkSes(); if (!m) { S.view = 'editor'; return renderEditor(); }
  watchMk(); watchExtra();
  if (S.ed.mode !== 'mk') edReset('mk');
  if (S.ed.skipKeep) S.ed.skipKeep = false; else if ($('#edQ')) edKeep();
  var info = S.mkInfo, s = info && info.s ? +info.s : 0, cnt = s ? setCount(s) : 0, editing = !!S.ed.editId;
  var h = pageTop('✍️ എന്റെ ചോദ്യങ്ങൾ', 'home');
  h += '<div class="card mkme"><div><b>👤 ' + esc(info ? info.n : m.n) + '</b> · 📱 ' + esc(phTxt(m.ph)) + '</div>' + (!info ? '<p class="mut">ലോഡ് ചെയ്യുന്നു…</p>' : s ? '<p>നിങ്ങളുടെ സെറ്റ്: <b>' + esc(E.optName(s)) + '</b> · അംഗീകരിച്ചത് ' + Math.min(cnt, E.SET_SIZE) + '/' + E.SET_SIZE + '</p>' : '<p class="mut">അഡ്മിൻ ഇതുവരെ സെറ്റ് തന്നിട്ടില്ല. സെറ്റ് കിട്ടിയാലേ ചോദ്യം ചേർക്കാൻ പറ്റൂ.</p>') +
    '<p class="small">നിങ്ങൾ അയക്കുന്ന ചോദ്യം അഡ്മിൻ അംഗീകരിച്ചാലേ റേസിൽ വരൂ. നിങ്ങളുടെ ചോദ്യങ്ങൾ മാത്രം മാറ്റാം / മായ്ക്കാം.</p><button class="btn sec sm" data-act="mkLogout">ലോഗ്ഔട്ട്</button></div>';
  if (editing || (s && cnt < E.SET_SIZE)) h += edFormHtml(editing);
  else if (s) h += '<div class="card warn">സെറ്റ് ' + s + ' നിറഞ്ഞു (30/30). പുതിയ സെറ്റിന് അഡ്മിനോട് പറയുക.</div>';
  var mine = pendList().filter(function (x) { return x.q.by === m.ph; });
  h += '<div class="card"><h3>⏳ അംഗീകാരം കാത്തിരിക്കുന്നവ (' + mine.length + ')</h3>' + (mine.length ? mine.map(function (x) {
    return '<div class="edq"><div class="edqh">' + (x.q.img ? '🖼️ ' : '') + esc(x.q.q) + '</div><div class="small">സെറ്റ് ' + x.n + ' · ശരി: ' + esc(optArr(x.q.o)[+x.q.a]) + '</div><div class="row"><button class="btn sec sm" data-act="mkEditQ" data-k="p" data-n="' + x.n + '" data-id="' + esc(x.id) + '">✏️ മാറ്റുക</button><button class="btn sec sm" data-act="mkDelQ" data-k="p" data-n="' + x.n + '" data-id="' + esc(x.id) + '">🗑️ മായ്ക്കുക</button></div></div>';
  }).join('') : '<p class="mut">ഒന്നും ഇല്ല.</p>') + '</div>';
  var ok = []; Object.keys(S.cq || {}).forEach(function (n) { var mm = S.cq[n] || {}; Object.keys(mm).forEach(function (id) { if (mm[id] && mm[id].by === m.ph) ok.push({ n: +n, id: id, q: mm[id] }); }); });
  h += '<div class="card"><h3>✅ അംഗീകരിച്ചവ (' + ok.length + ')</h3>' + (ok.length ? ok.map(function (x) {
    return '<div class="edq"><div class="edqh">' + (x.q.img ? '🖼️ ' : '') + esc(x.q.q) + '</div><div class="small">സെറ്റ് ' + x.n + ' · ശരി: ' + esc(optArr(x.q.o)[+x.q.a]) + '</div><div class="row"><button class="btn sec sm" data-act="mkEditQ" data-k="q" data-n="' + x.n + '" data-id="' + esc(x.id) + '">✏️ മാറ്റുക</button><button class="btn sec sm" data-act="mkDelQ" data-k="q" data-n="' + x.n + '" data-id="' + esc(x.id) + '">🗑️ മായ്ക്കുക</button></div></div>';
  }).join('') : '<p class="mut">ഒന്നും ഇല്ല.</p>') + '</div>';
  $('#editor').innerHTML = h;
}
function mkQ(kind, n, id) { return ((kind === 'q' ? S.cq : S.pend) || {})[n] && ((kind === 'q' ? S.cq : S.pend)[n] || {})[id]; }
function mkEditQ(kind, n, id) {
  var q = mkQ(kind, n, id); if (!q) return;
  if (kind === 'q' && !confirm('ഇത് അംഗീകരിച്ച ചോദ്യമാണ്. മാറ്റിയാൽ വീണ്ടും അഡ്മിൻ അംഗീകരിക്കണം (അതുവരെ റേസിൽ വരില്ല). മാറ്റണോ?')) return;
  edReset('mk'); S.ed.kind = kind; S.ed.editId = id; S.ed.editN = n; S.ed.q = q.q; S.ed.o = optArr(q.o); S.ed.a = +q.a; S.ed.hadImg = !!q.img; S.ed.sl = q.sl;
  render(); try { $('.edform').scrollIntoView(); } catch (e) {}
}
function mkFail(e) { toast(/permission/i.test(e && e.message) ? 'പറ്റിയില്ല: അഡ്മിൻ നിങ്ങളുടെ സെറ്റ് / PIN മാറ്റിയിരിക്കാം' : 'ഇന്റർനെറ്റ് പ്രശ്നം. വീണ്ടും ശ്രമിക്കുക'); }
function mkSaveQ() {
  var f = edFields(); if (!f) return; var e = S.ed, m = mkSes(), info = S.mkInfo || {}; if (!m) return;
  var n = e.editId ? e.editN : +info.s; if (!n) return toast('അഡ്മിൻ ഇതുവരെ സെറ്റ് തന്നിട്ടില്ല');
  if (!e.editId && setCount(n) >= E.SET_SIZE) return toast('സെറ്റ് ' + n + ' നിറഞ്ഞു (30/30)');
  var id = e.editId || ('m' + m.ph + '_' + db.ref('rallyPend').push().key), u = {};
  u['rallyPend/' + n + '/' + id] = { q: f.q, o: f.o, a: f.a, t: TS(), by: m.ph, bn: String(info.n || m.n || '').slice(0, 20), img: f.hasImg ? id : null };
  if (e.kind === 'q') { u['rallyQ/' + n + '/' + id] = null; if (e.sl != null) u['rallySlot/' + n + '/' + e.sl] = null; }
  if (e.imgChanged) u['rallyImg/' + id] = e.img || null;
  u['rallyMProof/' + id] = mproof(n); edBusy(true);
  db.ref().update(u).then(function () { edBusy(false); if (e.imgChanged && e.img) S.img[id] = e.img; toast(e.editId ? 'സേവ് ചെയ്തു. അഡ്മിന്റെ അംഗീകാരം കാത്തിരിക്കുന്നു' : '📤 അഡ്മിന് അയച്ചു. അംഗീകരിച്ചാൽ റേസിൽ വരും', true); edReset('mk'); render(); })
    .catch(function (er) { edBusy(false); var b = $('#edSaveBtn'); if (b) b.textContent = '💾 സേവ് ചെയ്യുക'; mkFail(er); });
}
function mkDelQ(kind, n, id) {
  var q = mkQ(kind, n, id); if (!q || !confirm('ഈ ചോദ്യം മായ്ക്കണോ?')) return;
  var u = {}; if (kind === 'q') { u['rallyQ/' + n + '/' + id] = null; if (q.sl != null) u['rallySlot/' + n + '/' + q.sl] = null; } else u['rallyPend/' + n + '/' + id] = null;
  if (q.img) u['rallyImg/' + id] = null;
  u['rallyMProof/' + id] = mproof(n);
  db.ref().update(u).then(function () { toast('മായ്ച്ചു', true); if (S.ed.editId === id) edReset('mk'); render(); }).catch(mkFail);
}

document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t) return;
  if (t.classList && t.classList.contains('mksel')) { S.mkSel = S.mkSel || {}; S.mkSel[t.value] = t.checked; return; }
  if (t.id === 'mkSet') { S.mkSetSel = t.value; return; }
  if (t.id !== 'edFile' || !t.files || !t.files[0]) return;
  edKeep(); toast('ചിത്രം ചെറുതാക്കുന്നു…', true);
  compressImg(t.files[0]).then(function (d) { S.ed.img = d; S.ed.imgChanged = true; edRefresh(); toast('ചിത്രം തയ്യാർ (' + Math.round(d.length * 0.75 / 1024) + ' kB)', true); })
    .catch(function () { toast('ഈ ചിത്രം തുറക്കാൻ പറ്റിയില്ല'); });
});
// ======================= end of shared part =======================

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
var LJCFG = {
  eng: T, run: 'playing',
  inGame: function (r, id) { return !!r.g && T.inGame(r, id); },
  full: function (r) { return Object.keys((r.g && r.g.tanks) || {}).length >= T.MAX_TANKS; },
  admitBtns: function (r, id) { return '<button class="btn gold sm" data-act="ljAdmit" data-id="' + esc(id) + '">✅ ടാങ്ക് നൽകുക</button>'; },
  admitNote: 'ചേർന്നയാൾക്ക് പുതിയ 🟢 Free ടാങ്കും 5 സെക്കൻഡ് 🛡️ Shield-ഉം ഉടൻ കിട്ടും.',
  whereTxt: 'പുതിയ ടാങ്കുമായി 5 സെക്കൻഡ് Shield-ഓടെ കളിയിൽ ചേരാം',
  apOnTxt: 'നിങ്ങൾക്കും സ്വന്തം ടാങ്ക് ഉണ്ടാകും; സാധാരണ കളിക്കാരനെപ്പോലെ ടാർഗെറ്റ് ചെയ്ത് കളിക്കാം.'
};

// ------------------------------------------------------------ Pure SVG Tank Graphic (No living beings)
function tankSvg(color, dead, shielded, w) {
  var c = dead ? '#546e7a' : (color || '#43a047');
  return '<svg viewBox="0 0 96 58" width="' + (w || 78) + '" aria-hidden="true">' +
    (dead ? '<path d="M22 14 L34 26 M34 14 L22 26 M62 12 L74 24 M74 12 L62 24" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>' : '') +
    '<rect x="52" y="16" width="32" height="7" rx="3" fill="' + (dead ? '#455a64' : '#ffca28') + '" stroke="#111" stroke-width="2" transform="rotate(-10 52 19)"/>' +
    '<rect x="26" y="13" width="32" height="17" rx="7" fill="' + c + '" stroke="#111" stroke-width="2"/>' +
    '<circle cx="40" cy="21" r="4" fill="' + (shielded ? '#38bdf8' : '#fff59d') + '" stroke="#111" stroke-width="1.5"/>' +
    '<path d="M12 35 L20 26 H72 L82 35 L78 44 H16 Z" fill="' + c + '" stroke="#111" stroke-width="2"/>' +
    '<rect x="10" y="42" width="74" height="13" rx="6.5" fill="#1e293b" stroke="#0f172a" stroke-width="2"/>' +
    '<circle cx="20" cy="48.5" r="3.4" fill="#94a3b8"/><circle cx="34" cy="48.5" r="3.4" fill="#94a3b8"/><circle cx="48" cy="48.5" r="3.4" fill="#94a3b8"/><circle cx="62" cy="48.5" r="3.4" fill="#94a3b8"/><circle cx="74" cy="48.5" r="3.4" fill="#94a3b8"/>' +
    '</svg>';
}

// ------------------------------------------------------------ Exact Character-by-Character Diff Preview
function nx(s) { return T.normTyped ? T.normTyped(s) : (T.normExact ? T.normExact(s) : String(s == null ? '' : s)); }
function matchedPrefixLen(typed, target) {
  typed = nx(typed); target = nx(target);
  var n = Math.min(typed.length, target.length), i = 0;
  while (i < n && typed.charCodeAt(i) === target.charCodeAt(i)) i++;
  return i;
}
function graphemeCuts(s) {
  var cuts = [0];
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    var seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    Array.from(seg.segment(s)).forEach(function (part) { cuts.push(part.index + part.segment.length); });
    if (cuts[cuts.length - 1] !== s.length) cuts.push(s.length);
    return cuts;
  }
  var i = 0;
  while (i < s.length) {
    i++;
    while (i < s.length) {
      var c = s.charCodeAt(i), prev = s.charCodeAt(i - 1);
      var mark = (c >= 0x0D3E && c <= 0x0D4D) || c === 0x0D57 || c === 0x200D || c === 0x200C || (c >= 0x0300 && c <= 0x036F);
      var afterVirama = prev === 0x0D4D && ((c >= 0x0D15 && c <= 0x0D39) || (c >= 0x0D7A && c <= 0x0D7F));
      if (mark || afterVirama) i++;
      else break;
    }
    cuts.push(i);
  }
  return cuts;
}
function clusterStart(cuts, idx) {
  for (var i = cuts.length - 1; i >= 0; i--) if (cuts[i] <= idx) return cuts[i];
  return 0;
}
function clusterEnd(cuts, idx) {
  for (var i = 0; i < cuts.length; i++) if (cuts[i] > idx) return cuts[i];
  return cuts[cuts.length - 1];
}
function alive0(r) { return T.aliveIds(r).length; }
function diffHtml(typed, target) {
  typed = nx(typed); target = nx(target);
  var m = matchedPrefixLen(typed, target);
  var cuts = graphemeCuts(target);
  // Never split a Malayalam conjunct: snap the match boundary back to the cluster start.
  var okEnd = (m < target.length || typed.length > target.length) ? clusterStart(cuts, m) : m;
  if (m === target.length && typed.length <= target.length) okEnd = m;
  var h = okEnd ? '<span class="tw-ch-ok">' + esc(target.slice(0, okEnd)) + '</span>' : '';
  if (typed.length > m && m < target.length) {
    var badEnd = clusterEnd(cuts, m);
    if (badEnd <= okEnd) badEnd = Math.min(target.length, okEnd + 1);
    h += '<span class="tw-ch-bad">' + esc(target.slice(okEnd, badEnd)) + '</span>';
    if (badEnd < target.length) h += '<span class="tw-ch-rem">' + esc(target.slice(badEnd)) + '</span>';
  } else if (okEnd < target.length) {
    h += '<span class="tw-ch-rem">' + esc(target.slice(okEnd)) + '</span>';
  }
  if (typed.length > target.length) {
    h += '<span class="tw-ch-bad">' + esc(typed.slice(Math.min(typed.length, target.length))) + '</span>';
  }
  return h;
}
function computeTypingProgress(tq, ta, qa) {
  if (!qa) return 0;
  var total = qa.q.length + qa.a.length;
  if (!total) return 0;
  var mq = matchedPrefixLen(tq, qa.q), ma = matchedPrefixLen(ta, qa.a);
  var pct = Math.floor(((mq + ma) / total) * 100);
  if ((nx(tq) !== nx(qa.q) || nx(ta) !== nx(qa.a)) && pct >= 100) pct = 99;
  return pct;
}

// v1.0.5: compact dropdown: All Sets Shuffled + every playable single set
function againSelect(selected, id) {
  var h = '<select id="' + id + '" class="tw-setsel">';
  h += '<option value="' + ALL + '"' + (T.isAll(selected) ? ' selected' : '') + '>' + esc(setText(ALL)) + '</option>';
  E.listSets(QS).forEach(function (grp) {
    grp.sets.filter(function (x) { return T.playable(QS, x.name); }).forEach(function (x) {
      h += '<option value="' + esc(x.name) + '"' + (x.name === selected ? ' selected' : '') + '>' + esc(setText(x.name)) + '</option>';
    });
  });
  return h + '</select>';
}

// ------------------------------------------------------------ Render Router
function show(id) { ['home', 'editor', 'lobby', 'game', 'result'].forEach(function (x) { var el = $('#' + x); if (el) el.hidden = x !== id; }); }
function render() {
  document.body.classList.toggle('inroom', !!S.room);
  renderTop();
  var r = S.room;
  if (!r) {
    var pages = { editor: renderEditor, makers: renderMakers, admins: renderAdmins, approve: renderApprove, qs: renderQs, maker: renderMaker };
    if (pages[S.view]) { show('editor'); pages[S.view](); } else { show('home'); renderHome(); }
    return;
  }
  if ($('#editor') && $('#editor').innerHTML) $('#editor').innerHTML = '';
  if (r.status === 'lobby') { show('lobby'); renderLobby(); }
  else if (r.status === 'playing') { show('game'); renderGame(); }
  else { show('result'); renderResult(); }
}
function renderTop() {
  var r = S.room, h = '';
  if (r && !S.solo) h += '<span class="chip gold">' + esc(r.code) + '</span>';
  if (r && S.solo) h += '<span class="chip green">സോളോ</span>';
  if (isAdmPhone()) h += '<span class="chip gold" title="സൂപ്പർ അഡ്മിൻ">👑</span>';
  else if (isSub()) h += '<span class="chip gold" title="അഡ്മിൻ">🛡️</span>';
  h += '<button class="tw-mute" data-act="toggleMute" title="ശബ്ദം">' + (S.muted ? '🔇' : '🔊') + '</button>';
  $('#topRight').innerHTML = h;
}

function setPicker(selected, canPick, act) {
  // v1.0.5: All Sets Shuffled on top (default)
  var allN = T.pool(QS, ALL).length;
  var top = '<div class="setgrp"><div class="setgrp-h">🔀 എല്ലാ സെറ്റുകളും</div><button class="setbtn allset' + (T.isAll(selected) ? ' sel' : '') + '"' + (canPick && allN ? ' data-act="' + act + '" data-set="' + ALL + '"' : ' disabled') + '>' + (T.isAll(selected) ? '✓ ' : '') + esc(T.ALL_LABEL) + ' <small>(' + allN + ' ചോദ്യം)</small></button></div>';
  return top + E.listSets(QS).filter(function (grp) { return grp.type.key === 'OPTIONAL QUESTIONS' || grp.sets.length; }).map(function (grp) {
    var h = '<div class="setgrp"><div class="setgrp-h">' + esc(grp.type.ml) + '</div>';
    h += grp.sets.filter(function (s) { return T.playable(QS, s.name); }).map(function (s) {
      return '<button class="setbtn' + (s.name === selected ? ' sel' : '') + '"' + (canPick ? ' data-act="' + act + '" data-set="' + esc(s.name) + '"' : ' disabled') + '>' + (s.name === selected ? '✓ ' : '') + esc(s.name) + ' <small>(' + T.pool(QS, s.name).length + ' ചോദ്യം)</small></button>';
    }).join('');
    h += grp.sets.filter(function (s) { return !T.playable(QS, s.name); }).map(function (s) { return '<div class="soon">' + esc(s.name) + ' · ഉടൻ വരുന്നു (' + Math.min(s.count, E.SET_SIZE) + '/' + E.SET_SIZE + ')</div>'; }).join('');
    if (!grp.sets.length) h += '<div class="soon">ഉടൻ വരുന്നു</div>';
    return h + '</div>';
  }).join('');
}

function rulesHtml() {
  return '<details class="card rules"><summary><b>🪖 Tank War കളിക്കുന്ന വിധം</b></summary><ul>' +
    '<li>⚔️ <b>Battle Royale:</b> Team vs Team അല്ല, എല്ലാവരും പരസ്പരം പോരാടും! ഓരോ ടാങ്കിനെ പൊട്ടിക്കുമ്പോഴും <b>+10 പോയിന്റ്</b>.</li>' +
    '<li>🎯 <b>ടാർഗെറ്റ് ലോക്ക് (റൗണ്ട് രീതി):</b> ഒരാൾ <b>🟢 Free</b> ആയ ഒരാളെ ടാർഗെറ്റ് ചെയ്താൽ, തിരഞ്ഞെടുക്കപ്പെട്ട ആളും <b>തിരിച്ച് അയാളുമായി തന്നെ ലോക്ക്</b> ആകും (1 vs 1 ഡ്യുവൽ). രണ്ടുപേർക്കും മറ്റൊരാളെ തിരഞ്ഞെടുക്കാൻ പറ്റില്ല; മറ്റാരും അവരെ ടാർഗെറ്റ് ചെയ്യാനും പറ്റില്ല. ഓരോ റൗണ്ടിലും ഓരോ ഡ്യുവൽ മാത്രം.</li>' +
    '<li>🎟️ <b>Bye:</b> ഈ റൗണ്ടിൽ ആരെങ്കിലും ടാർഗെറ്റ് ചെയ്യപ്പെടാതെ (എതിരാളി ഇല്ലാതെ) ബാക്കിയായാൽ, അയാൾ <b>പോരാടാതെ തന്നെ അടുത്ത റൗണ്ടിലേക്ക്</b> കടക്കും. ഈ റൗണ്ടിലെ എല്ലാ ഡ്യുവലും കഴിയുമ്പോൾ അടുത്ത റൗണ്ട് തുടങ്ങും.</li>' +
    '<li>📖 <b>30 സെക്കൻഡ് വായന &amp; ഓർമ്മ (Memory Mode):</b> ടാർഗെറ്റ് സെലക്ട് ചെയ്താൽ ആദ്യ 30 സെക്കൻഡ് ചോദ്യവും ഉത്തരവും വായിക്കാൻ ലോക്ക് ആയിരിക്കും. 30s കഴിഞ്ഞാൽ ടൈപ്പ് ചെയ്യാം — എഴുതിത്തുടങ്ങുന്ന നിമിഷം ചോദ്യവും ഉത്തരവും മറയും! മറന്നുപോയാൽ <b>👁️ Peek (3s)</b> നോക്കാം. <b>മലയാളത്തിലോ English-ലോ Manglish-ലോ ആശയം ശരിയായി എഴുതിയാൽ മതി</b>, 🚀 ഷൂട്ട് ആകും!</li>' +
    '<li>💥 <b>1-Hit Kill &amp; 5s Shield:</b> ഷൂട്ട് കൊണ്ടാൽ ടാർഗെറ്റ് ഒറ്റ ഷോട്ടിൽ പൊട്ടിത്തെറിക്കും! പൊട്ടിച്ച ആൾക്കും, ടാർഗെറ്റ് പൊട്ടിപ്പോയി Reset ആയ ആൾക്കും <b>5 സെക്കൻഡ് 🛡️ Shield</b> കിട്ടും.</li>' +
    '<li>🏆 <b>വിജയി:</b> 1 ടാങ്ക് മാത്രം ബാക്കിയാകുമ്പോൾ (അല്ലെങ്കിൽ അഡ്മിൻ <b>🏁 ഗെയിം അവസാനിപ്പിക്കുക</b> അമർത്തുമ്പോൾ) കളി അവസാനിക്കും. <b>ഏറ്റവും കൂടുതൽ പോയിന്റ് നേടിയ ആൾ വിന്നർ!</b></li>' +
    '<li>📝 റിപ്പയർ റാലിയിലെ അതേ <b>Shared Question Sets</b>, അഡ്മിൻ <b>🎮 ഞാനും കളിക്കുന്നു</b>, <b>Late Join</b> സൗകര്യങ്ങൾ എല്ലാം ഇവിടെയുമുണ്ട്.</li></ul></details>';
}
function academyBtn() { return '<a class="btn gold academy" href="' + ACADEMY + '" target="_blank" rel="noopener">🎓 Zaman Smartphone Repair Academy-യിൽ ചേരൂ</a>'; }

// ------------------------------------------------------------ Home Screen
function renderHome() {
  var ses = LS.get('ztw_session'), solo = LS.get('ztw_solo'), name = LS.get('zrr_name', ''), phone = LS.get('zrr_phone', '');
  var pre = (new URLSearchParams(location.search)).get('room') || '';
  homeSel();
  var keepName = $('#nameIn') ? $('#nameIn').value : null, keepPh = $('#phoneIn') ? $('#phoneIn').value : null, nb = LS.get('ztw_bots', 3);
  var h = '';
  var mks = mkSes();
  h += '<div class="card addq"><h3>📝 ചോദ്യം ചേർക്കുക</h3><p class="mut">റിപ്പയർ റാലിയിലെ അതേ ചോദ്യ ശേഖരം. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും, റാലിയിൽ ചേർക്കുന്നത് ഇവിടെയും വരും. ' + (isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ തുറന്നിട്ടുണ്ട്.' : isSub() ? '🛡️ ' + esc(saSes().n) + ': അഡ്മിൻ.' : mks ? '✍️ ' + esc(mks.n) + ': ചോദ്യം ഉണ്ടാക്കുന്ന ആൾ.' : 'അൻവർ തന്ന ഫോൺ + PIN വേണം.') + '</p>' + customProgress(true) +
    (mks && !isRoomAdmPhone() ? '<button class="btn gold" data-act="view" data-v="maker">✍️ എന്റെ ചോദ്യങ്ങൾ</button>' : '<button class="btn gold" data-act="editor">' + (isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ' : isSub() ? '🛡️ അഡ്മിൻ മെനു' : '📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ') + '</button>') + '</div>';
  if (ses && ses.code && !ses.left && db) h += '<div class="card rejoin"><b>🔁 നിങ്ങളുടെ റൂം: ' + esc(ses.code) + '</b><button class="btn" data-act="rejoin">തിരികെ കളിയിലേക്ക്</button><button class="btn sec sm" data-act="forget" style="margin-top:8px">മറക്കുക</button></div>';
  if (solo && solo.status === 'playing') h += '<div class="card rejoin"><b>🔁 സോളോ യുദ്ധം പാതിയിലാണ്</b><button class="btn" data-act="resumeSolo">സോളോ തുടരുക</button></div>';
  h += '<div class="card joinf"><label class="lbl">നിങ്ങളുടെ പേര്</label><input id="nameIn" maxlength="20" placeholder="ഉദാ: അൻവർ" value="' + esc(name) + '">' +
    '<label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="phoneIn" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" placeholder="ഉദാ: 98xxxxxxxx" value="' + esc(phone) + '">' +
    '<p class="small">റൂമിൽ കളിക്കാൻ പേരും നമ്പറും വേണം (OTP ഇല്ല). നമ്പർ അഡ്മിന് മാത്രം കാണാം.' + (isRoomAdmPhone() ? ' 🛡️ അഡ്മിന് നമ്പർ വേണ്ട.' : '') + '</p>' +
    '<button class="btn" data-act="create">🪖 പുതിയ Tank War റൂം ഉണ്ടാക്കുക</button>' +
    '<div class="or">അല്ലെങ്കിൽ</div><label class="lbl">റൂം കോഡ്</label><div class="row"><input id="codeIn" maxlength="6" placeholder="ABC123" value="' + esc(pre) + '" style="text-transform:uppercase"><button class="btn blue" data-act="join" style="margin:0;flex:none;width:auto">ജോയിൻ</button></div>' +
    '<button class="btn sec sm" data-act="joinSpec" style="margin-top:8px">👀 കാണിയായി മാത്രം ജോയിൻ</button></div>';
  h += '<div class="card"><h3>🤖 സോളോ പ്രാക്ടീസ് (കമ്പ്യൂട്ടർ ടാങ്കുകളോട്)</h3><p class="mut">കമ്പ്യൂട്ടർ ടാങ്കുകളോട് പരസ്പരം വെടിവെച്ച് Tank War പ്രാക്ടീസ് ചെയ്യാം!</p>' +
    '<label class="lbl">കമ്പ്യൂട്ടർ ടാങ്കുകൾ (1–10)</label><select id="soloBots">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return '<option value="' + i + '"' + (i === nb ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select>' +
    '<label class="lbl">ചോദ്യ സെറ്റ് (റിപ്പയർ റാലിയിലെ അതേ സെറ്റുകൾ)</label>' + setPicker(S.homeSet, true, 'homeSet') + '<p class="small">തിരഞ്ഞെടുത്തത്: <b>' + esc(S.homeSet ? setText(S.homeSet) : '—') + '</b></p>' +
    '<button class="btn gold" data-act="solo">🚀 സോളോ യുദ്ധം തുടങ്ങുക</button></div>';
  h += rulesHtml() + academyBtn() + '<p class="small foot">© Zaman Enterprises, Valanchery · Tank War v' + APP_V + '</p>';
  $('#home').innerHTML = h;
  if (keepName !== null && $('#nameIn')) $('#nameIn').value = keepName;
  if (keepPh !== null && $('#phoneIn')) $('#phoneIn').value = keepPh;
}

// ------------------------------------------------------------ Lobby Screen
function renderLobby() {
  var r = S.room, me = r.players[S.me] || {}, admin = amAdmin(), racers = T.racerIds(r);
  var specs = Object.keys(r.players).filter(function (id) { return !r.players[id].out && r.players[id].role !== 'r' && id !== r.adm; });
  var link = baseUrl() + '?room=' + r.code;
  var h = '<div class="card center"><div class="mut">Tank War റൂം കോഡ്</div><div class="code">' + esc(r.code) + '</div>' +
    '<div class="row"><button class="btn sec sm" data-act="copyLink">🔗 ലിങ്ക് കോപ്പി</button><a class="btn sec sm" href="https://wa.me/?text=' + encodeURIComponent('Zaman Tank War-ൽ യുദ്ധത്തിന് വരൂ! റൂം കോഡ്: ' + r.code + ' ' + link) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
    '<button class="btn sec sm" data-act="myLink" style="margin-top:8px">🔑 എന്റെ റീജോയിൻ ലിങ്ക്</button></div>';
  h += '<div class="card"><h3>🪖 ടാങ്കുകൾ (' + racers.length + '/' + T.MAX_TANKS + ')</h3>' + racers.map(function (id) {
    var p = r.players[id];
    return '<div class="prow"><span class="dot" style="background:' + col(p.col) + '"></span><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + (admin && p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span>' + (p.online ? '' : '<span class="tag">ഓഫ്‌ലൈൻ</span>') + (admin && id !== r.adm ? '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button>' : '') + '</div>';
  }).join('') + (racers.length < 2 ? '<p class="mut">കുറഞ്ഞത് 2 ടാങ്കുകൾ വേണം. കോഡ് കൂട്ടുകാർക്ക് അയക്കൂ.</p>' : '') + '</div>';
  if (r.adm) h += '<div class="card"><div class="prow"><span class="pn">🛡️ ' + esc(nm(r.adm)) + (r.adm === S.me ? ' (ഞാൻ)' : '') + '</span>' + (r.ap ? '<span class="tag gold">അഡ്മിൻ · 🎮 കളിക്കുന്നു</span>' : '<span class="tag gold">അഡ്മിൻ · നിയന്ത്രണം മാത്രം</span>') + '</div></div>';
  if (specs.length) h += '<div class="card"><h3>👀 കാണികൾ (' + specs.length + ')</h3>' + specs.map(function (id) { var p = r.players[id]; return '<div class="prow"><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + '</span>' + (admin ? '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button>' : '') + '</div>'; }).join('') + '</div>';
  if (!admin && S.me !== r.adm) h += '<div class="card">' + (me.role === 'r' ? '<button class="btn sec" data-act="role" data-r="s">👀 കാണിയായി മാറുക</button>' : (racers.length < T.MAX_TANKS ? (T.validPh(me.ph) ? '' : '<label class="lbl">കളിക്കാൻ മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="lobPh" type="tel" inputmode="numeric" maxlength="14" value="' + esc(LS.get('zrr_phone', '')) + '">') + '<button class="btn" data-act="role" data-r="r">🪖 ടാങ്ക് എടുത്ത് ചേരുക</button>' : '<p class="mut">ടാങ്കുകൾ നിറഞ്ഞു.</p>')) + '</div>';
  h += apHtml(r);
  h += '<div class="card"><h3>📚 ചോദ്യ സെറ്റ്</h3>' + setPicker(r.set, admin, 'roomSet') + '<p class="small">തിരഞ്ഞെടുത്തത്: <b>' + esc(setText(r.set)) + '</b></p></div>';
  if (admin) {
    h += (isAdmPhone() ? '<button class="btn sec" data-act="addqRace">➕ ചോദ്യം ചേർക്കുക</button>' : '') +
      '<button class="btn gold" data-act="start"' + (racers.length < 2 ? ' disabled' : '') + '>🚀 ടാങ്ക് യുദ്ധം തുടങ്ങുക</button>' +
      (racers.length < 2 ? '<p class="small center">കുറഞ്ഞത് 2 കളിക്കാർ വേണം</p>' : '');
  } else if (!r.adm && r.host && r.players[r.host] && !r.players[r.host].out) {
    h += '<div class="card wait">⏳ ഹോസ്റ്റ് (' + esc(nm(r.host)) + ') കളി തുടങ്ങാൻ കാത്തിരിക്കുന്നു…</div>';
  } else if (!r.adm) {
    h += '<div class="card wait">🛡️ അഡ്മിൻ ഇതുവരെ റൂമിൽ ഇല്ല.' + (canClaim(r) ? '<button class="btn" data-act="claimRoom">🛡️ ഞാൻ അഡ്മിൻ</button>' : '') + '</div>';
  } else {
    h += '<div class="card wait">⏳ അഡ്മിൻ (' + esc(nm(r.adm)) + ') കളി തുടങ്ങാൻ കാത്തിരിക്കുന്നു…' + (isAdmPhone() && canClaim(r) ? '<button class="btn sec sm" data-act="claimRoom" style="margin-top:8px">👑 ഈ റൂം ഞാൻ ഏറ്റെടുക്കാം</button>' : '') + '</div>';
  }
  h += rulesHtml() + '<button class="btn sec" data-act="leave">റൂം വിടുക</button>';
  $('#lobby').innerHTML = h;
}

// ------------------------------------------------------------ Active Battle Screen (IME-safe split DOM!)
function ensureGameShell() {
  var gEl = $('#game');
  if (!gEl.querySelector('#twTopDyn')) {
    gEl.innerHTML = '<div id="twTopDyn"></div><div id="twStationSlot"></div><div id="twArenaDyn"></div>';
  }
}

function renderGame() {
  ensureGameShell();
  var r = S.room, g = r.g, now = serverNow(), locNow = Date.now(), admin = amAdmin();
  var ts = g.tanks || {}, myT = ts[S.me], lb = T.leaderboard(r);
  var attackers = T.targetingMe(r, S.me);

  // 1) Top dynamic area: Live Points Leaderboard + Target Alert + FX + Shield + Notice + Late Join Banner
  var topH = '';
  ljToast(r);
  topH += ljJoinedHtml(r);

  // Live Points Leaderboard Strip
  topH += '<div class="tw-lb" aria-label="ലൈവ് പോയിന്റ് ലീഡർബോർഡ്"><span class="tw-lb-title">🏆 LIVE:</span>' +
    lb.map(function (id, idx) {
      var t = ts[id];
      return '<span class="tw-lb-item' + (idx === 0 && t.pts > 0 ? ' top1' : '') + (id === S.me ? ' me' : '') + (t.alive ? '' : ' dead') + '">' +
        '<span>#' + (idx + 1) + '</span><span>' + esc(nm(id)) + '</span><span class="tw-lb-pts">' + (t.pts || 0) + 'pt</span></span>';
    }).join('') + '</div>';

  // Shared Target Alert: I and someone else are aiming at the same tank
  // v1.0.4 round banner
  topH += '<div class="tw-round">🔔 <b>റൗണ്ട് ' + (+g.round || 1) + '</b> · ' + alive0(r) + ' ടാങ്കുകൾ ജീവനോടെ</div>';
  if (myT && myT.alive && myT.status === 'busy' && myT.target) {
    topH += '<div class="tw-share">⚔️ ഡ്യുവൽ: <b>നിങ്ങൾ 🆚 ' + esc(nm(myT.target)) + '</b> — പരസ്പരം ലോക്ക് ആണ്! ആദ്യം ശരിയായി Shoot ചെയ്യുന്നയാൾ ജയിക്കും.</div>';
  }

  // Shot Explosion FX banner
  if (S.fxShot && locNow < S.fxUntil) {
    topH += '<div class="tw-fx">🚀💥 <b>' + esc(S.fxShot.byName) + '</b> ➔ <b>' + esc(S.fxShot.targetName) + '</b> പൊട്ടിത്തെറിച്ചു! (+' + T.KILL_PTS + ' pts)</div>';
  }

  // v1.0.4 Target Alert: the one who was picked is locked back automatically
  if (myT && myT.alive && myT.status === 'busy' && myT.target && !myT.picked) {
    topH += '<div class="tw-alert"><div class="tw-alert-row"><span class="tw-alert-txt">⚠️ ' + esc(nm(myT.target)) + ' നിങ്ങളെ ടാർഗെറ്റ് ചെയ്തു! നിങ്ങൾ തിരിച്ച് ' + esc(nm(myT.target)) + '-മായി ലോക്ക് ആയി. മറ്റാരെയും തിരഞ്ഞെടുക്കാൻ പറ്റില്ല.</span></div></div>';
  }

  // My Active Shield Bar
  if (myT && myT.alive && (myT.shieldUntil || 0) > now) {
    var shLeft = Math.ceil((myT.shieldUntil - now) / 1000);
    topH += '<div class="tw-shield-bar"><span>🛡️ നിങ്ങൾക്ക് Shield ഉണ്ട്! ആരും Shoot ചെയ്യാൻ പറ്റില്ല</span><b>' + shLeft + 's</b></div>';
  }

  // Reset Notice
  if (S.noticeMsg && locNow < S.noticeUntil) {
    topH += '<div class="tw-notice">' + esc(S.noticeMsg) + '</div>';
  }

  // Spectator / Eliminated Status
  if (myT && !myT.alive) {
    topH += '<div class="card warn center">💥 <b>നിങ്ങളുടെ ടാങ്ക് പൊട്ടിത്തെറിച്ചു!</b><div class="small">ബാക്കി യുദ്ധം ലൈവായി കാണാം · നിങ്ങളുടെ പോയിന്റ്: <b>' + (myT.pts || 0) + ' pts</b> (' + (myT.kills || 0) + ' kills)</div></div>';
  } else if (!myT && !admin) {
    topH += '<div class="card center">👀 <b>കാണിയായി ലൈവ് യുദ്ധം കാണുന്നു</b></div>';
  }
  var topEl = $('#twTopDyn'); if (topEl && topEl._lastH !== topH) { topEl.innerHTML = topH; topEl._lastH = topH; }

  // 2) Typing Station Slot (ONLY rebuild DOM when typingKey changes so Android Malayalam IME NEVER breaks!)
  var wantKey = (myT && myT.alive && myT.status === 'busy' && myT.target) ? (r.code + ':' + r.gn + ':' + myT.target + ':' + myT.qi) : '';
  var stSlot = $('#twStationSlot');
  // v1.0.4: idle cards (Free / won-round / Bye) also depend on my status, so track a slot key
  var slotKey = wantKey || ('idle:' + (myT ? (myT.alive ? myT.status : 'dead') : 'none') + ':' + r.gn);
  if (wantKey !== S.typingKey || slotKey !== S.slotKey) {
    clearMemoryTimers();
    S.slotKey = slotKey;
    S.typingKey = wantKey;
    S.typedQA = ''; S.shooting = false; S.composing = false; S.lastProgSent = -1;
    if (wantKey) {
      var qa = T.questionFor(r, S.me, QS);
      stSlot.innerHTML = buildStationHtml(myT.target, qa);
      bindStationAntiCheat();
      startReadingPhase();
      updateTypingUi();
    } else if (myT && myT.alive && myT.status === 'done') {
      stSlot.innerHTML = '<div class="card center" style="border-color:rgba(74,222,128,.5)">✅ <b>ഈ റൗണ്ടിലെ ഡ്യുവൽ നിങ്ങൾ ജയിച്ചു!</b><div class="small">മറ്റ് ഡ്യുവലുകൾ കഴിയുമ്പോൾ <b>അടുത്ത റൗണ്ട്</b> തുടങ്ങും. കാത്തിരിക്കൂ…</div></div>';
    } else if (myT && myT.alive && myT.status === 'bye') {
      stSlot.innerHTML = '<div class="card center" style="border-color:rgba(251,191,36,.6)">🎟️ <b>Bye! ഈ റൗണ്ടിൽ നിങ്ങൾക്ക് എതിരാളി ഇല്ല.</b><div class="small">നിങ്ങൾ <b>പോരാടാതെ തന്നെ അടുത്ത റൗണ്ടിലേക്ക്</b> കടക്കും. ഡ്യുവലുകൾ കഴിയുന്നത് വരെ കാത്തിരിക്കൂ…</div></div>';
    } else if (myT && myT.alive) {
      stSlot.innerHTML = '<div class="card center" style="border-color:rgba(74,222,128,.4)">🟢 <b>നിങ്ങൾ Free ആണ്!</b><div class="small">താഴെ നിന്ന് <b>🟢 Free</b> ആയ ഒരു ടാങ്കിനെ തൊട്ട് Target ആക്കൂ! തിരഞ്ഞെടുക്കപ്പെട്ട ആൾ തിരിച്ച് നിങ്ങളുമായി ലോക്ക് ആകും.</div></div>';
    } else {
      stSlot.innerHTML = '';
    }
  } else if (wantKey) {
    updateTypingUi();
  }

  // 3) Arena Tanks Grid + Battle Feed + Late Join + Admin Controls
  var aliveCount = T.aliveIds(r).length;
  var arH = '<div class="tw-arena-head"><h3>🪖 യുദ്ധക്കളം (' + aliveCount + ' ജീവനോടെ)</h3><span class="small">1 Kill = +' + T.KILL_PTS + ' pts</span></div>';
  arH += '<div class="tw-grid">' + lb.map(function (id) {
    var t = ts[id], isMe = id === S.me, shielded = t.alive && (t.shieldUntil || 0) > now;
    var shSec = shielded ? Math.ceil((t.shieldUntil - now) / 1000) : 0;
    var isMyTarget = myT && myT.alive && myT.status === 'busy' && myT.target === id;
    var isTargetingMe = myT && myT.alive && t.alive && t.status === 'busy' && t.target === S.me;
    var canPick = myT && myT.alive && !isMe && T.canSelectTarget(r, S.me, id);
    var cls = 'tw-tank' + (isMe ? ' me' : '') + (isMyTarget ? ' targeted' : '') + (isTargetingMe ? ' attacker' : '') + (shielded ? ' shielded' : '') + (t.alive ? '' : ' dead');

    var badge = !t.alive ? '<span class="tw-st-badge dead">💥 ഔട്ട്</span>'
      : (t.status === 'busy' ? '<span class="tw-st-badge busy">⚔️ ഡ്യുവൽ</span>' : t.status === 'done' ? '<span class="tw-st-badge done">✅ റൗണ്ട് കഴിഞ്ഞു</span>' : t.status === 'bye' ? '<span class="tw-st-badge bye">🎟️ Bye</span>' : '<span class="tw-st-badge free">🟢 Free</span>');
    var shBadge = shielded ? '<span class="tw-st-badge shield">🛡️ ' + shSec + 's</span>' : '';
    var pl = r.players[id];
    var offBadge = (t.alive && pl && pl.online === false && !pl.bot) ? '<span class="tw-st-badge off">📡 Offline</span>' : '';
    var kickBtn = (admin && !S.solo && !isMe && t.alive && pl && pl.online === false && id !== r.adm) ? '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button>' : '';

    var btn = '';
    if (myT && myT.alive && !isMe && t.alive) {
      if (isMyTarget) btn = '<button class="tw-pick-btn active" disabled>🎯 നിങ്ങളുടെ ടാർഗെറ്റ്</button>';
      else if (canPick) btn = '<button class="tw-pick-btn" data-act="pickTarget" data-id="' + esc(id) + '">🎯 Target ആക്കുക</button>';
      else if (myT.status === 'busy' && isTargetingMe) btn = '<button class="tw-pick-btn locked" disabled>⚔️ നിങ്ങളുടെ എതിരാളി</button>';
      else if (t.status === 'bye') btn = '<button class="tw-pick-btn locked" disabled>🎟️ Bye</button>';
      else if (t.status === 'busy') btn = '<button class="tw-pick-btn locked" disabled>🔒 മറ്റൊരാളുമായി ഡ്യുവലിൽ</button>';
      else if (t.status === 'done') btn = '<button class="tw-pick-btn locked" disabled>✅ ഈ റൗണ്ട് കഴിഞ്ഞു</button>';
      else if (myT.status !== 'free') btn = '<button class="tw-pick-btn locked" disabled>' + (myT.status === 'bye' ? '🎟️ Bye' : '✅ അടുത്ത റൗണ്ട് വരെ') + '</button>';
      else if (t.status === 'busy') btn = '<button class="tw-pick-btn locked" disabled>🔒 മറ്റൊരാളുമായി ഡ്യുവലിൽ</button>';
      else if (t.status === 'done') btn = '<button class="tw-pick-btn locked" disabled>✅ ഈ റൗണ്ട് കഴിഞ്ഞു</button>';
      else if (t.status === 'bye') btn = '<button class="tw-pick-btn locked" disabled>🎟️ Bye</button>';
      else btn = '<button class="tw-pick-btn locked" disabled>🔒 ലോക്ക്</button>';
    }

    return '<div class="' + cls + '">' +
      '<div class="tw-tank-top"><span class="tw-tank-name">' + esc(nm(id)) + (isMe ? ' (ഞാൻ)' : '') + '</span><span class="tw-tank-pts">⭐ ' + (t.pts || 0) + ' · 💥' + (t.kills || 0) + '</span></div>' +
      '<div class="tw-tank-svg">' + (shielded ? '<span class="tw-shield-ring"></span>' : '') + tankSvg(col(pcol(id)), !t.alive, shielded, 74) + '</div>' +
      '<div class="tw-badges">' + badge + shBadge + offBadge + '</div>' +
      (t.alive && t.status === 'busy' && t.target ? '<div class="tw-aim-line">⚔️ ഡ്യുവൽ: <b>' + esc(nm(t.target)) + '</b></div>' : '<div class="tw-aim-line">' + (!t.alive ? 'പൊട്ടിത്തെറിച്ചു' : t.status === 'done' ? 'അടുത്ത റൗണ്ട് കാത്തിരിക്കുന്നു' : t.status === 'bye' ? 'പോരാടാതെ അടുത്ത റൗണ്ടിലേക്ക്' : 'തയ്യാറായി നിൽക്കുന്നു') + '</div>') +
      (t.alive ? '<div class="tw-pbar-lbl"><span>ടൈപ്പിംഗ്</span><span>' + (t.prog || 0) + '%</span></div><div class="tw-pbar"><i style="width:' + (t.prog || 0) + '%"></i></div>' : '') +
      btn + kickBtn + '</div>';
  }).join('') + '</div>';

  // Live Battle Feed
  if (g.feed && g.feed.length) {
    arH += '<div class="tw-feed"><h4>📡 ലൈവ് യുദ്ധ വിവരങ്ങൾ</h4>' + g.feed.slice(0, 6).map(function (f) {
      return '<div class="tw-feed-item ' + esc(f.k || '') + '">' + esc(f.text) + '</div>';
    }).join('') + '</div>';
  }

  // Late join panels
  arH += ljAdminHtml(r) + ljSpecHtml(r);

  // Admin Controls (End Game Early by Points + Back to Lobby)
  if (admin) {
    arH += '<div class="card tw-adm-card"><h3>🛡️ അഡ്മിൻ കൺട്രോൾ</h3>' +
      '<button class="btn tw-end-btn" data-act="endGame">🏁 ഗെയിം അവസാനിപ്പിക്കുക (പോയിന്റ് വിന്നർ)</button>' +
      (S.solo ? '' : '<button class="btn sec sm" data-act="reset" style="margin-top:8px">⏹️ ലോബിയിലേക്ക് മടങ്ങുക</button>') +
      '</div>';
    if (!S.solo) arH += takeoverHtml();
  }
  arH += '<button class="btn sec" data-act="leave">' + (S.solo ? 'സോളോ നിർത്തുക' : 'റൂം വിടുക') + '</button>';
  var arEl = $('#twArenaDyn'); if (arEl && arEl._lastH !== arH) { arEl.innerHTML = arH; arEl._lastH = arH; }
}

function buildStationHtml(targetId, qa) {
  if (!qa) return '<div class="card warn">ചോദ്യം ലോഡ് ചെയ്യുന്നു...</div>';
  var imgH = qa.img ? '<div class="tw-qimg"><img src="' + esc(qa.img) + '" alt=""></div>' : '';
  var rs = getReadSeconds();
  return '<div class="tw-station" id="twStation">' +
    '<div class="tw-st-head">' +
    '<span class="tw-st-tgt">🎯 ടാർഗെറ്റ്: ' + esc(nm(targetId)) + '</span>' +
    '<div class="tw-st-actions">' +
      '<button type="button" class="tw-peek-btn" id="twPeekBtn" data-act="peek" hidden>👁️ Peek (3s)</button>' +
      '<span class="tw-st-prog" id="twMyProg">' + (rs > 0 ? ('📖 ' + rs + 's') : '⚔️ Ready') + '</span>' +
    '</div>' +
    '</div>' +
    '<div class="tw-mem-banner reading" id="twReadBanner">' + (rs > 0 ? ('📖 ആദ്യം വായിച്ചു മനസ്സിലാക്കൂ… <b>' + rs + 's</b>') : '⚔️ ഗെയിം സ്റ്റാർട്ട്! വായിച്ചു കഴിഞ്ഞെങ്കിൽ ഓർമ്മയിൽ നിന്ന് എഴുതൂ (മലയാളം / English)') + '</div>' +
    imgH +
    '<div class="tw-refbox tw-nocopy" id="twQARef">' +
      '<div class="tw-ref-inner" id="twQARefInner">' +
        '<div class="lbl-tag">📖 ചോദ്യവും ഉത്തരവും — ശ്രദ്ധിച്ചു വായിക്കൂ</div>' +
        '<div class="tw-qa-line"><span class="tw-qa-lbl">ചോദ്യം:</span> <span id="twQDiff">' + esc(qa.q) + '</span></div>' +
        '<div class="tw-qa-line"><span class="tw-qa-lbl">ഉത്തരം:</span> <span id="twADiff">' + esc(qa.a) + '</span></div>' +
      '</div>' +
      '<div class="tw-qa-overlay" id="twQAOverlay" hidden><span>🙈 ഓർമ്മയിൽ നിന്ന് എഴുതൂ</span><small>മറന്നുപോയാൽ മുകളിലെ 👁️ Peek അമർത്താം</small></div>' +
    '</div>' +
    '<textarea id="twQAIn" class="tw-input tw-qa-input" rows="4"' + (rs > 0 ? ' disabled' : '') + ' placeholder="' + (rs > 0 ? ('📖 ആദ്യം വായിച്ചു മനസ്സിലാക്കൂ… ' + rs + 's') : 'ഓർമ്മയിൽ നിന്ന് ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം എഴുതൂ (മലയാളം / English / Manglish)...') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea>' +
    '<div class="tw-hint-exact" id="twQAHint"><span>🧠 മലയാളത്തിലോ English-ലോ Manglish-ലോ ആശയം എഴുതിയാൽ മതി</span><span>0 അക്ഷരം</span></div>' +
    '<div class="tw-shoot-row"><button type="button" class="tw-shoot-btn not-ready" id="twShootBtn" data-act="shoot" disabled aria-disabled="true">' + (rs > 0 ? ('📖 വായിക്കൂ… (' + rs + 's)') : '🚀 ഷൂട്ട്') + '</button>' +
    '</div>' +
    '</div>';
}

function applyMemoryUi() {
  var ref = $('#twQARef'), ov = $('#twQAOverlay'), inp = $('#twQAIn'), peekBtn = $('#twPeekBtn'), ban = $('#twReadBanner');
  var lockedRead = S.readLeft > 0;
  var peeking = S.peekLeft > 0;
  var blurred = S.qaHidden && !peeking && !lockedRead;

  if (ref) ref.classList.toggle('blurred', blurred);
  if (ov) ov.hidden = !blurred;
  if (inp) {
    inp.disabled = lockedRead || peeking;
    if (lockedRead) {
      inp.placeholder = '📖 ആദ്യം വായിച്ചു മനസ്സിലാക്കൂ… ' + S.readLeft + 's';
    } else if (peeking) {
      inp.placeholder = '👁️ വായിക്കുന്നു… ' + S.peekLeft + 's';
    } else {
      inp.placeholder = 'ഓർമ്മയിൽ നിന്ന് ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം എഴുതൂ (മലയാളം / English / Manglish)...';
    }
  }
  if (peekBtn) {
    peekBtn.hidden = lockedRead || !S.qaHidden;
    peekBtn.disabled = peeking || S.judging || S.shooting;
    peekBtn.textContent = peeking ? ('👁️ വായിക്കുന്നു… ' + S.peekLeft + 's') : '👁️ Peek (3s)';
  }
  if (ban) {
    ban.className = 'tw-mem-banner ' + (lockedRead ? 'reading' : peeking ? 'peeking' : blurred ? 'hidden-qa' : 'go');
    if (lockedRead) {
      ban.innerHTML = '📖 ആദ്യം വായിച്ചു മനസ്സിലാക്കൂ… <b>' + S.readLeft + 's</b>';
    } else if (peeking) {
      ban.innerHTML = '👁️ വായിക്കുന്നു… <b>' + S.peekLeft + 's</b> (ടൈപ്പിംഗ് താൽക്കാലികമായി ലോക്ക് ആണ്)';
    } else if (blurred) {
      ban.innerHTML = '🙈 <b>ഓർമ്മയിൽ നിന്ന് എഴുതൂ!</b> മലയാളത്തിലോ English-ലോ Manglish-ലോ ആശയം മതി';
    } else {
      ban.innerHTML = '⚔️ <b>ഗെയിം സ്റ്റാർട്ട്!</b> വായിച്ചു കഴിഞ്ഞെങ്കിൽ ഓർമ്മയിൽ നിന്ന് എഴുതൂ (മലയാളം / English)';
    }
  }
}

function startReadingPhase() {
  if (S.readTimer) { clearInterval(S.readTimer); S.readTimer = null; }
  var rs = getReadSeconds();
  S.readLeft = rs;
  S.readJustDone = (rs === 0);
  S.qaHidden = false;
  S.peekLeft = 0;
  applyMemoryUi();
  if (rs <= 0) return;
  S.readTimer = setInterval(function () {
    if (!S.typingKey) { clearMemoryTimers(); return; }
    S.readLeft = Math.max(0, S.readLeft - 1);
    if (S.readLeft <= 0) {
      clearInterval(S.readTimer); S.readTimer = null;
      S.readJustDone = true;
    }
    applyMemoryUi();
    updateTypingUi();
  }, 1000);
}

function startPeek() {
  if (S.readLeft > 0 || !S.qaHidden || S.peekLeft > 0 || S.judging || S.shooting) return;
  if (S.peekTimer) { clearInterval(S.peekTimer); S.peekTimer = null; }
  S.peekLeft = 3;
  applyMemoryUi();
  updateTypingUi();
  S.peekTimer = setInterval(function () {
    if (!S.typingKey) { clearMemoryTimers(); return; }
    S.peekLeft = Math.max(0, S.peekLeft - 1);
    if (S.peekLeft <= 0) {
      clearInterval(S.peekTimer); S.peekTimer = null;
      applyMemoryUi();
      updateTypingUi();
      var inp = $('#twQAIn'); if (inp && !inp.disabled) { try { inp.focus(); } catch (e) {} }
      return;
    }
    applyMemoryUi();
    updateTypingUi();
  }, 1000);
}

function bindStationAntiCheat() {
  var blockPaste = function (e) { e.preventDefault(); toast('🚫 Copy-Paste അനുവദിക്കില്ല! സ്വയം ടൈപ്പ് ചെയ്യുക'); return false; };
  ['twQARef', 'twQAIn'].forEach(function (id) {
    var el = $('#' + id); if (!el) return;
    ['copy', 'cut', 'paste', 'drop', 'dragstart', 'contextmenu'].forEach(function (ev) { el.addEventListener(ev, blockPaste); });
  });
  var el = $('#twQAIn'); if (!el) return;
  el._twOk = el.value || '';
  el._twComp = false;
  el._twCompBase = el._twOk;

  function revertBurst(reason) {
    el.value = el._twOk || '';
    S.typedQA = el.value;
    if (reason === 'paste') toast('🚫 Copy-Paste അനുവദിക്കില്ല! സ്വയം ടൈപ്പ് ചെയ്യുക');
    else toast('🎤 വോയിസ് ടൈപ്പിംഗ് അനുവദിക്കില്ല — കൈകൊണ്ട് ടൈപ്പ് ചെയ്യൂ!');
    updateTypingUi();
  }

  el.addEventListener('compositionstart', function () {
    S.composing = true;
    el._twComp = true;
    el._twCompBase = el._twOk || el.value || '';
  });
  el.addEventListener('compositionend', function () {
    S.composing = false;
    el._twComp = false;
    var base = el._twCompBase != null ? el._twCompBase : (el._twOk || '');
    var chk = T.isVoiceBurst(base, el.value || '', '');
    if (chk.blocked && el.value !== el._twOk) {
      revertBurst(chk.reason);
      return;
    }
    el._twOk = el.value || '';
    onTypingInput();
  });
  el.addEventListener('blur', function () {
    // v1.0.6: Prevent stuck composing state on Android keyboards when user taps Shoot directly
    S.composing = false;
    el._twComp = false;
    el._twOk = el.value || '';
    onTypingInput();
  });
  el.addEventListener('beforeinput', function (e) {
    var t = e.inputType || '';
    if (t === 'insertFromDictation') {
      e.preventDefault();
      toast('🎤 വോയിസ് ടൈപ്പിംഗ് അനുവദിക്കില്ല — കൈകൊണ്ട് ടൈപ്പ് ചെയ്യൂ!');
    } else if (t === 'insertFromPaste' || t === 'insertFromDrop') {
      e.preventDefault();
      toast('🚫 Copy-Paste അനുവദിക്കില്ല! സ്വയം ടൈപ്പ് ചെയ്യുക');
    }
  });
  el.addEventListener('input', function (e) {
    var isComp = !!(e && e.isComposing);
    if (!isComp) { S.composing = false; el._twComp = false; }
    if (isComp) {
      // Allow normal Malayalam IME composition, but still catch sudden voice dictation bursts
      var cBase = el._twCompBase != null ? el._twCompBase : (el._twOk || '');
      var cChk = T.isVoiceBurst(cBase, el.value || '', (e && e.inputType) || '');
      if (cChk.blocked && el.value !== el._twOk) {
        S.composing = false; el._twComp = false;
        revertBurst(cChk.reason);
        return;
      }
      onTypingInput();
      return;
    }
    var prev = el._twOk || '';
    var now = el.value || '';
    var t = (e && e.inputType) || '';
    var chk = T.isVoiceBurst(prev, now, t);
    if (chk.blocked && now !== prev) {
      revertBurst(chk.reason);
      return;
    }
    el._twOk = now;
    onTypingInput();
  });
  el.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && /^(c|v|x|a)$/i.test(e.key)) {
      e.preventDefault();
      toast('🚫 Copy-Paste ബ്ലോക്ക് ആണ്!');
    }
    // Enter is intentionally ALLOWED so the player can write ചോദ്യം: ... on line 1 and ഉത്തരം: ... on line 2!
  });
}

// v1.0.6: always read what is REALLY in the single Q&A textarea
function syncTypedFromDom() {
  var el = $('#twQAIn');
  if (el) S.typedQA = el.value;
}

function onTypingInput() {
  syncTypedFromDom();
  // v1.1.0 Read & Hide: hide/blur Q&A the moment player types their first non-whitespace character!
  if (S.readLeft <= 0 && S.peekLeft <= 0 && !S.qaHidden) {
    if ((S.typedQA || '').replace(/\s+/g, '').length > 0) {
      S.qaHidden = true;
      applyMemoryUi();
    }
  }
  updateTypingUi();
}

function updateTypingUi() {
  syncTypedFromDom();
  var r = S.room; if (!r || r.status !== 'playing' || !r.g) return;
  var myT = r.g.tanks && r.g.tanks[S.me];
  if (!myT || !myT.alive || myT.status !== 'busy') return;
  var qa = T.questionFor(r, S.me, QS); if (!qa) return;

  var now = serverNow();
  var chk = T.canShoot(r, S.me, S.typedQA || '', QS, now);
  var exactOk = !!chk.ok;
  var shLeft = chk.shieldLeft || 0;
  var nonWs = (S.typedQA || '').replace(/\s+/g, '').length;
  var minChars = 10;
  var lockedRead = S.readLeft > 0;
  var peeking = S.peekLeft > 0;
  var canAttempt = !lockedRead && !peeking && !S.shooting && !S.judging && shLeft <= 0 && (exactOk || nonWs >= minChars);

  var mp = $('#twMyProg');
  if (mp) {
    mp.textContent = lockedRead
      ? ('📖 ' + S.readLeft + 's')
      : peeking
        ? ('👁️ ' + S.peekLeft + 's')
        : exactOk
          ? '✅ 100%'
          : nonWs >= minChars
            ? '🧠 Ready'
            : (Math.min(99, Math.round((nonWs / minChars) * 100)) + '%');
  }

  var inp = $('#twQAIn');
  if (inp) {
    inp.classList.toggle('match', exactOk || (canAttempt && nonWs >= minChars));
    inp.classList.remove('mismatch');
  }

  var qh = $('#twQAHint');
  if (qh) {
    var hintMsg = lockedRead
      ? ('<span>📖 ' + S.readLeft + ' സെക്കൻഡ് ശ്രദ്ധിച്ചു വായിക്കൂ — കഴിഞ്ഞാൽ ടൈപ്പ് ചെയ്യാം</span>')
      : peeking
        ? ('<span>👁️ ' + S.peekLeft + 's Peek — ഉടൻ തിരികെ ടൈപ്പ് ചെയ്യാം</span>')
        : S.judging
          ? '<span class="ok">🧠 AI ആശയം പരിശോധിക്കുന്നു…</span>'
          : exactOk
            ? '<span class="ok">✅ കൃത്യമായ ഉത്തരം! 🚀 ഷൂട്ട് അമർത്തൂ</span>'
            : nonWs >= minChars
              ? '<span class="ok">🧠 ആശയം പൂർത്തിയായെങ്കിൽ 🚀 ഷൂട്ട് അമർത്തൂ (മലയാളം / English / Manglish)</span>'
              : '<span>🧠 മലയാളത്തിലോ English-ലോ Manglish-ലോ ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം എഴുതൂ</span>';
    qh.innerHTML = hintMsg + '<span>' + nonWs + ' അക്ഷരം</span>';
  }

  var btn = $('#twShootBtn');
  if (btn) {
    btn.disabled = lockedRead || peeking || S.shooting || S.judging || (!canAttempt && shLeft <= 0);
    btn.setAttribute('aria-disabled', canAttempt ? 'false' : 'true');
    btn.classList.toggle('ready', canAttempt);
    btn.classList.toggle('not-ready', !canAttempt);
    var label = lockedRead
      ? ('📖 വായിക്കൂ… (' + S.readLeft + 's)')
      : peeking
        ? ('👁️ Peek… (' + S.peekLeft + 's)')
        : S.judging
          ? '🧠 ആശയം പരിശോധിക്കുന്നു…'
          : S.shooting
            ? '🚀 ഷൂട്ട് ചെയ്യുന്നു…'
            : shLeft > 0
              ? ('🛡️ Shield (' + shLeft + 's)... കാത്തിരിക്കൂ')
              : canAttempt
                ? ('🚀 ഷൂട്ട് (' + nm(myT.target) + ')!')
                : ('🚀 ഷൂട്ട് (' + nonWs + '/' + minChars + ')');
    if (btn.textContent !== label) btn.textContent = label;
  }
  var pct = exactOk ? 100 : Math.min(95, Math.round((nonWs / Math.max(20, minChars)) * 100));
  pushProgress(pct, exactOk);
}

// ------------------------------------------------------------ Result / Victory Screen
function renderResult() {
  var r = S.room, g = r.g || {}, admin = amAdmin(), ts = g.tanks || {};
  var rank = (g.rank && g.rank.length) ? g.rank : T.leaderboard(r);
  var w = g.winner || rank[0], wt = w ? ts[w] : null;
  var reasonTxt = g.endReason === 'admin' ? 'അഡ്മിൻ കളി അവസാനിപ്പിച്ചു · ഏറ്റവും കൂടുതൽ പോയിന്റ് നേടിയ ആൾ വിന്നർ!' : '1 ടാങ്ക് മാത്രം ബാക്കിയായി · ഏറ്റവും കൂടുതൽ പോയിന്റ് നേടിയ ആൾ വിന്നർ!';

  var h = '<div class="card tw-win-card"><div class="tw-win-trophy">🏆</div>' +
    (w ? '<h2>' + esc(w === S.me ? 'നിങ്ങൾ ജയിച്ചു!' : nm(w) + ' ജയിച്ചു!') + '</h2><p><b>' + ((wt && wt.pts) || 0) + ' പോയിന്റ്</b> · 💥 ' + ((wt && wt.kills) || 0) + ' ടാങ്ക് പൊട്ടിച്ചു</p>' : '<h2>കളി കഴിഞ്ഞു</h2>') +
    '<p class="small">' + esc(reasonTxt) + '</p></div>';

  h += '<div class="card"><h3>📊 ഫൈനൽ പോയിന്റ് ലീഡർബോർഡ്</h3>' + rank.map(function (id, i) {
    var t = ts[id] || {};
    var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
    return '<div class="tw-rank-row' + (i === 0 ? ' first' : '') + '">' +
      '<span class="tw-rank-pos">' + medal + '</span>' +
      '<span class="dot" style="background:' + col(pcol(id)) + '"></span>' +
      '<span class="pn">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + (t.alive ? ' <span class="tag">🟢 ജീവനോടെ</span>' : '') + '</span>' +
      '<span class="tw-rank-meta"><b>' + (t.pts || 0) + ' pts</b><br>💥 ' + (t.kills || 0) + ' kills</span></div>';
  }).join('') + '</div>';

  // v1.0.5: choose the question set for the next game right on the result screen
  if (S.solo) {
    homeSel();
    h += '<div class="card tw-again-set"><label class="lbl" for="againSet">📚 ചോദ്യ സെറ്റ്</label>' + againSelect(S.homeSet, 'againSet') + '</div>';
    h += '<button class="btn gold" data-act="soloAgain">▶ വീണ്ടും കളിക്കുക</button>';
  } else if (admin) {
    h += '<div class="card tw-again-set"><label class="lbl" for="resSet">📚 അടുത്ത കളിയിലെ ചോദ്യ സെറ്റ്</label>' + againSelect(r.set, 'resSet') + '</div>';
    h += '<button class="btn gold" data-act="reset">▶ അടുത്ത കളി (ലോബിയിലേക്ക്)</button>';
  }
  else h += '<div class="card wait">⏳ അഡ്മിൻ അടുത്ത കളി തുടങ്ങുമ്പോൾ ഇവിടെ കാണാം.</div>';
  h += academyBtn() + '<button class="btn sec" data-act="leave">' + (S.solo ? 'ഹോമിലേക്ക്' : 'റൂം വിടുക') + '</button>';
  $('#result').innerHTML = h;
}
// ======================= v2.5.0 (hub): «🎮 ഞാനും കളിക്കുന്നു» + late join =======================
// Shared by all four games (tools/lj_ui.js; Rally has the same code pasted into rally/app.js). Each game sets LJCFG:
//  run (room status while playing), inGame(r, id), full(r), admitBtns(r, id), admitNote, whereTxt, apOnTxt.
// The admin's lobby toggle (room.ap, off by default, locked once the game starts), the admin's «join requests» card
// (approve = 'admit' / remove = 'kick'), the spectator's «🙋 കളിയിൽ ചേരണം», and «<പേര്> കളിയിൽ ചേർന്നു» for everybody.
var LJ = { seen: null, ph: '' };
function ljPhInput(id, label) { return '<label class="lbl" for="' + id + '">' + label + '</label><input id="' + id + '" class="ljph" type="tel" inputmode="numeric" maxlength="14" value="' + esc(LJ.ph || LS.get('zrr_phone', '')) + '">'; }
function apHtml(r) { // lobby: admin only
  if (S.solo || !r.adm || r.adm !== S.me) return '';
  var me = r.players[S.me] || {}, on = !!r.ap;
  return '<div class="card aptog' + (on ? ' on' : '') + '" id="apCard"><button class="btn ' + (on ? 'gold' : 'sec') + ' aptbtn" data-act="ljAp" id="apBtn" aria-pressed="' + on + '"><span class="sw' + (on ? ' on' : '') + '" aria-hidden="true"><i></i></span> 🎮 ഞാനും കളിക്കുന്നു <b>' + (on ? 'ഓൺ' : 'ഓഫ്') + '</b></button>' +
    (on || E.validPh(me.ph) ? '' : ljPhInput('apPh', 'കളിക്കാൻ നിങ്ങളുടെ മൊബൈൽ നമ്പർ (10 അക്കം)')) +
    '<p class="small">' + (on ? LJCFG.apOnTxt + ' അഡ്മിൻ നിയന്ത്രണങ്ങൾ എല്ലാം അതുപോലെ ഉണ്ട്.' : 'ഓഫ്: നിങ്ങൾ കളിക്കില്ല, നിയന്ത്രിക്കാൻ മാത്രം (പഴയ പോലെ).') + ' കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല.</p></div>';
}
function ljReqIds(r) { return Object.keys(r.players || {}).filter(function (id) { return r.players[id].rq && id !== r.adm && !LJCFG.inGame(r, id); }); }
function ljAdminHtml(r) { // running game: the admin approves / removes newcomers
  if (S.solo || !r.g || r.status !== LJCFG.run || !LJCFG.eng.isAdmin(r, S.me)) return '';
  var ids = ljReqIds(r); if (!ids.length) return '';
  return '<div class="card ljreq" id="ljReq"><h3>🙋 കളിയിൽ ചേരാൻ ചോദിക്കുന്നവർ (' + ids.length + ')</h3>' + ids.map(function (id) {
    var p = r.players[id];
    return '<div class="prow ljrow" data-id="' + esc(id) + '"><span class="pn">' + esc(p.name) + (p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span><span class="admbtns">' + (LJCFG.full(r) ? '<small>ടീം നിറഞ്ഞു</small>' : LJCFG.admitBtns(r, id)) + '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button></span></div>';
  }).join('') + '<p class="small">' + LJCFG.admitNote + '</p></div>';
}
function ljSpecHtml(r) { // running game: a spectator (or a newcomer) asks to join
  if (S.solo || !r.g || r.status !== LJCFG.run || !S.me || S.me === r.adm) return '';
  var me = r.players[S.me]; if (!me || me.out || LJCFG.inGame(r, S.me)) return '';
  if (me.rq) return '<div class="card wait ljwait" id="ljWait">🙋 കളിയിൽ ചേരാൻ ചോദിച്ചു.<br>⏳ അഡ്മിൻ അനുവദിക്കാൻ കാത്തിരിക്കുന്നു…<div class="small">അനുവദിച്ചാൽ ' + LJCFG.whereTxt + '.</div></div>';
  if (LJCFG.full(r)) return '';
  return '<div class="card ljask" id="ljAsk"><p>👀 നിങ്ങൾ ഇപ്പോൾ കാണുകയാണ്. <b>കളി നടക്കുമ്പോഴും ചേരാം</b>: അഡ്മിൻ അനുവദിച്ചാൽ ' + LJCFG.whereTxt + '.</p>' + (E.validPh(me.ph) ? '' : ljPhInput('ljPh', 'മൊബൈൽ നമ്പർ (10 അക്കം)')) + '<button class="btn gold" data-act="ljReq" id="ljReqBtn">🙋 കളിയിൽ ചേരണം</button></div>';
}
function ljJoinedHtml(r) { // everybody: the last newcomer, for 20 s
  var j = r.g && r.g.jn; if (!j || !j.n || serverNow() - (+j.at || 0) > 20000) return '';
  return '<div class="card ljok" id="ljJoined">🙋 <b>' + esc(j.n) + '</b> കളിയിൽ ചേർന്നു</div>';
}
function ljToast(r) { // a toast once per newcomer (not for an old one when the page opens)
  var j = r && r.g && r.g.jn, k = j ? (r.code || '') + ':' + (r.gn || 0) + ':' + j.k : '';
  if (LJ.seen === null) { LJ.seen = k; return; }
  if (k && k !== LJ.seen) { LJ.seen = k; if (serverNow() - (+j.at || 0) < 20000) toast('🙋 ' + j.n + ' കളിയിൽ ചേർന്നു', true); }
}
document.addEventListener('input', function (ev) { var t = ev.target; if (t && (t.id === 'apPh' || t.id === 'ljPh')) LJ.ph = t.value; });
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act, r = S.room; if (!r) return;
  var phOf = function (id) { var ip = $('#' + id); if (!ip) return { ph: '' }; var p = E.cleanPh(ip.value); if (!E.validPh(p)) { toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)'); return null; } LS.set('zrr_phone', p); return { ph: p }; };
  if (a === 'ljAp') { var x = r.ap ? { ph: '' } : phOf('apPh'); if (!x) return; dispatch({ type: 'ap', on: !r.ap, ph: x.ph }); }
  else if (a === 'ljReq') { var y = phOf('ljPh'); if (!y) return; dispatch({ type: 'req', ph: y.ph }); }
  else if (a === 'ljAdmit') dispatch({ type: 'admit', pid: b.dataset.id, team: b.dataset.t || '' });
  else if (a === 'ljAllowBowl') dispatch({ type: 'allowBowl', pid: b.dataset.id });
});
// ======================= end of v2.5.0 shared part =======================
// ------------------------------------------------------------ Click & Action Handlers
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act, r = S.room;
  if (a === 'toggleMute') { S.muted = !S.muted; LS.set('ztw_mute', S.muted); renderTop(); }
  else if (a === 'create') createRoom();
  else if (a === 'join') joinRoom(null, false);
  else if (a === 'joinSpec') joinRoom(null, true);
  else if (a === 'rejoin') { var ses = LS.get('ztw_session'); if (ses && ses.code) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
  else if (a === 'forget') { LS.del('ztw_session'); render(); }
  else if (a === 'solo') startSolo();
  else if (a === 'resumeSolo') resumeSolo();
  else if (a === 'soloAgain') { var as = $('#againSet'); if (as && as.value && setOk(as.value)) { S.homeSet = as.value; LS.set('ztw_set105', S.homeSet); } startSolo(); }
  else if (a === 'homeSet') { S.homeSet = b.dataset.set; LS.set('ztw_set105', S.homeSet); render(); }
  else if (a === 'roomSet') dispatch({ type: 'set', set: b.dataset.set });
  else if (a === 'role') {
    var ph = '';
    if (b.dataset.r === 'r' && $('#lobPh')) {
      ph = T.cleanPh($('#lobPh').value);
      if (!T.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)');
      LS.set('zrr_phone', ph);
    }
    dispatch({ type: 'role', r: b.dataset.r, ph: ph });
  }
  else if (a === 'kick') dispatch({ type: 'kick', pid: b.dataset.id });
  else if (a === 'start') dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
  else if (a === 'pickTarget') {
    dispatch({ type: 'selectTarget', target: b.dataset.id }).then(function (ok) { if (ok) SFX.lock(); });
  }
  else if (a === 'cancelTarget') {
    dispatch({ type: 'cancelTarget' });
  }
  else if (a === 'peek') {
    startPeek();
  }
  else if (a === 'shoot') {
    if (S.shooting || S.judging || S.readLeft > 0 || S.peekLeft > 0) return;
    // Flush any pending IME composition and read the live DOM value
    S.composing = false;
    var qaEl = $('#twQAIn');
    if (qaEl) qaEl._twComp = false;
    syncTypedFromDom();

    function fireVerifiedShot(targetId, text, qTxt, aTxt, conceptOk) {
      var payload = { type: 'shoot', target: targetId, text: text, q: qTxt, a: aTxt, conceptOk: !!conceptOk };
      if (S.solo) {
        try {
          dispatch(payload);
        } catch (e) {
          console.warn('solo shoot', e);
          toast('⚠️ ഷൂട്ട് ചെയ്യാൻ പറ്റിയില്ല — വീണ്ടും ശ്രമിക്കൂ!');
        }
        return;
      }
      S.shooting = true;
      S.shootTarget = targetId;
      var sBtn = $('#twShootBtn');
      if (sBtn) { sBtn.disabled = true; sBtn.textContent = '🚀 ഷൂട്ട് ചെയ്യുന്നു…'; }
      clearTimeout(S.shootTimer);
      S.shootTimer = setTimeout(function () {
        if (!S.shooting) return;
        clearShootState();
        updateTypingUi();
        toast('⚠️ നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — ഒരിക്കൽ കൂടി Shoot അമർത്തൂ!');
      }, 4000);
      try {
        dispatch(payload).then(function () {
          clearShootState();
          updateTypingUi();
        }, function () {
          clearShootState();
          updateTypingUi();
        });
      } catch (e) {
        console.warn('mp shoot', e);
        clearShootState();
        updateTypingUi();
        toast('⚠️ ഷൂട്ട് ചെയ്യാൻ പറ്റിയില്ല — വീണ്ടും ശ്രമിക്കൂ!');
      }
    }

    // 1) Check target/alive/shield validity first
    var baseChk = T.canShoot(r, S.me, S.typedQA || '', QS, serverNow(), true);
    if (!baseChk.ok) {
      toast(baseChk.reason || '❌ ഇപ്പോൾ ഷൂട്ട് ചെയ്യാൻ കഴിയില്ല');
      updateTypingUi();
      return;
    }

    // 2) Fast path: exact match fires in 0ms without network call
    var exactChk = T.canShoot(r, S.me, S.typedQA || '', QS, serverNow(), false);
    if (exactChk.ok) {
      fireVerifiedShot(exactChk.target, S.typedQA, exactChk.match.q, exactChk.match.a, false);
      return;
    }

    // 3) AI Concept Check path (Malayalam / English / Manglish)
    var typedNow = S.typedQA || '';
    if (typedNow.replace(/\s+/g, '').length < 10) {
      toast('ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം കുറച്ചുകൂടി വ്യക്തമായി എഴുതൂ!');
      updateTypingUi();
      return;
    }
    var reqKey = S.typingKey;
    var reqTarget = baseChk.target;
    var reqQa = baseChk.qa;
    S.judging = true;
    applyMemoryUi();
    updateTypingUi();

    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    S.judgeAbort = ctrl;
    var abortedByTimeout = false;
    var tId = setTimeout(function () {
      abortedByTimeout = true;
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
    }, 6000);

    fetch(JUDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: reqQa.q, answer: reqQa.a, typed: typedNow }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    }).then(function (res) {
      clearTimeout(tId);
      S.judging = false;
      S.judgeAbort = null;
      if (S.typingKey !== reqKey) return;
      if (res && res.ok) {
        fireVerifiedShot(reqTarget, typedNow, reqQa.q, reqQa.a, true);
      } else {
        applyMemoryUi();
        updateTypingUi();
        toast((res && res.hint) || '❌ ആശയം ശരിയായില്ല — ഒന്ന് Peek ചെയ്ത് നോക്കൂ!');
      }
    }).catch(function (err) {
      clearTimeout(tId);
      S.judging = false;
      S.judgeAbort = null;
      if (S.typingKey !== reqKey) return;
      console.warn('judge fallback', abortedByTimeout ? 'timeout' : err);
      var fb = T.localConceptFallback(typedNow, reqQa);
      if (fb.ok) {
        fireVerifiedShot(reqTarget, typedNow, reqQa.q, reqQa.a, true);
      } else {
        applyMemoryUi();
        updateTypingUi();
        toast(fb.hint || '⚠️ നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — വീണ്ടും ശ്രമിക്കൂ!');
      }
    });
  }
  else if (a === 'endGame') {
    if (confirm('കളി ഇപ്പോൾ അവസാനിപ്പിച്ച് ഏറ്റവും കൂടുതൽ പോയിന്റ് ഉള്ള ആളിനെ വിന്നർ ആക്കണോ?')) {
      dispatch({ type: 'endGame' });
    }
  }
  else if (a === 'reset') dispatch({ type: 'reset' });
  // v1.0.1: Super Admin / Admin / question-maker buttons (same actions as Cricket / Football / Treasure)
  else if (a === 'editor') goView('editor');
  else if (a === 'home') goView('home');
  else if (a === 'view') goView(b.dataset.v);
  else if (a === 'mkLogin') mkLogin();
  else if (a === 'mkLogout') { if (confirm('ലോഗ്ഔട്ട് ചെയ്യണോ?')) { if (isSub()) saLogout(); else mkLogout(); } }
  else if (a === 'saLogout') { if (confirm('ലോഗ്ഔട്ട് ചെയ്യണോ?')) { saLogout(); goView('editor'); } }
  else if (a === 'adAdd') adAdd();
  else if (a === 'adPin') adNewPin(b.dataset.ph);
  else if (a === 'adDel') adRemove(b.dataset.ph);
  else if (a === 'adPinHide') { S.adPinShow = null; render(); }
  else if (a === 'mkAdd') mkAdd();
  else if (a === 'mkPin') mkNewPin(b.dataset.ph);
  else if (a === 'mkDel') mkRemove(b.dataset.ph);
  else if (a === 'mkAssign') mkAssign();
  else if (a === 'pinHide') { S.pinShow = null; render(); }
  else if (a === 'apOk') { b.disabled = true; apOk(+b.dataset.n, b.dataset.id); }
  else if (a === 'apEdit') apEdit(+b.dataset.n, b.dataset.id);
  else if (a === 'apDel') apDel(+b.dataset.n, b.dataset.id);
  else if (a === 'mkEditQ') mkEditQ(b.dataset.k, +b.dataset.n, b.dataset.id);
  else if (a === 'mkDelQ') mkDelQ(b.dataset.k, +b.dataset.n, b.dataset.id);
  else if (a === 'admUnlock') admUnlock();
  else if (a === 'admCreate') admCreate();
  else if (a === 'admChange') admChangePin();
  else if (a === 'admLock') admLock();
  else if (a === 'edSet') { S.ed.set = +b.dataset.n; render(); }
  else if (a === 'edPick') { var fi = $('#edFile'); if (fi) fi.click(); }
  else if (a === 'edNoImg') { S.ed.img = null; S.ed.imgChanged = true; edKeep(); edRefresh(); }
  else if (a === 'edSave') edSave();
  else if (a === 'edEdit') edEdit(+b.dataset.n, b.dataset.id);
  else if (a === 'edDel') edDel(+b.dataset.n, b.dataset.id);
  else if (a === 'edCancel') { edReset(); render(); }
  else if (a === 'addqRace') openRaceEditor();
  else if (a === 'sheetClose') closeSheet();
  else if (a === 'claimRoom') { S.claimFailed = false; if (S.room && S.room.status !== 'lobby' && !confirm('ഈ റൂം ഏറ്റെടുക്കണോ?')) return; claimRoom(); }
  else if (a === 'leave') leave();
  else if (a === 'copyLink' && r) copy(baseUrl() + '?room=' + r.code, 'റൂം ലിങ്ക് കോപ്പി ചെയ്തു');
  else if (a === 'myLink' && r) { var s2 = LS.get('ztw_session'); if (s2) copy(baseUrl() + '?r=' + r.code + '&p=' + S.me + '&k=' + s2.tok, 'റീജോയിൻ ലിങ്ക് കോപ്പി ചെയ്തു'); }
});

document.getElementById('sheet').addEventListener('click', function (ev) { if (ev.target.id === 'sheet') closeSheet(); });
function copy(t, msg) {
  var done = function () { toast(msg || 'ലിങ്ക് കോപ്പി ചെയ്തു', true); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { prompt('കോപ്പി ചെയ്യുക', t); });
  else prompt('കോപ്പി ചെയ്യുക', t);
}

// ------------------------------------------------------------ Live Timer Tick (Shield countdowns + Solo Bots)
function tick() {
  var r = S.room;
  if (!r || r.status !== 'playing' || !r.g) return;
  if (S.solo) botTick(serverNow());
  // Refresh shield countdowns & FX cleanly without disturbing typing inputs
  if (S.typingKey) updateTypingUi();
  var now = serverNow(), ts = r.g.tanks || {};
  var anyShield = Object.keys(ts).some(function (id) { return ts[id] && ts[id].alive && (ts[id].shieldUntil || 0) > now - 1000; });
  if (anyShield || (S.fxShot && Date.now() < S.fxUntil + 500) || (S.noticeMsg && Date.now() < S.noticeUntil + 500)) {
    renderGame();
  }
}

// ------------------------------------------------------------ Boot (matches Repair Rally / Football / Treasure)
function boot() {
  S.tick = setInterval(tick, 400);
  watchCustom();
  if (db) {
    db.ref('rallyAdI/' + new Array(65).join('0')).once('value').then(function () { S.rules42 = true; if (isAdmPhone()) watchAdmins(); if (!S.room) render(); }).catch(function () { S.rules42 = false; });
    if (isSub()) watchSa();
    db.ref('rallyMkI/' + new Array(65).join('0')).once('value').then(function () {
      S.rulesOld = false;
      if (isAdmPhone()) db.ref('rallyProof/u' + deviceId()).set({ k: admHash(), t: TS() }).catch(function (e) { if (/permission/i.test(e && e.message)) { LS.del('zrr_adm'); stopMakers(); stopAdmins(); toast('👑 സൂപ്പർ അഡ്മിൻ PIN മാറിയിരിക്കുന്നു. പുതിയ PIN നൽകി തുറക്കുക'); if (!S.room) render(); } });
    }).catch(function (e) { if (/permission/i.test(e && e.message)) { S.rulesOld = true; if (!S.room) render(); } });
    if (isAdmPhone() || mkSes()) watchExtra(); if (mkSes()) watchMk();
  }
  var qp = new URLSearchParams(location.search);
  render();
  if (db) {
    var rr = qp.get('r'), pp = qp.get('p'), kk = qp.get('k');
    if (rr && pp && kk) { history.replaceState(null, '', location.pathname); useRejoinLink(rr.toUpperCase(), pp, kk); }
    else { var ses = LS.get('ztw_session'); if (ses && ses.code && !ses.left) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
    setTimeout(cleanupOld, 4000);
  }
}
boot();

// v1.0.5: result-screen set dropdowns
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t) return;
  if (t.id === 'againSet') { if (setOk(t.value)) { S.homeSet = t.value; LS.set('ztw_set105', S.homeSet); } }
  else if (t.id === 'resSet') { if (S.room && !S.solo && setOk(t.value) && t.value !== S.room.set) dispatch({ type: 'set', set: t.value }); }
});
})();
