/* 💻 Laptop activities of a lesson instead of printing (first week of term, 4–8 January 2027).
   Used by the students' page (today/index.html) and by the hub (shared/lesson-laptops-hub.js), so both build the same questions in the same order.
   SETS[lesson id] = {book, acts:[{at: step number in the lesson plan (from 0), k: kind, …, extra: only for early finishers, home: homework}]}
   kinds: match, gap, sort, gram {from,to}, tf, speak {sec, tick}, roles, task {min}, link {u}, exit {ask}
   Worksheets are anonymous; only exit tickets have names. ADD A LESSON = add it here (its words and sentences come from the lesson's data file). */
(function(){
  const GH = 'https://barbaralangszabo-collab.github.io/', HUB = GH + 'Learning-Hub-Library/';
  const B1P = {k:'link', t:'Extra Practice app · Module 6', u:GH + 'pioneer-extra-practice-b1plus/', d:'Open Module 6: flashcards, vocabulary quiz and phrasal verbs.'};
  const PRE = {k:'link', t:'Extra Practice app · Module 4', u:GH + 'pioneer-extra-practice-pre-intermediate/', d:'Open Module 4: grammar practice, then flashcards and the vocabulary quiz.'};
  const SETS = {
    'gk-8r': {book:'first-lessons', acts:[{at:2, k:'match', extra:1}, {at:4, k:'speak', t:'Interview your partner', d:'Ask each other 3–4 questions. Then introduce your partner to the teacher.'}, {at:5, k:'exit', t:'About me'}]},
    'gk-8y': {book:'first-lessons', acts:[{at:2, k:'match', extra:1}, {at:4, k:'speak', t:'Interview your partner', d:'Ask each other 3 questions. Then introduce your partner to the teacher.'}, {at:5, k:'exit', t:'About me'}]},
    'gk-10': {book:'first-lessons', acts:[{at:2, k:'match', extra:1}, {at:4, k:'speak', t:'Interview your partner', d:'Interview each other for 5 minutes. Then present your partner in 45 seconds with at least two phrases from today.', tick:1}, {at:5, k:'exit', t:'In a nutshell'}]},
    'gk-12': {book:'first-lessons', acts:[{at:2, k:'match', extra:1}, {at:3, k:'speak', t:'Mock oral Matura · Part 1', sec:45, d:'One of you is the examiner and reads the questions. The candidate gives full answers with a reason or an example. Then swap.'}, {at:4, k:'sort', extra:1}, {at:5, k:'exit', t:'My Matura plan'}]},
    '6a-1': {book:'pioneer-b1plus', acts:[{at:1, k:'match', extra:1}, {at:4, k:'sort', extra:1}, {at:5, k:'speak', t:'Speaking: personality', d:'Take turns to answer. Be ready to tell the class about your partner’s type.'},
      {at:6, k:'exit', home:1, t:'Three adjectives', ask:['Three adjectives that describe me:', 'One adjective that describes my best friend, and why:']}]},
    '6a-1p': {book:'pioneer-b1plus', acts:[{at:1, k:'match', n:7, t:'Worksheet A · Match the meanings'}, {at:1, k:'gap', skip:7, t:'Worksheet B · Complete the sentences'}, {at:2, ...B1P},
      {at:3, k:'speak', t:'Two-minute talk', sec:120, tick:1, d:'One student talks for two minutes. The partner ticks every key word used. Then swap.'}, {at:3, k:'sort', extra:1}]},
    '6a-2': {book:'pioneer-b1plus', acts:[{at:2, k:'sort', extra:1},
      {at:4, k:'exit', home:1, t:'Relative clauses', ask:['A sentence with a defining relative clause about a person in my family:', 'A sentence with a non-defining relative clause about a person in my family:']}]},
    '4a': {book:'pioneer-preint', acts:[{at:4, k:'sort', extra:1}, {at:6, k:'exit', home:1, t:'An accident', ask:['One thing that was happening when the accident happened:', 'One thing that happened during the accident:']}]},
    '4ap': {book:'pioneer-preint', acts:[{at:1, k:'gram', from:1, to:7, t:'Worksheet · Past Progressive'}, {at:2, ...PRE}, {at:2, k:'match', extra:1}]},
    '4b': {book:'pioneer-preint', acts:[{at:4, k:'roles', t:'Role play: a bad experience on the road', d:'Work in groups of three. Each student chooses a different card. Two-minute role play, then swap cards.', roles:[
      {n:'Student A', s:'You had a bad experience on the road. Choose one and tell your friends what happened.', p:['you had a car accident', 'your car broke down', 'you went through a red light', 'you ran out of petrol'], h:['I was driving home when …', 'Suddenly, …', 'While I was waiting, …']},
      {n:'Student B', s:'Your friend had a bad experience on the road. You are worried. Show concern and ask questions.', p:['ask how your friend is now', 'ask what he or she was doing when it happened', 'offer to help'], h:['Oh no! Are you all right?', 'What were you doing when …?', 'I’m so sorry to hear that.']},
      {n:'Student C', s:'Your friend had a bad experience on the road. You think it was his or her own fault. Criticise, but stay friendly.', p:['ask how it happened', 'say what was wrong', 'give advice for next time'], h:['You should know better than that.', 'What were you thinking?', 'Next time, …']}]}]},
    '4bp': {book:'pioneer-preint', acts:[{at:1, k:'gram', from:8, to:15, t:'Worksheet · Past Simple or Past Progressive?'}, {at:2, ...PRE}, {at:2, k:'match', extra:1}]},
    'c10-1': {book:'c1-10k', acts:[{at:1, k:'match', extra:1}, {at:3, k:'sort', t:'Sort the words: what are they like?'}, {at:4, k:'link', t:'C1 Speaking app · People · Part 1', u:HUB + 'languagecert-c1/#unit=speaking-people-p1', d:'In pairs: the examiner asks 3 questions, the candidate answers each in about 30 seconds. Then swap.'}]},
    'c10-2': {book:'c1-10k', acts:[{at:4, k:'match', t:'Idioms and phrases: match the meanings', extra:1}, {at:4, k:'link', t:'C1 Speaking app · People · Part 1', u:HUB + 'languagecert-c1/#unit=speaking-people-p1', d:'In pairs: the candidate answers 4 questions in about 30 seconds each and uses 2 idioms. Then swap.'}]},
    'c10-3': {book:'c1-10k', acts:[{at:1, k:'match', t:'Education words: match the meanings'}, {at:1, k:'sort', extra:1}, {at:2, k:'link', t:'C1 Speaking app · Education · Part 3', u:HUB + 'languagecert-c1/#unit=speaking-education-p3', d:'In pairs: discuss for 4 minutes and agree on two subjects to add to the timetable.'}]},
    '1b': {book:'matura-12k', acts:[{at:0, k:'tf', t:'True or false: the Matura', items:[
        ['You can use a printed dictionary in every paper.', false, 'Only in the writing paper.'], ['The oral exam is in June.', true, ''], ['The second writing task is 100–120 words.', true, ''],
        ['You hear each recording once.', false, 'You hear every recording twice.'], ['You have 60 minutes for the reading paper.', true, ''], ['You need half of the points to pass.', false, 'The pass mark is 25%.']]},
      {at:2, k:'link', t:'Topic Check · Family', u:HUB + 'topic-checks/b1/#unit=family', d:'15 minutes. The app marks it.'}, {at:3, k:'link', t:'Topic Check · School', u:HUB + 'topic-checks/b1/#unit=school', d:'15 minutes. The app marks it.'},
      {at:5, k:'exit', home:1, t:'New words', ask:['Three words from today’s checks that I didn’t know:']}]},
    '1c': {book:'matura-12k', acts:[{at:0, k:'sort', t:'Formal or informal email?'}, {at:2, k:'task', min:20, t:'Writing Task 1', d:'Write your email by hand, as in the real exam.', check:['80–100 words – I have counted them', 'I introduce myself and say why I am writing', 'I say why I would be good at the job', 'I ask about the working hours', 'I ask about the accommodation', 'Formal greeting and ending']}]}
  };
  const NAME = {match:'Match the words and meanings', gap:'Complete the sentences', sort:'Sort the phrases', speak:'Speaking cards', gram:'Grammar worksheet', roles:'Role play', exit:'Exit ticket'};
  const ICON = {match:'🧩', gap:'✏️', sort:'🗂', gram:'✏️', tf:'👍', speak:'💬', roles:'🎭', task:'✍️', link:'🔗', exit:'🎟️'};
  function rng(seed){ let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const head = w => w.e.replace(/\s*\((?:n|v|adj)\.\)/g, '');
  const find = id => { const s = SETS[id], E = s && window.EXTRA && window.EXTRA[s.book]; if (!E) return null;
    for (const m of E.modules){ const l = m.lessons.find(x => x.id === id); if (l) return {l, m}; } return null; };
  function mean(book, l, w){ const E = (window.EXTRA_EN || {})[book], only = (window.EXTRA_EN_LESSONS || {})[book];
    return E && (!only || only.includes(l.id)) ? E[l.id + ':' + w.e] || E[w.e] || '' : w.h; }
  /* the lesson's activities with their questions; null while the lesson's data is not loaded */
  function acts(id){
    const S = SETS[id], f = find(id); if (!S || !f) return null;
    const {l, m} = f, of = id.replace(/p$/, ''), ks = ((window.EXTRA_KEYS || {})[S.book] || {})[l.id] || ((window.EXTRA_KEYS || {})[S.book] || {})[of] || [];
    let kw = l.words.filter(w => ks.includes(w.e)); if (kw.length < 5) kw = l.words;
    const order = shuffle(kw, rng(id));
    return S.acts.map((a, i) => { const o = {...a, id:a.k + i, t:a.t || NAME[a.k], icon:ICON[a.k], words:kw.map(head)};
      if (a.k === 'match') o.items = order.slice(0, a.n || 8).map(w => ({q:head(w), a:mean(S.book, l, w)})).filter(x => x.a);
      if (a.k === 'gap') o.items = order.slice(a.skip || 0).map(w => { const an = w.a || w.e, p = w.x.toLowerCase().indexOf(an.toLowerCase()); return p < 0 ? null : {pre:w.x.slice(0, p), a:an, post:w.x.slice(p + an.length), q:w.x}; }).filter(Boolean).slice(0, 8);
      if (a.k === 'sort'){ o.cols = Object.keys(l.collocations || {}); o.items = shuffle(o.cols.flatMap(c => l.collocations[c].map(q => ({q, a:c}))), rng(id + 's')); }
      if (a.k === 'gram') o.items = m.grammar.items.slice(a.from - 1, a.to).map(x => ({q:x.s, a:x.two ? x.two.join(' … ') : x.a[0], acc:x.two ? [x.two] : x.a.map(y => [y]), two:!!x.two, o:/\([^)]+\)/.test(x.s) ? null : x.o}));
      if (a.k === 'tf') o.items = a.items.map(x => ({q:x[0], a:x[1], why:x[2]}));
      if (a.k === 'speak') o.items = l.questions.map(q => ({q}));
      if (a.k === 'task') o.text = (l.task || '').split(/\n\nHomework/)[0];
      if (a.k === 'exit') o.ask = a.ask || l.exit;
      return o; });
  }
  window.LHLap = {SETS, has:(id, book) => !!SETS[id] && SETS[id].book === book,   /* 12K has lessons 4a, 4b … too, so the book always counts */
     book:id => SETS[id] && SETS[id].book, acts, find, shuffle, rng};
})();
