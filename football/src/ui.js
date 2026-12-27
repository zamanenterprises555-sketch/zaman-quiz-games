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
    '<li>⌨️ ബോൾ കിട്ടിയ ടീമിലെ <b>ഓരോരുത്തർക്കും വേറെ വേറെ ചോദ്യം</b>. ഓപ്ഷൻ ഇല്ല. എല്ലാവരും ഒരേ സമയം സ്വന്തം ഫോണിൽ <b>ഒരു മിനിറ്റിനുള്ളിൽ</b> ഉത്തരം ടൈപ്പ് ചെയ്യണം. ഒറ്റ അവസരം. ഒരു മിനിറ്റിനുള്ളിൽ ഉത്തരം കൊടുത്തില്ലെങ്കിൽ തെറ്റ്.</li>' +
    '<li>⚽ <b>കിക്കോഫ് ഷോട്ട്</b>: ബോൾ കിട്ടിയ ടീമിലെ <b>എല്ലാവരും ശരിയാക്കിയാൽ</b> അത് എതിർ ടീമിന്റെ ഗോളിലേക്കുള്ള <b>ഷോട്ട്</b>. ഉടൻ ഗോൾ അല്ല! പുതിയ ചോദ്യങ്ങൾ എതിർ ടീമിന് പോകും.</li>' +
    '<li>🧤 <b>സേവ് + തിരിച്ചടി</b>: എതിർ ടീമിലെ <b>എല്ലാവരും ശരിയാക്കിയാൽ</b> അവർ ഷോട്ട് <b>സേവ്</b> ചെയ്യുന്നു, അതേ സമയം അത് തിരിച്ച് ആദ്യ ടീമിന്റെ ഗോളിലേക്കുള്ള ഷോട്ടും ആകും. എല്ലാവരും ശരിയാക്കുന്നിടത്തോളം ഇങ്ങനെ <b>അങ്ങോട്ടുമിങ്ങോട്ടും</b> തുടരും.</li>' +
    '<li>🥅 <b>ഏത് ഊഴത്തിലും</b> (കിക്കോഫ് ഷോട്ട് ആയാലും സേവ് + തിരിച്ചടി ആയാലും) ടീമിലെ <b>ഒരാൾ തെറ്റിച്ചാൽ</b>, അല്ലെങ്കിൽ ഒരു മിനിറ്റിനുള്ളിൽ ഉത്തരം കൊടുത്തില്ലെങ്കിൽ, <b>ആ ടീം ഗോൾ വഴങ്ങി</b>: എതിർ ടീമിന് <b>1 ഗോൾ</b>.</li>' +
    '<li>🔁 ഗോളിന് ശേഷം ബോൾ <b>മറു ടീമിന്</b> (ഗോൾ നേടിയ ടീമിന്) പോകും; അവർ അടുത്ത കിക്കോഫ് തുടങ്ങും.</li>' +
    '<li>⏱️ കളി <b>20 മിനിറ്റ്</b> (ഉത്തരം ടൈപ്പ് ചെയ്യുന്ന സമയവും ഇതിൽ പെടും). <b>10 മിനിറ്റ് ആകുമ്പോൾ ഹാഫ് ടൈം</b> (ഷോട്ട് വായുവിൽ ഉണ്ടെങ്കിൽ ആ റാലി തീരുന്നത് വരെ കാത്തിരിക്കും). ഹാഫ് ടൈമിൽ അഡ്മിന് ചോദ്യ സെറ്റ് മാറ്റാം. രണ്ടാം പകുതിയിൽ ആദ്യം ബോൾ, ആദ്യ പകുതിയിൽ ആദ്യം ബോൾ കിട്ടാത്ത ടീമിന്. 20 മിനിറ്റ് ആകുമ്പോൾ നടക്കുന്ന ആക്രമണം കഴിഞ്ഞാൽ കളി തീരും.</li>' +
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
// v2.3.0 save & counter-shot: what is happening now (Malayalam), for the scoreboard strip
function modeTxt(g) {
  if (!g || g.pen) return '';
  var rl = function (n) { return n > 1 ? ' · റാലി ' + n : ''; };
  if (g.phase === 'q' && g.cur) { var t = g.cur.t; return g.cur.sv ? '🧤 ' + TN[t] + ': സേവ് + തിരിച്ചടി' + rl(g.cur.rl) + ' → ' + TN[T.other(t)] + '-യുടെ ഗോളിലേക്ക്' : '⚽ കിക്കോഫ്: ' + TN[t] + ' ഷോട്ടിന് ശ്രമിക്കുന്നു'; }
  if (g.phase === 'res' && g.last && !g.last.pen) { var l = g.last; if (l.k === 'shot') return '⚽ ' + TN[l.t] + ' ഷോട്ട് അടിച്ചു! ഇനി ' + TN[T.other(l.t)] + ' സേവ് ചെയ്യണം'; if (l.k === 'save') return '🧤 ' + TN[l.t] + ' സേവ് + തിരിച്ചടി!' + rl(l.rl); if (l.k === 'goal' && l.by) return '⚽ ഗോൾ! ' + TN[l.by]; }
  if ((g.phase === 'q' || g.phase === 'res' || g.phase === 'noq') && !g.shot && g.poss) return '⚽ അടുത്ത കിക്കോഫ്: ' + TN[g.poss];
  return '';
}
function scoreHtml(r) {
  var g = r.g, now = serverNow(), half = g.pen ? 'പെനാൽറ്റി ഷൂട്ടൗട്ട്' : g.phase === 'half' ? 'ഹാഫ് ടൈം' : g.half === 2 ? 'രണ്ടാം പകുതി' : 'ഒന്നാം പകുതി';
  var poss = g.phase === 'q' && g.cur ? g.cur.t : g.poss; // v2.3.0: the ball is with the team that answers next
  var h = '<div class="card score fscore" id="scoreboard"><div class="sbtop"><span class="sbteam ta">' + TC.a + ' ' + TN.a + (poss === 'a' && !g.pen ? ' ' + ballSvg(14) : '') + '</span><span class="sbruns" id="sbScore">' + g.sc.a + ' – ' + g.sc.b + '</span><span class="sbteam tb">' + (poss === 'b' && !g.pen ? ballSvg(14) + ' ' : '') + TN.b + ' ' + TC.b + '</span></div>' +
    '<div class="sbmeta"><span>' + half + '</span><span class="clockbig">⏱️ <b id="clk">' + clockTxt(g, now) + '</b> / 20:00</span><span class="small">' + esc(setShort(g.set)) + '</span></div>';
  if (g.pen) h += '<div class="pens"><div>' + TN.a + ' ' + penDots(g, 'a') + '</div><div>' + TN.b + ' ' + penDots(g, 'b') + '</div></div>';
  // field: the ball is near the goal it is shot at. Kickoff: towards the other goal. Save turn: towards THIS team's goal (the shot to save).
  var fp = poss, fg = false;
  if (g.phase === 'q' && g.cur && g.cur.sv) fp = T.other(g.cur.t);
  if (g.phase === 'res' && g.last && !g.last.pen) { if (g.last.k === 'goal' && g.last.by) { fp = g.last.by; fg = true; } else if (g.last.k === 'shot' || g.last.k === 'save') fp = g.last.t; }
  h += fieldSvg(fp, fg);
  var mt = modeTxt(g); if (mt) h += '<div class="fmode' + (g.phase === 'q' && g.cur && g.cur.sv ? ' sv' : '') + '" id="modeBar">' + mt + '</div>';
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
  return '<div class="card reslist" id="resList"><h3>📋 ' + (l.pen ? 'പെനാൽറ്റി കിക്ക്' : TN[l.t] + ': ആരൊക്കെ ശരിയാക്കി?') + '</h3><div class="rl-sum">✅ ' + okN + ' ശരി · ❌ ' + badN + ' തെറ്റ് / സമയം' + (offN ? ' · ➖ ' + offN + ' ഉത്തരം കൊടുത്തില്ല' : '') + '</div>' + rows + '</div>';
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
    var l = g.last, ids = Object.keys(l.qs || {}), wrong = ids.filter(function (id) { return l.ans[id] && !l.ans[id].ok; }), late = ids.filter(function (id) { return l.ans[id] && l.ans[id].t; });
    if (l.pen) {
      if (l.k === 'goal') h += '<div class="card goalbox center" id="resCard">' + goalSvg(70) + '<h2>⚽ പെനാൽറ്റി ഗോൾ! ' + TN[l.t] + '</h2><p>' + esc(nm(ids[0])) + ' ശരിയാക്കി</p></div>';
      else h += '<div class="card missbox center" id="resCard"><h2>🧤 പെനാൽറ്റി പാഴായി</h2><p>' + wrong.map(function (id) { return esc(nm(id)) + (l.ans[id].t ? ' (സമയം കഴിഞ്ഞു)' : ' തെറ്റിച്ചു'); }).join(', ') + '</p></div>';
    } else if (l.k === 'shot') h += '<div class="card shotbox center" id="resCard"><h2>⚽ ഷോട്ട്! ' + TN[l.t] + ' → ' + TN[T.other(l.t)] + '-യുടെ ഗോളിലേക്ക്</h2><p>' + TN[l.t] + '-ലെ എല്ലാവരും ശരിയാക്കി! ഇതുവരെ ഗോൾ അല്ല.</p><p class="small">ഇനി ' + TN[T.other(l.t)] + ': <b>🧤 സേവ് + തിരിച്ചടി</b>! എല്ലാവരും ശരിയാക്കിയാൽ സേവ്, തിരിച്ച് ' + TN[l.t] + '-യുടെ ഗോളിലേക്ക് ഷോട്ട്. ഒരാൾ തെറ്റിച്ചാൽ ' + TN[l.t] + '-യ്ക്ക് ഗോൾ.</p></div>';
    else if (l.k === 'save') h += '<div class="card savebox center" id="resCard"><h2>🧤 സേവ് + തിരിച്ചടി! ' + TN[l.t] + '</h2><p>' + TN[l.t] + '-ലെ എല്ലാവരും ശരിയാക്കി: ഷോട്ട് സേവ് ആയി, തിരിച്ച് ' + TN[T.other(l.t)] + '-യുടെ ഗോളിലേക്ക് ഷോട്ട്! ⚽</p><p class="small">ഇനി ' + TN[T.other(l.t)] + ' സേവ് + തിരിച്ചടി നടത്തണം.' + (l.rl > 1 ? ' · റാലി ' + l.rl : '') + '</p></div>';
    else { var by = l.by || T.other(l.t); h += '<div class="card goalbox center" id="resCard">' + goalSvg(70) + '<h2>⚽ ഗോൾ! ' + TN[by] + '</h2><p>' + TN[l.t] + ' ഗോൾ വഴങ്ങി' + (l.sv ? ' (സേവ് ചെയ്യാനായില്ല)' : '') + '</p><p>' + wrong.map(function (id) { return esc(nm(id)) + (l.ans[id].t ? ' (സമയം കഴിഞ്ഞു)' : ' തെറ്റിച്ചു'); }).join(', ') + '</p><p class="small">അടുത്ത കിക്കോഫ്: ' + TN[by] + '</p></div>'; }
    h += resList(l);
    return h;
  }
  if (g.phase !== 'q' || !g.cur) return '';
  var c = g.cur, ela = Math.max(0, now - c.at), lf = Math.max(0, T.ANS_MS - ela), ids2 = Object.keys(c.qs);
  var clk = '<span class="clock' + (lf <= 15000 ? ' low' : '') + '">⏱️ <span id="ansLeft">' + mmss(lf) + '</span></span>', bar = '<div class="tbar ftbar"><i id="ansBar" style="width:' + (100 * Math.min(1, ela / T.ANS_MS)) + '%"></i></div>';
  var head = c.pen ? '🎯 പെനാൽറ്റി: ' + TN[c.t] + ' · ' + esc(nm(ids2[0])) : c.sv ? '🧤 ' + TC[c.t] + ' ' + TN[c.t] + ': സേവ് + തിരിച്ചടി (' + ids2.length + ' പേർ)' : '⚽ ' + TC[c.t] + ' ' + TN[c.t] + ': കിക്കോഫ് ഷോട്ട് (' + ids2.length + ' പേർ)';
  var oT = TN[T.other(c.t)];
  var rule = c.pen ? 'ശരി = ഗോൾ.' : c.sv ? 'എല്ലാവരും ശരിയാക്കിയാൽ 🧤 സേവ് + തിരിച്ച് ' + oT + '-യുടെ ഗോളിലേക്ക് ഷോട്ട്. ഒരാൾ തെറ്റിച്ചാൽ ' + oT + '-യ്ക്ക് ഗോൾ.' : 'എല്ലാവരും ശരിയാക്കിയാൽ ' + oT + '-യുടെ ഗോളിലേക്ക് ⚽ ഷോട്ട് (ഉടൻ ഗോൾ അല്ല). ഒരാൾ തെറ്റിച്ചാൽ ' + oT + '-യ്ക്ക് ഗോൾ.';
  if (myTurn()) {
    var q2 = curQ(); localTurn();
    h += '<div class="card turnme" id="ansCard"><div class="tmh">⚽ <b>' + (c.pen ? 'നിങ്ങളുടെ പെനാൽറ്റി കിക്ക്!' : c.sv ? 'സേവ് + തിരിച്ചടി! നിങ്ങളുടെ ചോദ്യം!' : 'കിക്കോഫ് ഷോട്ട്! നിങ്ങളുടെ ചോദ്യം!') + '</b>' + clk + '</div>' + bar + '<div class="small">ഉത്തരം ടൈപ്പ് ചെയ്യൂ. <b>ഒരു മിനിറ്റ്</b>, ഒറ്റ അവസരം. ' + rule + '</div>' +
      (q2 && q2.img ? imgHtml(q2.img) : '') + '<div class="qread">' + esc(q2 ? q2.q : '') + '</div><form class="ansform" id="ansForm" autocomplete="off"><input id="ansIn" type="text" enterkeyhint="send" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" placeholder="ഉത്തരം ടൈപ്പ് ചെയ്യൂ…" aria-label="ഉത്തരം"><button class="btn gold big" type="submit" id="ansBtn">ഉറപ്പിക്കുക ✓</button></form></div>';
  } else if (c.qs[S.me]) {
    h += '<div class="card waitturn" id="doneCard"><div class="tmh">✅ ഉത്തരം കൊടുത്തു' + clk + '</div>' + bar + '<p>' + (S.myRes && S.myRes.key === stepKey(r) ? (S.myRes.ok ? 'ശരി! ' : 'തെറ്റായി. ') : '') + 'ടീമംഗങ്ങളുടെ ഉത്തരത്തിനായി കാത്തിരിക്കുന്നു…</p></div>';
  } else {
    h += '<div class="card waitturn" id="watchCard"><div class="tmh">' + head + clk + '</div>' + bar + '<p class="small">' + rule + '</p></div>';
  }
  h += '<div class="card att"><h3>' + head + '</h3>' + ids2.map(function (id) { var q = admin && !S.solo && !r.ap ? T.qOf(QS, c.qs[id]) : null; /* v2.5.0: a playing admin sees what a player sees */ return '<div class="prow"><span class="pn">' + esc(nm(id)) + (id === S.me ? ' (ഞാൻ)' : '') + (q ? '<small class="adq">' + esc(q.q) + ' → <b>' + esc(q.o[q.a]) + '</b></small>' : '') + '</span>' + ansState(g, id) + '</div>'; }).join('') + '</div>';
  return h;
}
function logTxt(l) { // v2.3.0
  var why = [l.w && l.w.length ? l.w.map(nm).map(esc).join(', ') + ' തെറ്റിച്ചു' : '', l.o && l.o.length ? l.o.map(nm).map(esc).join(', ') + ': സമയം കഴിഞ്ഞു' : ''].filter(Boolean).join(' · ');
  if (l.k === 'shot') return '⚽ ' + TN[l.t] + ' ഷോട്ട് അടിച്ചു → ' + TN[T.other(l.t)] + ' സേവ് ചെയ്യണം';
  if (l.k === 'save') return '🧤 ' + TN[l.t] + ' സേവ് + തിരിച്ചടി! → ' + TN[T.other(l.t)] + '-യുടെ ഗോളിലേക്ക് ഷോട്ട്';
  if (l.k === 'goal' && l.by) return '⚽ ഗോൾ ' + TN[l.by] + '! ' + TN[l.t] + ' ഗോൾ വഴങ്ങി' + (why ? ' (' + why + ')' : '');
  return l.k === 'goal' ? '⚽ ഗോൾ!' : '❌ ' + why + ', ബോൾ നഷ്ടം';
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
  h += '</div>' + (g.last && g.last.qs ? resList(g.last) : '') + (g.log ? logHtml(r) : '');
  if (S.solo) h += '<button class="btn gold" data-act="soloAgain">▶ വീണ്ടും കളിക്കുക</button>';
  else if (admin) h += '<button class="btn gold" data-act="reset">▶ അടുത്ത മാച്ച് (ലോബിയിലേക്ക്)</button>';
  else h += '<div class="card wait">⏳ അഡ്മിൻ അടുത്ത മാച്ച് തുടങ്ങുമ്പോൾ ഇവിടെ കാണാം.</div>';
  h += academyBtn() + '<button class="btn sec" data-act="leave">' + (S.solo ? 'ഹോമിലേക്ക്' : 'റൂം വിടുക') + '</button>';
  $('#result').innerHTML = h;
}
