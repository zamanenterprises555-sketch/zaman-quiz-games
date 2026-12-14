/* Zaman Cricket Quiz v2 - UI, rooms (Firebase RTDB: rooms/, the cricket path, marked gm: 'cq2'), Solo against a computer team.
 * Match rules in cengine.js (window.CQ). Typed answers: ./canswer.js (ZCricketAnswer: lenient, runs the normal ../treasure/answer.js ZAnswer first). v2.2.0: two boxes (question idea + answer), optional voice input (Web Speech API) with typing as the fallback.
 * SHARED WITH REPAIR RALLY AND TREASURE HUNT (one question store, both ways): the same question sets (../rally/questions.js + approved
 * custom sets in rallyQ/, images rallyImg/, slots rallySlot/, pending rallyPend/), the same super admin PIN (rallyAdmin/, rallyProof/),
 * sub-admins (rallyAd/, rallyAdI/, rallySProof/) and question makers (rallyMk/ ...). The admin / question code between the "shared"
 * markers is copied from rally/app.js by tools/build_cricket.py. This file is BUILT: edit cricket/src/. */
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
var ROOMS = 'rooms/', PF = 'c'; // admin proofs for a room: rallyProof/c{CODE}, rallySProof/c{CODE}
var APP_V = '2.3.0';
var E = window.Engine, T = window.CQ, BASE_QS = (typeof questionSets !== 'undefined') ? questionSets : {}, QS = BASE_QS;
var db = null;
try { if (window.firebase) { firebase.initializeApp(firebaseConfig); db = firebase.database(); var emu = null; try { emu = JSON.parse(localStorage.getItem('zrr_emu') || 'null'); } catch (e) {} if (emu && emu.h) db.useEmulator(emu.h, emu.p); } } catch (e) { db = null; } // zrr_emu: local testing only

var $ = function (s) { return document.querySelector(s); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var LS = {
  get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};
var S = { cq: null, qErr: false, img: {}, imgWait: {}, ed: { set: 0, editId: null, img: null, imgChanged: false, a: -1 }, view: 'home', room: null, me: null, solo: false, ref: null, code: null, offset: 0,
  homeSet: null, pend: null, slots: null, makers: null, mkInfo: null, won: null, rulesOld: false, mkTab: '', rules42: false, admins: null, tryAt: {}, t: null, bot: {}, panelKey: '', chat: [], shown: {}, mic: null, micDeny: false };
window.ZCQ = { S: S, T: T, E: E, V: APP_V, qs: function () { return QS; }, dispatch: function (a, s) { return dispatch(a, s); }, render: function () { render(); } };

function deviceId() { var id = LS.get('zrr_pid'); if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); LS.set('zrr_pid', id); } return id; }
function serverNow() { return Date.now() + (S.solo ? 0 : S.offset); }
function toast(msg, ok) { var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (ok ? ' ok' : ''); t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2800); }
function col(i) { return E.COLORS[(+i || 0) % E.COLORS.length]; }
function nm(id) { var r = S.room, p = r && r.players[id]; return p ? p.name : (r && r.g && r.g.nm && r.g.nm[id]) || '—'; }
function pcol(id) { var r = S.room, p = r && r.players[id]; return p ? p.col : 0; }
function genCode() { var c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
function myName() { var el = $('#nameIn'); var n = (el ? el.value : LS.get('zrr_name', '')).trim().slice(0, 20); if (n) LS.set('zrr_name', n); return n; }
function myPhone() { var el = $('#phoneIn'); var p = E.cleanPh(el ? el.value : LS.get('zrr_phone', '')); if (E.validPh(p)) LS.set('zrr_phone', p); return p; }
function phTxt(ph) { return ph ? String(ph).replace(/^(\d{5})(\d{5})$/, '$1 $2') : ''; }
function randTok() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function sha(t) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }); }
function baseUrl() { return location.origin + location.pathname; }
function rejoinUrl() { var s = LS.get('zcq2_session'); if (!s || !s.tok || S.solo) return ''; return baseUrl() + '?r=' + s.code + '&p=' + s.pid + '&k=' + s.tok; }
function setShort(name) { var t = E.setType(name); return t && t.key === 'OPTIONAL QUESTIONS' ? 'സെറ്റ് ' + E.setNumber(name) : name; }
function secTxt(ms) { if (typeof ms !== 'number') return '—'; if (ms < 0) return 'ഒഴിവാക്കി'; var s = ms / 1000; return s >= 60 ? Math.floor(s / 60) + ' മി ' + Math.round(s % 60) + ' സെ' : s.toFixed(1) + ' സെ'; }
function firstPlayable() { var l = E.listSets(QS); for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].sets.length; j++) if (T.playable(QS, l[i].sets[j].name)) return l[i].sets[j].name; return null; }
function homeSel() { if (!S.homeSet) S.homeSet = LS.get('zcq2_set', null); if (!S.homeSet || !T.playable(QS, S.homeSet)) S.homeSet = firstPlayable(); }
// the rally's score cards / standing are rally things: open the rally for them
function openStanding() { location.href = '../rally/'; }
function loadCards() { location.href = '../rally/'; }
function renderStanding() {} function renderCards() {}

// ======================= shared with Repair Rally (copied from rally/app.js by tools/build_cricket.py) =======================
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
    if (!S.room) softRender(); else if (S.room.status !== 'racing') render();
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
function dropWon() { if (!S.won) return; var ses = LS.get('zcq2_session'); if (ses) { ses.left = true; LS.set('zcq2_session', ses); } S.won = null; if (S.ref && !S.room) disconnect(true); }
function goView(v) {
  if (v !== 'won') dropWon();
  if (['makers', 'approve', 'qs', 'admins'].indexOf(v) >= 0 && !isAdmPhone()) v = 'editor'; // super admin only
  if (v === 'cards' && !isRoomAdmPhone()) v = 'editor';
  if (v === 'maker' && !mkSes()) v = 'editor';
  if (v === 'stand') return openStanding();
  if (S.room) { if (S.room.status === 'racing' && !confirm('റൂം വിടണോ?')) return; leave(); }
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
function maybeMigrate() { return; // Cricket: never changes existing questions (the rally gives old questions their slots)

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
var LJCFG = { eng: T, run: 'racing', // v2.5.0
  inGame: function (r, id) { var g = r.g; return !!g && (g.ta.indexOf(id) >= 0 || g.tb.indexOf(id) >= 0); },
  full: function (r) { var g = r.g; return g.ta.length >= T.MAX_TEAM && g.tb.length >= T.MAX_TEAM; },
  admitBtns: function (r, id) { var g = r.g, I = T.inn(g), sug = g.ta.length <= g.tb.length ? 'a' : 'b';
    var b = function (t, lbl) { return '<button class="btn ' + (t === sug ? 'gold' : 'sec') + ' sm" data-act="ljAdmit" data-id="' + esc(id) + '" data-t="' + t + '"' + (T.team(g, t).length >= T.MAX_TEAM ? ' disabled' : '') + '>' + lbl + (t === sug ? ' ⭐' : '') + '</button>'; };
    return I ? b(I.bat, '🏏 ബാറ്റിംഗ് ടീമിൽ') + b(I.bowl, '🎯 ബൗളിംഗ് ടീമിൽ') : b('a', '→ ' + TN.a) + b('b', '→ ' + TN.b); },
  admitNote: '⭐ = ആളെണ്ണം കുറഞ്ഞ ടീം (നിർദ്ദേശം). ബാറ്റിംഗ് ടീമിൽ: ബാറ്റിംഗ് ക്രമത്തിന്റെ അവസാനം. ബൗളിംഗ് ടീമിൽ: ഫീൽഡിംഗിൽ ഉടൻ; ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം; ഇന്നിംഗ്സ് മാറുമ്പോൾ ബാറ്റിംഗ് ക്രമത്തിന്റെ അവസാനം.',
  whereTxt: 'അഡ്മിൻ ബാറ്റിംഗ് ടീമിലോ ബൗളിംഗ് ടീമിലോ ചേർക്കും (ബാറ്റിംഗ് ക്രമത്തിന്റെ അവസാനം)',
  apOnTxt: 'നിങ്ങൾ ഒരു ടീമിൽ സാധാരണ കളിക്കാരനായി കളിക്കും (ടീം മാറ്റാൻ നിങ്ങളുടെ പേരിന് നേരെയുള്ള ബട്ടൺ).' };
function ljBowlHtml(r) { // v2.5.0: a late joiner of the bowling team bowls only after the bowling captain allows it (from the next over)
  var g = r.g, I = T.inn(g); if (!I || !g.nb) return '';
  var ids = Object.keys(g.nb).filter(function (id) { return g.nb[id] && T.team(g, I.bowl).indexOf(id) >= 0; }); if (!ids.length) return '';
  var h = '';
  if (S.me === T.capOf(r, I.bowl) || S.solo) h += '<div class="card ljbowl" id="ljBowl"><h3>👑 ക്യാപ്റ്റൻ: പുതിയ കളിക്കാരൻ ബൗൾ ചെയ്യണോ?</h3>' + ids.map(function (id) { return '<div class="prow"><span class="pn">🎯 ' + esc(nm(id)) + '</span><button class="btn gold sm" data-act="ljAllowBowl" data-id="' + esc(id) + '">✅ ബൗൾ ചെയ്യാൻ അനുവദിക്കുക</button></div>'; }).join('') + '<p class="small">അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗളറായി തിരഞ്ഞെടുക്കാം. ഇപ്പോഴത്തെ ഓവർ ഇപ്പോഴത്തെ ബൗളർ തന്നെ തീർക്കും.</p></div>';
  if (ids.indexOf(S.me) >= 0) h += '<div class="card wait ljbowlme" id="ljBowlMe">🎯 നിങ്ങൾ ബൗളിംഗ് ടീമിൽ ചേർന്നു, ഫീൽഡിംഗിൽ ഉണ്ട്. <b>ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം</b>.</div>';
  return h;
}
// ------------------------------------------------------------ pictures (objects only: bat, ball, stumps, coin, trophy)
function batSvg(w) { return '<svg viewBox="0 0 24 64" width="' + (w || 14) + '" aria-hidden="true"><rect x="9" y="2" width="6" height="18" rx="2" fill="#5d4037"/><path d="M5 20 H19 V58 Q12 64 5 58Z" fill="#e0b97a" stroke="#8d6e63" stroke-width="1.5"/></svg>'; }
function ballSvg(w) { return '<svg viewBox="0 0 32 32" width="' + (w || 18) + '" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#c62828" stroke="#7f0000" stroke-width="1.5"/><path d="M9 5 Q16 16 9 27 M23 5 Q16 16 23 27" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="2 2"/></svg>'; }
function stumpsSvg(w, down) { return '<svg viewBox="0 0 40 48" width="' + (w || 22) + '" aria-hidden="true">' + (down ? '<rect x="4" y="16" width="5" height="32" rx="2" fill="#f5deb3" transform="rotate(-18 6 48)"/><rect x="17.5" y="14" width="5" height="34" rx="2" fill="#f5deb3"/><rect x="31" y="16" width="5" height="32" rx="2" fill="#f5deb3" transform="rotate(16 34 48)"/><rect x="2" y="4" width="14" height="3" rx="1.5" fill="#ffca28" transform="rotate(-30 9 6)"/><rect x="24" y="2" width="14" height="3" rx="1.5" fill="#ffca28" transform="rotate(25 31 4)"/>' : '<rect x="6" y="10" width="5" height="38" rx="2" fill="#f5deb3"/><rect x="17.5" y="10" width="5" height="38" rx="2" fill="#f5deb3"/><rect x="29" y="10" width="5" height="38" rx="2" fill="#f5deb3"/><rect x="6" y="6" width="13" height="3" rx="1.5" fill="#ffca28"/><rect x="21" y="6" width="13" height="3" rx="1.5" fill="#ffca28"/>') + '</svg>'; }
function coinSvg(w, side) { return '<svg viewBox="0 0 48 48" width="' + (w || 40) + '" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#ffca28" stroke="#b28704" stroke-width="3"/><circle cx="24" cy="24" r="15" fill="none" stroke="#b28704" stroke-width="1.5"/><text x="24" y="30" text-anchor="middle" font-size="16" font-weight="800" fill="#7a5b00" font-family="sans-serif">' + (side === 't' ? 'T' : 'H') + '</text></svg>'; }
function trophySvg(w) { return '<svg viewBox="0 0 64 64" width="' + (w || 80) + '" aria-hidden="true"><path d="M18 6 H46 V22 Q46 38 32 40 Q18 38 18 22Z" fill="#ffca28" stroke="#b28704" stroke-width="2"/><path d="M18 12 H8 Q8 26 20 28 M46 12 H56 Q56 26 44 28" fill="none" stroke="#ffca28" stroke-width="4"/><rect x="28" y="40" width="8" height="10" fill="#ffb300"/><rect x="18" y="50" width="28" height="8" rx="2" fill="#6d4c41"/></svg>'; }
var TN = { a: 'ടീം A', b: 'ടീം B' };
var KTXT = { '6': '🚀 സിക്സർ! ഉയർത്തി അടിച്ച് ഗ്രൗണ്ടിന് പുറത്ത്!', '4': '🏏 ഫോർ! താഴ്ത്തി അടിച്ച് ബൗണ്ടറിയിലേക്ക്!', '3': '🏃 മൂന്ന് റൺസ് ഓടിയെടുത്തു', '2': '🏃 രണ്ട് റൺസ്', '1': '🏃 ഒരു റൺ', '0': '⚪ റൺ ഇല്ല (ഡോട്ട് ബോൾ)', cb: '🎯 ക്ലീൻ ബൗൾഡ്! സ്റ്റമ്പ് തെറിച്ചു', co: '🧤 ക്യാച്ച് ഔട്ട്! ഉയർത്തി അടിച്ച പന്ത് പിടിച്ചു', ro: '🏃 റൺ ഔട്ട്!' };
var KCHIP = { '6': '6', '4': '4', '3': '3', '2': '2', '1': '1', '0': '•', cb: 'W', co: 'W', ro: 'W' };
function isOut(k) { return k === 'cb' || k === 'co' || k === 'ro'; }
function chip(k) { return '<i class="bchip k' + k + '">' + KCHIP[k] + '</i>'; }

// ------------------------------------------------------------ render
function show(id) { ['home', 'editor', 'lobby', 'game', 'result'].forEach(function (x) { $('#' + x).hidden = x !== id; }); }
function render() { try { render0(); } catch (e) { try { console.error(e); } catch (x) {} if (window.zcqFail) window.zcqFail(e); } } // v2.2.1: a failed draw shows the Malayalam message, never a blank page
function render0() {
  document.body.classList.toggle('inroom', !!S.room);
  renderTop();
  var r = S.room;
  if (!r) {
    var pages = { editor: renderEditor, makers: renderMakers, admins: renderAdmins, approve: renderApprove, qs: renderQs, maker: renderMaker };
    if (pages[S.view]) { show('editor'); pages[S.view](); } else { show('home'); renderHome(); }
    return;
  }
  if ($('#editor').innerHTML) $('#editor').innerHTML = '';
  if (r.status === 'lobby') { show('lobby'); renderLobby(); }
  else if (r.status === 'racing') { show('game'); renderGame(); }
  else { show('result'); renderResult(); }
}
function renderTop() {
  var r = S.room, h = '';
  if (r && !S.solo) h += '<span class="chip gold">' + esc(r.code) + '</span>';
  if (r && S.solo) h += '<span class="chip green">സോളോ</span>';
  if (isAdmPhone()) h += '<span class="chip gold" title="സൂപ്പർ അഡ്മിൻ">👑</span>'; else if (isSub()) h += '<span class="chip gold" title="അഡ്മിൻ">🛡️</span>';
  $('#topRight').innerHTML = h;
}
function setPicker(selected, canPick, act) { // the SAME sets as Repair Rally (same names, same "playable" rule)
  return E.listSets(QS).filter(function (grp) { return grp.type.key === 'OPTIONAL QUESTIONS' || grp.sets.length; }).map(function (grp) {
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
  return '<details class="card rules"><summary><b>🏏 കളിക്കുന്ന വിധം</b></summary><ul>' +
    '<li>👥 <b>ടീം A</b>, <b>ടീം B</b>. ഓരോ ടീമിലും 1 മുതൽ 11 പേർ വരെ. ഓരോ ടീമിനും ഒരു <b>ക്യാപ്റ്റൻ</b>. റൂമിലുള്ള എല്ലാവർക്കും കളി തത്സമയം കാണാം.</li>' +
    '<li>🪙 <b>ടോസ്</b>: ടോസ് നേടിയ ടീമിന്റെ ക്യാപ്റ്റൻ ബാറ്റിംഗോ ബൗളിംഗോ തിരഞ്ഞെടുക്കും. ഓരോ ഇന്നിംഗ്സും <b>5 ഓവർ</b> (30 പന്ത്).</li>' +
    '<li>🏏 ബാറ്റിംഗ് ക്യാപ്റ്റൻ 2 ബാറ്റ്സ്മാൻമാരെ ഇറക്കും (ടീമിൽ ഒരാളേ ഉള്ളൂ എങ്കിൽ ഒരാൾ). വിക്കറ്റ് വീണാൽ അടുത്ത ആളെ ക്യാപ്റ്റൻ തീരുമാനിക്കും. എല്ലാവരും ഔട്ട് ആയാൽ ഓൾ ഔട്ട്.</li>' +
    '<li>⚾ ബൗളിംഗ് ക്യാപ്റ്റൻ ഓരോ ഓവറിനും ബൗളറെ തീരുമാനിക്കും. ഒരു ഓവറിൽ 6 ചോദ്യം. ഇതേ ബൗളർ തുടർച്ചയായി അടുത്ത ഓവറും എറിയണമെങ്കിൽ ക്യാപ്റ്റന്റെ അനുമതി വേണം. ബൗളർ ഇഷ്ടമുള്ള ചോദ്യം തിരഞ്ഞെടുത്ത് എറിയും.</li>' +
    '<li>⏱️ <b>ഒന്നാം പടി</b>: ചോദ്യവും 4 ഓപ്ഷനും. 10 സെക്കൻഡിനുള്ളിൽ ശരിയായ ഓപ്ഷൻ തൊടണം. തെറ്റായ ഓപ്ഷനോ 10 സെക്കൻഡ് കഴിഞ്ഞാലോ <b>ക്ലീൻ ബൗൾഡ്</b>.</li>' +
    '<li>🎯 സമയം അനുസരിച്ച് റൺസ്: <b>0–2 സെ: 6</b> (ഉയർത്തി അടി) · <b>2–4 സെ: 4</b> (താഴ്ത്തി അടി) · <b>4–6 സെ: 3</b> · <b>6–8 സെ: 2</b> · <b>8–10 സെ: 1</b>.</li>' +
    '<li>⌨️ <b>രണ്ടാം പടി</b> (എല്ലാ റൺസിനും): ശരിയായ ഓപ്ഷൻ തൊട്ടാൽ ഷോട്ട് കാണിക്കും. ഉടനെ രണ്ട് ബോക്സ്: മുകളിൽ <b>ചോദ്യം</b> (ആശയം ശരിയായാൽ മതി, അതേപടി വേണ്ട), താഴെ <b>ഉത്തരം</b>. പറയുകയോ (🎤) ടൈപ്പ് ചെയ്യുകയോ ആവാം. <b>2 മിനിറ്റ് 30 സെക്കൻഡ്</b> സമയം, ഒറ്റ അവസരം. രണ്ടും ശരിയായാൽ ആ റൺസ് കിട്ടും. <b>ഒന്ന് തെറ്റിയാലോ സമയം കഴിഞ്ഞാലോ ഔട്ട്</b>: 6 റൺസിന്റെ അടി (ഉയർത്തി അടി) ആണെങ്കിൽ <b>ക്യാച്ച് ഔട്ട്</b>, മറ്റുള്ളവയിൽ (താഴ്ത്തി അടി) <b>റൺ ഔട്ട്</b>.</li>' +
    '<li>🔁 1 റൺ, 3 റൺസ്, ഓവർ അവസാനം: സ്ട്രൈക്ക് മാറും.</li>' +
    '<li>🏆 രണ്ടാം ഇന്നിംഗ്സിൽ ടാർഗറ്റ് മറികടക്കുന്ന ആ നിമിഷം ചേസ് ചെയ്യുന്ന ടീം ജയിക്കും. കഴിഞ്ഞില്ലെങ്കിൽ ആദ്യ ടീം ജയിക്കും. റൺസ് തുല്യമായാൽ ടൈ.</li>' +
    '<li>📝 ചോദ്യങ്ങൾ റിപ്പയർ റാലിയിലെ അതേ ചോദ്യങ്ങൾ. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും ട്രഷർ ഹണ്ടിലും വരും.</li>' +
    '<li>🎮 <b>അഡ്മിനും കളിക്കാം</b>: ലോബിയിൽ അഡ്മിൻ «🎮 ഞാനും കളിക്കുന്നു» ഓൺ ആക്കിയാൽ സാധാരണ കളിക്കാരനെപ്പോലെ കളിക്കും, അഡ്മിൻ നിയന്ത്രണങ്ങളും ഉണ്ടാകും. സാധാരണ ഓഫ്. കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല. അഡ്മിന് സ്വന്തം ചോദ്യമോ ഉത്തരമോ മുൻകൂട്ടി കാണില്ല.</li><li>🙋 <b>കളി തുടങ്ങിയ ശേഷവും ചേരാം</b>: റൂം കോഡ് നൽകി ചേരുക, അല്ലെങ്കിൽ കാണുന്നവർ «🙋 കളിയിൽ ചേരണം» അമർത്തുക. അഡ്മിൻ അനുവദിക്കണം (അഡ്മിന് നീക്കാനും പറ്റും). അഡ്മിൻ «🏏 ബാറ്റിംഗ് ടീമിൽ» അല്ലെങ്കിൽ «🎯 ബൗളിംഗ് ടീമിൽ» ചേർക്കും; ആ ടീമിന്റെ ബാറ്റിംഗ് ക്രമത്തിന്റെ അവസാനം. ബൗളിംഗ് ടീമിൽ ചേർന്നാൽ ഫീൽഡിംഗിൽ ഉടൻ; ക്യാപ്റ്റൻ അനുവദിച്ചാൽ അടുത്ത ഓവർ മുതൽ ബൗൾ ചെയ്യാം. എല്ലാവർക്കും «പേര് കളിയിൽ ചേർന്നു» എന്ന് കാണിക്കും.</li></ul></details>';
}
function academyBtn() { return '<a class="btn gold academy" href="' + ACADEMY + '" target="_blank" rel="noopener">🎓 Zaman Smartphone Repair Academy-യിൽ ചേരൂ</a>'; }
function renderHome() {
  var ses = LS.get('zcq2_session'), solo = LS.get('zcq2_solo'), name = LS.get('zrr_name', ''), phone = LS.get('zrr_phone', '');
  var pre = (new URLSearchParams(location.search)).get('room') || '';
  homeSel();
  var keepName = $('#nameIn') ? $('#nameIn').value : null, keepPh = $('#phoneIn') ? $('#phoneIn').value : null, ns = LS.get('zcq2_size', 3);
  var h = '<div class="hero"><div class="heroCar cqhero">' + batSvg(22) + ballSvg(26) + stumpsSvg(34) + '</div><h1>ZAMAN <span>CRICKET QUIZ</span></h1><p>ടോസ്, ക്യാപ്റ്റൻ, 5 ഓവർ. വേഗത്തിൽ ശരിയുത്തരം = കൂടുതൽ റൺസ് 🏏</p></div>';
  var mks = mkSes();
  h += '<div class="card addq"><h3>📝 ചോദ്യം ചേർക്കുക</h3><p class="mut">റിപ്പയർ റാലിയിലെ അതേ ചോദ്യ ശേഖരം. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും ട്രഷർ ഹണ്ടിലും വരും. ' + (isAdmPhone() ? '👑 ഈ ഫോണിൽ സൂപ്പർ അഡ്മിൻ തുറന്നിട്ടുണ്ട്.' : isSub() ? '🛡️ ' + esc(saSes().n) + ': അഡ്മിൻ.' : mks ? '✍️ ' + esc(mks.n) + ': ചോദ്യം ഉണ്ടാക്കുന്ന ആൾ.' : 'അൻവർ തന്ന ഫോൺ + PIN വേണം.') + '</p>' + customProgress(true) +
    (mks && !isRoomAdmPhone() ? '<button class="btn gold" data-act="view" data-v="maker">✍️ എന്റെ ചോദ്യങ്ങൾ</button>' : '<button class="btn gold" data-act="editor">' + (isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ' : isSub() ? '🛡️ അഡ്മിൻ മെനു' : '📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ') + '</button>') + '</div>';
  if (ses && ses.code && !ses.left && db) h += '<div class="card rejoin"><b>🔁 നിങ്ങളുടെ റൂം: ' + esc(ses.code) + '</b><button class="btn" data-act="rejoin">തിരികെ കളിയിലേക്ക്</button><button class="btn sec sm" data-act="forget" style="margin-top:8px">മറക്കുക</button></div>';
  if (solo && solo.status === 'racing') h += '<div class="card rejoin"><b>🔁 സോളോ മാച്ച് പാതിയിലാണ്</b><button class="btn" data-act="resumeSolo">സോളോ തുടരുക</button></div>';
  h += '<div class="card joinf"><label class="lbl">നിങ്ങളുടെ പേര്</label><input id="nameIn" maxlength="20" placeholder="ഉദാ: അൻവർ" value="' + esc(name) + '">' +
    '<label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="phoneIn" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" placeholder="ഉദാ: 98xxxxxxxx" value="' + esc(phone) + '">' +
    '<p class="small">റൂമിൽ കളിക്കാൻ പേരും നമ്പറും വേണം (OTP ഇല്ല). നമ്പർ അഡ്മിന് മാത്രം കാണാം.' + (isRoomAdmPhone() ? ' 🛡️ അഡ്മിന് നമ്പർ വേണ്ട (അഡ്മിൻ കളിക്കില്ല).' : '') + '</p>' +
    '<button class="btn" data-act="create">🏏 പുതിയ റൂം ഉണ്ടാക്കുക</button>' +
    '<div class="or">അല്ലെങ്കിൽ</div><label class="lbl">റൂം കോഡ്</label><div class="row"><input id="codeIn" maxlength="6" placeholder="ABC123" value="' + esc(pre) + '" style="text-transform:uppercase"><button class="btn blue" data-act="join" style="margin:0;flex:none;width:auto">ജോയിൻ</button></div>' +
    '<button class="btn sec sm" data-act="joinSpec" style="margin-top:8px">👀 കാണിയായി മാത്രം ജോയിൻ</button></div>';
  h += '<div class="card"><h3>🎮 സോളോ (കമ്പ്യൂട്ടർ ടീമിനെതിരെ)</h3><p class="mut">നിങ്ങൾ ടീം A-യുടെ ക്യാപ്റ്റൻ. ടോസ്, ബാറ്റിംഗ്, ബൗളിംഗ് എല്ലാം. കമ്പ്യൂട്ടർ ബാറ്റ്സ്മാനും ഇതേ നിയമത്തിൽ കളിക്കും.</p>' +
    '<label class="lbl">ഓരോ ടീമിലും കളിക്കാർ (1–11)</label><select id="soloSize">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return '<option value="' + i + '"' + (i === ns ? ' selected' : '') + '>' + i + (i > 1 ? ' (നിങ്ങൾ + ' + (i - 1) + ' കമ്പ്യൂട്ടർ സഹതാരം)' : ' (നിങ്ങൾ മാത്രം)') + '</option>'; }).join('') + '</select>' +
    '<label class="lbl">ചോദ്യ സെറ്റ് (റിപ്പയർ റാലിയിലെ അതേ സെറ്റുകൾ)</label>' + setPicker(S.homeSet, true, 'homeSet') + '<p class="small">തിരഞ്ഞെടുത്തത്: <b>' + esc(S.homeSet || '—') + '</b></p>' +
    '<button class="btn gold" data-act="solo">🏏 സോളോ മാച്ച് തുടങ്ങുക</button></div>';
  h += rulesHtml() + academyBtn() + '<p class="small foot">© Zaman Enterprises, Valanchery · പതിപ്പ് v' + APP_V + '</p>';
  $('#home').innerHTML = h;
  if (keepName !== null && $('#nameIn')) $('#nameIn').value = keepName;
  if (keepPh !== null && $('#phoneIn')) $('#phoneIn').value = keepPh;
}
function teamCard(r, t, admin) {
  var ids = T.teamIds(r, t);
  return '<div class="card team t' + t + '"><h3>' + (t === 'a' ? '🔵' : '🟠') + ' ' + TN[t] + ' (' + ids.length + '/' + T.MAX_TEAM + ')</h3>' + (ids.length ? ids.map(function (id) {
    var p = r.players[id], cap = r.cap[t] === id;
    return '<div class="prow"><span class="pn">' + (cap ? '👑 ' : '') + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + (cap ? ' <small class="captag">ക്യാപ്റ്റൻ</small>' : '') + (admin && p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span>' + (p.online ? '' : '<span class="tag">ഓഫ്‌ലൈൻ</span>') +
      (admin ? '<span class="admbtns">' + (cap ? '' : '<button class="btn sec sm" data-act="cap" data-t="' + t + '" data-id="' + esc(id) + '">👑</button>') + '<button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="' + T.other(t) + '">→ ' + TN[T.other(t)] + '</button><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="s">👀</button><button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button></span>' : '') + '</div>';
  }).join('') : '<p class="mut">ആരുമില്ല. കുറഞ്ഞത് ഒരാൾ വേണം.</p>') + (ids.length && !r.cap[t] ? '<p class="small">ക്യാപ്റ്റനെ തിരഞ്ഞെടുത്തില്ലെങ്കിൽ ആദ്യം ചേർന്ന ആൾ ക്യാപ്റ്റൻ.</p>' : '') + '</div>';
}
function renderLobby() {
  var r = S.room, me = r.players[S.me] || {}, admin = T.isAdmin(r, S.me), A = T.teamIds(r, 'a'), B = T.teamIds(r, 'b');
  var specs = Object.keys(r.players).filter(function (id) { return r.players[id].role === 's' && id !== r.adm; }), link = baseUrl() + '?room=' + r.code, ready = A.length && B.length;
  var h = '<div class="card center"><div class="mut">റൂം കോഡ്</div><div class="code">' + esc(r.code) + '</div>' +
    '<div class="row"><button class="btn sec sm" data-act="copyLink">🔗 ലിങ്ക് കോപ്പി</button><a class="btn sec sm" href="https://wa.me/?text=' + encodeURIComponent('Zaman Cricket Quiz-ൽ എന്നോടൊപ്പം കളിക്കൂ! റൂം കോഡ്: ' + r.code + ' ' + link) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
    '<button class="btn sec sm" data-act="myLink" style="margin-top:8px">🔑 എന്റെ റീജോയിൻ ലിങ്ക്</button></div>';
  h += teamCard(r, 'a', admin) + teamCard(r, 'b', admin);
  if (r.adm) h += '<div class="card"><div class="prow"><span class="pn">🛡️ ' + esc(nm(r.adm)) + (r.adm === S.me ? ' (ഞാൻ)' : '') + '</span>' + (r.ap ? '<span class="tag gold">അഡ്മിൻ · 🎮 കളിക്കുന്നു</span>' : '<span class="tag gold">അഡ്മിൻ · കളിക്കില്ല</span>') + '</div></div>';
  if (specs.length) h += '<div class="card"><h3>👀 കാണികൾ (' + specs.length + ')</h3>' + specs.map(function (id) { var p = r.players[id]; return '<div class="prow"><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + '</span>' + (admin ? '<span class="admbtns"><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="a">→ A</button><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="b">→ B</button><button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button></span>' : '') + '</div>'; }).join('') + '</div>';
  if (!admin && S.me !== r.adm) h += '<div class="card myteam"><h3>എന്റെ ടീം</h3>' + (E.validPh(me.ph) ? '' : '<label class="lbl">കളിക്കാൻ മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="lobPh" type="tel" inputmode="numeric" maxlength="14" value="' + esc(LS.get('zrr_phone', '')) + '">') +
    '<div class="row3">' + ['a', 'b'].map(function (t) { return '<button class="btn' + (me.role === t ? ' gold' : ' sec') + '" data-act="role" data-r="' + t + '">' + (me.role === t ? '✓ ' : '') + TN[t] + '</button>'; }).join('') + '<button class="btn' + (me.role === 's' ? ' gold' : ' sec') + '" data-act="role" data-r="s">👀 കാണി</button></div></div>';
  h += apHtml(r); // v2.5.0
  h += '<div class="card"><h3>ചോദ്യ സെറ്റ്</h3>' + (admin ? '' : '<p class="small">അഡ്മിൻ തിരഞ്ഞെടുക്കും.</p>') + setPicker(r.set, admin, 'roomSet') + '</div>';
  if (admin) h += '<div class="card admnote"><p>🛡️ <b>നിങ്ങൾ അഡ്മിൻ. ' + (r.ap ? 'നിങ്ങളും കളിക്കുന്നു 🎮' : 'നിങ്ങൾ കളിക്കില്ല') + '.</b> കളിക്കാരെ ടീമിലേക്ക് മാറ്റാം, 👑 തൊട്ട് ക്യാപ്റ്റനെ തീരുമാനിക്കാം. കളി സമയത്ത് ആരെങ്കിലും അനങ്ങാതെ നിന്നാൽ «⏭️ ഒഴിവാക്കുക».</p></div>' +
    (isAdmPhone() ? '<button class="btn sec" data-act="addqRace">➕ ചോദ്യം ചേർക്കുക</button>' : '') +
    '<button class="btn gold" data-act="start"' + (ready ? '' : ' disabled') + '>🪙 ടോസ് ഇട്ട് മാച്ച് തുടങ്ങുക</button>' + (ready ? '' : '<p class="small center">രണ്ട് ടീമിലും കുറഞ്ഞത് ഒരാൾ വേണം</p>');
  else if (!r.adm) h += '<div class="card wait">🛡️ അഡ്മിൻ ഇതുവരെ റൂമിൽ ഇല്ല. അഡ്മിൻ ജോയിൻ ചെയ്താലേ കളി തുടങ്ങൂ.' + (canClaim(r) ? '<button class="btn" data-act="claimRoom">🛡️ ഞാൻ അഡ്മിൻ</button>' : '') + '</div>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ (' + esc(nm(r.adm)) + ') മാച്ച് തുടങ്ങാൻ കാത്തിരിക്കുന്നു…' + (isAdmPhone() && canClaim(r) ? '<button class="btn sec sm" data-act="claimRoom" style="margin-top:8px">👑 ഈ റൂം ഞാൻ ഏറ്റെടുക്കാം</button>' : '') + '</div>';
  h += rulesHtml() + '<button class="btn sec" data-act="leave">റൂം വിടുക</button>';
  $('#lobby').innerHTML = h;
}
// ------------------------------------------------------------ scoreboard (everyone)
function scoreHtml(r) {
  var g = r.g, I = T.inn(g); if (!I) return '';
  var h = '<div class="card score" id="scoreboard"><div class="sbtop"><span class="sbteam t' + I.bat + '">' + batSvg(12) + ' ' + TN[I.bat] + '</span><span class="sbruns">' + I.runs + '/' + I.wk + '</span><span class="sbov">ഓവർ ' + T.oversTxt(I.balls) + ' / ' + T.OVERS + '</span></div>';
  if (g.inn === 2) { var need = g.tgt - I.runs, left = T.OVERS * T.BALLS - I.balls; h += '<div class="sbtgt">🎯 ടാർഗറ്റ് <b>' + g.tgt + '</b> · ജയിക്കാൻ ' + left + ' പന്തിൽ <b>' + Math.max(0, need) + '</b> റൺസ് വേണം</div>'; }
  else h += '<div class="sbtgt">ഒന്നാം ഇന്നിംഗ്സ് · ' + TN[I.bowl] + ' ബൗളിംഗ്</div>';
  var bs = function (id, star) { if (!id) return ''; var s = I.bs[id] || { r: 0, b: 0 }; return '<div class="bat' + (star ? ' on' : '') + '">' + (star ? '🏏 ' : '') + esc(nm(id)) + (star ? ' *' : '') + '<span>' + s.r + ' (' + s.b + ')</span></div>'; };
  h += '<div class="sbbats">' + bs(I.st, true) + bs(I.ns, false) + '</div>';
  if (I.bowler) { var w = I.bw[I.bowler] || { r: 0, w: 0, b: 0 }; h += '<div class="sbbowl">' + ballSvg(13) + ' ' + esc(nm(I.bowler)) + '<span>' + T.oversTxt(w.b) + ' ഓ · ' + w.r + ' റൺ · ' + w.w + ' വി</span></div>'; }
  h += '<div class="sbover"><small>ഈ ഓവർ:</small> ' + (I.ov.length ? I.ov.map(chip).join('') : '<small class="mut">—</small>') + '</div></div>';
  return h;
}
function commHtml(r) {
  var g = r.g, I = T.inn(g), all = [];
  [0, 1].forEach(function (n) { var X = g.I[n]; if (X) X.log.forEach(function (l) { all.push({ n: n, l: l }); }); });
  if (!all.length) return '';
  return '<div class="card comm"><h3>🎙️ കമന്ററി</h3>' + all.slice(-6).reverse().map(function (x) { var l = x.l; return '<div class="cline k' + l.k + '"><b>' + l.o + '.' + l.b + '</b> ' + esc(nm(l.bw)) + ' → ' + esc(nm(l.bt)) + ': ' + KTXT[l.k] + (l.ms && l.k !== '0' ? ' <small>(' + (l.ms / 1000).toFixed(1) + ' സെ)</small>' : '') + '</div>'; }).join('') + '</div>';
}
function lastHtml(r) {
  var g = r.g, l = g.last; if (!l || !l.k || serverNow() - l.at > 9000) return '';
  return '<div class="card lastball k' + l.k + '" id="lastBall">' + (isOut(l.k) ? stumpsSvg(30, true) : ballSvg(24)) + ' <b>' + esc(nm(l.bt)) + '</b>: ' + KTXT[l.k] + '</div>';
}
function zonesHtml() { return '<div class="zones">' + T.ZONES.map(function (z, i) { return '<span>' + (i * 2) + '–' + (z[0] / 1000) + ' സെ: <b>' + z[1] + '</b></span>'; }).join('') + '</div>'; }
function optOrder(ref) { var h = 0; String(ref).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return T.shuffle([0, 1, 2, 3], T.rnd(h + (S.room.gn || 0))); }
function trTxt(n) { return n === 6 ? '6 റൺസ് (ഉയർത്തി അടി)' : n === 4 ? '4 റൺസ് (താഴ്ത്തി അടി)' : n + (n === 1 ? ' റൺ' : ' റൺസ്'); }
function stepHtml(r) { // what happens now
  var g = r.g, I = T.inn(g), who = T.actor(r), mine = who === S.me, admin = amAdmin(), h = '';
  var waitTxt = function (t) { return '<div class="card waitturn">⏳ ' + t + (admin && !S.solo ? '<button class="btn sec sm" data-act="skip" style="margin-top:8px">⏭️ ഒഴിവാക്കുക</button>' : '') + '<p class="small">60 സെക്കൻഡ് ഒന്നും ചെയ്തില്ലെങ്കിൽ തനിയെ നീങ്ങും (ബാക്കി <span id="idleLeft">' + Math.max(0, Math.ceil((T.SKIP_MS - (serverNow() - (g.act || 0))) / 1000)) + '</span> സെ).</p></div>'; };
  if (g.phase === 'choose') {
    h += '<div class="card toss center" id="tossCard"><div class="coin flip">' + coinSvg(64, g.coin) + '</div><p>🪙 ' + TN.a + ' വിളിച്ചത്: <b>' + (g.call === 'h' ? 'ഹെഡ്സ്' : 'ടെയിൽസ്') + '</b> · വീണത്: <b>' + (g.coin === 'h' ? 'ഹെഡ്സ്' : 'ടെയിൽസ്') + '</b></p><h2>' + TN[g.tw] + ' ടോസ് നേടി!</h2></div>';
    if (mine) h += '<div class="card"><h3>👑 ക്യാപ്റ്റൻ, തിരഞ്ഞെടുക്കൂ</h3><div class="row"><button class="btn gold big" data-act="choose" data-p="bat">🏏 ബാറ്റിംഗ്</button><button class="btn blue big" data-act="choose" data-p="bowl">⚾ ബൗളിംഗ്</button></div></div>';
    else h += waitTxt(esc(nm(who)) + ' (ക്യാപ്റ്റൻ) ബാറ്റിംഗോ ബൗളിംഗോ തിരഞ്ഞെടുക്കുന്നു…');
    return h;
  }
  if (g.phase === 'openers') {
    if (mine) { var bt = T.team(g, I.bat), sel = S.sel || {}, opt = function (cur) { return bt.map(function (id) { return '<option value="' + esc(id) + '"' + (id === cur ? ' selected' : '') + '>' + esc(nm(id)) + '</option>'; }).join(''); };
      h += '<div class="card pick"><h3>👑 ഓപ്പണിംഗ് ബാറ്റ്സ്മാൻമാരെ തിരഞ്ഞെടുക്കൂ</h3><label class="lbl">🏏 സ്ട്രൈക്കർ (ആദ്യ പന്ത്)</label><select id="selSt">' + opt(sel.selSt || bt[0]) + '</select>' + (bt.length > 1 ? '<label class="lbl">നോൺ സ്ട്രൈക്കർ</label><select id="selNs">' + opt(sel.selNs || bt[1]) + '</select>' : '') + '<button class="btn gold" data-act="openers">✓ ഇറക്കുക</button></div>'; }
    else h += waitTxt(esc(nm(who)) + ' (' + TN[I.bat] + ' ക്യാപ്റ്റൻ) ഓപ്പണർമാരെ തിരഞ്ഞെടുക്കുന്നു…');
    return h;
  }
  if (g.phase === 'next') {
    if (mine) h += '<div class="card pick"><h3>👑 അടുത്ത ബാറ്റ്സ്മാനെ തിരഞ്ഞെടുക്കൂ</h3>' + T.unbatted(g, I).map(function (id) { return '<button class="btn sec" data-act="next" data-id="' + esc(id) + '">🏏 ' + esc(nm(id)) + '</button>'; }).join('') + '</div>';
    else h += waitTxt(esc(nm(who)) + ' അടുത്ത ബാറ്റ്സ്മാനെ തിരഞ്ഞെടുക്കുന്നു…');
    return h;
  }
  if (g.phase === 'bowler') {
    if (mine) h += '<div class="card pick" id="bowlerPick"><h3>👑 ഓവർ ' + (Math.floor(I.balls / T.BALLS) + 1) + ': ബൗളറെ തിരഞ്ഞെടുക്കൂ</h3>' + T.team(g, I.bowl).map(function (id) { if (g.nb && g.nb[id]) return '<button class="btn sec" disabled>⏳ ' + esc(nm(id)) + ' <small>(ക്യാപ്റ്റൻ ഇതുവരെ അനുവദിച്ചില്ല)</small></button>'; var again = id === I.prev && I.balls > 0, w = I.bw[id]; return '<button class="btn ' + (again ? 'warnb' : 'sec') + '" data-act="bowler" data-id="' + esc(id) + '">⚾ ' + esc(nm(id)) + (w ? ' <small>(' + T.oversTxt(w.b) + ' ഓ, ' + w.r + ' റൺ, ' + w.w + ' വി)</small>' : '') + (again ? '<small class="again">⚠️ കഴിഞ്ഞ ഓവർ എറിഞ്ഞു. തുടർച്ചയായി എറിയാൻ ക്യാപ്റ്റന്റെ അനുമതി വേണം</small>' : '') + '</button>'; }).join('') + '</div>';
    else h += waitTxt(esc(nm(who)) + ' (' + TN[I.bowl] + ' ക്യാപ്റ്റൻ) ബൗളറെ തിരഞ്ഞെടുക്കുന്നു…');
    return h;
  }
  if (g.phase === 'bowl') {
    if (mine) {
      var pl = T.pool(QS, g.set), un = pl.filter(function (x) { return g.used.indexOf(x) < 0; }); if (!un.length) un = pl;
      var shown = S.qAll ? un : un.slice(0, 8);
      h += '<div class="card pick bowlq" id="bowlPick"><h3>⚾ ' + esc(nm(I.st)) + '-ന് എറിയാൻ ഒരു ചോദ്യം തിരഞ്ഞെടുക്കൂ</h3><p class="small">ഇനി എറിയാത്ത ' + un.length + ' ചോദ്യം. ശരിയുത്തരം നിങ്ങൾക്ക് മാത്രം കാണാം.</p>' + shown.map(function (ref) { var q = T.qOf(QS, ref); return q ? '<button class="qpick" data-act="bowlQ" data-ref="' + esc(ref) + '"><b>' + esc(q.q) + '</b><small>ശരി: ' + esc(q.o[q.a]) + '</small></button>' : ''; }).join('') + (un.length > 8 ? '<button class="btn sec sm" data-act="qMore">' + (S.qAll ? 'കുറച്ച് കാണിക്കുക' : 'എല്ലാ ചോദ്യവും കാണിക്കുക (' + un.length + ')') + '</button>' : '') + '</div>';
    } else h += waitTxt(esc(nm(who)) + ' (ബൗളർ) ചോദ്യം തിരഞ്ഞെടുക്കുന്നു…');
    return h;
  }
  var q = curQ(); if (!q) return '';
  if (g.phase === 'shot') {
    var ord = optOrder(g.cur.ref), el = mine ? Date.now() - shownAt(g) : serverNow() - g.cur.at;
    h += '<div class="card shot' + (mine ? ' mine' : '') + '" id="shotCard"><div class="tmh">' + (mine ? '🏏 <b>നിങ്ങൾ ബാറ്റ് ചെയ്യുന്നു!</b>' : '🏏 <b>' + esc(nm(I.st)) + '</b> ബാറ്റ് ചെയ്യുന്നു') + '<span class="clock">⏱️ <span id="shotLeft">' + (Math.max(0, T.SHOT_MS - el) / 1000).toFixed(1) + '</span> സെ</span></div>' +
      '<div class="tbar"><i id="shotBar" style="width:' + Math.min(100, el / 100) + '%"></i></div><div class="small">ഇപ്പോൾ തൊട്ടാൽ: <b id="zoneNow">' + (T.runsFor(el) || 'ബൗൾഡ്') + '</b></div>' +
      (q.img ? imgHtml(q.img) : '') + '<div class="qread">' + esc(q.q) + '</div><div class="opts4">' + ord.map(function (oi, i) { return '<button class="opt"' + (mine ? ' data-act="opt" data-oi="' + oi + '"' : ' disabled') + '><b>' + 'ABCD'[i] + '</b> ' + esc(q.o[oi]) + '</button>'; }).join('') + '</div>' + zonesHtml() +
      (mine ? '<p class="small">തെറ്റായ ഓപ്ഷനോ 10 സെക്കൻഡ് കഴിഞ്ഞാലോ ക്ലീൻ ബൗൾഡ്.</p>' : (admin && !S.solo && !r.ap ? '<p class="small">ശരി: ' + esc(q.o[q.a]) + '</p>' : '')) + '</div>';
    return h;
  }
  if (g.phase === 'verify') {
    var tr = g.cur.tr, outTxt = tr === 6 ? 'ക്യാച്ച് ഔട്ട്' : 'റൺ ഔട്ട്', ela = Math.max(0, serverNow() - (g.cur.vat || serverNow())), lf = Math.max(0, T.ANS_MS - ela);
    var clk = '<span class="clock' + (lf <= 30000 ? ' low' : '') + '">⏱️ <span id="ansLeft">' + mmss(lf) + '</span></span>', bar = '<div class="tbar"><i id="ansBar" style="width:' + (100 * Math.min(1, ela / T.ANS_MS)) + '%"></i></div>';
    if (mine) {
      localTurn();
      h += '<div class="card turnme verify" id="verifyCard"><div class="tmh">✅ ശരിയായ ഓപ്ഷൻ! <b>' + trTxt(tr) + '</b> കിട്ടാൻ:' + clk + '</div>' + bar + '<div class="small">താഴെ രണ്ട് ബോക്സ് പൂരിപ്പിക്കൂ: <b>ചോദ്യത്തിന്റെ ആശയം</b> (അതേപടി വേണ്ട) + <b>ഉത്തരം</b>. പറയുകയോ (🎤) ടൈപ്പ് ചെയ്യുകയോ ആവാം. <b>2 മിനിറ്റ് 30 സെക്കൻഡ്</b> സമയം, ഒറ്റ അവസരം. രണ്ടും ശരിയായാൽ റൺസ്; ഒന്ന് തെറ്റിയാലോ സമയം കഴിഞ്ഞാലോ <b>' + outTxt + '</b>.</div></div>';
      h += '<div class="card qbox">' + (q.img ? imgHtml(q.img) : '') + '<div class="qread">' + esc(q.q) + '</div><form class="ansform two" id="ansForm" autocomplete="off">' +
        '<label class="lbl" for="qIn">ചോദ്യം (ആശയം മതി)</label><div class="inrow"><input id="qIn" type="text" enterkeyhint="next" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" placeholder="ചോദ്യം പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ…" aria-label="ചോദ്യം">' + micBtn('q') + '</div>' +
        '<label class="lbl" for="ansIn">ഉത്തരം</label><div class="inrow"><input id="ansIn" type="text" enterkeyhint="send" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" placeholder="ഉത്തരം പറയുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യൂ…" aria-label="ഉത്തരം">' + micBtn('a') + '</div>' +
        '<div class="micnote small" id="micNote">' + micNoteText() + '</div><button class="btn gold big" type="submit" id="ansBtn">ഉറപ്പിക്കുക ✓</button></form></div>';
    } else {
      h += '<div class="card waitturn" id="verifyWait"><div class="tmh">🏏 <b>' + esc(nm(I.st)) + '</b>: ശരിയായ ഓപ്ഷൻ (' + (g.cur.ms / 1000).toFixed(1) + ' സെ)' + clk + '</div>' + bar + '<p>🎯 ' + trTxt(tr) + ' കിട്ടാൻ ⌨️ ചോദ്യവും ഉത്തരവും പറയുന്നു / ടൈപ്പ് ചെയ്യുന്നു…</p><p class="small">2 മിനിറ്റ് 30 സെക്കൻഡ്. തെറ്റിയാലോ സമയം കഴിഞ്ഞാലോ ' + outTxt + '.</p><div class="qread small">' + esc(q.q) + '</div>' + (admin && !S.solo ? '<button class="btn sec sm" data-act="skip">⏭️ ഒഴിവാക്കുക (ഡോട്ട് ബോൾ)</button>' : '') + '</div>';
    }
    return h;
  }
  return h;
}
function micOn() { return micSupported() && !S.micDeny; }
function micBtn(w) { return micOn() ? '<button type="button" class="micbtn' + (S.mic && S.mic.which === w ? ' rec' : '') + '" id="' + w + 'MicBtn" data-act="' + w + 'Mic" aria-label="' + (w === 'q' ? 'ചോദ്യം പറയാൻ മൈക്ക്' : 'ഉത്തരം പറയാൻ മൈക്ക്') + '">' + (S.mic && S.mic.which === w ? '⏹ നിർത്തുക' : '🎤') + '</button>' : ''; }
function micNoteText() { return S.micDeny ? '🎤 മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി.' : S.mic ? '🔴 കേൾക്കുന്നു… പറഞ്ഞു കഴിഞ്ഞാൽ ⏹ തൊടുക' : ''; }
function renderGame() {
  var r = S.room, admin = amAdmin(), h = '';
  ljToast(r);
  h += scoreHtml(r) + ljJoinedHtml(r) + lastHtml(r) + stepHtml(r) + ljBowlHtml(r) + ljAdminHtml(r) + ljSpecHtml(r) + commHtml(r);
  if (admin && !S.solo) h += takeoverHtml() + '<div class="card"><button class="btn sec" data-act="reset">⏹️ മാച്ച് നിർത്തി ലോബിയിലേക്ക്</button></div>';
  h += '<button class="btn sec" data-act="leave">' + (S.solo ? 'സോളോ നിർത്തുക' : 'റൂം വിടുക') + '</button>';
  if (S.mic && !(r.g.phase === 'verify' && myTurn())) stopMic(); // the ball is over: the microphone is off
  var ae = document.activeElement, aid = ae && (ae.id === 'ansIn' || ae.id === 'qIn') ? ae.id : '', cs = aid ? ae.selectionStart : 0, sy = window.scrollY;
  $('#game').innerHTML = h;
  var qi = $('#qIn'), ai = $('#ansIn');
  if (S.t && (qi || ai)) {
    if (qi) qi.value = S.t.qtyped || ''; if (ai) ai.value = S.t.typed || '';
    var fk = S.t.key + '|f', tg = aid ? $('#' + aid) : (S.t.afocus !== fk ? (qi || ai) : null);
    if (tg) { S.t.afocus = fk; try { tg.focus(); var cp = aid ? cs : tg.value.length; tg.setSelectionRange(cp, cp); } catch (e) {} }
    micUi();
  }
  if (r.g.phase === 'shot' && myTurn()) shownAt(r.g);
}
function cardHtml(g, n) {
  var I = g.I[n]; if (!I) return '';
  return '<div class="card scard"><h3>' + (n + 1) + '-ാം ഇന്നിംഗ്സ് · ' + TN[I.bat] + ' ' + I.runs + '/' + I.wk + ' (' + T.oversTxt(I.balls) + ' ഓ)</h3>' +
    I.batted.map(function (id) { var s = I.bs[id] || { r: 0, b: 0 }, o = I.outs[id]; return '<div class="prow"><span class="pn">🏏 ' + esc(nm(id)) + '</span><span class="small">' + (o ? (o === 'cb' ? 'ക്ലീൻ ബൗൾഡ്' : o === 'co' ? 'ക്യാച്ച് ഔട്ട്' : 'റൺ ഔട്ട്') : 'നോട്ട് ഔട്ട്') + '</span><b>' + s.r + ' (' + s.b + ')</b></div>'; }).join('') +
    Object.keys(I.bw).map(function (id) { var w = I.bw[id]; return '<div class="prow"><span class="pn">⚾ ' + esc(nm(id)) + '</span><span class="small">' + T.oversTxt(w.b) + ' ഓ · ' + w.r + ' റൺ</span><b>' + w.w + ' വി</b></div>'; }).join('') + '</div>';
}
function renderResult() {
  if (S.mic) stopMic();
  var r = S.room, g = r.g || {}, admin = amAdmin(), res = g.res || {}, myT = r.players[S.me] && r.players[S.me].role;
  var h = '<div class="card center treasure" id="resultCard"><div class="chestbig">' + trophySvg(110) + '</div>';
  if (res.by === 'tie') h += '<h2>🤝 മാച്ച് ടൈ!</h2><p>രണ്ട് ടീമിനും ' + (g.I[0] ? g.I[0].runs : 0) + ' റൺസ്.</p>';
  else if (res.w) h += '<h2>🏆 ' + TN[res.w] + ' ജയിച്ചു!</h2><p>' + (res.by === 'wk' ? res.n + ' വിക്കറ്റിന്' : res.n + ' റൺസിന്') + (myT === res.w ? ' · അഭിനന്ദനങ്ങൾ! 🎉' : '') + '</p>';
  else h += '<h2>മാച്ച് കഴിഞ്ഞു</h2>';
  h += '</div>' + (g.I ? cardHtml(g, 0) + cardHtml(g, 1) : '');
  if (S.solo) h += '<button class="btn gold" data-act="soloAgain">▶ വീണ്ടും കളിക്കുക</button>';
  else if (admin) h += '<button class="btn gold" data-act="reset">▶ അടുത്ത മാച്ച് (ലോബിയിലേക്ക്)</button>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ അടുത്ത മാച്ച് തുടങ്ങുമ്പോൾ ഇവിടെ കാണാം.</div>';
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
// ------------------------------------------------------------ events
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act;
  if (a === 'create') createRoom();
  else if (a === 'join') joinRoom();
  else if (a === 'joinSpec') joinRoom(null, true);
  else if (a === 'solo') startSolo();
  else if (a === 'soloAgain') { S.room.status = 'lobby'; S.room.g = null; dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 }); }
  else if (cricketAct(a, b)) return;
  else if (a === 'resumeSolo') resumeSolo();
  else if (a === 'rejoin') { var s = LS.get('zcq2_session'); if (s) connect(s.code, s.pid, s.name, s.tok, false, s.ph); }
  else if (a === 'forget') { LS.del('zcq2_session'); render(); }
  else if (a === 'leave') { if (S.room && S.room.status === 'racing' && !confirm('കളിയിൽ നിന്ന് പുറത്തുപോകണോ?')) return; leave(); }
  else if (a === 'homeSet') { if (T.playable(QS, b.dataset.set)) { S.homeSet = b.dataset.set; LS.set('zcq2_set', S.homeSet); renderHome(); toast(S.homeSet); } }
  else if (a === 'roomSet') dispatch({ type: 'setSet', set: b.dataset.set });
  else if (a === 'role' && b.dataset.id) dispatch({ type: 'role', pid: b.dataset.id, role: b.dataset.r });
  else if (a === 'role') { var lp = $('#lobPh'), ph2 = lp ? E.cleanPh(lp.value) : ''; if (lp && !E.validPh(ph2)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)'); if (ph2) LS.set('zrr_phone', ph2); dispatch({ type: 'role', role: b.dataset.r, ph: ph2 || undefined }); }
  else if (a === 'kick') { var kp = S.room && S.room.players[b.dataset.id]; if (kp && confirm((kp.name || '') + (kp.ph ? ' (' + kp.ph + ')' : '') + ' — ഈ ആളെ റൂമിൽ നിന്ന് നീക്കണോ?')) dispatch({ type: 'kick', pid: b.dataset.id }); }
  else if (a === 'start') dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
  else if (a === 'reset') { if (S.room && S.room.status === 'racing' && !confirm('ഈ കളി നിർത്തണോ?')) return; dispatch({ type: 'reset' }); }
  else if (a === 'skip') { if (S.room && S.room.g && confirm('ഈ ഘട്ടം ഒഴിവാക്കണോ? (പന്ത് ആണെങ്കിൽ റൺ ഇല്ലാത്ത ഡോട്ട് ബോൾ ആകും)')) dispatch({ type: 'skip', phase: S.room.g.phase }); }
  else if (a === 'qMic') toggleMic('q');
  else if (a === 'aMic') toggleMic('a');
  else if (a === 'addqRace') openRaceEditor();
  else if (a === 'sheetClose') closeSheet();
  else if (a === 'claimRoom') { S.claimFailed = false; if (S.room && S.room.status !== 'lobby' && !confirm('ഈ റൂം ഏറ്റെടുക്കണോ?')) return; claimRoom(); }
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
  else if (a === 'copyLink') copy(baseUrl() + '?room=' + S.room.code);
  else if (a === 'copyPage') copy(baseUrl());
  else if (a === 'myLink') { var u = rejoinUrl(); if (u) copy(u, 'നിങ്ങളുടെ സ്വന്തം റീജോയിൻ ലിങ്ക് കോപ്പി ചെയ്തു. ആർക്കും അയക്കരുത്'); }
});
document.addEventListener('submit', function (ev) { if (ev.target && ev.target.id === 'ansForm') { ev.preventDefault(); submitAnswer(); } });
document.addEventListener('input', function (ev) { if (!ev.target || !S.t) return; if (ev.target.id === 'ansIn') S.t.typed = ev.target.value; else if (ev.target.id === 'qIn') S.t.qtyped = ev.target.value; });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target && ev.target.id === 'qIn') { ev.preventDefault(); var a = $('#ansIn'); if (a) a.focus(); } }); // Enter in the question box: on to the answer box
document.addEventListener('change', function (ev) { if (ev.target && /^(selSt|selNs|selNext)$/.test(ev.target.id)) { S.sel = S.sel || {}; S.sel[ev.target.id] = ev.target.value; } });
document.getElementById('sheet').addEventListener('click', function (ev) { if (ev.target.id === 'sheet') closeSheet(); });
function copy(t, msg) {
  var done = function () { toast(msg || 'ലിങ്ക് കോപ്പി ചെയ്തു', true); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { prompt('കോപ്പി ചെയ്യുക', t); }); else prompt('കോപ്പി ചെയ്യുക', t);
}

// ------------------------------------------------------------ boot
function boot() {
  S.tick = setInterval(tick, 250);
  watchCustom();
  if (db) { // the same checks as the rally (rules published? old super admin PIN on this phone?)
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
    else { var ses = LS.get('zcq2_session'); if (ses && ses.code && !ses.left) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
    setTimeout(cleanupOld, 4000);
  }
}
try { boot(); window.zcqBooted = true; var zf = document.getElementById('zfail'); if (zf) zf.hidden = true; } catch (e) { try { console.error(e); } catch (x) {} if (window.zcqFail) window.zcqFail(e); }
})();
