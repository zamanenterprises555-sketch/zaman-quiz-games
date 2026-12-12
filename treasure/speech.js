/* Zaman Treasure Hunt - reading check + spoken answer (Web Speech API, Chrome). No server, no cost.
 * Reading: both sides are normalised (punctuation, ZWJ/ZWNJ, chillu forms, spaces, Malayalam digits and number words)
 * and compared WORD BY WORD. Every written word must be heard (in order); there is no "close enough" pass for a word.
 * An English word written in English letters may come back from the Malayalam recogniser in Malayalam letters, so for
 * those words only, the Malayalam letters are turned into English sounds and must give the same sound key.
 * Test hook: localStorage zth_mock = "1" -> a fake microphone; ZTH.say('text') gives it what was "heard". */
(function (root) {
  'use strict';
  var CHILLU = { '\u0D7A': '\u0D23\u0D4D', '\u0D7B': '\u0D28\u0D4D', '\u0D7C': '\u0D30\u0D4D', '\u0D7D': '\u0D32\u0D4D', '\u0D7E': '\u0D33\u0D4D', '\u0D7F': '\u0D15\u0D4D', '\u0D54': '\u0D2E\u0D4D', '\u0D55': '\u0D2F\u0D4D', '\u0D56': '\u0D34\u0D4D', '\u0D4E': '\u0D30\u0D4D' };
  var NUMW = { 'പൂജ്യം': '0', 'ഒന്ന്': '1', 'രണ്ട്': '2', 'മൂന്ന്': '3', 'നാല്': '4', 'അഞ്ച്': '5', 'ആറ്': '6', 'ഏഴ്': '7', 'എട്ട്': '8', 'ഒമ്പത്': '9', 'ഒൻപത്': '9', 'പത്ത്': '10', 'നൂറ്': '100',
    'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10', 'hundred': '100' };
  function norm(s) {
    s = String(s || '').normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '');
    s = s.replace(/[\u0D7A-\u0D7F\u0D54-\u0D56\u0D4E]/g, function (c) { return CHILLU[c]; });
    s = s.replace(/[\u0D66-\u0D6F]/g, function (c) { return String(c.charCodeAt(0) - 0x0D66); });
    s = s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
    return s.normalize('NFC');
  }
  function words(s) { var n = norm(s); return n ? n.split(' ').map(function (w) { return NUMW[w] || w; }) : []; }
  function isLatin(w) { return /^[a-z0-9]+$/.test(w); }
  // rough English sound of a Malayalam word (only used for words written in English letters in the question)
  var ML = { 'അ': 'a', 'ആ': 'a', 'ഇ': 'i', 'ഈ': 'i', 'ഉ': 'u', 'ഊ': 'u', 'ഋ': 'ri', 'എ': 'e', 'ഏ': 'e', 'ഐ': 'ai', 'ഒ': 'o', 'ഓ': 'o', 'ഔ': 'au',
    'ാ': 'a', 'ി': 'i', 'ീ': 'i', 'ു': 'u', 'ൂ': 'u', 'ൃ': 'ri', 'െ': 'e', 'േ': 'e', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'o', 'ൌ': 'au', 'ൗ': 'au', 'ം': 'm', 'ഃ': 'h',
    'ക': 'k', 'ഖ': 'k', 'ഗ': 'g', 'ഘ': 'g', 'ങ': 'n', 'ച': 'ch', 'ഛ': 'ch', 'ജ': 'j', 'ഝ': 'j', 'ഞ': 'n', 'ട': 't', 'ഠ': 't', 'ഡ': 'd', 'ഢ': 'd', 'ണ': 'n',
    'ത': 't', 'ഥ': 't', 'ദ': 'd', 'ധ': 'd', 'ന': 'n', 'പ': 'p', 'ഫ': 'f', 'ബ': 'b', 'ഭ': 'b', 'മ': 'm', 'യ': 'y', 'ര': 'r', 'ല': 'l', 'വ': 'v', 'ശ': 's', 'ഷ': 's', 'സ': 's', 'ഹ': 'h', 'ള': 'l', 'ഴ': 'l', 'റ': 'r' };
  var CONS = /[\u0D15-\u0D39]/;
  function roman(w, plain) {
    w = String(w).replace(/\u0D31\u0D4D\u0D31/g, '\u0D1F'); if (!plain) w = w.replace(/\u0D28\u0D4D\u0D31/g, '\u0D28\u0D4D\u0D1F'); // റ്റ = t, ന്റ = nt (or nr)
    var out = '', ch = Array.from(w);
    for (var i = 0; i < ch.length; i++) {
      var c = ch[i], m = ML[c]; if (c === '\u0D4D') continue; if (m == null) { out += c; continue; }
      out += m;
      if (CONS.test(c)) { var nx = ch[i + 1]; if (!nx || (!/[\u0D3E-\u0D4D\u0D57]/.test(nx))) out += 'a'; }
    }
    return out;
  }
  // sound key: consonant skeleton (vowels dropped, similar sounds joined)
  function key(w) {
    return String(w).toLowerCase().replace(/ph/g, 'f').replace(/ck|q|c(?=[aou]|$|[^eiyh])/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/x/g, 'ks').replace(/w/g, 'v').replace(/z/g, 's').replace(/th/g, 't').replace(/sh/g, 's').replace(/ch/g, 's').replace(/j/g, 'g')
      .replace(/d/g, 't').replace(/g/g, 'k').replace(/b/g, 'p')
      .replace(/[aeiouyh]/g, '').replace(/(.)\1+/g, '$1');
  }
  function same(want, heard) {
    if (want === heard) return true;
    if (isLatin(want) && !isLatin(heard) && /[\u0D00-\u0D7F]/.test(heard)) { var k = key(want); return k.length >= 1 && (k === key(roman(heard)) || k === key(roman(heard, 1))); }
    return false;
  }
  // word-by-word check; returns {ok, miss:[index of written words not heard]} using the best of the alternatives
  function checkReading(text, alts) {
    var want = words(text), best = null;
    (alts || []).forEach(function (h) {
      var got = words(h), j = 0, miss = [];
      for (var i = 0; i < want.length; i++) {
        var k = j; while (k < got.length && !same(want[i], got[k])) k++;
        if (k < got.length && k - j <= 2) j = k + 1; else miss.push(i); // at most 2 extra (filler) words before a word
      }
      if (!best || miss.length < best.miss.length) best = { ok: !miss.length && want.length > 0, miss: miss, heard: h };
    });
    return best || { ok: false, miss: want.map(function (x, i) { return i; }), heard: '' };
  }
  // display words of the question (same split as the check) for red marking
  function displayWords(text) {
    var out = [], parts = String(text || '').split(/(\s+)/);
    parts.forEach(function (p) { if (!p.trim()) { out.push({ sp: p }); return; } var n = words(p); out.push({ t: p, n: n.length }); });
    return out;
  }
  var ORD = [['1', 'ഒന്നാമത്തെ', 'ഒന്നാം', 'first', 'a'], ['2', 'രണ്ടാമത്തെ', 'രണ്ടാം', 'second', 'b'], ['3', 'മൂന്നാമത്തെ', 'മൂന്നാം', 'third', 'c'], ['4', 'നാലാമത്തെ', 'നാലാം', 'fourth', 'd']];
  // spoken answer -> option index (display order) or -1 (not clear). Option number ("മൂന്ന്", "3") also works.
  function matchOption(opts, alts) {
    var best = -1, bs = 0, tie = false;
    (alts || []).forEach(function (h) {
      var got = words(h);
      if (got.length && got.length <= 2) { for (var n = 0; n < 4; n++) if (got.some(function (g) { return ORD[n].indexOf(g) >= 0; }) && n < opts.length) { if (bs < 2) { best = n; bs = 2; tie = false; } } }
      opts.forEach(function (o, i) {
        var w = words(o); if (!w.length) return; var hit = w.filter(function (x) { return got.some(function (g) { return same(x, g); }); }).length, sc = hit / w.length;
        if (sc >= 0.5 && sc > bs) { best = i; bs = sc; tie = false; } else if (sc >= 0.5 && sc === bs && best !== i && bs < 2) tie = true;
      });
    });
    return tie ? -1 : best;
  }
  function hasMl(t) { return /[\u0D00-\u0D7F]/.test(String(t || '')); }
  // ---- microphone
  var mock = false; try { mock = localStorage.getItem('zth_mock') === '1'; } catch (e) {}
  var SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  var pending = null, cur = null;
  function supported() { return mock || !!SR; }
  function listen(lang) { // -> Promise<{alts:[...]}> ; rejects with {code}
    stop();
    if (mock) return new Promise(function (res, rej) { pending = { res: res, rej: rej, lang: lang }; });
    return new Promise(function (res, rej) {
      var r = new SR(), done = false; cur = r;
      r.lang = lang || 'ml-IN'; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false;
      r.onresult = function (ev) { if (done) return; done = true; var alts = []; var res0 = ev.results[0]; for (var i = 0; i < res0.length; i++) alts.push(res0[i].transcript); res({ alts: alts }); };
      r.onerror = function (ev) { if (done) return; done = true; rej({ code: ev.error || 'error' }); };
      r.onend = function () { if (done) return; done = true; rej({ code: 'no-speech' }); };
      try { r.start(); } catch (e) { done = true; rej({ code: 'start' }); }
    });
  }
  function stop() { if (pending) { var p = pending; pending = null; p.rej({ code: 'stopped' }); } if (cur) { try { cur.abort(); } catch (e) {} cur = null; } }
  function listening() { return !!pending || !!cur; }
  function say(text) { if (!pending) return false; var p = pending; pending = null; p.res({ alts: [].concat(text) }); return true; }
  root.ZSpeech = { norm: norm, words: words, roman: roman, key: key, same: same, checkReading: checkReading, displayWords: displayWords, matchOption: matchOption, hasMl: hasMl, supported: supported, listen: listen, stop: stop, listening: listening, mock: mock, say: say,
    waiting: function () { return pending ? pending.lang : null; } };
})(this);
