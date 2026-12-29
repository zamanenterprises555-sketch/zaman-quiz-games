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
