/* Piece of Cake – connects each exam app to shared/lh-progress.js.
   It recognises the app family by its data, then reports finished units and ⭐ difficult words.
   Load AFTER lh-progress.js, at the end of <body>. */
(function () {
  if (!window.LHP) return;
  var g = window;
  function has(n) { try { return typeof eval(n) !== 'undefined'; } catch (e) { return false; } }
  function get(n) { try { return eval(n); } catch (e) { return undefined; } }
  function slug(s) { return String(s || '').toLowerCase().replace(/&[a-z]+;/g, ' ').replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); }
  function txt(s) { var d = document.createElement('div'); d.innerHTML = String(s || ''); return d.textContent.trim(); }
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function css(s) { var st = document.createElement('style'); st.textContent = s; document.head.appendChild(st); }
  var timers = {};
  function later(id, fn) { clearTimeout(timers[id]); timers[id] = setTimeout(fn, 1200); }
  css('.lhp-done::after{content:" ✓";color:#1f9d7a;font-weight:800}' +
      '.lhp-star{border:1px solid #cfe9e2;background:#fff;border-radius:999px;padding:4px 12px;font-weight:700;cursor:pointer;font-size:.85rem;color:#3d3533}' +
      '.lhp-star.on{background:#fff4cc;border-color:#f0c94a}' +
      '.lhp-badge{display:inline-block;margin-left:6px;padding:1px 8px;border-radius:999px;background:#e3f6f0;color:#1f7a63;font-size:.72rem;font-weight:800;vertical-align:middle}');
  function starBtn(getWord) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'lhp-star';
    function paint() { var w = getWord(); var on = w && LHP.words.has(w.word); b.classList.toggle('on', !!on); b.textContent = on ? '⭐ In My words' : '☆ Add to My words'; }
    b.addEventListener('click', function (e) { e.stopPropagation(); var w = getWord(); if (!w) return; LHP.words.toggle(w); paint(); });
    b.paint = paint; paint();
    window.addEventListener('lhp:words', paint);
    return b;
  }

  /* ---------- chapter links: <app url>#unit=<id>&step=learn|practise|check ---------- */
  css('#lhpBar{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:9800;display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;background:#fff;border:1px solid #cfe9e2;border-radius:999px;padding:6px 8px 6px 14px;box-shadow:0 10px 28px -14px rgba(20,70,60,.5);font:600 .85rem/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#24343a;max-width:94vw}' +
      '#lhpBar b{max-width:38vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#lhpBar button{border:1px solid #cfe9e2;background:#fff;border-radius:999px;padding:6px 11px;font:700 .8rem system-ui,sans-serif;cursor:pointer;color:#24343a}' +
      '#lhpBar button.on{background:#2bb59a;border-color:#2bb59a;color:#fff}#lhpBar .x{border:0;background:none;font-size:1.05rem;padding:2px 6px}' +
      '@media (max-width:600px){#lhpBar{top:auto;bottom:10px}}');
  function skipHero() { var b = document.querySelector('.hero-start-btn'); if (b && b.offsetParent !== null) b.click(); }
  function bar(unit, step, title, go) {
    var el = document.getElementById('lhpBar'); if (!el) { el = document.createElement('div'); el.id = 'lhpBar'; document.body.appendChild(el); }
    var S = [['learn', '1 Learn'], ['practise', '2 Practise'], ['check', '3 Check']];
    el.innerHTML = '<span>📌</span><b title="' + String(title || '').replace(/"/g, '&quot;') + '">' + (title || 'This unit') + '</b>' +
      S.map(function (s) { return '<button type="button" data-s="' + s[0] + '" class="' + (s[0] === (step || 'learn') ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') +
      '<button type="button" class="x" aria-label="Close">×</button>';
    el.querySelectorAll('[data-s]').forEach(function (b) { b.onclick = function () { var t2 = go(unit, b.dataset.s); bar(unit, b.dataset.s, t2 || title, go); }; });
    el.querySelector('.x').onclick = function () { el.remove(); };
  }
  function deep(go) {
    function run() {
      var m = location.hash.match(/[#&]unit=([^&]+)/); if (!m) return;
      var unit = decodeURIComponent(m[1]), step = (location.hash.match(/[#&]step=([a-z]+)/) || [])[1] || '';
      setTimeout(function () { try { skipHero(); } catch (e) {} setTimeout(function () { try { var title = go(unit, step); bar(unit, step, title, go); } catch (e) {} }, 120); }, 150);
    }
    run(); window.addEventListener('hashchange', run);
  }
  function clickText(sel, label) { var b = Array.prototype.find.call(document.querySelectorAll(sel), function (x) { return x.textContent.trim().indexOf(label) === 0; }); if (b) b.click(); return !!b; }

  /* ---------------- Vocabulary Builder (exposes window.__vb and fires vb:change / vb:diff) ---------------- */
  if (window.__vb) {
    var V = window.__vb, D = V.data;
    LHP.init({ app: 'vb-' + D.id, title: document.title, units: D.units.length });
    var report = function (n) {
      later('u' + n, function () {
        var u = D.units.find(function (x) { return x.n === n; }); if (!u) return;
        var p = V.progress(n), i = D.units.indexOf(u) + 1;
        LHP.save('t' + n, { title: i + '. ' + u.title, score: Math.round(p * 100), total: 100, done: p === 1 });
      });
    };
    var snap = {};
    D.units.forEach(function (u) { snap[u.n] = V.progress(u.n); });
    window.addEventListener('vb:change', function () {
      D.units.forEach(function (u) { var p = V.progress(u.n); if (p !== snap[u.n]) { snap[u.n] = p; report(u.n); } });
    });
    var dsnap = Object.assign({}, V.diff());
    window.addEventListener('vb:diff', function () {
      var cur = V.diff();
      Object.keys(cur).forEach(function (id) { if (!dsnap[id]) LHP.words.add({ word: cur[id].w, meaning: cur[id].d, example: cur[id].e || '' }); });
      Object.keys(dsnap).forEach(function (id) { if (!cur[id]) LHP.words.remove(dsnap[id].w); });
      dsnap = Object.assign({}, cur);
    });
    if (LHP.linked && !jget('lhp-bf-' + LHP.config.app, 0)) {
      D.units.forEach(function (u) { if (V.progress(u.n) > 0) report(u.n); });
      Object.keys(dsnap).forEach(function (id) { var e = dsnap[id]; LHP.words.add({ word: e.w, meaning: e.d, example: e.e || '' }); });
      jset('lhp-bf-' + LHP.config.app, 1);
    }
    deep(function (unit, step) {
      var pos = D.units.findIndex(function (x) { return 't' + x.n === unit; }); if (pos < 0) return;
      if (location.hash !== '#topic-' + (pos + 1)) location.hash = 'topic-' + (pos + 1);
      var lab = { learn: '1 · Text', practise: '3 · Match', check: '4 · Complete' }[step];
      if (lab) setTimeout(function () { clickText('#app button', lab); }, 250);
      return (pos + 1) + '. ' + D.units[pos].title;
    });
    return;
  }

  /* ---------------- Level Up ---------------- */
  if (has('adjectiveData') && has('extendedPassagesList')) {
    var lv = (document.title.match(/B1\+|B2\+|C1/) || ['x'])[0].replace('+', 'plus').toLowerCase();
    var cats = Object.keys(get('adjectiveData')), passages = get('extendedPassagesList'), snaps = get('exactCollocationTemplates') || [], SPS = get('SNAP_PAGE_SIZE') || 5;
    LHP.init({ app: 'level-up-' + lv, title: document.title, units: cats.length + passages.length + Math.ceil(snaps.length / SPS) });
    var markCats = function () {
      document.querySelectorAll('.category-btn').forEach(function (b) { var c = b.innerText.replace('✓', '').trim(); b.classList.toggle('lhp-done', !!(LHP.get('cat-' + slug(c)) || {}).done); });
    };
    var draw = get('drawQuiz');
    if (draw) g.drawQuiz = function () {
      var r = draw.apply(this, arguments), q = get('quiz');
      if (q && q.i >= q.qs.length && q.title !== 'My difficult words' && !q._lhp) {
        q._lhp = 1; LHP.save('cat-' + slug(q.title), { title: 'Step 1 · ' + q.title, score: q.score, total: q.qs.length, done: true }); markCats();
      }
      return r;
    };
    var lastP = 0, rp = get('renderPassage');
    if (rp) g.renderPassage = function (idx) { lastP = idx; return rp.apply(this, arguments); };
    var chkP = get('checkPassage');
    if (chkP) g.checkPassage = function () {
      var r = chkP.apply(this, arguments);
      var ws = document.querySelectorAll('#activePassageBox .clickable-word'), c = 0;
      ws.forEach(function (w) { if (w.classList.contains('correct')) c++; });
      var i = lastP, p = passages[i] || {};
      if (ws.length && c === ws.length) LHP.save('passage-' + (i + 1), { title: 'Step 2 · Passage ' + (i + 1) + (p.area ? ' · ' + p.area : ''), score: c, total: ws.length, done: true });
      return r;
    };
    var chkS = get('checkSnapPage');
    if (chkS) g.checkSnapPage = function () {
      var r = chkS.apply(this, arguments);
      var b = g.snapPageBounds(), res = get('snapResults') || {}, c = 0;
      for (var k = b.start; k < b.end; k++) if (res[k] === 'correct') c++;
      var page = Math.floor(b.start / SPS) + 1;
      if (c === b.end - b.start) LHP.save('collocations-' + page, { title: 'Step 3 · Collocations ' + page, score: c, total: b.end - b.start, done: true });
      return r;
    };
    var setH = get('setHard'), hardW = get('hardWords'), all = get('allAdjectivesList') || [];
    if (setH && hardW) g.setHard = function (list) {
      var before = hardW(), r = setH.apply(this, arguments), after = hardW();
      after.filter(function (w) { return before.indexOf(w) < 0; }).forEach(function (w) {
        var a = all.find(function (x) { return x.word === w; }) || {};
        LHP.words.add({ word: w, meaning: txt(a.def || ''), example: txt(a.ex || '') });
      });
      before.filter(function (w) { return after.indexOf(w) < 0; }).forEach(function (w) { LHP.words.remove(w); });
      return r;
    };
    var rcm = get('renderCategoryMenu');
    if (rcm) g.renderCategoryMenu = function () { var r = rcm.apply(this, arguments); markCats(); return r; };
    window.addEventListener('lhp:progress', markCats);
    setTimeout(markCats, 500);
    deep(function (unit, step) {
      var m;
      if (unit.indexOf('cat-') === 0) {
        var cat = cats.find(function (c) { return 'cat-' + slug(c) === unit; }); if (!cat) return;
        g.switchTab(1); g.selectCategory(cat); window.currentExposureCat = cat;
        if (step === 'check' || step === 'practise') g.startQuiz('topic');
        return 'Step 1 · ' + cat;
      }
      if ((m = unit.match(/^passage-(\d+)$/))) { var i = +m[1] - 1; g.switchTab(2); try { eval('currentPassageIndex = ' + i); } catch (e) {} g.renderPassage(i); return 'Passage ' + (i + 1) + (passages[i] && passages[i].area ? ' · ' + passages[i].area : ''); }
      if ((m = unit.match(/^collocations-(\d+)$/))) { var k = +m[1] - 1; g.switchTab(3); try { eval('currentSnapPage = ' + k); } catch (e) {} g.renderSnapPage(k); return 'Collocations ' + (k + 1); }
    });
    return;
  }

  /* ---------------- Everyday Conversations ---------------- */
  if (has('topics') && has('awardStar') && has('TASKS')) {
    var T = get('topics'), titles = Object.keys(T);
    var lvE = (document.title.match(/\b(A1|A2|B1|B2)\b/) || ['', 'x'])[1].toLowerCase();
    LHP.init({ app: 'everyday-conversations-' + lvE, title: document.title, units: titles.length });
    var STARS = get('TASKS').filter(function (t) { return t.star; }).map(function (t) { return t.id; });
    var KEY = 'lhp-ec-' + LHP.config.app;
    var num = function (t) { return t.split('.')[0].trim(); };
    var aw = get('awardStar');
    g.awardStar = function (id) {
      var r = aw.apply(this, arguments);
      var t = get('currentTitle'); if (!t) return r;
      var m = jget(KEY, {}), s = m[t] || []; if (s.indexOf(id) < 0) s.push(id); m[t] = s; jset(KEY, m);
      var n = STARS.filter(function (x) { return s.indexOf(x) >= 0; }).length;
      LHP.save('s' + num(t), { title: t, score: n, total: STARS.length, done: n === STARS.length });
      paintOpts();
      return r;
    };
    var paintOpts = function () {
      var sel = document.getElementById('topicSelect'); if (!sel) return;
      Array.prototype.forEach.call(sel.options, function (o) { var d = (LHP.get('s' + num(o.value)) || {}).done; o.textContent = o.value + (d ? '  ✓' : ''); });
    };
    var rto = get('refreshTopicOptions');
    if (rto) g.refreshTopicOptions = function () { var r = rto.apply(this, arguments); paintOpts(); return r; };
    window.addEventListener('lhp:progress', paintOpts);
    setTimeout(paintOpts, 300);
    var ctr = document.getElementById('wordCounter');
    if (ctr && has('wordOrder')) {
      var sb = starBtn(function () { var o = get('wordOrder'), i = get('wordIdx'); var k = o && o[i]; if (!k) return null; var p = String(k.def || '').split('| Example:'); return { word: k.word, meaning: (p[0] || '').trim(), example: (p[1] || '').trim() }; });
      ctr.insertAdjacentElement('afterend', sb);
      var rwc = get('renderWordCard');
      if (rwc) g.renderWordCard = function () { var r = rwc.apply(this, arguments); sb.paint(); return r; };
    }
    deep(function (unit, step) {
      var t = titles.find(function (x) { return 's' + num(x) === unit; }); if (!t) return;
      g.loadTopic(t);
      var task = { learn: 0, practise: 1, check: 3 }[step]; if (task != null) g.openTask(task);
      return t;
    });
    return;
  }

  /* ---------------- Fluency Lab ---------------- */
  if (has('TOPICS') && has('DATA') && has('checkQuiz')) {
    var TP = get('TOPICS'), FD = get('DATA');
    var m1 = document.title.match(/Fluency\s*Lab\s*(\d)?[^A-Z]*?(B1|B2|C1)/i) || [];
    var partN = m1[1] || '1', lvF = (m1[2] || 'x').toLowerCase();
    LHP.init({ app: 'fluency-lab-' + lvF + '-part' + partN, title: document.title.replace(/^Piece of Cake – /, ''), units: TP.length });
    var LAST = 'lhp-last-' + LHP.config.app;
    var tid = function (name) { return 't' + (TP.indexOf(name) + 1); };
    var sel0 = get('selectTopic');
    g.selectTopic = function (name) {
      var r = sel0.apply(this, arguments);
      jset(LAST, name);
      if (!LHP.get(tid(name))) LHP.save(tid(name), { title: (TP.indexOf(name) + 1) + '. ' + name, done: false });
      return r;
    };
    var chk = get('checkQuiz');
    g.checkQuiz = function () {
      var r = chk.apply(this, arguments);
      var ins = document.querySelectorAll('.quiz-input'), c = 0;
      ins.forEach(function (i) { if (i.classList.contains('correct')) c++; });
      var name = get('activeTopic');
      if (ins.length && name) LHP.save(tid(name), { title: (TP.indexOf(name) + 1) + '. ' + name, score: c, total: ins.length, done: c / ins.length >= 0.8 });
      g.renderSidebar();
      return r;
    };
    var rev = get('revealQuiz');
    var rs = get('renderSidebar');
    g.renderSidebar = function () {
      var r = rs.apply(this, arguments);
      document.querySelectorAll('#topic-list .topic-btn').forEach(function (b, i) {
        var rec = LHP.get('t' + (i + 1)); if (!rec) return;
        var tag = rec.done ? '✓' : (rec.total ? Math.round(100 * rec.score / rec.total) + '%' : '');
        if (tag) b.insertAdjacentHTML('beforeend', '<span class="lhp-badge">' + tag + '</span>');
      });
      return r;
    };
    window.addEventListener('lhp:progress', function () { try { g.renderSidebar(); } catch (e) {} });
    var cnt = document.getElementById('count');
    if (cnt) {
      var fsb = starBtn(function () { var n = get('activeTopic'), k = n && FD[n] && FD[n].keywords[get('cardIdx')]; return k ? { word: k.w, meaning: k.d, example: k.e } : null; });
      fsb.style.marginLeft = '10px';
      cnt.insertAdjacentElement('afterend', fsb);
      var uw = get('updateWord');
      if (uw) g.updateWord = function () { var r = uw.apply(this, arguments); fsb.paint(); return r; };
    }
    /* come back to the topic you were working on */
    var last = jget(LAST, null);
    setTimeout(function () { try { if (/[#&]unit=/.test(location.hash)) return; if (last && TP.indexOf(last) >= 0 && last !== get('activeTopic')) g.selectTopic(last); else g.renderSidebar(); } catch (e) {} }, 0);
    deep(function (unit, step) {
      var i = +String(unit).replace(/^t/, '') - 1, name = TP[i]; if (!name) return;
      g.selectTopic(name);
      var q = !!get('isQuizMode');
      if (step === 'check' && !q) g.toggleQuiz();
      if (step !== 'check' && q) g.toggleQuiz();
      if (step === 'practise') { var fc = document.getElementById('flashcard'); if (fc) fc.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return (i + 1) + '. ' + name;
    });
    return;
  }

  /* ---------------- Word formation ---------------- */
  if (has('categoriesData') && has('checkAnswer')) {
    var CD = get('categoriesData'), keys = Object.keys(CD);
    var lvW = /\bC1\b/.test(document.title) ? 'c1' : /\bB1\b/.test(document.title) ? 'b1' : 'b2';
    var extra = (window.WF_TEXTS && window.WF_TEXTS.count) || 10;
    LHP.init({ app: 'word-formation-' + lvW, title: txt(document.title), units: keys.length + extra });
    var WKEY = 'lhp-wf-' + LHP.config.app;
    var idxName = has('currentExerciseIndex') ? 'currentExerciseIndex' : 'currentIndex';
    var exId = function (ex) { var s = (ex.template || '') + '|' + ex.answer, h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
    var revealed = {};
    var badges = function () {
      var m = jget(WKEY, {});
      keys.forEach(function (k) {
        var n = (m[k] || []).length, tot = CD[k].exercises.length;
        document.querySelectorAll('[onclick*="openCategory(\'' + k + '\'"],[onclick*="startFlow(\'' + k + '\'"],[data-cat="' + k + '"],[data-key="' + k + '"]').forEach(function (el) {
          var b = el.querySelector('.lhp-badge'); if (!b) { b = document.createElement('span'); b.className = 'lhp-badge'; el.appendChild(b); }
          b.textContent = n ? (n >= tot * 0.8 ? '✓ ' : '') + n + '/' + tot : ''; b.hidden = !n;
        });
      });
    };
    var ca = get('checkAnswer');
    g.checkAnswer = function () {
      var r = ca.apply(this, arguments);
      var ex = get('currentExercises')[get(idxName)], fb = document.getElementById('feedbackBox');
      var ok = fb && /\b(success|correct)\b/.test(fb.className) && !/incorrect/.test(fb.className);
      var k = get('currentCategoryKey');
      if (ok && ex && k && !revealed[exId(ex)]) {
        var m = jget(WKEY, {}), s = m[k] || [], id = exId(ex);
        if (s.indexOf(id) < 0) { s.push(id); m[k] = s; jset(WKEY, m); }
        var tot = CD[k].exercises.length;
        later('c' + k, function () { LHP.save('cat-' + k, { title: txt(CD[k].title), score: s.length, total: tot, done: s.length >= tot * 0.8 }); });
        badges();
      }
      return r;
    };
    var sa = get('showAnswer');
    if (sa) g.showAnswer = function () { var ex = get('currentExercises')[get(idxName)]; if (ex) revealed[exId(ex)] = 1; return sa.apply(this, arguments); };
    var gt = get('goToTrainer');
    if (gt) g.goToTrainer = function () {
      var r = gt.apply(this, arguments);
      var s = jget(WKEY, {})[get('currentCategoryKey')] || [], list = get('currentExercises') || [];
      var first = list.findIndex(function (ex) { return s.indexOf(exId(ex)) < 0; });
      if (first > 0) { try { eval(idxName + ' = ' + first); g.loadExercise(); } catch (e) {} }
      return r;
    };
    var rh = get('renderHub');
    if (rh) g.renderHub = function () { var r = rh.apply(this, arguments); badges(); return r; };
    window.WF_SAVE_TEXT = function (id, title, score, total) { LHP.save('text-' + id, { title: title, score: score, total: total, done: score >= Math.ceil(total * 0.7) }); };
    setTimeout(badges, 300);
    deep(function (unit, step) {
      if (unit.indexOf('text-') === 0) { if (window.WFT_OPEN) window.WFT_OPEN(unit.slice(5)); return 'Exam text'; }
      var k = unit.replace(/^cat-/, ''); if (!CD[k]) return;
      if (g.startHeroJourney && document.getElementById('hero-landing') && document.getElementById('hero-landing').offsetParent !== null) { try { g.startHeroJourney(); } catch (e) {} }
      g.openCategory(k);
      if (step === 'practise' || step === 'check') { try { g.goToTrainer(); } catch (e) {} }
      return txt(CD[k].title);
    });
    return;
  }

  /* ---------------- Letter writing ---------------- */
  if (has('tasks') && has('phrases') && has('styleSelect')) {
    var TS = get('tasks'), lvL = /B2/.test(document.title) ? 'b2' : 'b1';
    LHP.init({ app: 'letter-writing-' + lvL, title: document.title, units: TS.formal.length + TS.informal.length });
    window.LW_SAVE = function (style, i, o) {
      var t = TS[style][i]; if (!t) return;
      LHP.save(style + '-' + (i + 1), { title: (style === 'formal' ? 'Formal: ' : 'Informal: ') + t[0], score: o.score, total: o.total, done: !!o.done });
      markTasks();
    };
    var markTasks = function () {
      var ts = document.getElementById('taskSelect'), st = document.getElementById('styleSelect'); if (!ts || !st) return;
      Array.prototype.forEach.call(ts.options, function (o, i) { var d = (LHP.get(st.value + '-' + (i + 1)) || {}).done; o.textContent = TS[st.value][i][0] + (d ? '  ✓' : ''); });
    };
    var lui = get('loadUI');
    if (lui) g.loadUI = function () { var r = lui.apply(this, arguments); markTasks(); return r; };
    window.addEventListener('lhp:progress', markTasks);
    setTimeout(markTasks, 300);
    deep(function (unit, step) {
      var m = String(unit).match(/^(formal|informal)-(\d+)$/); if (!m || !TS[m[1]][+m[2] - 1]) return;
      var ss = document.getElementById('styleSelect'), ts = document.getElementById('taskSelect');
      ss.value = m[1]; g.loadUI(); ts.value = String(+m[2] - 1); g.updateTask();
      g.showTab({ learn: 'sample', practise: 'test', check: 'write' }[step] || 'write');
      return TS[m[1]][+m[2] - 1][0];
    });
    return;
  }
})();
