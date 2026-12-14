/* "Exam texts" for the word formation apps: one gapped text per topic area, like the exam task.
   Needs wf-texts-data.js before it. Load before lhp-apps.js. */
(function () {
  var D = window.WF_TEXTS_DATA; if (!D) return;
  var lv = /\bC1\b/.test(document.title) ? 'c1' : /\bB1\b/.test(document.title) ? 'b1' : 'b2';
  var LIST = D[lv]; if (!LIST) return;
  window.WF_TEXTS = { count: LIST.length, level: lv };
  var KEY = 'wft-' + lv;
  function results() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function saveResult(id, s, t) { var r = results(), old = r[id] ? +String(r[id]).split('/')[0] : -1; if (s > old) r[id] = s + '/' + t; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(s) { return String(s || '').trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' '); }
  function parse(text) {
    var parts = [], gaps = [], last = 0, re = /\{\{([^|}]+)\|([A-Z-]+)\}\}/g, m;
    while ((m = re.exec(text))) { parts.push({ t: text.slice(last, m.index) }); gaps.push({ ans: m[1].split('/'), base: m[2] }); parts.push({ g: gaps.length - 1 }); last = re.lastIndex; }
    parts.push({ t: text.slice(last) }); return { parts: parts, gaps: gaps };
  }

  var css = document.createElement('style');
  css.textContent = '' +
    '#wftBtn{position:fixed;left:16px;bottom:16px;z-index:9000;border:0;border-radius:999px;padding:12px 18px;font:700 .95rem/1 system-ui,sans-serif;background:#2bb59a;color:#fff;box-shadow:0 8px 22px -10px rgba(20,90,80,.7);cursor:pointer}' +
    '#wftBtn:hover{background:#229c84}' +
    '#wft{position:fixed;inset:0;z-index:9500;background:rgba(18,38,40,.55);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}' +
    '#wft.on{display:flex}' +
    '#wft .box{background:#fbfdfc;max-width:860px;width:100%;border-radius:20px;padding:24px 26px 28px;box-shadow:0 20px 60px -20px rgba(0,0,0,.45);font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#2c3a3a}' +
    '#wft h2{margin:0 0 4px;font-size:1.45rem}#wft .sub{margin:0 0 18px;color:#5d7270;font-size:.95rem}' +
    '#wft .x{float:right;border:0;background:#eef6f4;border-radius:999px;width:38px;height:38px;font-size:1.2rem;cursor:pointer}' +
    '#wft .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}' +
    '#wft .card{border:1px solid #d7ebe6;background:#fff;border-radius:14px;padding:14px 16px;text-align:left;cursor:pointer;font:inherit}' +
    '#wft .card:hover{border-color:#2bb59a}#wft .card b{display:block;margin-bottom:4px}#wft .card small{color:#5d7270}' +
    '#wft .card .res{float:right;font-weight:800;color:#1f7a63;font-size:.8rem}' +
    '#wft .txt{font-size:1.08rem;line-height:2.3;background:#fff;border:1px solid #e1efeb;border-radius:14px;padding:18px 20px}' +
    '#wft .gap{white-space:nowrap}#wft .gap input{width:150px;max-width:44vw;border:0;border-bottom:2px solid #9cc9be;background:#f3faf8;padding:2px 6px;font:inherit;font-size:1rem;line-height:1.4;height:1.9em;border-radius:6px 6px 0 0}' +
    '#wft .gap .n{font-size:.72rem;font-weight:800;color:#2bb59a;margin-right:2px;vertical-align:super}' +
    '#wft .gap .base{font-size:.78rem;font-weight:800;letter-spacing:.04em;color:#6b5aa8;margin-left:4px}' +
    '#wft .gap input.ok{border-color:#1f9d7a;background:#e3f6ef}#wft .gap input.no{border-color:#d0574b;background:#fdecea}' +
    '#wft .gap .fix{font-size:.8rem;color:#1f7a63;font-weight:700;margin-left:4px}' +
    '#wft .btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}' +
    '#wft .btns button{border:1px solid #bfe1d8;background:#fff;border-radius:999px;padding:10px 16px;font:700 .9rem system-ui,sans-serif;cursor:pointer}' +
    '#wft .btns button.p{background:#2bb59a;border-color:#2bb59a;color:#fff}' +
    '#wft .score{margin-top:14px;font-weight:800;font-size:1.05rem}';
  document.head.appendChild(css);

  var btn = document.createElement('button'); btn.id = 'wftBtn'; btn.type = 'button'; btn.textContent = '📝 Exam texts';
  btn.title = 'Word formation in a text, one for each exam topic';
  var ov = document.createElement('div'); ov.id = 'wft'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
  document.body.appendChild(btn); document.body.appendChild(ov);
  btn.onclick = function () { list(); ov.classList.add('on'); };
  window.WFT_OPEN = function (id) { var i = LIST.findIndex(function (x) { return x.id === id; }); if (i < 0) return; ov.classList.add('on'); open(i); };
  ov.addEventListener('click', function (e) { if (e.target === ov) ov.classList.remove('on'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') ov.classList.remove('on'); });

  function list() {
    var r = results();
    ov.innerHTML = '<div class="box"><button class="x" type="button" aria-label="Close">×</button>' +
      '<h2>📝 Exam texts by topic</h2><p class="sub">The exam task: read the text and form the right word from the word in capitals. One text for each topic area (' + lv.toUpperCase() + ').</p>' +
      '<div class="grid">' + LIST.map(function (t, i) {
        return '<button type="button" class="card" data-i="' + i + '">' + (r[t.id] ? '<span class="res">' + esc(r[t.id]) + '</span>' : '') + '<b>' + (i + 1) + '. ' + esc(t.title) + '</b><small>' + esc(t.area) + '</small></button>';
      }).join('') + '</div></div>';
    ov.querySelector('.x').onclick = function () { ov.classList.remove('on'); };
    ov.querySelectorAll('.card').forEach(function (c) { c.onclick = function () { open(+c.dataset.i); }; });
  }
  function open(i) {
    var t = LIST[i], p = parse(t.text), checked = false, shown = false;
    ov.innerHTML = '<div class="box"><button class="x" type="button" aria-label="Close">×</button>' +
      '<h2>' + esc(t.title) + '</h2><p class="sub">' + esc(t.area) + ' · Use the word in capitals to form a word that fits the gap. ' + p.gaps.length + ' gaps.</p>' +
      '<div class="txt">' + p.parts.map(function (x) {
        if (x.t != null) return esc(x.t);
        return '<span class="gap"><span class="n">' + (x.g + 1) + '</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" data-g="' + x.g + '" aria-label="Gap ' + (x.g + 1) + ', from ' + p.gaps[x.g].base + '"><span class="base">(' + p.gaps[x.g].base + ')</span></span>';
      }).join('') + '</div>' +
      '<div class="score" aria-live="polite"></div>' +
      '<div class="btns"><button type="button" class="p" data-a="check">Check</button><button type="button" data-a="show">Show answers</button><button type="button" data-a="again">Try again</button>' +
      '<button type="button" data-a="list">← All texts</button>' + (i < LIST.length - 1 ? '<button type="button" data-a="next">Next text →</button>' : '') + '</div></div>';
    ov.querySelector('.x').onclick = function () { ov.classList.remove('on'); };
    var ins = ov.querySelectorAll('input[data-g]');
    if (ins[0]) ins[0].focus();
    ov.querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var a = b.dataset.a;
        if (a === 'list') return list();
        if (a === 'next') return open(i + 1);
        if (a === 'again') return open(i);
        if (a === 'show') {
          shown = true;
          ins.forEach(function (inp) { var g = p.gaps[+inp.dataset.g]; inp.value = g.ans[0]; inp.className = 'ok'; var f = inp.parentNode.querySelector('.fix'); if (f) f.remove(); });
          ov.querySelector('.score').textContent = 'Answers shown. Press "Try again" to do the text yourself.';
          return;
        }
        if (a === 'check') {
          var ok = 0, missed = [];
          ins.forEach(function (inp) {
            var g = p.gaps[+inp.dataset.g], good = g.ans.some(function (x) { return norm(x) === norm(inp.value); });
            inp.className = good ? 'ok' : 'no';
            var f = inp.parentNode.querySelector('.fix'); if (f) f.remove();
            if (good) ok++; else { missed.push(g); inp.insertAdjacentHTML('afterend', '<span class="fix">→ ' + esc(g.ans[0]) + '</span>'); }
          });
          var pct = Math.round(100 * ok / ins.length);
          ov.querySelector('.score').textContent = ok + ' / ' + ins.length + ' correct (' + pct + '%). ' + (pct === 100 ? 'Perfect!' : pct >= 70 ? 'Well done!' : 'Study the corrections, then try again.');
          if (!shown && !checked) {
            saveResult(t.id, ok, ins.length);
            if (window.WF_SAVE_TEXT) window.WF_SAVE_TEXT(t.id, 'Exam text: ' + t.title + ' (' + t.area + ')', ok, ins.length);
            if (window.LHP) missed.forEach(function (g) { LHP.words.add({ word: g.ans[0], meaning: 'Word formation: ' + g.base + ' → ' + g.ans[0], example: '' }); });
          }
          checked = true;
        }
      };
    });
    ov.scrollTop = 0;
  }
})();
