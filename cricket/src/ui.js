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
