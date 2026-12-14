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
var APP_V = '2.1.0';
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
