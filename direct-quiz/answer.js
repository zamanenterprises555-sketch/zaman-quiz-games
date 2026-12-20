/* Zaman Quiz Games - Direct Q&A Quiz: SMART flexible typed-answer checker (no A/B/C/D options).
 * window.ZDirectAnswer.check(typed, answer) -> { ok: boolean, why: string }
 *  - case / spacing / punctuation insensitive (English + Malayalam)
 *  - comma-separated valid answers: "5V, 5 volt" (also ; or newline separated)
 *  - units: 5V = 5 volt = 5 volts = 5 വോൾട്ട്, mV, A, mA, ohm, etc.
 *  - Malayalam / English / Manglish repair synonyms: capacitor = cap = കപ്പാസിറ്റർ ...
 *  - minor typo tolerance (edit distance 1 for 4-7 letters, 2 for 8+ letters), never for numbers
 *  - NUMBERS ARE STRICT: 3.7 is never 5, 5V is never 5mV
 */
(function (root) {
  'use strict';

  var SYN = [
    ['capacitor', 'capacitors', 'cap', 'caps', 'capacitance', 'കപ്പാസിറ്റർ', 'കപ്പാസിറ്ററുകൾ', 'കപ്പാസിറ്റ', 'kapasitor', 'capacitoru', 'condenser'],
    ['resistor', 'resistors', 'resistance', 'റെസിസ്റ്റർ', 'റെസിസ്റ്ററുകൾ', 'resistoru'],
    ['charging', 'charge', 'ചാർജിംഗ്', 'ചാർജ്', 'ചാർജിങ്', 'charjing', 'charj'],
    ['charger', 'ചാർജർ', 'ചാർജറ്', 'charjer'],
    ['short', 'shorted', 'shorting', 'ഷോർട്ട്', 'shorte'],
    ['ic', 'ics', 'ഐസി', 'ഐ.സി', 'chip', 'ചിപ്പ്'],
    ['battery', 'batt', 'ബാറ്ററി', 'batteri', 'battry'],
    ['display', 'screen', 'ഡിസ്പ്ലേ', 'സ്ക്രീൻ', 'lcd'],
    ['ground', 'gnd', 'ഗ്രൗണ്ട്', 'earth', 'എർത്ത്'],
    ['voltage', 'വോൾട്ടേജ്', 'voltej'],
    ['current', 'കറന്റ്', 'karent'],
    ['open', 'ഓപ്പൺ', 'ഓപൺ'],
    ['multimeter', 'meter', 'മൾട്ടിമീറ്റർ', 'മീറ്റർ', 'multimetr'],
    ['diode', 'ഡയോഡ്', 'diod'],
    ['coil', 'inductor', 'കോയിൽ', 'koil'],
    ['fuse', 'ഫ്യൂസ്'],
    ['speaker', 'സ്പീക്കർ'],
    ['microphone', 'mic', 'മൈക്ക്', 'മൈക്രോഫോൺ'],
    ['network', 'നെറ്റ്‌വർക്ക്', 'നെറ്റ്വർക്ക്', 'netwerk'],
    ['dead', 'ഡെഡ്'],
    ['boot', 'booting', 'ബൂട്ട്', 'ബൂട്ടിംഗ്'],
    ['backlight', 'ബാക്ക്‌ലൈറ്റ്', 'ബാക്ക് ലൈറ്റ്', 'back light'],
    ['connector', 'കണക്ടർ', 'കണക്റ്റർ', 'port', 'പോർട്ട്'],
    ['motherboard', 'board', 'ബോർഡ്', 'മദർബോർഡ്'],
    ['water', 'liquid', 'വെള്ളം', 'വാട്ടർ'],
    ['heat', 'heating', 'ചൂട്', 'ഹീറ്റ്'],
    ['pmic', 'പിഎംഐസി', 'power ic', 'poweric'],
    ['yes', 'അതെ', 'athe', 'ഉണ്ട്'],
    ['no', 'ഇല്ല', 'illa', 'അല്ല', 'alla']
  ];
  var UNIT = [
    ['v', 'volt', 'volts', 'വോൾട്ട്'],
    ['mv', 'millivolt', 'millivolts', 'മില്ലിവോൾട്ട്'],
    ['a', 'amp', 'amps', 'ampere', 'amperes', 'ആമ്പിയർ'],
    ['ma', 'milliamp', 'milliamps', 'milliampere', 'milliamperes'],
    ['ohm', 'ohms', 'Ω', 'ഓം', 'ഓംസ്'],
    ['kohm', 'kiloohm', 'kiloohms'],
    ['hz', 'hertz'], ['khz', 'kilohertz'], ['mhz', 'megahertz'],
    ['mah', 'milliamperehour', 'milliamperehours'],
    ['w', 'watt', 'watts', 'വാട്ട്'],
    ['%', 'percent', 'percentage', 'ശതമാനം']
  ];

  var SYNMAP = {}, UNITMAP = {};
  SYN.forEach(function (g) { g.forEach(function (w) { SYNMAP[clean(w)] = g[0]; }); });
  UNIT.forEach(function (g) { g.forEach(function (w) { UNITMAP[clean(w)] = g[0]; }); });

  function clean(s) {
    s = String(s == null ? '' : s).normalize('NFC').toLowerCase();
    s = s.replace(/[\u200B-\u200D\uFEFF]/g, '');
    s = s.replace(/(\d)\s*\.\s*(\d)/g, '$1\u0001$2');
    s = s.replace(/[.,;:!?"'`´’‘“”()\[\]{}\-–—_\/\\|+=*<>~@#$^&]/g, ' ');
    s = s.replace(/\u0001/g, '.');
    return s.replace(/\s+/g, ' ').trim();
  }

  function tokens(s) {
    var raw = clean(s).split(' ').filter(Boolean), out = [], i;
    for (i = 0; i < raw.length; i++) {
      var t = raw[i], nu = /^(\d+(?:\.\d+)?)(\D.*)$/.exec(t);
      if (/^\d+(?:\.\d+)?$/.test(t) && i + 1 < raw.length && UNITMAP[raw[i + 1]]) {
        out.push(String(parseFloat(t)) + UNITMAP[raw[i + 1]]); i++; continue;
      }
      if (nu && UNITMAP[nu[2]]) { out.push(String(parseFloat(nu[1])) + UNITMAP[nu[2]]); continue; }
      if (/^\d+(?:\.\d+)?$/.test(t)) { out.push(String(parseFloat(t))); continue; }
      if (SYNMAP[t]) { out.push(SYNMAP[t]); continue; }
      out.push(t);
    }
    var joined = [];
    for (var j = 0; j < out.length; j++) {
      if (j + 1 < out.length) {
        var two = out[j] + ' ' + out[j + 1];
        if (SYNMAP[two]) { joined.push(SYNMAP[two]); j++; continue; }
      }
      joined.push(out[j]);
    }
    return joined;
  }

  function numbers(toks) { return toks.filter(function (t) { return /\d/.test(t); }).sort().join('|'); }

  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }
  var FILLER = {}; ['it','is','a','an','the','its','answer','this','that','ആണ്','ഇത്','അത്','ഉത്തരം','aanu','anu'].forEach(function (w) { FILLER[w] = 1; });
  function chars(s) { return Array.from(s); }
  function allowed(len) { return len >= 8 ? 2 : len >= 4 ? 1 : 0; }

  function oneMatch(typed, alt) {
    var T = tokens(typed), A = tokens(alt);
    if (!T.length || !A.length) return false;
    var ts = T.join(' '), as = A.join(' ');
    if (ts === as) return true;
    if (T.join('') === A.join('')) return true;
    if (numbers(T) !== numbers(A)) return false;
    var tl = chars(ts.replace(/ /g, '')), al = chars(as.replace(/ /g, ''));
    var lim = allowed(Math.max(tl.length, al.length));
    if (lim && lev(tl, al) <= lim) return true;
    // typed answer = correct answer + only filler words ("it is a capacitor")
    if (A.length && T.length > A.length && (' ' + ts + ' ').indexOf(' ' + as + ' ') >= 0) {
      var rest = (' ' + ts + ' ').replace(' ' + as + ' ', ' ').trim();
      if (!rest || rest.split(' ').every(function (w) { return FILLER[w]; })) return true;
    }
    return false;
  }

  function alternatives(answer) {
    return String(answer == null ? '' : answer).split(/\s*[,;\n]\s*|\s+അല്ലെങ്കിൽ\s+|\s+or\s+/i).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function check(typed, answer) {
    if (!clean(typed)) return { ok: false, why: 'empty' };
    var alts = alternatives(answer);
    for (var i = 0; i < alts.length; i++) if (oneMatch(typed, alts[i])) return { ok: true, why: 'match', matched: alts[i] };
    if (alts.length > 1 && oneMatch(typed, answer)) return { ok: true, why: 'match' };
    return { ok: false, why: 'wrong' };
  }

  // Bulk text: one pair per line, "Question = Answer" or "Question | Answer" (also tab). -> {pairs, bad:[lineNo]}
  function parseBulk(text) {
    var pairs = [], bad = [];
    String(text || '').split(/\r?\n/).forEach(function (line, idx) {
      var l = line.trim(); if (!l) return;
      var m = /^(.+?)\s*(?:=|\||\t)\s*(.+)$/.exec(l);
      if (!m || !m[1].trim() || !m[2].trim()) { bad.push(idx + 1); return; }
      pairs.push({ question: m[1].trim(), answer: m[2].trim() });
    });
    return { pairs: pairs, bad: bad };
  }

  root.ZDirectAnswer = { check: check, parseBulk: parseBulk, clean: clean, tokens: tokens };
})(typeof window !== 'undefined' ? window : globalThis);
