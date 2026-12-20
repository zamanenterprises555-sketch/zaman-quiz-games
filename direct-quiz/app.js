/* Direct Q&A Quiz + Add Q&A List. Data: shared classroom node /zamanClassroom (directQaApproved, directQaPending, config/adminPin).
 * Never touches the Quiz Games room paths. REST only (no SDK needed). */
(function () {
  'use strict';
  var DB = 'https://zaman-6587f-default-rtdb.firebaseio.com/zamanClassroom/';
  try { var emu = JSON.parse(localStorage.getItem('zdq_emu') || 'null'); if (emu && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) DB = 'http://' + emu.h + ':' + emu.p + '/zamanClassroom/'; } catch (e) {}
  var Z = window.ZDirectAnswer;
  var $ = function (id) { return document.getElementById(id); };

  var BUILTIN = [
    { id: 'b1', question: 'USB charger-ന്റെ സാധാരണ output voltage എത്ര?', answer: '5V, 5 volt, 5 വോൾട്ട്', category: 'Charging' },
    { id: 'b2', question: 'ഫോൺ ബാറ്ററിയുടെ (Li-ion) സാധാരണ nominal voltage എത്ര?', answer: '3.7V, 3.8V, 3.7 volt', category: 'Battery' },
    { id: 'b3', question: 'PMIC എന്നതിന്റെ full form എന്ത്?', answer: 'Power Management IC, Power Management Integrated Circuit', category: 'IC' },
    { id: 'b4', question: 'ചാർജ് (വൈദ്യുതി) സൂക്ഷിച്ചു വെക്കുന്ന component ഏത്?', answer: 'Capacitor, cap, കപ്പാസിറ്റർ', category: 'Components' },
    { id: 'b5', question: 'വൈദ്യുത പ്രവാഹത്തെ തടസ്സപ്പെടുത്തുന്ന (resistance) component ഏത്?', answer: 'Resistor, റെസിസ്റ്റർ', category: 'Components' },
    { id: 'b6', question: 'കറന്റ് ഒരു ദിശയിൽ മാത്രം കടത്തിവിടുന്ന component ഏത്?', answer: 'Diode, ഡയോഡ്', category: 'Components' },
    { id: 'b7', question: 'Multimeter-ൽ continuity (ബീപ്പ്) മോഡിൽ short ഉണ്ടെങ്കിൽ സാധാരണ ഏത് റീഡിംഗ് കാണും?', answer: '0, 0 ohm, 0.000, ബീപ്പ്, beep', category: 'Multimeter' },
    { id: 'b8', question: 'Multimeter-ൽ open circuit ആണെങ്കിൽ കാണുന്ന റീഡിംഗ് ഏത്?', answer: 'OL, open loop, 1', category: 'Multimeter' },
    { id: 'b9', question: 'OVP എന്നതിന്റെ full form എന്ത്?', answer: 'Over Voltage Protection', category: 'Charging' },
    { id: 'b10', question: 'VBAT എന്നാൽ എന്ത്?', answer: 'Battery Voltage, ബാറ്ററി വോൾട്ടേജ്', category: 'Power' },
    { id: 'b11', question: 'VBUS എന്നത് ഏത് വോൾട്ടേജ് ആണ്? (charger-ൽ നിന്ന് വരുന്നത്)', answer: 'USB Voltage, charger voltage, 5V', category: 'Charging' },
    { id: 'b12', question: 'Resistance അളക്കുന്ന യൂണിറ്റ് ഏത്?', answer: 'Ohm, Ω, ഓം', category: 'Units' },
    { id: 'b13', question: 'ബാറ്ററി കപ്പാസിറ്റി അളക്കുന്ന യൂണിറ്റ് ഏത്?', answer: 'mAh, milliampere hour', category: 'Units' },
    { id: 'b14', question: 'കുറഞ്ഞ DC voltage ഉയർന്ന DC voltage ആക്കി മാറ്റുന്ന converter ഏത്? (ഉദാ: backlight)', answer: 'Boost converter, boost, ബൂസ്റ്റ്', category: 'Power' },
    { id: 'b15', question: 'കൂടിയ DC voltage കുറഞ്ഞ DC voltage ആക്കി മാറ്റുന്ന converter ഏത്?', answer: 'Buck converter, buck, ബക്ക്', category: 'Power' }
  ];

  function api(method, path, body) {
    var opt = { method: method, cache: 'no-store' };
    if (body !== undefined) { opt.headers = { 'Content-Type': 'application/json' }; opt.body = JSON.stringify(body); }
    return fetch(DB + path + '.json', opt).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function toList(obj) {
    if (!obj || typeof obj !== 'object') return [];
    return Object.keys(obj).map(function (k) { var v = obj[k] || {}; if (typeof v !== 'object') return null; v.id = v.id || k; v._key = k; return v; })
      .filter(function (v) { return v && v.question && v.answer; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safeImg(s) { return typeof s === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ''; }

  /* ---------------- tabs ---------------- */
  function showTab(t) {
    $('play').hidden = t !== 'play'; $('add').hidden = t !== 'add';
    $('tabPlay').classList.toggle('on', t === 'play'); $('tabAdd').classList.toggle('on', t === 'add');
    $('scoreBox').style.visibility = t === 'play' ? '' : 'hidden';
    if (t === 'add' && isAdmin()) loadAdminLists();
    try { history.replaceState(null, '', t === 'add' ? '?add=1' : location.pathname); } catch (e) {}
  }
  $('tabPlay').onclick = function () { showTab('play'); };
  $('tabAdd').onclick = function () { showTab('add'); };

  /* ---------------- play ---------------- */
  var deck = [], pos = 0, score = 0, streak = 0, answered = false, usingBuiltin = true;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function loadQuestions(keepShuffle) {
    return api('GET', 'directQaApproved').then(function (d) {
      var list = toList(d);
      usingBuiltin = !list.length;
      deck = list.length ? list : BUILTIN.slice();
      $('src').textContent = usingBuiltin ? 'Built-in ചോദ്യങ്ങൾ' : 'Teacher approve ചെയ്ത ചോദ്യങ്ങൾ';
    }).catch(function () {
      deck = BUILTIN.slice(); usingBuiltin = true;
      $('src').textContent = 'ഓഫ്‌ലൈൻ · Built-in ചോദ്യങ്ങൾ';
    }).then(function () { shuffle(deck); pos = 0; render(); });
  }
  function render() {
    answered = false;
    var q = deck[pos];
    $('qNo').textContent = (pos + 1) + ' / ' + deck.length;
    $('fb').textContent = ''; $('fb').className = 'fb';
    $('revealBox').hidden = true;
    $('ansIn').value = ''; $('ansIn').disabled = false; $('checkBtn').disabled = false;
    if (!q) { $('qText').textContent = 'ചോദ്യങ്ങൾ ഇല്ല'; return; }
    $('qText').textContent = q.question;
    $('qCat').hidden = !q.category; $('qCat').textContent = q.category || '';
    var img = safeImg(q.imageBase64);
    $('qImg').hidden = !img; if (img) $('qImg').src = img; else $('qImg').removeAttribute('src');
    setTimeout(function () { try { $('ansIn').focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  function setScore() { $('score').textContent = score; $('streak').textContent = streak; }
  function check() {
    var q = deck[pos]; if (!q || answered) return;
    var typed = $('ansIn').value;
    if (!typed.trim()) { $('fb').textContent = 'ഉത്തരം ടൈപ്പ് ചെയ്യൂ'; $('fb').className = 'fb info'; return; }
    var r = Z.check(typed, q.answer);
    if (r.ok) {
      answered = true; score++; streak++;
      $('fb').textContent = '✅ ശരി! Very good!'; $('fb').className = 'fb good';
      $('ansIn').disabled = true;
    } else {
      streak = 0;
      $('fb').textContent = '❌ ശരിയല്ല. വീണ്ടും ശ്രമിക്കൂ, അല്ലെങ്കിൽ Reveal Answer അമർത്തൂ.'; $('fb').className = 'fb bad';
    }
    setScore();
  }
  $('checkBtn').onclick = check;
  $('ansIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (answered) next(); else check(); } });
  $('revealBtn').onclick = function () {
    var q = deck[pos]; if (!q) return;
    $('revealAns').textContent = q.answer;
    $('revealBox').hidden = false;
    if (!answered) { streak = 0; setScore(); }
  };
  function next() { if (!deck.length) return; pos = (pos + 1) % deck.length; if (pos === 0) shuffle(deck); render(); }
  $('nextBtn').onclick = next;
  $('shuffleBtn').onclick = function () { shuffle(deck); pos = 0; render(); };
  $('resetBtn').onclick = function () { score = 0; streak = 0; setScore(); };
  $('qImg').onclick = function () { $('zoomImg').src = this.src; $('zoom').hidden = false; };
  $('zoom').onclick = function () { $('zoom').hidden = true; };

  /* ---------------- image ---------------- */
  var singleImg = '';
  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var max = 640, w = im.naturalWidth, h = im.naturalHeight, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        var q = 0.75, out = c.toDataURL('image/jpeg', q);
        while (out.length > 160000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
        resolve(out);
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      im.src = url;
    });
  }
  $('sImg').onchange = function () {
    var f = this.files && this.files[0]; singleImg = '';
    if (!f) { $('sPrev').hidden = true; return; }
    compress(f).then(function (d) { singleImg = d; $('sPrev').src = d; $('sPrev').hidden = false; }).catch(function () { msg('ചിത്രം വായിക്കാൻ കഴിഞ്ഞില്ല', 'bad'); });
  };

  /* ---------------- admin / student ---------------- */
  var adminPin = null;
  function isAdmin() { return adminPin !== null; }
  function storedPin() { try { return sessionStorage.getItem('zdq_admin'); } catch (e) { return null; } }
  function getServerPin() { return api('GET', 'config/adminPin').then(function (p) { return p == null || p === '' ? '1234' : String(p); }); }
  function setAdminUI() {
    $('modeAdmin').hidden = !isAdmin(); $('modeStudent').hidden = isAdmin();
    $('adminPanel').hidden = !isAdmin(); $('pinRow').hidden = true;
    $('sSave').textContent = isAdmin() ? '➕ ഗെയിമിലേക്ക് ചേർക്കുക' : '📤 Teacher-ന് അയക്കുക';
    $('bSave').textContent = isAdmin() ? '➕ ലിസ്റ്റ് ഗെയിമിലേക്ക് ചേർക്കുക' : '📤 ലിസ്റ്റ് Teacher-ന് അയക്കുക';
  }
  $('adminOpen').onclick = function () { $('pinRow').hidden = false; $('pinIn').value = ''; $('pinIn').focus(); };
  function tryPin() {
    var p = $('pinIn').value.trim();
    getServerPin().then(function (real) {
      if (p && p === real) {
        adminPin = p; try { sessionStorage.setItem('zdq_admin', p); } catch (e) {}
        $('pinMsg').textContent = ''; setAdminUI(); loadAdminLists();
      } else { $('pinMsg').textContent = '❌ PIN ശരിയല്ല'; $('pinMsg').className = 'fb bad'; }
    }).catch(function () { $('pinMsg').textContent = 'PIN പരിശോധിക്കാൻ ഇന്റർനെറ്റ് വേണം'; $('pinMsg').className = 'fb info'; });
  }
  $('pinOk').onclick = tryPin;
  $('pinIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); tryPin(); } });
  $('adminOut').onclick = function () { adminPin = null; try { sessionStorage.removeItem('zdq_admin'); } catch (e) {} setAdminUI(); };
  try { $('stuName').value = localStorage.getItem('zdq_name') || ''; } catch (e) {}
  $('stuName').onchange = function () { try { localStorage.setItem('zdq_name', this.value.trim()); } catch (e) {} };

  function msg(t, cls) { $('addMsg').textContent = t; $('addMsg').className = 'fb ' + (cls || 'info'); }

  function newId() { return 'dq' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function savePairs(pairs, img) {
    if (!pairs.length) return Promise.resolve(0);
    var admin = isAdmin(), node = admin ? 'directQaApproved' : 'directQaPending';
    var name = admin ? 'Admin' : ($('stuName').value.trim() || 'Student');
    if (!admin) { try { localStorage.setItem('zdq_name', $('stuName').value.trim()); } catch (e) {} }
    var authorId = '';
    if (!admin) { try { authorId = localStorage.getItem('zdq_sid') || ''; if (!authorId) { authorId = 's' + Math.random().toString(36).slice(2, 10); localStorage.setItem('zdq_sid', authorId); } } catch (e) { authorId = 's0'; } }
    var updates = {}, now = Date.now();
    pairs.forEach(function (p, i) {
      var id = newId();
      var rec = { id: id, question: String(p.question).slice(0, 500), answer: String(p.answer).slice(0, 300), category: String(p.category || '').slice(0, 40), authorName: name };
      if (img && pairs.length === 1) rec.imageBase64 = img;
      if (admin) rec.approvedAt = now + i; else { rec.authorId = authorId; rec.createdAt = now + i; }
      updates[id] = rec;
    });
    return api('PATCH', node, updates).then(function () { return pairs.length; });
  }
  function afterSave(n) {
    if (isAdmin()) { msg('✅ ' + n + ' ചോദ്യം ഗെയിമിലേക്ക് ചേർത്തു', 'good'); loadAdminLists(); loadQuestions(); }
    else msg('✅ ' + n + ' ചോദ്യം അയച്ചു. Sent for Teacher Approval — Teacher approve ചെയ്താൽ ഗെയിമിൽ വരും.', 'good');
  }

  $('sSave').onclick = function () {
    var q = $('sQ').value.trim(), a = $('sA').value.trim();
    if (!q || !a) { msg('ചോദ്യവും ഉത്തരവും രണ്ടും എഴുതണം', 'bad'); return; }
    msg('സേവ് ചെയ്യുന്നു…', 'info');
    savePairs([{ question: q, answer: a, category: $('sCat').value.trim() }], singleImg).then(function (n) {
      afterSave(n); $('sQ').value = ''; $('sA').value = ''; singleImg = ''; $('sImg').value = ''; $('sPrev').hidden = true;
    }).catch(function () { msg('❌ സേവ് ആയില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കൂ.', 'bad'); });
  };

  function bulkPairs() {
    var r = Z.parseBulk($('bTxt').value), cat = $('bCat').value.trim();
    r.pairs.forEach(function (p) { p.category = cat; });
    return r;
  }
  function showBulk() {
    var r = bulkPairs(), box = $('bList');
    box.hidden = false;
    box.innerHTML = r.pairs.map(function (p, i) { return '<div class="item"><div class="iq">' + (i + 1) + '. ' + esc(p.question) + '</div><div class="ia">➜ ' + esc(p.answer) + '</div></div>'; }).join('') +
      (r.bad.length ? '<p class="fb bad">⚠ വരി ' + r.bad.join(', ') + ' മനസ്സിലായില്ല (ചോദ്യം = ഉത്തരം എന്ന രീതിയിൽ എഴുതൂ)</p>' : '') +
      (!r.pairs.length && !r.bad.length ? '<p class="muted">ലിസ്റ്റ് ശൂന്യമാണ്</p>' : '');
    return r;
  }
  $('bPrev').onclick = showBulk;
  $('bSave').onclick = function () {
    var r = showBulk();
    if (!r.pairs.length) { msg('ചേർക്കാൻ ചോദ്യങ്ങളില്ല', 'bad'); return; }
    msg('സേവ് ചെയ്യുന്നു…', 'info');
    savePairs(r.pairs).then(function (n) { afterSave(n); $('bTxt').value = ''; $('bList').hidden = true; }).catch(function () { msg('❌ സേവ് ആയില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കൂ.', 'bad'); });
  };

  /* ---------------- admin lists ---------------- */
  function itemHtml(v, kind) {
    var img = safeImg(v.imageBase64);
    return '<div class="item" data-kind="' + kind + '" data-key="' + esc(v._key) + '">' +
      '<div class="view"><div class="iq">' + esc(v.question) + '</div><div class="ia">➜ ' + esc(v.answer) + '</div>' +
      '<div class="who">' + esc(v.category || '') + (v.authorName ? ' · ' + esc(v.authorName) : '') + '</div>' +
      (img ? '<img src="' + img + '" alt="">' : '') +
      '<div class="btns">' +
      (kind === 'pend' ? '<button class="btn ok" data-a="approve">✅ Approve</button>' : '') +
      '<button class="btn" data-a="edit">✏ Edit</button>' +
      '<button class="btn bad" data-a="del">' + (kind === 'pend' ? '❌ Reject' : '🗑 Delete') + '</button>' +
      '</div></div>'
      +
      '<div class="edit" hidden><label class="lbl">ചോദ്യം</label><textarea class="inp eQ" rows="2">' + esc(v.question) + '</textarea>' +
      '<label class="lbl">ഉത്തരം</label><input class="inp eA" type="text" value="' + esc(v.answer) + '">'
      +
      '<div class="btns"><button class="btn ok" data-a="save">' + (kind === 'pend' ? '💾 Save &amp; Approve' : '💾 Save') + '</button><button class="btn" data-a="cancel">Cancel</button></div></div>' +
      '</div>';
  }
  var cache = { pend: {}, appr: {} };
  function loadAdminLists() {
    if (!isAdmin()) return;
    Promise.all([api('GET', 'directQaPending'), api('GET', 'directQaApproved')]).then(function (res) {
      var p = toList(res[0]).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
      var a = toList(res[1]).sort(function (x, y) { return (y.approvedAt || 0) - (x.approvedAt || 0); });
      cache.pend = {}; p.forEach(function (v) { cache.pend[v._key] = v; });
      cache.appr = {}; a.forEach(function (v) { cache.appr[v._key] = v; });
      $('pendCount').textContent = p.length; $('apprCount').textContent = a.length;
      $('pendList').innerHTML = p.length ? p.map(function (v) { return itemHtml(v, 'pend'); }).join('') : '<p class="muted">കാത്തിരിക്കുന്ന ചോദ്യങ്ങളില്ല</p>';
      $('apprList').innerHTML = a.length ? a.map(function (v) { return itemHtml(v, 'appr'); }).join('') : '<p class="muted">ഇപ്പോൾ Built-in ചോദ്യങ്ങളാണ് ഗെയിമിൽ. ഇവിടെ ചേർക്കുന്നവ ഗെയിമിൽ വരും.</p>';
    }).catch(function () { msg('ലിസ്റ്റ് ലോഡ് ചെയ്യാനായില്ല', 'bad'); });
  }
  function approve(v, q, a) {
    var rec = { id: v._key, question: q, answer: a, category: v.category || '', authorName: v.authorName || 'Student', approvedAt: Date.now() };
    if (safeImg(v.imageBase64)) rec.imageBase64 = v.imageBase64;
    return api('PUT', 'directQaApproved/' + encodeURIComponent(v._key), rec).then(function () { return api('DELETE', 'directQaPending/' + encodeURIComponent(v._key)); });
  }
  $('adminPanel').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var item = b.closest('.item'), kind = item.getAttribute('data-kind'), key = item.getAttribute('data-key');
    var v = (kind === 'pend' ? cache.pend : cache.appr)[key]; if (!v) return;
    var act = b.getAttribute('data-a');
    var done = function () { loadAdminLists(); loadQuestions(); };
    var fail = function () { msg('❌ ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിക്കൂ.', 'bad'); };
    if (act === 'edit') { item.querySelector('.edit').hidden = false; item.querySelector('.view').hidden = true; }
    else if (act === 'cancel') { item.querySelector('.edit').hidden = true; item.querySelector('.view').hidden = false; }
    else if (act === 'approve') approve(v, v.question, v.answer).then(function () { msg('✅ Approve ചെയ്തു — ഗെയിമിൽ വന്നു', 'good'); done(); }).catch(fail);
    else if (act === 'save') {
      var q = item.querySelector('.eQ').value.trim(), a = item.querySelector('.eA').value.trim();
      if (!q || !a) { msg('ചോദ്യവും ഉത്തരവും രണ്ടും വേണം', 'bad'); return; }
      if (kind === 'pend') approve(v, q, a).then(function () { msg('✅ തിരുത്തി Approve ചെയ്തു', 'good'); done(); }).catch(fail);
      else api('PATCH', 'directQaApproved/' + encodeURIComponent(key), { question: q, answer: a }).then(function () { msg('✅ തിരുത്തി സേവ് ചെയ്തു', 'good'); done(); }).catch(fail);
    } else if (act === 'del') {
      if (!confirm(kind === 'pend' ? 'ഈ ചോദ്യം Reject ചെയ്യണോ?' : 'ഈ ചോദ്യം ഗെയിമിൽ നിന്ന് Delete ചെയ്യണോ?')) return;
      api('DELETE', (kind === 'pend' ? 'directQaPending/' : 'directQaApproved/') + encodeURIComponent(key)).then(function () { msg(kind === 'pend' ? 'Reject ചെയ്തു' : 'Delete ചെയ്തു', 'info'); done(); }).catch(fail);
    }
  });

  /* ---------------- start ---------------- */
  setScore();
  var sp = storedPin();
  if (sp) getServerPin().then(function (real) { if (sp === real) { adminPin = sp; setAdminUI(); if (!$('add').hidden) loadAdminLists(); } }).catch(function () {});
  setAdminUI();
  loadQuestions();
  if (/[?&]add=1/.test(location.search) || location.hash === '#add') showTab('add');
})();
