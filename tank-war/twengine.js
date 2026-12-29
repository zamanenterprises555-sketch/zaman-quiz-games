/* Zaman Tank War - Battle Royale Quiz Engine (v1.1.0)
 *  - v1.0.5 All Sets Shuffled: set '__all__' = questions of every playable shared set, mixed, no repeat until all are used.
 * Pure state reducer shared by Solo and Multiplayer (Firebase RTDB rooms/ with v: 2, gm: 'tw1').
 * Uses the EXACT same Shared Question Sets as Repair Rally (../rally/questions.js + Firebase rallyQ/).
 *
 * Agreed Rules:
 *  - Free-for-all Battle Royale: every player gets a tank; last surviving tank wins.
 *  - Exact Q&A Typing: player picks a target -> receives Question + Exact Answer -> must type BOTH
 *    character-for-character (exact letters, punctuation, English uppercase/lowercase) with Copy-Paste blocked.
 *  - v1.0.4 Rounds + Mutual Duel Lock: when A selects B, B is automatically locked onto A (1v1 duel).
 *    Neither can pick anyone else and nobody else can pick A or B. Each fights ONE duel per round.
 *  - v1.0.4 Bye: a player left without an opponent this round (odd count) gets a Bye and goes to the
 *    next round without fighting. When every duel of the round is over, the next round starts.
 *  - Live Non-stop & 1-Hit Kill: clicking Shoot Target destroys the target instantly (+10 pts, +1 kill).
 *  - 5-Second Shield: granted to the killer after a kill, to anyone whose target was destroyed by someone else (reset),
 *    and to late-joining tanks on spawn. Shielded tanks cannot be shot until shield expires.
 *  - Live Points Leaderboard & Clear Game Ending: auto-ends when 1 alive tank remains (+15 survival bonus),
 *    or Admin can click "End Game" anytime to declare the winner by points.
 */
(function (root) {
  'use strict';
  var GM = 'tw1';
  var ROOM_V = 2;
  var MAX_TANKS = 16;
  var MIN_TANKS = 2;
  var MAX_PLAYERS = 40;
  var SHIELD_MS = 5000;
  var KILL_PTS = 10;
    var FEED_MAX = 12;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, seed) {
    var a = arr.slice(), r = rng(seed);
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a;
  }
  function cleanName(s) { return String(s || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 20); }
  function cleanPh(s) { return String(s || '').replace(/\D/g, '').replace(/^91(?=[6-9]\d{9}$)/, '').replace(/^0(?=[6-9]\d{9}$)/, '').slice(0, 10); }
  function validPh(s) { return /^[6-9]\d{9}$/.test(cleanPh(s)); }

  // Normalize any question object (MCQ from rally/questions.js / rallyQ OR direct Q&A) into { q, a, img }
  // v1.0.2: same safe normalization for the shown question/answer and the typed text.
  // Visible punctuation is mapped to what a normal phone keyboard can type. Invisible joiners
  // (ZWSP, ZWNJ, ZWJ, BOM) are ignored only when comparing, so Malayalam spelling stays the same
  // on screen. English case, spelling, spaces and visible punctuation stay strict.
  function displayExact(s) {
    s = String(s == null ? '' : s);
    if (s.normalize) s = s.normalize('NFC');
    return s
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u00A0/g, ' ');
  }
  // v1.0.3: Malayalam keyboards (Android Gboard) emit visually identical but differently encoded text.
  // Legacy chillu = consonant + virama + ZWJ, so convert those BEFORE stripping joiners.
  // Atomic chillu nta (ൻ + ് + റ) is the same glyph as na + ് + റ (ന്റ).
  // v1.0.4: typed text is compared leniently ONLY for keyboard side-effects that the player cannot see
  // or did not mean: leading/trailing spaces or newlines (Gboard auto-space, Enter key), repeated spaces,
  // and untypeable "fancy" Unicode letters (Mathematical Bold letters like G-bold -> G). English case,
  // spelling, inner spaces and visible punctuation stay strict.
  function normTyped(s) {
    s = normExact(s).replace(/[\s\u00A0\u2000-\u200B\u2028\u2029\u3000]+/g, ' ').trim();
    // v1.0.6: Gboard Malayalam suggestion taps often insert an unwanted space before ? . , : ; ) or after (
    s = s.replace(/\s+([?!.,:;\)\]])/g, '$1').replace(/([\(\[])\s+/g, '$1');
    return s;
  }
  function sameExact(typed, expected) { return normTyped(typed) === normTyped(expected); }

  function normExact(s) {
    s = displayExact(s);
    if (s.normalize) s = s.normalize('NFKC'); // fancy styled Latin letters -> plain letters
    s = s.replace(/[\u03A9\u2126]/g, 'Ohm'); // Greek Omega / Ohm sign -> typable "Ohm"
    s = s.replace(/\u00D7/g, 'x'); // multiplication sign -> typable "x"
    // v1.0.4: na + virama + ZWJ + ra is drawn as the nta conjunct (same as na + virama + ra),
    // NOT as chillu-n + ra. Map it to nta BEFORE the legacy-chillu rule below, otherwise it became
    // chillu-n + ra and a player who typed the normal nta saw the same text but could not Shoot.
    s = s.replace(/\u0D28\u0D4D\u200D\u0D31/g, '\u0D28\u0D4D\u0D31');
    s = s
      .replace(/\u0D23\u0D4D\u200D/g, '\u0D7A')
      .replace(/\u0D28\u0D4D\u200D/g, '\u0D7B')
      .replace(/\u0D30\u0D4D\u200D/g, '\u0D7C')
      .replace(/\u0D31\u0D4D\u200D/g, '\u0D7C')
      .replace(/\u0D32\u0D4D\u200D/g, '\u0D7D')
      .replace(/\u0D33\u0D4D\u200D/g, '\u0D7E')
      .replace(/\u0D15\u0D4D\u200D/g, '\u0D7F');
    s = s.replace(/\u0D7B\u0D4D\u0D31/g, '\u0D28\u0D4D\u0D31');
    s = s
      .replace(/\u0D46\u0D3E/g, '\u0D4A')
      .replace(/\u0D47\u0D3E/g, '\u0D4B')
      .replace(/\u0D46\u0D57/g, '\u0D4C')
      .replace(/\u0D4C/g, '\u0D57');
    return s.replace(/[\u200B\u200C\u200D\uFEFF]/g, '');
  }

  // v1.0.6: Single-box Q&A parser and matcher.
  // Accepts:
  //   "ചോദ്യം: <q>\nഉത്തരം: <a>" (with or without spaces around :, newline or space)
  //   "<q>\n<a>" or "<q> <a>" (with one label or no labels at all)
  function isLabelPrefix(txt, label) {
    var t = normExact(txt).replace(/\s+/g, '');
    if (!t) return false;
    var l = normExact(label).replace(/\s+/g, '');
    return t.length <= l.length && l.indexOf(t) === 0;
  }

  function parseSingleBox(typed, qa) {
    var raw = String(typed == null ? '' : typed).replace(/\r\n?/g, '\n');
    var trimmed = raw.trim();
    if (!trimmed) return { q: '', a: '', hasAnswerPart: false };

    // 1) Look for explicit "ഉത്തരം:" / "ഉത്തരം :" separator (inline or on a new line)
    var aSep = /(?:^|\n|\s)ഉത്തരം\s*[:：]\s*/;
    var mSep = raw.match(aSep);
    var qRaw = '', aRaw = '', hasA = false;
    if (mSep) {
      qRaw = raw.slice(0, mSep.index);
      aRaw = raw.slice(mSep.index + mSep[0].length);
      hasA = true;
    } else {
      // Also allow "\nഉത്തരം <answer>" (without colon) on a new line
      var aLineSep = /\n\s*ഉത്തരം\s+/;
      var mLine = raw.match(aLineSep);
      if (mLine) {
        qRaw = raw.slice(0, mLine.index);
        aRaw = raw.slice(mLine.index + mLine[0].length);
        hasA = true;
      } else {
        qRaw = raw;
      }
    }

    // Strip optional leading "ചോദ്യം:" / "ചോദ്യം :" label from qRaw
    var qStripped = qRaw.replace(/^\s*ചോദ്യം\s*[:：]\s*/, '');
    if (qStripped === qRaw && !hasA && isLabelPrefix(qRaw.trim(), 'ചോദ്യം:')) {
      return { q: '', a: '', hasAnswerPart: false };
    }
    // Also strip "ചോദ്യം " followed by the question if no colon was typed
    if (qStripped === qRaw && /^\s*ചോദ്യം\s+/.test(qRaw) && qa && qa.q) {
      var withoutWord = qRaw.replace(/^\s*ചോദ്യം\s+/, '');
      if (normTyped(qa.q).indexOf(normTyped(withoutWord).slice(0, Math.min(8, normTyped(withoutWord).length))) === 0) {
        qStripped = withoutWord;
      }
    }

    if (hasA) {
      return { q: qStripped.trim(), a: aRaw.trim(), hasAnswerPart: true };
    }

    // 2) No explicit "ഉത്തരം:" label yet -> check newline split
    var lines = qStripped.split('\n').map(function (l) { return l.trim(); }).filter(function (l) { return l.length > 0; });
    if (lines.length >= 2) {
      var first = lines[0];
      var rest = lines.slice(1).join(' ');
      if (isLabelPrefix(rest, 'ഉത്തരം:')) {
        return { q: first, a: '', hasAnswerPart: true };
      }
      return { q: first, a: rest, hasAnswerPart: true };
    }

    // 3) Single line without labels: if it starts with the full question, split off the answer!
    var single = qStripped.trim();
    if (qa && qa.q) {
      var nSingle = normTyped(single);
      var nQ = normTyped(qa.q);
      if (nQ && nSingle.length > nQ.length && nSingle.indexOf(nQ) === 0) {
        var rem = nSingle.slice(nQ.length).trim();
        if (isLabelPrefix(rem, 'ഉത്തരം:')) return { q: nQ, a: '', hasAnswerPart: true };
        return { q: nQ, a: rem, hasAnswerPart: true };
      }
    }
    return { q: single, a: '', hasAnswerPart: false };
  }

  function matchQA(typed, qa) {
    if (!qa) return { ok: false, qOk: false, aOk: false, q: '', a: '', hasAnswerPart: false };
    var p;
    if (typed && typeof typed === 'object') {
      p = { q: String(typed.q || ''), a: String(typed.a || ''), hasAnswerPart: true };
    } else {
      p = parseSingleBox(typed, qa);
    }
    var qOk = sameExact(p.q, qa.q);
    var aOk = sameExact(p.a, qa.a);
    return { ok: qOk && aOk, qOk: qOk, aOk: aOk, q: p.q, a: p.a, hasAnswerPart: p.hasAnswerPart };
  }

  // v1.0.6: Single source of truth for whether a player can shoot right now.
  // Used by BOTH updateTypingUi(), the Shoot click handler, and reduce('shoot').
  function canShoot(room, pid, typed, qs, now, botBypass) {
    if (!room || room.status !== 'playing' || !room.g) return { ok: false, reason: 'കളി നടക്കുന്നില്ല' };
    var ts = room.g.tanks || {}, atk = ts[pid];
    if (!atk || !atk.alive) return { ok: false, reason: 'നിങ്ങളുടെ ടാങ്ക് നശിച്ചുപോയി' };
    var tid = atk.target;
    if (atk.status !== 'busy' || !tid) return { ok: false, reason: 'ആദ്യം ഒരു ടാങ്കിനെ ടാർഗെറ്റ് ചെയ്യുക' };
    var tgt = ts[tid];
    if (!tgt || !tgt.alive) return { ok: false, reason: 'ഈ ടാങ്ക് ഇതിനകം പൊട്ടിത്തെറിച്ചു!' };
    var tNow = +now || Date.now();
    if ((tgt.shieldUntil || 0) > tNow) {
      var leftSec = Math.ceil((tgt.shieldUntil - tNow) / 1000);
      return { ok: false, shieldLeft: leftSec, reason: '🛡️ ടാർഗെറ്റിന് Shield ഉണ്ട്! ' + leftSec + ' സെക്കൻഡ് കാത്തിരിക്കൂ.' };
    }
    var qa = questionFor(room, pid, qs);
    if (!qa) return { ok: false, reason: 'ചോദ്യം ലഭ്യമല്ല' };
    if (botBypass) return { ok: true, target: tid, qa: qa, match: { ok: true, qOk: true, aOk: true, q: qa.q, a: qa.a, hasAnswerPart: true } };
    var m = matchQA(typed, qa);
    if (!m.ok) {
      var hint = !m.qOk && !m.aOk
        ? '❌ ചോദ്യവും ഉത്തരവും കൃത്യമായി ടൈപ്പ് ചെയ്യൂ (ചുവപ്പ് ഭാഗം നോക്കൂ).'
        : !m.qOk
          ? '❌ ചോദ്യം 100% ശരിയല്ല! അക്ഷരവും Capital/Small letter-ഉം ചിഹ്നവും നോക്കൂ.'
          : '❌ ഉത്തരം 100% ശരിയല്ല! അക്ഷരവും Capital/Small letter-ഉം ചിഹ്നവും നോക്കൂ.';
      return { ok: false, reason: hint, target: tid, qa: qa, match: m };
    }
    return { ok: true, target: tid, qa: qa, match: m };
  }

  // v1.0.6: Smart Malayalam voice-typing / paste burst detector.
  // Allows normal hand typing and 1-2 word Gboard suggestion taps; blocks dictation/paste bursts (3+ words or 25+ net chars).
  function insertedChunk(prev, now) {
    prev = String(prev || ''); now = String(now || '');
    if (now.length <= prev.length) return '';
    var i = 0;
    while (i < prev.length && prev.charAt(i) === now.charAt(i)) i++;
    var j = 0;
    while (j < prev.length - i && prev.charAt(prev.length - 1 - j) === now.charAt(now.length - 1 - j)) j++;
    return now.slice(i, now.length - j);
  }

  function isVoiceBurst(prev, now, inputType) {
    var t = String(inputType || '');
    if (t === 'insertFromDictation') return { blocked: true, reason: 'dictation' };
    if (t === 'insertFromPaste' || t === 'insertFromDrop' || t === 'insertFromYank') return { blocked: true, reason: 'paste' };
    prev = String(prev || ''); now = String(now || '');
    var delta = now.length - prev.length;
    if (delta <= 0) return { blocked: false, reason: '' };
    var added = insertedChunk(prev, now);
    var words = added.trim() ? added.trim().split(/\s+/).filter(Boolean) : [];
    if (words.length >= 3 || delta >= 25) return { blocked: true, reason: 'voice_burst' };
    return { blocked: false, reason: '' };
  }

  // v1.1.0: Local fallback concept check ONLY when AI judge network fails or times out.
  function localConceptFallback(typed, qa) {
    var raw = String(typed || '').trim();
    if (raw.replace(/\s+/g, '').length < 10) {
      return { ok: false, hint: 'ചോദ്യത്തിന്റെയും ഉത്തരത്തിന്റെയും ആശയം കുറച്ചുകൂടി വ്യക്തമായി എഴുതൂ!' };
    }
    if (qa && matchQA(raw, qa).ok) return { ok: true, hint: '' };
    var ref = (qa ? (String(qa.q || '') + ' ' + String(qa.a || '')) : '').toLowerCase();
    var refWords = ref.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(function (w) { return w.length >= 2; });
    var typedLow = raw.toLowerCase();
    var hits = 0, seen = {};
    refWords.forEach(function (w) {
      if (seen[w]) return;
      seen[w] = true;
      if (typedLow.indexOf(w) !== -1) hits++;
    });
    var uniq = Object.keys(seen).length;
    if (hits >= 2 || (uniq > 0 && hits / uniq >= 0.25)) return { ok: true, hint: '' };
    return { ok: false, hint: 'നെറ്റ്‌വർക്ക് സ്ലോ ആണ് — പ്രധാന വാക്കുകൾ ഉൾപ്പെടുത്തി വീണ്ടും ശ്രമിക്കൂ' };
  }

  function extractQA(item) {
    if (!item || typeof item !== 'object') return null;
    var q = displayExact(String(item.q || '')).trim();
    var a = '';
    if (Array.isArray(item.o) && typeof item.a === 'number' && item.o[item.a] != null) {
      a = displayExact(String(item.o[item.a])).trim();
    } else if (typeof item.ans === 'string' && item.ans.trim()) {
      a = displayExact(item.ans).trim();
    } else if (typeof item.a === 'string' && item.a.trim()) {
      a = displayExact(item.a).trim();
    }
    if (!q || !a) return null;
    return { q: q, a: a, img: item.img || '' };
  }

  // v1.0.5: the "All Sets Shuffled" choice
  var ALL_SET = '__all__';
  var ALL_LABEL = '🔀 എല്ലാ ചോദ്യങ്ങളും മിക്സ് (All Sets Shuffled)';
  function isAll(setName) { return setName === ALL_SET || setName === 'all'; }
  function setLabel(setName) { return isAll(setName) ? ALL_LABEL : String(setName == null ? '' : setName); }
  // every set that has at least one usable question, in a fixed order (same on every phone)
  function allSetNames(qs) {
    return Object.keys(qs || {}).filter(function (k) { return !isAll(k) && Array.isArray(qs[k]); }).sort(function (a, b) {
      var na = parseInt((a.match(/(\d+)\s*$/) || [])[1] || '0', 10), nb = parseInt((b.match(/(\d+)\s*$/) || [])[1] || '0', 10);
      var pa = a.replace(/\s*\d+\s*$/, ''), pb = b.replace(/\s*\d+\s*$/, '');
      return pa < pb ? -1 : pa > pb ? 1 : na - nb || (a < b ? -1 : a > b ? 1 : 0);
    });
  }
  function onePool(qs, setName) {
    var arr = (qs || {})[setName];
    if (!Array.isArray(arr)) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var qa = extractQA(arr[i]);
      if (qa) out.push(qa);
    }
    return out;
  }
  function pool(qs, setName) {
    if (!isAll(setName)) return onePool(qs, setName);
    var out = [], seen = {};
    allSetNames(qs).forEach(function (name) {
      onePool(qs, name).forEach(function (qa) {
        var key = normTyped(qa.q) + '\u0000' + normTyped(qa.a);
        if (seen[key]) return; // same question in two sets: only once
        seen[key] = 1; out.push(qa);
      });
    });
    return out;
  }

  function playable(qs, setName) {
    return pool(qs, setName).length >= 1;
  }

  function isAdmin(r, pid) {
    if (!r || !pid) return false;
    if (r.solo) return pid === 'solo' || pid === r.host;
    return r.adm ? pid === r.adm : pid === r.host;
  }

  function racerIds(r) {
    var ps = (r && r.players) || {};
    return Object.keys(ps).filter(function (id) {
      var p = ps[id];
      if (!p || p.out) return false;
      if (id === r.adm && !r.ap) return false;
      return p.role === 'r' || (id === r.adm && r.ap);
    }).sort(function (a, b) { return (ps[a].joinedAt || 0) - (ps[b].joinedAt || 0); });
  }

  function inGame(r, id) {
    return !!(r && r.g && r.g.tanks && r.g.tanks[id]);
  }

  function aliveIds(r) {
    var ts = (r && r.g && r.g.tanks) || {};
    return Object.keys(ts).filter(function (id) { return ts[id] && ts[id].alive; });
  }

  function nextCol(ps) {
    var used = {};
    Object.keys(ps || {}).forEach(function (id) { if (!ps[id].out) used[ps[id].col] = 1; });
    for (var i = 0; i < 16; i++) if (!used[i]) return i;
    return Object.keys(ps || {}).length % 11;
  }

  function newRoom(opts) {
    var pid = opts.pid, now = opts.now || Date.now();
    var p = { name: cleanName(opts.name) || 'കളിക്കാരൻ', role: (opts.adm === pid ? 's' : 'r'), col: 0, online: true, joinedAt: now };
    if (opts.th) p.th = opts.th;
    if (opts.ph && validPh(opts.ph)) p.ph = cleanPh(opts.ph);
    var r = {
      v: ROOM_V,
      gm: GM,
      code: opts.code,
      createdAt: now,
      host: pid,
      adm: opts.adm || null,
      sa: opts.sa ? 1 : 0,
      ap: false,
      status: 'lobby',
      set: opts.set || 'OPTIONAL QUESTIONS 1',
      gn: 0,
      solo: !!opts.solo,
      players: {}
    };
    r.players[pid] = p;
    return r;
  }

  function normalize(r) {
    if (!r) return r;
    r = clone(r);
    r.players = r.players || {};
    r.ap = !!r.ap;
    if (r.g) {
      r.g.tanks = r.g.tanks || {};
      r.g.deck = Array.isArray(r.g.deck) ? r.g.deck : [];
      r.g.feed = Array.isArray(r.g.feed) ? r.g.feed : [];
      r.g.deckPos = +r.g.deckPos || 0;
      r.g.round = +r.g.round || 1;
      r.g.shotSeq = +r.g.shotSeq || 0;
      Object.keys(r.g.tanks).forEach(function (id) {
        var t = r.g.tanks[id];
        if (!t) return;
        t.alive = !!t.alive;
        // v1.0.4 round statuses: busy (in a duel), done (won this round's duel, waits), bye (no opponent)
        t.status = !t.alive ? 'dead' : (t.status === 'busy' && t.target ? 'busy' : ((t.status === 'done' || t.status === 'bye') ? t.status : 'free'));
        t.target = t.status === 'busy' ? t.target : null;
        t.prog = +t.prog || 0;
        t.kills = +t.kills || 0;
        t.pts = +t.pts || 0;
        t.shieldUntil = +t.shieldUntil || 0;
        if (typeof t.qi !== 'number') t.qi = null;
      });
    }
    return r;
  }

  function nextQuestionIndex(g, poolLen, prevQi) {
    if (!poolLen || poolLen <= 0) return 0;
    function fresh(extra) {
      var idxs = [];
      for (var i = 0; i < poolLen; i++) idxs.push(i);
      g.deck = shuffle(idxs, (g.seed || 1) + (g.deckCycle || 0) * 7919 + extra + 17);
      g.deckPos = 0;
    }
    if (!g.deck || g.deck.length !== poolLen) fresh(0);
    // v1.0.5: when every question was used once, reshuffle (new order) instead of repeating the same order
    if (g.deckPos >= g.deck.length) {
      var lastQi = g.deck[g.deck.length - 1];
      g.deckCycle = (g.deckCycle || 0) + 1;
      fresh(0);
      if (poolLen > 1 && g.deck[0] === lastQi) { var sw = g.deck[0]; g.deck[0] = g.deck[1]; g.deck[1] = sw; }
    }
    var qi = g.deck[g.deckPos];
    g.deckPos = g.deckPos + 1;
    if (poolLen > 1 && qi === prevQi) {
      if (g.deckPos >= g.deck.length) {
        g.deckCycle = (g.deckCycle || 0) + 1;
        fresh(0);
        if (g.deck[0] === qi && poolLen > 1) { var sw2 = g.deck[0]; g.deck[0] = g.deck[1]; g.deck[1] = sw2; }
      }
      qi = g.deck[g.deckPos];
      g.deckPos = g.deckPos + 1;
    }
    return qi;
  }

  // v1.0.4 Mutual Duel Lock rule:
  // You can select ONLY an alive opponent who is still 'free' this round, and only while YOU are 'free'.
  // The selected opponent is locked back onto you automatically, so nobody can share or steal a target.
  function canSelectTarget(r, me, tid) {
    if (!r || r.status !== 'playing' || !r.g || !me || !tid || me === tid) return false;
    var ts = r.g.tanks || {}, myT = ts[me], tgT = ts[tid];
    if (!myT || !myT.alive || !tgT || !tgT.alive) return false;
    if (myT.status !== 'free') return false;
    return tgT.status === 'free';
  }

  // Why can't I pick this tank? (simple Malayalam reason for the UI)
  function targetBlockReason(r, me, tid) {
    if (canSelectTarget(r, me, tid)) return '';
    var ts = (r && r.g && r.g.tanks) || {}, myT = ts[me], tgT = ts[tid];
    if (!myT || !myT.alive) return 'നിങ്ങൾ കളിയിലില്ല';
    if (!tgT || !tgT.alive) return 'ഈ ടാങ്ക് ഇപ്പോൾ കളിയിലില്ല';
    if (myT.status === 'busy') return '🔒 നിങ്ങൾ ഇപ്പോൾ ഒരു ഡ്യുവലിൽ ആണ്';
    if (myT.status === 'done') return '✅ ഈ റൗണ്ടിലെ പോരാട്ടം കഴിഞ്ഞു. അടുത്ത റൗണ്ട് കാത്തിരിക്കൂ';
    if (myT.status === 'bye') return '🎟️ Bye! പോരാടാതെ അടുത്ത റൗണ്ടിലേക്ക്';
    if (tgT.status === 'busy') return '🔒 ഇയാൾ മറ്റൊരാളുമായി ഡ്യുവലിൽ ആണ്';
    if (tgT.status === 'done') return '✅ ഇയാൾ ഈ റൗണ്ടിലെ പോരാട്ടം കഴിഞ്ഞു';
    if (tgT.status === 'bye') return '🎟️ ഇയാൾക്ക് ഈ റൗണ്ടിൽ Bye ആണ്';
    return 'ഇപ്പോൾ തിരഞ്ഞെടുക്കാൻ പറ്റില്ല';
  }

  function idsWithStatus(r, st) {
    var ts = (r && r.g && r.g.tanks) || {};
    return Object.keys(ts).filter(function (id) { return ts[id] && ts[id].alive && ts[id].status === st; });
  }

  // Round check after every change:
  //  - exactly one 'free' player and nobody else free -> that player gets a Bye for this round
  //  - no 'busy' duel left and nobody 'free' -> next round (all alive players become free again)
  function settleRounds(r, now) {
    if (!r || r.status !== 'playing' || !r.g) return;
    var g = r.g, guard = 0;
    while (guard++ < 4) {
      if (finishBySurvivor(r, now)) return;
      var free = idsWithStatus(r, 'free'), busy = idsWithStatus(r, 'busy');
      if (free.length === 1) {
        var bid = free[0], bt = g.tanks[bid];
        bt.status = 'bye'; bt.target = null; bt.qi = null; bt.prog = 0;
        var bn = (r.players[bid] && r.players[bid].name) || 'ടാങ്ക്';
        pushFeed(g, '🎟️ ' + bn + '-ന് ഈ റൗണ്ടിൽ എതിരാളി ഇല്ല (Bye)! പോരാടാതെ അടുത്ത റൗണ്ടിലേക്ക്.', now, 'bye');
        free = [];
      }
      if (busy.length === 0 && free.length === 0) {
        var alive = aliveIds(r);
        if (alive.length < 2) return;
        g.round = (+g.round || 1) + 1;
        alive.forEach(function (id) {
          var t = g.tanks[id];
          t.status = 'free'; t.target = null; t.qi = null; t.prog = 0;
        });
        pushFeed(g, '🔔 റൗണ്ട് ' + g.round + ' തുടങ്ങി! ' + alive.length + ' ടാങ്കുകൾ. പുതിയ ടാർഗെറ്റ് തിരഞ്ഞെടുക്കൂ.', now, 'round');
        continue; // next round may itself have a single player? no (alive >= 2) but re-check anyway
      }
      return;
    }
  }

  function releasePartner(r, goneId, now, msg) {
    // The duel partner of a player who left / was kicked has finished this round's duel.
    var ts = r.g.tanks;
    Object.keys(ts).forEach(function (oid) {
      var ot = ts[oid];
      if (oid !== goneId && ot && ot.alive && ot.status === 'busy' && ot.target === goneId) {
        ot.status = 'done'; ot.target = null; ot.qi = null; ot.prog = 0;
        ot.shieldUntil = now + SHIELD_MS;
        ot.resetSeq = (ot.resetSeq || 0) + 1;
        ot.resetMsg = msg;
      }
    });
  }

  // Who is currently targeting me?
  // Other alive players who are aiming at the same target as me (not including me).
  function sharedWith(r, me) {
    if (!r || r.status !== 'playing' || !r.g || !me) return [];
    var ts = r.g.tanks || {}, myT = ts[me];
    if (!myT || !myT.alive || myT.status !== 'busy' || !myT.target) return [];
    return Object.keys(ts).filter(function (id) {
      var t = ts[id];
      return id !== me && t && t.alive && t.status === 'busy' && t.target === myT.target;
    });
  }

  function targetingMe(r, me) {
    if (!r || r.status !== 'playing' || !r.g || !me) return [];
    var ts = r.g.tanks || {}, myT = ts[me];
    if (!myT || !myT.alive) return [];
    return Object.keys(ts).filter(function (id) {
      var t = ts[id];
      return id !== me && t && t.alive && t.status === 'busy' && t.target === me;
    });
  }

  // Live Points Leaderboard: strictly highest points wins (tie-breaker: kills desc, earliest lastPtsAt, alive, joinedAt)
  function leaderboard(r) {
    var ts = (r && r.g && r.g.tanks) || {}, ps = (r && r.players) || {};
    return Object.keys(ts).sort(function (a, b) {
      var ta = ts[a], tb = ts[b];
      if ((tb.pts || 0) !== (ta.pts || 0)) return (tb.pts || 0) - (ta.pts || 0);
      if ((tb.kills || 0) !== (ta.kills || 0)) return (tb.kills || 0) - (ta.kills || 0);
      if ((ta.lastPtsAt || 0) !== (tb.lastPtsAt || 0)) return (ta.lastPtsAt || 0) - (tb.lastPtsAt || 0);
      if (!!tb.alive !== !!ta.alive) return tb.alive ? 1 : -1;
      return ((ps[a] && ps[a].joinedAt) || 0) - ((ps[b] && ps[b].joinedAt) || 0);
    });
  }

  function questionFor(r, pid, qs) {
    if (!r || !r.g || !r.g.tanks || !r.g.tanks[pid]) return null;
    var t = r.g.tanks[pid];
    if (!t.alive || t.status !== 'busy' || typeof t.qi !== 'number') return null;
    var list = pool(qs, r.set);
    if (!list.length) return null;
    return list[t.qi % list.length];
  }

  function pushFeed(g, text, now, kind) {
    g.feed = Array.isArray(g.feed) ? g.feed : [];
    g.feed.unshift({ text: text, at: now, k: kind || 'info' });
    if (g.feed.length > FEED_MAX) g.feed = g.feed.slice(0, FEED_MAX);
  }

  function finishBySurvivor(r, now) {
    var g = r.g, alive = aliveIds(r);
    if (g.startCount >= 2 && alive.length <= 1) {
      r.status = 'finished';
      g.endedAt = now;
      g.endReason = 'last_tank';
      if (alive.length === 1) {
        var sId = alive[0];
        g.tanks[sId].status = 'free';
        g.tanks[sId].target = null;
        g.tanks[sId].qi = null;
        g.tanks[sId].prog = 0;
      }
      g.rank = leaderboard(r);
      g.winner = g.rank[0] || null;
      var wName = (g.winner && r.players[g.winner] && r.players[g.winner].name) || 'വിന്നർ';
      var wPts = (g.winner && g.tanks[g.winner] && g.tanks[g.winner].pts) || 0;
      pushFeed(g, '🏁 1 ടാങ്ക് മാത്രം ബാക്കി! 🏆 ' + wName + ' (' + wPts + ' pts) ജയിച്ചു!', now, 'win');
      return true;
    }
    return false;
  }

  function reduce(room, a, qs) {
    if (!room || !a || !a.type) return { error: 'അസാധുവായ നീക്കം' };
    var r = normalize(room), now = +a.now || Date.now(), by = a.by;

    if (a.type === 'join') {
      var pid = a.pid || by;
      if (!pid) return { error: 'ID ഇല്ല' };
      var existing = r.players[pid];
      if (!existing && Object.keys(r.players).length >= MAX_PLAYERS) return { error: 'റൂം നിറഞ്ഞു' };
      var nm = cleanName(a.name) || (existing && existing.name) || 'കളിക്കാരൻ';
      var ph = cleanPh(a.ph || (existing && existing.ph) || '');
      if (existing) {
        if (existing.out) return { error: 'അഡ്മിൻ നിങ്ങളെ ഈ റൂമിൽ നിന്ന് നീക്കി' };
        existing.name = nm;
        existing.online = true;
        if (ph && validPh(ph)) existing.ph = ph;
        if (a.th) existing.th = a.th;
      } else {
        var racers = racerIds(r);
        var role = (a.spec || r.status !== 'lobby' || racers.length >= MAX_TANKS) ? 's' : 'r';
        r.players[pid] = { name: nm, role: role, col: nextCol(r.players), online: true, joinedAt: now };
        if (ph && validPh(ph)) r.players[pid].ph = ph;
        if (a.th) r.players[pid].th = a.th;
        if (r.status === 'playing' && !a.spec && pid !== r.adm && ph && validPh(ph)) {
          r.players[pid].rq = now; // auto-request late join if joining mid-game as player
        }
      }
      return { room: r };
    }

    if (a.type === 'role') {
      if (r.status !== 'lobby') return { error: 'കളി തുടങ്ങിയ ശേഷം മാറ്റാൻ പറ്റില്ല' };
      var p = r.players[by]; if (!p) return { error: 'കളിക്കാരനില്ല' };
      if (a.r === 'r') {
        if (racerIds(r).length >= MAX_TANKS) return { error: 'പരമാവധി ' + MAX_TANKS + ' ടാങ്കുകൾ മാത്രം' };
        if (a.ph && validPh(a.ph)) p.ph = cleanPh(a.ph);
        p.role = 'r';
      } else {
        p.role = 's';
      }
      return { room: r };
    }

    if (a.type === 'ap') {
      if (r.status !== 'lobby') return { error: 'കളി തുടങ്ങിയ ശേഷം മാറ്റാൻ പറ്റില്ല' };
      if (!r.adm || by !== r.adm) return { error: 'അഡ്മിന് മാത്രം' };
      r.ap = !!a.on;
      if (r.ap && a.ph && validPh(a.ph) && r.players[r.adm]) r.players[r.adm].ph = cleanPh(a.ph);
      if (r.players[r.adm]) r.players[r.adm].role = r.ap ? 'r' : 's';
      return { room: r };
    }

    if (a.type === 'set') {
      if (r.status !== 'lobby' && r.status !== 'finished') return { error: 'ലോബിയിൽ മാത്രം' }; // v1.0.5: admin may pick the set on the result screen
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      if (!playable(qs, a.set)) return { error: 'ഈ സെറ്റിൽ ചോദ്യങ്ങളില്ല' };
      r.set = a.set;
      return { room: r };
    }

    if (a.type === 'kick') {
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      var kid = a.pid;
      if (!kid || kid === r.adm || !r.players[kid]) return { error: 'നീക്കാൻ പറ്റില്ല' };
      r.players[kid].out = true;
      r.players[kid].rq = 0;
      if (r.status === 'playing' && r.g && r.g.tanks[kid] && r.g.tanks[kid].alive) {
        r.g.tanks[kid].alive = false;
        r.g.tanks[kid].status = 'dead';
        r.g.tanks[kid].target = null;
        r.g.tanks[kid].qi = null;
        r.g.tanks[kid].prog = 0;
        releasePartner(r, kid, now, '🚫 ' + (r.players[kid].name || 'ടാങ്ക്') + ' നീക്കം ചെയ്യപ്പെട്ടു. ഈ റൗണ്ടിലെ ഡ്യുവൽ കഴിഞ്ഞു (5s 🛡️ Shield).');
        settleRounds(r, now);
      }
      return { room: r };
    }

    if (a.type === 'req') {
      if (r.status !== 'playing' || !r.g) return { error: 'കളി നടക്കുന്നില്ല' };
      var rp = r.players[by]; if (!rp || rp.out) return { error: 'കളിക്കാരനില്ല' };
      if (inGame(r, by)) return { error: 'നിങ്ങൾ ഇതിനകം കളിയിലാണ്' };
      if (Object.keys(r.g.tanks).length >= MAX_TANKS) return { error: 'ടാങ്ക് സ്ലോട്ടുകൾ നിറഞ്ഞു' };
      if (a.ph && validPh(a.ph)) rp.ph = cleanPh(a.ph);
      rp.rq = now;
      return { room: r };
    }

    if (a.type === 'admit') {
      if (r.status !== 'playing' || !r.g) return { error: 'കളി നടക്കുന്നില്ല' };
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      var aid = a.pid, ap = r.players[aid];
      if (!ap || ap.out) return { error: 'കളിക്കാരനില്ല' };
      if (inGame(r, aid)) return { error: 'ഇതിനകം കളിയിലാണ്' };
      if (Object.keys(r.g.tanks).length >= MAX_TANKS) return { error: 'പരമാവധി ' + MAX_TANKS + ' ടാങ്കുകൾ മാത്രം' };
      ap.role = 'r'; ap.rq = 0;
      r.g.tanks[aid] = {
        alive: true, status: 'free', target: null, qi: null, prog: 0,
        shieldUntil: now + SHIELD_MS, kills: 0, pts: 0, resetSeq: 0, resetMsg: ''
      };
      r.g.jn = { id: aid, n: ap.name, at: now, k: aid + '_' + now };
      pushFeed(r.g, '🙋 ' + ap.name + ' പുതിയ ടാങ്കുമായി കളിയിൽ ചേർന്നു! (5s 🛡️)', now, 'join');
      // v1.0.4: if someone was waiting with a Bye this round, the new tank can be paired with them.
      idsWithStatus(r, 'bye').forEach(function (id) { r.g.tanks[id].status = 'free'; });
      settleRounds(r, now);
      return { room: r };
    }

    if (a.type === 'start') {
      if (r.status !== 'lobby') return { error: 'കളി ഇതിനകം തുടങ്ങി' };
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      if (!playable(qs, r.set)) return { error: 'കളിക്കാൻ പറ്റുന്ന ചോദ്യ സെറ്റ് തിരഞ്ഞെടുക്കുക' };
      var racers = racerIds(r);
      if (racers.length < MIN_TANKS) return { error: 'കുറഞ്ഞത് 2 കളിക്കാർ വേണം' };
      var pLen = pool(qs, r.set).length;
      var seed = (a.seed >>> 0) || ((now & 0xffffffff) >>> 0);
      var idxs = [];
      for (var i = 0; i < pLen; i++) idxs.push(i);
      var tanks = {};
      racers.forEach(function (id) {
        tanks[id] = {
          alive: true, status: 'free', target: null, qi: null, prog: 0,
          shieldUntil: 0, kills: 0, pts: 0, resetSeq: 0, resetMsg: ''
        };
      });
      r.status = 'playing';
      r.gn = (r.gn || 0) + 1;
      r.g = {
        startedAt: now,
        startCount: racers.length,
        seed: seed,
        deck: shuffle(idxs, seed),
        deckPos: 0,
        tanks: tanks,
        feed: [{ text: '🚀 ടാങ്ക് യുദ്ധം തുടങ്ങി! ' + racers.length + ' ടാങ്കുകൾ കളത്തിൽ!', at: now, k: 'start' }],
        shotSeq: 0,
        round: 1,
        lastShot: null,
        winner: null,
        endReason: null,
        rank: []
      };
      return { room: r };
    }

    if (a.type === 'selectTarget') {
      if (r.status !== 'playing' || !r.g) return { error: 'കളി നടക്കുന്നില്ല' };
      var me = a.pid || by, tid = a.target;
      if (!r.g.tanks[me] || !r.g.tanks[me].alive) return { error: 'നിങ്ങളുടെ ടാങ്ക് കളിയിലില്ല' };
      if (!canSelectTarget(r, me, tid)) return { error: targetBlockReason(r, me, tid) };
      var list = pool(qs, r.set);
      if (!list.length) return { error: 'ചോദ്യങ്ങളില്ല' };
      var myT = r.g.tanks[me], opT = r.g.tanks[tid];
      // v1.0.4 mutual lock: A picks B -> B is locked onto A automatically. Both get their own question.
      myT.status = 'busy'; myT.target = tid; myT.prog = 0;
      myT.qi = nextQuestionIndex(r.g, list.length, myT.qi);
      myT.lockedAt = now; myT.picked = 1;
      opT.status = 'busy'; opT.target = me; opT.prog = 0;
      opT.qi = nextQuestionIndex(r.g, list.length, opT.qi);
      opT.lockedAt = now; opT.picked = 0;
      var an = (r.players[me] && r.players[me].name) || 'ടാങ്ക്', bn = (r.players[tid] && r.players[tid].name) || 'ടാങ്ക്';
      pushFeed(r.g, '🎯 ' + an + ' ⚔️ ' + bn + ' — പരസ്പരം ലോക്ക്! ഈ ഡ്യുവലിൽ ആദ്യം ശരിയായി Shoot ചെയ്യുന്നയാൾ ജയിക്കും.', now, 'lock');
      settleRounds(r, now);
      return { room: r };
    }

    if (a.type === 'cancelTarget') {
      if (r.status !== 'playing' || !r.g) return { error: 'കളി നടക്കുന്നില്ല' };
      var cid = a.pid || by, ct = r.g.tanks[cid];
      if (!ct || !ct.alive) return { error: 'ടാങ്ക് കളിയിലില്ല' };
      if (ct.status === 'busy') return { error: '🔒 ഡ്യുവൽ ലോക്ക് ആണ്. ഈ റൗണ്ട് കഴിയുന്നത് വരെ മാറ്റാൻ പറ്റില്ല.' };
      return { room: r };
    }

    if (a.type === 'leaveGame') {
      var lid = by;
      if (!lid || !r.players[lid]) return { error: 'കളിക്കാരനില്ല' };
      r.players[lid].online = false;
      if (r.status === 'playing' && r.g && r.g.tanks[lid] && r.g.tanks[lid].alive) {
        var lt = r.g.tanks[lid];
        lt.alive = false; lt.status = 'dead'; lt.target = null; lt.qi = null; lt.prog = 0;
        lt.eliminatedAt = now;
        var lname = r.players[lid].name || 'ടാങ്ക്';
        releasePartner(r, lid, now, '🚪 ' + lname + ' റൂം വിട്ടു. ഈ റൗണ്ടിലെ ഡ്യുവൽ കഴിഞ്ഞു (5s 🛡️ Shield കിട്ടി).');
        pushFeed(r.g, '🚪 ' + lname + ' റൂം വിട്ടു. ടാങ്ക് ഔട്ട് ആയി.', now, 'kill');
        settleRounds(r, now);
      }
      return { room: r };
    }

    if (a.type === 'shoot') {
      var attackerId = a.pid || by;
      var ts = (r.g && r.g.tanks) || {};
      var atk = ts[attackerId];
      var targetId = a.target || (atk && atk.target);
      if (atk && atk.status === 'busy' && a.target && atk.target !== a.target) {
        return { error: 'ആദ്യം ഈ ടാങ്കിനെ ടാർഗെറ്റ് ചെയ്യുക' };
      }
      var typedPayload = (typeof a.text === 'string') ? a.text : { q: a.q || '', a: a.a || '' };
      var chk = canShoot(r, attackerId, typedPayload, qs, now, !!(a.botBypass || a.conceptOk));
      if (!chk.ok) return { error: chk.reason };
      targetId = chk.target;
      var tgt = ts[targetId];

      // 1-Hit Instant Kill!
      tgt.alive = false;
      tgt.status = 'dead';
      tgt.target = null;
      tgt.qi = null;
      tgt.prog = 0;
      tgt.eliminatedAt = now;
      tgt.eliminatedBy = attackerId;

      // Attacker gets +1 kill, +10 pts, 5s Shield, and waits ('done') for the next round
      atk.kills = (atk.kills || 0) + 1;
      atk.pts = (atk.pts || 0) + KILL_PTS;
      atk.lastPtsAt = now;
      atk.status = 'done';
      atk.target = null;
      atk.qi = null;
      atk.prog = 0;
      atk.shieldUntil = now + SHIELD_MS;

      var atkName = (r.players[attackerId] && r.players[attackerId].name) || 'ടാങ്ക്';
      var tgtName = (r.players[targetId] && r.players[targetId].name) || 'ടാങ്ക്';

      // Anyone ELSE who was targeting targetId gets reset to 'free' + 5s Shield!
      Object.keys(ts).forEach(function (oid) {
        if (oid === attackerId || oid === targetId) return;
        var ot = ts[oid];
        if (ot && ot.alive && ot.status === 'busy' && ot.target === targetId) {
          ot.status = 'free';
          ot.target = null;
          ot.qi = null;
          ot.prog = 0;
          ot.shieldUntil = now + SHIELD_MS;
          ot.resetSeq = (ot.resetSeq || 0) + 1;
          ot.resetMsg = '💥 നിങ്ങൾ ഉന്നം വെച്ച ' + tgtName + '-നെ ' + atkName + ' പൊട്ടിച്ചു! ടൈപ്പിംഗ് Reset ആയി (5s 🛡️ Shield കിട്ടി).';
        }
      });

      r.g.shotSeq = (r.g.shotSeq || 0) + 1;
      r.g.lastShot = { seq: r.g.shotSeq, by: attackerId, byName: atkName, target: targetId, targetName: tgtName, at: now };
      pushFeed(r.g, '💥 ' + atkName + ' ➔ ' + tgtName + ' പൊട്ടിത്തെറിച്ചു! (+' + KILL_PTS + ' pts)', now, 'kill');

      // Check auto-end (last survivor), Bye, and next round
      settleRounds(r, now);
      return { room: r };
    }

    if (a.type === 'endGame') {
      if (r.status !== 'playing' || !r.g) return { error: 'കളി നടക്കുന്നില്ല' };
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      r.status = 'finished';
      r.g.endedAt = now;
      r.g.endReason = 'admin';
      var lb = leaderboard(r);
      r.g.rank = lb;
      r.g.winner = lb[0] || null;

      var wName = r.g.winner && r.players[r.g.winner] ? r.players[r.g.winner].name : '';
      var wPts = (r.g.winner && r.g.tanks[r.g.winner] && r.g.tanks[r.g.winner].pts) || 0;
      pushFeed(r.g, '🏁 അഡ്മിൻ കളി അവസാനിപ്പിച്ചു!' + (wName ? ' 🏆 ' + wName + ' (' + wPts + ' pts) ജയിച്ചു!' : ''), now, 'win');
      return { room: r };
    }

    if (a.type === 'reset') {
      if (!isAdmin(r, by)) return { error: 'അഡ്മിന് മാത്രം' };
      r.status = 'lobby';
      r.g = null;
      Object.keys(r.players).forEach(function (id) {
        r.players[id].rq = 0;
        if (id === r.adm) r.players[id].role = r.ap ? 'r' : 's';
      });
      return { room: r };
    }

    return { error: 'അറിയാത്ത നീക്കം: ' + a.type };
  }

  root.TW = {
    GM: GM,
    ROOM_V: ROOM_V,
    MAX_TANKS: MAX_TANKS,
    MIN_TANKS: MIN_TANKS,
    MAX_PLAYERS: MAX_PLAYERS,
    SHIELD_MS: SHIELD_MS,
    KILL_PTS: KILL_PTS,
    cleanName: cleanName,
    cleanPh: cleanPh,
    validPh: validPh,
    extractQA: extractQA,
    normExact: normExact,
    displayExact: displayExact,
    sameExact: sameExact,
    pool: pool,
    playable: playable,
    ALL_SET: ALL_SET,
    ALL_LABEL: ALL_LABEL,
    isAll: isAll,
    setLabel: setLabel,
    allSetNames: allSetNames,
    isAdmin: isAdmin,
    racerIds: racerIds,
    inGame: inGame,
    aliveIds: aliveIds,
    newRoom: newRoom,
    normalize: normalize,
    canSelectTarget: canSelectTarget,
    targetBlockReason: targetBlockReason,
    settleRounds: settleRounds,
    normTyped: normTyped,
    parseSingleBox: parseSingleBox,
    matchQA: matchQA,
    canShoot: canShoot,
    localConceptFallback: localConceptFallback,
    insertedChunk: insertedChunk,
    isVoiceBurst: isVoiceBurst,
    targetingMe: targetingMe,
    sharedWith: sharedWith,
    leaderboard: leaderboard,
    questionFor: questionFor,
    reduce: reduce
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TW;
})(typeof window !== 'undefined' ? window : globalThis);
