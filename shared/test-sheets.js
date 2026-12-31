/* Learning Hub – printable weekly-test sheets.
   New (31 Dec 2026): up to 10 questions = ONE A4 page per student (code LH2): questions on top, the "Your answers" box at the bottom.
   Longer tests (older 20-question ones) keep the old two pages: question paper + answer sheet (code LH1).
   The geometry (LAYOUTS, in mm on A4) is shared with the scanner: change both together.
   Needs vendor/qrcode.js (qrcode-generator, MIT, Kazuhiko Arase). The test pages never carry the answers;
   solutionPage() is the hand-out for after the test. */
(function(){
  const PAGE = {page: {w: 210, h: 297},
    corner: {size: 8, centres: [[15,15],[195,15],[15,282],[195,282]]},   // solid black squares
    qr: {x: 155, y: 22, size: 34},
    name: {x0: 23, y0: 38.5, x1: 126, y1: 50.5}};      // the handwritten name (LH2) – shown on the scan page
  const LAYOUTS = {
    LH1: {...PAGE, code: 'LH1', max: 20,
      bubble: {d: 7, cols: [{first:1, numX: 27, x:[43,55,67,79]}, {first:11, numX: 115, x:[131,143,155,167]}],
               y0: 104, dy: 13, perCol: 10, letters: ['a','b','c','d']}},
    LH2: {...PAGE, code: 'LH2', max: 10,
      bubble: {d: 7, cols: [{first:1, numX: 38, x:[50,63,76,89]}, {first:6, numX: 116, x:[128,141,154,167]}],
               y0: 230, dy: 9.8, perCol: 5, letters: ['a','b','c','d']}},
  };
  const ONE = LAYOUTS.LH2.max;
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* QR as an SVG string. payload: LH1 or LH2|test id|version|student id */
  function qrSvg(text, sizeMm){
    const q = qrcode(0, 'L'); q.addData(text); q.make();
    const n = q.getModuleCount(), quiet = 2, N = n + 2*quiet;
    let p = '';
    for (let r=0; r<n; r++) for (let c=0; c<n; c++) if (q.isDark(r,c)) p += `M${c+quiet} ${r+quiet}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" width="${sizeMm}mm" height="${sizeMm}mm" shape-rendering="crispEdges"><rect width="${N}" height="${N}" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
  }

  const CSS = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { position: relative; width: 210mm; height: 297mm; overflow: hidden; page-break-after: always; break-after: page; }
  .abs { position: absolute; }
  .corner { position: absolute; background: #000; }
  .bub { position: absolute; border: 0.45mm solid #000; border-radius: 50%; display: flex; align-items: center; justify-content: center;
         font-size: 3.2mm; color: #9a9a9a; }
  .qn { position: absolute; font-size: 4.2mm; font-weight: bold; text-align: right; width: 9mm; }
  .head h1 { font-size: 6mm; margin: 0 0 1.5mm; }
  .head p { margin: 0 0 1.2mm; font-size: 3.6mm; }
  .ver { position: absolute; border: 0.6mm solid #000; border-radius: 2mm; width: 22mm; height: 22mm; text-align: center; }
  .ver b { display: block; font-size: 14mm; line-height: 15mm; }
  .ver span { font-size: 2.8mm; }
  .name { font-size: 5mm; font-weight: bold; border-bottom: 0.3mm solid #000; padding-bottom: 1mm; }
  .help { font-size: 3.2mm; line-height: 1.45; }
  .ex { display: inline-block; width: 4.2mm; height: 4.2mm; border: 0.35mm solid #000; border-radius: 50%; vertical-align: -0.9mm; margin: 0 1mm; }
  .ex.f { background: #000; }
  .box { border: 0.35mm solid #000; padding: 2mm 3mm; font-size: 3.6mm; }
  /* one-page test */
  .oh { left: 24mm; top: 23mm; width: 101mm; }
  .oh h1 { font-size: 8.6mm; line-height: 1.08; font-weight: 900; margin: 0 0 1.5mm; }
  .oh p { font-size: 3.7mm; margin: 0 0 2.2mm; }
  .onm { left: 24mm; top: 38.5mm; width: 100mm; height: 10.5mm; display: flex; align-items: flex-end; gap: 2.5mm; font-size: 4.6mm; font-weight: bold; }
  .onm i { flex: 1; border-bottom: 0.4mm solid #000; margin-bottom: 0.6mm; }
  .onm b { font-size: 5.4mm; }
  .osg { left: 24mm; top: 51.5mm; font-size: 3.7mm; }
  .oq { left: 17mm; top: 61.5mm; width: 176mm; height: 146.5mm; margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; justify-content: space-between; font-size: 4.25mm; line-height: 1.22; }
  .oq li { position: relative; padding-left: 9mm; }
  .oq .no { position: absolute; left: 0; width: 7mm; text-align: right; }
  .oq .gap { display: inline-block; width: 17mm; border-bottom: 0.35mm solid #000; }
  .oq .oo { display: grid; grid-template-columns: repeat(4, 1fr); column-gap: 4mm; margin-top: 0.7mm; }
  .oq .oo.two { grid-template-columns: 1fr 1fr; row-gap: 0.5mm; }
  .oq .oo span { display: flex; gap: 2.2mm; }
  .oq .oo i { font-style: normal; }
  .ob { left: 22mm; top: 212mm; width: 166mm; height: 63.5mm; border: 0.5mm solid #000; border-radius: 3mm; }
  .ot { left: 26mm; top: 213.2mm; width: 158mm; font-size: 3.2mm; line-height: 1.5; }
  .ot > b { font-size: 4.6mm; margin-right: 2mm; }
  /* solutions hand-out */
  .sol { width: 210mm; height: 297mm; overflow: hidden; padding: 0 17mm 12mm; page-break-after: always; break-after: page; display: flex; flex-direction: column; }
  .sol .band { margin: 0 -17mm 6mm; padding: 3.5mm 17mm; background: #e6e6e6; border-bottom: 0.6mm solid #000; font-size: 5mm; font-weight: bold; letter-spacing: 1mm; }
  .sol header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6mm; }
  .sol h1 { font-size: 8.6mm; line-height: 1.08; font-weight: 900; margin: 0 0 1.5mm; }
  .sol header p { margin: 0; font-size: 3.7mm; }
  .sv { border: 0.6mm solid #000; border-radius: 2mm; min-width: 20mm; text-align: center; padding: 1mm; }
  .sv span { font-size: 2.8mm; display: block; } .sv b { font-size: 10mm; line-height: 1; }
  .sol ol { flex: 1; min-height: 0; margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; justify-content: space-between; font-size: 4.25mm; line-height: 1.25; }
  .sol li { position: relative; padding-left: 9mm; }
  .sol .no { position: absolute; left: 0; width: 7mm; text-align: right; }
  .sol u { text-decoration: none; font-weight: bold; border-bottom: 0.4mm solid #000; padding: 0 1mm; }
  .sol .oo { display: grid; grid-template-columns: repeat(4, 1fr); column-gap: 3mm; margin: 1.4mm 0 0 -1.5mm; }
  .sol .oo.two { grid-template-columns: 1fr 1fr; row-gap: 0.5mm; }
  .sol .oo span { display: flex; gap: 2mm; padding: 0.7mm 1.5mm; border: 0.4mm solid transparent; border-radius: 1.5mm; justify-self: start; }
  .sol .oo span.ok { border-color: #000; background: #e6e6e6; font-weight: bold; }
  .sol i, .sol em { font-style: normal; }
  .sol.many ol { font-size: 3.4mm; } .sol.many .oo { margin-top: 0.2mm; } .sol.many .oo span { padding-top: 0; padding-bottom: 0; }
  /* question paper */
  .qp { padding: 14mm 15mm 12mm; height: auto; min-height: 297mm; }
  .qp header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 0.4mm solid #000; padding-bottom: 3mm; margin-bottom: 4mm; }
  .qp header h1 { font-size: 5.5mm; margin: 0 0 1mm; }
  .qp header p { margin: 0; font-size: 3.4mm; }
  .qp .vbig { font-size: 12mm; font-weight: bold; border: 0.6mm solid #000; border-radius: 2mm; padding: 0 4mm; line-height: 14mm; }
  .qp ol { columns: 2; column-gap: 9mm; margin: 0; padding-left: 7mm; font-size: 3.65mm; line-height: 1.35; }
  .qp li { break-inside: avoid; margin-bottom: 3.2mm; padding-left: 1mm; }
  .qp .opts { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2mm; margin-top: 0.8mm; }
  .qp .opts span b { font-weight: bold; margin-right: 1mm; }
  .qp footer { margin-top: 3mm; font-size: 3mm; color: #444; }
  `;

  const corners = L => L.corner.centres.map(([x,y])=>`<div class="corner" style="left:${x-L.corner.size/2}mm;top:${y-L.corner.size/2}mm;width:${L.corner.size}mm;height:${L.corner.size}mm"></div>`).join('');
  function bubbles(L, n){
    let h = '';
    const b = L.bubble;
    for (let q=1; q<=n; q++){
      const col = q <= b.perCol ? b.cols[0] : b.cols[1], row = (q-1) % b.perCol, y = b.y0 + row*b.dy;
      h += `<div class="qn" style="left:${col.numX-9}mm;top:${y-2.6}mm">${q}</div>`;
      col.x.forEach((x,i)=>{ h += `<div class="bub" style="left:${x-b.d/2}mm;top:${y-b.d/2}mm;width:${b.d}mm;height:${b.d}mm">${b.letters[i]}</div>`; });
    }
    return h;
  }

  /* the one-page test. Without o.student: a blank name line, and no student in the QR (the teacher picks the name when scanning). o: {testId, title, className, date, version, student:{id,name}, items:[{n,prompt,options[4]}]} – no keys */
  function onePage(o){
    const L = LAYOUTS.LH2, n = o.items.length;
    let h = `<section class="sheet one">${corners(L)}
      <div class="abs oh"><h1>${esc(o.title||'Weekly test')}</h1>
        <p>${esc(o.className||'')}${o.date ? ' · ' + esc(o.date) : ''} · ${n} questions · 10 minutes</p>
      </div>
      <div class="abs onm"><span>Name:</span>${o.student && o.student.name ? `<b>${esc(o.student.name)}</b>` : '<i></i>'}</div>
      <div class="abs osg">Score ______ / ${n} &nbsp;&nbsp; Grade ______</div>
      <div class="ver" style="left:128mm;top:24mm"><span>Version</span><b>${esc(o.version)}</b></div>
      <div class="abs" style="left:${L.qr.x}mm;top:${L.qr.y}mm">${qrSvg([L.code, o.testId, o.version, o.student ? o.student.id : ''].join('|'), L.qr.size)}</div>
      <ol class="abs oq">${o.items.map(q=>`<li><b class="no">${q.n}</b><div class="pr">${esc(q.prompt).replace(/___/g,'<span class="gap"></span>')}</div>
        <div class="oo">${q.options.map((x,i)=>`<span><b>${'abcd'[i]}</b><i>${esc(x)}</i></span>`).join('')}</div></li>`).join('')}</ol>
      <div class="abs ob"></div>
      <div class="abs ot"><b>Your answers</b> Fill in one circle for each question, completely, with a dark pen: <span class="ex f"></span>
        <br>Changed your mind? Put a big ✗ on the wrong circle and fill in the new one. No other notes in this box.</div>`;
    return h + bubbles(L, n) + `</section>`;
  }
  /* hand-out after the test: the whole test with the right answers marked in the questions (gap filled, right option ticked and framed).
     No name, no QR, no corner squares: it can't be mistaken for a test or scanned. o: {title, className, date, version, items:[{n,prompt,options[4],key}]} */
  function solutionPage(o){
    return `<section class="sol ${o.items.length > ONE ? 'many' : ''}"><div class="band">SOLUTIONS</div>
      <header><div><h1>${esc(o.title||'Weekly test')}</h1><p>${esc(o.className||'')}${o.date ? ' · ' + esc(o.date) : ''}</p></div>
        <div class="sv"><span>Version</span><b>${esc(o.version)}</b></div></header>
      <ol>${o.items.map(q=>{ const k = 'abcd'.indexOf(q.key);
        return `<li><b class="no">${q.n}</b><div>${esc(q.prompt).replace(/___/g, `<u>${esc(q.options[k])}</u>`)}</div>
        <div class="oo">${q.options.map((x,i)=>`<span class="${i===k ? 'ok' : ''}"><b>${'abcd'[i]}</b><i>${esc(x)}</i>${i===k ? '<em>✓</em>' : ''}</span>`).join('')}</div></li>`; }).join('')}</ol></section>`;
  }
  /* everything one student gets: one page up to 10 questions, otherwise question paper + answer sheet */
  function studentSheets(o){
    return o.items.length <= ONE ? onePage(o) : questionPaper(o) + answerSheet({...o, n:o.items.length});
  }

  /* One answer sheet. o: {testId, title, className, version, student:{id,name}, n (questions, ≤20), date} */
  function answerSheet(o){
    const L = LAYOUTS.LH1, n = o.n || 20;
    let h = `<section class="sheet">`;
    h += corners(L);
    h += `<div class="abs head" style="left:24mm;top:24mm;width:100mm">
      <h1>${esc(o.title||'Weekly test')}</h1>
      <p>${esc(o.className||'')}${o.date ? ' · ' + esc(o.date) : ''}</p>
      <p class="name" style="margin-top:5mm">Name: ${esc(o.student && o.student.name || '')}</p>
    </div>`;
    h += `<div class="ver" style="left:126mm;top:24mm"><span>Version</span><b>${esc(o.version)}</b></div>`;
    h += `<div class="abs" style="left:${L.qr.x}mm;top:${L.qr.y}mm">${qrSvg(['LH1', o.testId, o.version, o.student ? o.student.id : ''].join('|'), L.qr.size)}</div>`;
    h += `<div class="abs help" style="left:24mm;top:68mm;width:162mm">
      Fill in <b>one</b> circle for each question, completely, with a dark pen: <span class="ex f"></span> &nbsp;Not like this: <span class="ex">✓</span><span class="ex">✗</span>
      <br>Changed your mind? Cross out the wrong circle with a big ✗ and fill in the new one. Do not write anywhere else in the answer area.
    </div>`;
    h += bubbles(L, n);
    h += `<div class="abs box" style="left:24mm;top:242mm;width:162mm">Teacher only: &nbsp; Score ______ / ${n} &nbsp;&nbsp; Grade ______</div>`;
    h += `<div class="abs help" style="left:24mm;top:256mm;width:162mm;color:#555">Write your answers on this sheet only. Hand in the question paper and this sheet together. Do not fold.</div>`;
    return h + `</section>`;
  }

  /* Question paper for one version. test: {title, className, version, items:[{n,prompt,options[4]}]} – no keys */
  function questionPaper(t){
    let h = `<section class="sheet qp"><header><div><h1>${esc(t.title||'Weekly test')}</h1>
      <p>${esc(t.className||'')} · ${t.items.length} questions · 15 minutes</p>
      <p>Choose the best answer and fill in its circle on your <b>answer sheet</b>. Do not write on this paper.</p></div>
      <div class="vbig">${esc(t.version)}</div></header><ol>`;
    t.items.forEach(q=>{
      h += `<li value="${q.n}">${esc(q.prompt).replace(/___/g,'<span style="letter-spacing:.5mm">______</span>')}
        <div class="opts">${q.options.map((o,i)=>`<span><b>${'abcd'[i]})</b>${esc(o)}</span>`).join('')}</div></li>`;
    });
    return h + `</ol><footer>Version ${esc(t.version)} · Hand this paper in with your answer sheet.</footer></section>`;
  }

  /* runs in the print window: long answers go two by two; a very full page gets slightly smaller type, long titles too */
  const fit = `function(){
    document.querySelectorAll('.sol').forEach(function(s){
      var mm = s.getBoundingClientRect().width/210, q = s.querySelector('ol'), z = s.classList.contains('many') ? 3.4 : 4.25;
      q.querySelectorAll('.oo').forEach(function(o){
        if ([].some.call(o.querySelectorAll('i'), function(i){ return i.getBoundingClientRect().height > 7*mm; })) o.classList.add('two'); });
      while (q.scrollHeight > q.clientHeight + 1 && z > 2.7) q.style.fontSize = (z -= 0.08) + 'mm';
      if (q.children.length < 8){ q.style.justifyContent = 'flex-start'; q.style.gap = '9mm'; }
    });
    document.querySelectorAll('.one').forEach(function(s){
      var h = s.querySelector('.oh'), t = h.querySelector('h1'), q = s.querySelector('.oq'), mm = s.getBoundingClientRect().width/210, f = 8.6;
      while (h.getBoundingClientRect().height > 16.5*mm && f > 4) t.style.fontSize = (f -= 0.3) + 'mm';
      q.querySelectorAll('.oo').forEach(function(o){
        if ([].some.call(o.querySelectorAll('i'), function(i){ return i.getClientRects().length > 1 || i.getBoundingClientRect().height > 7*mm; })) o.classList.add('two'); });
      var used = function(){ return [].reduce.call(q.children, function(a, li){ return a + li.getBoundingClientRect().height; }, 0); }, z = 4.25;
      while (used() > (146.5 - 1.6*(q.children.length - 1))*mm && z > 2.9) q.style.fontSize = (z -= 0.08) + 'mm';
      if (q.children.length < 8){ q.style.justifyContent = 'flex-start'; q.style.gap = '9mm'; }
    });
  }`;
  function page(bodyHtml, title){
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title||'Test sheets')}</title><style>${CSS}</style></head><body>${bodyHtml}<script>(${fit})()<\/script></body></html>`;
  }

  window.LHSheets = {LAYOUTS, LAYOUT: LAYOUTS.LH2, ONE, studentSheets, solutionPage, onePage, answerSheet, questionPaper, page, qrSvg};
})();
