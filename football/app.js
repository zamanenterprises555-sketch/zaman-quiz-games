/* Zaman Football Quiz v2 - UI, rooms (Firebase RTDB: footballRooms/, the football path, marked gm: 'fq2'; room chat footballChat/), Solo with computer team mates.
 * Match rules in fengine.js (window.FQ): computer toss, every member of the team with the ball types the answer to his OWN question
 * within 1 minute (no options), all right = GOAL, one wrong = the ball goes to the other team; 20 minutes, half time at 10:00 (set change), penalties.
 * Typed answers: ./fanswer.js (ZFootballAnswer: a copy of the Cricket lenient checker, runs the normal ../treasure/answer.js ZAnswer first).
 * SHARED WITH REPAIR RALLY, CRICKET AND TREASURE HUNT (one question store, both ways): the same question sets (../rally/questions.js + approved
 * custom sets in rallyQ/, images rallyImg/, slots rallySlot/, pending rallyPend/), the same super admin PIN (rallyAdmin/, rallyProof/),
 * sub-admins (rallyAd/, rallyAdI/, rallySProof/) and question makers (rallyMk/ ...). The admin / question code between the "shared"
 * markers is copied from rally/app.js by tools/build_football.py. This file is BUILT: edit football/src/. */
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
var ROOMS = 'footballRooms/', CHAT = 'footballChat/', PF = 'f'; // admin proofs for a room: rallyProof/f{CODE}, rallySProof/f{CODE}
var APP_V = '2.4.0';
var E = window.Engine, T = window.FQ, BASE_QS = (typeof questionSets !== 'undefined') ? questionSets : {}, QS = BASE_QS;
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
  homeSet: null, pend: null, slots: null, makers: null, mkInfo: null, won: null, rulesOld: false, mkTab: '', rules42: false, admins: null, tryAt: {}, t: null, bot: {}, panelKey: '', chat: [], chatUnread: 0, chatOpen: false };
window.ZFQ = { S: S, T: T, E: E, V: APP_V, qs: function () { return QS; }, dispatch: function (a, s) { return dispatch(a, s); }, render: function () { render(); } };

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
function rejoinUrl() { var s = LS.get('zfq2_session'); if (!s || !s.tok || S.solo) return ''; return baseUrl() + '?r=' + s.code + '&p=' + s.pid + '&k=' + s.tok; }
function setShort(name) { var t = E.setType(name); return t && t.key === 'OPTIONAL QUESTIONS' ? 'സെറ്റ് ' + E.setNumber(name) : name; }
function secTxt(ms) { if (typeof ms !== 'number') return '—'; if (ms < 0) return 'ഒഴിവാക്കി'; var s = ms / 1000; return s >= 60 ? Math.floor(s / 60) + ' മി ' + Math.round(s % 60) + ' സെ' : s.toFixed(1) + ' സെ'; }
function firstPlayable() { var l = E.listSets(QS); for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].sets.length; j++) if (T.playable(QS, l[i].sets[j].name)) return l[i].sets[j].name; return null; }
function homeSel() { if (!S.homeSet) S.homeSet = LS.get('zfq2_set', null); if (!S.homeSet || !T.playable(QS, S.homeSet)) S.homeSet = firstPlayable(); }
// the rally's score cards / standing are rally things: open the rally for them
function openStanding() { location.href = '../rally/'; }
function loadCards() { location.href = '../rally/'; }
function renderStanding() {} function renderCards() {}

// ======================= shared with Repair Rally (copied from rally/app.js by tools/build_football.py) =======================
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
function dropWon() { if (!S.won) return; var ses = LS.get('zfq2_session'); if (ses) { ses.left = true; LS.set('zfq2_session', ses); } S.won = null; if (S.ref && !S.room) disconnect(true); }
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
function maybeMigrate() { return; // Football: never changes existing questions (the rally gives old questions their slots)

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
var LJCFG = { eng: T, run: 'playing', // v2.5.0
  inGame: function (r, id) { var g = r.g; return !!g && (g.ta.indexOf(id) >= 0 || g.tb.indexOf(id) >= 0); },
  full: function (r) { var g = r.g; return g.ta.length >= T.MAX_TEAM && g.tb.length >= T.MAX_TEAM; },
  admitBtns: function (r, id) { var g = r.g, sug = g.ta.length <= g.tb.length ? 'a' : 'b'; return ['a', 'b'].map(function (t) { return '<button class="btn ' + (t === sug ? 'gold' : 'sec') + ' sm" data-act="ljAdmit" data-id="' + esc(id) + '" data-t="' + t + '"' + (T.team(g, t).length >= T.MAX_TEAM ? ' disabled' : '') + '>→ ' + TN[t] + (t === sug ? ' ⭐' : '') + '</button>'; }).join(''); },
  admitNote: '⭐ = ആളെണ്ണം കുറഞ്ഞ ടീം (നിർദ്ദേശം). ചേർന്നയാൾ ആ ടീമിന്റെ അടുത്ത ആക്രമണം മുതൽ കളിക്കും; ഇപ്പോൾ നടക്കുന്ന ആക്രമണത്തിന്റെ നടുവിൽ ഇല്ല.',
  whereTxt: 'ആളെണ്ണം കുറഞ്ഞ ടീമിൽ (അഡ്മിന് മാറ്റാം), അടുത്ത ആക്രമണം മുതൽ കളിക്കാം',
  apOnTxt: 'നിങ്ങൾ ഒരു ടീമിൽ സാധാരണ കളിക്കാരനായി കളിക്കും (ടീം മാറ്റാൻ നിങ്ങളുടെ പേരിന് നേരെയുള്ള ബട്ടൺ).' };
// ------------------------------------------------------------ pictures (objects only: ball, goal, coin, trophy, field; no living beings)
function ballSvg(w) { return '<svg viewBox="0 0 32 32" width="' + (w || 18) + '" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#fff" stroke="#263238" stroke-width="1.5"/><path d="M16 9 L22 13 L20 20 L12 20 L10 13Z" fill="#263238"/><path d="M16 9 V3 M22 13 L28 11 M20 20 L24 26 M12 20 L8 26 M10 13 L4 11" stroke="#263238" stroke-width="1.3"/></svg>'; }
function goalSvg(w) { return '<svg viewBox="0 0 64 40" width="' + (w || 60) + '" aria-hidden="true"><rect x="4" y="4" width="56" height="34" fill="none" stroke="#fff" stroke-width="3"/><path d="M4 12 H60 M4 20 H60 M4 28 H60 M14 4 V38 M24 4 V38 M34 4 V38 M44 4 V38 M54 4 V38" stroke="rgba(255,255,255,.45)" stroke-width="1"/></svg>'; }
function coinSvg(w, t) { return '<svg viewBox="0 0 48 48" width="' + (w || 40) + '" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#ffca28" stroke="#b28704" stroke-width="3"/><circle cx="24" cy="24" r="15" fill="none" stroke="#b28704" stroke-width="1.5"/><text x="24" y="30" text-anchor="middle" font-size="16" font-weight="800" fill="#7a5b00" font-family="sans-serif">' + (t === 'b' ? 'B' : 'A') + '</text></svg>'; }
function trophySvg(w) { return '<svg viewBox="0 0 64 64" width="' + (w || 80) + '" aria-hidden="true"><path d="M18 6 H46 V22 Q46 38 32 40 Q18 38 18 22Z" fill="#ffca28" stroke="#b28704" stroke-width="2"/><path d="M18 12 H8 Q8 26 20 28 M46 12 H56 Q56 26 44 28" fill="none" stroke="#ffca28" stroke-width="4"/><rect x="28" y="40" width="8" height="10" fill="#ffb300"/><rect x="18" y="50" width="28" height="8" rx="2" fill="#6d4c41"/></svg>'; }
function fieldSvg(pos, goal) { // the ball moves towards the goal of the team without the ball (A attacks right, B attacks left)
  var x = pos === 'a' ? (goal ? 288 : 210) : pos === 'b' ? (goal ? 32 : 110) : 160;
  return '<svg class="field" viewBox="0 0 320 120" aria-hidden="true"><rect x="0" y="0" width="320" height="120" rx="10" fill="#1b7a3d"/><path d="M0 0 H40 V120 H0Z M80 0 H120 V120 H80Z M160 0 H200 V120 H160Z M240 0 H280 V120 H240Z" fill="rgba(255,255,255,.05)"/>' +
    '<rect x="6" y="6" width="308" height="108" fill="none" stroke="#e8f5e9" stroke-width="2"/><line x1="160" y1="6" x2="160" y2="114" stroke="#e8f5e9" stroke-width="2"/><circle cx="160" cy="60" r="18" fill="none" stroke="#e8f5e9" stroke-width="2"/>' +
    '<rect x="6" y="38" width="22" height="44" fill="none" stroke="#e8f5e9" stroke-width="2"/><rect x="292" y="38" width="22" height="44" fill="none" stroke="#e8f5e9" stroke-width="2"/>' +
    '<rect x="0" y="48" width="6" height="24" fill="#42a5f5"/><rect x="314" y="48" width="6" height="24" fill="#ffa726"/>' +
    '<g class="fball" style="transform:translate(' + x + 'px,60px)"><circle r="8" fill="#fff" stroke="#263238" stroke-width="1.5"/><path d="M0 -4 L4 -1 L2.5 4 L-2.5 4 L-4 -1Z" fill="#263238"/></g></svg>';
}
var TN = { a: 'ടീം A', b: 'ടീം B' }, TC = { a: '🔵', b: '🟠' };
function clockTxt(g, now) { var c = T.clock(g, now), lim = g.half === 2 ? T.GAME_MS : T.HALF_MS; return c > lim ? T.mmss(lim) + ' +' + T.mmss(c - lim) : T.mmss(c); }

// ------------------------------------------------------------ render
function show(id) { ['home', 'editor', 'lobby', 'game', 'result'].forEach(function (x) { $('#' + x).hidden = x !== id; }); }
function render() { try { render0(); } catch (e) { try { console.error(e); } catch (x) {} if (window.zfqFail) window.zfqFail(e); } } // a failed draw shows the Malayalam message, never a blank page
function render0() {
  document.body.classList.toggle('inroom', !!S.room);
  renderTop();
  var r = S.room;
  if (!r) {
    var pages = { editor: renderEditor, makers: renderMakers, admins: renderAdmins, approve: renderApprove, qs: renderQs, maker: renderMaker };
    if (pages[S.view]) { show('editor'); pages[S.view](); } else { show('home'); renderHome(); }
    renderChat(false);
    return;
  }
  if ($('#editor').innerHTML) $('#editor').innerHTML = '';
  if (r.status === 'lobby') { show('lobby'); renderLobby(); }
  else if (r.status === 'playing') { show('game'); renderGame(); }
  else { show('result'); renderResult(); }
  renderChat(true);
}
function renderTop() {
  var r = S.room, h = '';
  if (r && !S.solo) h += '<span class="chip gold">' + esc(r.code) + '</span><button class="chip chatchip" id="chatBtn" data-act="chatToggle" aria-label="ചാറ്റ്">💬<b id="chatBadge" class="badge" hidden>0</b></button>';
  if (r && S.solo) h += '<span class="chip green">സോളോ</span>';
  if (isAdmPhone()) h += '<span class="chip gold" title="സൂപ്പർ അഡ്മിൻ">👑</span>'; else if (isSub()) h += '<span class="chip gold" title="അഡ്മിൻ">🛡️</span>';
  $('#topRight').innerHTML = h;
}
function setPicker(selected, canPick, act, g) { // the SAME sets as Repair Rally (same names, same "playable" rule); in a match: how many NEW questions are left
  return E.listSets(QS).filter(function (grp) { return grp.type.key === 'OPTIONAL QUESTIONS' || grp.sets.length; }).map(function (grp) {
    var h = '<div class="setgrp"><div class="setgrp-h">' + esc(grp.type.ml) + '</div>';
    h += grp.sets.filter(function (s) { return T.playable(QS, s.name); }).map(function (s) {
      var n = T.pool(QS, s.name).length, left = g ? T.pool(QS, s.name).filter(function (x) { return g.used.indexOf(x) < 0; }).length : n;
      return '<button class="setbtn' + (s.name === selected ? ' sel' : '') + '"' + (canPick ? ' data-act="' + act + '" data-set="' + esc(s.name) + '"' : ' disabled') + '>' + (s.name === selected ? '✓ ' : '') + esc(s.name) + ' <small>(' + (g ? 'പുതിയത് ' + left + ' / ' : '') + n + ' ചോദ്യം)</small></button>';
    }).join('');
    h += grp.sets.filter(function (s) { return !T.playable(QS, s.name); }).map(function (s) { return '<div class="soon">' + esc(s.name) + ' · ഉടൻ വരുന്നു (' + Math.min(s.count, E.SET_SIZE) + '/' + E.SET_SIZE + ')</div>'; }).join('');
    if (!grp.sets.length) h += '<div class="soon">ഉടൻ വരുന്നു</div>';
    return h + '</div>';
  }).join('');
}
function rulesHtml(open) {
  return '<details class="card rules"' + (open ? ' open' : '') + '><summary><b>⚽ കളിക്കുന്ന വിധം</b></summary><ul>' +
    '<li>👥 <b>ടീം A</b>, <b>ടീം B</b>. ഓരോ ടീമിലും 1 മുതൽ 11 പേർ വരെ. അഡ്മിൻ കളിക്കില്ല, കളി നിയന്ത്രിക്കും. റൂമിലുള്ള എല്ലാവർക്കും കളി തത്സമയം കാണാം.</li>' +
    '<li>🪙 <b>ടോസ്</b>: കമ്പ്യൂട്ടർ ടോസ് ഇട്ട് ബോൾ ഒരു ടീമിന് കൊടുക്കും.</li>' +
    '<li>⌨️ ബോൾ കിട്ടിയ ടീമിലെ <b>ഓരോരുത്തർക്കും വേറെ വേറെ ചോദ്യം</b>. എല്ലാവരും ഒരേ സമയം സ്വന്തം ഫോണിൽ <b>ഒരു മിനിറ്റിനുള്ളിൽ</b> ഉത്തരം ടൈപ്പ് ചെയ്യണം. ഒറ്റ അവസരം.</li>' +
    '<li>⚽ <b>ഷോട്ട്</b>: ടീമിലെ <b>എല്ലാവരും ശരിയാക്കിയാൽ</b> എതിർ ടീമിന്റെ ഗോളിലേക്ക് ഷോട്ട്. <b>അവസാനം ശരിയായ ഉത്തരം പറഞ്ഞ ആൾ</b> ആണ് ഷോട്ട് അടിക്കുന്നത്.</li>' +
    '<li>🧤 <b>സേവ്</b>: എതിർ ടീമിന് 5 സെക്കൻഡിനുള്ളിൽ <b>സേവ്</b> അമർത്താം. ആദ്യം അമർത്തുന്ന ആൾക്ക് ഒരു ചോദ്യം കിട്ടും. ശരിയായ ഉത്തരം പറഞ്ഞാൽ സേവ്.</li>' +
    '<li>🥅 5 സെക്കൻഡിനുള്ളിൽ ആരും സേവ് അമർത്തിയില്ലെങ്കിലും, സേവ് ചെയ്യാൻ ശ്രമിച്ച ആൾ തെറ്റിച്ചാലും (അല്ലെങ്കിൽ ഒരു മിനിറ്റിനുള്ളിൽ ഉത്തരം പറഞ്ഞില്ലെങ്കിലും) <b>ഗോൾ</b>. ആ ഗോൾ ഷോട്ട് അടിച്ച ആൾക്കാണ്.</li>' +
    '<li>↩️ സ്വന്തം ടീമിന്റെ ഊഴത്തിൽ <b>ഒരാൾ തെറ്റിച്ചാൽ</b> മറു ടീമിന് <b>1 ഗോൾ</b>. അത് തെറ്റിച്ച ആളുടെ <b>സെൽഫ് ഗോൾ</b> ആണ്. ഏറ്റവും കൂടുതൽ സെൽഫ് ഗോൾ അടിച്ച ആൾക്ക് അവസാനം <b>Fool of The Game</b> അവാർഡ്.</li>' +
    '<li>⏳ ഒരു മിനിറ്റിനുള്ളിൽ ഒരു ടീം എല്ലാ ഉത്തരങ്ങളും പൂർത്തിയാക്കിയില്ലെങ്കിൽ എതിർ ടീമിന് <b>Shoot</b> ബട്ടൺ കാണാം. 3 സെക്കൻഡിനുള്ളിൽ ആദ്യം അമർത്തുന്ന ആൾക്ക് ഗോൾ. ആരും അമർത്തിയില്ലെങ്കിൽ ഗോൾ ഇല്ല.</li>' +
    '<li>🔁 ഗോൾ ആയാലും സേവ് ആയാലും, ഒരു ടീമിന്റെ അവസരം കഴിഞ്ഞാൽ അടുത്തത് <b>മറു ടീം</b> ആണ് ഉത്തരം പറയുന്നത്.</li>' +
    '<li>⏱️ കളി <b>20 മിനിറ്റ്</b> (ഉത്തരം ടൈപ്പ് ചെയ്യുന്ന സമയവും ഇതിൽ പെടും). <b>10 മിനിറ്റ് ആകുമ്പോൾ ഹാഫ് ടൈം</b> (നടക്കുന്ന അവസരം തീരുന്നത് വരെ കാത്തിരിക്കും). ഹാഫ് ടൈമിൽ അഡ്മിന് ചോദ്യ സെറ്റ് മാറ്റാം. രണ്ടാം പകുതിയിൽ ആദ്യം ബോൾ, ആദ്യ പകുതിയിൽ ആദ്യം ബോൾ കിട്ടാത്ത ടീമിന്. 20 മിനിറ്റ് ആകുമ്പോൾ നടക്കുന്ന ആക്രമണം കഴിഞ്ഞാൽ കളി തീരും.</li>' +
    '<li>📝 സെറ്റിലെ ചോദ്യങ്ങൾ മാറിമാറി വരും. <b>ഒരിക്കൽ വന്ന ചോദ്യം ഈ കളിയിൽ വീണ്ടും വരില്ല</b>. പുതിയ ചോദ്യം തീർന്നാൽ ക്ലോക്ക് നിൽക്കും, അഡ്മിൻ സെറ്റ് മാറ്റണം.</li>' +
    '<li>✍️ <b>ഉത്തരത്തിന്റെ ആശയം ശരിയായാൽ മതി; നമ്പറുകൾ കൃത്യമാകണം</b>. എല്ലാ വാക്കും അതേപടി വേണ്ട, ചെറിയ അക്ഷരത്തെറ്റുകളും മലയാളം ചിഹ്നങ്ങളിലെ (ി ീ ു ൂ ് ം) ചെറിയ തെറ്റുകളും പ്രശ്നമല്ല. തെറ്റായ ഓപ്ഷന്റെ ആശയം പറഞ്ഞാൽ തെറ്റാണ്.</li>' +
    '<li>📋 ഓരോ ആക്രമണത്തിനും ശേഷം ടീമിലെ <b>ആരൊക്കെ ശരിയാക്കി (✅), ആരൊക്കെ തെറ്റിച്ചു (❌)</b> എന്ന് എല്ലാവർക്കും കാണാം: ടൈപ്പ് ചെയ്ത ഉത്തരവും ശരിയുത്തരവും സഹിതം. ഒരാൾ തെറ്റിച്ചാൽ ആക്രമണം അപ്പോൾ തന്നെ തീരും; അതുവരെ ഉത്തരം കൊടുക്കാത്തവർക്ക് «ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു» എന്ന് കാണിക്കും. ഈ ഫലം കാണിക്കുന്ന 5 സെക്കൻഡും കളി സമയത്തിൽ പെടും.</li>' +
    '<li>🎯 20 മിനിറ്റ് കഴിഞ്ഞ് സമനിലയാണെങ്കിൽ <b>പെനാൽറ്റി ഷൂട്ടൗട്ട്</b>: ഓരോ ടീമിനും 5 കിക്ക്. ഓരോ കിക്കിനും ടീമിലെ ഒരാൾക്ക് (ഊഴമനുസരിച്ച്) ഒരു ചോദ്യം, ഒരു മിനിറ്റിനുള്ളിൽ ഉത്തരം ടൈപ്പ് ചെയ്യണം. ശരി = ഗോൾ. 5 കിക്ക് കഴിഞ്ഞും തുല്യമാണെങ്കിൽ ഓരോ ജോടി കിക്ക് വീതം (സഡൻ ഡെത്ത്).</li>' +
    '<li>📚 ചോദ്യങ്ങൾ റിപ്പയർ റാലിയിലെ അതേ ചോദ്യങ്ങൾ. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും ക്രിക്കറ്റിലും ട്രഷർ ഹണ്ടിലും വരും.</li>' +
    '<li>🎮 <b>അഡ്മിനും കളിക്കാം</b>: ലോബിയിൽ അഡ്മിൻ «🎮 ഞാനും കളിക്കുന്നു» ഓൺ ആക്കിയാൽ സാധാരണ കളിക്കാരനെപ്പോലെ കളിക്കും, അഡ്മിൻ നിയന്ത്രണങ്ങളും ഉണ്ടാകും. സാധാരണ ഓഫ്. കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല. അഡ്മിന് സ്വന്തം ചോദ്യമോ ഉത്തരമോ മുൻകൂട്ടി കാണില്ല.</li><li>🙋 <b>കളി തുടങ്ങിയ ശേഷവും ചേരാം</b>: റൂം കോഡ് നൽകി ചേരുക, അല്ലെങ്കിൽ കാണുന്നവർ «🙋 കളിയിൽ ചേരണം» അമർത്തുക. അഡ്മിൻ അനുവദിക്കണം (അഡ്മിന് നീക്കാനും പറ്റും). ആളെണ്ണം കുറഞ്ഞ ടീമിൽ ചേരും (അഡ്മിന് മാറ്റാം), അടുത്ത ആക്രമണം മുതൽ കളിക്കും; ആക്രമണത്തിന്റെ നടുവിൽ ഇല്ല. എല്ലാവർക്കും «പേര് കളിയിൽ ചേർന്നു» എന്ന് കാണിക്കും.</li></ul></details>';
}
function academyBtn() { return '<a class="btn gold academy" href="' + ACADEMY + '" target="_blank" rel="noopener">🎓 Zaman Smartphone Repair Academy-യിൽ ചേരൂ</a>'; }
function renderHome() {
  var ses = LS.get('zfq2_session'), solo = LS.get('zfq2_solo'), name = LS.get('zrr_name', ''), phone = LS.get('zrr_phone', '');
  var pre = (new URLSearchParams(location.search)).get('room') || '';
  homeSel();
  var keepName = $('#nameIn') ? $('#nameIn').value : null, keepPh = $('#phoneIn') ? $('#phoneIn').value : null, ns = LS.get('zfq2_size', 2);
  var h = '<div class="hero"><div class="heroCar fqhero">' + goalSvg(56) + ballSvg(30) + '</div><h1>ZAMAN <span>FOOTBALL QUIZ</span></h1><p>എല്ലാവരും ശരിയാക്കിയാൽ ഷോട്ട് ⚽ · എതിർ ടീം എല്ലാം ശരിയാക്കിയാൽ 🧤 സേവ് + തിരിച്ചടി · ആരെങ്കിലും തെറ്റിച്ചാൽ എതിർ ടീമിന് ഗോൾ 🥅</p></div>';
  var mks = mkSes();
  h += '<div class="card addq"><h3>📝 ചോദ്യം ചേർക്കുക</h3><p class="mut">റിപ്പയർ റാലിയിലെ അതേ ചോദ്യ ശേഖരം. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും ക്രിക്കറ്റിലും ട്രഷർ ഹണ്ടിലും വരും. ' + (isAdmPhone() ? '👑 ഈ ഫോണിൽ സൂപ്പർ അഡ്മിൻ തുറന്നിട്ടുണ്ട്.' : isSub() ? '🛡️ ' + esc(saSes().n) + ': അഡ്മിൻ.' : mks ? '✍️ ' + esc(mks.n) + ': ചോദ്യം ഉണ്ടാക്കുന്ന ആൾ.' : 'അൻവർ തന്ന ഫോൺ + PIN വേണം.') + '</p>' + customProgress(true) +
    (mks && !isRoomAdmPhone() ? '<button class="btn gold" data-act="view" data-v="maker">✍️ എന്റെ ചോദ്യങ്ങൾ</button>' : '<button class="btn gold" data-act="editor">' + (isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ' : isSub() ? '🛡️ അഡ്മിൻ മെനു' : '📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ') + '</button>') + '</div>';
  if (ses && ses.code && !ses.left && db) h += '<div class="card rejoin"><b>🔁 നിങ്ങളുടെ റൂം: ' + esc(ses.code) + '</b><button class="btn" data-act="rejoin">തിരികെ കളിയിലേക്ക്</button><button class="btn sec sm" data-act="forget" style="margin-top:8px">മറക്കുക</button></div>';
  if (solo && solo.status === 'playing') h += '<div class="card rejoin"><b>🔁 സോളോ മാച്ച് പാതിയിലാണ്</b><button class="btn" data-act="resumeSolo">സോളോ തുടരുക</button></div>';
  h += '<div class="card joinf"><label class="lbl">നിങ്ങളുടെ പേര്</label><input id="nameIn" maxlength="20" placeholder="ഉദാ: അൻവർ" value="' + esc(name) + '">' +
    '<label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="phoneIn" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" placeholder="ഉദാ: 98xxxxxxxx" value="' + esc(phone) + '">' +
    '<p class="small">റൂമിൽ കളിക്കാൻ പേരും നമ്പറും വേണം (OTP ഇല്ല). നമ്പർ അഡ്മിന് മാത്രം കാണാം.' + (isRoomAdmPhone() ? ' 🛡️ അഡ്മിന് നമ്പർ വേണ്ട (അഡ്മിൻ കളിക്കില്ല).' : '') + '</p>' +
    '<button class="btn" data-act="create">⚽ പുതിയ റൂം ഉണ്ടാക്കുക</button>' +
    '<div class="or">അല്ലെങ്കിൽ</div><label class="lbl">റൂം കോഡ്</label><div class="row"><input id="codeIn" maxlength="6" placeholder="ABC123" value="' + esc(pre) + '" style="text-transform:uppercase"><button class="btn blue" data-act="join" style="margin:0;flex:none;width:auto">ജോയിൻ</button></div>' +
    '<button class="btn sec sm" data-act="joinSpec" style="margin-top:8px">👀 കാണിയായി മാത്രം ജോയിൻ</button></div>';
  h += '<div class="card"><h3>🎮 സോളോ (കമ്പ്യൂട്ടർ ടീമിനെതിരെ)</h3><p class="mut">നിങ്ങൾ ടീം A-യിൽ. കമ്പ്യൂട്ടർ കളിക്കാരും ഇതേ നിയമത്തിൽ ഉത്തരം കൊടുക്കും. നിങ്ങളാണ് അഡ്മിൻ: ഹാഫ് ടൈമിൽ സെറ്റ് മാറ്റാം.</p>' +
    '<label class="lbl">ഓരോ ടീമിലും കളിക്കാർ (1–5)</label><select id="soloSize">' + [1, 2, 3, 4, 5].map(function (i) { return '<option value="' + i + '"' + (i === ns ? ' selected' : '') + '>' + i + (i > 1 ? ' (നിങ്ങൾ + ' + (i - 1) + ' കമ്പ്യൂട്ടർ സഹതാരം)' : ' (നിങ്ങൾ മാത്രം)') + '</option>'; }).join('') + '</select>' +
    '<label class="lbl">ചോദ്യ സെറ്റ് (റിപ്പയർ റാലിയിലെ അതേ സെറ്റുകൾ)</label>' + setPicker(S.homeSet, true, 'homeSet') + '<p class="small">തിരഞ്ഞെടുത്തത്: <b>' + esc(S.homeSet || '—') + '</b></p>' +
    '<button class="btn gold" data-act="solo">⚽ സോളോ മാച്ച് തുടങ്ങുക</button></div>';
  h += rulesHtml(true) + academyBtn() + '<p class="small foot">© Zaman Enterprises, Valanchery · പതിപ്പ് v' + APP_V + '</p>';
  $('#home').innerHTML = h;
  if (keepName !== null && $('#nameIn')) $('#nameIn').value = keepName;
  if (keepPh !== null && $('#phoneIn')) $('#phoneIn').value = keepPh;
}
function teamCard(r, t, admin) {
  var ids = T.teamIds(r, t);
  return '<div class="card team t' + t + '"><h3>' + TC[t] + ' ' + TN[t] + ' (' + ids.length + '/' + T.MAX_TEAM + ')</h3>' + (ids.length ? ids.map(function (id) {
    var p = r.players[id];
    return '<div class="prow"><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + (admin && p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span>' + (p.online ? '' : '<span class="tag">ഓഫ്‌ലൈൻ</span>') +
      (admin ? '<span class="admbtns"><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="' + T.other(t) + '">→ ' + TN[T.other(t)] + '</button><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="s">👀</button><button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button></span>' : '') + '</div>';
  }).join('') : '<p class="mut">ആരുമില്ല. കുറഞ്ഞത് ഒരാൾ വേണം.</p>') + '</div>';
}
function renderLobby() {
  var r = S.room, me = r.players[S.me] || {}, admin = T.isAdmin(r, S.me), A = T.teamIds(r, 'a'), B = T.teamIds(r, 'b');
  var specs = Object.keys(r.players).filter(function (id) { return r.players[id].role === 's' && id !== r.adm; }), link = baseUrl() + '?room=' + r.code, ready = A.length && B.length;
  var h = '<div class="card center"><div class="mut">റൂം കോഡ്</div><div class="code">' + esc(r.code) + '</div>' +
    '<div class="row"><button class="btn sec sm" data-act="copyLink">🔗 ലിങ്ക് കോപ്പി</button><a class="btn sec sm" href="https://wa.me/?text=' + encodeURIComponent('Zaman Football Quiz-ൽ എന്നോടൊപ്പം കളിക്കൂ! റൂം കോഡ്: ' + r.code + ' ' + link) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
    '<button class="btn sec sm" data-act="myLink" style="margin-top:8px">🔑 എന്റെ റീജോയിൻ ലിങ്ക്</button></div>';
  h += teamCard(r, 'a', admin) + teamCard(r, 'b', admin);
  if (r.adm) h += '<div class="card"><div class="prow"><span class="pn">🛡️ ' + esc(nm(r.adm)) + (r.adm === S.me ? ' (ഞാൻ)' : '') + '</span>' + (r.ap ? '<span class="tag gold">അഡ്മിൻ · 🎮 കളിക്കുന്നു</span>' : '<span class="tag gold">അഡ്മിൻ · കളിക്കില്ല</span>') + '</div></div>';
  if (specs.length) h += '<div class="card"><h3>👀 കാണികൾ (' + specs.length + ')</h3>' + specs.map(function (id) { var p = r.players[id]; return '<div class="prow"><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + (admin && p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span>' + (admin ? '<span class="admbtns"><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="a">→ A</button><button class="btn sec sm" data-act="role" data-id="' + esc(id) + '" data-r="b">→ B</button><button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button></span>' : '') + '</div>'; }).join('') + '</div>';
  if (!admin && S.me !== r.adm) h += '<div class="card myteam"><h3>എന്റെ ടീം</h3>' + (E.validPh(me.ph) ? '' : '<label class="lbl">കളിക്കാൻ മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="lobPh" type="tel" inputmode="numeric" maxlength="14" value="' + esc(LS.get('zrr_phone', '')) + '">') +
    '<div class="row3">' + ['a', 'b'].map(function (t) { return '<button class="btn' + (me.role === t ? ' gold' : ' sec') + '" data-act="role" data-r="' + t + '">' + (me.role === t ? '✓ ' : '') + TN[t] + '</button>'; }).join('') + '<button class="btn' + (me.role === 's' ? ' gold' : ' sec') + '" data-act="role" data-r="s">👀 കാണി</button></div></div>';
  h += apHtml(r); // v2.5.0
  h += '<div class="card"><h3>ചോദ്യ സെറ്റ്</h3>' + (admin ? '' : '<p class="small">അഡ്മിൻ തിരഞ്ഞെടുക്കും.</p>') + setPicker(r.set, admin, 'roomSet') + '</div>';
  if (admin) h += '<div class="card admnote"><p>🛡️ <b>നിങ്ങൾ അഡ്മിൻ. ' + (r.ap ? 'നിങ്ങളും കളിക്കുന്നു 🎮' : 'നിങ്ങൾ കളിക്കില്ല') + '.</b> കളിക്കാരെ ടീമിലേക്ക് മാറ്റാം, വേണ്ടാത്തവരെ നീക്കാം. ഹാഫ് ടൈമിൽ സെറ്റ് മാറ്റാം.</p></div>' +
    (isAdmPhone() ? '<button class="btn sec" data-act="addqRace">➕ ചോദ്യം ചേർക്കുക</button>' : '') +
    '<button class="btn gold" data-act="start"' + (ready ? '' : ' disabled') + '>🪙 ടോസ് ഇട്ട് മാച്ച് തുടങ്ങുക</button>' + (ready ? '' : '<p class="small center">രണ്ട് ടീമിലും കുറഞ്ഞത് ഒരാൾ വേണം</p>');
  else if (!r.adm) h += '<div class="card wait">🛡️ അഡ്മിൻ ഇതുവരെ റൂമിൽ ഇല്ല. അഡ്മിൻ ജോയിൻ ചെയ്താലേ കളി തുടങ്ങൂ.' + (canClaim(r) ? '<button class="btn" data-act="claimRoom">🛡️ ഞാൻ അഡ്മിൻ</button>' : '') + '</div>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ (' + esc(nm(r.adm)) + ') മാച്ച് തുടങ്ങാൻ കാത്തിരിക്കുന്നു…' + (isAdmPhone() && canClaim(r) ? '<button class="btn sec sm" data-act="claimRoom" style="margin-top:8px">👑 ഈ റൂം ഞാൻ ഏറ്റെടുക്കാം</button>' : '') + '</div>';
  h += rulesHtml() + '<button class="btn sec" data-act="leave">റൂം വിടുക</button>';
  $('#lobby').innerHTML = h;
}
// ------------------------------------------------------------ scoreboard + field (everyone)
function penDots(g, t) { var P = g.pen, a = P[t], n = Math.max(T.PENS, a.length); var h = ''; for (var i = 0; i < n; i++) h += '<i class="pd ' + (i < a.length ? (a[i] ? 'g' : 'x') : '') + '">' + (i < a.length ? (a[i] ? '⚽' : '✕') : '') + '</i>'; return h; }
// v2.4.0: shots, saves and self-goals
function modeTxt(g) {
  if (!g || g.pen) return '';
  var c = g.cur;
  if (g.phase === 'q' && c) {
    if (c.st === 'shot') return '⚽ ' + esc(nm(c.shooter)) + ' ഷോട്ട് അടിച്ചു! ' + TN[T.other(c.t)] + ' സേവ് ചെയ്യണം';
    if (c.st === 'save') return '🧤 ' + TN[T.other(c.t)] + ': ' + esc(nm(c.saver)) + ' സേവ് ചെയ്യാൻ ശ്രമിക്കുന്നു';
    if (c.st === 'shoot') return '⏳ സമയം കഴിഞ്ഞു! ' + TN[T.other(c.t)] + '-ന് Shoot അവസരം';
    return '⚽ ' + TN[c.t] + ' ഉത്തരം പറയുന്നു';
  }
  if (g.phase === 'res' && g.last && !g.last.pen && g.last.kind) return logTxt(g.last);
  if ((g.phase === 'q' || g.phase === 'res' || g.phase === 'noq') && g.poss) return '⚽ അടുത്ത ഊഴം: ' + TN[g.poss];
  return '';
}
function scoreHtml(r) {
  var g = r.g, now = serverNow(), half = g.pen ? 'പെനാൽറ്റി ഷൂട്ടൗട്ട്' : g.phase === 'half' ? 'ഹാഫ് ടൈം' : g.half === 2 ? 'രണ്ടാം പകുതി' : 'ഒന്നാം പകുതി';
  var poss = g.phase === 'q' && g.cur ? g.cur.t : g.poss;
  var h = '<div class="card score fscore" id="scoreboard"><div class="sbtop"><span class="sbteam ta">' + TC.a + ' ' + TN.a + (poss === 'a' && !g.pen ? ' ' + ballSvg(14) : '') + '</span><span class="sbruns" id="sbScore">' + g.sc.a + ' – ' + g.sc.b + '</span><span class="sbteam tb">' + (poss === 'b' && !g.pen ? ballSvg(14) + ' ' : '') + TN.b + ' ' + TC.b + '</span></div>' +
    '<div class="sbmeta"><span>' + half + '</span><span class="clockbig">⏱️ <b id="clk">' + clockTxt(g, now) + '</b> / 20:00</span><span class="small">' + esc(setShort(g.set)) + '</span></div>';
  if (g.pen) h += '<div class="pens"><div>' + TN.a + ' ' + penDots(g, 'a') + '</div><div>' + TN.b + ' ' + penDots(g, 'b') + '</div></div>';
  var fp = poss, fg = false;
  if (g.phase === 'q' && g.cur && g.cur.st === 'shoot') fp = T.other(g.cur.t);
  if (g.phase === 'res' && g.last && !g.last.pen) {
    var l = g.last;
    if (l.k === 'goal' && l.by) { fp = l.by; fg = true; }
    else if (l.k === 'shot' || l.k === 'save') fp = l.t;
  }
  h += fieldSvg(fp, fg);
  var mt = modeTxt(g); if (mt) h += '<div class="fmode' + (g.phase === 'q' && g.cur && g.cur.st ? ' sv' : '') + '" id="modeBar">' + mt + '</div>';
  h += '</div>';
  return h;
}
function ansState(g, id) { var a = g.cur && g.cur.ans[id]; return !a ? '<span class="st wait">⏳</span>' : a.ok ? '<span class="st ok">✅</span>' : '<span class="st bad">❌</span>'; }
// who got it right / wrong in the attack (or penalty kick) that just ended: everybody sees it (players, admin, spectators; rooms and Solo)
function resList(l) {
  var ids = Object.keys(l.qs || {}), okN = 0, badN = 0, offN = 0;
  var rows = ids.map(function (id) {
    var q = T.qOf(QS, l.qs[id]), a = l.ans[id], right = q ? String(q.o[q.a]) : '', st, cls, note = '';
    if (!a) { st = '➖'; cls = 'off'; offN++; note = '<div class="rl-note">ഉത്തരം കൊടുക്കും മുൻപേ ആക്രമണം തീർന്നു</div>'; }
    else if (a.t) { st = '⏳'; cls = 'late'; badN++; note = '<div class="rl-note">⏳ സമയം കഴിഞ്ഞു</div>'; }
    else if (a.ok) { st = '✅'; cls = 'ok'; okN++; }
    else { st = '❌'; cls = 'bad'; badN++; }
    return '<div class="rl ' + cls + '"><div class="rl-h"><span class="rl-st">' + st + '</span><b class="rl-n">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + '</b></div>' +
      (q ? '<div class="rl-q">' + esc(q.q) + '</div>' : '') + note +
      (a && !a.t ? '<div class="rl-a">ടൈപ്പ് ചെയ്തത്: <b>' + (a.x ? esc(a.x) : '—') + '</b></div>' : a && a.x ? '<div class="rl-a">ടൈപ്പ് ചെയ്തത്: <b>' + esc(a.x) + '</b></div>' : '') +
      (right ? '<div class="rl-r">ശരിയുത്തരം: <b>' + esc(right) + '</b></div>' : '') + '</div>';
  }).join('');
  return '<div class="card reslist" id="resList"><h3>📋 ' + (l.pen ? 'പെനാൽറ്റി കിക്ക്' : l.saving ? '🧤 ' + TN[l.t] + ': സേവ്' : TN[l.t] + ': ആരൊക്കെ ശരിയാക്കി?') + '</h3><div class="rl-sum">✅ ' + okN + ' ശരി · ❌ ' + badN + ' തെറ്റ് / സമയം' + (offN ? ' · ➖ ' + offN + ' ഉത്തരം കൊടുത്തില്ല' : '') + '</div>' + rows + '</div>';
}
function stepHtml(r) { // what happens now
  var g = r.g, admin = amAdmin(), h = '', now = serverNow();
  if (g.phase === 'toss') {
    return '<div class="card toss center" id="tossCard"><div class="coin flip">' + coinSvg(64, g.tw) + '</div><p>🪙 കമ്പ്യൂട്ടർ ടോസ്</p><h2>' + TC[g.tw] + ' ' + TN[g.tw] + '-ന് ബോൾ!</h2><p class="small">കളി ഉടൻ തുടങ്ങും…</p></div>';
  }
  if (g.phase === 'half') {
    h += '<div class="card center halft" id="halfCard"><h2>⏸️ ഹാഫ് ടൈം</h2><p>' + TN.a + ' <b>' + g.sc.a + '</b> – <b>' + g.sc.b + '</b> ' + TN.b + '</p><p class="small">രണ്ടാം പകുതിയിൽ ആദ്യം ബോൾ: <b>' + TN[T.other(g.first)] + '</b></p></div>';
    if (admin) h += '<div class="card"><h3>📝 സെറ്റ് മാറ്റണോ? (വേണമെങ്കിൽ മാത്രം)</h3>' + setPicker(g.set, true, 'roomSet', g) + '<button class="btn gold big" data-act="resume" id="resumeBtn">▶ രണ്ടാം പകുതി തുടങ്ങുക</button></div>';
    else h += '<div class="card wait">⏳ അഡ്മിൻ രണ്ടാം പകുതി തുടങ്ങാൻ കാത്തിരിക്കുന്നു… (5 മിനിറ്റ് കഴിഞ്ഞാൽ തനിയെ തുടങ്ങും)</div>';
    return h;
  }
  if (g.phase === 'noq') {
    h += '<div class="card warn center" id="noqCard"><h3>📚 ഈ സെറ്റിലെ പുതിയ ചോദ്യങ്ങൾ തീർന്നു</h3><p class="small">ഒരിക്കൽ വന്ന ചോദ്യം വീണ്ടും വരില്ല. ക്ലോക്ക് നിർത്തി വെച്ചിരിക്കുന്നു.</p></div>';
    if (admin) h += '<div class="card"><h3>🛡️ വേറെ സെറ്റ് തിരഞ്ഞെടുക്കൂ</h3>' + setPicker(g.set, true, 'roomSet', g) + '<button class="btn gold big" data-act="resume" id="resumeBtn">▶ കളി തുടരുക</button></div>';
    else h += '<div class="card wait">⏳ അഡ്മിൻ പുതിയ സെറ്റ് തിരഞ്ഞെടുക്കാൻ കാത്തിരിക്കുന്നു…</div>';
    return h;
  }
  if (g.phase === 'res' && g.last) {
    var l = g.last, ids = Object.keys(l.qs || {}), wrong = ids.filter(function (id) { return l.ans[id] && !l.ans[id].ok; });
    var nextTxt = '<p class="small">അടുത്തത് ' + TN[g.poss] + ' ഉത്തരം പറയും</p>';
    if (l.pen) {
      if (l.k === 'goal') h += '<div class="card goalbox center" id="resCard">' + goalSvg(70) + '<h2>⚽ പെനാൽറ്റി ഗോൾ! ' + TN[l.t] + '</h2><p>' + esc(nm(ids[0])) + ' ശരിയാക്കി</p></div>';
      else h += '<div class="card missbox center" id="resCard"><h2>🧤 പെനാൽറ്റി പാഴായി</h2><p>' + wrong.map(function (id) { return esc(nm(id)) + (l.ans[id].t ? ' (സമയം കഴിഞ്ഞു)' : ' തെറ്റിച്ചു'); }).join(', ') + '</p></div>';
    } else if (l.kind === 'save') {
      h += '<div class="card savebox center" id="resCard"><h2>🧤 സേവ്! ' + TN[T.other(l.t)] + '</h2><p>സേവ് ചെയ്തത്: <b>' + esc(nm(l.p)) + '</b></p><p>ഷോട്ട് അടിച്ചത്: ' + esc(nm(l.shooter)) + '</p>' + nextTxt + '</div>';
    } else if (l.kind === 'pass') {
      h += '<div class="card missbox center" id="resCard"><h2>🔁 ബോൾ ' + TN[g.poss] + '-ന്</h2><p>ആരും Shoot അമർത്തിയില്ല. ഗോൾ ഇല്ല.</p>' + nextTxt + '</div>';
    } else if (l.kind) {
      var detail = '';
      if (l.kind === 'own') detail = '<p>↩️ <b>സെൽഫ് ഗോൾ: ' + esc(nm(l.p)) + '</b></p><p>ഉത്തരം തെറ്റിയതിനാൽ ' + TN[l.by] + '-ന് ഗോൾ.</p>';
      else if (l.kind === 'timeoutGoal') detail = '<p><b>' + esc(nm(l.p)) + '</b> സമയം കഴിഞ്ഞപ്പോൾ ആദ്യം Shoot അമർത്തി.</p>';
      else detail = '<p><b>' + esc(nm(l.p)) + '</b> ഷോട്ട് അടിച്ച് ഗോൾ നേടി.</p><p>' + (l.why === 'noSave' ? 'ആരും സേവ് അമർത്തിയില്ല.' : l.why === 'saveTimeout' ? esc(nm(l.saver)) + ' സമയത്ത് ഉത്തരം പറഞ്ഞില്ല.' : esc(nm(l.saver)) + ' സേവ് ചോദ്യത്തിന് തെറ്റായ ഉത്തരം നൽകി.') + '</p>';
      h += '<div class="card goalbox center" id="resCard">' + goalSvg(70) + '<h2>⚽ ഗോൾ! ' + TN[l.by] + '</h2>' + detail + nextTxt + '</div>';
    } else if (l.k === 'save' || l.k === 'shot') {
      h += '<div class="card shotbox center" id="resCard"><h2>' + (l.k === 'save' ? '🧤 സേവ്!' : '⚽ ഷോട്ട്!') + '</h2>' + nextTxt + '</div>';
    } else {
      var by = l.by || T.other(l.t);
      h += '<div class="card goalbox center" id="resCard">' + goalSvg(70) + '<h2>⚽ ഗോൾ! ' + TN[by] + '</h2>' + nextTxt + '</div>';
    }
    h += resList(l);
    if (l.sq && l.saver) {
      var saveQs = {}, saveAns = {}; saveQs[l.saver] = l.sq; if (l.sa) saveAns[l.saver] = l.sa;
      h += '<div id="saveResList">' + resList({ t: T.other(l.t), qs: saveQs, ans: saveAns, saving: 1 }) + '</div>';
    }
    return h;
  }
  if (g.phase !== 'q' || !g.cur) return '';
  var c = g.cur;
  if (c.st === 'shot' || c.st === 'shoot') {
    var isSave = c.st === 'shot', def = T.other(c.t), left = Math.max(0, Math.ceil((c.dl - now) / 1000));
    h += '<div class="card center ' + (isSave ? 'shotbox' : 'savebox') + '" id="defenseCard"><h2>' + (isSave ? '⚽ ഷോട്ട്!' : '⏳ സമയം കഴിഞ്ഞു!') + '</h2>' +
      '<p>' + (isSave ? '<b>' + esc(nm(c.shooter)) + '</b> (' + TN[c.t] + ') ഷോട്ട് അടിച്ചു.' : TN[c.t] + ' ഒരു മിനിറ്റിനുള്ളിൽ എല്ലാ ഉത്തരങ്ങളും പൂർത്തിയാക്കിയില്ല.') + '</p>' +
      '<div class="btnclock"><b id="btnLeft">' + left + '</b> സെക്കൻഡ്</div>';
    if (canDefend()) {
      h += '<button class="btn ' + (isSave ? 'gold' : '') + ' big defensebtn" id="defenseBtn" data-act="' + (isSave ? 'saveShot' : 'timeoutShoot') + '" data-n="' + c.n + '"' + (now > c.dl ? ' disabled' : '') + '>' + (isSave ? '🧤 സേവ്' : '⚽ Shoot') + '</button>' +
        '<p class="small">' + (isSave ? 'ആദ്യം അമർത്തുന്ന ആൾക്ക് സേവ് ചെയ്യാൻ ഒരു ചോദ്യം കിട്ടും.' : 'ആദ്യം അമർത്തുന്ന ആൾക്ക് ഗോൾ!') + '</p>';
    } else {
      h += '<p>' + TN[def] + (isSave ? ' സേവ് അമർത്താൻ കാത്തിരിക്കുന്നു…' : ' Shoot അമർത്താൻ കാത്തിരിക്കുന്നു…') + '</p>';
    }
    return h + '</div>';
  }
  var saving = c.st === 'save';
  var ela = Math.max(0, now - answerStart(c)), lf = Math.max(0, T.ANS_MS - ela), ids2 = Object.keys(c.qs);
  var clk = '<span class="clock' + (lf <= 15000 ? ' low' : '') + '">⏱️ <span id="ansLeft">' + mmss(lf) + '</span></span>', bar = '<div class="tbar ftbar"><i id="ansBar" style="width:' + (100 * Math.min(1, ela / T.ANS_MS)) + '%"></i></div>';
  var head = c.pen ? '🎯 പെനാൽറ്റി: ' + TN[c.t] + ' · ' + esc(nm(ids2[0])) : saving ? '🧤 ' + TN[T.other(c.t)] + ': ' + esc(nm(c.saver)) + '-ന്റെ സേവ്' : '⚽ ' + TC[c.t] + ' ' + TN[c.t] + ': ഉത്തരം പറയാനുള്ള ഊഴം (' + ids2.length + ' പേർ)';
  var oT = TN[T.other(c.t)];
  var rule = c.pen ? 'ശരി = ഗോൾ.' : saving ? 'ശരിയുത്തരം = 🧤 സേവ്. തെറ്റിയാൽ അവസാനം ശരിയുത്തരം പറഞ്ഞ ' + esc(nm(c.shooter)) + '-ന് ഗോൾ.' : 'എല്ലാവരും ശരിയാക്കിയാൽ ' + oT + '-യുടെ ഗോളിലേക്ക് ⚽ ഷോട്ട്. അവസാനം ശരിയാക്കുന്ന ആളാണ് ഷോട്ട് അടിക്കുന്നത്. ഒരാൾ തെറ്റിച്ചാൽ സെൽഫ് ഗോൾ: ' + oT + '-യ്ക്ക് ഗോൾ.';
  if (myTurn()) {
    var q2 = curQ(); localTurn();
    h += '<div class="card turnme" id="ansCard"><div class="tmh">⚽ <b>' + (c.pen ? 'നിങ്ങളുടെ പെനാൽറ്റി കിക്ക്!' : saving ? '🧤 സേവ് ചെയ്യൂ! നിങ്ങളുടെ ചോദ്യം!' : 'നിങ്ങളുടെ ചോദ്യം!') + '</b>' + clk + '</div>' + bar + '<div class="small">ഉത്തരം ടൈപ്പ് ചെയ്യൂ. <b>ഒരു മിനിറ്റ്</b>, ഒറ്റ അവസരം. ' + rule + '</div>' +
      (q2 && q2.img ? imgHtml(q2.img) : '') + '<div class="qread">' + esc(q2 ? q2.q : '') + '</div><form class="ansform" id="ansForm" autocomplete="off"><input id="ansIn" type="text" enterkeyhint="send" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" placeholder="ഉത്തരം ടൈപ്പ് ചെയ്യൂ…" aria-label="ഉത്തരം"><button class="btn gold big" type="submit" id="ansBtn">ഉറപ്പിക്കുക ✓</button></form></div>';
  } else if (!saving && c.qs[S.me]) {
    h += '<div class="card waitturn" id="doneCard"><div class="tmh">✅ ഉത്തരം കൊടുത്തു' + clk + '</div>' + bar + '<p>' + (S.myRes && S.myRes.key === stepKey(r) ? (S.myRes.ok ? 'ശരി! ' : 'തെറ്റായി. ') : '') + 'ടീമംഗങ്ങളുടെ ഉത്തരത്തിനായി കാത്തിരിക്കുന്നു…</p></div>';
  } else {
    h += '<div class="card waitturn" id="watchCard"><div class="tmh">' + head + clk + '</div>' + bar + '<p class="small">' + rule + '</p></div>';
  }
  if (saving) {
    var sq = admin && !S.solo && !r.ap ? T.qOf(QS, c.sq) : null;
    h += '<div class="card att"><h3>' + head + '</h3><div class="prow"><span class="pn">' + esc(nm(c.saver)) + (c.saver === S.me ? ' (ഞാൻ)' : '') + (sq ? '<small class="adq">' + esc(sq.q) + ' → <b>' + esc(sq.o[sq.a]) + '</b></small>' : '') + '</span><span class="st wait">⏳</span></div></div>';
    return h;
  }
  h += '<div class="card att"><h3>' + head + '</h3>' + ids2.map(function (id) { var q = admin && !S.solo && !r.ap ? T.qOf(QS, c.qs[id]) : null; /* v2.5.0: a playing admin sees what a player sees */ return '<div class="prow"><span class="pn">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + (q ? '<small class="adq">' + esc(q.q) + ' → <b>' + esc(q.o[q.a]) + '</b></small>' : '') + '</span>' + ansState(g, id) + '</div>'; }).join('') + '</div>';
  return h;
}
function logTxt(l) {
  if (l.kind === 'goal') return '⚽ ഗോൾ ' + TN[l.by] + '! ' + esc(nm(l.p));
  if (l.kind === 'timeoutGoal') return '⚽ ഗോൾ ' + TN[l.by] + '! സമയം കഴിഞ്ഞപ്പോൾ ' + esc(nm(l.p)) + ' Shoot അമർത്തി';
  if (l.kind === 'own') return '↩️ സെൽഫ് ഗോൾ: ' + esc(nm(l.p)) + ' → ' + TN[l.by] + '-ന് ഗോൾ';
  if (l.kind === 'save') return '🧤 ' + TN[T.other(l.t)] + ': ' + esc(nm(l.p)) + ' സേവ് ചെയ്തു';
  if (l.kind === 'pass') return '🔁 ഗോൾ ഇല്ല, ബോൾ ' + TN[T.other(l.t)] + '-ന്';
  var why = [l.w && l.w.length ? l.w.map(nm).map(esc).join(', ') + ' തെറ്റിച്ചു' : '', l.o && l.o.length ? l.o.map(nm).map(esc).join(', ') + ': സമയം കഴിഞ്ഞു' : ''].filter(Boolean).join(' · ');
  if (l.k === 'shot') return '⚽ ' + TN[l.t] + ' ഷോട്ട് അടിച്ചു';
  if (l.k === 'save') return '🧤 ' + TN[l.t] + ' സേവ് ചെയ്തു';
  if (l.k === 'goal' && l.by) return '⚽ ഗോൾ ' + TN[l.by] + '! ' + TN[l.t] + ' ഗോൾ വഴങ്ങി' + (why ? ' (' + why + ')' : '');
  return l.k === 'goal' ? '⚽ ഗോൾ!' : '❌ ' + why + ', ബോൾ നഷ്ടം';
}
function statsHtml(g) {
  if (!g || !g.ta || !g.tb) return '';
  var st = T.playerStats(g);
  var h = '<div class="card center foolbox" id="foolAward"><h3>🏅 Fool of The Game</h3>';
  if (st.fools.length) h += '<p class="foolnames">' + st.fools.map(function (id) { return '<b>' + esc(nm(id)) + '</b> (' + TN[T.teamOf(g, id)] + ')'; }).join(', ') + '</p><p class="small">സെൽഫ് ഗോൾ: ' + st.max + (st.fools.length > 1 ? ' (ഒരേ എണ്ണം)' : '') + '</p>';
  else h += '<p class="small">ആരും സെൽഫ് ഗോൾ അടിച്ചില്ല. അവാർഡ് ആർക്കും ഇല്ല.</p>';
  h += '</div><div class="card" id="playerStats"><h3>📊 ഓരോരുത്തരുടെയും കണക്ക്</h3><table class="fstats"><thead><tr><th>കളിക്കാരൻ</th><th>⚽<br>ഗോൾ</th><th>🧤<br>സേവ്</th><th>↩️<br>സെൽഫ് ഗോൾ</th></tr></thead><tbody>';
  st.rows.forEach(function (x) {
    h += '<tr data-pid="' + esc(x.id) + '"><td><span class="pn">' + esc(nm(x.id)) + (x.id === S.me ? ' (ഞാൻ)' : '') + '</span><br><small>' + TC[x.t] + ' ' + TN[x.t] + '</small></td><td class="sg">' + x.goals + '</td><td class="ss">' + x.saves + '</td><td class="so">' + x.own + '</td></tr>';
  });
  h += '</tbody></table>';
  if (g.pen && g.ps) {
    var pk = Object.keys(g.ps).filter(function (id) { return g.ps[id] && g.ps[id].pen; });
    if (pk.length) h += '<p class="small">🎯 പെനാൽറ്റി ഗോളുകൾ: ' + pk.map(function (id) { return esc(nm(id)) + ' ' + g.ps[id].pen; }).join(', ') + '</p>';
  }
  return h + '</div>';
}
function logHtml(r) {
  var g = r.g; if (!g.log.length) return '';
  return '<div class="card comm"><h3>🎙️ കളി ഇതുവരെ</h3>' + g.log.slice(-6).reverse().map(function (l) { return '<div class="cline ' + l.k + '"><b>' + T.mmss(l.c) + '</b> ' + logTxt(l) + '</div>'; }).join('') + '</div>';
}
function renderGame() {
  var r = S.room, admin = amAdmin(), h = '';
  ljToast(r);
  h += scoreHtml(r) + ljJoinedHtml(r) + stepHtml(r) + ljAdminHtml(r) + ljSpecHtml(r) + logHtml(r);
  if (admin && !S.solo) h += takeoverHtml() + '<div class="card"><button class="btn sec" data-act="reset">⏹️ മാച്ച് നിർത്തി ലോബിയിലേക്ക്</button></div>';
  h += rulesHtml() + '<button class="btn sec" data-act="leave">' + (S.solo ? 'സോളോ നിർത്തുക' : 'റൂം വിടുക') + '</button>';
  var ae = document.activeElement, had = ae && ae.id === 'ansIn', cs = had ? ae.selectionStart : 0;
  $('#game').innerHTML = h;
  var ai = $('#ansIn');
  if (S.t && ai) {
    ai.value = S.t.typed || '';
    var fk = S.t.key + '|f';
    if (had || S.t.afocus !== fk) { S.t.afocus = fk; try { ai.focus(); var cp = had ? cs : ai.value.length; ai.setSelectionRange(cp, cp); } catch (e) {} }
  }
}
function renderResult() {
  var r = S.room, g = r.g || {}, admin = amAdmin(), res = g.res || {}, myT = r.players[S.me] && r.players[S.me].role;
  var h = '<div class="card center treasure" id="resultCard"><div class="chestbig">' + trophySvg(110) + '</div>';
  var pens = g.pen ? ' (പെനാൽറ്റി ' + g.pen.a.filter(Boolean).length + ' – ' + g.pen.b.filter(Boolean).length + ')' : '';
  h += '<p class="bigscore">' + TN.a + ' <b>' + (g.sc ? g.sc.a : 0) + ' – ' + (g.sc ? g.sc.b : 0) + '</b> ' + TN.b + pens + '</p>';
  if (res.by === 'tie') h += '<h2>🤝 മാച്ച് സമനില!</h2>';
  else if (res.w) h += '<h2>🏆 ' + TN[res.w] + ' ജയിച്ചു!</h2><p>' + (res.by === 'pens' ? 'പെനാൽറ്റി ഷൂട്ടൗട്ടിൽ' : '20 മിനിറ്റ് കളിയിൽ') + (myT === res.w ? ' · അഭിനന്ദനങ്ങൾ! 🎉' : '') + '</p>';
  else h += '<h2>മാച്ച് കഴിഞ്ഞു</h2>';
  h += '</div>' + statsHtml(g) + (g.last && g.last.qs ? resList(g.last) : '') + (g.log ? logHtml(r) : '');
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
  else if (a === 'saveShot' || a === 'timeoutShoot') {
    b.disabled = true;
    dispatch({ type: a === 'saveShot' ? 'save' : 'shoot', pid: S.me, n: +b.dataset.n, st: a === 'saveShot' ? 'shot' : 'shoot' }).then(function (ok) { if (!ok) render(); });
  }
  else if (a === 'resume') dispatch({ type: 'resume' });
  else if (a === 'chatToggle') chatToggle();
  else if (a === 'chatSend') chatSend();
  else if (a === 'resumeSolo') resumeSolo();
  else if (a === 'rejoin') { var s = LS.get('zfq2_session'); if (s) connect(s.code, s.pid, s.name, s.tok, false, s.ph); }
  else if (a === 'forget') { LS.del('zfq2_session'); render(); }
  else if (a === 'leave') { if (S.room && S.room.status === 'playing' && !confirm('കളിയിൽ നിന്ന് പുറത്തുപോകണോ?')) return; leave(); }
  else if (a === 'homeSet') { if (T.playable(QS, b.dataset.set)) { S.homeSet = b.dataset.set; LS.set('zfq2_set', S.homeSet); renderHome(); toast(S.homeSet); } }
  else if (a === 'roomSet') dispatch({ type: 'setSet', set: b.dataset.set });
  else if (a === 'role' && b.dataset.id) dispatch({ type: 'role', pid: b.dataset.id, role: b.dataset.r });
  else if (a === 'role') { var lp = $('#lobPh'), ph2 = lp ? E.cleanPh(lp.value) : ''; if (lp && !E.validPh(ph2)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)'); if (ph2) LS.set('zrr_phone', ph2); dispatch({ type: 'role', role: b.dataset.r, ph: ph2 || undefined }); }
  else if (a === 'kick') { var kp = S.room && S.room.players[b.dataset.id]; if (kp && confirm((kp.name || '') + (kp.ph ? ' (' + kp.ph + ')' : '') + ' — ഈ ആളെ റൂമിൽ നിന്ന് നീക്കണോ?')) dispatch({ type: 'kick', pid: b.dataset.id }); }
  else if (a === 'start') dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
  else if (a === 'reset') { if (S.room && S.room.status === 'playing' && !confirm('ഈ കളി നിർത്തണോ?')) return; dispatch({ type: 'reset' }); }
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
document.addEventListener('input', function (ev) { if (!ev.target) return; if (ev.target.id === 'chatIn') updateChatCount(); else if (ev.target.id === 'ansIn' && S.t) S.t.typed = ev.target.value; });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target && ev.target.id === 'chatIn') { ev.preventDefault(); chatSend(); } });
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
    else { var ses = LS.get('zfq2_session'); if (ses && ses.code && !ses.left) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
    setTimeout(cleanupOld, 4000);
  }
}
try { boot(); window.zfqBooted = true; var zf = document.getElementById('zfail'); if (zf) zf.hidden = true; } catch (e) { try { console.error(e); } catch (x) {} if (window.zfqFail) window.zfqFail(e); }
})();
