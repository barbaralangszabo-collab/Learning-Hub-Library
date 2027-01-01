/* Extra-material page engine, shared by pioneer-b1plus/, pioneer-preint/ and first-lessons/ extra-material.html.
   Each page sets window.XM = {book, iwb, first, title} and loads its data files before this script. */
const XM = window.XM || {}, BOOK = XM.book, P = window.EXTRA[BOOK], FIRST = !!XM.first, ML = P.modLabel || 'Module';
document.title = P.book + ' Extra Material';
const ppOf = l => (FIRST && l.level) || (l.pages ? 'pp. ' + l.pages : 'lesson ' + l.code);
document.getElementById('bookTitle').textContent = XM.title || ('📘 ' + P.book + ' · Extra Material'); document.getElementById('footName').textContent = P.book + ' Extra Material';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const lessons = P.modules.flatMap(m => [...m.lessons.map(l => ({...l, mod:m})), ...(m.grammar ? [{...m.grammar, gram:true, code:ML + ' ' + m.n + ' grammar ·', pages:'', mod:m}] : [])]);
const hashId = () => decodeURIComponent(location.hash.slice(1)).split('/')[0], wantPlan = () => /\/plan$/.test(decodeURIComponent(location.hash));   /* #6a-1/show = display window for the projector */   /* #6a-1/plan opens the plan full size */
let cur = lessons.find(l => l.id === hashId()) || lessons[0];
addEventListener('hashchange', () => { const l = lessons.find(x => x.id === hashId()); if (l){ cur = l; render(); if (wantPlan()) openPlan(0); } });
/* seeded shuffle so a worksheet and its key always match */
function rng(seed){ let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ans = w => w.a || w.e;
/* key words: the projected games use only these in class (the full list is in the Extra Practice app) */
const keyList = l => (window.EXTRA_KEYS && EXTRA_KEYS[BOOK] && EXTRA_KEYS[BOOK][l.id]) || [];
const keyWords = l => { const k = keyList(l), s = (l.words||[]).filter(w => k.includes(w.e)); return s.length >= 5 ? s : (l.words||[]); };
const bankword = w => w.e.replace(/\s*\((?:n|v|adj)\.\)/g,'').replace(/\s*\([^)]*\)/g,'').replace(/\s+(sth|sb)(\/(sth|sb))?\b/g,'').replace(/\bone’s\b/,'one’s').trim();
const headword = w => w.e.replace(/\s*\((?:n|v|adj)\.\)/g,'');
const gapped = (w, mark = '<span class="gap">______</span>') => { const a = ans(w), i = w.x.toLowerCase().indexOf(a.toLowerCase()); return i < 0 ? esc(w.x) : esc(w.x.slice(0, i)) + mark + esc(w.x.slice(i + a.length)); };
/* English-only classes (shared/english-meanings.js: 10K C1, 12K Matura and their first lessons): an English explanation in place of the Hungarian */
const enOnly = l => !!(window.EXTRA_EN && EXTRA_EN[BOOK] && (!(window.EXTRA_EN_LESSONS || {})[BOOK] || EXTRA_EN_LESSONS[BOOK].includes(l.id)));
const meaning = (w, l = cur) => { if (!enOnly(l)) return w.h; const d = EXTRA_EN[BOOK]; return d[l.id + ':' + w.e] || d[w.e] || 'e.g. ' + w.x.replace(ans(w), '…'); };
const huCls = (l = cur) => enOnly(l) ? 'hu en' : 'hu';
const nStud = () => Math.max(1, Math.min(40, parseInt($('nStud').value) || 1));
try { const v = localStorage.getItem('poc-pioneer-n'); if (v) $('nStud').value = v; } catch(e){}
$('nStud').addEventListener('input', () => { try { localStorage.setItem('poc-pioneer-n', nStud()); } catch(e){} render(); });

function renderNav(){
  $('nav').innerHTML = P.modules.map(m => `<h3>${m.icon} ${FIRST ? '' : 'Module ' + m.n + ': '}${esc(m.title)}</h3>` + m.lessons.map(l =>
    l.kind === 'practice' ? `<button type="button" class="pr" data-l="${l.id}" aria-current="${l.id===cur.id}">↳ Practice<small>key words · app · speaking</small></button>`
    : l.kind === 'review' ? `<button type="button" data-l="${l.id}" aria-current="${l.id===cur.id}">🎲 Module ${m.n} review<small>games before the module test</small></button>`
    : `<button type="button" data-l="${l.id}" aria-current="${l.id===cur.id}">${l.code} · ${esc(l.title)}<small>${ppOf(l)}</small></button>`).join('')
    + (m.grammar ? `<button type="button" data-l="${m.grammar.id}" aria-current="${m.grammar.id===cur.id}">✏️ Grammar<small>${esc(m.grammar.title)}</small></button>` : '')).join('')
    + (FIRST ? '' : `<p class="soon">Other modules: coming next</p>`);
}
function render(){
  renderNav();
  if (cur.gram) return renderGrammar();
  const l = cur, n = nStud(), groups = Math.ceil(n / 4), pairs = Math.ceil(n / 2);
  const games = [
    ['words','🔤 Key words on the board',`All ${keyWords(l).length} words at once, so students can look up and use them. Meanings on / off.`],
    ['flash','🃏 Flash cards',(FIRST ? 'Word' : 'Key words') + ' → meaning + example. Click or → for the next card.'],
    ['quiz','🏆 Quiz Show','Team A vs Team B: gapped sentences, 3 options.'],
    ['explain','🔥 Hot seat','One player sits with their back to the board; the team explains the words in 60 s.'],
    ['mystery','🔤 Mystery Word','Letters appear one by one – buzz in!'],
    ...(l.collocations ? [['sort','🧩 Collocation Sort','Put each phrase in the right column.']] : []),
    ['caller','🎱 Bingo caller',`Calls the ${enOnly(l) ? 'English explanations' : 'Hungarian meanings'} for the printed bingo cards.`]].filter(g => bingoPool(l).length >= 16 || !['caller','mystery'].includes(g[0]));
  const prints = [
    ['ws','📄 Worksheet + key',`${n} student copies + 1 key`, n + 1],
    ['bingo','🎱 Bingo cards',`${n} different cards (2 per page)`, Math.ceil(n / 2)],
    ['cards','✂️ Explain-it cards',`${groups} set${groups>1?'s':''} (1 per group of 4)`, groups * 2],
    ['speak','💬 Speaking cards',`${pairs} set${pairs>1?'s':''} (1 per pair)`, pairs],
    ['exit', l.exit ? '🎟️ About me cards' : '🎟️ Exit tickets',`${n} ${l.exit ? 'cards' : 'tickets'} (4 per page)`, Math.ceil(n / 4)],
    ...(l.roles ? [['roles','🎭 Role-play cards',`${pairs} set${pairs>1?'s':''} (1 per pair: candidate + examiner)`, pairs * Math.ceil(l.roles.length / 4)]] : []),
    ...(l.reading ? [['read','📖 Reading handout + key',`${n} student copies + 1 key`, n + 1]] : [])].filter(p => bingoPool(l).length >= 16 || !['bingo','cards'].includes(p[0]));
  $('main').innerHTML = `
  <section><div class="lt"><h2>${l.kind==='review' ? '' : l.code + ' · '}${esc(l.title)}</h2><span class="pages">${FIRST ? esc(ppOf(l)) : l.kind==='review' ? 'End of Module ' + esc(l.code) : (l.kind==='practice' ? 'Practice · coursebook ' : 'Coursebook ') + ppOf(l)}</span></div><p class="topic">${esc(l.topic)}</p></section>
  <section><h3 style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">45-minute lesson plan <button class="btn" type="button" id="pvOpen">📽 Show on the projector</button></h3><table class="plan">${l.plan.map((p, k) => `<tr><td>${p.t} min${p.o ? '<br><small>⏭ can skip</small>' : ''}</td><td>${esc(p.s)}${p.b ? `<br><small>📖 ${esc(p.b)}</small>` : ''}</td><td>${esc(p.d)}${stepBtns(l, p, k, [...games.map(g => g[0]), ...(l.task ? ['task'] : []), ...(l.reading ? ['reading'] : [])])}</td></tr>`).join('')}</table></section>
  <section><h3>🎬 Games to project</h3><div class="grid">${games.map(g => `<button type="button" class="tile" data-game="${g[0]}"><b>${g[1]}</b><span>${g[2]}</span></button>`).join('')}</div></section>
  <section><h3>🖨️ Print for ${n} student${n>1?'s':''}</h3><div class="grid">${prints.map(p => `<button type="button" class="tile" data-print="${p[0]}"><b>${p[1]}</b><span>${p[2]}</span><br><span class="n">${p[3]} page${p[3]>1?'s':''}</span></button>`).join('')}</div></section>
  ${l.task ? `<section><h3 style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">✍️ Writing task <button class="btn" type="button" data-game="task">📽 Project the task</button></h3><p class="topic" style="white-space:pre-line;margin:0">${esc(l.task)}</p></section>` : ''}
  ${l.roles ? `<section><h3>🎭 Role plays (print the cards above)</h3>${l.roles.map((r, k) => `<p class="topic" style="margin:0 0 10px"><b>${k + 1}. ${esc(r.t)}</b><br>Candidate: ${r.c.map(esc).join(' · ')}<br><i>Examiner: ${esc(r.x)}</i></p>`).join('')}</section>` : ''}
  ${l.reading ? `<section><h3 style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">📖 Reading Part ${l.reading.part}: ${esc(l.reading.title)} <button class="btn" type="button" data-game="reading">📽 Project the reading</button></h3><p class="topic" style="margin:0 0 8px"><b>${esc(l.reading.ins)}</b></p><div class="rdtx">${readingText(l.reading)}</div>${readingItems(l.reading, false)}<details style="margin-top:10px"><summary><b>🗝 Key</b></summary>${readingKey(l.reading)}</details></section>` : ''}
  <section><h3>Words in this lesson (${l.words.length})</h3>${keyList(l).length ? `<p class="topic" style="margin:0 0 10px">★ = the ${keyWords(l).length} key words – the class games (flash cards, Quiz Show, Hot seat, Mystery Word) use only these. The full list is in the Extra Practice app.</p>` : ''}<ul class="words">${l.words.map(w => `<li>${keyList(l).includes(w.e) ? '★ ' : ''}<b>${esc(w.e)}</b> – <i>${esc(meaning(w))}</i></li>`).join('')}</ul></section>`;
}
/* own exam-format reading: {part:2|3|4, title, ins, text:[paragraphs; [1] marks a gap · part 3: the four texts A–D], items:[sentences A–H | questions], key:[letters | answers]}
   part 3 also has heads:{0:'In which text does the writer …', 3:'Which text says the following?'} – the line above question 1, 4 … */
const readingText = r => r.text.map((p, i) => `<p>${r.part === 3 ? `<b class="rdlet">${'ABCD'[i]}</b>` : ''}${esc(p).replace(/\[(\d)\]/g, '<b class="rdgap">$1 ____</b>')}</p>`).join('');
const readingItems = (r, lines) => r.part === 2 ? `<ol type="A" class="rdit">${r.items.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`
  : r.part === 3 ? r.items.map((x, i) => `${(r.heads||{})[i] ? `${i ? '</ol>' : ''}<p class="rdhd"><b>${esc(r.heads[i])}</b></p><ol class="rdit" start="${i + 1}">` : i ? '' : '<ol class="rdit">'}<li>${esc(x)} <span class="rdbox"></span></li>`).join('') + '</ol>'
  : `<ol class="rdit">${r.items.map(x => `<li>${esc(x)}${lines ? '<div class="rdln"></div>' : ''}</li>`).join('')}</ol>`;
const readingKey = r => `<p>${r.key.map((k, i) => `<b>${i + 1}</b> ${esc(k)}`).join(r.part === 4 ? '<br>' : ' &nbsp;·&nbsp; ')}</p>${r.why ? `<p class="topic">${esc(r.why)}</p>` : ''}`;
function renderGrammar(){
  const g = cur, n = nStud();
  $('main').innerHTML = `<section><div class="lt"><h2>${ML} ${g.mod.n} grammar</h2><span class="pages">${esc(g.title)}</span></div></section>
  <section><h3>Rules in a nutshell</h3><ul>${g.rules.map(r => `<li style="margin:6px 0">${esc(r)}</li>`).join('')}</ul></section>
  <section><h3>🎬 Game to project</h3><div class="grid"><button type="button" class="tile" data-game="gquiz"><b>🏆 Grammar Quiz Show</b><span>Team A vs Team B: choose the right verb form.</span></button></div></section>
  <section><h3>🖨️ Print for ${n} student${n>1?'s':''}</h3><div class="grid"><button type="button" class="tile" data-print="gws"><b>📄 Grammar worksheet + key</b><span>${n} student copies + 1 key</span><br><span class="n">${n + 1} pages</span></button></div></section>
  <section><h3>Sentences (${g.items.length})</h3><ol>${g.items.map(it => `<li style="margin:4px 0">${esc(it.s)} → <b>${esc(it.two ? it.two.join(' … ') : it.a[0])}</b></li>`).join('')}</ol></section>`;
}
document.addEventListener('click', e => {
  const sb = e.target.closest('main [data-sg],main [data-sbk]');
  if (sb){ if (sb.dataset.sbk) openBookAt(sb.dataset.sbk); else openStepGame(sb.dataset.sg, cur.plan[+sb.dataset.si]); return; }
  const b = e.target.closest('[data-l],[data-game],[data-print],#pvOpen'); if (!b) return;
  if (b.dataset.l){ cur = lessons.find(x => x.id === b.dataset.l); history.replaceState(null, '', '#' + cur.id); render(); scrollTo(0, 0); }
  else if (b.id === 'pvOpen') openPlan(0);
  else if (b.dataset.game) openGame(b.dataset.game);
  else if (b.dataset.print) doPrint(b.dataset.print);
});

/* ---------- projector games ---------- */
let G = null; const team = {A:0, B:0, turn:'A'};
function scoreHTML(){ return `<div class="score"><div class="${team.turn==='A'?'turn':''}">Team A: ${team.A}</div><div class="${team.turn==='B'?'turn':''}">Team B: ${team.B}</div></div>`; }
function openGame(kind, opt){
  team.A = team.B = 0; team.turn = 'A';
  const l = cur, words = shuffle(l.words ? (kind === 'caller' ? l.words : keyWords(l)) : l.items);
  G = {kind, i:0, words};
  if (kind === 'gquiz') G.words = shuffle(cur.items);
  if (kind === 'words'){ G.words = l.words ? keyWords(l) : []; G.mean = !!(opt && opt.mean); G.one = new Set(); }
  $('pTitle').textContent = {task:'Writing task', reading:'Reading', gquiz:'Grammar Quiz Show', words:'Key words', flash:'Flash cards', quiz:'Quiz Show', explain:'Hot seat', mystery:'Mystery Word', sort:'Collocation Sort', caller:'Bingo caller'}[kind] + ' · ' + l.code + ' ' + l.title;
  $('proj').classList.add('on'); drawGame();
}
function drawGame(){
  if (G && G.kind === 'plan'){ drawPlan(); return; }
  const g = G, w = g.words[g.i % g.words.length], B = $('pBody'), X = $('pExtra');
  X.innerHTML = '';
  if (g.kind === 'task'){ B.innerHTML = `<div class="mid" style="text-align:left;white-space:pre-line;max-width:1100px;margin:0 auto;line-height:1.5">${esc(cur.task || '')}</div>`; fitProj(B, 20); return; }
  if (g.kind === 'reading'){ const r = cur.reading; if (!r) return;
    X.innerHTML = `<button class="btn o" type="button" id="rdKey">${g.key ? 'Hide the key' : '🗝 Show the key'}</button>`;
    B.innerHTML = `<div class="rdproj"><div class="rdtx">${readingText(r)}</div><div>${g.key ? `<div class="rdkey">${readingKey(r)}</div>` : ''}${readingItems(r, false)}</div></div>`;
    fitProj(B, 16); $('rdKey').onclick = () => { g.key = !g.key; drawGame(); }; return; }
  if (g.kind === 'words'){   /* every key word at once; a tap on a word shows or hides its meaning */
    X.innerHTML = `<button class="btn o" type="button" id="wbM">${g.mean ? 'Hide the meanings' : '💡 Show the meanings'}</button>`;
    B.innerHTML = `<div class="wboard ${enOnly(cur) ? 'en' : ''} ${g.words.length > 24 ? 'many' : ''}">${g.words.map((x, k) => { const on = g.mean !== g.one.has(k); return `<button type="button" class="wb ${on ? 'on' : ''}" data-wb="${k}"><b>${esc(headword(x))}</b>${on ? `<span>${esc(meaning(x))}</span>` : ''}</button>`; }).join('')}</div>`;
    fitProj(B, 13);
    $('wbM').onclick = () => { g.mean = !g.mean; g.one.clear(); drawGame(); };
    B.querySelectorAll('[data-wb]').forEach(b => b.onclick = () => { const k = +b.dataset.wb; if (g.one.has(k)) g.one.delete(k); else g.one.add(k); drawGame(); });
    return; }
  if (g.kind === 'flash'){
    const last = g.i % g.words.length === g.words.length - 1;
    X.innerHTML = `${g.i % g.words.length + 1} / ${g.words.length} <button class="btn o" type="button" id="allW">🔤 All the words</button>`;
    B.innerHTML = `<div class="big">${esc(headword(w))}</div><div id="back" style="visibility:${g.show?'visible':'hidden'}"><p class="mid ${huCls()}">${esc(meaning(w))}</p><p class="mid sent">${esc(w.x)}</p></div>
      <p><button class="btn o" type="button" id="say">🔊 Listen</button> <button class="btn" type="button" id="flip">${g.show ? (last ? 'All the words ➜' : 'Next ➜') : 'Show meaning'}</button></p>`;
    const board = () => { const {back, restore} = g; openGame('words'); G.back = back; G.restore = restore; };   /* after the last card: all the words stay on the board */
    $('allW').onclick = board;
    $('flip').onclick = () => { if (g.show && last) return board(); if (g.show){ g.show = false; g.i++; } else g.show = true; drawGame(); };
    $('say').onclick = () => say(headword(w));
  } else if (g.kind === 'gquiz'){
    X.innerHTML = scoreHTML();
    if (g.i >= g.words.length){ B.innerHTML = `<div class="big">🏁 ${team.A===team.B ? 'It’s a draw!' : 'Team ' + (team.A>team.B?'A':'B') + ' wins!'}</div><p class="mid">${team.A} : ${team.B}</p>`; return; }
    const it = g.words[g.i], opts = shuffle(it.o.map((o, k) => ({o, ok:k === 0})));
    B.innerHTML = `<p style="font-weight:800;color:var(--soft)">Question ${g.i+1} / ${g.words.length} · Team ${team.turn}</p><div class="mid">${esc(it.s).replace(/___/g, '<span class="gap">______</span>')}</div>
      <div class="opts" style="grid-template-columns:repeat(2,minmax(220px,1fr))">${opts.map(o => `<button type="button" class="opt" data-ok="${o.ok}">${esc(o.o)}</button>`).join('')}</div><p id="after"></p>`;
    B.querySelectorAll('.opt').forEach(o => o.onclick = () => {
      if (g.done) return; g.done = true;
      const ok = o.dataset.ok === 'true'; o.classList.add(ok ? 'ok' : 'no'); B.querySelector('[data-ok="true"]').classList.add('ok');
      if (ok) team[team.turn]++; $('pExtra').innerHTML = scoreHTML();
      $('after').innerHTML = `<button class="btn" type="button" id="nx" style="margin-top:16px">Next ➜</button>`;
      $('nx').onclick = () => { g.done = false; g.i++; team.turn = team.turn === 'A' ? 'B' : 'A'; drawGame(); };
    });
  } else if (g.kind === 'quiz'){
    X.innerHTML = scoreHTML();
    if (g.i >= 12){ B.innerHTML = `<div class="big">🏁 ${team.A===team.B ? 'It’s a draw!' : 'Team ' + (team.A>team.B?'A':'B') + ' wins!'}</div><p class="mid">${team.A} : ${team.B}</p><button class="btn" type="button" id="again">Play again</button>`; $('again').onclick = () => openGame('quiz'); return; }
    const others = shuffle(cur.words.filter(x => ans(x).toLowerCase() !== ans(w).toLowerCase())).slice(0, 2);
    const opts = shuffle([w, ...others]);
    B.innerHTML = `<p style="font-weight:800;color:var(--soft)">Question ${g.i+1} / 12 · Team ${team.turn}</p><div class="mid">${gapped(w)}</div>
      <div class="opts">${opts.map(o => `<button type="button" class="opt" data-ok="${o===w}">${esc(ans(o))}</button>`).join('')}</div><p id="after"></p>`;
    B.querySelectorAll('.opt').forEach(o => o.onclick = () => {
      if (g.done) return; g.done = true;
      const ok = o.dataset.ok === 'true'; o.classList.add(ok ? 'ok' : 'no');
      B.querySelector('[data-ok="true"]').classList.add('ok');
      if (ok) team[team.turn]++;
      $('pExtra').innerHTML = scoreHTML();
      $('after').innerHTML = `<span class="mid ${huCls()}">${esc(meaning(w))}</span><br><button class="btn" type="button" id="nx" style="margin-top:16px">Next ➜</button>`;
      $('nx').onclick = () => { g.done = false; g.i++; team.turn = team.turn === 'A' ? 'B' : 'A'; drawGame(); };
    });
  } else if (g.kind === 'explain'){
    X.innerHTML = scoreHTML();
    B.innerHTML = `<p style="font-weight:800;color:var(--soft)">Team ${team.turn}: one player sits with their back to the board. The team explains ${enOnly(cur) ? 'it in English' : '– no Hungarian'}, don’t say the word!</p>
      <div class="big" id="ew" style="filter:${g.running?'none':'blur(18px)'}">${esc(headword(w))}</div><div class="timer" id="tm">${g.left ?? 60}</div>
      <p><button class="btn" type="button" id="go">${g.running ? '✔ Guessed!' : '▶ Start 60 s'}</button> <button class="btn o" type="button" id="skip">Skip</button> <button class="btn o" type="button" id="endt">End turn</button></p>`;
    $('go').onclick = () => { if (!g.running){ g.running = true; g.left = 60; g.t = setInterval(() => { g.left--; const t = $('tm'); if (t) t.textContent = g.left; if (g.left <= 0){ endTurn(); } }, 1000); drawGame(); } else { team[team.turn]++; g.i++; drawGame(); } };
    $('skip').onclick = () => { g.i++; drawGame(); };
    $('endt').onclick = endTurn;
  } else if (g.kind === 'mystery'){
    const word = headword(w), letters = [...word];
    if (g.shown == null){ g.shown = 0; clearInterval(g.t); const tid = g.t = setInterval(() => { if (G !== g || g.t !== tid){ clearInterval(tid); return; } g.shown++; const sp = $('pBody').querySelectorAll('.letters span'); const order = g.order; const el = order && g.shown <= order.length ? sp[order[g.shown-1]] : null; if (el) el.textContent = letters[order[g.shown-1]]; else clearInterval(tid); }, 2200); g.order = shuffle(letters.map((c, i) => c === ' ' || c === '-' || c === '’' ? -1 : i).filter(i => i >= 0)); }
    X.textContent = `${g.i % g.words.length + 1} / ${g.words.length}`;
    B.innerHTML = `<div class="letters">${letters.map((c, i) => c === ' ' ? '<span class="sp"></span>' : `<span>${c === '-' || c === '’' ? c : (g.order.indexOf(i) < g.shown && g.order.indexOf(i) >= 0 ? esc(c) : '')}</span>`).join('')}</div>
      <p id="hint" class="mid ${huCls()}" style="visibility:hidden">${esc(meaning(w))}</p>
      <p><button class="btn o" type="button" id="hb">💡 ${enOnly(cur) ? 'Hint' : 'Hungarian hint'}</button> <button class="btn" type="button" id="rv">Reveal</button> <button class="btn o" type="button" id="nx">Next ➜</button></p>`;
    $('hb').onclick = () => $('hint').style.visibility = 'visible';
    $('rv').onclick = () => { clearInterval(g.t); $('pBody').querySelectorAll('.letters span:not(.sp)').forEach((s, k) => { const idx = [...letters.keys()].filter(i => letters[i] !== ' ')[k]; s.textContent = letters[idx]; }); $('hint').style.visibility = 'visible'; };
    $('nx').onclick = () => { clearInterval(g.t); g.i++; g.shown = null; drawGame(); };
  } else if (g.kind === 'sort'){
    const cols = Object.keys(cur.collocations);
    if (!g.items){ g.items = shuffle(cols.flatMap(c => cur.collocations[c].map(p => ({c, p, at:null})))); g.sel = null; }
    B.innerHTML = `<p class="mid">Click a phrase, then click its verb.</p>
      <div class="chips">${g.items.map((it, k) => it.at ? '' : `<button type="button" class="chip ${g.sel===k?'sel':''}" data-k="${k}">${esc(it.p)}</button>`).join('')}</div>
      <div class="sortcols" style="grid-template-columns:repeat(${cols.length},1fr)">${cols.map(c => `<div class="sortcol" data-c="${c}"><h3>${c}</h3><div class="chips">${g.items.map((it, k) => it.at === c ? `<button type="button" class="chip ${g.check ? (it.c===c?'ok':'no') : ''}" data-k="${k}">${esc(it.p)}</button>` : '').join('')}</div></div>`).join('')}</div>
      <p><button class="btn" type="button" id="chk">Check</button> <button class="btn o" type="button" id="rs">Start again</button></p>`;
    B.querySelectorAll('.chip').forEach(ch => ch.onclick = ev => { ev.stopPropagation(); const k = +ch.dataset.k; if (g.items[k].at){ g.items[k].at = null; g.check = false; } else g.sel = k; drawGame(); });
    B.querySelectorAll('.sortcol').forEach(col => col.onclick = () => { if (g.sel == null) return; g.items[g.sel].at = col.dataset.c; g.sel = null; g.check = false; drawGame(); });
    $('chk').onclick = () => { g.check = true; drawGame(); };
    $('rs').onclick = () => { g.items = null; g.check = false; drawGame(); };
  } else if (g.kind === 'caller'){
    const pool = bingoPool(cur);
    if (!g.calls){ g.calls = shuffle(pool); g.i = 0; }
    const c = g.calls[g.i];
    X.textContent = `${g.i + 1} / ${g.calls.length}`;
    B.innerHTML = c ? `<div class="${enOnly(cur) ? 'mid hu en' : 'big hu'}">${esc(meaning(c))}</div><p class="mid sent" id="sol" style="visibility:hidden">${esc(headword(c))}</p>
      <p><button class="btn o" type="button" id="sv">Show the ${enOnly(cur) ? 'word' : 'English'}</button> <button class="btn" type="button" id="nx">Next ➜</button></p>
      <p style="color:var(--soft)">Called so far: ${g.calls.slice(0, g.i).map(x => esc(headword(x))).join(' · ') || '–'}</p>` : `<div class="big">All words called</div>`;
    if (c){ $('sv').onclick = () => $('sol').style.visibility = 'visible'; $('nx').onclick = () => { g.i++; drawGame(); }; }
  }
}
/* long tasks and texts: make the letters smaller until everything fits on the projector (not below min px – then it scrolls from the top) */
function fitProj(B, min){ const el = B.firstElementChild; if (!el) return; let f = parseFloat(getComputedStyle(el).fontSize);
  while (f > min && B.scrollHeight > B.clientHeight + 1){ f -= 1; el.style.fontSize = f + 'px'; } B.scrollTop = 0; }
addEventListener('resize', () => { if (G && ['task', 'reading', 'words'].includes(G.kind)) drawGame(); });
function endTurn(){ clearInterval(G.t); G.running = false; G.left = 60; team.turn = team.turn === 'A' ? 'B' : 'A'; G.i++; drawGame(); }
/* ▶ each plan step opens its own projector material, so you go down the list as the lesson follows */
const STEP_GAMES = [[/Project the task|Writing Task \d/i,'task'],[/Project the reading/i,'reading'],[/Grammar Quiz Show/i,'gquiz'],[/Flash cards/i,'flash'],[/Flash cards|key words/i,'words'],[/(?<!Grammar )Quiz Show/i,'quiz'],[/Hot seat/i,'explain'],[/Collocation Sort/i,'sort'],[/Mystery Word/i,'mystery'],[/bingo/i,'caller']];
const STEP_IWB = XM.iwb || '';
const gramOf = l => l.gram ? l : lessons.find(x => x.gram && x.mod && l.mod && x.mod.n === l.mod.n) || null;
function stepGamesOf(l, p, have){
  const txt = p.s + ' ' + p.d, out = [];
  STEP_GAMES.forEach(([re, k]) => { if (!out.includes(k) && re.test(txt) && (k === 'gquiz' ? !!gramOf(l) : have.includes(k))) out.push(k); });
  if (out.includes('gquiz')) { const q = out.indexOf('quiz'); if (q >= 0 && !/(?<!Grammar )Quiz Show/i.test(txt.replace(/Grammar Quiz Show/gi, ''))) out.splice(q, 1); }
  return out;
}
function stepBtns(l, p, k, have){
  const gs = stepGamesOf(l, p, have), ref = p.b && STEP_IWB && l.mod ? p.b : '';
  if (!gs.length && !ref) return '';
  return `<div class="stp">${gs.map(g => `<button type="button" data-sg="${g}" data-si="${k}" title="Open on the projector">▶ ${GAME_NAMES[g] || g}</button>`).join('')}${ref ? `<button type="button" data-sbk="${esc(ref)}" title="Opens the book at this module – turn to the page">📖 ${esc(ref)}</button>` : ''}</div>`;
}
function openStepGame(kind, p){
  if (kind !== 'gquiz'){ openGame(kind); return; }
  const g = gramOf(cur); if (!g) return;
  const keep = cur; cur = g; openGame('gquiz'); G.restore = keep;
  const r = /sentences (\d+)[–-](\d+)/.exec(p ? p.d : '');
  if (r){ G.words = shuffle(g.items.slice(+r[1] - 1, +r[2])); G.i = 0; drawGame(); }
}
function openBookAt(ref){
  const n = cur && cur.mod ? cur.mod.n : 0; if (!STEP_IWB || !n) return;
  const url = STEP_IWB + 'SB/Module' + n + '.html';
  let w = null; try { w = window.open('', 'lhBook'); } catch(e){}
  if (!w) return;
  let blank = false; try { blank = !w.location.href || w.location.href === 'about:blank'; } catch(e){}
  let at = ''; try { at = sessionStorage.getItem('lhBookAt') || ''; } catch(e){}
  if (blank || at !== url){ w.location.href = url; try { sessionStorage.setItem('lhBookAt', url); } catch(e){} }   /* the same module stays where the teacher turned it */
  try { w.focus(); } catch(e){}
}
function closeGame(){ if (G) clearInterval(G.t); const back = G && G.back; if (G && G.restore) cur = G.restore; if (PV) clearInterval(PV.t); PV = null; G = null;
  if (back){ openPlan(back.i); return; }   /* a game opened from the full-size plan goes back to it */
  $('proj').classList.remove('on'); if (document.fullscreenElement) document.exitFullscreen(); }
$('pClose').onclick = closeGame;
$('pFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('proj').requestFullscreen && $('proj').requestFullscreen();
document.addEventListener('keydown', e => {
  if (!G) return;
  if (G.kind === 'plan'){ if (e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); $('pvNext').click(); } if (e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); $('pvPrev').click(); } if (e.key === ' '){ e.preventDefault(); $('pvRun').click(); } }
  if (e.key === 'Escape' && !document.fullscreenElement){ closeGame(); return; }
  if (G.kind === 'flash' && (e.key === 'ArrowRight' || e.key === ' ')){ e.preventDefault(); $('flip').click(); }
  if (G.kind === 'flash' && e.key === 'ArrowLeft'){ G.show = false; G.i = Math.max(0, G.i - 1); drawGame(); }
});
/* ---------- the lesson plan, full size on screen (📺) – steps, timer, games ---------- */
const GAME_NAMES = {task:'✍️ Writing task', reading:'📖 Reading', flash:'🃏 Flash cards', words:'🔤 All key words', quiz:'🏆 Quiz Show', explain:'🔥 Hot seat', mystery:'🔍 Mystery Word', sort:'🧩 Collocation Sort', caller:'🎱 Bingo caller', gquiz:'✏️ Grammar Quiz Show'};
let PV = null;
function openPlan(step){
  const l = cur; if (!l.plan) return;
  PV = {i:step || 0, left:(l.plan[step || 0].t) * 60, run:false, t:null};
  G = {kind:'plan'}; $('pTitle').textContent = '📽 Lesson plan · ' + (l.kind === 'review' ? '' : l.code + ' ') + l.title;
  $('proj').classList.add('on'); drawPlan();
}
function pvTick(){ if (!PV || !PV.run) return; PV.left--; drawPlanTimer(); }
function drawPlanTimer(){
  const s = Math.abs(PV.left), mm = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const el = $('pvTm'); if (el){ el.textContent = (PV.left < 0 ? '⏰ ' + mm + ' over' : '⏱ ' + mm + ' left') + (PV.run ? '' : ' · paused'); el.classList.toggle('up', PV.left < 0); }
  $('pExtra').textContent = `Step ${PV.i + 1} / ${cur.plan.length}`;
}
function drawPlan(){
  const l = cur, games = [...new Set([...document.querySelectorAll('main .tile[data-game], main .btn[data-game]')].map(b => b.dataset.game))];
  let at = 0;
  $('pBody').innerHTML = `<div class="pv">${l.plan.map((p, k) => { const from = at; at += p.t;
      return `<div class="st ${k === PV.i ? 'now' : k < PV.i ? 'done' : ''}" data-st="${k}"><span class="mn">${p.t} min<br><small style="font-weight:600;color:var(--soft)">${from}–${at}′</small></span><b>${esc(p.s)}${p.o ? ' <small style="font-weight:700;color:#b45309">⏭ can skip</small>' : ''}${p.b ? `<br><small style="font-weight:600;color:var(--soft)">📖 ${esc(p.b)}</small>` : ''}</b><span>${esc(p.d)}</span>${k === PV.i ? stepBtns(l, p, k, games) : ''}</div>`; }).join('')}
    <div class="tm" id="pvTm"></div>
    <div class="tools"><button class="btn o" id="pvPrev" type="button">◀ Previous step</button><button class="btn" id="pvRun" type="button">${PV.run ? '⏸ Pause' : '▶ Start timer'}</button><button class="btn o" id="pvNext" type="button">Next step ▶</button></div>
    ${games.length ? `<div class="tools">${games.map(g => `<button class="btn o" type="button" data-pvg="${g}">${GAME_NAMES[g] || g}</button>`).join('')}</div>` : ''}</div>`;
  drawPlanTimer();
  const go = k => { PV.i = Math.max(0, Math.min(l.plan.length - 1, k)); PV.left = l.plan[PV.i].t * 60; drawPlan(); };
  $('pvPrev').onclick = () => go(PV.i - 1); $('pvNext').onclick = () => go(PV.i + 1);
  $('pvRun').onclick = () => { PV.run = !PV.run; clearInterval(PV.t); if (PV.run) PV.t = setInterval(pvTick, 1000); drawPlan(); };
  document.querySelectorAll('[data-st]').forEach(e => e.onclick = () => go(+e.dataset.st));
  document.querySelectorAll('[data-pvg]').forEach(b => b.onclick = () => { const back = {...PV}; clearInterval(PV.t); PV = null; G = null; openGame(b.dataset.pvg); G.back = back; });
  document.querySelectorAll('.pv [data-sg]').forEach(b => b.onclick = ev => { ev.stopPropagation(); const back = {...PV}; clearInterval(PV.t); PV = null; G = null; openStepGame(b.dataset.sg, l.plan[+b.dataset.si]); if (G) G.back = back; });
  document.querySelectorAll('.pv [data-sbk]').forEach(b => b.onclick = ev => { ev.stopPropagation(); openBookAt(b.dataset.sbk); });
  const now = document.querySelector('.pv .st.now'); if (now) now.scrollIntoView({block:'nearest'});
}
function say(t){ try { const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e){} }

/* ---------- printables ---------- */
const bingoPool = l => { const seen = new Set(); return l.words.filter(w => { const k = headword(w).toLowerCase(); if (seen.has(k) || k.length > 26) return false; seen.add(k); return true; }); };
function head(title, l, name = true){ return `<h2>${esc(title)}</h2><div class="sub">${esc(P.book)} · ${l.code} · ${esc(l.title)}${l.pages ? ' · pp. ' + l.pages : ''}</div>${name ? '<div class="nm"><span>Name: ______________________</span><span>Class: ________</span><span>Date: __________</span></div>' : ''}`; }
function worksheet(l, key){
  const r = rng(l.id + 'ws'), pool = shuffle(l.words.filter(w => !w.col && ans(w).toLowerCase().slice(0,3) === bankword(w).toLowerCase().slice(0,3)), r);
  const half = pool.length >= 16 ? 8 : Math.ceil(pool.length / 2), m = pool.slice(0, half), gap = pool.slice(half, half + 8), hus = shuffle(m, r), letters = 'abcdefgh';
  let h = head(key ? 'Answer key' : 'Vocabulary practice', l, !key);
  h += `<h4>A. Match the English words with their ${enOnly(l) ? '' : 'Hungarian '}meanings.</h4><div class="mtab ${enOnly(l) ? 'en' : ''}">${m.map((w, i) => `<div>${i+1}. ${esc(headword(w))} ${key ? `<b>– ${letters[hus.indexOf(w)]}</b>` : '___'}</div><div>${letters[i]}) ${esc(meaning(hus[i], l))}</div>`).join('')}</div>`;
  h += `<h4>B. Complete the sentences with the words in the box. Change the form if necessary.</h4><div class="bank">${shuffle(gap, r).map(w => esc(bankword(w))).join(' &nbsp;·&nbsp; ')}</div>
    <ol>${gap.map(w => `<li>${key ? gapped(w, `<b><u>${esc(ans(w))}</u></b>`) : gapped(w, '________________')}</li>`).join('')}</ol>`;
  const q = l.questions.slice(0, 2);
  h += `<h4>C. Answer in full sentences. Use at least one word from this lesson in each answer.</h4><ol>${q.map(x => `<li>${esc(x)}<br>${key ? '<i>(own answers)</i>' : '______________________________________________________________________<br>______________________________________________________________________'}</li>`).join('')}</ol>`;
  return `<div class="pg">${h}</div>`;
}
function bingoCard(l, k){
  const pool = bingoPool(l), pick = shuffle(pool).slice(0, 16);
  return `<div class="bcard"><div class="t">BINGO · ${l.code} ${esc(l.title)} · card ${k}</div><table>${[0,1,2,3].map(r => `<tr>${pick.slice(r*4, r*4+4).map(w => `<td>${esc(headword(w))}</td>`).join('')}</tr>`).join('')}</table><div style="font-size:9pt;margin-top:2mm">Name: ____________________</div></div>`;
}
function printHTML(kind, l, n){ let html = '';
  if (kind === 'gws'){
    const g = l.gram ? l : lessons.find(x => x.gram && x.mod.n === l.mod.n); if (!g) return '';
    const items = shuffle(g.items, rng(g.id));
    const ws = key => `<div class="pg"><h2>${key ? 'Answer key' : 'Grammar practice'}</h2><div class="sub">${esc(P.book)} · ${ML} ${g.mod.n} · ${esc(g.title)}</div>${key ? '' : '<div class="nm"><span>Name: ______________________</span><span>Class: ________</span><span>Date: __________</span></div>'}
      <h4>${esc(g.ins || 'Complete the sentences with the correct form of the verbs in brackets.')}</h4><ol style="line-height:2.1">${items.map(it => `<li>${key ? (it.two ? esc(it.s).replace(/___/, `<b><u>${esc(it.two[0])}</u></b>`).replace(/___/, `<b><u>${esc(it.two[1])}</u></b>`) : esc(it.s).replace(/___/, `<b><u>${esc(it.a[0])}</u></b>`)) : esc(it.s).replace(/___/g, '__________')}</li>`).join('')}</ol></div>`;
    html = Array(n).fill(ws(false)).join('') + ws(true);
  } else if (kind === 'plan'){
    html = `<div class="pg">${head('Lesson plan – 45 minutes', l, false)}<p><b>Topic:</b> ${esc(l.topic)}</p><table class="plan" style="font-size:11pt">${l.plan.map(p => `<tr><td>${p.t} min${p.o ? '<br><small>⏭ can skip</small>' : ''}</td><td>${esc(p.s)}${p.b ? `<br><small>📖 ${esc(p.b)}</small>` : ''}</td><td>${esc(p.d)}</td></tr>`).join('')}</table>
      <h4>Key words</h4><p style="font-size:10.5pt;line-height:1.6">${keyWords(l).map(w => `<b>${esc(headword(w))}</b> (${esc(meaning(w, l))})`).join(' · ')}</p></div>`;
  } else if (kind === 'ws'){
    const one = worksheet(l, false); html = Array(n).fill(one).join('') + worksheet(l, true);
  } else if (kind === 'bingo'){
    for (let i = 0; i < n; i += 2) html += `<div class="pg"><div class="bingo">${bingoCard(l, i+1)}${i+1 < n ? bingoCard(l, i+2) : ''}</div></div>`;
  } else if (kind === 'cards'){
    const g = Math.ceil(n / 4), pool = bingoPool(l), pick = shuffle(pool, rng(l.id + 'cards')).slice(0, 32);
    for (let s = 1; s <= g; s++) for (let p = 0; p < 2; p++) html += `<div class="pg"><div class="set">Explain it! · ${l.code} · set ${s} of ${g} · page ${p+1}</div><div class="cut">${pick.slice(p*16, p*16+16).map(w => `<div>${esc(headword(w))}<small>${l.code} ${esc(l.title)}</small></div>`).join('')}</div></div>`;
  } else if (kind === 'speak'){
    const g = Math.ceil(n / 2);
    for (let s = 1; s <= g; s++) html += `<div class="pg"><div class="set">Speaking cards · ${l.code} · set ${s} of ${g}</div><div class="cut q">${l.questions.map(q => `<div>${esc(q)}<small>${l.code} ${esc(l.title)}</small></div>`).join('')}</div></div>`;
  } else if (kind === 'read'){
    const r = l.reading; if (!r) return '';
    const sheet = key => `<div class="pg rdpg${key && r.part === 3 ? ' rdsm' : ''}"><h2>Reading Part ${r.part}${key ? ' – KEY' : ''}</h2><div class="sub">${esc(P.book)} · ${esc(l.title)}</div>${key ? '' : '<div class="nm"><span>Name: ______________________</span><span>Class: ________</span><span>Date: __________</span></div>'}
      <h4>${esc(r.ins)}</h4>${key ? readingKey(r) : ''}<h3>${esc(r.title)}</h3>${readingText(r)}${readingItems(r, !key)}</div>`;
    html = Array(n).fill(sheet(false)).join('') + sheet(true);
  } else if (kind === 'roles'){
    const g = Math.ceil(n / 2), card = (r, k, who) => `<div><b>${who === 'c' ? '🧑‍🎓 Candidate' : '🧑‍🏫 Examiner'} · Role play ${k + 1}: ${esc(r.t)}</b><br>${who === 'c' ? '<ul style="margin:6px 0 0 18px;padding:0">' + r.c.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : esc(r.x)}<small>${l.code} ${esc(l.title)}</small></div>`;
    if (l.roles) for (let s = 1; s <= g; s++) html += `<div class="pg"><div class="set">Role-play cards · ${l.code} · set ${s} of ${g} · cut along the lines</div><div class="cut q roles">${l.roles.map((r, k) => card(r, k, 'c') + card(r, k, 'x')).join('')}</div></div>`;
  } else if (kind === 'exit'){
    const t = l.exit ? `<div><b>About me · ${l.code}</b><br>Name: ____________________<br>${l.exit.map(q => esc(q) + '<br>__________________________________').join('<br>')}</div>` : `<div><b>Exit ticket · ${l.code} ${esc(l.title)}</b><br>Name: ____________________<br>3 new words I learnt today:<br>1. ____________________<br>2. ____________________<br>3. ____________________<br>My sentence with one of them:<br>__________________________________<br>__________________________________<br>Today was: 😀 🙂 😐</div>`;
    for (let i = 0; i < n; i += 4) html += `<div class="pg"><div class="tix">${Array(Math.min(4, n - i)).fill(t).join('')}</div></div>`;
  }
  return html;
}
function doPrint(kind){ $('print').innerHTML = printHTML(kind, cur, nStud()); setTimeout(() => window.print(), 50); }
render();
/* one print job for a whole day (the hub's planner: 🖨 Print for the day): #print/<lesson>:<kinds>@<students>;… */
if (/^print\//.test(decodeURIComponent(location.hash.slice(1)))){
  let html = '';
  decodeURIComponent(location.hash.slice(1)).slice(6).split(';').forEach(p => {
    const [id, rest = ''] = p.split(':'), [ks = '', nn] = rest.split('@'), l = lessons.find(x => x.id === id); if (!l) return;
    const n = Math.max(1, Math.min(40, parseInt(nn) || nStud()));
    ks.split(',').filter(Boolean).forEach(k => { if (['bingo','cards'].includes(k) && bingoPool(l).length < 16) return; html += printHTML(k, l, n); });
  });
  $('print').innerHTML = html || '<div class="pg"><p>Nothing to print.</p></div>';
  setTimeout(() => window.print(), 600);
}
if (wantPlan() && cur.plan) openPlan(0);
/* #<lesson>/game/<kind>[/<from>-<to>] opens one game straight away – the hub's lesson screen shows it inside the lesson flow */
const GAME_ROUTE = /\/game\/([a-z]+)(?:\/(\d+)-(\d+))?(\/mean)?$/.exec(decodeURIComponent(location.hash));
if (GAME_ROUTE){
  const inHub = window.parent !== window;
  if (inHub) document.body.classList.add('embed');
  openStepGame(GAME_ROUTE[1], GAME_ROUTE[2] ? {d:`sentences ${GAME_ROUTE[2]}–${GAME_ROUTE[3]}`} : null);
  if (GAME_ROUTE[4] && G){ G.mean = true; drawGame(); }
  const close0 = closeGame;
  closeGame = function(){ close0(); if (inHub) try { parent.postMessage({lh:'close-game'}, location.origin); } catch(e){} };
  $('pClose').onclick = closeGame;
}

/* ---------- display window for the projector (#<lesson>/show), driven by the hub's lesson screen ---------- */
const SHOW = /\/show$/.test(decodeURIComponent(location.hash));
if (SHOW){
  document.body.classList.add('show');
  const S = {until:null, left:null};
  const scr = document.createElement('div'); scr.id = 'showScr';
  scr.innerHTML = '<h1 id="shT"></h1><div class="st" id="shS"></div><div class="tm" id="shM"></div><div class="bk" id="shB"></div><button class="btn o fs" type="button" id="shF">⛶ Full screen</button>';
  document.body.appendChild(scr);
  const title = () => { $('shT').textContent = (cur.kind === 'review' || cur.gram ? '' : cur.code + ' · ') + cur.title; };
  title();
  $('shF').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
  setInterval(() => { const el = $('shM'); if (S.until){ const s = Math.round((S.until - Date.now()) / 1000), a = Math.abs(s);
      el.textContent = (s < 0 ? '⏰ +' : '') + Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'); el.classList.toggle('up', s < 0); }
    else el.textContent = S.left != null ? Math.floor(S.left / 60) + ':' + String(S.left % 60).padStart(2, '0') : ''; }, 500);
  try {
    const ch = new BroadcastChannel('lh-lesson');
    ch.onmessage = e => { const m = e.data || {}; if (m.key && m.key !== BOOK) return;
      if (m.id){ const l = lessons.find(x => x.id === m.id); if (l && l !== cur){ cur = l; render(); title(); } }
      if (m.cmd === 'game'){ $('shB').style.display = 'none'; openGame(m.kind, m); if (m.range && cur.items){ G.words = shuffle(cur.items.slice(m.range[0] - 1, m.range[1])); G.i = 0; drawGame(); } }
      else if (m.cmd === 'blank'){ if (G) closeGame(); $('proj').classList.remove('on'); }
      else if (m.cmd === 'book'){ if (G) closeGame(); $('proj').classList.remove('on'); $('shB').textContent = '📖 ' + m.text; $('shB').style.display = m.text ? 'block' : 'none'; }
      else if (m.cmd === 'step'){ $('shS').textContent = m.title || ''; S.until = m.until || null; S.left = m.left; if (!m.book) $('shB').style.display = 'none'; else { $('shB').textContent = '📖 ' + m.book; $('shB').style.display = 'block'; } }
      else if (m.cmd === 'ping') ch.postMessage({cmd:'here', key:BOOK, id:cur.id});
    };
    ch.postMessage({cmd:'here', key:BOOK, id:cur.id});
  } catch(e){}
}
