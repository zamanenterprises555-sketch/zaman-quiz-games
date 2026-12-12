/* Zaman Treasure Hunt - reading check + spoken answer (Web Speech API, Chrome). No server, no cost.
 * Reading: both sides are normalised (punctuation, ZWJ/ZWNJ, chillu forms, spaces, Malayalam digits and number words)
 * and compared WORD BY WORD. Every written word must be heard (in order); there is no "close enough" pass for a word.
 * An English word written in English letters may come back from the Malayalam recogniser in Malayalam letters, so for
 * those words only, the Malayalam letters are turned into English sounds and must give the same sound key.
 * v1.1.1: small Google Malayalam STT spelling slips are tolerated (vowel marks, trailing ്/ു, a word split in two
 * or two words joined). Different consonants, wrong words and skipped words still fail and are marked red.
 * v1.3.1: NFKC (Unicode bold letters), anusvara ം + consonant = nasal conjunct, Malayalam-written English words heard in
 * English letters, doubled / close consonants in longer words. Wrong or skipped words still fail and are marked red.
 * v1.3.2: live streaming recognition (interimResults + continuous): onInterim shows the heard text, isMatch ends the mic the
 * instant the whole question is read, finish() = the «വായിച്ചു കഴിഞ്ഞു» button (never waits longer than 600 ms). No silence timer.
 * Test hook: localStorage zth_mock = "1" -> a fake microphone; ZTH.say('text') gives it what was "heard". */
(function (root) {
  'use strict';
  var CHILLU = { '\u0D7A': '\u0D23\u0D4D', '\u0D7B': '\u0D28\u0D4D', '\u0D7C': '\u0D30\u0D4D', '\u0D7D': '\u0D32\u0D4D', '\u0D7E': '\u0D33\u0D4D', '\u0D7F': '\u0D15\u0D4D', '\u0D54': '\u0D2E\u0D4D', '\u0D55': '\u0D2F\u0D4D', '\u0D56': '\u0D34\u0D4D', '\u0D4E': '\u0D30\u0D4D' };
  var NUMW = { 'പൂജ്യം': '0', 'ഒന്ന്': '1', 'രണ്ട്': '2', 'മൂന്ന്': '3', 'നാല്': '4', 'അഞ്ച്': '5', 'ആറ്': '6', 'ഏഴ്': '7', 'എട്ട്': '8', 'ഒമ്പത്': '9', 'ഒൻപത്': '9', 'പത്ത്': '10', 'നൂറ്': '100',
    'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10', 'hundred': '100' };
  function norm(s) {
    s = String(s || '').normalize('NFKC').normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '');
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
    if (mlSame(want, heard)) return true;
    if (isLatin(want) && !isLatin(heard) && /[\u0D00-\u0D7F]/.test(heard)) { var k = key(want); return k.length >= 1 && (k === key(roman(heard)) || k === key(roman(heard, 1))); }
    if (!isLatin(want) && isLatin(heard) && /[\u0D00-\u0D7F]/.test(want)) return mlEnSame(want, heard); // v1.3.1: English word written in Malayalam letters, heard in English letters
    return false;
  }
  // ---- v1.3.1: Malayalam-written English word <-> English word (കപ്പാസിറ്റർ = capacitor, ഡയോഡ് = diode). Same sound key AND the full sounds close.
  var ACR = { '\u0D10\u0D38\u0D3F': ['ic', 'i', 'ise'], '\u0D0E\u0D38\u0D3F': ['ac', 'a', 'ese'], '\u0D21\u0D3F\u0D38\u0D3F': ['dc', 'd', 'dise'] }; // ഐസി, എസി, ഡിസി
  function enFold(x) { return String(x).toLowerCase().replace(/y(?=[aeiou])/g, '').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/(.)\1+/g, '$1'); }
  function mlEnSame(want, heard) {
    if (ACR[want]) return ACR[want].indexOf(heard) >= 0;
    var r1 = roman(want), r2 = roman(want, 1), kh = key(heard);
    if (!kh || !(key(r1) === kh || key(r2) === kh)) return false;
    var f1 = enFold(r1), f2 = enFold(r2), fe = enFold(heard), L = Math.max(f1.length, f2.length, fe.length);
    return Math.min(ed(f1, fe), ed(f2, fe)) <= 0.45 * L;
  }
  // ---- v1.3.1: anusvara ം before a consonant = the nasal of that consonant + ് (കംപോണന്റ് = കമ്പോണന്റ്, സംതോഷം = സന്തോഷം)
  var NASAL = {};
  [['\u0D2E', '\u0D2A\u0D2B\u0D2C\u0D2D\u0D2E'], ['\u0D19', '\u0D15\u0D16\u0D17\u0D18'], ['\u0D1E', '\u0D1A\u0D1B\u0D1C\u0D1D'], ['\u0D23', '\u0D1F\u0D20\u0D21\u0D22'], ['\u0D28', '\u0D24\u0D25\u0D26\u0D27']].forEach(function (g) { Array.from(g[1]).forEach(function (c) { NASAL[c] = g[0]; }); });
  function anusvara(w) { return w.replace(/\u0D02([\u0D15-\u0D39])/g, function (m, c) { return NASAL[c] ? NASAL[c] + '\u0D4D' + c : m; }); }
  // ---- v1.3.1: Google STT slips in longer words: doubled consonants, close consonants (ന/ണ, ല/ള/ഴ, ര/റ, ...)
  var CLOSE = {};
  [['\u0D28', '\u0D23'], ['\u0D32', '\u0D33\u0D34'], ['\u0D30', '\u0D31'], ['\u0D2A', '\u0D2B\u0D2C\u0D2D'], ['\u0D15', '\u0D16\u0D17\u0D18'], ['\u0D1F', '\u0D20\u0D21\u0D22'], ['\u0D24', '\u0D25\u0D26\u0D27'], ['\u0D1A', '\u0D1B\u0D1C\u0D1D'], ['\u0D38', '\u0D36\u0D37']].forEach(function (g) { Array.from(g[1]).forEach(function (c) { CLOSE[c] = g[0]; }); });
  function loose(sk) {
    var ch = Array.from(sk.replace(/\u0D31\u0D31/g, '\u0D1F')), out = '';
    for (var i = 0; i < ch.length; i++) { var c = CLOSE[ch[i]] || ch[i]; if (c !== out.slice(-1)) out += c; }
    return out;
  }
  // ---- v1.1.1: small Google Malayalam STT spelling slips in a Malayalam word (never a different consonant)
  // Vowel marks / virama: ാ ി ീ ു ൂ ൃ െ േ ൈ ൊ ോ ൌ ൗ ് ; independent vowels അ ആ … ഔ
  var VM = /[\u0D3E-\u0D4D\u0D57\u0D62\u0D63]/, IV = /[\u0D05-\u0D14]/, MLW = /^[\u0D00-\u0D7F]+$/;
  function isMlWord(w) { return MLW.test(w) && !isLatin(w); }
  // consonant skeleton: vowel marks dropped, independent vowels dropped unless they start the word (അവൻ keeps അ)
  function skel(w, keepAllVowels) {
    var ch = Array.from(w), out = '';
    for (var i = 0; i < ch.length; i++) { var c = ch[i]; if (VM.test(c)) continue; if (IV.test(c) && (i > 0 && !keepAllVowels)) continue; out += c; }
    return out;
  }
  function vowelPart(w) { return Array.from(w).filter(function (c) { return VM.test(c) || IV.test(c); }).join(''); }
  function ed(a, b) { // Levenshtein distance on characters
    var A = Array.from(a), B = Array.from(b), prev = [], i, j;
    for (j = 0; j <= B.length; j++) prev[j] = j;
    for (i = 1; i <= A.length; i++) { var cur = [i]; for (j = 1; j <= B.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1)); prev = cur; }
    return prev[B.length];
  }
  // two heard words joined again, with the usual Malayalam joins: വര + ഉള്ള, എവിടെ + ആണ്, ഭാഗം + ആണ്
  var VS = { '\u0D05': '', '\u0D06': '\u0D3E', '\u0D07': '\u0D3F', '\u0D08': '\u0D40', '\u0D09': '\u0D41', '\u0D0A': '\u0D42', '\u0D0B': '\u0D43', '\u0D0E': '\u0D46', '\u0D0F': '\u0D47', '\u0D10': '\u0D48', '\u0D12': '\u0D4A', '\u0D13': '\u0D4B', '\u0D14': '\u0D57' };
  function joins(a, b) {
    var out = [a + b], B = Array.from(b), v = VS[B[0]];
    if (v != null) {
      var rest = B.slice(1).join(''), A = Array.from(a);
      if (A[A.length - 1] === '\u0D02') { var base = A.slice(0, -1).join('') + '\u0D2E'; out.push(base + v + rest, base + '\u0D2F' + v + rest); }
      else { var st = a.replace(/\u0D4D$/, ''); out.push(st + v + rest, st + '\u0D2F' + v + rest, st + '\u0D35' + v + rest); }
    }
    return out;
  }
  function joinSame(want, a, b) { return joins(a, b).some(function (x) { return same(want, x); }); }
  function mlSame(want, heard) {
    if (!isMlWord(want) || !isMlWord(heard)) return false;
    var W = Array.from(want), H = Array.from(heard);
    // trailing ് / ു / ൂ (എന്ത് = എന്തു)
    var t = function (x) { return x.replace(/[\u0D4D\u0D41\u0D42]$/, ''); };
    if (t(want) === t(heard)) return true;
    want = anusvara(want); heard = anusvara(heard);
    if (t(want) === t(heard)) return true;
    var sw = skel(want), sh = skel(heard), n = Math.max(W.length, H.length);
    var vok = function () { return ed(vowelPart(want), vowelPart(heard)) <= (n >= 5 ? 2 : 1); };
    if (sw === sh) { // same consonants: only vowel marks differ
      if (n <= 3) return false; // short words: a vowel change is usually another word
      return vok();
    }
    if (n >= 4 && loose(sw) === loose(sh)) { // v1.3.1 longer words: doubled / close consonants may differ (short words stay strict)
      var lw = loose(sw); if (lw.length < 3) return false; // too few consonants left to be sure
      return vok();
    }
    return false; // different consonants = a different word
  }
  // word-by-word check; returns {ok, miss:[index of written words not heard]} using the best of the alternatives
  function checkReading(text, alts) {
    var want = words(text), best = null;
    (alts || []).forEach(function (h) {
      var got = words(h), j = 0, miss = [];
      for (var i = 0; i < want.length; i++) {
        var k = j, hit = 0;
        while (k < got.length) {
          if (same(want[i], got[k])) { hit = 1; break; }
          // Google STT split one written word into two: both halves together are the word, and neither half alone is
          if (got[k + 1] != null && isMlWord(want[i]) && joinSame(want[i], got[k], got[k + 1]) && !same(want[i], got[k + 1])) { hit = 2; break; }
          // Google STT joined two written words into one
          if (want[i + 1] != null && isMlWord(got[k]) && joinSame(got[k], want[i], want[i + 1]) && !same(want[i], got[k]) && !same(want[i + 1], got[k])) { hit = -1; break; }
          k++;
        }
        if (hit && k - j <= 2) { if (hit === -1) { i++; j = k + 1; } else j = k + hit; } // at most 2 extra (filler) words before a word
        else miss.push(i);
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
  // ---- microphone (v1.3.2: live streaming recognition)
  // One session at a time (cur). Chrome gives interim results while the player speaks; the session ends when
  //  - isMatch(alts) says the heard text already reads the whole question (even an interim result): the mic is switched off at once,
  //  - finish() (the «വായിച്ചു കഴിഞ്ഞു» button): stop, use what was heard so far (never wait longer than 600 ms),
  //  - stop(): cancelled (rejects 'stopped'), or Chrome ends / fails.
  // There is NO silence timer: a pause in the middle of the sentence never cuts the player off.
  var mock = false; try { mock = localStorage.getItem('zth_mock') === '1'; } catch (e) {}
  var SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  var cur = null;
  var FIN_MS = 600;
  function supported() { return mock || !!SR; }
  function joinSeg(prefix, txt) { // prefix + the next segment; Android Chrome sometimes repeats the text so far (cumulative) or the same segment twice
    prefix = (prefix || '').trim(); txt = (txt || '').trim();
    if (!prefix) return txt; if (!txt) return prefix;
    if (txt === prefix || txt.indexOf(prefix) === 0) return txt;
    if (prefix.length >= txt.length && prefix.slice(-txt.length) === txt) return prefix;
    return prefix + ' ' + txt;
  }
  // all text heard so far from ev.results: best alternative of every earlier result + every alternative of the latest result
  function collect(results, maxAlt) {
    var n = results.length, prefix = '', i, j, out = [];
    if (!n) return out;
    for (i = 0; i < n - 1; i++) prefix = joinSeg(prefix, results[i][0] && results[i][0].transcript);
    var last = results[n - 1];
    for (j = 0; j < last.length && j < (maxAlt || 5); j++) { var t = joinSeg(prefix, last[j].transcript); if (t && out.indexOf(t) < 0) out.push(t); }
    if (!out.length && prefix) out.push(prefix);
    return out;
  }
  function end(ses) { if (ses.timer) { clearTimeout(ses.timer); ses.timer = 0; } ses.done = true; if (cur === ses) cur = null; if (ses.r) { try { ses.r.abort(); } catch (e) {} } }
  function resolveWith(ses, alts) { if (ses.done) return; end(ses); ses.res({ alts: alts && alts.length ? alts : ses.latest.slice() }); }
  function rejectWith(ses, code) { if (ses.done) return; end(ses); ses.rej({ code: code }); }
  // a result came in (interim or final): show it, and stop right now when it already reads the whole question
  function feed(ses, alts, final) {
    if (ses.done || !alts || !alts.length) return;
    ses.latest = alts.slice(); ses.heard = true;
    if (ses.opts.onInterim) { try { ses.opts.onInterim(alts[0], alts.slice()); } catch (e) {} }
    var m = false; if (ses.opts.isMatch) { try { m = !!ses.opts.isMatch(alts.slice()); } catch (e) {} }
    if (m || (final && ses.finishing)) resolveWith(ses, alts);
  }
  function listen(lang, opts) { // -> Promise<{alts:[...]}> ; rejects with {code}
    stop(); opts = opts || {};
    return new Promise(function (res, rej) {
      var ses = cur = { res: res, rej: rej, lang: lang, opts: opts, latest: [], heard: false, done: false, finishing: false, timer: 0, r: null };
      if (mock) return;
      var r = new SR(); ses.r = r;
      r.lang = lang || 'ml-IN'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = true;
      r.onresult = function (ev) {
        if (ses.done) return; var rs = ev.results; if (!rs || !rs.length) return;
        feed(ses, collect(rs, r.maxAlternatives), !!rs[rs.length - 1].isFinal);
      };
      r.onerror = function (ev) { if (ses.done) return; var c = (ev && ev.error) || 'error'; if (ses.heard && (c === 'no-speech' || c === 'aborted')) resolveWith(ses); else rejectWith(ses, c); };
      r.onend = function () { if (ses.done) return; if (ses.heard) resolveWith(ses); else rejectWith(ses, 'no-speech'); };
      try { r.start(); } catch (e) { rejectWith(ses, 'start'); }
    });
  }
  // the player says "I finished reading": mic off now, use what was heard (a final result or onend within 600 ms, else at 600 ms)
  function finish() {
    var ses = cur; if (!ses || ses.done) return false;
    if (ses.finishing) return true; ses.finishing = true;
    if (mock || !ses.r) { if (ses.heard) resolveWith(ses); else rejectWith(ses, 'no-speech'); return true; }
    try { ses.r.stop(); } catch (e) {}
    ses.timer = setTimeout(function () { ses.timer = 0; if (ses.heard) resolveWith(ses); else rejectWith(ses, 'no-speech'); }, FIN_MS);
    return true;
  }
  function stop() { var ses = cur; if (ses && !ses.done) rejectWith(ses, 'stopped'); cur = null; }
  function listening() { return !!cur && !cur.done; }
  function say(text) { var ses = cur; if (!ses || ses.done) return false; ses.latest = [].concat(text); ses.heard = true; if (ses.opts.onInterim) { try { ses.opts.onInterim(ses.latest[0], ses.latest.slice()); } catch (e) {} } resolveWith(ses, ses.latest); return true; } // test mic: what was "heard", final
  function interim(text) { var ses = cur; if (!ses || ses.done) return false; feed(ses, [].concat(text), false); return true; } // test mic: an interim result
  root.ZSpeech = { norm: norm, words: words, roman: roman, key: key, same: same, checkReading: checkReading, displayWords: displayWords, matchOption: matchOption, hasMl: hasMl, supported: supported, listen: listen, stop: stop, listening: listening, mock: mock, say: say, interim: interim, finish: finish, collect: collect,
    waiting: function () { return cur && !cur.done ? cur.lang : null; } };
})(this);
