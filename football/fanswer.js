/* Zaman Football Quiz (hub v2.4.1, Football v2.1.0): a COPY of cricket/canswer.js (the Cricket lenient typed answer checker), renamed to window.ZFootballAnswer, plus judgeAnswer:
 * the IDEA of the stored right answer is enough (key words 1->1, 2->1, 3-5->2, 6+->3; numbers exact; with options the right option must beat the wrong ones).
 * ZFootballAnswer.judge = strictJudge (the old strict checker, first pass) OR judgeAnswer. Football only: cricket/canswer.js is not changed. Original notes below. */
/* Zaman Cricket Quiz - LENIENT typed answer checker (v2.1.1) + question idea checker judgeQuestion (v2.2.0). 100% in the phone. Cricket Quiz ONLY (Treasure Hunt keeps treasure/answer.js).
 * window.ZFootballAnswer.judge(typed, q):
 *   1. the normal checker window.ZAnswer.judge (treasure/answer.js, unchanged) says yes -> yes.
 *   2. otherwise the Cricket matcher below: Malayalam signs / chillus / doubled letters / punctuation / spacing slips do not make a batsman OUT.
 *      Strict: numbers (3.7 is never 5.0), every typed word must be there, and the typed text must be STRICTLY closer to the right option
 *      than to any of the 3 wrong options (anti-cheat: typing a wrong option, gibberish or nothing is never right). */
(function (root) {
  'use strict';
  // v2.2.1: the \p{..} / lookbehind regexes are built at run time, so an OLD Android WebView (Chrome < 62 / < 64) that cannot parse them
  // falls back to plain Unicode ranges instead of the WHOLE file failing with a SyntaxError.
  var LET = '[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0900-\u097F\u0D00-\u0D7F]';
  function mk(src, flags, fb) { try { return new RegExp(src, flags); } catch (e) { return new RegExp(fb, flags.replace('u', '')); } }
  var RX_NOT = mk('[^\\p{L}\\p{M}\\p{N}.]+', 'gu', '[^A-Za-z0-9\u00C0-\u024F\u0370-\u04FF\u0900-\u097F\u0D00-\u0D7F.]+');
  var RX_DL = mk('(\\d)(\\p{L})', 'gu', '(\\d)(' + LET + ')'), RX_LD = mk('(\\p{L})(\\d)', 'gu', '(' + LET + ')(\\d)');
  var RX_LN = mk('[\\p{L}\\p{N}]', 'gu', '[A-Za-z0-9\u00C0-\u024F\u0370-\u04FF\u0900-\u097F\u0D00-\u0D6F]'), RX_LMN = mk('[\\p{L}\\p{M}\\p{N}]', 'gu', '[A-Za-z0-9\u00C0-\u024F\u0370-\u04FF\u0900-\u097F\u0D00-\u0D7F]');
  var DOT_LB = true; try { new RegExp('(?<!\\d)\\.'); } catch (e) { DOT_LB = false; }
  function dots(s) { return DOT_LB ? s.replace(new RegExp('(?<!\\d)\\.|\\.(?!\\d)', 'g'), ' ') : s.replace(/(^|\D)\.|\.(?!\d)/g, function (m, a) { return (a || '') + ' '; }); }
  var CHILLU = { '\u0D7A': '\u0D23', '\u0D7B': '\u0D28', '\u0D7C': '\u0D30', '\u0D7D': '\u0D32', '\u0D7E': '\u0D33', '\u0D7F': '\u0D15' }; // ൺ ൻ ർ ൽ ൾ ൿ -> ണ ന ര ല ള ക
  var VOW = { '\u0D40': '\u0D3F', '\u0D42': '\u0D41', '\u0D47': '\u0D46', '\u0D4B': '\u0D4A', '\u0D48': '\u0D46', '\u0D57': '\u0D4A', // ീ ൂ േ ോ ൈ ൗ
    '\u0D06': '\u0D05', '\u0D08': '\u0D07', '\u0D0A': '\u0D09', '\u0D0F': '\u0D0E', '\u0D13': '\u0D12' };                                  // ആ ഈ ഊ ഏ ഓ -> അ ഇ ഉ എ ഒ
  var CONS = { '\u0D16': '\u0D15', '\u0D18': '\u0D17', '\u0D1B': '\u0D1A', '\u0D1D': '\u0D1C', '\u0D20': '\u0D1F', '\u0D22': '\u0D21', '\u0D25': '\u0D24', '\u0D27': '\u0D26',
    '\u0D2B': '\u0D2A', '\u0D2D': '\u0D2C', '\u0D37': '\u0D38', '\u0D36': '\u0D38', '\u0D33': '\u0D32', '\u0D23': '\u0D28', '\u0D31': '\u0D30' };      // ഖഘഛഝഠഢഥധഫഭഷശളണറ
  // ---- text cleaning: no punctuation / symbols / zero-width characters, one space between words
  function clean(s) {
    s = String(s == null ? '' : s).normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '');
    s = s.replace(/[\u0D66-\u0D6F]/g, function (c) { return String(c.charCodeAt(0) - 0x0D66); }).toLowerCase();
    s = dots(s.replace(RX_NOT, ' '));
    s = s.replace(RX_DL, '$1 $2').replace(RX_LD, '$1 $2');
    return s.replace(/\s+/g, ' ').trim();
  }
  function compact(s) { return clean(s).replace(/ /g, ''); }
  function collapse(s) { return s.replace(/(.)\1+/gu, '$1'); } // doubled letters: ക്ക = ക, ത്ത = ത, ന്ന = ന, ല്ല = ല, റ്റ = റ
  function chilluBase(s) { return s.replace(/[\u0D7A-\u0D7F]/g, function (c) { return CHILLU[c]; }); }
  function foldCons(s) { return s.replace(/[\u0D16\u0D18\u0D1B\u0D1D\u0D20\u0D22\u0D25\u0D27\u0D2B\u0D2D\u0D37\u0D36\u0D33\u0D23\u0D31]/g, function (c) { return CONS[c]; }); }
  // lenient Malayalam: chillus -> base letter, long = short vowel signs, no chandrakkala / anusvara / visarga, typing / sound slips of consonants, doubled letters once
  function mlLoose(s) {
    s = chilluBase(compact(s)).replace(/[\u0D40\u0D42\u0D47\u0D4B\u0D48\u0D57\u0D06\u0D08\u0D0A\u0D0F\u0D13]/g, function (c) { return VOW[c]; });
    s = s.replace(/[\u0D4D\u0D02\u0D03]/g, '');
    return collapse(foldCons(s));
  }
  // consonant skeleton: no vowel signs at all (ി ീ ു ൂ െ േ ൊ ോ ാ ് ം ഃ), doubled letters once, no spaces
  function mlSkel(s) {
    s = foldCons(chilluBase(compact(s))).replace(/[\u0D3E-\u0D4D\u0D57\u0D02\u0D03]/g, '');
    return collapse(s);
  }
  // ---- numbers (strict)
  function numList(s, merge) {
    var c = clean(s); if (merge) c = c.replace(/(\d) (?=\d{3}(?!\d))/g, '$1'); // 1 000 = 1000
    return (c.match(/\d+(?:\.\d+)?/g) || []).map(function (x) { return String(parseFloat(x)); }).sort().join('|');
  }
  function numsEqual(a, b) { return numList(a, 0) === numList(b, 0) || numList(a, 1) === numList(b, 1); }
  function lettersOnly(s) { return clean(s).replace(/\d+(?:\.\d+)?/g, ' ').replace(/\s+/g, ' ').trim(); }
  // "Cathode (നെഗറ്റീവ്)" = Cathode negative together, Cathode alone, or നെഗറ്റീവ് alone
  function expand(s) {
    s = String(s == null ? '' : s); var out = [s.replace(/[()\[\]]/g, ' ')], inner = [], rest = s.replace(/[(\[]([^)\]]*)[)\]]/g, function (m, x) { inner.push(x); return ' '; });
    if (inner.length) { out.push(rest); inner.forEach(function (x) { out.push(x); }); }
    return out.filter(function (x) { return clean(x) !== '' || /[^\s]/.test(x); });
  }
  // ---- edit distance (adjacent swap = 1 edit)
  function ed(a, b) {
    var A = Array.from(a), B = Array.from(b), d = [], i, j;
    for (i = 0; i <= A.length; i++) d[i] = [i]; for (j = 0; j <= B.length; j++) d[0][j] = j;
    for (i = 1; i <= A.length; i++) for (j = 1; j <= B.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[A.length][B.length];
  }
  var UNIT = {}; ['v', 'volt', 'volts', 'വോൾട്ട്', 'a', 'amp', 'amps', 'ma', 'mah', 'mv', 'w', 'watt', 'ohm', 'ohms', 'hz', 'khz', 'mhz', 'ghz', 'gb', 'mb', 'mp', 'c'].forEach(function (u) { UNIT[mlLoose(u)] = 1; UNIT[u] = 1; });
  function maxEd(n) { return n >= 7 ? 2 : n >= 4 ? 1 : 0; } // 2-3 letter words: no typo allowed, only the sign / spacing slips above
  // one typed text vs one option text -> 0 no match, else a level (higher = closer): 5 same, 4 same after sign slips, 3 same consonants, 2 / 1 one or two typos
  function pair(t, c) {
    if (!numsEqual(t, c)) return 0;
    var a = lettersOnly(t), b = lettersOnly(c);
    if (!a && !b) return clean(t) || clean(c) ? 5 : (t.replace(/\s+/g, '') === c.replace(/\s+/g, '') && /\S/.test(t) ? 5 : 0);
    if (!a || !b) return UNIT[a || b] ? 3 : 0; // 3.7 = 3.7V (the unit may be left out)
    var ca = a.replace(/ /g, ''), cb = b.replace(/ /g, '');
    if (ca === cb) return 5;
    var la = mlLoose(a), lb = mlLoose(b); if (la && la === lb) return 4;
    var sa = mlSkel(a), sb = mlSkel(b); if (sa && sa === sb) return 3;
    var d1 = ed(la, lb); if (la && lb && d1 <= maxEd(Math.min(Array.from(la).length, Array.from(lb).length)) && d1 > 0) return 2 - d1 / 10;
    var d2 = ed(sa, sb); if (sa && sb && d2 <= maxEd(Math.min(Array.from(sa).length, Array.from(sb).length)) && d2 > 0) return 1 - d2 / 10;
    return 0;
  }
  function score(typed, option) {
    var T = expand(typed), C = expand(option), best = 0;
    T.forEach(function (t) { C.forEach(function (c) { var s = pair(t, c); if (s > best) best = s; }); });
    return best;
  }
  function meaningful(s) { return (clean(s).replace(/ /g, '').match(RX_LN) || []).length; }
  // the lenient matcher alone (the right option must beat every wrong option)
  function lenient(typed, q) {
    if (!q || !q.o || typeof q.a !== 'number' || q.o[q.a] == null) return false;
    var right = String(q.o[q.a]); typed = String(typed == null ? '' : typed);
    if (!/\S/.test(typed)) return false;
    if (meaningful(typed) < 2 && meaningful(right) > 1) return false;
    var r = score(typed, right); if (r < 1) return false;
    var worst = 0; q.o.forEach(function (o, i) { if (i !== q.a && o != null) worst = Math.max(worst, score(typed, o)); });
    return r > worst;
  }
  function strictJudge(typed, q) {
    var Z = root.ZAnswer;
    try { if (Z && Z.judge && Z.judge(typed, q) === true) return true; } catch (e) { /* the lenient matcher still runs */ }
    return lenient(typed, q);
  }
  // ======================================================================== the QUESTION box (v2.2.0): the idea is enough
  // judgeQuestion(typedQ, q): the batsman says / types the question in his own words. Passes when enough of the core words of q.q are there
  // (stop words like എന്താണ് / what is the are ignored, inflected forms match: കപ്പാസിറ്ററിന്റെ = കപ്പാസിറ്റർ), numbers must not contradict,
  // and pasting the answer / another option instead of the question does not count.
  var STOP_ML = ['എന്താണ്', 'ഏതാണ്', 'എന്ത്', 'എന്തിനാണ്', 'എന്തിന്', 'ആരാണ്', 'ആര്', 'എവിടെ', 'എങ്ങനെ', 'ഉപയോഗിക്കുന്നത്', 'ഉപയോഗിക്കുന്നു', 'പറയുന്നത്', 'കാണുന്നത്', 'ഉണ്ടാകുന്നത്', 'ചെയ്യുന്നത്',
    'ആണ്', 'ആകുന്നു', 'ഒരു', 'ഈ', 'ആ', 'ഇതിൽ', 'അതിൽ', 'എന്നത്', 'എന്നാൽ', 'എന്ന്', 'ഉള്ള', 'വേണ്ടി', 'നിന്ന്', 'കൊണ്ട്',
    'ഏത്', 'ഏതു', 'ഏതാണെന്ന്', 'ഏതൊക്കെ', 'ഏതെല്ലാം', 'എത്ര', 'എന്താ', 'എന്തൊക്കെ', 'പറഞ്ഞാൽ', 'എന്നതുകൊണ്ട്', 'ഉദ്ദേശിക്കുന്നത്', 'ചിത്രത്തിൽ', 'ചിത്രം', 'കാണുന്ന', 'ആണോ', 'ആകുന്നത്', 'ആയ', 'ആയി',
    'അറിയപ്പെടുന്നത്', 'വിളിക്കുന്നത്', 'വിളിക്കുന്നു', 'ഇത്', 'അത്', 'ഇതാണ്', 'അതാണ്', 'ശരിയായ', 'താഴെ', 'ഇവയിൽ', 'ഇതിനെ', 'അതിനെ', 'എന്ന', 'എന്നാണ്', 'എന്നു', 'ഉണ്ട്', 'ഉണ്ടോ', 'ഉപയോഗം', 'പേര്'];
  var STOP_EN = ['what', 'is', 'are', 'the', 'of', 'in', 'on', 'for', 'to', 'which', 'how', 'why', 'used', 'use', 'a', 'an', 'do', 'does', 'called', 'and', 'or', 'by', 'with', 'from', 'as', 'it', 'this', 'that', 'be', 'can', 'you', 'your', 'who', 'where', 'when', 'name', 'known', 'following', 'shown', 'picture', 'image', 'was', 'were', 'will', 'mean', 'means'];
  var STOP = null;
  function stopSet() { if (STOP) return STOP; STOP = {}; STOP_ML.concat(STOP_EN).forEach(function (w) { STOP[mlLoose(w)] = 1; }); return STOP; }
  function len(s) { return Array.from(s).length; }
  function speechLib() { var Z = root.ZSpeech; return Z && typeof Z.key === 'function' && typeof Z.roman === 'function' ? Z : null; } // treasure/speech.js (text sound helpers, read only)
  function tok(w) {
    var num = /^\d+(\.\d+)?$/.test(w);
    return { t: w, num: num, n: num ? String(parseFloat(w)) : '', l: num ? w : mlLoose(w), s: num ? w : mlSkel(w), lat: /^[a-z0-9]+$/.test(w), ml: /[\u0D00-\u0D7F]/.test(w) };
  }
  function tokens(s) { return clean(s).split(' ').filter(Boolean).map(tok); }
  function prefixOK(a, b, minShort, maxDiff) { var la = len(a), lb = len(b); if (Math.min(la, lb) < minShort || Math.abs(la - lb) > maxDiff) return false; return a.indexOf(b) === 0 || b.indexOf(a) === 0; }
  function stemLat(w) { var m = /^(.{3,}?)(ing|ed|es|ly|s)$/.exec(w); return m ? m[1] : w; }
  function crossMatch(lat, ml) { // English word <-> Malayalam word with the same sound (also inflected: capacitor = കപ്പാസിറ്ററിന്റെ)
    var Z = speechLib(); if (!Z || lat.length < 3) return false;
    try {
      var k = Z.key(lat); if (!k || k.length < 2) return false;
      return [Z.roman(ml), Z.roman(ml, 1)].some(function (r) { var kk = Z.key(r); return kk === k || (k.length >= 4 && kk.indexOf(k) === 0 && kk.length - k.length <= 5) || (k.length >= 5 && ed(kk, k) <= (k.length >= 7 ? 2 : 1)); });
    } catch (e) { return false; }
  }
  function canon(w) { var Z = root.ZAnswer; try { return Z && Z.CANON && Z.norm ? Z.CANON[Z.norm(w)] || '' : ''; } catch (e) { return ''; } }
  // typed token a vs keyword b
  function wmatch(a, b) {
    if (a.num || b.num) return a.num && b.num && a.n === b.n;
    if (a.l === b.l || (a.s && a.s === b.s && len(a.s) >= 3)) return true;
    var ca = canon(a.t); if (ca && ca === canon(b.t)) return true;
    var m = Math.min(len(a.l), len(b.l));
    if (a.lat && b.lat) {
      var x = stemLat(a.l), y = stemLat(b.l);
      if (x === y && len(x) >= 3) return true;
      if (prefixOK(x, y, 4, 3)) return true;
      return m >= 5 && ed(a.l, b.l) <= (m >= 8 ? 2 : 1);
    }
    if (a.ml && b.ml) { // inflected forms: ...ിന്റെ ...ിൽ ...ങ്ങൾ ...ിംഗ് : the shorter word is the beginning of the longer one
      if (prefixOK(a.l, b.l, 3, 5) || prefixOK(a.s, b.s, 4, 5)) return true;
      return m >= 5 && ed(a.l, b.l) <= maxEd(m);
    }
    var lat = a.lat ? a : b.lat ? b : null, ml = a.ml ? a : b.ml ? b : null;
    return !!(lat && ml && crossMatch(lat.t, ml.t));
  }
  function keywords(qText) {
    var stop = stopSet(), all = tokens(qText), seen = {}, out = [];
    all.forEach(function (k) { if (!k.num && (len(k.l) < 2 || stop[k.l])) return; if (seen[k.l]) return; seen[k.l] = 1; out.push(k); });
    if (!out.length) all.forEach(function (k) { if (!seen[k.l]) { seen[k.l] = 1; out.push(k); } }); // a question made of stop words only: use them all
    return out;
  }
  function judgeQuestion(typedQ, q) {
    if (!q || typeof q.q !== 'string') return false;
    typedQ = String(typedQ == null ? '' : typedQ);
    if ((clean(typedQ).replace(/ /g, '').match(RX_LMN) || []).length < 3) return false; // signs count as letters here (തരം = 3)
    var kws = keywords(q.q), T = tokens(typedQ); if (!kws.length || !T.length) return false;
    var qNums = {}; tokens(q.q).forEach(function (k) { if (k.num) qNums[k.n] = 1; });
    if (Object.keys(qNums).length && T.some(function (k) { return k.num && !qNums[k.n]; })) return false; // another number than the question's: not this question
    var joined = mlLoose(typedQ), hits = kws.map(function (k) { return T.some(function (t) { return wmatch(t, k); }) || (!k.num && len(k.l) >= 5 && joined.indexOf(k.l) >= 0); });
    for (var j = 0; j + 1 < kws.length; j++) if (!hits[j] || !hits[j + 1]) { // a word the question writes split (Wi-Fi, വൈ ഫൈ) typed joined (wifi, വൈഫൈ)
      var both = kws[j].l + kws[j + 1].l; if (!kws[j].num && !kws[j + 1].num && len(both) >= 4 && joined.indexOf(both) >= 0) hits[j] = hits[j + 1] = true;
    }
    var m = hits.filter(Boolean).length, n = kws.length, need = Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3);
    if (m < need) return false;
    if (q.o && score(typedQ, q.q) < 4) { // not the question word for word: it must not just be an option (the answer) pasted into the question box
      var right = q.o[q.a] != null ? String(q.o[q.a]) : '';
      for (var i = 0; i < q.o.length; i++) if (q.o[i] != null && score(typedQ, String(q.o[i])) >= 3 && tokens(String(q.o[i])).some(function (t) { return !t.num && !stopSet()[t.l] && len(t.l) >= 2 && !kws.some(function (k) { return wmatch(t, k); }); })) return false; // (an option made only of the question's own words is no paste)
      var ansOnly = tokens(right).filter(function (t) { return !t.num && !stopSet()[t.l] && len(t.l) >= 3 && !kws.some(function (k) { return wmatch(t, k); }); });
      var ah = ansOnly.filter(function (t) { return T.some(function (x) { return wmatch(x, t); }); }).length;
      if (ah >= 2 && ah > m) return false;
    }
    return true;
  }
  // ======================================================================== v2.1.0 FOOTBALL: the IDEA of the answer is enough
  // judgeAnswer(typed, q): the core words of the stored right answer (stop words dropped, inflected forms, English <-> Malayalam sound words,
  // joined / split words, exactly like judgeQuestion above): 1 key word -> 1 must be typed, 2 -> 1, 3-5 -> 2, 6 or more -> 3.
  // Numbers must be exact (the typed numbers = the numbers of the right answer, never another one). With options, the typed text must also
  // match the right option better than every wrong option, so the idea of a wrong option is refused.
  function ideaOne(typed, text) { // one text (the right answer, or an option) -> { m, n, need, f, ok } (ok: enough key words AND the numbers are the same)
    var T = tokens(typed), kws = keywords(text); if (!kws.length || !T.length) return null;
    var rN = {}, tN = {}; tokens(text).forEach(function (k) { if (k.num) rN[k.n] = 1; }); T.forEach(function (k) { if (k.num) tN[k.n] = 1; });
    var numOk = Object.keys(rN).length === Object.keys(tN).length && Object.keys(rN).every(function (k) { return tN[k]; });
    var joined = mlLoose(typed), hits = kws.map(function (k) { return T.some(function (t) { return wmatch(t, k); }) || (!k.num && len(k.l) >= 5 && joined.indexOf(k.l) >= 0); });
    for (var j = 0; j + 1 < kws.length; j++) if (!hits[j] || !hits[j + 1]) { // a word the answer writes split (Wi-Fi, വൈ ഫൈ) typed joined (wifi, വൈഫൈ)
      var both = kws[j].l + kws[j + 1].l; if (!kws[j].num && !kws[j + 1].num && len(both) >= 4 && joined.indexOf(both) >= 0) hits[j] = hits[j + 1] = true;
    }
    var m = hits.filter(Boolean).length, n = kws.length, need = Math.min(n, n <= 2 ? 1 : n <= 5 ? 2 : 3);
    return { m: m, n: n, need: need, f: m / n, ok: numOk && m >= need };
  }
  function ideaBest(typed, text) { // the answer may be written «Cathode (നെഗറ്റീവ്)»: any of its forms
    var best = null; expand(text).forEach(function (v) { var x = ideaOne(typed, v); if (x && (!best || (x.ok && !best.ok) || (x.ok === best.ok && (x.m > best.m || (x.m === best.m && x.f > best.f))))) best = x; });
    return best;
  }
  function judgeAnswer(typed, q) {
    if (!q || !q.o || typeof q.a !== 'number' || q.o[q.a] == null) return false;
    typed = String(typed == null ? '' : typed); var right = String(q.o[q.a]);
    if (!/\S/.test(typed)) return false;
    var hasNum = /\d/.test(clean(right));
    if (meaningful(typed) < (hasNum ? 1 : 2)) return false; // too short to be an idea (a single letter, gibberish)
    var best = ideaBest(typed, right); if (!best || !best.ok) return false;
    var sr = score(typed, right);
    for (var i = 0; i < q.o.length; i++) {
      if (i === q.a || q.o[i] == null) continue;
      var o = String(q.o[i]); if (clean(o) === clean(right)) continue;
      if (score(typed, o) > sr) return false; // closer to a wrong option
      var w = ideaBest(typed, o); if (w && ((w.ok && w.f >= best.f) || w.m > best.m)) return false; // the idea of a wrong option
    }
    return true;
  }
  function signTwin(q) { var r = clean(String(q.o[q.a])); return q.o.some(function (o, i) { return i !== q.a && o != null && clean(String(o)) === r && String(o).replace(/\s+/g, '').toLowerCase() !== String(q.o[q.a]).replace(/\s+/g, '').toLowerCase(); }); }
  function judgeIdea(typed, q) { // «+ve voltage» and «-ve voltage» are the same words without the signs: then the typed signs decide
    if (q && q.o && typeof q.a === 'number' && q.o[q.a] != null && signTwin(q)) return String(typed == null ? '' : typed).replace(/\s+/g, '').toLowerCase() === String(q.o[q.a]).replace(/\s+/g, '').toLowerCase();
    return strictJudge(typed, q) || judgeAnswer(typed, q);
  } // the old strict checker is the first pass
  var api = { judge: judgeIdea, strictJudge: strictJudge, judgeAnswer: judgeAnswer, idea: ideaBest, judgeQuestion: judgeQuestion, keywords: keywords, lenient: lenient, score: score, clean: clean, mlLoose: mlLoose, mlSkel: mlSkel, expand: expand, numsEqual: numsEqual, ed: ed };
  root.ZFootballAnswer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
