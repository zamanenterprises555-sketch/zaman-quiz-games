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
