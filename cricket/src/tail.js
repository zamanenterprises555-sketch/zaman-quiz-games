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
