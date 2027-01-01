/* Learning Hub – lesson screen (19 Dec 2026).
   ▶ Start lesson on a planner card opens it. Barbara's laptop shows the plan (current step, timer, book references, games),
   the projector shows two windows: the multimedia book (IWB, own window "lhBook") and the hub's display window
   ("lhShow" = <book>/extra-material.html#<lesson>/show), driven over BroadcastChannel 'lh-lesson'.
   ✓ Finish lesson closes the lesson in the planner (carry-over dialog). Needs index.html's planner globals (TM, tmG, tmP, tmL …). */
(function(){
  const IWB = {'pioneer-b1plus':'https://hu.elt-eu.com/iwb/Pioneer-B1plus-IWB-HTML-2023-12/MainMenu.html',
               'pioneer-preint':'https://hu.elt-eu.com/iwb/Pioneer-Pre-Intermediate-IWB-HTML-2023-12/MainMenu.html'};
  const GAMES = [[/Grammar Quiz Show/i,'gquiz','✏️ Grammar Quiz Show'],[/Flash cards/i,'flash','🃏 Flash cards'],[/Flash cards|key words/i,'words','🔤 All key words'],[/(?<!Grammar )Quiz Show/i,'quiz','🏆 Quiz Show'],
    [/Hot seat/i,'explain','🔥 Hot seat'],[/Collocation Sort/i,'sort','🧩 Collocation Sort'],[/Mystery Word/i,'mystery','🔍 Mystery Word'],[/bingo/i,'caller','🎱 Bingo caller'],
    [/Project the task/i,'task','✍️ Writing task'],[/Project the reading/i,'reading','📖 Reading']];
  const REMIND = [[/speaking cards/i,'🗣️ speaking cards'],[/worksheet/i,'📝 worksheet'],[/exit ticket|About me/i,'🎟️ exit tickets'],[/bingo cards/i,'🎱 bingo cards'],[/laptop|Extra Practice app/i,'💻 laptops: Extra Practice app']];
  let ch = null; try { ch = new BroadcastChannel('lh-lesson'); } catch(e){}
  let LM = null, shown = false;
  const $$ = id => document.getElementById(id);
  const esc2 = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const post = m => { try { ch && ch.postMessage(Object.assign({key:LM.key, id:LM.lid}, m)); } catch(e){} };

  /* the extra-material lesson behind a planner lesson: key + id from its link (…/extra-material.html#6a-1) */
  function linkOf(lesson){
    for (const i of (lesson.items || [])){ const m = /^([a-z0-9-]+)\/extra-material\.html#([^/]+)$/.exec(decodeURIComponent(i.url || '')); if (m) return {key:m[1], id:m[2]}; }
    return null;
  }
  function dataLesson(key, id){
    const d = window.EXTRA && window.EXTRA[key]; if (!d) return null;
    for (const m of d.modules){ const l = m.lessons.find(x => x.id === id); if (l) return {l, mod:m}; }
    return null;
  }
  const bookRef = p => { if (p.b) return p.b;   /* a step's Student's Book reference: its own (b) or a page mentioned in the text (not a workbook page) */
    const d = p.d.replace(/WB (?:p|pp)\. ?[\d–]+/g, '');
    const m = /\(((?:p|pp)\. ?\d{2,3}(?:–\d{2,3})?(?:, (?:task|ex\.) ?[A-H](?:–[A-H])?)?)\)/.exec(d) || /\b((?:p|pp)\. \d{2,3}(?:–\d{2,3})?)/.exec(d);
    return m ? 'SB ' + m[1] : ''; };

  function open(gid, lid){
    const g = tmG(gid), P = tmP(g.plan), lesson = P.lessons.find(x => x.id === lid); if (!lesson) return;
    const rows = tmTimeline(g).rows, k = rows.findIndex(r => r.lesson.id === lid), row = rows[k], next = rows[k + 1];
    const ln = linkOf(lesson);
    const prev = k > 0 ? rows[k - 1] : null;
    LM = {g, lesson, row, next, prev, ln, key: ln ? ln.key : '', lid: ln ? ln.id : '', i:0, left:0, run:false, t:null, d:null};
    if (ln && !window.EXTRA?.[ln.key]?.practiceAdded && typeof xmLessons === 'function') xmLessons(ln.key);   /* loads data + key words + practice lessons */
    if (!$$('lm')) build();
    $$('lm').classList.add('on'); document.body.style.overflow = 'hidden'; shown = true;
    waitData(0);
  }
  function waitData(n){
    if (!shown) return;
    const d = LM.ln ? dataLesson(LM.ln.key, LM.ln.id) : null;
    if (LM.ln && !d && n < 30){ $$('lmMain').innerHTML = '<p class="band-empty">Loading the lesson…</p>'; setTimeout(() => waitData(n + 1), 300); return; }
    LM.d = d;
    const L = tmL(LM.g.id, LM.lesson.id), stop = +L.stop || 0;   /* where we stopped: reopening the lesson goes back to that step */
    if (d && d.l.plan && stop > 0 && stop < d.l.plan.length && !L.closed) LM.i = stop;
    LM.left = d && d.l.plan ? d.l.plan[LM.i].t * 60 : 0; draw(); sendStep();
    ping();
  }
  function build(){
    const css = document.createElement('style');
    css.textContent = `#lm{position:fixed;inset:0;z-index:300;background:#F5FBF9;display:none;flex-direction:column;font-size:16px}
#lm.on{display:flex}#lm .lmh{display:flex;align-items:center;gap:10px;padding:10px 18px;background:#fff;border-bottom:1px solid #dfeee9;flex-wrap:wrap}
#lm .lmh h2{margin:0;font-size:calc(1.25rem*var(--tt,1));flex:1;min-width:240px}#lm .lmh small{color:#5b6b67;font-weight:600}
#lm .lmb{flex:1;display:grid;grid-template-columns:1fr 330px;gap:16px;padding:16px 18px;overflow:hidden}
#lm .lms{overflow:auto;display:flex;flex-direction:column;gap:8px;padding-right:4px}
#lm .st{background:#fff;border:2px solid transparent;border-radius:16px;padding:10px 16px;cursor:pointer;color:#5b6b67}
#lm .st .h{display:flex;gap:12px;align-items:baseline}#lm .st .h b{color:#12312b;font-size:calc(.95rem*var(--tt,1))}#lm .st .mn{font-weight:800;color:#0f766e;min-width:62px}
#lm .st .d{margin:4px 0 0 74px;display:none}#lm .st .x{margin:6px 0 0 74px;display:flex;flex-wrap:wrap;gap:6px}
#lm .st.now{border-color:#0f766e;color:#12312b;box-shadow:0 6px 22px rgba(15,118,110,.08)}#lm .st.now .d{display:block;font-size:1rem;line-height:1.5}#lm .st.now .h b{font-size:calc(1.05rem*var(--tt,1))}
#lm .st.done{opacity:.5}
#lm .chip{border:1.5px solid #0f766e;background:#fff;color:#0f766e;border-radius:999px;padding:4px 12px;font:inherit;font-size:.92rem;font-weight:700;cursor:pointer}
#lm .chip.bk{background:#0f766e;color:#fff}#lm .chip.wb{border-color:#b45309;color:#92400e;cursor:default}
#lm .opt{margin-left:auto;font-size:.8rem;font-weight:800;color:#b45309;background:#fef3c7;border-radius:999px;padding:2px 10px;white-space:nowrap}
#lm #lmGame{position:fixed;inset:0;z-index:10;background:#0b2a26}#lm #lmGame iframe{width:100%;height:100%;border:0;display:block}
#lm .prt{display:flex;flex-direction:column;gap:6px}#lm .prt .chip{text-decoration:none;text-align:left;white-space:normal;border-radius:18px;height:auto;font-size:.86rem}#lm .prt .chip.all{background:#0f766e;color:#fff;border-color:#0f766e}#lm .prt .all,#lm .prt .star{flex-direction:column;align-items:flex-start;gap:0;line-height:1.35}#lm .prt .chip small{font-weight:600;font-size:.8rem}#lm .prt .chip.star{background:#dff5ee}
#lm .lmprev{background:#eef7ff;border:1.5px solid #9cc7ee;border-radius:14px;padding:8px 14px;color:#123a5e}#lm .lmprev .pv{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}#lm .lmprev .pv>span:first-child{font-weight:700;flex:1;min-width:180px}
#lm .lmtip{background:#fff7e6;border:1.5px solid #f5c26b;color:#7c4a03;border-radius:14px;padding:8px 14px;font-weight:600}#lm .lmtip.test{background:#fde8e8;border-color:#f19999;color:#8a1c1c}#lm .chip.rm{border-style:dashed;color:#5b6b67;border-color:#a7c4bd;cursor:default;font-weight:600}
#lm .side{overflow:auto;display:flex;flex-direction:column;gap:12px}#lm .box{background:#fff;border-radius:16px;padding:12px 14px}
#lm .box h3{margin:0 0 8px;font-size:calc(1rem*var(--tt,1))}#lm .tmr{font-size:2.6rem;font-weight:800;text-align:center;color:#0f766e}#lm .tmr.up{color:#dc2626}
#lm .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}#lm ul{margin:0;padding-left:18px}#lm li{margin:3px 0}
#lm .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#cbd5d1;margin-right:6px}#lm .dot.ok{background:#16a34a}
@media (max-width:900px){#lm .lmb{grid-template-columns:1fr;overflow:auto}}`;
    document.head.appendChild(css);
    const el = document.createElement('div'); el.id = 'lm'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Lesson screen');
    el.innerHTML = `<div class="lmh"><h2 id="lmT"></h2>
      <button class="btn btn-outline btn-sm" type="button" id="lmShow"><span class="dot" id="lmDot"></span>📽 Projector</button>
      <button class="btn btn-outline btn-sm" type="button" id="lmBook">📖 Open the book</button>
      <button class="btn btn-outline btn-sm" type="button" id="lmBlank" title="Students see only the lesson title and the timer">⬜ Clear the projector</button>
      <button class="btn btn-sm" type="button" id="lmX">✕ Exit</button></div>
      <div class="lmb"><div class="lms" id="lmMain"></div><div class="side" id="lmSide"></div></div>`;
    document.body.appendChild(el);
    $$('lmX').onclick = exit;
    $$('lmShow').onclick = openShow;
    $$('lmBook').onclick = () => openBook();
    $$('lmBlank').onclick = () => post({cmd:'blank'});
    document.addEventListener('keydown', e => {
      if (!shown || $$('mLap') || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
      if ($$('lmGame')){ if (e.key === 'Escape') closeInline(); return; }   /* a game is open on top of the flow */
      if (e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); go(LM.i + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); go(LM.i - 1); }
      else if (e.key === ' '){ e.preventDefault(); toggle(); }
      else if (e.key === 'Escape' && !$$('mTm')?.classList.contains('show')) exit();
    });
    if (ch) ch.addEventListener('message', e => { const m = e.data || {}; if (m.cmd === 'here' && LM && m.key === LM.key){ const first = !LM.here; LM.here = Date.now(); dot(); if (first && shown) sendStep(); } });
    setInterval(tick, 1000);
    setInterval(() => { if (shown && LM && !document.hidden) LHLapHub.paint(LM.g.id, LM.lid, LM.key); }, 10000);
  }
  function ping(){ LM.here = 0; dot(); post({cmd:'ping'}); }
  function dot(){ const d = $$('lmDot'); if (d) d.classList.toggle('ok', !!(LM && LM.here)); }
  function openShow(){
    if (!LM.key){ toast('This lesson has no extra material to show'); return; }
    const url = `${LM.key}/extra-material.html#${encodeURIComponent(LM.lid)}/show`;
    let w = null; try { w = window.open('', 'lhShow'); } catch(e){}
    if (!w){ toast('Allow pop-ups for the hub to open the projector window'); return; }
    let same = false; try { same = w.location.pathname.endsWith(`/${LM.key}/extra-material.html`); } catch(e){}
    if (!same) w.location.href = url; else { post({cmd:'blank'}); sendStep(); }
    LM.here = 0; dot(); setTimeout(ping, 1500);
    toast('Drag the 📽 projector window to the projector screen and press ⛶ Full screen there');
  }
  /* The IWB opens a module directly at <book>/SB/Module<n>.html (checked 19 Dec 2026 for both books: B1+, and Pre-Int Modules 4–12). A single page cannot be addressed:
     the IWB ignores #… and ?…, so inside the module the teacher turns to the page (arrows or the page grid). */
  function openBook(ref){
    const base = IWB[LM.key]; if (ref) post({cmd:'book', text:ref});
    if (!base) return;
    const n = LM.d && LM.d.mod ? LM.d.mod.n : 0;
    const url = n ? base.replace(/MainMenu\.html$/, `SB/Module${n}.html`) : base;
    let w = null; try { w = window.open('', 'lhBook'); } catch(e){}
    if (!w){ toast('Allow pop-ups for the hub to open the book'); return; }
    let blank = false; try { blank = !w.location.href || w.location.href === 'about:blank'; } catch(e){ blank = false; }   /* other origin = the book is already open there */
    let shown = ''; try { shown = sessionStorage.getItem('lhBookAt') || ''; } catch(e){}
    if (blank || shown !== url){ w.location.href = url; try { sessionStorage.setItem('lhBookAt', url); } catch(e){} }   /* same module already open: keep the teacher's page */
    try { w.focus(); } catch(e){}
    if (ref && n) toast(`Book: Module ${n} – turn to ${ref.replace(/^SB /, '')}`);
  }
  const plan = () => (LM.d && LM.d.l.plan) || [];
  function go(k){ const p = plan(); if (!p.length) return; LM.i = Math.max(0, Math.min(p.length - 1, k)); LM.left = p[LM.i].t * 60; draw(); sendStep();
    try { tmL(LM.g.id, LM.lesson.id).stop = LM.i; clearTimeout(go.t); go.t = setTimeout(tmSave, 1500); } catch(e){} }
  /* book steps from the last lesson that were not reached (saved there by ✓ Finish lesson) */
  const fromPrev = () => { if (!LM.prev) return []; try { return tmL(LM.g.id, LM.prev.lesson.id).left || []; } catch(e){ return []; } };
  /* ✓ Finish lesson: the book steps after the current one (and anything still open from the last lesson) move on */
  function saveLeft(){
    const p = plan(), own = p.slice(LM.i + 1).filter(x => x.b && !/Homework|Exit ticket/i.test(x.s)).map(x => ({s:x.s, b:x.b, t:x.t, o:x.o ? 1 : 0, from:LM.lesson.title || ''}));
    let all = [...fromPrev(), ...own];
    /* the one question of ✓ Finish: move what we didn't reach? */
    if (all.length && !confirm(`Move these to the next lesson?\n\n${all.map(x => '• ' + x.b + ' – ' + x.s).join('\n')}\n\nOK: they show at the top of the next lesson.  Cancel: drop them.`)) all = [];
    try { const L = tmL(LM.g.id, LM.lesson.id); if (all.length) L.left = all; else delete L.left; tmSave(); } catch(e){}
    return all.length;
  }
  /* a game right here, on top of the lesson flow (no display window needed – e.g. the projector mirrors the laptop) */
  function openInline(kind, range, mean){
    if (!LM.key){ toast('This lesson has no extra material'); return; }
    closeInline();
    const box = document.createElement('div'); box.id = 'lmGame';
    box.innerHTML = `<iframe title="Game" allow="fullscreen" src="${LM.key}/extra-material.html#${encodeURIComponent(LM.lid)}/game/${kind}${range ? '/' + range[0] + '-' + range[1] : ''}${mean ? '/mean' : ''}"></iframe>`;
    $$('lm').appendChild(box);
    try { box.querySelector('iframe').focus(); } catch(e){}
  }
  function closeInline(){ const b = $$('lmGame'); if (b) b.remove(); }
  window.addEventListener('message', e => { if (e.origin === location.origin && e.data && e.data.lh === 'close-game') closeInline(); });
  /* 🖨 the lesson's printables, from the lesson flow: one print job each (or all), copies for the group */
  const PR_KINDS = {ws:'📄 Worksheet + key', gws:'✏️ Grammar worksheet + key', speak:'💬 Speaking cards', exit:'🎟️ Exit tickets', bingo:'🎱 Bingo cards', cards:'✂️ Explain-it cards', read:'📖 Reading handout + key', roles:'🎭 Role-play cards'};
  /* A4 pages per printable, as printHTML in extra-material.js makes them */
  const PR_PAGES = {ws:n => n + 1, gws:n => n + 1, read:n => n + 1, speak:n => Math.ceil(n / 2), roles:(n, l) => Math.ceil(n / 2) * Math.ceil(l.roles.length / 4), exit:n => Math.ceil(n / 4), bingo:n => Math.ceil(n / 2), cards:n => Math.ceil(n / 4) * 2};
  function printBox(){
    const d = LM.d; if (!LM.key || !d || !plan().length) return '';
    let n = 0; try { n = tmCount(LM.g) || 0; } catch(e){}
    let need = []; try { need = typeof dpKindsOf === 'function' ? dpKindsOf(plan()) : []; } catch(e){}
    const all = dpAllOf(d.l, d.mod);
    const order = [...need.filter(k => all.includes(k)), ...all.filter(k => !need.includes(k))];
    const url = list => `${LM.key}/extra-material.html#print/${encodeURIComponent(LM.lid + ':' + list.join(',') + (n ? '@' + n : ''))}`;
    const a = (k, cls = '') => `<a class="chip ${cls}" href="${url([k])}" target="_blank" rel="noopener">${PR_KINDS[k] || k}${need.includes(k) ? ' ★' : ''}</a>`;
    const want = need.filter(k => all.includes(k));
    const pages = list => n ? `<small>${list.reduce((s, k) => s + PR_PAGES[k](n, d.l), 0)} pages</small>` : '';
    const lap = LHLap.has(LM.lid, LM.key);   /* on the laptops: printing is only the backup */
    return `<${lap ? 'details' : 'div'} class="box">${lap ? '<summary><b>🖨 Print – only if the laptops fail</b></summary>' : `<h3>🖨 Print${n ? ` · ${n} students` : ''}</h3>`}<div class="prt">
      <a class="chip all" href="${url(order)}" target="_blank" rel="noopener">🖨 Everything for today${pages(order)}</a>
      ${want.length && want.length < order.length ? `<a class="chip star" href="${url(want)}" target="_blank" rel="noopener">★ Only what the plan uses${pages(want)}</a>` : ''}
      ${order.map(k => a(k)).join('')}</div>
      ${want.length ? '<p style="margin:6px 0 0;font-size:.8rem;color:#5b6b67">★ = used in this lesson plan</p>' : ''}</${lap ? 'details' : 'div'}>`;
  }
  /* 🔤 all the key words on the projector – stays up while you go on to the next steps (⬜ Clear the projector takes it away) */
  function keyCount(){ const l = LM.d && LM.d.l; if (!l || !l.words) return 0; const k = ((window.EXTRA_KEYS || {})[LM.key] || {})[l.id] || [], n = l.words.filter(w => k.includes(w.e)).length; return n >= 5 ? n : l.words.length; }
  function wordsBox(){ const n = keyCount(); return !n ? '' : `<div class="box"><h3>🔤 Key words (${n})</h3><div class="row"><button class="btn btn-sm" type="button" data-lmw="">📽 On the board</button><button class="btn btn-outline btn-sm" type="button" data-lmw="1">+ meanings</button></div>
      <p style="margin:8px 0 0;font-size:.85rem;color:#5b6b67;text-align:center">stays up while you go on · ⬜ Clear the projector</p></div>`; }
  function toggle(){ LM.run = !LM.run; draw(); sendStep(); }
  function tick(){ if (!shown || !LM || !LM.run) return; LM.left--; const el = $$('lmTm'); if (el) paintTimer(el); }
  function paintTimer(el){ const s = Math.abs(LM.left); el.textContent = (LM.left < 0 ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); el.classList.toggle('up', LM.left < 0); }
  function sendStep(){ const p = plan()[LM.i]; if (!p) return; LHLapHub.step(LM.g.id, LM.lid, LM.i, LM.key); post({cmd:'step', title:p.s, left:LM.left, until:LM.run ? Date.now() + LM.left * 1000 : null, book:p.b || ''}); }
  function gamesOf(p){
    const txt = p.s + ' ' + p.d, out = [], have = new Set();
    GAMES.forEach(([re, kind, label]) => { if (re.test(txt) && !have.has(kind)){ have.add(kind); out.push({kind, label}); } });
    if (have.has('gquiz')) { const q = out.findIndex(x => x.kind === 'quiz'); if (q >= 0 && !/(?<!Grammar )Quiz Show/.test(txt.replace(/Grammar Quiz Show/g, ''))) out.splice(q, 1); }
    return out;
  }
  function draw(){
    const g = LM.g, l = LM.lesson, d = LM.d, s = LM.row && LM.row.ses;
    const pg = LM.d && LM.d.l.pages && LM.d.l.kind !== 'practice' ? ' · 📖 SB ' + (/[–-]/.test(LM.d.l.pages) ? 'pp. ' : 'p. ') + LM.d.l.pages : '';
    $$('lmT').innerHTML = `${esc2(g.em || '')} ${esc2(g.name)} · ${esc2(l.title || 'Lesson')} <small>${s ? tmFmt(s.date) + (s.slot ? ' · ' + s.slot.s + (s.slot.r ? ' · room ' + esc2(s.slot.r) : '') : '') : ''}${esc2(pg)}</small>`;
    const p = plan();
    const gram = d && d.mod.grammar ? d.mod.grammar.id : '';
    const optMin = p.filter(x => x.o).reduce((a, x) => a + x.t, 0);
    let testToday = false; try { testToday = !!(s && window.LHMonthly && LHMonthly.isTestGroup(g) && LHMonthly.weeklyDateOf(g, s.date) === s.date); } catch(e){}
    const banner = !p.length || (!optMin && !testToday) ? '' : testToday
      ? `<div class="lmtip test">📝 <b>Weekly test today – it takes the last 10 minutes.</b> ${optMin ? `Skip the steps marked ⏭ (${optMin} min)${optMin < 10 ? ' and shorten the longest step' : ''}.` : 'Shorten the longest steps.'}</div>`
      : `<div class="lmtip">⏭ Short on time? The steps marked “can skip” can go (${optMin} min).</div>`;
    const fp = fromPrev();
    const prevBox = !fp.length ? '' : `<div class="lmprev"><b>↪ Not reached last lesson${LM.prev && LM.prev.lesson.title ? ' (' + esc2(LM.prev.lesson.title) + ')' : ''} – fit them in or set them as homework:</b>
      ${fp.map((x, j) => `<div class="pv"><span>${esc2(x.s)}${x.o ? ' <span class="opt">⏭ can skip</span>' : ''}</span><button class="chip bk" type="button" data-lmbk="${esc2(x.b)}">📖 ${esc2(x.b)}</button><button class="chip" type="button" data-lmpv="${j}" title="Done – remove it from the list">✓ done</button></div>`).join('')}</div>`;
    /* 📒 homework set last lesson: check it first */
    let hwc = null; try { hwc = typeof tmHwCheckOf === 'function' ? tmHwCheckOf(g, LM.row) : null; } catch(e){}
    const hwBox = !hwc ? '' : `<div class="lmprev lmhw"><div class="pv"><span>📒 Check the homework from ${esc2(hwc.from)}: ${esc2(hwc.list.join(' · '))}</span>${hwc.done ? '<b>✓ checked</b>' : '<button class="chip" type="button" id="lmHwOk">✓ checked</button>'}</div></div>`;
    /* first time only: how the lesson screen works */
    let tip = ''; try { if (!localStorage.getItem('lh_lm_tip')) tip = `<div class="lmtip">👋 <b>How it works:</b> ← → or the clicker moves between steps · Space starts the step timer · ▶ opens a game or the book on the projector · ✓ Finish lesson at the end (homework, next lesson, class page and the Kréta topic follow) <button class="chip" type="button" id="lmTipOk">Got it</button></div>`; } catch(e){}
    $$('lmMain').innerHTML = tip + banner + hwBox + prevBox + (p.length ? p.map((x, k) => {
        const ref = bookRef(x), gs = gamesOf(x), la = LHLap.has(LM.lid, LM.key) ? (LHLap.acts(LM.lid) || []).filter(a => a.at === k) : null, rm = la ? la.map(a => `💻 ${a.t}${a.extra ? ' (early finishers)' : a.home ? ' (homework)' : ''}`) : REMIND.filter(([re]) => re.test(x.d)).map(r => r[1]);
        return `<div class="st ${k === LM.i ? 'now' : k < LM.i ? 'done' : ''}" data-lmst="${k}"><div class="h"><span class="mn">${x.t} min</span><b>${esc2(x.s)}</b>${x.o ? '<span class="opt" title="Can be dropped when time is short">⏭ can skip</span>' : ''}</div>
          <div class="d">${esc2(x.d)}</div>
          ${ref || gs.length || rm.length || x.wb ? `<div class="x">${x.wb ? `<span class="chip wb">📒 ${esc2(x.wb)}</span>` : ''}${ref ? `<button class="chip bk" type="button" data-lmbk="${esc2(ref)}">📖 ${esc2(ref)}</button>` : ''}${gs.map(z => `<button class="chip" type="button" data-lmg="${z.kind}" title="Open on the projector">▶ ${z.label}</button>`).join('')}${rm.map(z => `<span class="chip rm">${esc2(z)}</span>`).join('')}</div>` : ''}</div>`; }).join('')
      : `<p class="band-empty">${LM.ln ? 'This lesson has no lesson plan.' : 'This lesson has no extra-material plan – use its items on the right.'}</p>`);
    const L = tmL(g.id, l.id), items = typeof tmItemsOf === 'function' ? tmItemsOf(g, l) : (l.items || []);
    const wb = items.filter(i => i.k === 'wb'), apps = items.filter(i => i.k === 'digital' && i.url && !/extra-material\.html/.test(decodeURIComponent(i.url)));
    const kinds = typeof TM_KINDS !== 'undefined' ? TM_KINDS : {};
    $$('lmSide').innerHTML = `
      ${p.length ? `<div class="box"><h3>⏱ ${esc2(p[LM.i].s)}</h3><div class="tmr" id="lmTm"></div>
        <div class="row"><button class="btn btn-outline btn-sm" type="button" id="lmPrev">◀</button><button class="btn btn-sm" type="button" id="lmRun">${LM.run ? '⏸ Pause' : '▶ Start'}</button><button class="btn btn-outline btn-sm" type="button" id="lmNext">▶▶ Next step</button></div>
        <p style="margin:8px 0 0;font-size:.85rem;color:#5b6b67;text-align:center">← → steps · Space timer · the class sees the step and the timer</p></div>` : ''}
      ${wordsBox()}
      ${LHLapHub.side(LM.g.id, LM.lid, LM.key)}
      ${printBox()}
      ${apps.length ? `<div class="box"><h3>🔗 Apps for this lesson</h3><ul>${apps.map(i => `<li><a href="${esc2(i.url)}" target="_blank" rel="noopener">${esc2(i.t || i.url)}</a></li>`).join('')}</ul></div>` : ''}
      <div class="box"><h3>📒 Homework</h3><ul>${wb.map(i => `<li>${esc2(i.t)}</li>`).join('') || '<li>No workbook exercises on this lesson.</li>'}</ul></div>
      <button class="btn" type="button" id="lmFin" style="width:100%">✓ Finish lesson</button>`;
    const tm = $$('lmTm'); if (tm) paintTimer(tm);
    LHLapHub.paint(LM.g.id, LM.lid, LM.key);
    $$('lmPrev') && ($$('lmPrev').onclick = () => go(LM.i - 1)); $$('lmNext') && ($$('lmNext').onclick = () => go(LM.i + 1)); $$('lmRun') && ($$('lmRun').onclick = toggle);
    document.querySelectorAll('[data-lmst]').forEach(e => e.onclick = ev => { if (ev.target.closest('button')) return; go(+e.dataset.lmst); });
    document.querySelectorAll('[data-lmbk]').forEach(b => b.onclick = () => { const st = b.closest('[data-lmst]'); if (st && +st.dataset.lmst !== LM.i) go(+st.dataset.lmst); openBook(b.dataset.lmbk); });
    document.querySelectorAll('[data-lmpv]').forEach(b => b.onclick = () => { try { const L = tmL(LM.g.id, LM.prev.lesson.id); (L.left || []).splice(+b.dataset.lmpv, 1); if (!(L.left || []).length) delete L.left; tmSave(); } catch(e){} draw(); });
    /* ▶ a step's game: goes to that step (the list follows the lesson) and opens the game on the projector – the display window opens by itself if needed */
    document.querySelectorAll('[data-lmg]').forEach(b => b.onclick = () => { const k = b.dataset.lmg, st = b.closest('[data-lmst]'), si = st ? +st.dataset.lmst : LM.i;
      if (si !== LM.i) go(si);
      const x = plan()[si], r = /sentences (\d+)[–-](\d+)/.exec(x ? x.d : '');
      const msg = k === 'gquiz' && gram ? {cmd:'game', kind:k, id:gram, range:r ? [+r[1], +r[2]] : null} : {cmd:'game', kind:k};
      if (LM.here){ post(msg); toast('On the projector'); } else openInline(k, msg.range); });
    document.querySelectorAll('[data-lmw]').forEach(b => b.onclick = () => { if (LM.here){ post({cmd:'game', kind:'words', mean:!!b.dataset.lmw}); toast('On the projector'); } else openInline('words', null, !!b.dataset.lmw); });
    $$('lmHwOk') && ($$('lmHwOk').onclick = () => { try { tmL(g.id, l.id).hwChecked = 1; tmSave(); } catch(e){} draw(); });
    $$('lmTipOk') && ($$('lmTipOk').onclick = () => { try { localStorage.setItem('lh_lm_tip', '1'); } catch(e){} draw(); });
    $$('lmFin').onclick = () => { const gid = g.id, lid = l.id, n = saveLeft(); exit(); tmOpenClose(gid, lid, {fromLesson:true, note:n ? `${n} book step${n > 1 ? 's' : ''} moved to the next lesson` : ''}); };
    const now = document.querySelector('#lm .st.now'); if (now) now.scrollIntoView({block:'nearest'});
  }
  function exit(){ closeInline(); if (LM) LHLapHub.end(LM.g.id); shown = false; if (LM) LM.run = false; post({cmd:'blank'}); $$('lm').classList.remove('on'); document.body.style.overflow = ''; if (typeof renderPlanner === 'function') renderPlanner(); }
  window.LHLesson = {open, IWB};
})();
