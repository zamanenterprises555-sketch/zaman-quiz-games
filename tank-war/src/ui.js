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
