/* 💻 Today's lesson – the students' laptop page of a class (link: today/#c=<class code>&u=<project>; &see=1 = the teacher looks, nothing is saved).
   Worksheets: anonymous (a random number per laptop, right / wrong at the first try). Exit tickets: with a name, only the teacher reads them. */
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const H = new URLSearchParams(location.hash.slice(1)), CODE = (H.get('c') || '').replace(/[^a-z0-9]/gi, ''), REF = (H.get('u') || '').replace(/[^a-z0-9]/gi, ''), SEE = H.get('see') === '1';
const KEY = 'sb_publishable_0yLz6cSdEZe4Pe7y9GKxUA_fAcsvmrO';
const store = {get(k, d){ try { const v = JSON.parse(localStorage.getItem('lh_td_' + k)); return v == null ? d : v; } catch(e){ return d; } }, set(k, v){ try { localStorage.setItem('lh_td_' + k, JSON.stringify(v)); } catch(e){} }};
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
let WHO = store.get('who', ''); if (!WHO){ WHO = uuid(); store.set('who', WHO); }
let sb = null, days = [], lesson = '', list = [], open = null, live = null, liveErr = 0, timer = null, left = 0;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const K = a => (SEE ? 'see_' : '') + lesson + '_' + a.id, st = a => store.get(K(a), {m:{}, done:false});
function put(a, s){ store.set(K(a), s); send(a, s); }
const sendT = {};
function send(a, s){ if (SEE || !sb) return; clearTimeout(sendT[a.id]); const l = lesson;
  sendT[a.id] = setTimeout(() => { sb.rpc('class_work_save', {p_code:CODE, p_lesson:l, p_act:a.id, p_who:WHO, p_marks:s.m, p_done:!!s.done}).then(() => {}, () => {}); }, s.done ? 50 : 1200); }
const same = (a, b) => { const n = s => String(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]$/, '').trim(); return n(a) === n(b); };

function loadData(ids){
  const books = [...new Set(ids.map(LHLap.book))], files = books.flatMap(b => [`${b}/data/${b}.js`, ...(/^pioneer/.test(b) ? [`${b}/data/key-words.js`, `${b}/data/practice.js`] : [])]);
  return files.reduce((p, f) => p.then(() => new Promise(ok => { const s = document.createElement('script'); s.src = '../' + f; s.onload = s.onerror = ok; document.head.appendChild(s); })), Promise.resolve());
}
async function start(){
  $('back').href = `../#c=${CODE}&u=${REF}${SEE ? '&see=1' : ''}`;
  const bad = t => { $('main').innerHTML = `<h2>${t}</h2><p>Please ask your teacher for the class page link.</p>`; };
  if (!CODE || !REF) return bad('This link doesn’t work');
  if (!window.supabase) return bad('No connection');
  sb = supabase.createClient(`https://${REF}.supabase.co`, KEY, {auth:{storageKey:'lh-today', persistSession:false, detectSessionInUrl:false}});
  const r = await sb.rpc('class_page', {p_code:CODE});
  if (r.error || !r.data) return bad('This link doesn’t work');
  $('cls').textContent = r.data.title || '';
  days = (r.data.laptops || []).filter(x => LHLap.book(x.id));
  await getLive();
  if (!days.length){ $('main').innerHTML = '<h2>Nothing for the laptops yet</h2><p>Your class page has everything else.</p>'; return; }
  await loadData(days.map(x => x.id));
  const t = today(), pick = [...days].reverse().find(x => x.d <= t) || days[0];
  const want = SEE && days.some(x => x.id === H.get('l')) ? H.get('l') : '';
  show(want || (live && days.some(x => x.id === live.lesson) ? live.lesson : pick.id));
  setInterval(tickLive, 8000);
}
async function getLive(){ try { const r = await sb.rpc('class_live', {p_code:CODE}); if (r.error){ liveErr++; live = null; } else { liveErr = 0; live = r.data || null; } } catch(e){ liveErr++; } }
async function tickLive(){
  if (document.hidden || liveErr > 3 || sim) return;
  const was = live ? live.lesson + '|' + live.step : ''; await getLive();
  const is = live ? live.lesson + '|' + live.step : ''; if (is === was) return;
  if (live && live.lesson !== lesson && !open && days.some(x => x.id === live.lesson)) return show(live.lesson);
  if (!open) home(); banner();
}
function show(id){
  lesson = id; open = null; list = LHLap.acts(id) || []; const f = LHLap.find(id);
  $('ttl').textContent = f ? f.l.title : 'Today’s lesson';
  const t = today(), upTo = days.filter(x => SEE || x.d <= t || x.id === id);
  $('pick').hidden = upTo.length < 2;
  $('pick').innerHTML = upTo.map(x => `<option value="${esc(x.id)}" ${x.id === id ? 'selected' : ''}>${esc(new Date(x.d + 'T12:00').toLocaleDateString('en-GB', {weekday:'short', day:'numeric', month:'short'}))} · ${esc((LHLap.find(x.id) || {l:{title:''}}).l.title)}</option>`).join('');
  if (!SEE && !store.get('in_' + id, 0)){ store.set('in_' + id, 1); } send({id:'open'}, {m:{}, done:false});
  if (SEE && parent !== window) parent.postMessage({lh:'see-lesson', id, steps:f ? f.l.plan.map(p => p.s) : []}, location.origin);
  home(); banner();
}
/* teacher's look inside the hub: the hub plays the teacher's step */
let sim = false;
if (SEE) addEventListener('message', e => { const m = e.data || {}; if (e.origin !== location.origin || m.lh !== 'see-step') return; sim = true; live = m.step < 0 ? null : {lesson, step:m.step}; if (!open) home(); banner(); });
$('pick').onchange = e => show(e.target.value);
const isNow = a => !!(live && live.lesson === lesson && live.step === a.at && !a.extra && !a.home);
function banner(){ const a = list.find(x => isNow(x) && !(open && x.id === open.id)), other = a && open && !isNow(open); $('now').hidden = !other;
  if (other){ $('now').innerHTML = `<span>The class is now doing: ${esc(a.t)}</span><button class="btn" type="button">Go there</button>`; $('now').querySelector('button').onclick = () => go(a); } }
function home(){
  stop(); open = null;
  const row = a => { const s = st(a); const inner = `<span class="i" aria-hidden="true">${a.icon}</span><span class="b"><b>${esc(a.t)}</b><small>${esc(a.k === 'exit' ? (a.home ? 'Homework · ' : '') + 'your teacher reads it' : a.k === 'speak' ? 'One laptop for two students' : a.k === 'roles' ? 'Each student uses their own laptop' : a.k === 'link' ? a.d : a.k === 'task' ? a.d : (a.items || []).length + ' questions')}</small></span><span class="s">${s.done ? '✓ Done' : isNow(a) ? 'Now ➜' : a.k === 'link' ? 'Open ↗' : 'Start'}</span>`;
    return `<button type="button" class="act ${isNow(a) ? 'now' : ''}" data-a="${a.id}">${inner}</button>`; };
  const sec = (t, x) => x.length ? `${t ? `<p class="sub">${t}</p>` : ''}${x.map(row).join('')}` : '';
  const main = list.filter(a => !a.extra && !a.home);
  $('main').innerHTML = (SEE && parent === window ? '<p class="soft">You are looking at the page as a teacher. Nothing you do here is saved for the class.</p>' : '') + (main.length ? '' : '<p>This lesson is mostly with the book. Keep your laptop closed until your teacher asks for it.</p>') + sec('', main) + sec('Homework', list.filter(a => a.home)) + sec('Finished early? Try these', list.filter(a => a.extra));
  document.querySelectorAll('[data-a]').forEach(b => b.onclick = () => go(list.find(a => a.id === b.dataset.a)));
  banner();
}
function stop(){ clearInterval(timer); timer = null; }
function go(a){
  if (a.k === 'link'){ put(a, {m:{}, done:true}); window.open(a.u, '_blank', 'noopener'); home(); return; }
  stop(); open = a; DRAW[a.k](a); banner(); scrollTo(0, 0);
}
function frame(a, body, hint){
  $('main').innerHTML = `<div class="top"><h2>${a.icon} ${esc(a.t)}</h2><button class="btn o" type="button" id="bk">☰ All activities</button></div>${hint ? `<p class="soft">${esc(hint)}</p>` : ''}<div id="bd">${body}</div><div id="ft"></div>`;
  $('bk').onclick = home;
}
/* score = right at the first try; "Do it again" only clears this laptop's answers, the class overview keeps the first try */
function finish(a, s){
  const n = a.items.length, ok = a.items.filter((x, i) => s.m[i]).length;
  $('ft').innerHTML = `<div class="done" role="status">✓ Finished – ${ok} of ${n} right at the first try.</div><div class="bar"><button class="btn" type="button" id="nx">Back to the lesson</button><button class="btn o" type="button" id="ag">Do it again</button></div>`;
  $('nx').onclick = home; $('ag').onclick = () => { store.set(K(a), {m:s.m, done:true, ok:{}}); DRAW[a.k](a); };
}
/* s.m = first tries {question:true|false}, s.ok = solved questions */
function answer(a, i, right){ const s = st(a); s.ok = s.ok || {}; if (!(i in s.m)) s.m[i] = right; if (right) s.ok[i] = 1; s.done = s.done || a.items.every((x, k) => s.ok[k]); put(a, s); return s; }
const solved = a => st(a).ok || {}, all = a => a.items.every((x, k) => solved(a)[k]);
const DRAW = {
  match(a){
    let sel = null; const right = LHLap.shuffle(a.items.map((x, i) => i), LHLap.rng(a.id + lesson + 'm'));
    frame(a, '', 'Click a word, then click its meaning.');
    const draw = no => { const ok = solved(a);
      $('bd').innerHTML = `<div class="two"><div>${a.items.map((x, i) => `<button type="button" class="op ${ok[i] ? 'ok' : sel === i ? 'sel' : ''}" data-w="${i}" ${ok[i] ? 'disabled' : ''}>${esc(x.q)}</button>`).join('')}</div><div>${right.map(i => `<button type="button" class="op ${ok[i] ? 'ok' : no === i ? 'no' : ''}" data-m="${i}" ${ok[i] ? 'disabled' : ''}>${ok[i] ? `<b>${esc(a.items[i].q)}</b> – ` : ''}${esc(a.items[i].a)}</button>`).join('')}</div></div>`;
      $('bd').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { sel = +b.dataset.w; draw(); });
      $('bd').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (sel == null) return; const k = +b.dataset.m, r = k === sel; answer(a, sel, r); if (r) sel = null; draw(r ? null : k); });
      if (all(a)) finish(a, st(a)); };
    draw();
  },
  gap(a){
    let cur = a.items.findIndex((x, i) => !solved(a)[i]), no = null; const bank = LHLap.shuffle(a.items.map((x, i) => i), LHLap.rng(a.id + lesson + 'b'));
    frame(a, '', 'Click the word that fits the marked sentence. You can choose another sentence by clicking it.');
    const draw = () => { const ok = solved(a);
      $('bd').innerHTML = `<div class="bank">${bank.map(i => `<button type="button" class="op ${ok[i] ? 'ok' : no === i ? 'no' : ''}" data-b="${i}" ${ok[i] ? 'disabled' : ''}>${esc(a.items[i].a)}</button>`).join('')}</div>${a.items.map((x, i) => `<div class="q ${ok[i] ? 'ok' : cur === i ? 'on' : ''}" data-q="${i}">${i + 1}. ${esc(x.pre)}<span class="gap">${ok[i] ? esc(x.a) : '&nbsp;'}</span>${esc(x.post)}</div>`).join('')}`;
      $('bd').querySelectorAll('[data-q]').forEach(d => d.onclick = () => { if (!ok[d.dataset.q]){ cur = +d.dataset.q; no = null; draw(); } });
      $('bd').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { if (cur < 0) return; const k = +b.dataset.b, r = same(a.items[k].a, a.items[cur].a); answer(a, cur, r); no = r ? null : k; if (r){ const o = solved(a); cur = a.items.findIndex((x, i) => !o[i]); } draw(); });
      if (all(a)) finish(a, st(a)); };
    draw();
  },
  sort(a){
    let sel = null; frame(a, '', 'Click a phrase, then click the group it belongs to.');
    const draw = no => { const ok = solved(a);
      $('bd').innerHTML = `<div class="opts">${a.items.map((x, i) => ok[i] ? '' : `<button type="button" class="op ${sel === i ? 'sel' : ''}" data-p="${i}">${esc(x.q)}</button>`).join('')}</div><div class="cols">${a.cols.map((c, j) => `<button type="button" class="col ${no === j ? 'no' : ''}" data-c="${j}"><b>${esc(c)}</b>${a.items.map((x, i) => ok[i] && x.a === c ? `<span>${esc(x.q)}</span>` : '').join('')}</button>`).join('')}</div>`;
      $('bd').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { sel = +b.dataset.p; draw(); });
      $('bd').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (sel == null) return; const j = +b.dataset.c, r = a.items[sel].a === a.cols[j]; answer(a, sel, r); if (r) sel = null; draw(r ? null : j); });
      if (all(a)) finish(a, st(a)); };
    draw();
  },
  gram(a){
    frame(a, '', 'Type the correct form, or click the right word. Press Enter to check.'); const tries = {};
    const draw = foc => { const ok = solved(a);
      $('bd').innerHTML = a.items.map((x, i) => { let g = 0; const body = ok[i] ? esc(x.q).replace(/___/g, () => `<span class="gap">${esc(x.two ? x.a.split(' … ')[g++] : x.a)}</span>`) : x.o ? esc(x.q).replace(/___/, '<span class="gap">&nbsp;</span>') : esc(x.q).replace(/___/g, () => `<input data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Sentence ${i + 1}, gap ${++g}">`);
        return `<div class="q ${ok[i] ? 'ok' : ''}">${i + 1}. ${body} ${ok[i] ? '<span class="fb ok">✓</span>' : x.o ? `<div class="opts" style="margin-top:8px">${LHLap.shuffle(x.o, LHLap.rng(a.id + i)).map(o => `<button type="button" class="op" data-o="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : `<button type="button" class="btn o" data-k="${i}">Check</button>`}<span class="fb no" data-f="${i}"></span></div>`; }).join('');
      const miss = i => { tries[i] = (tries[i] || 0) + 1; answer(a, i, false); $('bd').querySelector(`[data-f="${i}"]`).textContent = tries[i] > 1 ? `Answer: ${a.items[i].a} – write it in.` : 'Not yet. Try again.'; };
      const check = i => { const v = [...$('bd').querySelectorAll(`input[data-i="${i}"]`)].map(e => e.value); if (v.some(z => !z.trim())) return;
        if (a.items[i].acc.some(w => w.every((z, k) => same(z, v[k])))){ const keep = [...$('bd').querySelectorAll('input')].map(e => [e.dataset.i, e.value]); answer(a, i, true); draw(i); const by = {}; keep.forEach(([j, val]) => { by[j] = by[j] || []; by[j].push(val); }); $('bd').querySelectorAll('input').forEach(e => { const q = by[e.dataset.i]; if (q) e.value = q.shift(); }); } else miss(i); };
      $('bd').querySelectorAll('[data-k]').forEach(b => b.onclick = () => check(+b.dataset.k));
      $('bd').querySelectorAll('input').forEach(e => e.onkeydown = ev => { if (ev.key === 'Enter') check(+e.dataset.i); });
      $('bd').querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const i = +b.dataset.o; if (same(b.dataset.v, a.items[i].a)){ const keep = [...$('bd').querySelectorAll('input')].map(e => e.value); answer(a, i, true); draw(i); $('bd').querySelectorAll('input').forEach((e, k) => e.value = keep[k] || ''); } else { b.classList.add('no'); miss(i); } });
      if (foc != null){ const n = [...$('bd').querySelectorAll('input')].find(e => +e.dataset.i > foc); if (n) n.focus(); }
      if (all(a)) finish(a, st(a)); };
    draw();
  },
  tf(a){
    frame(a, '', 'Decide with your partner.');
    const draw = () => { const s = st(a), ok = solved(a);
      $('bd').innerHTML = a.items.map((x, i) => `<div class="q ${ok[i] ? 'ok' : ''}">${i + 1}. ${esc(x.q)}<div class="opts" style="margin-top:8px">${[true, false].map(v => `<button type="button" class="op ${ok[i] && x.a === v ? 'ok' : ''}" data-i="${i}" data-v="${v}" ${ok[i] ? 'disabled' : ''}>${v ? 'True' : 'False'}</button>`).join('')}</div>${ok[i] ? `<span class="fb ${s.m[i] ? 'ok' : 'no'}">${s.m[i] ? '✓ Right.' : 'It is ' + (x.a ? 'true' : 'false') + '.'} ${esc(x.why)}</span>` : ''}</div>`).join('');
      $('bd').querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const i = +b.dataset.i, r = a.items[i].a === (b.dataset.v === 'true'); answer(a, i, r); if (!r) answer(a, i, true); draw(); });
      if (all(a)) finish(a, st(a)); };
    draw();
  },
  speak(a){
    let i = 0, tk = new Set(); const sec = a.sec || 60, qs = a.items;
    frame(a, `<div class="card" id="cd"></div><div class="bar"><button class="btn o" type="button" id="pv">◀</button><span class="time" id="tm"></span><button class="btn" type="button" id="rn">▶ Start</button><button class="btn o" type="button" id="nx">Next question ▶</button><span class="soft" id="ct"></span></div>${a.tick ? '<p class="sub">Click each key word your partner uses: <span id="tc"></span></p><div class="opts" id="tk"></div>' : ''}<div class="bar"><button class="btn o" type="button" id="fn">✓ We have finished</button></div>`, a.d);
    const clock = () => { const e = $('tm'); if (!e) return stop(); const s = Math.abs(left); e.textContent = (left < 0 ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); e.classList.toggle('up', left <= 0); };
    const card = () => { stop(); left = sec; $('cd').textContent = qs[i].q; $('ct').textContent = `${i + 1} of ${qs.length}`; $('rn').textContent = '▶ Start'; clock();
      if (a.tick){ tk = new Set(); tick(); } };
    const tick = () => { $('tk').innerHTML = a.words.map((w, k) => `<button type="button" class="op ${tk.has(k) ? 'ok' : ''}" data-t="${k}" aria-pressed="${tk.has(k)}">${esc(w)}</button>`).join(''); $('tc').textContent = tk.size; $('tk').querySelectorAll('button').forEach(b => b.onclick = () => { const k = +b.dataset.t; tk.has(k) ? tk.delete(k) : tk.add(k); tick(); }); };
    $('rn').onclick = () => { if (timer){ stop(); $('rn').textContent = '▶ Start'; } else { $('rn').textContent = '⏸ Pause'; timer = setInterval(() => { left--; clock(); }, 1000); } };
    $('nx').onclick = () => { i = (i + 1) % qs.length; card(); }; $('pv').onclick = () => { i = (i + qs.length - 1) % qs.length; card(); };
    $('fn').onclick = () => { put(a, {m:{}, done:true}); home(); }; card();
  },
  roles(a){
    let r = null; frame(a, '', a.d);
    const draw = () => { const c = a.roles[r];
      $('bd').innerHTML = r == null ? `<div class="bar">${a.roles.map((x, i) => `<button class="btn" type="button" data-r="${i}">${esc(x.n)}</button>`).join('')}</div>` : `<div class="card l"><h2>${esc(c.n)}</h2><p>${esc(c.s)}</p><ul>${c.p.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="soft"><b>You can say:</b><br>${c.h.map(esc).join('<br>')}</p></div><div class="bar"><button class="btn o" type="button" id="sw">Another card</button><button class="btn" type="button" id="fn">✓ We have finished</button></div>`;
      $('bd').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { r = +b.dataset.r; draw(); });
      if (r != null){ $('sw').onclick = () => { r = null; draw(); }; $('fn').onclick = () => { put(a, {m:{}, done:true}); home(); }; } };
    draw();
  },
  task(a){
    left = a.min * 60; const c = store.get(K(a) + '_c', {});
    frame(a, `<div class="card l" style="white-space:pre-line">${esc(a.text)}</div><div class="bar"><span class="time" id="tm"></span><button class="btn" type="button" id="rn">▶ Start the ${a.min} minutes</button></div><p class="sub">Check before you hand it in</p>${a.check.map((x, i) => `<label class="c"><input type="checkbox" data-c="${i}" ${c[i] ? 'checked' : ''}> ${esc(x)}</label>`).join('')}<div class="bar"><button class="btn o" type="button" id="fn">✓ I have finished</button></div>`, a.d);
    const clock = () => { const e = $('tm'); if (!e) return stop(); const s = Math.abs(left); e.textContent = (left < 0 ? '+' : '') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); e.classList.toggle('up', left <= 0); }; clock();
    $('rn').onclick = () => { if (timer){ stop(); $('rn').textContent = '▶ Go on'; } else { $('rn').textContent = '⏸ Pause'; timer = setInterval(() => { left--; clock(); }, 1000); } };
    document.querySelectorAll('[data-c]').forEach(b => b.onchange = () => { c[b.dataset.c] = b.checked; store.set(K(a) + '_c', c); });
    $('fn').onclick = () => { put(a, {m:{}, done:true}); home(); };
  },
  exit(a){
    const d = store.get(K(a) + '_x', {a:[]}), s = st(a), nm = d.n || store.get('name', '');
    frame(a, `<form id="xf"><label class="f">Your name<input id="xn" required minlength="2" maxlength="80" autocomplete="name" value="${esc(nm)}"></label>${a.ask.map((q, i) => `<label class="f">${esc(q)}<textarea rows="2" maxlength="1000" data-x="${i}">${esc(d.a[i] || '')}</textarea></label>`).join('')}<div class="bar"><button class="btn" type="submit" id="xs">${s.done ? 'Send the changes' : 'Send to my teacher'}</button></div></form>`, 'Only your teacher reads this.');
    const read = () => ({n:$('xn').value.trim(), a:[...document.querySelectorAll('[data-x]')].map(t => t.value)});
    $('xf').oninput = () => store.set(K(a) + '_x', read());
    $('xf').onsubmit = async e => { e.preventDefault(); const v = read(); if (v.n.length < 2) return;
      if (!v.a.some(x => x.trim())){ $('ft').innerHTML = '<div class="err" role="alert">Write at least one answer first.</div>'; return; }
      if (SEE){ $('ft').innerHTML = '<div class="done">Teacher view: nothing was sent.</div>'; return; }
      $('xs').disabled = true; let ok = false; try { const r = await sb.rpc('class_exit_save', {p_code:CODE, p_lesson:lesson, p_who:WHO, p_name:v.n, p_answers:v.a.map(x => x.trim())}); ok = !r.error && r.data === true; } catch(x){}
      if (!$('xs')) return; $('xs').disabled = false;
      if (!ok){ $('ft').innerHTML = '<div class="err" role="alert">It wasn’t sent. Your text is still here. Check the internet and try again, or tell your teacher.</div>'; return; }
      store.set('name', v.n); store.set(K(a) + '_x', v); put(a, {m:{}, done:true}); $('xs').textContent = 'Send the changes';
      $('ft').innerHTML = '<div class="done" role="status">✓ Sent. Thank you!</div><div class="bar"><button class="btn" type="button" id="nx">Back to the lesson</button></div>'; $('nx').onclick = home; };
  }
};
start();
