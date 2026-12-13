/* Zaman Cricket Quiz - LENIENT typed answer checker (v2.1.1). 100% in the phone. Cricket Quiz ONLY (Treasure Hunt keeps treasure/answer.js).
 * window.ZCricketAnswer.judge(typed, q):
 *   1. the normal checker window.ZAnswer.judge (treasure/answer.js, unchanged) says yes -> yes.
 *   2. otherwise the Cricket matcher below: Malayalam signs / chillus / doubled letters / punctuation / spacing slips do not make a batsman OUT.
 *      Strict: numbers (3.7 is never 5.0), every typed word must be there, and the typed text must be STRICTLY closer to the right option
 *      than to any of the 3 wrong options (anti-cheat: typing a wrong option, gibberish or nothing is never right). */
(function (root) {
  'use strict';
  var CHILLU = { '\u0D7A': '\u0D23', '\u0D7B': '\u0D28', '\u0D7C': '\u0D30', '\u0D7D': '\u0D32', '\u0D7E': '\u0D33', '\u0D7F': '\u0D15' }; // ൺ ൻ ർ ൽ ൾ ൿ -> ണ ന ര ല ള ക
  var VOW = { '\u0D40': '\u0D3F', '\u0D42': '\u0D41', '\u0D47': '\u0D46', '\u0D4B': '\u0D4A', '\u0D48': '\u0D46', '\u0D57': '\u0D4A', // ീ ൂ േ ോ ൈ ൗ
    '\u0D06': '\u0D05', '\u0D08': '\u0D07', '\u0D0A': '\u0D09', '\u0D0F': '\u0D0E', '\u0D13': '\u0D12' };                                  // ആ ഈ ഊ ഏ ഓ -> അ ഇ ഉ എ ഒ
  var CONS = { '\u0D16': '\u0D15', '\u0D18': '\u0D17', '\u0D1B': '\u0D1A', '\u0D1D': '\u0D1C', '\u0D20': '\u0D1F', '\u0D22': '\u0D21', '\u0D25': '\u0D24', '\u0D27': '\u0D26',
    '\u0D2B': '\u0D2A', '\u0D2D': '\u0D2C', '\u0D37': '\u0D38', '\u0D36': '\u0D38', '\u0D33': '\u0D32', '\u0D23': '\u0D28', '\u0D31': '\u0D30' };      // ഖഘഛഝഠഢഥധഫഭഷശളണറ
  // ---- text cleaning: no punctuation / symbols / zero-width characters, one space between words
  function clean(s) {
    s = String(s == null ? '' : s).normalize('NFC').replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '');
    s = s.replace(/[\u0D66-\u0D6F]/g, function (c) { return String(c.charCodeAt(0) - 0x0D66); }).toLowerCase();
    s = s.replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ');
    s = s.replace(/(\d)(\p{L})/gu, '$1 $2').replace(/(\p{L})(\d)/gu, '$1 $2');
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
  function meaningful(s) { return (clean(s).replace(/ /g, '').match(/[\p{L}\p{N}]/gu) || []).length; }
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
  function judge(typed, q) {
    var Z = root.ZAnswer;
    try { if (Z && Z.judge && Z.judge(typed, q) === true) return true; } catch (e) { /* the lenient matcher still runs */ }
    return lenient(typed, q);
  }
  var api = { judge: judge, lenient: lenient, score: score, clean: clean, mlLoose: mlLoose, mlSkel: mlSkel, expand: expand, numsEqual: numsEqual, ed: ed };
  root.ZCricketAnswer = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
