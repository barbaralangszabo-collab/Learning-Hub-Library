/* Learning Hub – weekly paper tests, step 2: scanning the answer sheets and the results (teacher only).
   Scanner: phone photo → LHScanner.read (shared/sheet-scanner.js, runs in the browser, nothing is uploaded)
            → you confirm the rows it was not sure about → saved in hub_paper_results (the database marks it).
   Results: "Not written yet" group with make-up sheets, scores and AKG grades, most-missed questions,
            corrected copies to print (one A4 per student, cannot be scanned), list for Kréta.
   Needs: index.html (sb, q, toast, esc, plural, fmtDate, today, classMembers, data), shared/paper-tests.js (LHPaperTests),
          shared/test-sheets.js (LHSheets), shared/sheet-scanner.js (LHScanner), vendor/jsqr.js, vendor/qrcode.js. */
(function(){
  const PT = () => window.LHPaperTests;
  const S = () => PT()._state;
  const $ = id => document.getElementById(id);
  const LET = ['a','b','c','d'];
  const R = {view:null, testId:null, rows:[], loading:false, scan:null, queue:[], saved:[], edit:null, missAll:false, kreta:false};

  const testOf = id => PT().anyTest(id);
  const rootId = t => PT().isMakeup(t) ? PT().mkOrig(t) : t.id;   /* make-up test → the test it belongs to */
  const rowTest = r => testOf(r.test_id);
  const mkOf = (t, sid) => PT().makeupsOf(t.id).find(m=>PT().mkStudents(m).includes(sid));   /* the make-up sheet this student got */
  const nOf = t => ((t && t.papers && t.papers.A) || []).length;
  const clsTitle = t => PT().clsOf(t.class_id).title;
  const members = t => classMembers(t.class_id).map(s=>({id:s.id, name:s.name}));
  const nameOf = (t, sid) => { const m = members(t).find(s=>s.id===sid); if (m) return m.name;
    const r = R.rows.find(x=>x.student_id===sid) || S().results.find(x=>x.test_id===t.id && x.student_id===sid);
    if (r && r.student_name) return r.student_name;
    const g = (typeof data!=='undefined' && data.students || []).find(s=>s.id===sid); return g ? g.name : ''; };
  /* version a student got when the sheets were printed: A, B, A, B … down the class list */
  const versionFor = (t, sid) => { const i = members(t).findIndex(s=>s.id===sid); return i > 0 && i % 2 && t.papers.B ? 'B' : 'A'; };
  const keyOf = (t, v) => (t.papers[v] || []).map(x=>x.key);
  const pctGrade = (ok, n) => { const p = n ? Math.round(ok*100/n) : 0; return {p, g: window.LHScanner ? LHScanner.grade(ok, n || 1) : null}; };

  /* ---------- the window ---------- */
  function overlay(){
    let o = $('mPaper');
    if (!o){
      o = document.createElement('div'); o.className = 'overlay'; o.id = 'mPaper'; o.hidden = true;
      o.innerHTML = `<div class="modal wide pr" role="dialog" aria-modal="true" aria-labelledby="mPaperTitle">
        <div class="modal-head"><h3 id="mPaperTitle">Results</h3><button type="button" class="btn-icon" data-action="close" aria-label="Close" title="Close">✕</button></div>
        <div id="mPaperBody"></div>
        <input type="file" accept="image/*" capture="environment" id="prCam" hidden>
        <input type="file" accept="image/*" multiple id="prPick" hidden></div>`;
      document.body.appendChild(o);
      o.querySelector('#prCam').addEventListener('change', e=>{ addFiles(e.target.files); e.target.value = ''; });
      o.querySelector('#prPick').addEventListener('change', e=>{ addFiles(e.target.files); e.target.value = ''; });
    }
    return o;
  }
  function show(title){ const o = overlay(); $('mPaperTitle').textContent = title; o.hidden = false; }
  function body(html, after){ $('mPaperBody').innerHTML = html; if (after) after(); }

  async function loadRows(id){
    R.loading = true;
    try {
      const r = await sb.from('hub_paper_results').select('*').eq('test_id', id);
      for (const m of PT().makeupsOf(id)){ if (r.error) break; const k = await sb.from('hub_paper_results').select('*').eq('test_id', m.id); if (k.error) r.error = k.error; else r.data = (r.data||[]).concat(k.data||[]); }
      if (r.error){ toast('Could not load the results: ' + r.error.message); R.rows = []; }
      else R.rows = r.data || [];
    } catch(e){ R.rows = []; }
    R.loading = false;
  }
  /* keep the class page's summary (scanned / average) in step */
  function patchSummary(row, removed){
    const list = S().results, i = list.findIndex(r=>r.test_id===row.test_id && r.student_id===row.student_id);
    if (removed){ if (i >= 0) list.splice(i, 1); }
    else { const s = {test_id:row.test_id, student_id:row.student_id, correct:row.correct, total:row.total, percent:row.percent,
                      grade:row.grade, confirmed:row.confirmed, flags:row.flags};
      if (i >= 0) list[i] = s; else list.push(s); }
    const j = R.rows.findIndex(r=>r.test_id===row.test_id && r.student_id===row.student_id);
    if (removed){ if (j >= 0) R.rows.splice(j, 1); } else if (R.testId===rootId(rowTest(row))){ if (j >= 0) R.rows[j] = row; else R.rows.push(row); }
    PT().rerender();
  }

  /* =====================================================================
     SCANNER
     ===================================================================== */
  async function openScan(id){
    const t = testOf(id); if (!t) return;
    if (!window.LHScanner || !window.jsQR || !window.LHSheets){ toast('The scanner did not load – reload the page'); return; }
    R.view = 'scan'; R.testId = id; R.scan = null; R.queue = []; R.saved = []; R.edit = null;
    show('Scan the tests');
    body(`<p class="hint">Loading…</p>`);
    await loadRows(id);
    renderScan();
  }
  const TIPS = `Lay the sheet flat, with <b>all four black squares</b> in the photo. Hold the phone straight above it, in good light, with no shadow across the circles. Several sheets: take them one by one, or choose many photos at once.`;

  function renderScan(){
    if (R.view!=='scan') return;
    const t = testOf(R.testId); if (!t) return;
    const mem = members(t), done = new Set(R.rows.map(r=>r.student_id)), left = mem.filter(s=>!done.has(s.id));
    const head = `<p class="pr-sub"><b>${esc(t.title)}</b> · ${esc(clsTitle(t))} · ${esc(fmtDate(t.test_date))} · ${done.size} of ${mem.length} scanned</p>`;
    const btns = `<div class="pr-row">
        <button type="button" class="btn btn-primary" data-pr="cam">📷 Take a photo</button>
        <button type="button" class="btn btn-outline" data-pr="pick">🖼 Choose photos</button>
        <button type="button" class="btn btn-outline" data-pr="results" data-id="${esc(t.id)}">📊 Results</button></div>`;
    const saved = R.saved.length ? `<div class="pr-saved"><b>Saved now:</b> ${R.saved.map(s=>`<span>${esc(s.name)} <b>${s.correct}/${s.total}</b> (${s.grade})${s.confirmed ? '' : ' ⚠'}</span>`).join('')}</div>` : '';
    if (!R.scan){
      body(head + btns + `<p class="hint">${TIPS}</p>` +
        (R.queue.length ? `<p class="hint">Reading the next photo…</p>` : '') + saved +
        (left.length ? `<p class="hint" style="margin-top:10px"><b>Not scanned yet:</b> ${left.map(s=>esc(s.name)).join(', ')}</p>` : (mem.length ? `<p class="pr-ok">✓ Every student on the class list is scanned.</p>` : '')));
      return;
    }
    const sc = R.scan;
    if (sc.reading){ body(head + `<p class="hint">Reading the sheet…</p>`); return; }
    if (sc.error){
      body(head + `<div class="pr-err"><b>This photo could not be read.</b><br>${esc(sc.error)}</div>
        <img class="pr-thumb" src="${sc.url}" alt="The photo">
        <div class="pr-row"><button type="button" class="btn btn-primary" data-pr="cam">📷 Take it again</button>
          <button type="button" class="btn btn-outline" data-pr="skip">${R.queue.length ? 'Skip – next photo' : 'Skip'}</button></div>
        <p class="hint">${TIPS}</p>`);
      return;
    }
    const st = testOf(sc.testId), n = nOf(st), key = sc.version ? keyOf(st, sc.version) : [];
    const flagged = Object.keys(sc.flags).map(Number).filter(q=>q<=n).sort((a,b)=>a-b);
    const open = flagged.filter(q=>!sc.resolved.has(q));
    const ok = sc.picks.slice(0, n).filter((p, i)=>p && p===key[i]).length, pg = pctGrade(ok, n);
    const prev = sc.student ? R.rows.find(r=>r.student_id===sc.student) : null;
    const opts = members(st).sort((a, b)=>(done.has(a.id)?1:0) - (done.has(b.id)?1:0)).map(s=>`<option value="${esc(s.id)}" ${s.id===sc.student?'selected':''}>${esc(s.name)}${done.has(s.id) && s.id!==sc.student ? ' (scanned)' : ''}</option>`).join('');
    const handName = sc.res.layout==='LH2' && !(sc.res.qr && sc.res.qr.student);
    const who = (handName ? `<canvas class="pr-name" id="prName" aria-label="The name written on the sheet"></canvas>` : '') + `<div class="pr-who">
        <label>Student <select data-pr-f="student"><option value="">– choose the name –</option>${opts}</select></label>
        <label>Version <span class="pr-vers">${['A','B'].filter(v=>st.papers[v]).map(v=>`<button type="button" class="pr-v ${sc.version===v?'on':''}" data-pr="ver" data-v="${v}">${v}</button>`).join('')}</span></label>
        <div class="pr-score">${sc.version ? `<b>${ok}/${n}</b> · ${pg.p}% · grade <b>${pg.g}</b>` : 'Choose the version'}</div></div>`;
    const notes = [...(sc.notes||[]), ...(sc.res.warnings||[])].map(w=>`<p class="pr-warn">${esc(w)}</p>`).join('')
      + (prev ? `<p class="pr-warn">${esc(nameOf(st, sc.student))} is already scanned (${prev.correct}/${prev.total}). Saving replaces that result.</p>` : '');
    const rowBtns = q => `<span class="pr-letters">${LET.map(l=>`<button type="button" class="pr-l ${sc.picks[q-1]===l?'on':''}" data-pr="pickrow" data-q="${q}" data-l="${l}">${l}</button>`).join('')}<button type="button" class="pr-l pr-blank ${sc.resolved.has(q) && !sc.picks[q-1]?'on':''}" data-pr="pickrow" data-q="${q}" data-l="">–</button></span>`;
    const LBL = {blank:'left blank?', double:'two circles filled', unsure:'not clear'};
    const flagHTML = flagged.length ? `<div class="pr-flags"><p><b>${open.length ? `Check ${open.length} ${open.length===1?'row':'rows'}` : 'All checked rows confirmed ✓'}</b> – tap what the student meant (– = no answer).
        ${open.some(q=>sc.flags[q]==='blank') ? `<button type="button" class="btn btn-outline btn-sm" data-pr="blanks">Confirm all blank rows</button>` : ''}</p>
        ${flagged.map(q=>`<div class="pr-frow ${sc.resolved.has(q)?'done':''}"><span class="pr-qn">${q}</span>
          <canvas class="pr-crop" data-crop="${q}"></canvas><span class="pr-why">${LBL[sc.flags[q]]||''}</span>${rowBtns(q)}</div>`).join('')}</div>` : '';
    const grid = `<details class="pr-all" ${flagged.length ? '' : 'open'}><summary>All answers as read (tap to correct)</summary><div class="pr-grid">
        ${Array.from({length:n}, (_, i)=>{ const q = i+1, p = sc.picks[i], mk = sc.version ? (p && p===key[i] ? '✓' : '✗') : '';
          return `<div class="pr-g ${sc.flags[q] && !sc.resolved.has(q) ? 'flag' : ''}"><span class="pr-qn">${q}</span>${rowBtns(q)}<span class="pr-mk ${mk==='✓'?'y':'n'}">${mk}</span></div>`; }).join('')}</div></details>`;
    const can = sc.student && sc.version;
    body(head + who + notes + `<canvas class="pr-sheet" id="prSheet"></canvas>` + flagHTML + grid +
      `<div class="pr-row pr-foot"><button type="button" class="btn btn-primary" data-pr="save" ${can?'':'disabled'}>${open.length ? `Save – check ${open.length} later` : 'Save'}${R.queue.length ? ' and next' : ''}</button>
        <button type="button" class="btn btn-outline" data-pr="cam">📷 Retake</button>
        <button type="button" class="btn btn-outline" data-pr="skip">${R.queue.length ? 'Skip – next photo' : 'Skip'}</button></div>
      ${R.queue.length ? `<p class="hint">${plural(R.queue.length, 'more photo')} waiting.</p>` : ''}` + saved, drawScan);
  }

  function addFiles(list){
    const files = [...(list||[])].filter(f=>/^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name));
    if (!files.length) return;
    if (R.view!=='scan') return;
    if (R.scan && R.scan.reading){ R.queue.push(...files); return; }
    if (R.scan && !R.scan.error){ R.queue.push(...files); renderScan(); return; }   // review open: read them after it
    if (R.scan && R.scan.error) dropScan();
    R.queue.push(...files); next();
  }
  function dropScan(){ if (R.scan && R.scan.url) URL.revokeObjectURL(R.scan.url); R.scan = null; }
  const loadImg = url => new Promise((res, rej)=>{ const im = new Image(); im.onload = ()=>res(im); im.onerror = ()=>rej(new Error('not an image')); im.src = url; });

  async function next(){
    dropScan();
    const f = R.queue.shift(); if (!f){ renderScan(); return; }
    const url = URL.createObjectURL(f);
    R.scan = {url, reading:true}; renderScan();
    await new Promise(r=>setTimeout(r, 40));
    let img, res;
    try { img = await loadImg(url); res = LHScanner.read(img, 20); }
    catch(e){ res = {ok:false, error: e && e.message==='not an image' ? 'The file is not a photo the browser can open (HEIC? – set the camera to “Most compatible”).' : 'Something went wrong while reading: ' + (e && e.message || e)}; }
    if (!res.ok){ R.scan = {url, error:res.error}; renderScan(); return; }
    const sc = {url, img, res, notes:[], flags:{}, resolved:new Set(), picks:res.rows.map(r=>r.pick||'')};
    res.rows.forEach(r=>{ if (r.status!=='ok') sc.flags[r.q] = r.status; });
    /* which test / student / version: from the QR when it could be read */
    let t = testOf(R.testId);
    if (res.qr){
      const qt = testOf(res.qr.test);
      if (!qt){ R.scan = {url, error:`This sheet belongs to a test that is not in the hub (code ${res.qr.test} – deleted, or another class).`}; renderScan(); return; }
      if (rootId(qt)===t.id && qt.id!==t.id) sc.notes.push('Make-up test – the result goes into the same list.');
      else if (rootId(qt)!==t.id) sc.notes.push(`This sheet is from “${qt.title}” (${PT().clsOf(qt.class_id).title}, ${fmtDate(qt.test_date)}) – it will be saved there.`);
      t = qt; sc.version = qt.papers[res.qr.version] ? res.qr.version : null;
      sc.student = res.qr.student || null;
      if (sc.student && !members(t).some(s=>s.id===sc.student)){ sc.notes.push('The student on this sheet is not on the class list any more – choose the student.'); sc.student = null; }
    } else { sc.student = null; sc.version = null; }
    sc.testId = t.id;
    if (rootId(t)!==R.testId){ R.testId = rootId(t); await loadRows(R.testId); }
    /* a working copy of the photo for the pictures on screen (long side ≤ 2000 px) */
    const s = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width*s); c.height = Math.round(img.height*s);
    const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, c.width, c.height);
    sc.src = {w:c.width, h:c.height, d:x.getImageData(0, 0, c.width, c.height).data};
    const L = LHSheets.LAYOUTS[res.layout], cc = L.corner.centres; sc.L = L;
    sc.H = LHScanner._internals.homography([cc[0], cc[1], cc[3], cc[2]], res.corners.map(([px, py])=>[px*s, py*s]));
    sc.img = null; R.scan = sc; renderScan();
  }

  /* straightened picture of part of the sheet (box in mm) */
  function rectify(canvas, box, ppm){
    const sc = R.scan, W = Math.round((box.x1-box.x0)*ppm), Hh = Math.round((box.y1-box.y0)*ppm), src = sc.src;
    canvas.width = W; canvas.height = Hh;
    const ctx = canvas.getContext('2d'), im = ctx.createImageData(W, Hh), o = im.data, d = src.d;
    for (let j=0; j<Hh; j++) for (let i=0; i<W; i++){
      const [x, y] = sc.H(box.x0 + i/ppm, box.y0 + j/ppm), k = (j*W+i)*4;
      const xi = Math.max(0, Math.min(src.w-1, Math.round(x))), yi = Math.max(0, Math.min(src.h-1, Math.round(y))), p = (yi*src.w+xi)*4;
      o[k] = d[p]; o[k+1] = d[p+1]; o[k+2] = d[p+2]; o[k+3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    return ctx;
  }
  function bubblePos(q){
    const B = R.scan.L.bubble, col = q <= B.perCol ? B.cols[0] : B.cols[1];
    return {xs: col.x, y: B.y0 + ((q-1) % B.perCol)*B.dy, numX: col.numX, r: B.d/2};
  }
  function drawScan(){
    const sc = R.scan; if (!sc || !sc.H) return;
    const n = Math.min(nOf(testOf(sc.testId)), sc.L.max), B = sc.L.bubble;
    const cv = $('prSheet');
    if ($('prName')) rectify($('prName'), LHSheets.LAYOUTS.LH2.name, 6);
    if (cv){
      const box = {x0:16, y0:B.y0-6, x1:178, y1:B.y0 + (B.perCol-1)*B.dy + 6}, ppm = 3.2, ctx = rectify(cv, box, ppm);
      for (let q=1; q<=n; q++){
        const P = bubblePos(q), p = sc.picks[q-1], fl = sc.flags[q] && !sc.resolved.has(q);
        if (fl){ ctx.fillStyle = 'rgba(245,158,11,.22)'; ctx.fillRect((P.numX-12-box.x0)*ppm, (P.y-4.6-box.y0)*ppm, (P.xs[3]-P.numX+20)*ppm, 9.2*ppm); }
        if (p){ const x = (P.xs[LET.indexOf(p)]-box.x0)*ppm, y = (P.y-box.y0)*ppm;
          ctx.strokeStyle = fl ? '#d97706' : '#0f9f86'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, (P.r+1.6)*ppm, 0, 2*Math.PI); ctx.stroke(); }
      }
    }
    document.querySelectorAll('#mPaperBody canvas[data-crop]').forEach(c=>{
      const q = +c.dataset.crop, P = bubblePos(q);
      rectify(c, {x0:P.xs[0]-6, y0:P.y-5, x1:P.xs[3]+6, y1:P.y+5}, 6);
    });
  }

  async function saveScan(){
    const sc = R.scan; if (!sc || !sc.student || !sc.version) return;
    const t = testOf(sc.testId), n = nOf(t);
    const flags = {}; Object.keys(sc.flags).forEach(q=>{ if (+q <= n) flags[q] = sc.flags[q]; });
    const confirmed = Object.keys(flags).every(q=>sc.resolved.has(+q));
    const row = {test_id:t.id, student_id:sc.student, student_name:nameOf(t, sc.student), version:sc.version,
                 answers:sc.picks.slice(0, n), flags, confirmed, source:'scan', scanned_at:new Date().toISOString()};
    let saved;
    try { saved = await q(sb.from('hub_paper_results').upsert(row, {onConflict:'test_id,student_id'}).select().single(), 'Could not save the result'); } catch(e){ return; }
    saved = saved || row;
    /* one result per student: a result of the other test (original / make-up) is replaced */
    for (const x of R.rows.filter(x=>x.student_id===row.student_id && x.test_id!==row.test_id)){
      try { await q(sb.from('hub_paper_results').delete().eq('test_id', x.test_id).eq('student_id', x.student_id), 'Could not replace the old result'); patchSummary(x, true); } catch(e){} }
    patchSummary(saved);
    R.saved.push({name:row.student_name, correct:saved.correct, total:saved.total, grade:saved.grade, confirmed});
    toast(`${row.student_name}: ${saved.correct}/${saved.total} · grade ${saved.grade}`);
    next();
  }

  /* =====================================================================
     RESULTS
     ===================================================================== */
  async function openResults(id){
    const t = testOf(id); if (!t) return;
    R.view = 'results'; R.testId = id; R.edit = null; R.missAll = false; dropScan(); R.queue = [];
    show('Results');
    body(`<p class="hint">Loading…</p>`);
    await loadRows(id);
    renderResults();
  }
  function stats(t){
    const by = new Map(); (t.papers.A||[]).forEach(x=>by.set(x.id, {id:x.id, nA:x.n, item:x, written:0, wrong:0, blank:0, picks:{}}));
    (t.papers.B||[]).forEach(x=>{ const s = by.get(x.id); if (s) s.nB = x.n; });
    R.rows.filter(r=>r.test_id===t.id).forEach(r=>{
      const P = t.papers[r.version] || []; if (!Array.isArray(r.answers)) return;
      P.forEach((x, i)=>{ const s = by.get(x.id); if (!s) return; s.written++;
        const a = r.answers[i] || '';
        if (a===x.key) return;
        s.wrong++; if (!a){ s.blank++; return; }
        const txt = x.options[LET.indexOf(a)]; s.picks[txt] = (s.picks[txt]||0) + 1; });
    });
    return [...by.values()].filter(s=>s.wrong).sort((a, b)=>b.wrong-a.wrong || a.nA-b.nA);
  }
  const answerText = x => x.options[LET.indexOf(x.key)];
  const fillGap = (prompt, ans) => esc(prompt).replace(/___/g, `<u>&nbsp;${esc(ans)}&nbsp;</u>`);

  function renderResults(){
    if (R.view!=='results') return;
    const t = testOf(R.testId); if (!t) return;
    const n = nOf(t), mem = members(t), rowOf = new Map(R.rows.map(r=>[r.student_id, r]));
    const missing = mem.filter(s=>!rowOf.has(s.id));
    const listed = [...mem.filter(s=>rowOf.has(s.id)).map(s=>rowOf.get(s.id)),
                    ...R.rows.filter(r=>!mem.some(s=>s.id===r.student_id)).sort((a, b)=>String(a.student_name).localeCompare(String(b.student_name), 'hu'))];
    const open = R.rows.filter(r=>!r.confirmed), avg = R.rows.length ? Math.round(R.rows.reduce((a, r)=>a + (r.percent||0), 0) / R.rows.length) : null;
    const dist = [5,4,3,2,0].map(g=>[g, R.rows.filter(r=>r.grade===g).length]).filter(([, k])=>k).map(([g, k])=>`${g}: ${k}`).join(' · ');
    const canPrint = R.rows.length && !open.length;
    let h = `<p class="pr-sub"><b>${esc(t.title)}</b> · ${esc(clsTitle(t))} · ${esc(fmtDate(t.test_date))} · ${n} questions</p>
      <p class="pr-sum"><b>${R.rows.length} of ${mem.length}</b> written${avg!==null ? ` · average <b>${avg}%</b>` : ''}${dist ? ` · grades ${dist}` : ''}</p>
      <div class="pr-row">
        <button type="button" class="btn btn-primary" data-pr="scan" data-id="${esc(t.id)}">👁️ Scan sheets</button>
        <button type="button" class="btn btn-outline" data-pr="corrected" ${canPrint ? '' : 'disabled'} title="One A4 per student: every question with their answer, ✓/✗ and the correct answer">🖨 Print corrected copies</button>
        <button type="button" class="btn btn-outline" data-pt="solutions" data-id="${esc(t.id)}" title="The same sheet for everyone: the test with the right answers marked in the questions">📄 Solutions</button>
        <button type="button" class="btn btn-outline" data-pr="kreta">📋 Kréta list</button></div>
      ${open.length ? `<p class="pr-warn">${plural(open.length, 'sheet')} still ${open.length===1?'has':'have'} rows to check (⚠ below) – corrected copies can be printed once every sheet is checked.</p>`
        : (t.corrected_printed_at ? `<p class="hint">Corrected copies printed on ${esc(fmtDate(t.corrected_printed_at))}.</p>` : '')}`;
    if (R.kreta){
      const lines = mem.map(s=>{ const r = rowOf.get(s.id); return {name:s.name, g: r && r.grade!=null ? String(r.grade) : ''}; });
      h += `<div class="pr-box pr-kreta"><div class="pr-row" style="justify-content:space-between"><b>For Kréta – ${esc(t.title)} · ${esc(fmtDate(t.test_date))} · weight ${t.weight||100}%</b>
          <button type="button" class="btn btn-outline btn-sm" data-pr="kreta-copy">Copy</button></div>
        <p class="hint" style="margin:4px 0 6px">Same order as your class list. Empty = not written yet (no grade, never 0).</p>
        <table>${lines.map(l=>`<tr><td>${esc(l.name)}</td><td class="pr-kg">${l.g || '<span class="pr-dim">–</span>'}</td></tr>`).join('')}</table></div>`;
    }
    if (missing.length){
      h += `<div class="pr-box pr-missing"><div class="pr-row" style="justify-content:space-between"><b>Not written yet (${missing.length})</b>
          ${missing.length > 1 ? `<button type="button" class="btn btn-outline btn-sm" data-pr="makeup-all">🖨 All make-up sheets</button>` : ''}</div>
        ${missing.map(s=>`<div class="pr-mrow"><span>${esc(s.name)} ${mkOf(t, s.id) ? `<small class="pr-dim">make-up printed, version ${PT().mkVersion(mkOf(t, s.id), s.id)}</small>` : ''}</span>
          <button type="button" class="btn btn-outline btn-sm" data-pr="makeup" data-s="${esc(s.id)}" title="A test with different questions from the same lessons, with this student’s name on it">🖨 Make-up sheet</button>
          <button type="button" class="btn-icon" data-pr="hand" data-s="${esc(s.id)}" title="Type in the answers by hand" aria-label="Enter ${esc(s.name)}'s answers by hand">✎</button></div>`).join('')}
        <p class="hint" style="margin:6px 0 0">A make-up has <b>different questions</b> from the same lessons, so the others’ solutions don’t help. When the student has written it, scan it as usual – the result goes into this list.</p></div>`;
    }
    const mks = PT().makeupsOf(t.id);
    if (mks.length) h += `<div class="pr-box">${mks.map((m, i)=>`<div class="pr-row" style="margin:2px 0"><b>Make-up test${mks.length > 1 ? ' ' + (i+1) : ''}</b> <small class="pr-dim">${esc(PT().mkStudents(m).map(sid=>nameOf(t, sid)).filter(Boolean).join(', '))}</small>
        <button type="button" class="btn btn-outline btn-sm" data-pt="key" data-id="${esc(m.id)}">👀 Questions</button>
        <button type="button" class="btn btn-outline btn-sm" data-pt="solutions" data-id="${esc(m.id)}" title="Solutions of the make-up test, for the students who wrote it">📄 Solutions</button></div>`).join('')}</div>`;
    if (R.edit) h += editHTML(testOf(R.edit.tid));
    if (listed.length){
      h += `<div class="pr-table">${listed.map(r=>`<div class="pr-r ${r.confirmed?'':'chk'}">
          <span class="pr-n">${esc(nameOf(t, r.student_id) || r.student_name)}${mem.some(s=>s.id===r.student_id) ? '' : ' <small class="pr-dim">(not on the list)</small>'}${r.test_id!==t.id ? ' <small class="pr-dim">make-up</small>' : ''}</span>
          <span class="pr-dim">${esc(r.version||'')}</span>
          <span><b>${r.correct ?? '–'}</b>/${r.total ?? n}</span><span>${r.percent ?? '–'}%</span>
          <span class="pr-grade g${r.grade}">${r.grade ?? '–'}</span>
          <span class="pr-st">${r.confirmed ? (r.source==='hand' ? '✎' : '✓') : `<button type="button" class="pr-chk" data-pr="edit" data-s="${esc(r.student_id)}">⚠ check ${plural(Object.keys(r.flags||{}).length, 'row')}</button>`}</span>
          <span class="pr-act"><button type="button" class="btn-icon" data-pr="edit" data-s="${esc(r.student_id)}" title="See / fix the answers" aria-label="Fix ${esc(r.student_name)}'s answers">✎</button>
            <button type="button" class="btn-icon del" data-pr="del" data-s="${esc(r.student_id)}" title="Delete this result" aria-label="Delete ${esc(r.student_name)}'s result">✕</button></span></div>`).join('')}</div>`;
    } else h += `<p class="band-empty">No sheets scanned yet.</p>`;
    const miss = stats(t);
    if (miss.length){
      const shown = R.missAll ? miss : miss.slice(0, 8);
      h += `<h4 class="pr-h">Most-missed questions <small class="pr-dim">– to go through in class</small></h4><ol class="pr-miss">
        ${shown.map(s=>{ const top = Object.entries(s.picks).sort((a, b)=>b[1]-a[1])[0];
          return `<li><span class="pr-bar" style="--w:${Math.round(s.wrong*100/s.written)}%"><b>${s.wrong}/${s.written}</b> wrong</span>
            <small class="pr-dim">A${s.nA}${s.nB ? ' · B' + s.nB : ''}</small> ${fillGap(s.item.prompt, answerText(s.item))}
            ${top ? `<small class="pr-wr">most chosen wrong: <b>${esc(top[0])}</b> (${top[1]})</small>` : ''}${s.blank ? `<small class="pr-wr">${s.blank} left blank</small>` : ''}</li>`; }).join('')}</ol>
        ${miss.length > 8 ? `<button type="button" class="btn btn-outline btn-sm" data-pr="miss-all">${R.missAll ? 'Show fewer' : `Show all ${miss.length}`}</button>` : ''}`;
    } else if (R.rows.length) h += `<p class="hint" style="margin-top:12px">Nobody got any question wrong. 🎉</p>`;
    body(h, ()=>{ const e = document.querySelector('#mPaperBody .pr-edit'); if (e) e.scrollIntoView({block:'nearest'}); });
  }

  /* fixing a result (misread found later, or a flagged row) – or typing a sheet in by hand */
  function startEdit(sid, hand){
    const root = testOf(R.testId), r = R.rows.find(x=>x.student_id===sid), mk = mkOf(root, sid), t = r ? rowTest(r) : mk || root;
    const v = r ? r.version : mk ? PT().mkVersion(mk, sid) : versionFor(root, sid), n = nOf(t);
    R.edit = {sid, tid:t.id, hand:!r, version:v, picks: r ? Array.from({length:n}, (_, i)=>(r.answers||[])[i] || '') : Array(n).fill(''),
              flags: r ? (r.flags||{}) : {}};
    renderResults();
  }
  function editHTML(t){
    const e = R.edit, n = nOf(t), key = keyOf(t, e.version), ok = e.picks.filter((p, i)=>p && p===key[i]).length, pg = pctGrade(ok, n);
    return `<div class="pr-box pr-edit"><div class="pr-row" style="justify-content:space-between"><b>${e.hand ? 'Enter by hand' : 'Answers'}: ${esc(nameOf(t, e.sid))}${PT().isMakeup(t) ? ' <small>(make-up test)</small>' : ''}</b>
        <span>Version ${['A','B'].filter(v=>t.papers[v]).map(v=>`<button type="button" class="pr-v ${e.version===v?'on':''}" data-pr="ever" data-v="${v}">${v}</button>`).join('')}</span>
        <span><b>${ok}/${n}</b> · ${pg.p}% · grade <b>${pg.g}</b></span></div>
      <p class="hint" style="margin:4px 0 8px">Compare with the student's sheet and tap the answer they marked (– = no answer). ⚠ = the scanner was not sure.</p>
      <div class="pr-grid">${Array.from({length:n}, (_, i)=>{ const q = i+1, p = e.picks[i];
        return `<div class="pr-g"><span class="pr-qn">${e.flags[q] ? '⚠' : ''}${q}</span><span class="pr-letters">${LET.map(l=>`<button type="button" class="pr-l ${p===l?'on':''}" data-pr="epick" data-q="${q}" data-l="${l}">${l}</button>`).join('')}<button type="button" class="pr-l pr-blank ${!p?'on':''}" data-pr="epick" data-q="${q}" data-l="">–</button></span>
          <span class="pr-mk ${p && p===key[i] ? 'y' : 'n'}">${p && p===key[i] ? '✓' : '✗'}</span></div>`; }).join('')}</div>
      <div class="pr-row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" data-pr="esave">Save – checked</button>
        <button type="button" class="btn btn-outline btn-sm" data-pr="ecancel">Cancel</button></div></div>`;
  }
  async function saveEdit(){
    const e = R.edit, t = e && testOf(e.tid); if (!t || !e) return;
    const old = R.rows.find(x=>x.student_id===e.sid);
    const row = {test_id:t.id, student_id:e.sid, student_name:nameOf(t, e.sid), version:e.version, answers:e.picks.slice(),
                 flags:e.flags, confirmed:true, source: old ? old.source : 'hand'};
    if (!old) row.scanned_at = new Date().toISOString();
    let saved;
    try { saved = await q(sb.from('hub_paper_results').upsert(row, {onConflict:'test_id,student_id'}).select().single(), 'Could not save'); } catch(err){ return; }
    R.edit = null; patchSummary(saved || row); renderResults();
    if (saved) toast(`${row.student_name}: ${saved.correct}/${saved.total} · grade ${saved.grade}`);
  }
  async function delResult(sid){
    const t = testOf(R.testId), r = R.rows.find(x=>x.student_id===sid); if (!t || !r) return;
    if (!confirm(`Delete ${r.student_name}'s result (${r.correct}/${r.total})? They go back to “Not written yet”.`)) return;
    try { await q(sb.from('hub_paper_results').delete().eq('test_id', r.test_id).eq('student_id', sid), 'Could not delete'); } catch(e){ return; }
    if (R.edit && R.edit.sid===sid) R.edit = null;
    patchSummary(r, true); renderResults();
  }

  /* ---------- printing ---------- */
  async function printMakeup(sids){
    const o = testOf(R.testId); if (!o || !sids.length) return;
    if (!window.LHSheets || !window.qrcode){ toast('The printing tools did not load – reload the page'); return; }
    const w = window.open('', '_blank'); if (w) w.document.write('<p style="font:16px Arial;margin:40px">Making the make-up test…</p>');
    const mk = await PT().makeupFor(o.id, sids);
    if (!mk){ if (w) w.close(); return; }
    const html = LHSheets.page(sids.map(sid=>{ const t = mk.of.get(sid), v = PT().mkVersion(t, sid);
      return LHSheets.studentSheets({testId:t.id, title:t.title, className:clsTitle(o).replace(/ Group$/, ''), date:fmtDate(t.test_date), version:v, student:{id:sid, name:nameOf(o, sid)}, items:t.papers[v]}); }).join(''), o.title + ' – make-up');
    renderResults();
    if (PT().openPrint(html, w)) toast(`Make-up test for ${plural(sids.length, 'student')} – different questions, print at 100%.${mk.short ? ` ${nOf(mk.of.get(sids[sids.length-1])) - mk.short || 'No'} new questions were left in these lessons – the other ${mk.short} have been used in this test before.` : ''}`);
  }

  const CC_CSS = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .cc { width: 210mm; height: 297mm; overflow: hidden; padding: 0 13mm 10mm; page-break-after: always; break-after: page; position: relative; }
  .band { margin: 0 -13mm 4mm; padding: 3mm 13mm; background: #e6e6e6; border-bottom: 0.6mm solid #000; font-size: 4.2mm; font-weight: bold; letter-spacing: .3mm; }
  .hd { display: flex; justify-content: space-between; gap: 6mm; border-bottom: 0.35mm solid #000; padding-bottom: 2.5mm; margin-bottom: 3mm; }
  .hd h1 { font-size: 5mm; margin: 0 0 1mm; }
  .hd p { margin: 0; font-size: 3.2mm; }
  .hd .nm { font-size: 4.6mm; font-weight: bold; margin-top: 1.5mm; }
  .sc { text-align: right; font-size: 3.4mm; white-space: nowrap; }
  .sc b { display: block; font-size: 7mm; }
  ol { columns: 2; column-gap: 7mm; margin: 0; padding-left: 6.5mm; font-size: 3.2mm; line-height: 1.3; }
  ol.big { columns: 1; font-size: 4mm; line-height: 1.35; padding-left: 8mm; }
  ol.big li { margin-bottom: 3mm; padding: 1mm 2mm; }
  li { break-inside: avoid; margin-bottom: 2mm; padding: 0.6mm 1.2mm; }
  li.x { background: #fff3c4; border-left: 1.2mm solid #000; }
  li u { text-decoration: none; border-bottom: 0.3mm solid #000; font-weight: bold; }
  .ya { display: block; margin-top: 0.6mm; }
  .ok { font-weight: bold; }
  .hw { position: absolute; left: 13mm; right: 13mm; bottom: 10mm; border: 0.4mm solid #000; padding: 2.5mm 3mm; font-size: 3.3mm; }
  .hw b { display: block; font-size: 3.6mm; margin-bottom: 1mm; }
  .note { font-size: 2.8mm; color: #444; margin-top: 1.5mm; }
  `;
  function correctedPage(t, r, when){
    const P = t.papers[r.version] || [], n = P.length;
    const items = P.map((x, i)=>{ const a = (r.answers||[])[i] || '', right = a && a===x.key, ans = answerText(x);
      const your = a ? `${a}) ${esc(x.options[LET.indexOf(a)])}` : '— (no answer)';
      return `<li value="${x.n}" class="${right ? '' : 'x'}">${fillGap(x.prompt, ans)}
        <span class="ya">${right ? `<span class="ok">✓</span> Your answer: ${your}` : `<span class="ok">✗</span> Your answer: ${your} &nbsp;→&nbsp; <b>Correct: ${x.key}) ${esc(ans)}</b>`}</span></li>`; }).join('');
    const wrong = n - (r.correct||0);
    return `<section class="cc"><div class="band">CORRECTED COPY – for your homework and revision</div>
      <div class="hd"><div><h1>${esc(t.title)} (corrected)</h1>
          <p>${esc(clsTitle(t))} · written ${esc(fmtDate(t.test_date))} · corrected ${esc(fmtDate(when))} · version ${esc(r.version)}</p>
          <p class="nm">${esc(nameOf(t, r.student_id) || r.student_name)}</p></div>
        <div class="sc"><b>${r.correct}/${r.total}</b>${r.percent}% · grade ${r.grade}</div></div>
      <ol class="${n <= 10 ? 'big' : ''}">${items}</ol>
      <div class="hw"><b>Homework${wrong ? ` – ${wrong} ${wrong===1?'mistake':'mistakes'}` : ''}</b>
        ${wrong ? 'For each ✗: write the correct sentence, then one new sentence of your own with the same word / grammar point.' : 'No mistakes – well done! Write one new sentence of your own with three words from this test.'}
        <div class="note">The correct answer is filled in in every sentence. Your teacher keeps your original test.</div></div></section>`;
  }
  async function printCorrected(){
    const t = testOf(R.testId); if (!t) return;
    await loadRows(t.id);
    if (R.rows.some(r=>!r.confirmed)){ renderResults(); toast('Check the flagged rows first (⚠)'); return; }
    if (!R.rows.length) return;
    const ord = members(t).map(s=>s.id), rows = R.rows.slice().sort((a, b)=>{ const i = ord.indexOf(a.student_id), j = ord.indexOf(b.student_id);
      return (i<0?999:i) - (j<0?999:j) || String(a.student_name).localeCompare(String(b.student_name), 'hu'); });
    const when = today();
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t.title)} – corrected copies</title><style>${CC_CSS}</style></head><body>${rows.map(r=>correctedPage(rowTest(r), r, when)).join('')}</body></html>`;
    if (!PT().openPrint(html)) return;
    toast(`${rows.length} corrected ${rows.length===1 ? 'copy' : 'copies'} – one A4 each, print at 100%.`);
    try { const now = new Date().toISOString(); await sb.from('hub_paper_tests').update({corrected_printed_at:now}).eq('id', t.id); t.corrected_printed_at = now; renderResults(); } catch(e){}
  }
  function copyKreta(){
    const t = testOf(R.testId); if (!t) return;
    const rowOf = new Map(R.rows.map(r=>[r.student_id, r]));
    const txt = members(t).map(s=>{ const r = rowOf.get(s.id); return `${s.name}\t${r && r.grade!=null ? r.grade : ''}`; }).join('\n');
    copyText(`${t.title} (${fmtDate(t.test_date)}) – weight ${t.weight||100}%\n` + txt, 'Kréta list copied');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-pr]'); if (!b) return;
    const a = b.dataset.pr, sc = R.scan;
    if (a==='scan') openScan(b.dataset.id || R.testId);
    else if (a==='results') openResults(b.dataset.id || R.testId);
    else if (a==='cam') $('prCam').click();
    else if (a==='pick') $('prPick').click();
    else if (a==='skip'){ next(); }
    else if (a==='save') saveScan();
    else if (a==='ver' && sc){ sc.version = b.dataset.v; renderScan(); }
    else if (a==='pickrow' && sc){ const qn = +b.dataset.q; sc.picks[qn-1] = b.dataset.l; sc.resolved.add(qn); renderScan(); }
    else if (a==='blanks' && sc){ Object.keys(sc.flags).forEach(k=>{ if (sc.flags[k]==='blank' && !sc.picks[k-1]) sc.resolved.add(+k); }); renderScan(); }
    else if (a==='makeup') printMakeup([b.dataset.s]);
    else if (a==='makeup-all'){ const t = testOf(R.testId), done = new Set(R.rows.map(r=>r.student_id)); printMakeup(members(t).filter(s=>!done.has(s.id)).map(s=>s.id)); }
    else if (a==='hand' || a==='edit') startEdit(b.dataset.s, a==='hand');
    else if (a==='ever' && R.edit){ R.edit.version = b.dataset.v; renderResults(); }
    else if (a==='epick' && R.edit){ R.edit.picks[+b.dataset.q-1] = b.dataset.l; renderResults(); }
    else if (a==='esave') saveEdit();
    else if (a==='ecancel'){ R.edit = null; renderResults(); }
    else if (a==='del') delResult(b.dataset.s);
    else if (a==='corrected') printCorrected();
    else if (a==='kreta'){ R.kreta = !R.kreta; renderResults(); }
    else if (a==='kreta-copy') copyKreta();
    else if (a==='kreta-open'){ (async () => { await openResults(b.dataset.id); R.kreta = true; renderResults(); })(); }
    else if (a==='miss-all'){ R.missAll = !R.missAll; renderResults(); }
  });
  document.addEventListener('change', e=>{
    const f = e.target.dataset && e.target.dataset.prF; if (!f || !R.scan) return;
    if (f==='student'){ R.scan.student = e.target.value || null;
      if (R.scan.student && !(R.scan.res.qr && R.scan.res.qr.test)){   /* QR not read: a student with a make-up sheet is marked with the make-up key */
        const root = testOf(R.testId), mk = mkOf(root, R.scan.student); R.scan.testId = (mk || root).id; if (mk) R.scan.version = PT().mkVersion(mk, R.scan.student); }
      if (R.scan.student && !R.scan.version){ const t = testOf(R.scan.testId); R.scan.version = versionFor(t, R.scan.student); R.scan.notes.push('Version guessed from the class list – check the big letter on the sheet.'); }
      renderScan(); }
  });

  const css = document.createElement('style');
  css.textContent = `
  .pr .modal-head{position:sticky;top:-24px;z-index:3;background:var(--surface);margin:-24px -24px 10px;padding:14px 24px 8px}   /* ✕ stays in sight while you scroll */
  @media (max-width:600px){.pr .modal-head{top:-18px;margin:-18px -18px 8px;padding:12px 18px 8px}}
  .pr .pr-sub{margin:-6px 0 8px;font-family:var(--ui);font-size:.92rem}
  .pr .pr-sum{margin:0 0 10px;font-family:var(--ui)}
  .pr .pr-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}
  .pr .pr-foot{position:sticky;bottom:-24px;background:var(--surface);padding:10px 0;margin-bottom:0;border-top:1px solid var(--line)}
  .pr .pr-thumb{max-width:100%;max-height:40vh;border-radius:12px;display:block;margin:8px 0}
  .pr .pr-err{background:#fdecec;border:1px solid #f3b4b4;border-radius:12px;padding:10px 12px;margin:8px 0}
  .pr .pr-warn{background:#fff7e6;border:1px solid #f5d08a;border-radius:10px;padding:6px 10px;margin:6px 0;font-size:.9rem}
  .pr .pr-ok{color:var(--teal,#2a9d8f);font-weight:700;font-family:var(--ui)}
  .pr .pr-who{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin:6px 0 8px}
  .pr .pr-who label{display:flex;flex-direction:column;gap:3px;font-family:var(--ui);font-size:.85rem;font-weight:700}
  .pr .pr-who select{font:inherit;font-weight:400;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);max-width:62vw}
  .pr .pr-score{font-family:var(--ui);margin-left:auto;font-size:1.05rem}
  .pr .pr-v{font:700 1rem var(--ui);width:38px;height:34px;border:1px solid var(--line);border-radius:10px;background:var(--bg);cursor:pointer;margin-right:4px;color:var(--ink)}
  .pr .pr-v.on{background:var(--mint-soft,#e3f6f1);border-color:var(--teal,#2a9d8f)}
  .pr .pr-sheet{width:100%;max-width:560px;display:block;margin:6px auto;border-radius:10px;border:1px solid var(--line)}
  .pr .pr-flags{border:1px solid #f5d08a;background:#fffaf0;border-radius:14px;padding:8px 10px;margin:10px 0}
  .pr .pr-flags p{margin:2px 0 8px;font-size:.92rem}
  .pr .pr-frow{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0;border-top:1px dashed #f0d9a8}
  .pr .pr-frow.done{opacity:.6}
  .pr .pr-name{display:block;width:100%;max-width:420px;border-radius:8px;border:1.5px solid var(--teal,#2a9d8f);margin:6px 0}
  .pr .pr-crop{height:44px;border-radius:6px;border:1px solid var(--line);max-width:58vw}
  .pr .pr-why{font-size:.8rem;color:#b45309;min-width:80px}
  .pr .pr-qn{font:700 .95rem var(--ui);min-width:28px;text-align:right}
  .pr .pr-letters{display:inline-flex;gap:4px}
  .pr .pr-l{font:700 .95rem var(--ui);width:34px;height:34px;border-radius:50%;border:1.5px solid var(--line);background:var(--bg);cursor:pointer;color:var(--ink);padding:0}
  .pr .pr-l.on{background:var(--teal,#2a9d8f);border-color:var(--teal,#2a9d8f);color:#fff}
  .pr .pr-blank.on{background:#8a9496;border-color:#8a9496}
  .pr details.pr-all{margin:8px 0}
  .pr details.pr-all summary{cursor:pointer;font-family:var(--ui);font-weight:700;font-size:.92rem}
  .pr .pr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px 16px;margin-top:6px}
  .pr .pr-g{display:flex;align-items:center;gap:8px;padding:2px 4px;border-radius:8px}
  .pr .pr-g.flag{background:#fff3d6}
  .pr .pr-mk{font-weight:700;width:16px}.pr .pr-mk.y{color:#0f9f86}.pr .pr-mk.n{color:#c2410c}
  .pr .pr-saved{margin-top:12px;font-size:.88rem;display:flex;flex-wrap:wrap;gap:4px 12px}
  .pr .pr-box{border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin:10px 0;background:var(--bg)}
  .pr .pr-missing{background:#fff4e5;border-color:#f5c27a}
  .pr .pr-mrow{display:flex;align-items:center;gap:8px;padding:4px 0;border-top:1px dashed #f0d0a0}
  .pr .pr-mrow>span{flex:1}
  .pr .pr-kreta table{border-collapse:collapse;width:100%;max-width:420px;font-size:.95rem}
  .pr .pr-kreta td{border-bottom:1px solid var(--line);padding:4px 6px}
  .pr .pr-kg{width:60px;text-align:center;font-weight:700;font-size:1.05rem}
  .pr .pr-dim{opacity:.6}
  .pr .pr-table{margin:10px 0;border-top:1px solid var(--line)}
  .pr .pr-r{display:grid;grid-template-columns:minmax(120px,1fr) 22px 56px 46px 30px auto auto;gap:8px;align-items:center;padding:6px 2px;border-bottom:1px solid var(--line);font-family:var(--ui);font-size:.93rem}
  .pr .pr-r.chk{background:#fff7e6}
  .pr .pr-grade{font-weight:700;text-align:center;border-radius:8px;padding:1px 0}
  .pr .pr-grade.g5{background:#d9f3ea}.pr .pr-grade.g4{background:#e6f4f1}.pr .pr-grade.g0{background:#fde3e3}
  .pr .pr-chk{font:700 .8rem var(--ui);border:1px solid #f5c27a;background:#fff1d6;border-radius:8px;padding:2px 6px;cursor:pointer;color:#92400e}
  .pr .pr-act{white-space:nowrap}
  .pr .pr-h{margin:16px 0 6px;font-family:var(--ui)}
  .pr .pr-miss{padding-left:22px;margin:0 0 8px;line-height:1.45}
  .pr .pr-miss li{margin-bottom:8px}
  .pr .pr-miss u{text-decoration:none;background:var(--mint-soft,#e3f6f1);border-radius:5px;font-weight:700}
  .pr .pr-bar{display:inline-block;font-family:var(--ui);font-size:.8rem;padding:1px 8px;border-radius:999px;margin-right:4px;background:linear-gradient(90deg,#fbd5c4 var(--w),#f3f1ee var(--w))}
  .pr .pr-wr{display:block;color:#9a3412}
  @media (max-width:600px){
    .pr .pr-r{grid-template-columns:1fr 50px 40px 28px auto;}
    .pr .pr-r>span:nth-child(2){display:none}
    .pr .pr-r .pr-act{grid-column:1/-1;justify-self:end}
    .pr .pr-score{margin-left:0}
  }`;
  document.head.appendChild(css);

  window.LHPaperResults = {openScan, openResults, _R:R, _correctedPage:correctedPage, _stats:stats};
})();
