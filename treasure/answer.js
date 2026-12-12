/* Zaman Treasure Hunt - typed answer checker (v1.2.0). 100% in the phone: no server, no AI.
 * The typed text is compared with the stored right answer q.o[q.a] (never with a list shown to the player).
 * Flexible: case / punctuation, small Malayalam vowel-mark and chillu slips, small typos, English <-> Malayalam
 * sound (Capacitor = കപ്പാസിറ്റർ = kapasitor), a small Malayalam <-> English word list (negative = നെഗറ്റീവ് = -ve ...),
 * numbers with or without units (3.7 = 3.7V = 3.7 വോൾട്ട്), "(brackets)" = alternative answers.
 * Strict: numbers must be equal, short codes (AC, DC, CPU, RAM, IR ...) must be equal, every typed word must be used,
 * and the typed text must be closer to the right option than to any of the 3 wrong options (judge()).
 * Needs speech.js first (roman / key / same). */
(function (root) {
  'use strict';
  var Z = root.ZSpeech || (typeof require !== 'undefined' ? require('./speech.js') : null);
  var CHILLU = { '\u0D7A': '\u0D23\u0D4D', '\u0D7B': '\u0D28\u0D4D', '\u0D7C': '\u0D30\u0D4D', '\u0D7D': '\u0D32\u0D4D', '\u0D7E': '\u0D33\u0D4D', '\u0D7F': '\u0D15\u0D4D', '\u0D54': '\u0D2E\u0D4D', '\u0D55': '\u0D2F\u0D4D', '\u0D56': '\u0D34\u0D4D', '\u0D4E': '\u0D30\u0D4D' };
  var NUMW = { 'പൂജ്യം': '0', 'ഒന്ന്': '1', 'രണ്ട്': '2', 'മൂന്ന്': '3', 'നാല്': '4', 'അഞ്ച്': '5', 'ആറ്': '6', 'ഏഴ്': '7', 'എട്ട്': '8', 'ഒമ്പത്': '9', 'ഒൻപത്': '9', 'പത്ത്': '10',
    'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10' };
  var STOP = { 'the': 1, 'a': 1, 'an': 1, 'is': 1, 'are': 1, 'of': 1, 'ആണ്': 1, 'ഒരു': 1 };
  // ---------------------------------------------------------------- text -> words
  function norm(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[\u{1D400}-\u{1D7FF}\uFF01-\uFF5E]/gu, function (c) { return c.normalize('NFKC'); }); // 𝗚𝘆𝗿𝗼𝘀𝗰𝗼𝗽𝗲 -> Gyroscope
    s = s.normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '');
    s = s.replace(/[\u0D7A-\u0D7F\u0D54-\u0D56\u0D4E]/g, function (c) { return CHILLU[c]; }).replace(/\u0D4D{2,}/g, '\u0D4D');
    s = s.replace(/[\u0D66-\u0D6F]/g, function (c) { return String(c.charCodeAt(0) - 0x0D66); });
    s = s.replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u03A9\u2126]/g, ' ohm ').toLowerCase();
    s = s.replace(/[\u2019'\u0060]/g, '');
    s = s.replace(/\+\s?ve(?![\p{L}])/gu, ' positive ').replace(/-\s?ve(?![\p{L}])/gu, ' negative ');
    s = s.replace(/[^\p{L}\p{M}\p{N}.]+/gu, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ');
    s = s.replace(/(\d)(\p{L})/gu, '$1 $2').replace(/(\p{L})(\d)/gu, '$1 $2');
    return s.replace(/\s+/g, ' ').trim();
  }
  function isNum(w) { return /^\d+(\.\d+)?$/.test(w); }
  function isLat(w) { return /^[a-z]+$/.test(w); }
  function isMl(w) { return /^[\u0D00-\u0D7F]+$/.test(w); }
  function numWord(w) { return NUMW[w] || NUMW[w.replace(/\u0D41$/, '\u0D4D')] || null; }
  // units that may follow a number (dropped on both sides: 3.7 = 3.7V = 3.7 volt)
  var UNITS = {}; ['v', 'volt', 'volts', 'വോൾട്ട്', 'വോൾട്ടു', 'a', 'amp', 'amps', 'ampere', 'amperes', 'ആമ്പ്', 'ആംപിയർ', 'ആമ്പിയർ', 'ma', 'mah', 'ohm', 'ohms', 'ഓം', 'ഓംസ്', 'w', 'watt', 'watts', 'വാട്ട്', 'hz', 'hertz', 'ഹെർട്സ്', 'mv', 'kv', 'ഡിഗ്രി', 'degree', 'degrees'].forEach(function (u) { UNITS[norm(u)] = 1; });
  function words(s) {
    var w = norm(s).split(' ').filter(Boolean).map(function (x) { return numWord(x) || x; });
    var out = []; w.forEach(function (x, i) { if (UNITS[x] && out.length && isNum(out[out.length - 1])) return; out.push(x); });
    var f = out.filter(function (x) { return !STOP[x]; });
    return f.length ? f : out;
  }
  // ---------------------------------------------------------------- Malayalam <-> English word list (same meaning)
  var GROUPS = [
    ['negative', 'നെഗറ്റീവ്', 'നെഗറ്റിവ്', 'minus', 'മൈനസ്', 'neg'], ['positive', 'പോസിറ്റീവ്', 'പോസിറ്റിവ്', 'plus', 'പ്ലസ്', 'pos'],
    ['resistance', 'പ്രതിരോധം', 'റെസിസ്റ്റൻസ്', 'resistence'], ['electricity', 'വൈദ്യുതി', 'വൈദ്യുതം', 'current', 'കറന്റ്', 'കറണ്ട്'],
    ['voltage', 'വോൾട്ടേജ്'], ['heat', 'താപം', 'ചൂട്', 'ഹീറ്റ്'], ['cold', 'തണുപ്പ്'], ['light', 'വെളിച്ചം', 'പ്രകാശം', 'ലൈറ്റ്'], ['sound', 'ശബ്ദം', 'സൗണ്ട്'],
    ['charging', 'charge', 'ചാർജിംഗ്', 'ചാർജിങ്', 'ചാർജിങ്ങ്', 'ചാർജ്'], ['ground', 'ഗ്രൗണ്ട്', 'gnd', 'earth', 'എർത്ത്', 'ഭൂമി'],
    ['yes', 'അതെ', 'ശരി', 'ശരിയാണ്', 'true', 'correct', 'യെസ്'], ['no', 'അല്ല', 'ഇല്ല', 'തെറ്റ്', 'തെറ്റാണ്', 'false', 'wrong', 'incorrect', 'നോ'],
    ['conductor', 'ചാലകം', 'കണ്ടക്ടർ'], ['insulator', 'കുചാലകം', 'ഇൻസുലേറ്റർ'], ['semiconductor', 'അർദ്ധചാലകം', 'അർധചാലകം', 'സെമികണ്ടക്ടർ'],
    ['copper', 'ചെമ്പ്', 'കോപ്പർ'], ['silver', 'വെള്ളി', 'സിൽവർ'], ['gold', 'സ്വർണ്ണം', 'സ്വർണം', 'ഗോൾഡ്'], ['iron', 'ഇരുമ്പ്', 'അയൺ'], ['wood', 'മരം', 'വുഡ്'],
    ['rubber', 'റബ്ബർ', 'റബർ'], ['water', 'വെള്ളം', 'വാട്ടർ'], ['air', 'വായു', 'എയർ'], ['speed', 'വേഗം', 'സ്പീഡ്'], ['energy', 'ഊർജ്ജം', 'ഊർജം', 'എനർജി'],
    ['magnet', 'കാന്തം', 'മാഗ്നെറ്റ്'], ['magnetic', 'കാന്തികം', 'കാന്തിക', 'മാഗ്നെറ്റിക്'], ['atom', 'ആറ്റം'], ['fast', 'വേഗത'], ['power', 'പവർ', 'ശക്തി'],
    ['infrared', 'ഇൻഫ്രാറെഡ്', 'ഇൻഫ്രറെഡ്', 'ir'], ['smartphone', 'സ്മാർട്ട്ഫോൺ'], ['signal', 'സിഗ്നൽ'], ['ear', 'ചെവി'], ['face', 'മുഖം'], ['distance', 'ദൂരം', 'ഡിസ്റ്റൻസ്'],
    ['pressure', 'മർദ്ദം', 'മർദം', 'പ്രഷർ'], ['direction', 'ദിശ', 'ഡയറക്ഷൻ'], ['brightness', 'ബ്രൈറ്റ്നസ്'], ['partially', 'ഭാഗികമായി'], ['fully', 'പൂർണ്ണമായും', 'പൂർണമായും', 'പൂർണ്ണമായി', 'പൂർണമായി', 'completely'],
    ['block', 'ബ്ലോക്ക്', 'തടയുക', 'തടയുന്നു'], ['allow', 'കടത്തിവിടുക', 'കടത്തിവിടുന്നു']
  ];
  var CANON = {};
  GROUPS.forEach(function (g) { g.forEach(function (v) { var t = norm(v).split(' '); if (t.length === 1 && t[0]) CANON[t[0]] = g[0]; }); });
  // ---------------------------------------------------------------- word equality: 0 no, 1 typo, 2 same sound / meaning / slip, 3 equal
  function ed(a, b) { // Damerau (adjacent swap = 1 edit)
    var A = Array.from(a), B = Array.from(b), d = [], i, j;
    for (i = 0; i <= A.length; i++) { d[i] = [i]; } for (j = 0; j <= B.length; j++) d[0][j] = j;
    for (i = 1; i <= A.length; i++) for (j = 1; j <= B.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && A[i - 1] === B[j - 2] && A[i - 2] === B[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[A.length][B.length];
  }
  function tol(n, ml) { return ml ? (n >= 7 ? 2 : n >= 4 ? 1 : 0) : (n >= 8 ? 2 : n >= 4 ? 1 : 0); }
  function sk(w) { return Z.key(Z.roman(w)); }
  function sk2(w) { return Z.key(Z.roman(w, 1)); }
  function cross(lat, ml) { // English word <-> Malayalam word: the same sound
    var k = Z.key(lat); if (!k || lat.length < 2) return false;
    var r1 = Z.roman(ml), r2 = Z.roman(ml, 1);
    if (Z.key(r1) !== k && Z.key(r2) !== k) return false;
    return k.length >= 2 || Math.abs(lat.length - r1.length) <= 1;
  }
  function wordEq(a, b) {
    if (a === b) return 3;
    var na = isNum(a), nb = isNum(b);
    if (na || nb) return na && nb && parseFloat(a) === parseFloat(b) ? 3 : 0;
    var ca = CANON[a], cb = CANON[b]; if (ca && ca === cb) return 2;
    var la = isLat(a), lb = isLat(b), ma = isMl(a), mb = isMl(b);
    if (la && lb) {
      if (Math.min(a.length, b.length) >= 3 && (a + 's' === b || b + 's' === a || a + 'es' === b || b + 'es' === a)) return 2;
      var n = Math.min(a.length, b.length);
      if (n < 4) return 0;
      if (ed(a, b) <= tol(n, false)) return 1;
      var ka = Z.key(a); if (ka.length >= 2 && ka === Z.key(b) && ed(a, b) <= (ka.length >= 3 ? 3 : 2)) return 2; // Manglish: kapasitor = capacitor
      return 0;
    }
    if (ma && mb) {
      if (Z.same(a, b) || Z.same(b, a)) return 2; // vowel marks, trailing ് / ു
      var n2 = Math.min(a.length, b.length); if (n2 < 4) return 0;
      var s1 = sk(a), s2 = sk(b), t1 = sk2(a), t2 = sk2(b);
      if (s1.length >= 2 && (s1 === s2 || t1 === t2 || s1 === t2 || t1 === s2) && ed(a, b) <= 3) return 2; // കാഥോഡ് = കാതോഡ്
      if (ed(a, b) <= tol(n2, true)) return 1;
      return 0;
    }
    if (la && mb) return cross(a, b) ? 2 : 0;
    if (lb && ma) return cross(b, a) ? 2 : 0;
    return 0;
  }
  // ---------------------------------------------------------------- word lists: best ordered alignment (join / split of neighbours allowed)
  function align(T, W) {
    var memo = {};
    function better(x, y) { if (!y) return true; if (x.tc !== y.tc) return x.tc > y.tc; if (x.wc !== y.wc) return x.wc > y.wc; return x.min > y.min; }
    function f(i, j) {
      var key = i * 100 + j; if (memo[key]) return memo[key];
      var best = { tc: 0, wc: 0, nm: 0, min: 3 };
      if (i < T.length) {
        var c = f(i + 1, j); if (better(c, best)) best = c;
        if (j < W.length) {
          c = f(i, j + 1); if (better(c, best)) best = c;
          var s = wordEq(T[i], W[j]);
          if (s) { c = f(i + 1, j + 1); c = { tc: c.tc + 1, wc: c.wc + 1, nm: c.nm + (isNum(W[j]) ? 1 : 0), min: Math.min(c.min, s) }; if (better(c, best)) best = c; }
          if (i + 1 < T.length && !isNum(T[i]) && !isNum(T[i + 1])) { s = wordEq(T[i] + T[i + 1], W[j]); if (s) { c = f(i + 2, j + 1); c = { tc: c.tc + 2, wc: c.wc + 1, nm: c.nm, min: Math.min(c.min, s, 2) }; if (better(c, best)) best = c; } }
          if (j + 1 < W.length && !isNum(W[j]) && !isNum(W[j + 1])) { s = wordEq(T[i], W[j] + W[j + 1]); if (s) { c = f(i + 1, j + 2); c = { tc: c.tc + 1, wc: c.wc + 2, nm: c.nm, min: Math.min(c.min, s, 2) }; if (better(c, best)) best = c; } }
        }
      }
      return (memo[key] = best);
    }
    return f(0, 0);
  }
  // how well one typed text fits one written answer: 0 = no, <1 = most words, 1 = with a typo, 2 = same sound/meaning, 3 = exact
  function fit(typed, answer) {
    var T = words(typed), W = words(answer); if (!T.length || !W.length) return 0;
    var r = align(T, W); if (r.tc !== T.length) return 0;
    if (r.wc === W.length) return r.min;
    var nums = W.filter(isNum).length; // a number can never be left out
    if (W.length >= 4 && T.length >= 2 && r.nm === nums && r.wc / W.length >= 0.6) return 0.9 * r.wc / W.length;
    return 0;
  }
  function parts(s) { // the whole text, the text without (brackets), and each (bracket) on its own
    s = String(s == null ? '' : s); var out = [s], nb = s.replace(/\([^)]*\)/g, ' ');
    if (nb.trim() && nb !== s) out.push(nb); s.replace(/\(([^)]*)\)/g, function (m, x) { if (x.trim()) out.push(x); return m; });
    return out;
  }
  function fitAny(typed, answer) { var best = 0, tp = parts(typed), ap = parts(answer); tp.forEach(function (t) { ap.forEach(function (a) { var v = fit(t, a); if (v > best) best = v; }); }); return best; }
  // q = {o:[4 options], a:index of the right one}. true when the typed text fits the right answer and fits it better than the wrong ones.
  function judge(typed, q) {
    if (!q || !q.o || q.o[q.a] == null) return false;
    var c = fitAny(typed, q.o[q.a]); if (c <= 0) return false; if (c >= 3) return true;
    var other = 0; q.o.forEach(function (o, i) { if (i !== q.a) other = Math.max(other, fitAny(typed, o)); });
    return c > other;
  }
  root.ZAnswer = { norm: norm, words: words, wordEq: wordEq, fit: fitAny, judge: judge, CANON: CANON };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZAnswer;
})(this);
