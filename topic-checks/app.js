/* Topic Checks – a short timed test at the end of each topic area.
   Each page sets window.TC_LEVEL ('b1' | 'b2' | 'c1') and loads data-<level>.js, wf-texts-data.js and lh-progress.js first. */
(function () {
  var LV = window.TC_LEVEL, POOL = (window.TC_POOL || {})[LV], TEXTS = (window.WF_TEXTS_DATA || {})[LV] || [];
  var LVU = LV.toUpperCase(), MINUTES = 15, N_MC = 8, N_GAP = 5;
  var AREAS = [
    ['family', 'Family', '👪'], ['society', 'Society', '🏛️'], ['environment', 'Environment', '🌿'], ['school', 'School', '🎓'], ['work', 'Work', '💼'],
    ['lifestyle', 'Lifestyle', '🥗'], ['free-time', 'Free time', '🎨'], ['travel', 'Travel', '✈️'], ['science-technology', 'Science & technology', '🔬'], ['economy', 'Economy', '💶']
  ];
  if (window.LHP) LHP.init({ app: 'topic-checks-' + LV, title: 'Topic Checks – ' + LVU, units: AREAS.length });
  var app = document.getElementById('app'), timer = null, test = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s || '').trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' '); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function inSentence(w, s) { return new RegExp('(?<![\\w-])' + reEsc(w) + '(?![\\w-])', 'i').test(s || ''); }
  function best() { try { return JSON.parse(localStorage.getItem('tc-' + LV) || '{}'); } catch (e) { return {}; } }
  function keepBest(id, s, t) { var b = best(), o = b[id]; if (!o || s / t > o.s / o.t) b[id] = { s: s, t: t }; try { localStorage.setItem('tc-' + LV, JSON.stringify(b)); } catch (e) {} }

  /* ---------- home: the ten topic areas ---------- */
  function home() {
    stopTimer(); test = null;
    var b = best();
    app.innerHTML = '<header class="top"><div><p class="kicker">Topic Checks · ' + LVU + '</p><h1>Check yourself at the end of a topic</h1>' +
      '<p class="lead">A ' + MINUTES + '-minute exam-style check for each topic area: <b>' + N_MC + ' vocabulary questions</b>, <b>' + N_GAP + ' gap-fills</b> with a word bank and a <b>word formation text</b>. You get a new set of questions every time.</p></div></header>' +
      '<div class="areas">' + AREAS.map(function (a) {
        var r = b[a[0]], pct = r ? Math.round(100 * r.s / r.t) : null;
        return '<button type="button" class="area" data-a="' + a[0] + '"><span class="em" aria-hidden="true">' + a[2] + '</span><b>' + esc(a[1]) + '</b>' +
          (r ? '<span class="res ' + (pct >= 60 ? 'ok' : 'low') + '">Best: ' + pct + '%' + (pct >= 60 ? ' ✓' : '') + '</span>' : '<span class="res">Not done yet</span>') + '</button>';
      }).join('') + '</div>' +
      '<p class="foot">Topic Checks – ' + LVU + ' · Developed by Barbara Láng-Szabó · English teacher &amp; digital learning content developer</p>';
    app.querySelectorAll('.area').forEach(function (b) { b.onclick = function () { start(b.dataset.a); }; });
    window.scrollTo(0, 0);
  }

  /* ---------- building a test ---------- */
  function build(areaId) {
    var words = shuffle((POOL[areaId] || []).filter(function (w) { return w[0] && w[1] && w[0].length < 40; }));
    var levelAll = [];
    Object.keys(POOL).forEach(function (k) { levelAll = levelAll.concat(POOL[k]); });
    var used = {}, mc = [], gaps = [];
    words.forEach(function (w) {
      if (mc.length >= N_MC || used[norm(w[0])]) return;
      var others = shuffle(words.concat(shuffle(levelAll).slice(0, 60))).filter(function (x) { return norm(x[0]) !== norm(w[0]) && norm(x[1]) !== norm(w[1]); });
      var opts = [], seen = {}; seen[norm(w[0])] = 1;
      for (var i = 0; i < others.length && opts.length < 3; i++) { var o = others[i][0]; if (!seen[norm(o)]) { seen[norm(o)] = 1; opts.push(o); } }
      if (opts.length < 3) return;
      used[norm(w[0])] = 1;
      mc.push({ def: w[1], ans: w[0], opts: shuffle(opts.concat([w[0]])) });
    });
    words.forEach(function (w) {
      if (gaps.length >= N_GAP || used[norm(w[0])] || !w[2] || !inSentence(w[0], w[2]) || w[2].length > 170) return;
      used[norm(w[0])] = 1;
      var re = new RegExp('(?<![\\w-])' + reEsc(w[0]) + '(?![\\w-])', 'i'), m = w[2].match(re);
      gaps.push({ before: w[2].slice(0, m.index), after: w[2].slice(m.index + m[0].length), ans: m[0] });
    });
    var extra = words.filter(function (w) { return !used[norm(w[0])] && w[0].split(' ').length <= 3; }).slice(0, 2).map(function (w) { return w[0]; });
    var bank = shuffle(gaps.map(function (g) { return g.ans; }).concat(extra));
    var text = TEXTS.find(function (t) { return t.id === areaId; });
    return { area: areaId, mc: mc, gaps: gaps, bank: bank, text: text, wf: text ? parseText(text.text) : null };
  }
  function parseText(text) {
    var parts = [], gaps = [], last = 0, re = /\{\{([^|}]+)\|([A-Z-]+)\}\}/g, m;
    while ((m = re.exec(text))) { parts.push({ t: text.slice(last, m.index) }); gaps.push({ ans: m[1].split('/'), base: m[2] }); parts.push({ g: gaps.length - 1 }); last = re.lastIndex; }
    parts.push({ t: text.slice(last) }); return { parts: parts, gaps: gaps };
  }

  /* ---------- the test page ---------- */
  function start(areaId) {
    var a = AREAS.find(function (x) { return x[0] === areaId; });
    test = build(areaId); test.name = a[1]; test.done = false;
    var n = 0;
    app.innerHTML = '<div class="bar"><button type="button" class="ghost" id="back">← All topics</button><span class="title">' + a[2] + ' ' + esc(a[1]) + ' · ' + LVU + '</span><span class="clock" id="clock" aria-live="off">' + MINUTES + ':00</span></div>' +
      '<section class="sec"><h2>A · Vocabulary <small>Choose the word or phrase that matches the meaning.</small></h2>' +
      test.mc.map(function (q, i) {
        n++;
        return '<div class="q" data-mc="' + i + '"><p class="qt"><span class="qn">' + n + '</span>' + esc(q.def) + '</p><div class="opts">' +
          q.opts.map(function (o) { return '<label class="opt"><input type="radio" name="mc' + i + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</div></div>';
      }).join('') + '</section>' +
      '<section class="sec"><h2>B · Gap-fill <small>Complete each sentence with a word from the box. There are two extra words.</small></h2>' +
      '<div class="bank">' + test.bank.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>' +
      test.gaps.map(function (g, i) {
        n++;
        return '<div class="q" data-gap="' + i + '"><p class="qt"><span class="qn">' + n + '</span>' + esc(g.before) +
          '<select aria-label="Gap ' + n + '"><option value="">— choose —</option>' + test.bank.slice().sort().map(function (w) { return '<option>' + esc(w) + '</option>'; }).join('') + '</select>' + esc(g.after) + '</p></div>';
      }).join('') + '</section>' +
      (test.wf ? '<section class="sec"><h2>C · Word formation <small>' + esc(test.text.title) + ' – form a word from the word in capitals.</small></h2><div class="wf">' +
        test.wf.parts.map(function (x) {
          if (x.t != null) return esc(x.t);
          n++;
          return '<span class="gap"><span class="qn">' + n + '</span><input type="text" data-wf="' + x.g + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Question ' + n + ', from ' + test.wf.gaps[x.g].base + '"><span class="base">(' + test.wf.gaps[x.g].base + ')</span></span>';
        }).join('') + '</div></section>' : '') +
      '<div class="finish"><button type="button" class="primary" id="check">Check my answers</button></div><div id="result"></div>';
    test.total = n;
    document.getElementById('back').onclick = function () { if (test && !test.done && !confirm('Leave this check? Your answers will be lost.')) return; home(); };
    document.getElementById('check').onclick = function () { mark(false); };
    startTimer();
    window.scrollTo(0, 0);
  }
  function startTimer() {
    stopTimer(); var end = Date.now() + MINUTES * 60000, c = document.getElementById('clock');
    timer = setInterval(function () {
      var s = Math.max(0, Math.round((end - Date.now()) / 1000));
      c.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      c.classList.toggle('low', s <= 60);
      if (!s) { stopTimer(); mark(true); }
    }, 500);
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  function mark(timeUp) {
    if (!test || test.done) return;
    test.done = true; stopTimer();
    var ok = 0, missed = [], sec = { A: [0, test.mc.length], B: [0, test.gaps.length], C: [0, test.wf ? test.wf.gaps.length : 0] };
    test.mc.forEach(function (q, i) {
      var box = app.querySelector('[data-mc="' + i + '"]'), ch = box.querySelector('input:checked'), good = ch && ch.value === q.ans;
      box.querySelectorAll('.opt').forEach(function (l) { var v = l.querySelector('input').value; l.classList.toggle('right', v === q.ans); if (ch && v === ch.value && !good) l.classList.add('wrong'); l.querySelector('input').disabled = true; });
      if (good) { ok++; sec.A[0]++; } else missed.push({ word: q.ans, meaning: q.def });
    });
    test.gaps.forEach(function (g, i) {
      var box = app.querySelector('[data-gap="' + i + '"]'), s = box.querySelector('select'), good = norm(s.value) === norm(g.ans);
      s.disabled = true; s.classList.add(good ? 'right' : 'wrong');
      if (good) { ok++; sec.B[0]++; } else { box.querySelector('.qt').insertAdjacentHTML('beforeend', ' <span class="fix">→ ' + esc(g.ans) + '</span>'); var w = (POOL[test.area] || []).find(function (x) { return norm(x[0]) === norm(g.ans); }); missed.push({ word: g.ans, meaning: w ? w[1] : '', example: w ? w[2] : '' }); }
    });
    if (test.wf) app.querySelectorAll('input[data-wf]').forEach(function (inp) {
      var g = test.wf.gaps[+inp.dataset.wf], good = g.ans.some(function (x) { return norm(x) === norm(inp.value); });
      inp.disabled = true; inp.classList.add(good ? 'right' : 'wrong');
      if (good) { ok++; sec.C[0]++; } else { inp.insertAdjacentHTML('afterend', '<span class="fix">→ ' + esc(g.ans[0]) + '</span>'); missed.push({ word: g.ans[0], meaning: 'Word formation: ' + g.base + ' → ' + g.ans[0] }); }
    });
    var pct = Math.round(100 * ok / test.total), pass = pct >= 60;
    keepBest(test.area, ok, test.total);
    if (window.LHP) {
      LHP.save(test.area, { title: test.name + ' (' + LVU + ')', score: ok, total: test.total, done: pass });
      missed.forEach(function (m) { LHP.words.add(m); });
    }
    document.getElementById('check').hidden = true;
    var r = document.getElementById('result');
    r.innerHTML = '<div class="score ' + (pass ? 'pass' : 'fail') + '">' + (timeUp ? '<p class="tu">⏰ Time is up – here is your result.</p>' : '') +
      '<p class="big">' + ok + ' / ' + test.total + ' <span>(' + pct + '%)</span></p>' +
      '<p>' + (pct >= 85 ? 'Excellent – you are ready to move on. 🎉' : pass ? 'Good – this topic counts as done. Look at the corrections above.' : 'Not yet – revise this topic in Vocabulary Builder and Fluency Lab, then try a new set.') + '</p>' +
      '<p class="secs">Vocabulary ' + sec.A[0] + '/' + sec.A[1] + ' · Gap-fill ' + sec.B[0] + '/' + sec.B[1] + (sec.C[1] ? ' · Word formation ' + sec.C[0] + '/' + sec.C[1] : '') + '</p>' +
      (missed.length ? '<p class="note">⭐ ' + missed.length + ' word' + (missed.length > 1 ? 's' : '') + ' you missed ' + (missed.length > 1 ? 'are' : 'is') + ' now in <b>My words</b> on your hub page.</p>' : '') +
      '<div class="again"><button type="button" class="primary" id="again">Try a new set</button><button type="button" class="ghost" id="home2">All topics</button></div></div>';
    document.getElementById('again').onclick = function () { start(test.area); };
    document.getElementById('home2').onclick = home;
    r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  home();
  /* chapter link: …/topic-checks/b2/#unit=environment */
  function deep() { var m = location.hash.match(/[#&]unit=([^&]+)/); if (m && AREAS.some(function (a) { return a[0] === decodeURIComponent(m[1]); })) start(decodeURIComponent(m[1])); }
  deep(); window.addEventListener('hashchange', deep);
})();
