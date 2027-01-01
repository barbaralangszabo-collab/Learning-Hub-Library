/* 💻 The teacher's side of the laptop activities (shared/lesson-laptops.js): sends the current step to the class, shows who has finished
   (anonymous), the most-missed questions and the exit tickets. Needs index.html's sb, esc, toast, copyText, cpOf, cpLink, TM helpers
   and the tables of hub-laptops.sql. */
(function(){
  const clsOf = gid => { const g = tmG(gid); return g ? g.cls : ''; };
  let box = null;   /* what the lesson screen or the window shows: {cid, id} */
  async function read(cid, id){
    const [w, x] = await Promise.all([sb.from('hub_lesson_work').select('*').eq('class_id', cid).eq('lesson', id), sb.from('hub_exit_tickets').select('*').eq('class_id', cid).eq('lesson', id)]);
    return w.error || x.error ? null : {work:w.data || [], tix:(x.data || []).sort((a, b) => String(a.name).localeCompare(String(b.name), 'hu'))};
  }
  /* the class page link, straight to the laptop activities; see = nothing is saved */
  function link(cid, see){ const p = typeof cpOf === 'function' && Array.isArray(data.classPages) ? cpOf(cid) : null; return p && appBase() ? appBase().replace(/index\.html$/, '') + 'today/#c=' + p.code + '&u=' + projectRef() + (see ? '&see=1' : '') : ''; }
  let last = '';
  async function step(gid, id, k, key0){
    const cid = clsOf(gid); if (!cid || !LHLap.has(id, key0)) return;
    const key = cid + id + k; if (key === last) return; last = key;
    try { await sb.from('hub_class_live').upsert({class_id:cid, lesson:id, step:k, at:new Date().toISOString()}, {onConflict:'class_id'}); } catch(e){}
  }
  async function end(gid){ const cid = clsOf(gid); if (!last || !cid) return; last = ''; try { await sb.from('hub_class_live').delete().eq('class_id', cid); } catch(e){} }
  const SQL = '<p class="hint" style="margin:0">Run <b>hub-laptops.sql</b> once in Supabase to see results and exit tickets.</p>';
  function sum(acts, d){
    const on = new Set(d.work.map(r => r.who)).size;
    return {on, rows:acts.filter(a => a.k !== 'exit').map(a => { const r = d.work.filter(x => x.act === a.id);
      const miss = (a.items || []).map((q, i) => { const t = r.filter(x => x.marks && i in x.marks), no = t.filter(x => x.marks[i] === false).length; return {q, no, n:t.length}; }).filter(x => x.no).sort((x, y) => y.no / y.n - x.no / x.n || y.no - x.no);
      return {a, n:r.length, done:r.filter(x => x.done).length, miss}; })};
  }
  /* the small box on the lesson screen */
  function side(gid, id, key){
    const cid = clsOf(gid); if (!cid || !LHLap.has(id, key)) return '';
    const u = link(cid, true);
    return `<div class="box"><h3>💻 Laptops</h3><div id="lapSide"><p class="hint" style="margin:0">Students open the class page → <b>Today’s lesson</b>.</p></div>
      <div class="row" style="margin-top:8px"><button class="btn btn-sm" type="button" data-lap="open" data-g="${esc(gid)}" data-l="${esc(id)}">📊 Results and tickets</button>${u ? `<a class="btn btn-outline btn-sm" href="${esc(u)}" target="_blank" rel="noopener">👀 Student view</a>` : ''}</div></div>`;
  }
  async function paint(gid, id, key){
    const el = document.getElementById('lapSide'), cid = clsOf(gid); if (!el || !LHLap.has(id, key)) return;
    const acts = LHLap.acts(id); if (!acts) return; const d = await read(cid, id).catch(() => null), e2 = document.getElementById('lapSide'); if (!e2) return;
    if (!d){ e2.innerHTML = SQL; return; }
    const s = sum(acts, d); if (!s.on && !d.tix.length) return;
    e2.innerHTML = `<p style="margin:0 0 4px"><b>${s.on}</b> laptop${s.on === 1 ? '' : 's'} joined</p><ul>${s.rows.filter(r => r.n).map(r => `<li>${esc(r.a.t)}: <b>${r.done}</b> finished</li>`).join('')}${acts.some(a => a.k === 'exit') ? `<li>Exit tickets: <b>${d.tix.length}</b></li>` : ''}</ul>`;
  }
  async function open(gid, id){
    close(); const cid = clsOf(gid); if (!cid) return;
    const o = document.createElement('div'); o.className = 'overlay'; o.id = 'mLap'; o.style.zIndex = 400; box = {gid, cid, id};
    o.innerHTML = `<div class="modal wide" role="dialog" aria-modal="true" aria-labelledby="mLapT"><div class="modal-head"><h3 id="mLapT">💻 Laptop work</h3><button class="btn-icon" type="button" data-lap="x" aria-label="Close">✕</button></div><div id="mLapB"><p>Loading…</p></div></div>`;
    document.body.appendChild(o); o.addEventListener('click', e => { if (e.target === o) close(); }); o.querySelector('button').focus(); draw();
  }
  function close(){ const o = document.getElementById('mLap'); if (o) o.remove(); box = null; }
  async function draw(n = 0){
    if (!box) return; const b = box, el = () => box === b && document.getElementById('mLapB');
    if (!LHLap.acts(b.id)){ try { xmLessons(LHLap.book(b.id)); } catch(e){} if (n < 30) setTimeout(() => draw(n + 1), 200); return; }
    const acts = LHLap.acts(b.id), d = await read(b.cid, b.id).catch(() => null); if (!el()) return;
    document.getElementById('mLapT').textContent = '💻 ' + tmG(b.gid).name + ' · ' + LHLap.find(b.id).l.title;
    if (!d){ el().innerHTML = SQL; return; }
    b.d = d; const s = sum(acts, d), ex = acts.find(a => a.k === 'exit');
    el().innerHTML = `<p class="hint">Worksheets are anonymous: you see the class, not single students. ${s.on} laptop${s.on === 1 ? '' : 's'} joined.</p>
      ${s.rows.filter(r => r.n).map(r => `<div class="lap-r"><b>${r.a.icon} ${esc(r.a.t)}</b> – ${r.done} finished${r.n > r.done ? `, ${r.n - r.done} still working` : ''}
        ${r.miss.length ? `<ol>${r.miss.slice(0, 5).map(x => `<li>${esc(x.q.q)} → <b>${esc(x.q.a === true ? 'true' : x.q.a === false ? 'false' : x.q.a)}</b> <small>${x.no} of ${x.n} wrong at the first try</small></li>`).join('')}</ol>` : r.a.items && r.done && !/speak/.test(r.a.k) ? '<p class="hint" style="margin:2px 0">No mistakes at the first try.</p>' : ''}</div>`).join('') || '<p>No laptop work yet.</p>'}
      ${ex ? `<div class="lap-r"><b>🎟️ ${esc(ex.t)} – ${d.tix.length} exit ticket${d.tix.length === 1 ? '' : 's'}</b>${d.tix.length ? ` <button class="btn btn-outline btn-sm" type="button" data-lap="copy">📋 Copy all</button> <button class="btn btn-outline btn-sm" type="button" data-lap="del-all">Delete all</button>` : ''}
        ${d.tix.map(t => `<details class="lap-t" open><summary><b>${esc(t.name)}</b></summary>${ex.ask.map((q, i) => (t.answers || [])[i] ? `<p><small>${esc(q)}</small><br>${esc(t.answers[i])}</p>` : '').join('')}<button class="linkish" type="button" data-lap="del" data-w="${esc(t.who)}">Delete this ticket</button></details>`).join('')}</div>` : ''}
      <button class="btn btn-sm" type="button" data-lap="again">↻ Refresh</button>`;
  }
  async function del(who){
    const b = box, t = who && b.d.tix.find(x => x.who === who); if (!confirm(who ? `Delete ${t ? t.name + '’s' : 'this'} exit ticket? This can’t be undone.` : `Delete all ${b.d.tix.length} exit tickets of this lesson? This can’t be undone.`)) return;
    let q = sb.from('hub_exit_tickets').delete().eq('class_id', b.cid).eq('lesson', b.id); if (who) q = q.eq('who', who);
    const r = await q; toast(r.error ? 'Could not delete: ' + r.error.message : 'Deleted'); draw();
  }
  document.addEventListener('click', e => { const t = e.target.closest('[data-lap]'); if (!t) return; const a = t.dataset.lap;
    if (a === 'open') open(t.dataset.g, t.dataset.l); else if (a === 'x') close(); else if (a === 'again') draw(); else if (a === 'del') del(t.dataset.w); else if (a === 'del-all') del('');
    else if (a === 'copy' && box && box.d){ const ex = LHLap.acts(box.id).find(x => x.k === 'exit'); copyText(box.d.tix.map(x => x.name + '\n' + ex.ask.map((q, i) => `${q} ${(x.answers || [])[i] || '–'}`).join('\n')).join('\n\n'), 'Exit tickets copied'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('mLap')){ e.stopImmediatePropagation(); close(); } }, true);
  /* for the class page: the lessons with laptop activities and their dates */
  function days(cid){ const g = TM.groups.find(x => x.cls === cid); return !g ? [] : tmTimeline(g).rows.filter(r => r.ses).map(r => ({ln:tmLinkOf(r.lesson), d:r.ses.date})).filter(x => x.ln && LHLap.has(x.ln.id, x.ln.key)).map(x => ({id:x.ln.id, d:x.d})); }
  /* 👀 Student view tab: the real student pages of a class inside the hub (&see=1: nothing is saved) */
  let SV = {cid:'', page:'class', l:'', steps:[], k:-1};
  function svOpen(cid, page, l){ SV = {cid:cid || SV.cid, page:page || SV.page, l:l || '', steps:[], k:-1}; if (view === 'preview') svDraw(); else go('preview'); }
  function svDraw(){
    const el = document.getElementById('previewBody'); if (!el) return;
    window.scrollTo(0, 0);
    if (!SV.cid) SV.cid = typeof akgClass === 'string' ? akgClass : AKG_CLASSES[0].id;
    const p = Array.isArray(data.classPages) ? cpOf(SV.cid) : null, chip = (on, a, v, t) => `<button type="button" class="chip all" data-sv="${a}" data-v="${esc(v)}" aria-pressed="${on}">${esc(t)}</button>`;
    el.innerHTML = `<div class="sv-bar"><div class="sv-g" role="group" aria-label="Class">${AKG_CLASSES.map(c => chip(c.id === SV.cid, 'cls', c.id, c.emoji + ' ' + c.title.replace(' Group', ''))).join('')}</div>
      <div class="sv-g" role="group" aria-label="Page">${chip(SV.page === 'class', 'page', 'class', 'Class page')}${chip(SV.page === 'today', 'page', 'today', 'Today’s lesson')}</div>
      <div class="sv-g" id="svStep" hidden></div><button type="button" class="btn btn-outline btn-sm" data-sv="again">↻ Start again</button></div>
      <p class="hint" style="margin:6px 0 10px">This is the students’ real page. Nothing you do here is saved or sent.</p>
      ${p ? `<iframe class="sv-f" id="svF" title="Student view" src="${esc(SV.page === 'class' ? `index.html#c=${p.code}&u=${projectRef()}&see=1` : `today/index.html#c=${p.code}&u=${projectRef()}&see=1${SV.l ? '&l=' + SV.l : ''}`)}"></iframe>` : '<p class="band-empty">The class page is being set up. Try again in a moment.</p>'}`;
  }
  function svStep(){ const e = document.getElementById('svStep'); if (!e) return; e.hidden = !SV.steps.length; 
    e.innerHTML = `<span>Your step:</span><button type="button" class="btn btn-outline btn-sm" data-sv="step" data-v="-1" aria-label="Previous step" ${SV.k < 0 ? 'disabled' : ''}>◀</button><b>${SV.k < 0 ? 'not started' : esc((SV.k + 1) + '. ' + SV.steps[SV.k])}</b><button type="button" class="btn btn-outline btn-sm" data-sv="step" data-v="1" aria-label="Next step" ${SV.k >= SV.steps.length - 1 ? 'disabled' : ''}>▶</button>`; }
  document.addEventListener('click', e => { const t = e.target.closest('[data-sv]'); if (!t) return; const a = t.dataset.sv, v = t.dataset.v;
    if (a === 'cls') svOpen(v, '', ''); else if (a === 'page') svOpen('', v, ''); else if (a === 'open') svOpen(v, 'today', t.dataset.l);
    else if (a === 'again'){ try { Object.keys(localStorage).filter(k => k.startsWith('lh_td_see_')).forEach(k => localStorage.removeItem(k)); } catch(x){} svOpen('', '', SV.l); }
    else if (a === 'step'){ SV.k += +v; svStep(); const f = document.getElementById('svF'); if (f) f.contentWindow.postMessage({lh:'see-step', step:SV.k}, location.origin); } });
  /* the page inside tells which lesson is open (also after a click on “Today’s lesson” or “← Class page”) */
  window.addEventListener('message', e => { const m = e.data || {}, f = document.getElementById('svF'); if (e.origin !== location.origin || !f || e.source !== f.contentWindow) return;
    if (m.lh === 'see-lesson' || m.lh === 'see-class'){ SV.page = m.lh === 'see-class' ? 'class' : 'today'; SV.l = m.id || ''; SV.steps = m.steps || []; SV.k = -1; svStep(); document.querySelectorAll('[data-sv="page"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === SV.page)); } });
  window.LHLapHub = {svDraw, step, end, side, paint, open, link, days};
})();
