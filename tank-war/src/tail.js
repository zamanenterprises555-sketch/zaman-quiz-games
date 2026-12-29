// ------------------------------------------------------------ Click & Action Handlers
document.addEventListener('click', function (ev) {
  var b = ev.target.closest('[data-act]'); if (!b) return;
  var a = b.dataset.act, r = S.room;
  if (a === 'toggleMute') { S.muted = !S.muted; LS.set('ztw_mute', S.muted); renderTop(); }
  else if (a === 'create') createRoom();
  else if (a === 'join') joinRoom(null, false);
  else if (a === 'joinSpec') joinRoom(null, true);
  else if (a === 'rejoin') { var ses = LS.get('ztw_session'); if (ses && ses.code) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
  else if (a === 'forget') { LS.del('ztw_session'); render(); }
  else if (a === 'solo') startSolo();
  else if (a === 'resumeSolo') resumeSolo();
  else if (a === 'soloAgain') { var as = $('#againSet'); if (as && as.value && setOk(as.value)) { S.homeSet = as.value; LS.set('ztw_set105', S.homeSet); } startSolo(); }
  else if (a === 'homeSet') { S.homeSet = b.dataset.set; LS.set('ztw_set105', S.homeSet); render(); }
  else if (a === 'roomSet') dispatch({ type: 'set', set: b.dataset.set });
  else if (a === 'role') {
    var ph = '';
    if (b.dataset.r === 'r' && $('#lobPh')) {
      ph = T.cleanPh($('#lobPh').value);
      if (!T.validPh(ph)) return toast('10 അക്ക മൊബൈൽ നമ്പർ നൽകുക (6, 7, 8, 9 ൽ തുടങ്ങണം)');
      LS.set('zrr_phone', ph);
    }
    dispatch({ type: 'role', r: b.dataset.r, ph: ph });
  }
  else if (a === 'kick') dispatch({ type: 'kick', pid: b.dataset.id });
  else if (a === 'start') dispatch({ type: 'start', seed: (Math.random() * 4294967295) >>> 0 });
  else if (a === 'pickTarget') {
    dispatch({ type: 'selectTarget', target: b.dataset.id }).then(function (ok) { if (ok) SFX.lock(); });
  }
  else if (a === 'cancelTarget') {
    dispatch({ type: 'cancelTarget' });
  }
  else if (a === 'peek') {
    startPeek();
  }
  else if (a === 'shoot') {
    if (S.shooting || S.judging || S.readLeft > 0 || S.peekLeft > 0) return;
    // Flush any pending IME composition and read the live DOM value
    S.composing = false;
    var qaEl = $('#twQAIn');
    if (qaEl) qaEl._twComp = false;
    syncTypedFromDom();

    function fireVerifiedShot(targetId, text, qTxt, aTxt, conceptOk) {
      var payload = { type: 'shoot', target: targetId, text: text, q: qTxt, a: aTxt, conceptOk: !!conceptOk };
      if (S.solo) {
        try {
          dispatch(payload);
        } catch (e) {
          console.warn('solo shoot', e);
          toast('⚠️ ഷൂട്ട് ചെയ്യാൻ പറ്റിയില്ല — വീണ്ടും ശ്രമിക്കൂ!');
        }
        return;
      }
      S.shooting = true;
      S.shootTarget = targetId;
      var sBtn = $('#twShootBtn');
      if (sBtn) { sBtn.disabled = true; sBtn.textContent = '🚀 ഷൂട്ട് ചെയ്യുന്നു…'; }
      clearTimeout(S.shootTimer);
      S.shootTimer = setTimeout(function () {
        if (!S.shooting) return;
        clearShootState();
        updateTypingUi();
        toast('⚠️ നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — ഒരിക്കൽ കൂടി Shoot അമർത്തൂ!');
      }, 4000);
      try {
        dispatch(payload).then(function () {
          clearShootState();
          updateTypingUi();
        }, function () {
          clearShootState();
          updateTypingUi();
        });
      } catch (e) {
        console.warn('mp shoot', e);
        clearShootState();
        updateTypingUi();
        toast('⚠️ ഷൂട്ട് ചെയ്യാൻ പറ്റിയില്ല — വീണ്ടും ശ്രമിക്കൂ!');
      }
    }

    // 1) Check target/alive/shield validity first
    var baseChk = T.canShoot(r, S.me, S.typedQA || '', QS, serverNow(), true);
    if (!baseChk.ok) {
      toast(baseChk.reason || '❌ ഇപ്പോൾ ഷൂട്ട് ചെയ്യാൻ കഴിയില്ല');
      updateTypingUi();
      return;
    }

    // 2) Fast path: exact match fires in 0ms without network call
    var exactChk = T.canShoot(r, S.me, S.typedQA || '', QS, serverNow(), false);
    if (exactChk.ok) {
      fireVerifiedShot(exactChk.target, S.typedQA, exactChk.match.q, exactChk.match.a, false);
      return;
    }

    // 3) AI Concept Check path (Malayalam / English / Manglish)
    var typedNow = S.typedQA || '';
    if (typedNow.replace(/\s+/g, '').length < 10) {
      toast('ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം കുറച്ചുകൂടി വ്യക്തമായി എഴുതൂ!');
      updateTypingUi();
      return;
    }
    var reqKey = S.typingKey;
    var reqTarget = baseChk.target;
    var reqQa = baseChk.qa;
    S.judging = true;
    applyMemoryUi();
    updateTypingUi();

    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    S.judgeAbort = ctrl;
    var abortedByTimeout = false;
    var tId = setTimeout(function () {
      abortedByTimeout = true;
      if (ctrl) { try { ctrl.abort(); } catch (e) {} }
    }, 6000);

    fetch(JUDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: reqQa.q, answer: reqQa.a, typed: typedNow }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    }).then(function (res) {
      clearTimeout(tId);
      S.judging = false;
      S.judgeAbort = null;
      if (S.typingKey !== reqKey) return;
      if (res && res.ok) {
        fireVerifiedShot(reqTarget, typedNow, reqQa.q, reqQa.a, true);
      } else {
        applyMemoryUi();
        updateTypingUi();
        toast((res && res.hint) || '❌ ആശയം ശരിയായില്ല — ഒന്ന് Peek ചെയ്ത് നോക്കൂ!');
      }
    }).catch(function (err) {
      clearTimeout(tId);
      S.judging = false;
      S.judgeAbort = null;
      if (S.typingKey !== reqKey) return;
      console.warn('judge fallback', abortedByTimeout ? 'timeout' : err);
      var fb = T.localConceptFallback(typedNow, reqQa);
      if (fb.ok) {
        fireVerifiedShot(reqTarget, typedNow, reqQa.q, reqQa.a, true);
      } else {
        applyMemoryUi();
        updateTypingUi();
        toast(fb.hint || '⚠️ നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — വീണ്ടും ശ്രമിക്കൂ!');
      }
    });
  }
  else if (a === 'endGame') {
    if (confirm('കളി ഇപ്പോൾ അവസാനിപ്പിച്ച് ഏറ്റവും കൂടുതൽ പോയിന്റ് ഉള്ള ആളിനെ വിന്നർ ആക്കണോ?')) {
      dispatch({ type: 'endGame' });
    }
  }
  else if (a === 'reset') dispatch({ type: 'reset' });
  // v1.0.1: Super Admin / Admin / question-maker buttons (same actions as Cricket / Football / Treasure)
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
  else if (a === 'addqRace') openRaceEditor();
  else if (a === 'sheetClose') closeSheet();
  else if (a === 'claimRoom') { S.claimFailed = false; if (S.room && S.room.status !== 'lobby' && !confirm('ഈ റൂം ഏറ്റെടുക്കണോ?')) return; claimRoom(); }
  else if (a === 'leave') leave();
  else if (a === 'copyLink' && r) copy(baseUrl() + '?room=' + r.code, 'റൂം ലിങ്ക് കോപ്പി ചെയ്തു');
  else if (a === 'myLink' && r) { var s2 = LS.get('ztw_session'); if (s2) copy(baseUrl() + '?r=' + r.code + '&p=' + S.me + '&k=' + s2.tok, 'റീജോയിൻ ലിങ്ക് കോപ്പി ചെയ്തു'); }
});

document.getElementById('sheet').addEventListener('click', function (ev) { if (ev.target.id === 'sheet') closeSheet(); });
function copy(t, msg) {
  var done = function () { toast(msg || 'ലിങ്ക് കോപ്പി ചെയ്തു', true); };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { prompt('കോപ്പി ചെയ്യുക', t); });
  else prompt('കോപ്പി ചെയ്യുക', t);
}

// ------------------------------------------------------------ Live Timer Tick (Shield countdowns + Solo Bots)
function tick() {
  var r = S.room;
  if (!r || r.status !== 'playing' || !r.g) return;
  if (S.solo) botTick(serverNow());
  // Refresh shield countdowns & FX cleanly without disturbing typing inputs
  if (S.typingKey) updateTypingUi();
  var now = serverNow(), ts = r.g.tanks || {};
  var anyShield = Object.keys(ts).some(function (id) { return ts[id] && ts[id].alive && (ts[id].shieldUntil || 0) > now - 1000; });
  if (anyShield || (S.fxShot && Date.now() < S.fxUntil + 500) || (S.noticeMsg && Date.now() < S.noticeUntil + 500)) {
    renderGame();
  }
}

// ------------------------------------------------------------ Boot (matches Repair Rally / Football / Treasure)
function boot() {
  S.tick = setInterval(tick, 400);
  watchCustom();
  if (db) {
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
    else { var ses = LS.get('ztw_session'); if (ses && ses.code && !ses.left) connect(ses.code, ses.pid, ses.name, ses.tok, false, ses.ph); }
    setTimeout(cleanupOld, 4000);
  }
}
boot();

// v1.0.5: result-screen set dropdowns
document.addEventListener('change', function (ev) {
  var t = ev.target; if (!t) return;
  if (t.id === 'againSet') { if (setOk(t.value)) { S.homeSet = t.value; LS.set('ztw_set105', S.homeSet); } }
  else if (t.id === 'resSet') { if (S.room && !S.solo && setOk(t.value) && t.value !== S.room.set) dispatch({ type: 'set', set: t.value }); }
});
})();
