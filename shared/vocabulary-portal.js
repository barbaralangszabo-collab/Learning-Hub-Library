/* Students' vocabulary & grammar page for first-lessons/, c1-10k/ and matura-12k/ (same look as the Pioneer portals).
   window.VP = {book, title, all: label of the overview button}. English-only lessons (shared/english-meanings.js) show English explanations. */
const VP = window.VP, P = window.EXTRA[VP.book], $ = id => document.getElementById(id);
document.title = VP.title; document.querySelector('header h1').textContent = VP.title; document.querySelector('footer').textContent = VP.title + ' · Developed by Barbara Láng-Szabó · English teacher & digital learning content developer';
const enOnly = l => !!(window.EXTRA_EN && EXTRA_EN[VP.book] && (!(window.EXTRA_EN_LESSONS || {})[VP.book] || EXTRA_EN_LESSONS[VP.book].includes(l.id)));
/* m = the meaning on the back of the card */
P.modules.forEach(m => m.lessons.forEach(l => { const d = enOnly(l) ? EXTRA_EN[VP.book] : null; l.words = l.words.map(w => ({...w, en:!!d, m:d ? d[l.id + ':' + w.e] || d[w.e] || '' : w.h})); }));
const flat = s => s.replace(/[’‘]/g, "'").toLowerCase(), at = w => flat(w.x).indexOf(flat(ans(w)));
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const head = w => w.e.replace(/\s*\((?:n|v|adj)\.\)/g,''), ans = w => w.a || w.e;
const norm = s => s.toLowerCase().replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim();
let set = null, i = 0, mode = 'learn', view = 'mods', mod = null;
const KEY = 'poc-vocab-' + VP.book;
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch(e){}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch(e){} };
const pct = ws => ws.length ? Math.round(ws.filter(w => done[w.e]).length / ws.length * 100) : 0;
function menu(){
  $('menu').classList.remove('hidden'); $('app').classList.add('hidden');
  if (view === 'mods'){
    $('menu').innerHTML = `<div class="grid">${P.modules.map((m, k) => `<button type="button" class="card" data-m="${k}"><div class="ic">${m.icon}</div><b>${esc(m.title)}</b><span>${m.lessons.reduce((a, l) => a + l.words.length, 0)} words</span><div class="bar"><i style="width:${pct(m.lessons.flatMap(l => l.words))}%"></i></div></button>`).join('')}</div>`;
  } else {
    $('menu').innerHTML = `<button class="back" type="button" data-home>← ${esc(VP.all)}</button><h2>${mod.icon} ${esc(mod.title)}</h2>
      <div class="grid">${mod.lessons.map((l, k) => `<button type="button" class="card" data-l="${k}"><b>${esc(l.title)}</b><span>${l.words.length} words</span><div class="bar"><i style="width:${pct(l.words)}%"></i></div></button>`).join('')}
      <button type="button" class="card" data-l="all"><div class="ic">🔀</div><b>Mix</b><span>all these words, shuffled</span></button>
      ${mod.grammar ? `<button type="button" class="card" data-l="gram"><div class="ic">✏️</div><b>Grammar</b><span>${esc(mod.grammar.title)}</span><div class="bar"><i style="width:${pct(gramSet(mod))}%"></i></div></button>` : ''}</div>`;
  }
}
$('menu').addEventListener('click', e => {
  const b = e.target.closest('[data-m],[data-l],[data-home]'); if (!b) return;
  if (b.dataset.home !== undefined){ view = 'mods'; return menu(); }
  if (b.dataset.m){ mod = P.modules[+b.dataset.m]; view = 'lessons'; return menu(); }
  if (b.dataset.l === 'gram'){ start(mod.grammar.title, gramSet(mod), true); return; }
  if (b.dataset.l === 'all'){ const ws = mod.lessons.flatMap(l => l.words); for (let k = ws.length - 1; k > 0; k--){ const j = Math.floor(Math.random() * (k + 1)); [ws[k], ws[j]] = [ws[j], ws[k]]; } start('Mix', ws); }
  else { const l = mod.lessons[+b.dataset.l]; start(l.title, l.words); }
});
let gram = false;
const gramSet = m => m.grammar.items.map((it, k) => ({e:`g${m.n}-${k}`, gram:it}));
function start(t, ws, g = false){ gram = g; set = ws; i = 0; $('tLearn').classList.toggle('hidden', g); $('rules').classList.toggle('hidden', !g); if (g) $('rules').innerHTML = '<b>Rules in a nutshell</b><ul>' + mod.grammar.rules.map(r => `<li>${esc(r)}</li>`).join('') + '</ul>'; $('ttl').textContent = t; $('menu').classList.add('hidden'); $('app').classList.remove('hidden'); setMode(g ? 'prac' : 'learn'); }
function setMode(m){ mode = m; $('tLearn').setAttribute('aria-pressed', m === 'learn'); $('tPrac').setAttribute('aria-pressed', m === 'prac'); $('learn').classList.toggle('hidden', m !== 'learn'); $('prac').classList.toggle('hidden', m !== 'prac'); draw(); }
function draw(){
  if (mode === 'prac' && !gram){ let n = 0; while (at(set[i]) < 0 && n++ < set.length) i = (i + 1) % set.length; }
  const w = set[i]; $('cnt').textContent = `${i + 1} / ${set.length}`;
  if (mode === 'learn'){ $('inner').classList.remove('f'); $('w').textContent = head(w); $('x').textContent = w.x; $('h').textContent = w.m; $('h').classList.toggle('en', w.en); $('tap').textContent = w.en ? 'Tap the card to see what it means.' : 'Tap the card to see the Hungarian meaning.'; $('x2').textContent = head(w); }
  else {
    if (w.gram){
      $('hint').textContent = (/\([^)]+\)/.test(w.gram.s) ? 'Put the word in brackets in the correct form.' : 'Choose: ' + [...w.gram.o].sort().join(' / ')) + (w.gram.two ? ' Type both missing words.' : '');
      let n = 0; $('q').innerHTML = esc(w.gram.s).replace(/___/g, () => `<b class="gp">${done[w.e] ? esc(w.gram.two ? w.gram.two[n++] : w.gram.a[0]) : '_____'}</b>`);
      $('inp').placeholder = 'Type the answer…'; $('inp').value = ''; $('inp').className = done[w.e] ? 'ok' : ''; $('fb').textContent = done[w.e] ? '✔ Already done' : ''; $('fb').style.color = 'var(--ok)';
      $('score').textContent = `${set.filter(x => done[x.e]).length} / ${set.length}`; setTimeout(() => $('inp').focus(), 100); return;
    }
    const a = ans(w), k = at(w);
    $('inp').placeholder = 'Type the English word…';
    $('hint').textContent = w.m;
    $('q').innerHTML = esc(w.x.slice(0, k)) + `<b id="gp">${done[w.e] ? esc(a) : '_____'}</b>` + esc(w.x.slice(k + a.length));
    $('inp').value = ''; $('inp').className = done[w.e] ? 'ok' : ''; $('fb').textContent = done[w.e] ? '✔ Already done' : '';
    $('fb').style.color = 'var(--ok)';
    $('score').textContent = `${set.filter(x => done[x.e]).length} / ${set.length}`;
    setTimeout(() => $('inp').focus(), 100);
  }
}
$('inp').addEventListener('input', () => {
  const w = set[i], v = norm($('inp').value);
  if (w.gram ? w.gram.a.some(x => norm(x) === v || norm(x.replace("'", ' ')) === v) : v === norm(ans(w)) || v === norm(ans(w)).replace(/[.!?,…]+$/, '').trim()){
    $('inp').className = 'ok';
    if (w.gram){ let n = 0; $('q').querySelectorAll('.gp').forEach(g => g.textContent = w.gram.two ? w.gram.two[n++] : w.gram.a[0]); } else $('gp').textContent = ans(w); $('fb').textContent = 'Well done! ⭐'; $('fb').style.color = 'var(--ok)';
    if (!done[w.e]){ done[w.e] = 1; save(); }
    $('score').textContent = `${set.filter(x => done[x.e]).length} / ${set.length}`;
    setTimeout(() => { if (i < set.length - 1 && mode === 'prac'){ i++; draw(); } }, 1000);
  }
});
const answerOf = w => w.gram ? w.gram.a[0] : ans(w);
$('first').onclick = () => { const a = answerOf(set[i]); $('fb').style.color = 'var(--warm)'; $('fb').textContent = `It starts with “${a[0]}” and has ${a.replace(/[^a-z]/gi, '').length} letters.`; $('inp').focus(); };
$('show').onclick = () => { $('fb').style.color = 'var(--warm)'; $('fb').textContent = `Answer: ${answerOf(set[i])} – now type it!`; $('inp').focus(); };
$('reset').onclick = () => { if (confirm('Start this set again?')){ set.forEach(w => delete done[w.e]); save(); i = 0; draw(); } };
$('flip').onclick = () => $('inner').classList.toggle('f');
$('say').onclick = e => { e.stopPropagation(); try { const u = new SpeechSynthesisUtterance(head(set[i])); u.lang = 'en-GB'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(_){} };
$('prev').onclick = () => { i = (i - 1 + set.length) % set.length; draw(); };
$('next').onclick = () => { i = (i + 1) % set.length; draw(); };
$('tLearn').onclick = () => setMode('learn'); $('tPrac').onclick = () => setMode('prac');
$('back').onclick = () => { view = 'lessons'; $('rules').classList.add('hidden'); $('tLearn').classList.remove('hidden'); menu(); };
document.addEventListener('keydown', e => { if ($('app').classList.contains('hidden') || e.target === $('inp')) return; if (e.key === 'ArrowRight') $('next').click(); if (e.key === 'ArrowLeft') $('prev').click(); if (e.key === ' ' && mode === 'learn'){ e.preventDefault(); $('flip').click(); } });
menu();
/* deep link from the class page: vocabulary.html#4a opens lesson 4a (a practice lesson #4ap opens its book lesson, #4r the module) */
function deep(){
  const id = decodeURIComponent(location.hash.slice(1)).split('/')[0]; if (!id) return;
  const r = /^(\d+)r$/.exec(id); if (r){ const m = P.modules.find(x => x.n == r[1]); if (m){ mod = m; view = 'lessons'; menu(); } return; }
  for (const m of P.modules){ const l = m.lessons.find(x => x.id === id || x.id + 'p' === id); if (l){ mod = m; view = 'lessons'; start(l.title, l.words); return; } }
}
deep(); addEventListener('hashchange', deep);
