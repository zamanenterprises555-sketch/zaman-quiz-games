var LJCFG = { eng: T, run: 'racing', // v2.5.0
  inGame: function (r, id) { return !!r.g && T.inGame(r, id); },
  full: function (r) { var g = r.g; return g.order.length >= T.MAX_RACERS || g.all.filter(function (id) { return T.inGame(r, id); }).length >= T.MAX_RACERS; },
  admitBtns: function (r, id) { return '<button class="btn gold sm" data-act="ljAdmit" data-id="' + esc(id) + '">✅ ചേർക്കുക</button>'; },
  admitNote: 'ചേർന്നയാൾ വാതിൽ 1 മുതൽ, ഈ റൗണ്ടിലെ ഊഴ ക്രമത്തിന്റെ അവസാനം. നിധി റൗണ്ട് നടക്കുമ്പോഴും വാതിൽ 1 മുതൽ സാധാരണ പോലെ കളിക്കും (കാത്തിരിക്കേണ്ട).',
  whereTxt: 'വാതിൽ 1 മുതൽ, ഊഴ ക്രമത്തിന്റെ അവസാനം കളിക്കാം',
  apOnTxt: 'നിങ്ങൾക്കും വാതിലുകൾ ഉണ്ട്; ഊഴം വരുമ്പോൾ സാധാരണ കളിക്കാരനെപ്പോലെ കളിക്കും.' };
// ------------------------------------------------------------ pictures (objects only: doors, a treasure chest)
function doorSvg(open, w) { return '<svg viewBox="0 0 40 56" width="' + (w || 26) + '" aria-hidden="true"><rect x="2" y="2" width="36" height="52" rx="4" fill="' + (open ? '#2e7d32' : '#5d4037') + '" stroke="#1b1b1b" stroke-width="2"/>' + (open ? '<path d="M8 6 L30 10 V50 L8 52Z" fill="#a5d6a7" opacity=".55"/>' : '<rect x="7" y="7" width="26" height="18" rx="2" fill="none" stroke="#3e2723" stroke-width="2"/><rect x="7" y="30" width="26" height="19" rx="2" fill="none" stroke="#3e2723" stroke-width="2"/><circle cx="31" cy="29" r="2.6" fill="#ffca28"/>') + '</svg>'; }
function chestSvg(w, open) { return '<svg viewBox="0 0 64 52" width="' + (w || 40) + '" aria-hidden="true">' + (open ? '<path d="M6 22 L10 4 H54 L58 22Z" fill="#8d6e63" stroke="#3e2723" stroke-width="2"/><circle cx="22" cy="20" r="5" fill="#ffd54f"/><circle cx="32" cy="17" r="6" fill="#ffca28"/><circle cx="42" cy="20" r="5" fill="#ffd54f"/>' : '<path d="M6 22 Q6 6 32 6 Q58 6 58 22Z" fill="#8d6e63" stroke="#3e2723" stroke-width="2"/>') + '<rect x="6" y="22" width="52" height="26" rx="3" fill="#6d4c41" stroke="#3e2723" stroke-width="2"/><rect x="28" y="20" width="8" height="12" rx="1.5" fill="#ffca28" stroke="#3e2723" stroke-width="1.5"/><path d="M6 30 H58" stroke="#ffca28" stroke-width="2"/></svg>'; }
function doorsRow(n, big) { var h = '<span class="doors' + (big ? ' big' : '') + '">'; for (var i = 1; i <= T.DOORS; i++) h += '<i class="dr' + (i <= n ? ' on' : '') + '">' + doorSvg(i <= n, big ? 34 : 20) + '<b>' + i + '</b></i>'; return h + '<i class="dr chest' + (n >= T.DOORS ? ' on' : '') + '">' + chestSvg(big ? 40 : 26, n >= T.DOORS) + '</i></span>'; }

// ------------------------------------------------------------ render
function show(id) { ['home', 'editor', 'lobby', 'game', 'result'].forEach(function (x) { $('#' + x).hidden = x !== id; }); }
function render() {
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
  return '<details class="card rules"><summary><b>🗝️ കളിക്കുന്ന വിധം</b></summary><ul>' +
    '<li>🚪 ഓരോ കളിയിലും <b>5 വാതിൽ</b>. അഞ്ചാമത്തെ വാതിലിന് പിന്നിൽ <b>നിധി 💰</b>. ഓരോ കളിക്കും തിരഞ്ഞെടുത്ത സെറ്റിൽ നിന്ന് 5 ചോദ്യം ക്രമമില്ലാതെ എടുക്കും (റൂമിൽ എല്ലാവർക്കും ഒരേ 5 ചോദ്യം).</li>' +
    '<li>📖 ചോദ്യം മാത്രം കാണിക്കും, ഉത്തരങ്ങൾ കാണില്ല. <b>ചോദ്യം എഴുതിയത് പോലെ ഉറക്കെ വായിക്കണം.</b> ഫോണിന്റെ മൈക്ക് കേൾക്കും. തെറ്റിയ വാക്കുകൾ <span class="redw">ചുവപ്പിൽ</span> കാണിക്കും, ശരിയാകുന്നതു വരെ വീണ്ടും വായിക്കണം. <b>മൈക്ക് ഇല്ലെങ്കിലോ പ്രവർത്തിക്കുന്നില്ലെങ്കിലോ</b> «⌨️ ടൈപ്പ് ചെയ്യുക» തൊട്ട് ചോദ്യത്തിന്റെ <b>ആശയം</b> ടൈപ്പ് ചെയ്താൽ മതി (വാക്കുകൾ അതേപടി വേണ്ട).</li>' +
    '<li>✅ ശരിയായി വായിച്ചാൽ <b>ഉത്തരം എഴുതാനുള്ള പെട്ടി</b> തുറക്കും (ഓപ്ഷനുകൾ ഇല്ല). ശരിയുത്തരം ടൈപ്പ് ചെയ്ത് <b>അയക്കുക</b> അമർത്തുക. മലയാളത്തിലോ ഇംഗ്ലീഷിലോ എഴുതാം (ഉദാ: Cathode = കാഥോഡ്). ശരിയായാൽ നിങ്ങളുടെ അടുത്ത വാതിൽ തുറക്കും. തെറ്റിയാൽ പെട്ടി മറയും, ചോദ്യം വീണ്ടും ശരിയായി വായിച്ചാലേ വീണ്ടും വരൂ.</li>' +
    '<li>👥 <b>ഊഴം അനുസരിച്ച്.</b> ഒരു സമയം ഒരാൾ മാത്രം വായിക്കും (അയാളുടെ ഫോണിൽ മാത്രം മൈക്ക്). ആദ്യ ചോദ്യത്തിന് ക്രമം നറുക്കിട്ട്. പിന്നെ ഓരോ റൗണ്ടിലും <b>ഏറ്റവും വേഗം ശരിയായി വായിച്ചയാൾ ആദ്യം</b>. സമയം = ചോദ്യം വന്നതു മുതൽ ആദ്യമായി ശരിയായി വായിക്കുന്നതു വരെ (തെറ്റായ ഉത്തരത്തിന് ശേഷമുള്ള വായന എണ്ണില്ല).</li>' +
    '<li>⏱️ 60 സെക്കൻഡ് ഒന്നും ചെയ്തില്ലെങ്കിൽ ആ ഊഴം തനിയെ അടുത്ത ആൾക്ക്. അഡ്മിനും ഒഴിവാക്കാം.</li>' +
    '<li>🏆 ആദ്യം അഞ്ചാമത്തെ വാതിൽ തുറന്ന് നിധി എടുക്കുന്നയാൾ ജയിക്കും.</li>' +
    '<li>🛡️ അഡ്മിൻ (👑 അൻവർ, അല്ലെങ്കിൽ അൻവർ ചേർത്ത അഡ്മിൻ) കളിക്കില്ല, റൂം നിയന്ത്രിക്കാൻ മാത്രം. ഒരു റൂമിൽ 2 മുതൽ 11 വരെ കളിക്കാർ. സോളോയിൽ കമ്പ്യൂട്ടർ കളിക്കാരും ഇതേ ഊഴ ക്രമത്തിൽ കളിക്കും.</li>' +
    '<li>📝 ചോദ്യങ്ങൾ റിപ്പയർ റാലിയിലെ അതേ ചോദ്യങ്ങൾ. ഇവിടെ ചേർക്കുന്ന ചോദ്യം റാലിയിലും, റാലിയിൽ ചേർക്കുന്നത് ഇവിടെയും വരും.</li>' +
    '<li>🎤 മൈക്കിന് ഫോണിൽ <b>Chrome</b> ബ്രൗസറും ഇന്റർനെറ്റും വേണം. ശബ്ദം കുറഞ്ഞ സ്ഥലത്ത് വായിക്കുക.</li><li>🎮 <b>അഡ്മിനും കളിക്കാം</b>: ലോബിയിൽ അഡ്മിൻ «🎮 ഞാനും കളിക്കുന്നു» ഓൺ ആക്കിയാൽ സാധാരണ കളിക്കാരനെപ്പോലെ കളിക്കും, അഡ്മിൻ നിയന്ത്രണങ്ങളും ഉണ്ടാകും. സാധാരണ ഓഫ്. കളി തുടങ്ങിയാൽ മാറ്റാൻ പറ്റില്ല. അഡ്മിന് സ്വന്തം ചോദ്യമോ ഉത്തരമോ മുൻകൂട്ടി കാണില്ല.</li><li>🙋 <b>കളി തുടങ്ങിയ ശേഷവും ചേരാം</b>: റൂം കോഡ് നൽകി ചേരുക, അല്ലെങ്കിൽ കാണുന്നവർ «🙋 കളിയിൽ ചേരണം» അമർത്തുക. അഡ്മിൻ അനുവദിക്കണം (അഡ്മിന് നീക്കാനും പറ്റും). വാതിൽ 1 മുതൽ, ഊഴ ക്രമത്തിന്റെ അവസാനം. നിധി റൗണ്ട് നടക്കുമ്പോഴും വാതിൽ 1 മുതൽ കളിക്കാം. എല്ലാവർക്കും «പേര് കളിയിൽ ചേർന്നു» എന്ന് കാണിക്കും.</li></ul></details>';
}
function micNote() {
  if (!Z.supported() || S.micMsg === 'nosr') return '<div class="card warn mic">🎤 ഈ ബ്രൗസറിൽ മൈക്ക് വഴി വായന നോക്കാൻ പറ്റില്ല. <b>ഫോണിൽ Google Chrome-ൽ ഈ ലിങ്ക് തുറക്കുക.</b><button class="btn sec sm" data-act="copyPage">🔗 ലിങ്ക് കോപ്പി ചെയ്യുക</button></div>';
  if (S.micMsg === 'deny') return '<div class="card warn mic">🎤 മൈക്കിന് അനുവാദം കിട്ടിയില്ല. Chrome-ൽ മുകളിലെ 🔒 / ⓘ അടയാളം തൊട്ട് «Microphone: Allow» ആക്കുക, പിന്നെ പേജ് റീഫ്രഷ് ചെയ്യുക.</div>';
  return '';
}
function academyBtn() { return '<a class="btn gold academy" href="' + ACADEMY + '" target="_blank" rel="noopener">🎓 Zaman Smartphone Repair Academy-യിൽ ചേരൂ</a>'; }
function renderHome() {
  var ses = LS.get('zth_session'), solo = LS.get('zth_solo'), name = LS.get('zrr_name', ''), phone = LS.get('zrr_phone', '');
  var pre = (new URLSearchParams(location.search)).get('room') || '';
  homeSel();
  var keepName = $('#nameIn') ? $('#nameIn').value : null, keepPh = $('#phoneIn') ? $('#phoneIn').value : null, nb = LS.get('zth_bots', 3);
  var h = '<div class="hero"><div class="heroCar">' + doorsRow(3, true) + '</div><h1>ZAMAN <span>TREASURE HUNT</span></h1><p>ഉറക്കെ വായിക്കൂ, ഉത്തരം എഴുതൂ, വാതിലുകൾ തുറന്ന് നിധി എടുക്കൂ 💰</p></div>';
  h += micNote();
  var mks = mkSes();
  h += '<div class="card addq"><h3>📝 ചോദ്യം ചേർക്കുക</h3><p class="mut">റിപ്പയർ റാലിയിലെ അതേ ചോദ്യ ശേഖരം. ഇവിടെ ചേർക്കുന്നത് റാലിയിലും വരും. ' + (isAdmPhone() ? '👑 ഈ ഫോണിൽ സൂപ്പർ അഡ്മിൻ തുറന്നിട്ടുണ്ട്.' : isSub() ? '🛡️ ' + esc(saSes().n) + ': അഡ്മിൻ.' : mks ? '✍️ ' + esc(mks.n) + ': ചോദ്യം ഉണ്ടാക്കുന്ന ആൾ.' : 'അൻവർ തന്ന ഫോൺ + PIN വേണം.') + '</p>' + customProgress(true) +
    (mks && !isRoomAdmPhone() ? '<button class="btn gold" data-act="view" data-v="maker">✍️ എന്റെ ചോദ്യങ്ങൾ</button>' : '<button class="btn gold" data-act="editor">' + (isAdmPhone() ? '👑 സൂപ്പർ അഡ്മിൻ' : isSub() ? '🛡️ അഡ്മിൻ മെനു' : '📝 ചോദ്യം ചേർക്കുക / ലോഗിൻ') + '</button>') + '</div>';
  if (ses && ses.code && !ses.left && db) h += '<div class="card rejoin"><b>🔁 നിങ്ങളുടെ റൂം: ' + esc(ses.code) + '</b><button class="btn" data-act="rejoin">തിരികെ കളിയിലേക്ക്</button><button class="btn sec sm" data-act="forget" style="margin-top:8px">മറക്കുക</button></div>';
  if (solo && solo.status === 'racing') h += '<div class="card rejoin"><b>🔁 സോളോ കളി പാതിയിലാണ്</b><button class="btn" data-act="resumeSolo">സോളോ തുടരുക</button></div>';
  h += '<div class="card joinf"><label class="lbl">നിങ്ങളുടെ പേര്</label><input id="nameIn" maxlength="20" placeholder="ഉദാ: അൻവർ" value="' + esc(name) + '">' +
    '<label class="lbl">മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="phoneIn" type="tel" inputmode="numeric" maxlength="14" autocomplete="tel-national" placeholder="ഉദാ: 98xxxxxxxx" value="' + esc(phone) + '">' +
    '<p class="small">റൂമിൽ കളിക്കാൻ പേരും നമ്പറും വേണം (OTP ഇല്ല). നമ്പർ അഡ്മിന് മാത്രം കാണാം.' + (isRoomAdmPhone() ? ' 🛡️ അഡ്മിന് നമ്പർ വേണ്ട (അഡ്മിൻ കളിക്കില്ല).' : '') + '</p>' +
    '<button class="btn" data-act="create">🗝️ പുതിയ റൂം ഉണ്ടാക്കുക</button>' +
    '<div class="or">അല്ലെങ്കിൽ</div><label class="lbl">റൂം കോഡ്</label><div class="row"><input id="codeIn" maxlength="6" placeholder="ABC123" value="' + esc(pre) + '" style="text-transform:uppercase"><button class="btn blue" data-act="join" style="margin:0;flex:none;width:auto">ജോയിൻ</button></div>' +
    '<button class="btn sec sm" data-act="joinSpec" style="margin-top:8px">👀 കാണിയായി മാത്രം ജോയിൻ</button></div>';
  h += '<div class="card"><h3>🎮 സോളോ (കമ്പ്യൂട്ടർ കളിക്കാരോടൊപ്പം)</h3><p class="mut">കമ്പ്യൂട്ടർ കളിക്കാരും ഇതേ ഊഴ ക്രമത്തിൽ വായിച്ച് വാതിലുകൾ തുറക്കും. അവരെക്കാൾ മുമ്പ് നിധി എടുത്താൽ നിങ്ങൾ ജയിക്കും.</p>' +
    '<label class="lbl">കമ്പ്യൂട്ടർ കളിക്കാർ (1–10)</label><select id="soloBots">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (i) { return '<option value="' + i + '"' + (i === nb ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select>' +
    '<label class="lbl">ചോദ്യ സെറ്റ് (റിപ്പയർ റാലിയിലെ അതേ സെറ്റുകൾ)</label>' + setPicker(S.homeSet, true, 'homeSet') + '<p class="small">തിരഞ്ഞെടുത്തത്: <b>' + esc(S.homeSet || '—') + '</b>. ഓരോ കളിക്കും ഈ സെറ്റിൽ നിന്ന് 5 ചോദ്യം.</p>' +
    '<button class="btn gold" data-act="solo">സോളോ തുടങ്ങുക</button></div>';
  h += rulesHtml() + academyBtn() + '<p class="small foot">© Zaman Enterprises, Valanchery · പതിപ്പ് v' + APP_V + '</p>';
  $('#home').innerHTML = h;
  if (keepName !== null && $('#nameIn')) $('#nameIn').value = keepName;
  if (keepPh !== null && $('#phoneIn')) $('#phoneIn').value = keepPh;
}
function renderLobby() {
  var r = S.room, me = r.players[S.me] || {}, admin = T.isAdmin(r, S.me), racers = T.racerIds(r);
  var specs = Object.keys(r.players).filter(function (id) { return r.players[id].role !== 'r' && id !== r.adm; }), link = baseUrl() + '?room=' + r.code;
  var h = '<div class="card center"><div class="mut">റൂം കോഡ്</div><div class="code">' + esc(r.code) + '</div>' +
    '<div class="row"><button class="btn sec sm" data-act="copyLink">🔗 ലിങ്ക് കോപ്പി</button><a class="btn sec sm" href="https://wa.me/?text=' + encodeURIComponent('Zaman Treasure Hunt-ൽ എന്നോടൊപ്പം കളിക്കൂ! റൂം കോഡ്: ' + r.code + ' ' + link) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
    '<button class="btn sec sm" data-act="myLink" style="margin-top:8px">🔑 എന്റെ റീജോയിൻ ലിങ്ക്</button></div>';
  h += micNote();
  h += '<div class="card"><h3>🧭 കളിക്കാർ (' + racers.length + '/' + T.MAX_RACERS + ')</h3>' + racers.map(function (id) {
    var p = r.players[id];
    return '<div class="prow"><span class="dot" style="background:' + col(p.col) + '"></span><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + (admin && p.ph ? '<small class="ph">📱 ' + esc(phTxt(p.ph)) + '</small>' : '') + '</span>' + (p.online ? '' : '<span class="tag">ഓഫ്‌ലൈൻ</span>') + (admin ? '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button>' : '') + '</div>';
  }).join('') + (racers.length < 2 ? '<p class="mut">കുറഞ്ഞത് 2 കളിക്കാർ വേണം. കോഡ് / ലിങ്ക് കൂട്ടുകാർക്ക് അയക്കൂ.</p>' : '') + '</div>';
  if (r.adm) h += '<div class="card"><div class="prow"><span class="pn">🛡️ ' + esc(nm(r.adm)) + (r.adm === S.me ? ' (ഞാൻ)' : '') + '</span>' + (r.ap ? '<span class="tag gold">അഡ്മിൻ · 🎮 കളിക്കുന്നു</span>' : '<span class="tag gold">അഡ്മിൻ · കളിക്കില്ല</span>') + '</div></div>';
  if (specs.length) h += '<div class="card"><h3>👀 കാണികൾ (' + specs.length + ')</h3>' + specs.map(function (id) { var p = r.players[id]; return '<div class="prow"><span class="pn">' + esc(p.name) + (id === S.me ? ' (ഞാൻ)' : '') + '</span>' + (p.online ? '' : '<span class="tag">ഓഫ്‌ലൈൻ</span>') + (admin ? '<button class="btn sec sm kick" data-act="kick" data-id="' + esc(id) + '">നീക്കുക</button>' : '') + '</div>'; }).join('') + '</div>';
  if (!admin && S.me !== r.adm) h += '<div class="card">' + (me.role === 'r' ? '<button class="btn sec" data-act="role" data-r="s">👀 കാണിയായി മാറുക</button>' : (racers.length < T.MAX_RACERS ? (E.validPh(me.ph) ? '' : '<label class="lbl">കളിക്കാൻ മൊബൈൽ നമ്പർ (10 അക്കം)</label><input id="lobPh" type="tel" inputmode="numeric" maxlength="14" value="' + esc(LS.get('zrr_phone', '')) + '">') + '<button class="btn" data-act="role" data-r="r">🧭 കളിക്കാരനായി ചേരുക</button>' : '<p class="mut">11 കളിക്കാർ ആയി. നിങ്ങൾ കാണിയാണ്.</p>')) + '</div>';
  h += apHtml(r); // v2.5.0
  h += '<div class="card"><h3>ചോദ്യ സെറ്റ്</h3>' + (admin ? '' : '<p class="small">അഡ്മിൻ തിരഞ്ഞെടുക്കും.</p>') + setPicker(r.set, admin, 'roomSet') + '<p class="small">ഈ കളി: <b>' + esc(r.set) + '</b> · 5 ചോദ്യം ക്രമമില്ലാതെ.</p></div>';
  if (admin) h += '<div class="card admnote"><p>🛡️ <b>നിങ്ങൾ അഡ്മിൻ. ' + (r.ap ? 'നിങ്ങളും കളിക്കുന്നു 🎮' : 'നിങ്ങൾ കളിക്കില്ല') + '</b>; റൂം നിയന്ത്രിക്കാൻ മാത്രം. കളി സമയത്ത് ഊഴ ക്രമം, ഓരോരുത്തരുടെയും വാതിലുകൾ, വായനാ സമയം എല്ലാം കാണാം. ആരെങ്കിലും പ്രതികരിക്കുന്നില്ലെങ്കിൽ «⏭️ ഊഴം ഒഴിവാക്കുക».</p></div>' +
    (isAdmPhone() ? '<button class="btn sec" data-act="addqRace">➕ ചോദ്യം ചേർക്കുക</button>' : '') +
    '<button class="btn gold" data-act="start"' + (racers.length < 2 ? ' disabled' : '') + '>🗝️ കളി തുടങ്ങുക</button>' + (racers.length < 2 ? '<p class="small center">കുറഞ്ഞത് 2 കളിക്കാർ വേണം (അഡ്മിനെ എണ്ണില്ല)</p>' : '');
  else if (!r.adm) h += '<div class="card wait">🛡️ അഡ്മിൻ ഇതുവരെ റൂമിൽ ഇല്ല. അഡ്മിൻ ജോയിൻ ചെയ്താലേ കളി തുടങ്ങൂ.' + (canClaim(r) ? '<button class="btn" data-act="claimRoom">🛡️ ഞാൻ അഡ്മിൻ</button>' : '') + '</div>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ (' + esc(nm(r.adm)) + ') കളി തുടങ്ങാൻ കാത്തിരിക്കുന്നു…' + (isAdmPhone() && canClaim(r) ? '<button class="btn sec sm" data-act="claimRoom" style="margin-top:8px">👑 ഈ റൂം ഞാൻ ഏറ്റെടുക്കാം</button>' : '') + '</div>';
  h += rulesHtml() + '<button class="btn sec" data-act="leave">റൂം വിടുക</button>';
  $('#lobby').innerHTML = h;
}
// the turn order list: position, name, doors, last reading time
function orderHtml(r) {
  var g = r.g;
  return '<div class="card order"><h3>👥 ഊഴ ക്രമം · റൗണ്ട് ' + (g.rnd || 1) + '</h3><p class="small">' + ((g.rnd || 1) === 1 ? '🎲 ആദ്യ റൗണ്ട്: നറുക്കിട്ട ക്രമം.' : '⚡ കഴിഞ്ഞ ഊഴത്തിൽ ഏറ്റവും വേഗം ശരിയായി വായിച്ചയാൾ ആദ്യം.') + '</p>' +
    g.order.map(function (id, i) {
      var out = g.out && g.out[id], cur = id === g.turn, done = i < g.ti;
      return '<div class="orow' + (cur ? ' cur' : '') + (done ? ' done' : '') + (out ? ' out' : '') + '"><span class="on">' + (i + 1) + '</span><span class="dot" style="background:' + col(pcol(id)) + '"></span><span class="pn">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + (cur ? ' <em>· ഇപ്പോൾ ഊഴം</em>' : '') + '</span>' +
        doorsRow(g.dr[id] || 0) + (g.fr && g.fr[id] ? '<span class="rt fchip ' + g.fr[id].k + '">' + finChip(g, id) + '</span>' : '<span class="rt" title="അവസാന വായനാ സമയം">⏱️ ' + esc(secTxt(g.rt[id])) + '</span>') + '</div>';
    }).join('') + '</div>';
}
// final round (door 5) result of one player: right with his time / wrong / skipped
function finChip(g, id) { var f = g.fr && g.fr[id]; if (!f) return ''; return f.k === 'r' ? '✅ ' + (f.t / 1000).toFixed(1) + ' സെ' : f.k === 'w' ? '❌ തെറ്റി' : '⏭️ സ്കിപ്പ്'; }
function finalNote(r) { // everybody sees who stands at the treasure door and how this round goes
  var g = r.g, at = g.order.filter(function (id) { return T.inGame(r, id) && (g.dr[id] || 0) === T.DOORS - 1; }); if (!at.length) return '';
  return '<div class="card finalrd"><b>💰 നിധി റൗണ്ട്</b>' + (g.frep ? ' · വീണ്ടും (' + g.frep + ')' : '') + '<div class="small">അഞ്ചാം വാതിലിൽ എത്തിയവർക്കെല്ലാം <b>വ്യത്യസ്ത ചോദ്യം</b>. തെറ്റിയാൽ ശരിയുത്തരം കാണിക്കില്ല, ഊഴം അടുത്ത ആൾക്ക് പോകും. എല്ലാവർക്കും അവസരം കിട്ടിയ ശേഷം <b>ഏറ്റവും വേഗം ശരിയാക്കിയ ആൾക്ക് നിധി</b>. 💰</div></div>';
}
function lastHtml(r) {
  var g = r.g, l = g.last; if (!l || !l.id) return '';
  if (l.k === 'f') return '<div class="card wrongfin" id="finWrong">❌ <b>' + esc(l.id === S.me ? 'നിങ്ങളുടെ' : nm(l.id) + '-ന്റെ') + '</b> ഉത്തരം തെറ്റി! അടുത്ത കളിക്കാരന് അവസരം.</div>';
  if (l.k === 'd' && l.n === T.DOORS) return '<div class="card doorok' + (l.id === S.me ? ' mine' : '') + '">' + doorSvg(true, 30) + ' <b>' + esc(l.id === S.me ? 'നിങ്ങൾ' : nm(l.id)) + '</b> ശരിയുത്തരം പറഞ്ഞു, 5-ാം വാതിൽ തുറന്നു! ⏱️ ' + (l.t / 1000).toFixed(1) + ' സെ. എല്ലാവർക്കും അവസരം കിട്ടിയ ശേഷം വേഗത്തിൽ വിജയി. 💰</div>';
  if (l.k === 'd') return '<div class="card doorok' + (l.id === S.me ? ' mine' : '') + '">' + doorSvg(true, 30) + ' <b>' + esc(l.id === S.me ? 'നിങ്ങൾ' : nm(l.id)) + '</b> വാതിൽ ' + l.n + ' തുറന്നു! 🚪</div>';
  if (l.k === 's') return '<div class="card skipn">⏭️ ' + esc(nm(l.id)) + ': ഊഴം ഒഴിവാക്കി</div>';
  return '';
}
function qWordsHtml(q, miss) {
  var mm = {}, k2 = 0; (miss || []).forEach(function (i) { mm[i] = 1; });
  return Z.displayWords(q.q).map(function (w) {
    if (w.sp != null) return ' ';
    var bad = false; for (var j = 0; j < w.n; j++) if (mm[k2 + j]) bad = true; k2 += w.n;
    return '<span class="w' + (bad ? ' redw' : '') + '">' + esc(w.t) + '</span>';
  }).join('');
}
function renderGame() {
  var r = S.room, g = r.g, admin = amAdmin(), h = '';
  ljToast(r); h += ljJoinedHtml(r);
  if (myTurn()) {
    var t = localTurn(), q = curQ(), d = (g.dr[S.me] || 0) + 1;
    var fin = d === T.DOORS;
    h += '<div class="card turnme' + (fin ? ' finalme' : '') + '"><div class="tmh">' + (fin ? '💰 <b>നിധി വാതിൽ</b> · നിങ്ങളുടെ ഊഴം' : '🎯 <b>നിങ്ങളുടെ ഊഴം</b> · വാതിൽ ' + d + ' / ' + T.DOORS) + '<span class="clock">⏱️ <span id="turnClock">' + secTxt(serverNow() - (g.ts || 0)) + '</span></span></div>' + doorsRow(g.dr[S.me] || 0, true) + (fin ? '<div class="finban" id="finBanner">⭐ ഇത് <b>നിങ്ങൾക്ക് മാത്രമുള്ള</b> പ്രത്യേക ചോദ്യം. ഒറ്റ അവസരം: തെറ്റിയാൽ ശരിയുത്തരം കാണിക്കില്ല, ഊഴം അടുത്ത ആൾക്ക് പോകും. എല്ലാവർക്കും അവസരം കിട്ടിയ ശേഷം <b>ഏറ്റവും വേഗം ശരിയാക്കിയ ആൾക്ക് നിധി</b>. 💰</div>' : '') + '</div>' + (g.last && g.last.k === 'f' && g.last.id !== S.me ? lastHtml(r) : '');
    h += '<div class="card qbox">' + (q && q.img ? imgHtml(q.img) : '') + '<div class="qread">' + (q ? qWordsHtml(q, t.miss) : '…') + '</div>';
    if (!g.rd) {
      if (t.miss && t.miss.length) h += '<div class="readbad">🔁 വീണ്ടും വായിക്കൂ. <b>' + t.miss.length + '</b> വാക്ക് ശരിയായില്ല (ചുവപ്പിൽ).' + (t.heard ? '<div class="small heard">കേട്ടത്: «' + esc(t.heard) + '»</div>' : '') + '</div>';
      if (g.wa && q) h += '<div class="readbad wrongans">❌ ഉത്തരം തെറ്റി. ശരിയുത്തരം: «<b class="rightans">' + esc(q.o[q.a]) + '</b>». ചോദ്യം വീണ്ടും വായിച്ച് ഈ ശരിയുത്തരം ടൈപ്പ് ചെയ്യൂ.</div>';
      if (!LS.get('zth_micok', 0) && !t.listen) h += '<p class="small micask">🎤 ഈ കളിക്ക് മൈക്ക് വേണം: നിങ്ങൾ ചോദ്യം ശരിയായി വായിച്ചോ എന്ന് നോക്കാൻ മാത്രം. (ഉത്തരം ടൈപ്പ് ചെയ്താൽ മതി.) മൈക്ക് ശരിയാകുന്നില്ലെങ്കിൽ «⌨️ ടൈപ്പ് ചെയ്യുക» തൊടുക. ചോദിക്കുമ്പോൾ «Allow» അമർത്തുക. ശബ്ദം ഈ ആപ്പ് സൂക്ഷിക്കില്ല.</p>';
      var canMic = Z.supported(), typeOn = !canMic || !!t.type || S.micMsg === 'deny' || S.micMsg === 'err' || S.micMsg === 'nosr', typeBtn = '<button class="btn sec big" data-act="typeNow">⌨️ ടൈപ്പ് ചെയ്യുക</button>';
      var rdForm = '<form class="ansform rdform" id="rdForm" autocomplete="off"><label class="lbl" for="rdIn">ചോദ്യം (ആശയം മതി)</label><input id="rdIn" type="text" enterkeyhint="send" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" placeholder="ചോദ്യത്തിന്റെ ആശയം ടൈപ്പ് ചെയ്യൂ…" aria-label="ചോദ്യം (ആശയം മതി)"><div class="small">ചോദ്യം അതേപടി വേണ്ട, ആശയം മതി.</div><button class="btn gold big" type="submit" id="rdBtn">ഉറപ്പിക്കുക ✓</button></form>';
      if (t.listen === 'read') h += '<div class="listening on"><span class="micdot" aria-hidden="true"></span><span>🎙️ കേൾക്കുന്നു: <span id="liveHeard">' + esc(t.live || '…') + '</span></span></div><button class="btn stopread big" id="doneBtn" data-act="readDone"' + (t.fin ? ' disabled' : '') + '>' + (t.fin ? '⏳ പരിശോധിക്കുന്നു…' : '⏹️ വായിച്ചു കഴിഞ്ഞു') + '</button><p class="small">ചോദ്യം മുഴുവൻ ശരിയായി വായിച്ചാൽ ഇത് തനിയെ നിൽക്കും. ഇടയ്ക്ക് നിർത്തിയാലും കുഴപ്പമില്ല.</p>'
        + '<div class="rdbtns">' + typeBtn + '</div>' + (t.type ? rdForm : '');
      else {
        h += '<div class="rdbtns">' + (canMic ? '<button class="btn gold big" data-act="readNow">' + (t.miss || g.wa ? '🔁 വീണ്ടും വായിക്കൂ' : '🎤 ചോദ്യം ഉറക്കെ വായിക്കാൻ തൊടുക') + '</button>' : '') + (typeOn ? '' : typeBtn) + '</div>';
        if (typeOn) h += (!canMic || S.micMsg ? '<div class="readbad micfail">🎤 മൈക്ക് കിട്ടിയില്ല. ടൈപ്പ് ചെയ്താൽ മതി.</div>' : '') + rdForm;
      }
    } else {
      h += '<div class="readok">✅ ശരിയായി വായിച്ചു. ഇനി ശരിയുത്തരം <b>ടൈപ്പ് ചെയ്യൂ</b>.</div>' + (g.wa && q ? '<div class="readbad wrongans">ശരിയുത്തരം: «<b class="rightans">' + esc(q.o[q.a]) + '</b>»</div>' : '') +
        '<form class="ansform" id="ansForm" autocomplete="off"><input id="ansIn" type="text" enterkeyhint="send" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" placeholder="ഉത്തരം ടൈപ്പ് ചെയ്യുക..." aria-label="ഉത്തരം"><button class="btn gold big" type="submit" id="ansBtn">അയക്കുക ➜</button></form>';
    }
    h += '<p class="small">ഒന്നും ചെയ്യാതെ 60 സെക്കൻഡ് ആയാൽ ഊഴം പോകും (ബാക്കി <span id="idleLeft">' + Math.max(0, Math.ceil((T.SKIP_MS - (serverNow() - (g.act || 0))) / 1000)) + '</span> സെ).</p></div>';
    h += orderHtml(r);
  } else {
    h += lastHtml(r) + finalNote(r);
    var who = g.turn, wq = (admin && !r.ap) || S.solo ? T.questionFor(r, who, QS) : null; // v2.5.0: a playing admin does not see the shared door questions early
    h += '<div class="card waitturn"><div class="tmh">⏳ ഇപ്പോൾ ഊഴം: <b>' + esc(nm(who)) + '</b><span class="clock">⏱️ <span id="turnClock">' + secTxt(serverNow() - (g.ts || 0)) + '</span></span></div>' +
      '<p class="small">' + (g.rd ? '✅ ശരിയായി വായിച്ചു, ഉത്തരം ടൈപ്പ് ചെയ്യുന്നു…' : '📖 ചോദ്യം വായിക്കുന്നു' + (g.tries ? ' (' + g.tries + ' തവണ ശ്രമിച്ചു)' : '') + '…') + (g.wa ? ' · ❌ ' + g.wa + ' തെറ്റായ ഉത്തരം' : '') + '</p>' +
      (r.players[S.me] && r.players[S.me].role === 'r' && T.inGame(r, S.me) && !admin ? '<p class="mut">നിങ്ങളുടെ ഊഴം വരുമ്പോൾ ഇവിടെ ചോദ്യം വരും. കാത്തിരിക്കൂ.</p>' : '') +
      (wq && wq.q && !S.solo ? '<div class="admq"><div class="small">' + esc(nm(who)) + ' വായിക്കുന്ന ചോദ്യം (വാതിൽ ' + ((g.dr[who] || 0) + 1) + '):</div><b>' + esc(wq.q.q) + '</b><div class="small">ശരി: ' + esc(wq.q.o[wq.q.a]) + '</div></div>' : '') +
      '<p class="small">60 സെക്കൻഡ് ഒന്നും ചെയ്തില്ലെങ്കിൽ ഊഴം തനിയെ മാറും (ബാക്കി <span id="idleLeft">' + Math.max(0, Math.ceil((T.SKIP_MS - (serverNow() - (g.act || 0))) / 1000)) + '</span> സെ).</p>' +
      (admin && !S.solo ? '<button class="btn sec" data-act="skip">⏭️ ' + esc(nm(who)) + '-ന്റെ ഊഴം ഒഴിവാക്കുക</button>' : '') + '</div>';
    h += orderHtml(r);
    if (admin && !S.solo) h += takeoverHtml() + '<div class="card"><button class="btn sec" data-act="reset">⏹️ കളി നിർത്തി ലോബിയിലേക്ക്</button></div>';
  }
  h += ljAdminHtml(r) + ljSpecHtml(r); // v2.5.0
  h += '<button class="btn sec" data-act="leave">' + (S.solo ? 'സോളോ നിർത്തുക' : 'റൂം വിടുക') + '</button>';
  var ae = document.activeElement, aid = ae && (ae.id === 'ansIn' || ae.id === 'rdIn') ? ae.id : '', had = aid === 'ansIn', cs = aid ? ae.selectionStart : 0;
  $('#game').innerHTML = h;
  var ri = $('#rdIn');
  if (ri && S.t) { ri.value = S.t.qtyped || ''; if (aid === 'rdIn' || S.t.rdfocus || S.t.rfk !== S.t.pk) { S.t.rdfocus = 0; S.t.rfk = S.t.pk; try { ri.focus(); var cp2 = aid === 'rdIn' ? cs : ri.value.length; ri.setSelectionRange(cp2, cp2); } catch (e) {} } }
  var ai = $('#ansIn');
  if (ai && S.t) { ai.value = S.t.typed || ''; if (had || S.t.afocus !== S.t.pk) { S.t.afocus = S.t.pk; try { ai.focus(); var cp = had ? cs : ai.value.length; ai.setSelectionRange(cp, cp); } catch (e) {} } }
}
function renderResult() {
  var r = S.room, g = r.g || {}, admin = amAdmin(), w = g.win, rank = g.rank || [];
  var h = '<div class="card center treasure"><div class="chestbig">' + chestSvg(120, true) + '</div>' + (w ? '<h2>💰 ' + esc(w === S.me ? 'നിങ്ങൾക്ക് നിധി കിട്ടി!' : nm(w) + '-ന് നിധി കിട്ടി!') + '</h2><p>നിധി റൗണ്ടിൽ ഏറ്റവും വേഗം ശരിയുത്തരം പറഞ്ഞു' + (g.fr && g.fr[w] && g.fr[w].k === 'r' ? ' · ⏱️ ' + (g.fr[w].t / 1000).toFixed(1) + ' സെ' : '') + '. 🏆</p>' : '<h2>കളി കഴിഞ്ഞു</h2>') + '</div>';
  h += '<div class="card"><h3>🏆 സ്ഥാനങ്ങൾ</h3>' + rank.map(function (id, i) { return '<div class="orow' + (id === w ? ' cur' : '') + '"><span class="on">' + (i + 1) + '</span><span class="dot" style="background:' + col(pcol(id)) + '"></span><span class="pn">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + '</span>' + doorsRow(g.dr[id] || 0) + '<span class="rt fchip ' + ((g.fr && g.fr[id] && g.fr[id].k) || 'n') + '" title="നിധി റൗണ്ട്">' + (finChip(g, id) || '— നിധി റൗണ്ടിൽ ഇല്ല') + '</span><span class="rt">⏱️ ആകെ വായന ' + esc(secTxt(g.tt[id] || 0)) + '</span></div>'; }).join('') + '<p class="small">നിധി റൗണ്ടിൽ ശരിയുത്തരം ഏറ്റവും വേഗം പറഞ്ഞയാൾ ഒന്നാമത്. സമയം ഒരുപോലെയെങ്കിൽ ആകെ വായനാ സമയം കുറഞ്ഞവർ മുന്നിൽ.</p></div>';
  if (S.solo) h += '<button class="btn gold" data-act="soloAgain">▶ വീണ്ടും കളിക്കുക (പുതിയ 5 ചോദ്യം)</button>';
  else if (admin) h += '<button class="btn gold" data-act="reset">▶ അടുത്ത കളി (ലോബിയിലേക്ക്)</button>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ അടുത്ത കളി തുടങ്ങുമ്പോൾ ഇവിടെ കാണാം.</div>';
  h += academyBtn() + '<button class="btn sec" data-act="leave">' + (S.solo ? 'ഹോമിലേക്ക്' : 'റൂം വിടുക') + '</button>';
  $('#result').innerHTML = h;
}
