/* Learning Hub – weekly paper tests for AKG classes (8K Red: Pioneer B1+, 8K Yellow: Pioneer Pre-Intermediate, 10K Yellow: LanguageCert C1, 12K: Matura).
   Teacher only. The question bank, the tests (versions A/B with their keys) and the results live in Supabase
   (hub_qbank, hub_paper_tests, hub_paper_results – hub-paper-tests.sql, row-level security: teacher only).
   Nothing with answers is stored in this public file: the keys are read from the database after sign-in.
   Needs: index.html (sb, q, toast, esc, plural, fmtDate, today, classMembers, AKG_CLASSES, renderClasses, ROLE),
          shared/test-sheets.js (LHSheets) + vendor/qrcode.js.
   Step 1 (this file): new weekly test from the bank → check the draft → save → print test sheets / key.
   Step 2 (shared/paper-results.js): scan the answer sheets, results, corrected copies, Kréta list. */
(function(){
  const BOOK = {'8k-red':'pioneer-b1plus', '8k-yellow':'pioneer-preint', '10k-yellow':'c1-10k', '12k':'matura-12k'};
  const BOOK_TITLE = {'pioneer-b1plus':'Pioneer B1+', 'pioneer-preint':'Pioneer Pre-Intermediate', 'matura-12k':'12K Matura', 'c1-10k':'10K LanguageCert C1'};
  /* 10 questions in 10 minutes for every group (Barbara, 31 Dec 2026): 4 vocabulary (8K Yellow: 2 of them harder B1 words)
     + 1 preposition/phrasal verb + 4 grammar + 1 review.
     Missing parts (e.g. no grammar that week, nothing to review yet) are filled from the week's other questions. */
  const MIX = {'pioneer-b1plus': {vocab:4, b1:0, prep:1, grammar:4, review:1},
               'pioneer-preint': {vocab:2, b1:2, prep:1, grammar:4, review:1},
               'c1-10k': {vocab:4, b1:0, prep:1, grammar:4, review:1},          /* 10K Yellow: Friday test, lesson tags c10-1, c10-2 … */
               'matura-12k': {vocab:4, b1:0, prep:1, grammar:4, review:1}};   /* 12K: the previous week's unit, test on Tuesday */
  const CAT_LABEL = {vocab:'vocabulary', b1:'B1 word', prep:'preposition', grammar:'grammar', review:'review'};
  const N = 10;

  const S = {ready:null, loading:false, tests:[], makeups:[], results:[], bank:{}, bankLoading:{}, form:null, keyOpen:null};
  const $ = id => document.getElementById(id);
  const colleague = () => typeof ROLE!=='undefined' && ROLE==='colleague';
  const owner = () => typeof ROLE==='undefined' || !ROLE || ROLE==='owner' || ROLE==='colleague';   /* colleagues: weekly tests of their own classes (RLS: hub-paper-tests-colleagues.sql) */
  const clsOf = cid => AKG_CLASSES.find(c=>c.id===cid) || (()=>{ const m = (typeof data!=='undefined' && data.myClasses || []).find(c=>c.id===cid); return m ? {id:cid, title:m.name} : {id:cid, title:cid}; })();
  const rerender = () => { if (typeof ROLE!=='undefined' && ROLE==='colleague'){ if (typeof renderMyClasses==='function' && typeof view!=='undefined' && view==='myclasses') renderMyClasses(); return; }
    if (typeof renderClasses==='function' && typeof hubMode!=='undefined' && hubMode==='akg') renderClasses();
    if (typeof renderPlanner==='function' && typeof TM!=='undefined' && TM && typeof view!=='undefined' && view==='today') renderPlanner(); };
  const shuffle = (a, rnd=Math.random) => { a = a.slice(); for (let i=a.length-1; i>0; i--){ const j = Math.floor(rnd()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
  const newId = () => { const a = new Uint8Array(7); crypto.getRandomValues(a); return 'w' + Array.from(a, b=>'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); };
  const lessonSort = (a, b) => String(a).localeCompare(String(b), 'en', {numeric:true});
  const LTAG = /^\s*(\d+[a-d](?:-\d)?|c\d+-\d+)\b/;   /* lesson tags: 6a-2 · 4a · 2b · c10-4 */
  /* the module of a lesson tag: from its number (6a-2 → 6) or, for tags like c10-4, from the bank */
  const modOf = (l, book) => { const n = parseInt(l, 10); if (n) return n; const it = (S.bank[book]||[]).find(i=>i.lesson===l); return it ? it.module : 0; };
  const MOD_LABEL = {'c1-10k':'Part', 'matura-12k':'Week'};
  const catOf = it => it.pool==='b1' ? 'b1' : it.skill;

  /* ---------- loading ---------- */
  async function load(force){
    if (!owner() || typeof sb==='undefined' || !sb) return;
    if (S.loading){ if (force) S.again = true; return; }
    if (S.ready!==null && !force) return;
    S.loading = true; S.again = false;
    try {
      const [t, r] = await Promise.all([
        sb.from('hub_paper_tests').select('*').order('test_date').order('created_at'),
        sb.from('hub_paper_results').select('test_id,student_id,correct,total,percent,grade,confirmed,flags')]);
      if (t.error || r.error){ S.ready = false; console.warn('paper tests:', (t.error||r.error).message); }
      else { S.ready = true; /* make-up tests are rows of their own (notes = makeup:<original id>:<student ids>), kept apart from the normal tests */
        const all = t.data || []; S.makeups = all.filter(isMakeup); S.tests = all.filter(x=>!isMakeup(x)); S.results = r.data || []; }
    } catch(e){ S.ready = false; }
    S.loading = false;
    if (S.again) return load(true);
    rerender();
  }
  async function loadBank(book){
    if (S.bank[book]) return;
    if (S.bankLoading[book]) return S.bankLoading[book];
    let done; S.bankLoading[book] = new Promise(r=>done = r);
    try {
      const r = await sb.from('hub_qbank').select('*').eq('book', book).eq('active', true);
      if (!r.error) S.bank[book] = r.data || [];
      else toast('Could not load the question bank: ' + r.error.message);
    } catch(e){}
    S.bankLoading[book] = false; done();
    /* a form opened before the bank arrived: tick the lessons from the planner now */
    const f = S.form; if (f && f.auto && BOOK[f.cid]===book && S.bank[book]){ f.auto = false;
      if (!f.covers.length){ f.covers = plannerCovers(f.cid, f.date, book); f.fromPlanner = f.covers.length > 0; } }
    rerender();
  }
  const testsOf = cid => S.tests.filter(t=>t.class_id===cid);
  const isMakeup = t => /^makeup:/.test((t && t.notes) || '');
  const mkOrig = t => String(t.notes).split(':')[1] || '', mkStudents = t => (String(t.notes).split(':')[2] || '').split(',').filter(Boolean);
  const makeupsOf = id => S.makeups.filter(t=>mkOrig(t)===id);
  const anyTest = id => S.tests.find(t=>t.id===id) || S.makeups.find(t=>t.id===id);
  const usedIds = cid => new Set([...testsOf(cid), ...S.makeups.filter(t=>t.class_id===cid)].flatMap(t=>t.qids||[]));
  /* results of a test together with those of its make-up tests */
  const resultsOf = id => { const ids = new Set([id, ...makeupsOf(id).map(t=>t.id)]); return S.results.filter(r=>ids.has(r.test_id)); };

  /* ---------- which lessons a new test covers ---------- */
  const lessonsOfBank = book => [...new Set((S.bank[book]||[]).map(i=>i.lesson))].sort(lessonSort);
  function testedLessons(cid, exceptId, kind='weekly'){
    const m = new Map();
    testsOf(cid).filter(t=>t.id!==exceptId && t.kind===kind).forEach(t=>(t.covers||[]).forEach(l=>{ if (!m.has(l)) m.set(l, t.test_date); }));
    return m;   // lesson tag → date of the first test that covered it
  }
  /* from the lesson planner: lessons closed (taught) before the test, without the lessons of the day before the test
     (not tested yet – e.g. a Friday test covers Monday–Wednesday; a Monday test covers the Friday before too).
     weekly: lessons not in an earlier weekly test · monthly: lessons not in an earlier monthly test */
  const dayBefore = iso => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() - 1); return isoOf(d); };
  function plannerCovers(cid, date, book, kind='weekly'){
    try {
      if (typeof TM==='undefined' || !TM || typeof tmTimeline!=='function') return [];
      const g = TM.groups.find(x=>x.cls===cid); if (!g) return [];
      const cut = dayBefore(date);
      const rows = tmTimeline(g).rows.filter(r=>r.ses && r.ses.date < cut);
      const tags = new Set(lessonsOfBank(book)), done = testedLessons(cid, null, kind), out = new Set();
      rows.filter(r=>tmL(g.id, r.lesson.id).closed).forEach(r=>{
        const cand = [r.lesson.title || ''];
        (r.lesson.items||[]).forEach(i=>{ const m = /#([^#]+)$/.exec(i.url||''); if (m) cand.push(decodeURIComponent(m[1])); });
        cand.forEach(s=>{ const m = LTAG.exec(s); if (m && tags.has(m[1]) && !done.has(m[1])) out.add(m[1]); });
      });
      return [...out];
    } catch(e){ return []; }
  }

  /* ---------- building a test ---------- */
  function pools(cid, book, covers){
    const used = usedIds(cid);
    const old = testedLessons(cid);
    const bank = (S.bank[book]||[]).filter(i=>!used.has(i.id));
    return {week: bank.filter(i=>covers.includes(i.lesson)),
            review: bank.filter(i=>old.has(i.lesson) && !covers.includes(i.lesson))};
  }
  /* take k items, spread over the lessons, avoiding the same correct answer twice where possible */
  function takeSpread(items, k, chosen){
    const answers = new Set(chosen.map(i=>String(i.answer).toLowerCase()));
    const byL = new Map(); shuffle(items).forEach(i=>{ if (!byL.has(i.lesson)) byL.set(i.lesson, []); byL.get(i.lesson).push(i); });
    const lists = shuffle([...byL.values()]), out = [];
    while (out.length < k && lists.some(l=>l.length)){
      for (const l of lists){
        if (out.length >= k || !l.length) continue;
        let j = l.findIndex(i=>!answers.has(String(i.answer).toLowerCase())); if (j < 0) j = 0;
        const it = l.splice(j, 1)[0]; out.push(it); answers.add(String(it.answer).toLowerCase());
      }
    }
    return out;
  }
  function build(cid, book, covers){
    const mix = MIX[book], P = pools(cid, book, covers), chosen = [];
    const add = (arr, cat) => arr.forEach(i=>chosen.push({...i, cat}));
    ['vocab','b1','prep','grammar'].forEach(c=>add(takeSpread(P.week.filter(i=>catOf(i)===c), mix[c], chosen), c));
    add(takeSpread(P.review, Math.min(mix.review, N - chosen.length), chosen), 'review');
    // fill up: first the week's other questions (vocabulary and grammar first), then more review
    const left = () => P.week.filter(i=>!chosen.some(x=>x.id===i.id));
    for (const c of ['vocab','grammar','b1','prep']) if (chosen.length < N) add(takeSpread(left().filter(i=>catOf(i)===c), N - chosen.length, chosen), c);
    if (chosen.length < N) add(takeSpread(P.review.filter(i=>!chosen.some(x=>x.id===i.id)), N - chosen.length, chosen), 'review');
    return order(chosen);
  }
  const CAT_ORDER = ['vocab','b1','prep','grammar','review'];
  const order = items => CAT_ORDER.flatMap(c=>shuffle(items.filter(i=>i.cat===c)));
  function swapOne(k){
    const f = S.form; if (!f || !f.draft) return;
    const P = pools(f.cid, BOOK[f.cid], f.covers), cur = f.draft[k], inDraft = new Set(f.draft.map(i=>i.id));
    const from = cur.cat==='review' ? P.review : P.week;
    let cand = from.filter(i=>!inDraft.has(i.id) && (cur.cat==='review' || catOf(i)===cur.cat));
    if (!cand.length && cur.cat!=='review') cand = P.week.filter(i=>!inDraft.has(i.id));
    if (!cand.length){ toast('No other question left for this part'); return; }
    const pick = takeSpread(cand, 1, f.draft.filter((_, j)=>j!==k))[0];
    f.draft[k] = {...pick, cat: cur.cat==='review' ? 'review' : catOf(pick)};
    rerender();
  }

  /* answer letters: each letter about equally often, never three the same in a row */
  function keyLetters(n){
    for (;;){
      const L = shuffle(['a','b','c','d']), k = shuffle(Array.from({length:n}, (_, i)=>L[i % 4]));
      if (k.every((x, i)=>i < 2 || !(x===k[i-1] && x===k[i-2]))) return k;
    }
  }
  function paperOf(items){
    const keys = keyLetters(items.length);
    return items.map((it, i)=>{
      const pos = 'abcd'.indexOf(keys[i]), d = shuffle(it.options.filter(o=>o!==it.answer));
      return {n:i+1, id:it.id, prompt:it.prompt, options:[...d.slice(0,pos), it.answer, ...d.slice(pos)], key:keys[i]};
    });
  }
  function papers(items){
    const A = paperOf(items);
    let ord; do { ord = shuffle(items); } while (items.length > 1 && ord.some((x, i)=>x.id===items[i].id));
    return {A, B: paperOf(ord)};
  }

  /* ---------- saving, printing, deleting ---------- */
  async function save(){
    const f = S.form; if (!f || !f.draft || !f.draft.length) return;
    const title = (f.title || '').trim() || defaultTitle(f.cid), id = newId();
    const row = {id, class_id:f.cid, kind:'weekly', title, test_date:f.date, status:'ready', covers:f.covers.slice().sort(lessonSort),
                 papers:papers(f.draft), weight:100};
    let saved;
    try { saved = await q(sb.from('hub_paper_tests').insert(row).select().single(), 'Could not save the test'); } catch(e){ return; }
    S.tests.push(saved || row); S.form = null; rerender();
    toast(`${title} saved – now print the test sheets`);
  }
  /* bar on top of every page opened for printing (screen only, never on paper): Print again, Close; Escape closes too */
  const PRINT_BAR = `<style>.lhbar{position:fixed;top:0;left:0;right:0;z-index:99;display:flex;gap:10px;justify-content:flex-end;align-items:center;padding:8px 14px;background:#e3f6f1;border-bottom:1px solid #9fd8cc;font:15px Arial,sans-serif;color:#23403b}
    .lhbar span{margin-right:auto}.lhbar button{font:bold 15px Arial,sans-serif;min-height:42px;padding:0 18px;border-radius:21px;border:1.5px solid #1f7a6d;background:#fff;color:#1f5f56;cursor:pointer}.lhbar button.x{background:#1f7a6d;color:#fff}
    @media screen{html{padding-top:60px}}@media print{.lhbar{display:none!important}}</style>
    <div class="lhbar"><span id="lhbarT"></span><button type="button" onclick="print()">🖨 Print</button><button type="button" class="x" onclick="lhClose()">✕ Close</button></div>
    <script>function lhClose(){ window.close(); setTimeout(function(){ document.getElementById('lhbarT').textContent = 'Your browser keeps this page open – close its tab.'; }, 400); }
    document.addEventListener('keydown', function(e){ if (e.key === 'Escape') lhClose(); });<\/script>`;
  /* w: a window opened earlier (straight from the click, so pop-up blockers allow it) */
  function openPrint(html, w){
    w = w && !w.closed ? w : window.open('', '_blank'); if (!w){ toast('Allow pop-ups for this page to print'); return null; }
    w.document.open(); w.document.write(html.replace('</body>', PRINT_BAR + '<script>window.onload=()=>setTimeout(()=>print(),400)<\/script></body>')); w.document.close();
    return w;
  }
  /* no class list: the number of students from the class settings, otherwise 15 (no question first – the browser would then block the print window) */
  const groupSize = cid => { try { const g = TM.groups.find(x=>x.cls===cid); return Math.min(40, +g.n || 15); } catch(e){ return 15; } };
  async function printSheets(id, w){
    const t = S.tests.find(x=>x.id===id); if (!t){ if (w) w.close(); return; }
    if (!window.LHSheets || !window.qrcode){ toast('The printing tools did not load – reload the page'); return; }
    /* one sheet per student with a blank name line (Barbara, 31 Dec 2026: the students write their own names); A, B, A, B … */
    let n = classMembers(t.class_id).length;
    const noList = !n; if (noList) n = groupSize(t.class_id);
    const base = {testId:t.id, title:t.title, className:clsOf(t.class_id).title.replace(/ Group$/,''), date:fmtDate(t.test_date)};
    const html = LHSheets.page(Array.from({length:n}, (_, i)=>{ const v = i % 2 && t.papers.B ? 'B' : 'A';
      return LHSheets.studentSheets({...base, version:v, items:t.papers[v]}); }).join(''), t.title);
    if (!openPrint(html, w)) return;
    toast(`${plural(n,'sheet')}, A and B in turn – print one-sided, at 100% (no “fit to page”). Students write their names on them.${noList ? ' There is no class list yet – add it before you scan.' : ''}`);
    if (!t.printed_at){ try { await sb.from('hub_paper_tests').update({printed_at:new Date().toISOString()}).eq('id', t.id); t.printed_at = new Date().toISOString(); rerender(); } catch(e){} }
  }
  /* after the test: one solutions sheet per student (A, B, A, B … – as many of each version as test sheets) */
  function printSolutions(id){
    const t = anyTest(id); if (!t) return;
    if (!window.LHSheets){ toast('The printing tools did not load – reload the page'); return; }
    const n = isMakeup(t) ? Math.max(1, mkStudents(t).length) : classMembers(t.class_id).length || groupSize(t.class_id);
    const res = resultsOf(id).length, left = isMakeup(t) ? 0 : classMembers(t.class_id).length - res;
    const base = {title:t.title, className:clsOf(t.class_id).title.replace(/ Group$/,''), date:fmtDate(t.test_date)};
    const html = LHSheets.page(Array.from({length:n}, (_, i)=>{ const v = i % 2 && t.papers.B ? 'B' : 'A';
      return LHSheets.solutionPage({...base, version:v, items:t.papers[v]}); }).join(''), t.title + ' – solutions');
    if (!openPrint(html)) return;
    toast(`${plural(n,'solutions sheet')}, A and B in turn. Give them out after you have collected the tests.${res && left > 0 ? ` ${plural(left,'student')} not scanned yet – absent students get different questions with 🖨 Make-up sheets.` : ''}`);
  }
  function printKey(id){
    const t = anyTest(id); if (!t) return;
    const ver = v => { const P = t.papers[v] || [];
      return `<h2>Version ${v}</h2><p class="k">${P.map(x=>`<span><b>${x.n}</b> ${x.key}</span>`).join('')}</p>
        <ol>${P.map(x=>`<li value="${x.n}">${esc(x.prompt).replace(/___/g,'<u>&nbsp;' + esc(x.options['abcd'.indexOf(x.key)]) + '&nbsp;</u>')} <small>(${x.key})</small></li>`).join('')}</ol>`; };
    const n = (t.papers.A||[]).length, bands = [[5,88],[4,76],[3,63],[2,51]].map(([g,p])=>`${g}: ${Math.ceil(p*n/100)}–`).join(' · ');
    openPrint(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Key – ${esc(t.title)}</title><style>
      body{font-family:Arial,sans-serif;margin:14mm;font-size:11pt}h1{font-size:15pt;margin:0 0 2mm}h2{font-size:13pt;margin:6mm 0 2mm;border-bottom:1px solid #000}
      .k{display:flex;flex-wrap:wrap;gap:2mm 5mm;font-size:12pt}.k span{min-width:11mm}ol{columns:2;column-gap:8mm;font-size:9.5pt;padding-left:6mm}li{margin-bottom:1.5mm;break-inside:avoid}
      .sec{page-break-before:always}</style></head><body>
      <h1>KEY – ${esc(t.title)} · ${esc(clsOf(t.class_id).title)} · ${esc(fmtDate(t.test_date))}</h1>
      <p>TEACHER ONLY. ${n} questions. Grades (correct answers): ${bands} · 0: below ${Math.ceil(51*n/100)}</p>
      ${ver('A')}<div class="sec">${t.papers.B ? ver('B') : ''}</div></body></html>`);
  }
  async function del(id){
    const t = S.tests.find(x=>x.id===id); if (!t) return;
    const n = resultsOf(id).length;
    if (!confirm(`Delete “${t.title}” (${fmtDate(t.test_date)})${n ? ` and its ${plural(n,'result')}` : ''}? Printed sheets of this test can then no longer be scanned.`)) return;
    const mk = makeupsOf(id).map(x=>x.id);
    try { for (const m of mk) await q(sb.from('hub_paper_tests').delete().eq('id', m), 'Could not delete the make-up test');
      await q(sb.from('hub_paper_tests').delete().eq('id', id), 'Could not delete the test'); } catch(e){ return; }
    const gone = new Set([id, ...mk]); S.tests = S.tests.filter(x=>x.id!==id); S.makeups = S.makeups.filter(x=>!gone.has(x.id)); S.results = S.results.filter(r=>!gone.has(r.test_id)); rerender();
  }
  /* the make-up test of a student: other questions from the same lessons, same mix.
     Printed before → the same one again. A make-up nobody has written yet is shared. Otherwise a new one is made.
     Too few unused questions → the rest comes from an earlier make-up or the original test (reported in short). */
  async function makeupFor(id, sids){
    const o = S.tests.find(x=>x.id===id); if (!o) return null;
    const out = new Map(); let short = 0;
    sids.forEach(s=>{ const m = makeupsOf(id).find(t=>mkStudents(t).includes(s)); if (m) out.set(s, m); });
    const rest = sids.filter(s=>!out.has(s));
    if (rest.length){
      let m = makeupsOf(id).find(t=>!S.results.some(r=>r.test_id===t.id));
      try {
        if (m){ const notes = `makeup:${id}:${[...mkStudents(m), ...rest].join(',')}`;
          await q(sb.from('hub_paper_tests').update({notes}).eq('id', m.id), 'Could not save the make-up test'); m.notes = notes; }
        else {
          const book = BOOK[o.class_id]; await loadBank(book); if (!S.bank[book]) return null;
          const want = o.papers.A.length, items = build(o.class_id, book, o.covers || []).slice(0, want);
          if (items.length < want){ short = want - items.length;
            [...makeupsOf(id), o].forEach(src=>takeSpread(src.papers.A.filter(x=>!items.some(i=>i.id===x.id))   /* an earlier make-up first: fewer students know it */
                .map(x=>({id:x.id, lesson:'', prompt:x.prompt, options:x.options, answer:x.options['abcd'.indexOf(x.key)]})), want - items.length, items).forEach(i=>items.push(i))); }
          const row = {id:newId(), class_id:o.class_id, kind:'weekly', title:`${o.title} – make-up`, test_date:today(), status:'ready', covers:o.covers || [], papers:papers(items), weight:o.weight || 100, notes:`makeup:${id}:${rest.join(',')}`};
          m = (await q(sb.from('hub_paper_tests').insert(row).select().single(), 'Could not save the make-up test')) || row;
          if (!m.qids) m.qids = items.map(i=>i.id);
          S.makeups.push(m); }
      } catch(e){ return null; }
      rest.forEach(s=>out.set(s, m));
    }
    return {of:out, short};
  }
  const mkVersion = (t, sid) => mkStudents(t).indexOf(sid) % 2 === 1 && t.papers.B ? 'B' : 'A';
  const defaultTitle = cid => `Weekly test ${testsOf(cid).filter(t=>t.kind==='weekly').length + 1}`;

  /* from the planner: make the weekly test of a date from the lessons marked as taught, save it and print it.
     w = print window opened straight from the click. */
  /* opts.quiet: made by the Today screen two days before – saved, not printed, no messages */
  async function autoWeekly(cid, date, w, opts={}){
    const say = m => { if (!opts.quiet) toast(m); };
    const book = BOOK[cid]; if (!book){ if (w) w.close(); return null; }
    await loadBank(book);
    if (!S.bank[book] || !S.bank[book].length){ if (w) w.close(); say('The question bank is empty – run the bank SQL in Supabase'); return null; }
    const covers = plannerCovers(cid, date, book);
    if (!covers.length){ if (w) w.close(); say('No taught lessons to test yet – finish the lessons you have taught (✓ Finish) first'); return null; }
    const items = build(cid, book, covers);
    if (!items.length){ if (w) w.close(); say('No unused questions left in these lessons'); return null; }
    const title = defaultTitle(cid), id = newId();
    const row = {id, class_id:cid, kind:'weekly', title, test_date:date, status:'ready', covers:covers.slice().sort(lessonSort), papers:papers(items), weight:100};
    let saved;
    try { saved = await q(sb.from('hub_paper_tests').insert(row).select().single(), 'Could not save the test'); } catch(e){ if (w) w.close(); return null; }
    S.tests.push(saved || row); rerender();
    if (!opts.quiet) await printSheets(id, w);
    return saved || row;
  }

  /* ---------- the section in the class hub ---------- */
  function formHTML(c, book){
    const f = S.form, bank = S.bank[book];
    if (!bank) return `<p class="hint">Loading the question bank…</p>`;
    if (!bank.length) return `<p class="warn" style="margin:0">The ${esc(BOOK_TITLE[book])} question bank is empty – run the bank SQL file in Supabase.</p>`;
    const tested = testedLessons(c.id), mods = new Map();
    lessonsOfBank(book).forEach(l=>{ const m = modOf(l, book); if (!mods.has(m)) mods.set(m, []); mods.get(m).push(l); });
    const usedQ = usedIds(c.id);
    const chip = l => { const all = bank.filter(i=>i.lesson===l), free = all.filter(i=>!usedQ.has(i.id)).length, on = f.covers.includes(l), was = tested.get(l);
      return `<label class="pt-les ${on?'on':''} ${was?'was':''}" title="${was ? 'Tested on ' + esc(fmtDate(was)) + ' – its unused questions can come back as review' : free + ' unused questions'}">
        <input type="checkbox" data-pt-les="${esc(l)}" ${on?'checked':''}> ${esc(l)} <small>${was ? '✓ tested' : free}</small></label>`; };
    let h = `<div class="pt-form">
      <div class="pt-row"><label>Date <input type="date" id="ptDate" value="${esc(f.date)}"></label>
        <label class="pt-grow">Title <input id="ptTitle" value="${esc(f.title)}" placeholder="${esc(defaultTitle(c.id))}"></label></div>
      <p class="hint" style="margin:6px 0">Tick the lessons <b>taught this week</b> (not the lesson the day before the test). Lessons tested before come back as review questions with new sentences.${f.fromPlanner ? ' <b>Ticked from your lesson planner.</b>' : ''}</p>
      ${[...mods.entries()].map(([m, ls])=>`<div class="pt-mod"><b>${MOD_LABEL[book] || 'Module'} ${m}</b> ${ls.map(chip).join('')}</div>`).join('')}
      <div class="pt-row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm" data-pt="build" ${f.covers.length?'':'disabled'}>${f.draft ? 'Make it again' : 'Make the test'}</button>
        <button type="button" class="btn btn-outline btn-sm" data-pt="cancel">Cancel</button></div>`;
    if (f.draft){
      const cnt = {}; f.draft.forEach(i=>cnt[i.cat] = (cnt[i.cat]||0) + 1);
      h += `<div class="pt-draft"><p><b>${f.draft.length} questions</b> · ${CAT_ORDER.filter(k=>cnt[k]).map(k=>`${cnt[k]} ${CAT_LABEL[k]}`).join(' · ')}
          ${f.draft.length < N ? `<br><span class="warn-txt">Only ${f.draft.length} unused questions in these lessons – tick more lessons, or save a shorter test.</span>` : ''}</p>
        <ol class="pt-q">${f.draft.map((it, k)=>`<li><span class="pt-cat c-${it.cat}">${CAT_LABEL[it.cat]}</span> <small class="pt-l">${esc(it.lesson)}</small>
          ${esc(it.prompt).replace(/___/g, '<u>&nbsp;' + esc(it.answer) + '&nbsp;</u>')}
          <small class="pt-opt">${it.options.filter(o=>o!==it.answer).map(esc).join(' · ')}</small>
          <button type="button" class="btn-icon" data-pt="swap" data-k="${k}" title="Another question for this part" aria-label="Swap question ${k+1}">↻</button></li>`).join('')}</ol>
        <p class="hint">Versions A and B get the same questions in a different order, with the options mixed (each answer letter about equally often). You see the sheets after saving.</p>
        <div class="pt-row"><button type="button" class="btn btn-primary btn-sm" data-pt="save">Save the test</button></div></div>`;
    }
    return h + `</div>`;
  }
  function rowHTML(t){
    const res = resultsOf(t.id), n = classMembers(t.class_id).length, open = S.keyOpen===t.id;
    const avg = res.length ? Math.round(res.reduce((a, r)=>a + (r.percent||0), 0) / res.length) : null;
    return `<div class="ct-row">
      <span class="ct-date">${esc(fmtDate(t.test_date))}</span>
      <span class="ct-title"><b>${esc(t.title)}</b><small>${(t.papers && t.papers.A || []).length} questions · ${esc((t.covers||[]).join(', ') || '–')}
        · ${res.length ? `${res.length} of ${n} scanned${avg!==null ? ' · average ' + avg + '%' : ''}` : (t.printed_at ? 'printed' : 'not printed yet')}</small></span>
      <button type="button" class="btn ${res.length ? 'btn-outline' : 'btn-primary'} btn-sm" data-pt="print" data-id="${esc(t.id)}" title="One test sheet per student, versions A and B in turn; students write their names on it">🖨 Print test sheets</button>
      <button type="button" class="btn btn-outline btn-sm" data-pt="key" data-id="${esc(t.id)}" title="Answer key for you (A and B) – for checking by hand if needed">🗝 Key</button>
      <button type="button" class="btn btn-outline btn-sm" data-pt="solutions" data-id="${esc(t.id)}" title="For the students, after the test: the whole test with the right answers marked in the questions">📄 Solutions</button>
      <button type="button" class="btn ${res.length || t.printed_at ? 'btn-primary' : 'btn-outline'} btn-sm" data-pr="scan" data-id="${esc(t.id)}" title="Photograph the tests – marked automatically">👁️ Scan</button>
      <button type="button" class="btn btn-outline btn-sm" data-pr="results" data-id="${esc(t.id)}" title="Scores, grades, not written yet, most-missed questions, corrected copies, Kréta list">📊 Results${res.some(r=>!r.confirmed) ? ' ⚠' : ''}</button>
      <button type="button" class="btn-icon del" data-pt="del" data-id="${esc(t.id)}" aria-label="Delete this test" title="Delete">${typeof icon==='function' ? icon('trash') : '✕'}</button>
    </div>`;
  }
  function sectionHTML(c){
    const book = BOOK[c.id]; if (!book || !owner()) return '';
    if (S.ready===null){ load(); return `<section class="coursebook ct pt"><div class="cb-head"><h3>🗒 Weekly tests – ${esc(c.title)}</h3></div><p class="hint">Loading…</p></section>`; }
    if (S.ready===false) return `<section class="coursebook ct pt"><div class="cb-head"><h3>🗒 Weekly tests – ${esc(c.title)}</h3></div>
      <p class="warn" style="margin:0">To use weekly paper tests, run <b>hub-paper-tests.sql</b> once in Supabase, then reload this page.</p></section>`;
    if (S.form && S.form.cid===c.id) loadBank(book);
    const rows = testsOf(c.id).filter(t=>t.kind==='weekly').sort((a, b)=>String(b.test_date).localeCompare(String(a.test_date)));
    return `<section class="coursebook ct pt"><div class="cb-head"><h3>🗒 Weekly tests – ${esc(c.title)}</h3>
        ${S.form && S.form.cid===c.id ? '' : colleague() ? `<button type="button" class="btn btn-sm" data-pt="new">${typeof icon==='function' ? icon('plus') : '+'}New weekly test</button>` : `<button type="button" class="btn btn-outline btn-sm" data-pt="new">${typeof icon==='function' ? icon('plus') : '+'}Make one by hand</button>`}</div>
      ${colleague() ? `<p class="hint" style="margin:0 0 6px"><b>New weekly test</b> → tick the lessons you taught → Make the test → Save → 🖨 Print test sheets. After the test: <b>👁️ Scan</b> the sheets with your phone → 📊 Results → 📋 Kréta list.</p>` : `<p class="hint" style="margin:0 0 6px"><b>You don’t need to make them:</b> each test is made two days before the test day from the lessons you finished, and you print, scan and copy it to Kréta from the lesson on <b>☀️ Today</b>. Here you find all of them with their results.</p>`}
      <p class="hint" style="margin:0 0 10px">10 multiple-choice questions on one page (${esc(BOOK_TITLE[book])}), 10 minutes. Versions A and B have the same questions in a different order; students write their names on the sheet, and you choose the name when you scan it. Phones in the box.</p>
      ${S.form && S.form.cid===c.id ? formHTML(c, book) : ''}
      ${rows.length ? `<div class="ct-list">${rows.map(rowHTML).join('')}</div>` : (S.form && S.form.cid===c.id ? '' : '<p class="band-empty">No weekly tests yet.</p>')}
    </section>`;
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-pt]'); if (!b) return;
    const a = b.dataset.pt, id = b.dataset.id;
    if (a==='new'){
      const cid = typeof ROLE!=='undefined' && ROLE==='colleague' ? (typeof myOpen!=='undefined' ? myOpen : '') : typeof akgClass!=='undefined' ? akgClass : '', book = BOOK[cid]; if (!book) return;
      const date = today(), covers = S.bank[book] ? plannerCovers(cid, date, book) : [];
      S.form = {cid, date, title:'', covers, fromPlanner: covers.length > 0, draft:null, auto: !S.bank[book]};
      loadBank(book); rerender();
    }
    else if (a==='cancel'){ S.form = null; rerender(); }
    else if (a==='build'){ const f = S.form; if (!f) return; f.draft = build(f.cid, BOOK[f.cid], f.covers);
      if (!f.draft.length) toast('No unused questions in these lessons'); rerender(); }
    else if (a==='swap') swapOne(+b.dataset.k);
    else if (a==='save') save();
    else if (a==='print') printSheets(id);
    else if (a==='key') printKey(id);
    else if (a==='solutions') printSolutions(id);
    else if (a==='del') del(id);
  });
  document.addEventListener('change', e=>{
    const f = S.form; if (!f) return;
    const t = e.target;
    if (t.dataset && t.dataset.ptLes){ const l = t.dataset.ptLes;
      f.covers = t.checked ? [...new Set([...f.covers, l])] : f.covers.filter(x=>x!==l); f.fromPlanner = false; f.draft = null; rerender(); }
    else if (t.id==='ptDate'){ f.date = t.value || today(); f.draft = null;
      if (f.fromPlanner || !f.covers.length){ const book = BOOK[f.cid]; f.covers = S.bank[book] ? plannerCovers(f.cid, f.date, book) : []; f.fromPlanner = f.covers.length > 0; }
      rerender(); }
    else if (t.id==='ptTitle') f.title = t.value;
  });
  const css = document.createElement('style');
  css.textContent = `
  .pt .pt-form{border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:0 0 12px;background:var(--bg)}
  .pt .pt-row{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
  .pt .pt-row label{display:flex;flex-direction:column;gap:3px;font-family:var(--ui);font-size:.85rem;font-weight:700}
  .pt .pt-row input{font:inherit;font-weight:400;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
  .pt .pt-grow{flex:1;min-width:200px}
  .pt .pt-mod{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;font-family:var(--ui)}
  .pt .pt-mod>b{min-width:74px}
  .pt .pt-les{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--line);border-radius:999px;padding:3px 10px;cursor:pointer;background:var(--surface);font-size:.9rem}
  .pt .pt-les.on{background:var(--mint-soft,#e3f6f1);border-color:var(--teal,#2a9d8f)}
  .pt .pt-les.was small{color:var(--teal,#2a9d8f)}
  .pt .pt-les small{opacity:.7}
  .pt .pt-draft{margin-top:12px;border-top:1px dashed var(--line);padding-top:10px}
  .pt .pt-q{padding-left:26px;margin:6px 0;line-height:1.45}
  .pt .pt-q li{margin-bottom:5px}
  .pt .pt-q u{text-decoration:none;background:var(--mint-soft,#e3f6f1);border-radius:5px;font-weight:700}
  .pt .pt-opt{display:block;opacity:.65}
  .pt .pt-l{opacity:.6;font-family:var(--ui)}
  .pt .pt-cat{font-family:var(--ui);font-size:.72rem;font-weight:700;border-radius:7px;padding:1px 6px;background:var(--surface-2,#eef2f1)}
  .pt .pt-cat.c-review{background:#fdf1dc}.pt .pt-cat.c-b1{background:#e8eefc}.pt .pt-cat.c-grammar{background:#f2e8fb}
  .pt .warn-txt{color:#b45309;font-weight:700}
  .pt .btn-icon{vertical-align:middle}`;
  document.head.appendChild(css);

  window.LHPaperTests = {sectionHTML, load, openPrint, PRINT_BAR, clsOf, rerender, _state:S, BOOK, BOOK_TITLE, loadBank, plannerCovers, testedLessons,
    testsOf, resultsOf, makeupsOf, isMakeup, mkOrig, mkStudents, mkVersion, makeupFor, anyTest, usedIds, groupSize, autoWeekly, printSheets, lessonSort, modOf, MOD_LABEL, shuffle, catOf, _build:build, _papers:papers, _keyLetters:keyLetters, _plannerCovers:plannerCovers};
  window.paperTestsHTML = sectionHTML;
})();
