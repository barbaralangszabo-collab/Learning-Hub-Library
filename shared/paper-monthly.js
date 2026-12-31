/* Learning Hub – MONTHLY paper tests (marked by the teacher) + the weekly/monthly test link in the lesson planner. Teacher only.
   Monthly test: a draft from the lessons taught since the last monthly test (planner, same cut-off as the weekly test):
     key-word transformations + word formation + writing task  ← hub_mbank (hub-monthly-tests.sql, teacher-only table)
     10K Yellow (LanguageCert C1) in exam format: Reading Part 4 (text + 8 questions, part 'read') + key-word transformations
     + a full Writing task out of 16 – hub-c1-10k-monthly.sql
     gap-fill (first letter given), Hungarian → English, error correction ← unused hub_qbank questions (new sentences)
   Every part has a mark scheme with all accepted answers. You edit the draft, print one paper per student (blank name line)
   (versions A/B: same items, different order within each part), type in the points; the database works out the % and the
   AKG grade (hub_paper_results.points, hub_paper_tests.max_points). Kréta weight 300%.
   The scope (lessons, grammar, parts) is shown on the class page from one week before the test.
   Nothing with answers is stored in this public file.
   Needs: index.html (sb, q, toast, esc, plural, fmtDate, today, isoOf, classMembers, AKG_CLASSES, copyText, TM, tm…),
          shared/paper-tests.js (LHPaperTests), shared/paper-results.js (scan / results buttons in the planner). */
(function(){
  const PT = () => window.LHPaperTests;
  const S = () => PT()._state;
  const $ = id => document.getElementById(id);
  const M = {mbank:{}, mbankErr:{}, mbankLoading:{}, extra:{}, view:null, cid:null, testId:null, form:null, draft:null, meta:null, rows:[], kreta:false, dirty:false};

  const PARTS = {
    read: {title:'Reading Part 4', n:0, pts:8, instr:'Read the text and answer the questions. Use a maximum of five words for each answer.'},
    kwt:  {title:'Key word transformations', n:5, pts:2, instr:'Complete the second sentence so that it means the same as the first. Use the word in CAPITALS – do not change it. Use two to five words, including the word given.'},
    gap:  {title:'Gap-fill', n:8, pts:1, instr:'Complete the sentences with a word or phrase from our lessons. The first letter is given.'},
    wf:   {title:'Word formation', n:6, pts:1, instr:'Complete the sentences with the correct form of the word in CAPITALS.'},
    hu:   {title:'Hungarian → English', n:6, pts:1, instr:'Write the English word or phrase for the Hungarian in brackets. It must fit the sentence.'},
    err:  {title:'Error correction', n:6, pts:1, instr:'There is one grammar mistake in each sentence. Underline it and write the correct form on the line.'},
    task: {title:'Writing', n:1, pts:10, instr:'Write your text on the lines. Underline the words from the list that you use.'}};
  const ORDER = ['read','kwt','gap','wf','hu','err','task'];
  /* groups whose monthly test follows their exam: default number of items, own titles / instructions, lines for the writing task */
  const EXAM = {'c1-10k':{n:{read:1, kwt:5, gap:0, wf:0, hu:0, err:0, task:1},
    task:{title:'Writing', instr:'Write your answer on the lines. Write in clear paragraphs and count your words at the end.', lines:30},
    hint:'45 minutes, marked by you, Kréta weight 300%. The hub makes a draft in the LanguageCert format from the lessons since the last monthly test – Reading Part 4 (8 points), key-word transformations (10 points) and a full writing task (16 points, the four exam criteria) with a mark scheme. The scope appears on the class page a week before.'}};
  const partOf = (type, book) => ({...PARTS[type], ...((EXAM[book]||{})[type] || {}), n: EXAM[book] ? EXAM[book].n[type] : PARTS[type].n});
  const partsFor = book => ORDER.filter(k=>k!=='read' || EXAM[book]);
  const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const BOOK = cid => PT() && PT().BOOK[cid];
  const clsOf = cid => PT().clsOf(cid);
  const testOf = id => S().tests.find(t=>t.id===id);
  const monthlyOf = cid => S().tests.filter(t=>t.class_id===cid && t.kind==='monthly');
  const members = cid => classMembers(cid).map(s=>({id:s.id, name:s.name}));
  const addDays = (iso, k) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + k); return isoOf(d); };
  const newId = () => { const a = new Uint8Array(7); crypto.getRandomValues(a); return 'm' + Array.from(a, b=>'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const clean = s => String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const norm = s => clean(s).toLowerCase().replace(/[’‘]/g, "'");
  const accText = a => (a || []).join(' / ');
  const accParse = s => String(s || '').split('/').map(x=>x.trim()).filter(Boolean);
  const sumPts = d => (d ? d.parts : []).reduce((a, p)=>a + p.items.reduce((b, i)=>b + (+i.pts || 0), 0), 0);
  const partPts = p => p.items.reduce((b, i)=>b + (+i.pts || 0), 0);
  /* % → AKG grade, same rule as hub_akg_grade() in the database: whole % first */
  const grade = pct => pct==null ? null : (pct = Math.round(pct)) >= 88 ? 5 : pct >= 76 ? 4 : pct >= 63 ? 3 : pct >= 51 ? 2 : 0;
  const minFor = (pct, max) => { for (let p = 0; p <= max; p += 0.5) if (Math.round(p * 100 / max) >= pct) return p; return max; };
  const fmtPts = p => String(Math.round(p * 10) / 10).replace('.', ',');
  /* seeded order for version B (the same for every print of this test) */
  function seeded(seed){ let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++){ h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function orderOf(t, pi, n, v){
    const idx = Array.from({length:n}, (_, i)=>i); if (v!=='B' || n < 2) return idx;
    const r = seeded(t.id + ':' + pi); let o;
    for (let k = 0; k < 20; k++){ o = PT().shuffle(idx, r); if (o.some((x, i)=>x!==i)) break; }
    return o;
  }
  const versionFor = (cid, sid) => { const i = members(cid).findIndex(s=>s.id===sid); return i > 0 && i % 2 ? 'B' : 'A'; };

  /* ---------- data ---------- */
  async function loadMbank(book){
    if (M.mbank[book]) return;
    if (M.mbankLoading[book]) return M.mbankLoading[book];
    M.mbankLoading[book] = (async()=>{
      try { const r = await sb.from('hub_mbank').select('*').eq('book', book).eq('active', true);
        if (r.error){ M.mbankErr[book] = r.error.message; M.mbank[book] = []; } else M.mbank[book] = r.data || []; }
      catch(e){ M.mbank[book] = []; M.mbankErr[book] = String(e); }
      M.mbankLoading[book] = null;
    })();
    return M.mbankLoading[book];
  }
  function loadExtra(book){
    if (window.EXTRA && window.EXTRA[book] && window.EXTRA[book].modules.length) return Promise.resolve();
    if (M.extra[book]) return M.extra[book];
    M.extra[book] = new Promise(res=>{ const sc = document.createElement('script'); sc.src = `${book}/data/${book}.js`;
      sc.onload = ()=>res(); sc.onerror = ()=>res(); document.head.appendChild(sc); });
    return M.extra[book];
  }
  const extraLessons = book => (window.EXTRA && window.EXTRA[book] ? window.EXTRA[book].modules.flatMap(m=>m.lessons.map(l=>({...l, mod:m.n}))) : []);
  const lessonTitle = (book, tag) => { const l = extraLessons(book).find(x=>x.id===tag); return l ? l.title : ''; };
  function wordsOf(book, tags){
    return extraLessons(book).filter(l=>tags.includes(l.id)).flatMap(l=>(l.words||[]).map(w=>({e:w.e, a:w.a, h:w.h, lesson:l.id})));
  }
  async function ready(book){ await Promise.all([PT().loadBank(book), loadMbank(book), loadExtra(book)]); }

  /* ---------- building the draft ---------- */
  const CUE = /___\s*\(([^)]*)\)/;
  function spread(items, k){
    const by = new Map(); PT().shuffle(items).forEach(i=>{ if (!by.has(i.lesson)) by.set(i.lesson, []); by.get(i.lesson).push(i); });
    const lists = PT().shuffle([...by.values()]), out = [];
    while (out.length < k && lists.some(l=>l.length)) for (const l of lists){ if (out.length < k && l.length) out.push(l.shift()); }
    return out;
  }
  /* the Hungarian for a bank question: its own cue in the gap, or the word list of the lesson */
  function huOf(it, wmap){
    const c = CUE.exec(it.prompt); if (c && it.skill!=='grammar') return c[1].trim();
    return wmap.get(norm(it.answer)) || '';
  }
  function wrongOf(it){
    const ds = (it.options||[]).filter(o=>o!==it.answer && !/…|\.\.\./.test(o) && norm(o)!==norm(it.answer));
    return ds[0] || '';
  }
  const ITEM = {
    kwt: r => ({src:r.id, lesson:r.lesson, a:r.prompt, k:r.keyword, b:r.second, acc:r.accept.slice(), pts:+r.points || 2, note:r.note || ''}),
    wf:  r => ({src:r.id, lesson:r.lesson, a:r.prompt, k:r.keyword, acc:r.accept.slice(), pts:+r.points || 1, note:r.note || ''}),
    gap: i => ({src:i.id, lesson:i.lesson, a:i.prompt.replace(CUE, '___'), k:String(i.answer).trim()[0] || '', acc:[i.answer], pts:1, note:''}),
    hu:  (i, h) => ({src:i.id, lesson:i.lesson, a:i.prompt.replace(CUE, '___'), k:h, acc:[i.answer], pts:1, note:''}),
    err: i => { const w = wrongOf(i), a = i.prompt.replace(CUE, '___');
      const txt = a.replace('___', /^___/.test(a) ? w.charAt(0).toUpperCase() + w.slice(1) : w);
      return {src:i.id, lesson:i.lesson, a:txt, k:w, acc:[i.answer], pts:1, note:`mistake: ${w}`}; },
    read:r => ({src:r.id, lesson:r.lesson, a:r.prompt, b:r.second, acc:r.accept.slice(), pts:+r.points || 8, note:r.note || ''}),
    task:(r, words) => ({src:r.id, lesson:r.lesson, a:r.prompt, words, acc:[], pts:+r.points || 10, note:r.note || ''})
  };
  /* what is still free for a part (not in an earlier test of the class, not elsewhere in this draft) */
  function candidates(type, cid, covers, draft){
    const book = BOOK(cid), inDraft = new Set((draft ? draft.parts : []).flatMap(p=>p.items.map(i=>i.src)).filter(Boolean));
    const used = new Set([...PT().testsOf(cid).filter(t=>t.id!==M.testId), ...S().makeups.filter(t=>t.class_id===cid)].flatMap(t=>t.qids||[]));
    if (type==='kwt' || type==='wf' || type==='task' || type==='read'){
      const usedM = new Set(monthlyOf(cid).filter(t=>t.id!==M.testId).flatMap(t=>(t.draft && t.draft.parts || []).flatMap(p=>p.items.map(i=>i.src))));   /* not again what an earlier monthly test had */
      return (M.mbank[book]||[]).filter(r=>r.part===type && covers.includes(r.lesson) && !inDraft.has(r.id) && !usedM.has(r.id)); }
    const wmap = new Map(); wordsOf(book, covers).forEach(w=>{ if (w.h){ [w.a, w.e].forEach(x=>{ if (x && !wmap.has(norm(x))) wmap.set(norm(x), w.h); }); } });
    const free = (S().bank[book]||[]).filter(i=>covers.includes(i.lesson) && !used.has(i.id) && !inDraft.has(i.id) && /___/.test(i.prompt) && (i.prompt.match(/___/g)||[]).length===1);
    if (type==='err') return free.filter(i=>i.skill==='grammar' && wrongOf(i));
    if (type==='hu') return free.filter(i=>i.skill!=='grammar' && huOf(i, wmap)).map(i=>({...i, _hu:huOf(i, wmap)}));
    return free.filter(i=>i.skill!=='grammar').sort((a, b)=>(a.pool==='b1') - (b.pool==='b1'));
  }
  function make(type, row, cid, covers){
    if (type==='hu') return ITEM.hu(row, row._hu);
    if (type==='task' && EXAM[BOOK(cid)]) return {...ITEM.task(row, []), lines:EXAM[BOOK(cid)].task.lines};
    if (type==='task'){ const mine = covers.filter(l=>parseInt(l, 10)===+row.module);   /* words of the task's own module */
      const ws = PT().shuffle(wordsOf(BOOK(cid), mine.length ? mine : covers).map(w=>clean(w.e)).filter(w=>w && w.length < 28));
      return ITEM.task(row, [...new Set(ws)].slice(0, 8)); }
    return ITEM[type](row);
  }
  function buildDraft(cid, covers, counts){
    const d = {v:1, book:BOOK(cid), parts:[]};
    /* parts that come from the bank of new sentences first, so each question is used only once */
    ['read','kwt','wf','task','err','hu','gap'].forEach(type=>{
      const n = +counts[type] || 0; if (!n) return;
      let pool = candidates(type, cid, covers, d);
      if (EXAM[d.book] && (type==='task' || type==='read')) pool = pool.sort((a, b)=>a.id.localeCompare(b.id, 'en', {numeric:true})).slice(0, n);   /* the first unused one; ↻ gives another */
      else if (type==='task'){ const top = Math.max(...pool.map(r=>r.module), 0); pool = pool.filter(r=>r.module===top); }   /* the latest module's task */
      if (type==='gap') { const core = pool.filter(i=>i.pool!=='b1'); pool = spread(core, n).concat(spread(pool.filter(i=>i.pool==='b1'), n)).slice(0, n); }
      else pool = spread(pool, n);
      const pt = partOf(type, d.book);
      d.parts.push({type, title:pt.title, instr:pt.instr, items:pool.map(r=>make(type, r, cid, covers))});
    });
    d.parts.sort((a, b)=>ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    d.parts = d.parts.filter(p=>p.items.length);
    return d;
  }

  /* ---------- the window ---------- */
  function overlay(){
    let o = $('mMonthly');
    if (!o){
      o = document.createElement('div'); o.className = 'overlay'; o.id = 'mMonthly'; o.hidden = true;
      o.innerHTML = `<div class="modal wide mt" role="dialog" aria-modal="true" aria-labelledby="mMonthlyTitle">
        <div class="modal-head"><h3 id="mMonthlyTitle">Monthly test</h3><button type="button" class="btn-icon" data-mm="close" aria-label="Close">✕</button></div>
        <div id="mMonthlyBody"></div></div>`;
      document.body.appendChild(o);
    }
    return o;
  }
  function show(title, html){ const o = overlay(); $('mMonthlyTitle').textContent = title; $('mMonthlyBody').innerHTML = html; o.hidden = false; }
  function close(){
    if (M.view==='edit' && M.dirty && !confirm('Close without saving the changes to the draft?')) return;
    const o = $('mMonthly'); if (o) o.hidden = true; M.view = null; M.draft = null; M.dirty = false;
  }

  /* ---------- new monthly test: date, lessons, how many items ---------- */
  async function openNew(cid){
    const book = BOOK(cid); if (!book) return;
    M.view = 'new'; M.cid = cid; M.testId = null; M.dirty = false;
    show('New monthly test', '<p class="hint">Loading the question banks…</p>');
    await ready(book);
    const date = addDays(today(), 7);
    const covers = PT().plannerCovers(cid, date, book, 'monthly');
    M.form = {date, title:`Monthly test ${monthlyOf(cid).length + 1}`, covers, fromPlanner:covers.length > 0,
              counts:Object.fromEntries(partsFor(book).map(k=>[k, partOf(k, book).n]))};
    renderNew();
  }
  function chipsHTML(cid, covers, attr){
    const book = BOOK(cid), lessons = [...new Set((S().bank[book]||[]).map(i=>i.lesson))].sort(PT().lessonSort);
    const mtested = PT().testedLessons(cid, M.testId, 'monthly'), mods = new Map();
    lessons.forEach(l=>{ const m = PT().modOf(l, book); if (!mods.has(m)) mods.set(m, []); mods.get(m).push(l); });
    return [...mods.entries()].map(([m, ls])=>`<div class="pt-mod"><b>${PT().MOD_LABEL[book] || 'Module'} ${m}</b> ${ls.map(l=>{ const on = covers.includes(l), was = mtested.get(l);
      return `<label class="pt-les ${on?'on':''} ${was?'was':''}" title="${esc(lessonTitle(book, l))}${was ? ' – in the monthly test of ' + esc(fmtDate(was)) : ''}"><input type="checkbox" ${attr}="${esc(l)}" ${on?'checked':''}> ${esc(l)}${was ? ' <small>✓</small>' : ''}</label>`; }).join('')}</div>`).join('');
  }
  function renderNew(){
    const f = M.form, cid = M.cid, book = BOOK(cid);
    const warn = M.mbankErr[book] ? `<p class="warn" style="margin:0 0 8px">Key-word transformations, word formation and writing tasks need <b>${EXAM[book] ? 'hub-c1-10k-monthly.sql' : 'hub-monthly-tests.sql'}</b> – run it once in Supabase, then reload. (${esc(M.mbankErr[book])})</p>` : '';
    show('New monthly test', `<div class="pt"><p class="pr-sub">${esc(clsOf(cid).title)} · ${esc(PT().BOOK_TITLE[book])} · marked by you · Kréta weight 300%</p>${warn}
      <div class="pt-row"><label>Date <input type="date" id="mmDate" value="${esc(f.date)}"></label>
        <label class="pt-grow">Title <input id="mmTitle" value="${esc(f.title)}"></label></div>
      <p class="hint" style="margin:8px 0 4px">Lessons since the last monthly test that are <b>closed in your planner</b> (the lessons of the day before the test are left out).${f.fromPlanner ? ' <b>Ticked from your planner.</b>' : ' Nothing closed in the planner yet – tick the lessons by hand.'} ✓ = in an earlier monthly test.</p>
      ${chipsHTML(cid, f.covers, 'data-mm-les')}
      <p class="hint" style="margin:10px 0 4px">How many items per part (0 = leave the part out):</p>
      <div class="mt-counts">${partsFor(book).map(k=>`<label>${esc(PARTS[k].title)} <small>${k==='task' && EXAM[book] ? 16 : PARTS[k].pts} p${k==='task' || k==='read' ? '' : ' each'}</small><input type="number" min="0" max="${k==='task' || k==='read' ? 1 : 15}" data-mm-n="${k}" value="${f.counts[k]}"></label>`).join('')}</div>
      <div class="pt-row" style="margin-top:12px"><button type="button" class="btn btn-primary" data-mm="build" ${f.covers.length?'':'disabled'}>Make the draft</button>
        <button type="button" class="btn btn-outline" data-mm="close">Cancel</button></div></div>`);
  }

  /* ---------- the draft editor ---------- */
  async function openEdit(id){
    const t = testOf(id); if (!t) return;
    M.view = 'edit'; M.cid = t.class_id; M.testId = id; M.dirty = false;
    M.draft = JSON.parse(JSON.stringify(t.draft || {v:1, parts:[]}));
    M.meta = {title:t.title, date:t.test_date, covers:(t.covers||[]).slice(), status:t.status};
    show('Monthly test – draft', '<p class="hint">Loading…</p>');
    await ready(BOOK(t.class_id));
    renderEdit();
  }
  const qLines = it => String(it.b || '').split('\n').map(x=>x.trim()).filter(Boolean);   /* read: one question per line */
  function fillGapHTML(it, type){
    const ans = `<u>${esc((it.acc||[])[0] || '?')}</u>`;
    if (type==='kwt') return `${esc(it.a)} <b class="mt-kw">${esc(it.k)}</b> → ${esc(it.b).replace('___', ans)}`;
    if (type==='err') return esc(it.a);
    if (type==='read') return `<ol>${qLines(it).map((x, i)=>`<li>${esc(x)} <u>${esc((it.acc||[])[i] || '?')}</u></li>`).join('')}</ol>`;
    return esc(it.a).replace('___', ans) + (type==='wf' ? ` <b class="mt-kw">${esc(it.k)}</b>` : type==='hu' ? ` <i>(${esc(it.k)})</i>` : '');
  }
  function itemEditHTML(p, pi, it, ii){
    const f = (k, ph, v = it[k]) => `<input class="mt-in" data-me="${k}" data-p="${pi}" data-i="${ii}" value="${esc(v ?? '')}" placeholder="${esc(ph)}">`;
    const t = p.type;
    const fields = t==='kwt' ? `${f('a', 'First sentence')}<div class="mt-two">${f('k', 'KEY WORD')}${f('b', 'Second sentence with ___')}</div>`
      : t==='wf' ? `<div class="mt-two">${f('a', 'Sentence with ___')}${f('k', 'ROOT WORD')}</div>`
      : t==='gap' ? `<div class="mt-two">${f('a', 'Sentence with ___')}${f('k', 'first letter')}</div>`
      : t==='hu' ? `<div class="mt-two">${f('a', 'Sentence with ___')}${f('k', 'Hungarian')}</div>`
      : t==='err' ? f('a', 'Sentence with one mistake')
      : t==='read' ? [['a','The text (first line = title)',12],['b','Questions – one per line',8],['accl','Answers – one per line, accepted answers separated by /',8]].map(([k, ph, rows])=>`<label class="hint">${ph}<textarea class="mt-in" rows="${rows}" data-me="${k}" data-p="${pi}" data-i="${ii}">${esc(k==='accl' ? (it.acc||[]).join('\n') : it[k])}</textarea></label>`).join('')
      : `<textarea class="mt-in" rows="3" data-me="a" data-p="${pi}" data-i="${ii}">${esc(it.a)}</textarea>${f('words', 'words, separated by commas', (it.words||[]).join(', '))}`;
    return `<li class="mt-it"><div class="mt-q">${fields}
        ${t==='task' || t==='read' ? '' : `<label class="mt-acc">✔ Accept <input class="mt-in" data-me="acc" data-p="${pi}" data-i="${ii}" value="${esc(accText(it.acc))}" placeholder="answer / another answer"></label>`}
        <label class="mt-acc">Mark-scheme note <input class="mt-in" data-me="note" data-p="${pi}" data-i="${ii}" value="${esc(it.note||'')}"></label>
        ${t==='task' || t==='read' ? '' : `<small class="mt-prev">${fillGapHTML(it, t)}</small>`}</div>
      <div class="mt-side"><label class="mt-pts"><input type="number" min="0.5" step="0.5" data-me="pts" data-p="${pi}" data-i="${ii}" value="${esc(it.pts)}"> p</label>
        <small class="pr-dim">${esc(it.lesson||'')}</small>
        <span><button type="button" class="btn-icon" data-mm="swap" data-p="${pi}" data-i="${ii}" title="Another item for this part" aria-label="Swap item">↻</button>
        <button type="button" class="btn-icon del" data-mm="idel" data-p="${pi}" data-i="${ii}" title="Remove" aria-label="Remove item">✕</button></span></div></li>`;
  }
  function renderEdit(){
    const d = M.draft, m = M.meta, cid = M.cid, book = BOOK(cid), max = sumPts(d);
    const missing = partsFor(book).filter(k=>!d.parts.some(p=>p.type===k));
    show('Monthly test – draft', `<div class="pt pr mt-ed">
      <p class="pr-sub">${esc(clsOf(cid).title)} · ${esc(PT().BOOK_TITLE[book])} · lessons ${esc(m.covers.join(', ') || '–')} · Kréta weight 300%</p>
      <div class="pt-row"><label>Date <input type="date" id="mmEDate" value="${esc(m.date)}"></label>
        <label class="pt-grow">Title <input id="mmETitle" value="${esc(m.title)}"></label>
        <span class="mt-total">Total: <b id="mmTotal">${fmtPts(max)}</b> points</span></div>
      <p class="hint" style="margin:6px 0">Edit anything – the sentences, the accepted answers (separate them with “/”) and the points. ↻ gives another item from the same lessons. The students see the scope on the class page from ${esc(fmtDate(addDays(m.date, -7)))}.</p>
      ${d.parts.map((p, pi)=>`<section class="mt-part"><div class="mt-ph"><b>${pi+1}.</b>
          <input class="mt-in mt-title" data-mp="title" data-p="${pi}" value="${esc(p.title)}">
          <span class="mt-pp"><b data-mm-tot="${pi}">${fmtPts(partPts(p))}</b> p</span>
          <button type="button" class="btn-icon" data-mm="pup" data-p="${pi}" title="Move part up" aria-label="Move part up" ${pi?'':'disabled'}>▲</button>
          <button type="button" class="btn-icon del" data-mm="pdel" data-p="${pi}" title="Remove this part" aria-label="Remove part">✕</button></div>
        <textarea class="mt-in mt-instr" rows="2" data-mp="instr" data-p="${pi}">${esc(p.instr)}</textarea>
        <ol class="mt-items">${p.items.map((it, ii)=>itemEditHTML(p, pi, it, ii)).join('')}</ol>
        <div class="pt-row"><button type="button" class="btn btn-outline btn-sm" data-mm="iadd" data-p="${pi}">+ Item from the bank</button>
          <button type="button" class="btn btn-outline btn-sm" data-mm="iblank" data-p="${pi}">+ Empty item</button></div></section>`).join('')}
      ${missing.length ? `<div class="pt-row"><span class="hint">Add a part:</span>${missing.map(k=>`<button type="button" class="btn btn-outline btn-sm" data-mm="padd" data-k="${k}">+ ${esc(PARTS[k].title)}</button>`).join('')}</div>` : ''}
      <div class="pr-row pr-foot">
        <button type="button" class="btn btn-primary" data-mm="save">${M.testId ? 'Save' : 'Save the draft'}</button>
        <button type="button" class="btn btn-outline" data-mm="save-ready" title="Marks it as ready to print">Save – ready to print</button>
        <button type="button" class="btn btn-outline" data-mm="close">Close</button></div></div>`);
  }
  function syncHead(){ const a = $('mmETitle'), b = $('mmEDate'); if (a) M.meta.title = a.value; if (b && b.value) M.meta.date = b.value; }
  function upd(pi){ const p = M.draft.parts[pi], el = document.querySelector(`[data-mm-tot="${pi}"]`); if (el && p) el.textContent = fmtPts(partPts(p));
    const tt = $('mmTotal'); if (tt) tt.textContent = fmtPts(sumPts(M.draft)); }
  function swapItem(pi, ii, add){
    const p = M.draft.parts[pi]; if (!p) return;
    const pool = candidates(p.type, M.cid, M.meta.covers, M.draft);
    if (!pool.length){ toast('Nothing else left for this part in these lessons'); return; }
    const it = make(p.type, rnd(pool), M.cid, M.meta.covers);
    if (add) p.items.push(it); else p.items[ii] = it;
    M.dirty = true; renderEdit();
  }
  async function saveDraft(status){
    syncHead();
    const d = M.draft, m = M.meta, max = sumPts(d);
    if (!d.parts.length || !max){ toast('The test is empty'); return; }
    const rd = d.parts.filter(p=>p.type==='read').flatMap(p=>p.items).find(it=>!String(it.a||'').trim() || !qLines(it).length || qLines(it).length!==(it.acc||[]).length);
    if (rd){ toast(`Reading: ${qLines(rd).length} questions but ${(rd.acc||[]).length} answers – one line each`); return; }
    const bad = d.parts.flatMap(p=>p.items.map((it, i)=>({p, it, i}))).find(x=>x.p.type!=='task' && x.p.type!=='read' && (!String(x.it.a||'').trim() || !(x.it.acc||[]).length || (x.p.type!=='err' && !/___/.test(x.p.type==='kwt' ? x.it.b : x.it.a))));
    if (bad){ toast(`${bad.p.title}, item ${bad.i+1}: ${!(bad.it.acc||[]).length ? 'add the accepted answer(s)' : 'the sentence needs a gap ___'}`); return; }
    const qids = [...new Set(d.parts.flatMap(p=>p.items.map(i=>i.src)).filter(x=>x && !/-(k|w|t|r)\d+$/.test(x)))];
    const row = {title:(m.title||'').trim() || 'Monthly test', test_date:m.date, covers:m.covers.slice().sort(PT().lessonSort), draft:d, max_points:max, qids, weight:300,
                 status: status || (m.status==='ready' ? 'ready' : 'draft')};
    let saved;
    try {
      if (M.testId) saved = await q(sb.from('hub_paper_tests').update(row).eq('id', M.testId).select().single(), 'Could not save the test');
      else { row.id = newId(); row.class_id = M.cid; row.kind = 'monthly'; saved = await q(sb.from('hub_paper_tests').insert(row).select().single(), 'Could not save the test'); }
    } catch(e){ return; }
    const list = S().tests, i = list.findIndex(t=>t.id===(saved||row).id);
    if (i >= 0) list[i] = {...list[i], ...(saved || row)}; else list.push(saved || row);
    M.testId = (saved||row).id; M.meta.status = row.status; M.dirty = false;
    toast(row.status==='ready' ? `${row.title} saved – ready to print (${fmtPts(max)} points)` : `Draft saved (${fmtPts(max)} points)`);
    syncPage(M.cid); PT().rerender(); renderEdit();
  }
  function syncPage(cid){ try { const c = AKG_CLASSES.find(x=>x.id===cid); if (c && typeof cpSync==='function') cpSync(c); } catch(e){} }

  /* ---------- printing ---------- */
  const P_CSS = `
  @page { size: A4; margin: 12mm 13mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #000; font-size: 10.5pt; line-height: 1.35; }
  .paper { page-break-after: always; break-after: page; }
  .hd { display: flex; justify-content: space-between; gap: 6mm; border-bottom: 0.4mm solid #000; padding-bottom: 2mm; margin-bottom: 3mm; }
  .hd h1 { font-size: 14pt; margin: 0 0 1mm; }
  .hd p { margin: 0; font-size: 9.5pt; }
  .hd .nm { font-size: 12pt; font-weight: bold; margin-top: 1mm; }
  .hd .nl { display: flex; align-items: flex-end; gap: 2.5mm; width: 105mm; height: 11mm; margin-top: 1mm; }
  .hd .nl i { flex: 1; border-bottom: 0.4mm solid #000; }
  .box { border: 0.4mm solid #000; padding: 1.5mm 3mm; font-size: 10pt; white-space: nowrap; text-align: right; }
  .box .v { font-size: 16pt; font-weight: bold; display: block; text-align: center; }
  h2 { font-size: 11.5pt; margin: 4mm 0 1mm; display: flex; justify-content: space-between; border-bottom: 0.2mm solid #000; }
  h2 small { font-weight: normal; }
  .ins { margin: 0 0 1.5mm; font-style: italic; font-size: 9.5pt; }
  ol { margin: 0; padding-left: 6mm; }
  li { margin-bottom: 2.2mm; break-inside: avoid; }
  .ln { display: inline-block; min-width: 38mm; border-bottom: 0.3mm solid #000; height: 4.5mm; vertical-align: bottom; }
  .ln.w { min-width: 70mm; }
  .kw { font-weight: bold; letter-spacing: .3mm; margin: .6mm 0; }
  .root { float: right; font-weight: bold; letter-spacing: .3mm; margin-left: 3mm; }
  .rt { border: 0.3mm solid #000; padding: 2mm 3mm; margin: 1.5mm 0 3mm; text-align: justify; } .rt h3 { margin: 0 0 1mm; font-size: 11.5pt; } .rt p { margin: 0 0 1.5mm; }
  .tk { white-space: pre-line; margin-bottom: 2mm; }
  .words { border: 0.3mm solid #000; padding: 1.5mm 3mm; margin: 1.5mm 0 2mm; }
  .rule { border-bottom: 0.2mm solid #777; height: 7mm; }
  .key u { text-decoration: none; border-bottom: 0.3mm solid #000; font-weight: bold; }
  .acc { display: block; font-size: 9.5pt; }
  .nt { display: block; font-size: 8.5pt; color: #333; }
  .nos { font-size: 8.5pt; color: #333; }
  table.g { border-collapse: collapse; margin: 2mm 0; } table.g td { border: 0.2mm solid #000; padding: 1mm 3mm; text-align: center; }
  `;
  function itemPaperHTML(type, it){
    const a = esc(it.a || '');
    if (type==='kwt') return `${a}<div class="kw">${esc(it.k)}</div>${esc(it.b||'').replace('___', '<span class="ln w"></span>')}`;
    if (type==='gap') return a.replace('___', `<b>${esc(it.k)}</b><span class="ln"></span>`);
    if (type==='wf') return `<span class="root">${esc(it.k)}</span>${a.replace('___', '<span class="ln"></span>')}`;
    if (type==='hu') return a.replace('___', `<span class="ln"></span> <i>(${esc(it.k)})</i>`);
    if (type==='err') return `${a}<br><span class="nos">Correct form:</span> <span class="ln w"></span>`;
    if (type==='read'){ const ls = String(it.a||'').split('\n').map(x=>x.trim()).filter(Boolean);
      return `<div class="rt"><h3>${esc(ls[0]||'')}</h3>${ls.slice(1).map(x=>`<p>${esc(x)}</p>`).join('')}</div><ol>${qLines(it).map(x=>`<li>${esc(x)}<br><span class="ln w" style="min-width:110mm"></span></li>`).join('')}</ol>`; }
    return `<div class="tk">${a}</div>${(it.words||[]).length ? `<div class="words"><b>Words:</b> ${it.words.map(esc).join(' · ')}</div>` : ''}${'<div class="rule"></div>'.repeat(+it.lines || 10)}`;
  }
  function paperHTML(t, v, student){
    const d = t.draft, max = sumPts(d);
    return `<section class="paper"><div class="hd"><div><h1>${esc(t.title)}</h1>
        <p>${esc(clsOf(t.class_id).title)} · ${esc(fmtDate(t.test_date))} · version ${v} · ${fmtPts(max)} points</p>
        ${student ? `<p class="nm">${esc(student.name)}</p>` : '<p class="nm nl">Name: <i></i></p>'}</div>
      <div class="box">Version<span class="v">${v}</span>Points: ____ / ${fmtPts(max)}<br>Grade: ____</div></div>
      ${d.parts.map((p, pi)=>{ const o = orderOf(t, pi, p.items.length, v);
        return `<h2><span>${pi+1}. ${esc(p.title)}</span><small>____ / ${fmtPts(partPts(p))} p</small></h2><p class="ins">${esc(p.instr)}</p>
          ${p.type==='task' || p.type==='read' ? o.map(k=>itemPaperHTML(p.type, p.items[k])).join('') : `<ol>${o.map(k=>`<li>${itemPaperHTML(p.type, p.items[k])}</li>`).join('')}</ol>`}`; }).join('')}
    </section>`;
  }
  function printPapers(id, sids, w){
    const t = testOf(id); if (!t || !t.draft){ if (w) w.close(); return; }
    const mem = members(t.class_id), list = sids ? mem.filter(s=>sids.includes(s.id)) : null;
    /* the class print has a blank name line (Barbara, 31 Dec 2026); only a make-up paper has the name on it */
    const n = list ? list.length : mem.length || PT().groupSize(t.class_id);
    const papers = list ? list.map(s=>paperHTML(t, versionFor(t.class_id, s.id), s)).join('') : Array.from({length:n}, (_, i)=>paperHTML(t, i % 2 ? 'B' : 'A', null)).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(t.title)}</title><style>${P_CSS}</style></head><body>${papers}</body></html>`;
    if (!PT().openPrint(html, w)) return;
    toast((t.status==='draft' ? 'This test is still marked as a draft. ' : '') + (list ? `${plural(n, 'make-up paper')} with the name on it.` : `${plural(n, 'paper')}, A and B in turn – students write their names. Two-sided is fine.`));
    if (!sids && !t.printed_at){ const now = new Date().toISOString(); t.printed_at = now; sb.from('hub_paper_tests').update({printed_at:now}).eq('id', t.id).then(()=>PT().rerender(), ()=>{}); }
  }
  function printScheme(id){
    const t = testOf(id); if (!t || !t.draft) return;
    const d = t.draft, max = sumPts(d);
    const posIn = (pi, n, v) => { const o = orderOf(t, pi, n, v), pos = []; o.forEach((k, i)=>pos[k] = i + 1); return pos; };
    const bands = [[2,51],[3,63],[4,76],[5,88]].map(([g, p])=>`<td>${g}<br>${fmtPts(minFor(p, max))}–</td>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Mark scheme – ${esc(t.title)}</title><style>${P_CSS}</style></head><body>
      <div class="hd"><div><h1>MARK SCHEME – ${esc(t.title)}</h1><p>TEACHER ONLY · ${esc(clsOf(t.class_id).title)} · ${esc(fmtDate(t.test_date))} · lessons ${esc((t.covers||[]).join(', '))}</p></div>
        <div class="box">Total<span class="v">${fmtPts(max)}</span>points</div></div>
      <table class="g"><tr><td>Grade<br>points</td><td>0<br>0–${fmtPts(minFor(51, max) - 0.5)}</td>${bands}</tr></table>
      <p class="nos">The % is rounded to a whole number first (AKG bands: 51% = 2, 63% = 3, 76% = 4, 88% = 5). Item numbers: A = version A, B = version B.</p>
      ${d.parts.map((p, pi)=>{ const pa = posIn(pi, p.items.length, 'A'), pb = posIn(pi, p.items.length, 'B');
        return `<h2><span>${pi+1}. ${esc(p.title)}</span><small>${fmtPts(partPts(p))} p</small></h2>
        <ol class="key">${p.items.map((it, k)=>`<li value="${pa[k]}"><span class="nos">A${pa[k]} · B${pb[k]} · ${fmtPts(+it.pts)} p</span><br>
          ${p.type==='task' ? `<span class="tk" style="display:block">${esc(it.a)}</span>${(it.words||[]).length ? `<b>Words:</b> ${it.words.map(esc).join(' · ')}` : ''}` : fillGapHTML(it, p.type)}
          ${p.type==='task' || p.type==='read' ? '' : `<span class="acc">✔ ${esc(accText(it.acc))}</span>`}${it.note ? `<span class="nt">${esc(it.note)}</span>` : ''}</li>`).join('')}</ol>`; }).join('')}
      </body></html>`;
    PT().openPrint(html);
  }

  /* ---------- points, grades, Kréta ---------- */
  async function openPoints(id){
    const t = testOf(id); if (!t) return;
    M.view = 'points'; M.cid = t.class_id; M.testId = id; M.kreta = false;
    show('Monthly test – points', '<p class="hint">Loading…</p>');
    try { const r = await sb.from('hub_paper_results').select('*').eq('test_id', id); M.rows = r.error ? [] : (r.data || []); if (r.error) toast('Could not load the results: ' + r.error.message); }
    catch(e){ M.rows = []; }
    renderPoints();
  }
  function pointsInput(t, sid, val){
    return `<input type="number" class="mt-pin" min="0" max="${esc(t.max_points)}" step="0.5" inputmode="decimal" data-mm-pts="${esc(sid)}" value="${val==null ? '' : esc(val)}" aria-label="Points"> <small class="pr-dim">/ ${fmtPts(+t.max_points)}</small>`;
  }
  function renderPoints(){
    if (M.view!=='points') return;
    const t = testOf(M.testId); if (!t) return;
    const mem = members(t.class_id), rowOf = new Map(M.rows.map(r=>[r.student_id, r]));
    const missing = mem.filter(s=>!rowOf.has(s.id)), written = M.rows;
    const avg = written.length ? Math.round(written.reduce((a, r)=>a + (r.percent||0), 0) / written.length) : null;
    const dist = [5,4,3,2,0].map(g=>[g, written.filter(r=>r.grade===g).length]).filter(([, k])=>k).map(([g, k])=>`${g}: ${k}`).join(' · ');
    let h = `<div class="pr"><p class="pr-sub"><b>${esc(t.title)}</b> · ${esc(clsOf(t.class_id).title)} · ${esc(fmtDate(t.test_date))} · ${fmtPts(+t.max_points)} points · weight ${t.weight||300}%</p>
      <p class="pr-sum"><b>${written.length} of ${mem.length}</b> marked${avg!==null ? ` · average <b>${avg}%</b>` : ''}${dist ? ` · grades ${dist}` : ''}</p>
      <p class="hint" style="margin:0 0 6px">Type each student's points – it saves when you leave the box (Enter or Tab). The % and the AKG grade are worked out by the hub. Empty the box to move a student back to “Not written yet”.</p>
      <div class="pr-row"><button type="button" class="btn btn-outline" data-mm="kreta">📋 Kréta list</button>
        <button type="button" class="btn btn-outline" data-mm="scheme" data-id="${esc(t.id)}">🗝 Mark scheme</button></div>`;
    if (M.kreta){
      h += `<div class="pr-box pr-kreta"><div class="pr-row" style="justify-content:space-between"><b>For Kréta – ${esc(t.title)} · ${esc(fmtDate(t.test_date))} · weight ${t.weight||300}%</b>
          <button type="button" class="btn btn-outline btn-sm" data-mm="kreta-copy">Copy</button></div>
        <p class="hint" style="margin:4px 0 6px">Same order as your class list. Empty = not written yet (no grade, never 0).</p>
        <table>${mem.map(s=>{ const r = rowOf.get(s.id); return `<tr><td>${esc(s.name)}</td><td class="pr-kg">${r && r.grade!=null ? r.grade : '<span class="pr-dim">–</span>'}</td></tr>`; }).join('')}</table></div>`;
    }
    if (missing.length){
      h += `<div class="pr-box pr-missing"><div class="pr-row" style="justify-content:space-between"><b>Not written yet (${missing.length})</b>
          ${missing.length > 1 ? `<button type="button" class="btn btn-outline btn-sm" data-mm="makeup-all">🖨 All make-up papers</button>` : ''}</div>
        ${missing.map(s=>`<div class="pr-mrow"><span>${esc(s.name)} <small class="pr-dim">version ${versionFor(t.class_id, s.id)}</small></span>
          <button type="button" class="btn btn-outline btn-sm" data-mm="makeup" data-s="${esc(s.id)}" title="A named paper for this student">🖨 Make-up paper</button>
          <span>${pointsInput(t, s.id, null)}</span></div>`).join('')}
        <p class="hint" style="margin:6px 0 0">When the student has written it, type the points here – they move into the list below.</p></div>`;
    }
    const listed = [...mem.filter(s=>rowOf.has(s.id)).map(s=>({s, r:rowOf.get(s.id)})),
                    ...written.filter(r=>!mem.some(s=>s.id===r.student_id)).map(r=>({s:{id:r.student_id, name:r.student_name}, r}))];
    h += listed.length ? `<div class="pr-table">${listed.map(({s, r})=>`<div class="pr-r mt-r"><span class="pr-n">${esc(s.name || r.student_name)}</span>
        <span class="pr-dim">${esc(r.version||'')}</span><span>${pointsInput(t, s.id, r.points)}</span>
        <span>${r.percent ?? '–'}%</span><span class="pr-grade g${r.grade}">${r.grade ?? '–'}</span></div>`).join('')}</div>`
      : `<p class="band-empty">No points yet.</p>`;
    show('Monthly test – points', h + '</div>');
  }
  async function savePoints(sid, raw){
    const t = testOf(M.testId); if (!t) return;
    const cur = M.rows.find(r=>r.student_id===sid), v = String(raw).trim().replace(',', '.');
    if (v===''){ if (!cur) return;
      try { await q(sb.from('hub_paper_results').delete().eq('test_id', t.id).eq('student_id', sid), 'Could not delete'); } catch(e){ return; }
      M.rows = M.rows.filter(r=>r.student_id!==sid); patch(t.id, sid, null); renderPoints(); return; }
    const p = +v;
    if (!isFinite(p) || p < 0){ toast('Type a number of points'); return; }
    if (p > +t.max_points){ toast(`The test has ${fmtPts(+t.max_points)} points`); return; }
    if (cur && +cur.points===p) return;
    const name = (members(t.class_id).find(s=>s.id===sid) || {}).name || (cur && cur.student_name) || '';
    const row = {test_id:t.id, student_id:sid, student_name:name, version:cur ? cur.version : null, points:p, source:'hand', confirmed:true, answers:[], flags:{}};
    let saved;
    try { saved = await q(sb.from('hub_paper_results').upsert(row, {onConflict:'test_id,student_id'}).select().single(), 'Could not save the points'); } catch(e){ return; }
    saved = saved || {...row, percent:Math.round(p*100/t.max_points), grade:grade(p*100/t.max_points)};
    const i = M.rows.findIndex(r=>r.student_id===sid); if (i >= 0) M.rows[i] = saved; else M.rows.push(saved);
    patch(t.id, sid, saved);
    const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.mmPts : null;
    renderPoints();
    if (focus){ const el = document.querySelector(`[data-mm-pts="${CSS.escape(focus)}"]`); if (el) el.focus(); }
  }
  function patch(tid, sid, row){
    const list = S().results, i = list.findIndex(r=>r.test_id===tid && r.student_id===sid);
    if (!row){ if (i >= 0) list.splice(i, 1); }
    else { const s = {test_id:tid, student_id:sid, correct:null, total:null, percent:row.percent, grade:row.grade, confirmed:true, flags:{}};
      if (i >= 0) list[i] = s; else list.push(s); }
    PT().rerender();
  }
  function copyKreta(){
    const t = testOf(M.testId); if (!t) return;
    const rowOf = new Map(M.rows.map(r=>[r.student_id, r]));
    copyText(`${t.title} (${fmtDate(t.test_date)}) – weight ${t.weight||300}%\n` + members(t.class_id).map(s=>{ const r = rowOf.get(s.id); return `${s.name}\t${r && r.grade!=null ? r.grade : ''}`; }).join('\n'), 'Kréta list copied');
  }
  async function del(id){
    const t = testOf(id); if (!t) return;
    const n = S().results.filter(r=>r.test_id===id).length;
    if (!confirm(`Delete “${t.title}” (${fmtDate(t.test_date)})${n ? ` and the points of ${plural(n, 'student')}` : ''}?`)) return;
    try { await q(sb.from('hub_paper_tests').delete().eq('id', id), 'Could not delete the test'); } catch(e){ return; }
    S().tests = S().tests.filter(x=>x.id!==id); S().results = S().results.filter(r=>r.test_id!==id);
    syncPage(t.class_id); PT().rerender();
  }

  /* ---------- the section in the class hub ---------- */
  function sectionHTML(c){
    const book = BOOK(c.id); if (!book || !PT() || S().ready!==true) return '';
    const rows = monthlyOf(c.id).sort((a, b)=>String(b.test_date).localeCompare(String(a.test_date)));
    const row = t => { const res = S().results.filter(r=>r.test_id===t.id), n = members(c.id).length;
      const avg = res.length ? Math.round(res.reduce((a, r)=>a + (r.percent||0), 0) / res.length) : null;
      return `<div class="ct-row"><span class="ct-date">${esc(fmtDate(t.test_date))}</span>
        <span class="ct-title"><b>${esc(t.title)}</b> ${t.status==='draft' ? '<span class="mt-st">draft</span>' : ''}<small>${fmtPts(+t.max_points || 0)} points · ${esc((t.covers||[]).join(', ') || '–')}
          · ${res.length ? `${res.length} of ${n} marked${avg!==null ? ' · average ' + avg + '%' : ''}` : (t.printed_at ? 'printed' : 'not printed yet')}</small></span>
        <button type="button" class="btn btn-outline btn-sm" data-mm="edit" data-id="${esc(t.id)}">✏️ Draft</button>
        <button type="button" class="btn ${t.status==='ready' && !res.length ? 'btn-primary' : 'btn-outline'} btn-sm" data-mm="print" data-id="${esc(t.id)}" title="One paper per student, versions A and B in turn; students write their names on it">🖨 Print papers</button>
        <button type="button" class="btn btn-outline btn-sm" data-mm="scheme" data-id="${esc(t.id)}" title="All accepted answers, points, grade bands">🗝 Mark scheme</button>
        <button type="button" class="btn ${t.printed_at ? 'btn-primary' : 'btn-outline'} btn-sm" data-mm="points" data-id="${esc(t.id)}" title="Type in the points – % and grade, Kréta list">📊 Points</button>
        <button type="button" class="btn-icon del" data-mm="del" data-id="${esc(t.id)}" aria-label="Delete this test" title="Delete">${typeof icon==='function' ? icon('trash') : '✕'}</button></div>`; };
    return `<section class="coursebook ct pt"><div class="cb-head"><h3>📅 Monthly tests – ${esc(c.title)}</h3>
        <button type="button" class="btn btn-sm" data-mm="new" data-c="${esc(c.id)}">${typeof icon==='function' ? icon('plus') : '+'}New monthly test</button></div>
      <p class="hint" style="margin:0 0 10px">${EXAM[book] ? EXAM[book].hint : '30–45 minutes, marked by you, Kréta weight 300%. The hub makes a draft from the lessons since the last monthly test – key-word transformations, gap-fill, word formation, Hungarian → English, error correction and a short writing task, each with a mark scheme. The scope appears on the class page a week before.'}</p>
      ${rows.length ? `<div class="ct-list">${rows.map(row).join('')}</div>` : '<p class="band-empty">No monthly tests yet.</p>'}</section>`;
  }

  /* ---------- scope on the students' class page (from a week before) ---------- */
  const codeOf = l => /^c\d+-/.test(l) ? '' : l;   /* c10-4 means nothing to the students – the title is enough */
  function scopeFor(cid){
    const keep = () => { try { const cp = (data.classPages||[]).find(x=>x.class_id===cid); return cp && cp.payload ? cp.payload.exams || [] : []; } catch(e){ return []; } };
    const book = BOOK(cid); if (!book) return [];
    if (!PT() || S().ready!==true) return keep();
    const tests = monthlyOf(cid).filter(t=>t.test_date >= today()).sort((a, b)=>a.test_date.localeCompare(b.test_date));
    if (!tests.length) return [];
    if (!(window.EXTRA && window.EXTRA[book] && window.EXTRA[book].modules.length) || !S().bank[book]){
      Promise.all([loadExtra(book), PT().loadBank(book)]).then(()=>syncPage(cid)); return keep(); }
    return tests.map(t=>{ const cov = (t.covers||[]).slice().sort(PT().lessonSort);
      const gram = [...new Set((S().bank[book]||[]).filter(i=>i.skill==='grammar' && cov.includes(i.lesson)).map(i=>String(i.topic||'').replace(/\s*\(.*\)\s*$/, '').trim()).filter(Boolean))];
      return {t:t.title, d:t.test_date, from:addDays(t.test_date, -7), lessons:cov.map(l=>({c:codeOf(l), t:lessonTitle(book, l)})), grammar:gram,
              parts:(t.draft && t.draft.parts || []).map(p=>p.title), pts:+t.max_points || null}; });
  }
  /* the coming weekly test on the students' class page: date + lessons (saved test, or the lessons closed so far) */
  function weeklyFor(cid){
    const keep = () => { try { const cp = (data.classPages||[]).find(x=>x.class_id===cid); return cp && cp.payload ? cp.payload.weekly || null : null; } catch(e){ return null; } };
    const book = BOOK(cid); if (!book || typeof TM==='undefined' || !TM) return keep();
    const g = TM.groups.find(x=>x.cls===cid); if (!g) return null;
    if (!PT() || S().ready!==true) return keep();
    const t0 = today(); let d = weeklyDateOf(g, t0);
    if (!d || d < t0) d = weeklyDateOf(g, addDays(tmMonday(t0), 7));
    if (!d) return null;
    if (monthlyOf(cid).some(t=>t.test_date===d)) return null;
    const saved = S().tests.find(x=>x.class_id===cid && x.kind==='weekly' && x.test_date===d);
    if (!saved && !S().bank[book]){ PT().loadBank(book).then(()=>syncPage(cid)); return keep(); }
    const cov = (saved ? (saved.covers||[]) : PT().plannerCovers(cid, d, book)).slice().sort(PT().lessonSort);
    if (!(window.EXTRA && window.EXTRA[book] && window.EXTRA[book].modules.length)){ loadExtra(book).then(()=>syncPage(cid)); return keep(); }
    return {d, final:!!saved, lessons:cov.map(l=>({c:codeOf(l), t:lessonTitle(book, l)}))};
  }
  function weeklyHTML(d){
    const w = d.weekly; if (!w || !w.d || w.d < today()) return '';
    return `<section class="cp-sec cp-exam"><h3>📝 Weekly test – ${esc(fmtDate(w.d))}</h3>
      <p class="hint" style="margin:0 0 6px">10 multiple-choice questions, 10 minutes. ${w.final ? 'It covers these lessons:' : (w.lessons||[]).length ? 'So far it covers these lessons – this week’s lessons are added as we go (not the lesson the day before the test):' : 'It covers the lessons of this week, except the lesson the day before.'}</p>
      ${(w.lessons||[]).length ? `<ul>${w.lessons.map(l=>`<li><b>${esc(l.c)}</b> ${esc(l.t||'')}</li>`).join('')}</ul>` : ''}</section>`;
  }
  function examsHTML(d){
    const now = today(), list = (d.exams||[]).filter(x=>x.from <= now && x.d >= now);
    if (!list.length) return '';
    return list.map(x=>`<section class="cp-sec cp-exam"><h3>📅 ${esc(x.t)} – ${esc(fmtDate(x.d))}</h3>
      <p class="hint" style="margin:0 0 6px">What it covers – revise the words of these lessons on the vocabulary &amp; grammar page and in the Extra Practice app.</p>
      <ul>${(x.lessons||[]).map(l=>`<li><b>${esc(l.c)}</b> ${esc(l.t||'')}</li>`).join('')}</ul>
      ${(x.grammar||[]).length ? `<p><b>Grammar:</b> ${x.grammar.map(esc).join(' · ')}</p>` : ''}
      ${(x.parts||[]).length ? `<p><b>Tasks:</b> ${x.parts.map(esc).join(' · ')}${x.pts ? ` (${fmtPts(x.pts)} points)` : ''}</p>` : ''}</section>`).join('');
  }

  /* ---------- the lesson planner: test days ---------- */
  const isTestGroup = g => !!(g && g.cls && PT() && PT().BOOK[g.cls]);
  /* the weekly test day of a group in the week of iso: its last lesson that week on or before its test day (default Friday) */
  function weeklyDateOf(g, iso, ignoreSkip){
    const mon = tmMonday(iso), fri = tmAddDays(mon, 4), td = +g.testDay || 5;
    if (!ignoreSkip && (tmS(g.id).noTest || []).includes(mon)) return null;
    const ds = tmSessions(g).map(s=>s.date).filter(d=>d >= mon && d <= fri && tmDayOf(d) <= td);
    return ds.length ? ds[ds.length - 1] : null;
  }
  function plannerStrip(g, row){
    if (!isTestGroup(g) || !row.ses || /#/.test(row.ses.key || '')) return '';
    if (S().ready===null){ PT().load(); return ''; }
    if (S().ready!==true) return '';
    const cid = g.cls, book = BOOK(cid), d = row.ses.date, out = [];
    const mon = monthlyOf(cid).find(t=>t.test_date===d);
    if (mon){ const res = S().results.filter(r=>r.test_id===mon.id).length;
      out.push(`<div class="tm-test mon"><span><b>📝 Monthly test (45 min)</b><small>${esc(mon.title)} · ${fmtPts(+mon.max_points||0)} points${mon.status==='draft' ? ' · <b>still a draft</b>' : ''}${res ? ` · ${res} marked` : mon.printed_at ? ' · printed' : ''}</small></span>
        <span class="tm-tb"><button type="button" class="btn btn-outline btn-sm" data-mm="edit" data-id="${esc(mon.id)}">✏️ Draft</button>
        <button type="button" class="btn btn-sm" data-mm="print" data-id="${esc(mon.id)}">🖨 Print papers</button>
        <button type="button" class="btn btn-outline btn-sm" data-mm="points" data-id="${esc(mon.id)}">📊 Points</button></span></div>`);
    }
    const wd = weeklyDateOf(g, d, true);
    if (wd===d && !mon){
      const t = S().tests.find(x=>x.class_id===cid && x.kind==='weekly' && x.test_date===d);
      const skipped = (tmS(g.id).noTest || []).includes(tmMonday(d));
      if (t){ const res = PT().resultsOf(t.id).length;
        out.push(`<div class="tm-test"><span><b>📝 Weekly test (10 min)</b><small>${esc(t.title)} · ${esc((t.covers||[]).join(', '))}${(t.papers && t.papers.A || []).length < 10 ? ` · <b>only ${(t.papers && t.papers.A || []).length} questions</b>` : ''}${res ? ` · ${res} scanned` : t.printed_at ? ' · printed' : ' · not printed yet'}</small></span>
          <span class="tm-tb"><button type="button" class="btn ${t.printed_at ? 'btn-outline' : ''} btn-sm" data-pt="print" data-id="${esc(t.id)}">🖨 Print sheets</button>
          <button type="button" class="btn btn-outline btn-sm" data-pr="scan" data-id="${esc(t.id)}">👁️ Scan</button>
          <button type="button" class="btn btn-outline btn-sm" data-pr="results" data-id="${esc(t.id)}">📊 Results${PT().resultsOf(t.id).some(r=>!r.confirmed) ? ' ⚠' : ''}</button>
          ${res ? `<button type="button" class="btn btn-outline btn-sm" data-pr="kreta-open" data-id="${esc(t.id)}">📋 Kréta</button>` : `<button type="button" class="btn btn-outline btn-sm" data-pt="key" data-id="${esc(t.id)}" title="The questions with the answers">👀 Questions</button>`}
          <button type="button" class="btn btn-outline btn-sm" data-pt="solutions" data-id="${esc(t.id)}" title="To hand out after the test: the right answers marked in the questions">📄 Solutions</button></span></div>`);
      } else if (skipped){
        out.push(`<div class="tm-test off"><span><small>No weekly test this week.</small></span><span class="tm-tb"><button type="button" class="linkish" data-mt="unskip" data-g="${esc(g.id)}" data-d="${esc(d)}">undo</button></span></div>`);
      } else {
        let cov = '…';
        const nextTest = d >= today() && d <= addDays(today(), 7);   /* the coming test: show what it will cover */
        if (!nextTest) cov = d < today() ? 'not made' : 'from the lessons you close by then';
        else if (S().bank[book]){ const c = PT().plannerCovers(cid, d, book); cov = c.length ? 'will test ' + c.join(', ') : 'no lessons finished yet – ✓ Finish the lessons you teach'; }
        else PT().loadBank(book);
        out.push(`<div class="tm-test"><span><b>📝 Weekly test (10 min)</b><small>${esc(cov)} · not the lessons of the day before</small></span>
          <span class="tm-tb"><button type="button" class="btn btn-sm" data-mt="weekly" data-c="${esc(cid)}" data-d="${esc(d)}" title="Makes the test from the lessons closed in the planner, saves it and prints the sheets">🖨 Print sheets</button>
</span></div>`);
      }
    }
    return out.join('');
  }
  async function plannerWeekly(cid, d){
    const book = BOOK(cid); if (!S().bank[book]) await PT().loadBank(book);
    const cov = PT().plannerCovers(cid, d, book);
    if (!cov.length){ toast('No taught lessons to test yet – finish the lessons you have taught (✓ Finish) first'); return; }
    const w = window.open('', '_blank');
    if (w){ w.document.write('<p style="font:16px Arial;margin:40px">Making the test…</p>'); }
    await PT().autoWeekly(cid, d, w);
  }
  function plannerCheck(cid, d){
    const S0 = S(), book = BOOK(cid);
    try { akgClass = cid; clsTab = 'tests'; } catch(e){}
    S0.form = {cid, date:d, title:'', covers:S0.bank[book] ? PT().plannerCovers(cid, d, book) : [], fromPlanner:true, draft:null, auto:!S0.bank[book]};
    PT().loadBank(book);
    if (typeof go==='function'){ try { go('classes'); } catch(e){} }
    PT().rerender();
    setTimeout(()=>{ const el = document.querySelector('.pt-form'); if (el) el.scrollIntoView({block:'center', behavior:'smooth'}); else toast('Open the class hub → ' + clsOf(cid).title + ' → Weekly tests'); }, 150);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-mm],[data-mt]'); if (!b) return;
    const a = b.dataset.mm, id = b.dataset.id;
    if (b.dataset.mt){ const m = b.dataset.mt;
      if (m==='weekly') plannerWeekly(b.dataset.c, b.dataset.d);
      else if (m==='check') plannerCheck(b.dataset.c, b.dataset.d);
      else if (m==='skip' || m==='unskip'){ const st = tmS(b.dataset.g), wk = tmMonday(b.dataset.d); st.noTest = (st.noTest||[]).filter(x=>x!==wk); if (m==='skip') st.noTest.push(wk); tmSave(); renderPlanner(); }
      return; }
    if (a==='close') close();
    else if (a==='new') openNew(b.dataset.c || (typeof akgClass!=='undefined' ? akgClass : ''));
    else if (a==='build'){ const f = M.form; if (!f) return;
      M.draft = buildDraft(M.cid, f.covers, f.counts); M.meta = {title:f.title, date:f.date, covers:f.covers.slice(), status:'draft'};
      if (!M.draft.parts.length){ toast('Nothing to put in the test from these lessons'); return; }
      M.view = 'edit'; M.dirty = true; renderEdit(); }
    else if (a==='edit') openEdit(id);
    else if (a==='print'){ const w = window.open('', '_blank'); printPapers(id, null, w); }
    else if (a==='scheme') printScheme(id);
    else if (a==='points') openPoints(id);
    else if (a==='del') del(id);
    else if (a==='save') saveDraft();
    else if (a==='save-ready') saveDraft('ready');
    else if (a==='swap'){ syncHead(); swapItem(+b.dataset.p, +b.dataset.i); }
    else if (a==='iadd'){ syncHead(); swapItem(+b.dataset.p, 0, true); }
    else if (a==='iblank'){ syncHead(); const p = M.draft.parts[+b.dataset.p]; p.items.push({src:'', lesson:'', a:'', k:'', b:'', acc:[], pts:PARTS[p.type].pts, note:'', words:[]}); M.dirty = true; renderEdit(); }
    else if (a==='idel'){ syncHead(); M.draft.parts[+b.dataset.p].items.splice(+b.dataset.i, 1); M.dirty = true; renderEdit(); }
    else if (a==='pdel'){ syncHead(); const p = M.draft.parts[+b.dataset.p]; if (confirm(`Remove the part “${p.title}”?`)){ M.draft.parts.splice(+b.dataset.p, 1); M.dirty = true; renderEdit(); } }
    else if (a==='pup'){ syncHead(); const i = +b.dataset.p, P = M.draft.parts; [P[i-1], P[i]] = [P[i], P[i-1]]; M.dirty = true; renderEdit(); }
    else if (a==='padd'){ syncHead(); const k = b.dataset.k, pt = partOf(k, BOOK(M.cid)), items = PT().shuffle(candidates(k, M.cid, M.meta.covers, M.draft)).slice(0, pt.n || PARTS[k].n || 1).map(r=>make(k, r, M.cid, M.meta.covers));
      M.draft.parts.push({type:k, title:pt.title, instr:pt.instr, items}); M.draft.parts.sort((x, y)=>ORDER.indexOf(x.type) - ORDER.indexOf(y.type)); M.dirty = true; renderEdit();
      if (!items.length) toast('No items for this part in these lessons – add them by hand (+ Empty item)'); }
    else if (a==='makeup'){ const w = window.open('', '_blank'); printPapers(M.testId, [b.dataset.s], w); }
    else if (a==='makeup-all'){ const done = new Set(M.rows.map(r=>r.student_id)); const w = window.open('', '_blank');
      printPapers(M.testId, members(M.cid).filter(s=>!done.has(s.id)).map(s=>s.id), w); }
    else if (a==='kreta'){ M.kreta = !M.kreta; renderPoints(); }
    else if (a==='kreta-copy') copyKreta();
  });
  document.addEventListener('input', e=>{
    const t = e.target; if (!t.dataset || !M.draft) return;
    if (t.dataset.me){ const it = M.draft.parts[+t.dataset.p].items[+t.dataset.i], k = t.dataset.me;
      if (k==='acc') it.acc = accParse(t.value); else if (k==='accl') it.acc = t.value.split('\n').map(x=>x.trim()).filter(Boolean); else if (k==='words') it.words = t.value.split(',').map(x=>x.trim()).filter(Boolean);
      else if (k==='pts') it.pts = +t.value || 0; else it[k] = t.value;
      M.dirty = true; upd(+t.dataset.p);
      const pv = t.closest('.mt-it') && t.closest('.mt-it').querySelector('.mt-prev'); if (pv) pv.innerHTML = fillGapHTML(it, M.draft.parts[+t.dataset.p].type); }
    else if (t.dataset.mp){ M.draft.parts[+t.dataset.p][t.dataset.mp] = t.value; M.dirty = true; }
    else if (t.id==='mmETitle' || t.id==='mmEDate'){ M.dirty = true; }
  });
  document.addEventListener('change', e=>{
    const t = e.target; if (!t.dataset) return;
    if (t.dataset.mmPts!==undefined && M.view==='points') savePoints(t.dataset.mmPts, t.value);
    const f = M.form; if (!f || M.view!=='new') return;
    if (t.dataset.mmLes){ const l = t.dataset.mmLes; f.covers = t.checked ? [...new Set([...f.covers, l])] : f.covers.filter(x=>x!==l); f.fromPlanner = false; renderNew(); }
    else if (t.dataset.mmN){ f.counts[t.dataset.mmN] = Math.max(0, +t.value || 0); }
    else if (t.id==='mmTitle') f.title = t.value;
    else if (t.id==='mmDate'){ f.date = t.value || f.date;
      if (f.fromPlanner || !f.covers.length){ f.covers = PT().plannerCovers(M.cid, f.date, BOOK(M.cid), 'monthly'); f.fromPlanner = f.covers.length > 0; }
      renderNew(); }
  });
  /* Esc: ask before unsaved changes to a draft are lost (runs before the hub's own Esc, which just hides every window) */
  document.addEventListener('keydown', e=>{ const o = $('mMonthly'); if (e.key==='Escape' && o && !o.hidden){ e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  document.addEventListener('keydown', e=>{ if (e.key==='Enter' && e.target.dataset && e.target.dataset.mmPts!==undefined){ e.preventDefault(); e.target.blur(); } });

  const css = document.createElement('style');
  css.textContent = `
  .mt .modal-head{position:sticky;top:-24px;z-index:3;background:var(--surface);margin:-24px -24px 10px;padding:14px 24px 8px}   /* ✕ stays in sight while you scroll */
  @media (max-width:600px){.mt .modal-head{top:-18px;margin:-18px -18px 8px;padding:12px 18px 8px}}
  .mt .mt-counts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
  .mt .mt-counts label{display:flex;flex-direction:column;gap:3px;font-family:var(--ui);font-size:.85rem;font-weight:700}
  .mt .mt-counts small{font-weight:400;opacity:.65}
  .mt .mt-counts input,.mt .mt-pts input{font:inherit;padding:5px 8px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);width:80px}
  .mt .mt-total{font-family:var(--ui);margin-left:auto;font-size:1.05rem}
  .mt .mt-part{border:1px solid var(--line);border-radius:16px;padding:10px 12px;margin:12px 0;background:var(--bg)}
  .mt .mt-ph{display:flex;align-items:center;gap:8px}
  .mt .mt-title{font-weight:700;flex:1}
  .mt .mt-pp{font-family:var(--ui);white-space:nowrap}
  .mt .mt-in{font:inherit;font-size:.92rem;padding:5px 9px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink);width:100%}
  .mt .mt-instr{margin:6px 0;font-style:italic}
  .mt .mt-items{padding-left:22px;margin:4px 0}
  .mt .mt-it{margin:0 0 8px;padding:6px 0;border-top:1px dashed var(--line)}
  .mt .mt-it{display:flex;gap:8px}
  .mt .mt-q{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0}
  .mt .mt-two{display:flex;gap:6px}.mt .mt-two .mt-in:last-child{max-width:34%}
  .mt .mt-acc{display:flex;align-items:center;gap:6px;font-family:var(--ui);font-size:.8rem;font-weight:700;white-space:nowrap}
  .mt .mt-prev{opacity:.75}.mt .mt-prev u{text-decoration:none;background:var(--mint-soft,#e3f6f1);border-radius:4px;font-weight:700}
  .mt .mt-kw{letter-spacing:.04em}
  .mt .mt-side{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
  .mt .mt-pts input{width:62px}
  .mt .mt-pin{font:inherit;width:74px;padding:5px 8px;border:1px solid var(--line);border-radius:9px;background:var(--surface);color:var(--ink)}
  .mt .mt-r{grid-template-columns:minmax(120px,1fr) 22px 130px 46px 30px}
  .mt-st{font:700 .72rem var(--ui);background:#fdf1dc;border-radius:7px;padding:1px 6px;margin-left:4px}
  .tm-test{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin:6px 0;padding:7px 10px;border-radius:12px;background:#fff7e6;border:1px solid #f5d08a;font-family:var(--ui);font-size:.9rem}
  .tm-test.mon{background:#efe7fb;border-color:#cdb7f0}
  .tm-test.off{background:transparent;border-style:dashed;opacity:.75}
  .tm-test small{display:block;opacity:.8}
  .tm-test .tm-tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .cp-exam{background:#fff7e6;border:1px solid #f5d08a;border-radius:18px;padding:12px 16px}
  .cp-exam ul{margin:4px 0 8px;padding-left:20px}
  @media (max-width:600px){ .mt .mt-it{flex-direction:column} .mt .mt-side{flex-direction:row;align-items:center} .mt .mt-two{flex-direction:column} .mt .mt-two .mt-in:last-child{max-width:none}
    .mt .mt-r{grid-template-columns:1fr 120px 40px 28px} .mt .mt-r>span:nth-child(2){display:none} }`;
  document.head.appendChild(css);

  window.LHMonthly = {sectionHTML, plannerStrip, scopeFor, weeklyFor, weeklyHTML, examsHTML, isTestGroup, weeklyDateOf, _M:M, _build:buildDraft, _paper:paperHTML, _grade:grade, _minFor:minFor};
})();
