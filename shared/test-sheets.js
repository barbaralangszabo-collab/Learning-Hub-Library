/* Learning Hub – printable weekly-test sheets (question paper + answer sheet).
   The answer sheet geometry (LAYOUT, in mm on A4) is shared with the scanner: change both together.
   Needs vendor/qrcode.js (qrcode-generator, MIT, Kazuhiko Arase). No answer keys are ever printed here. */
(function(){
  const LAYOUT = {
    version: 1,
    page: {w: 210, h: 297},
    corner: {size: 8, centres: [[15,15],[195,15],[15,282],[195,282]]},   // solid black squares
    qr: {x: 155, y: 22, size: 34},
    bubble: {d: 7, cols: [{first:1, numX: 27, x:[43,55,67,79]}, {first:11, numX: 115, x:[131,143,155,167]}],
             y0: 104, dy: 13, perCol: 10, letters: ['a','b','c','d']},
  };
  const esc = s => String(s==null?'':s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* QR as an SVG string. payload: LH1|test id|version|student id */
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

  /* One answer sheet. o: {testId, title, className, version, student:{id,name}, n (questions, ≤20), date} */
  function answerSheet(o){
    const L = LAYOUT, n = o.n || 20;
    let h = `<section class="sheet">`;
    L.corner.centres.forEach(([x,y])=>{ h += `<div class="corner" style="left:${x-L.corner.size/2}mm;top:${y-L.corner.size/2}mm;width:${L.corner.size}mm;height:${L.corner.size}mm"></div>`; });
    h += `<div class="abs head" style="left:24mm;top:24mm;width:100mm">
      <h1>${esc(o.title||'Weekly test')}</h1>
      <p>${esc(o.className||'')}${o.date ? ' · ' + esc(o.date) : ''}</p>
      <p class="name" style="margin-top:5mm">${esc(o.student && o.student.name || '')}</p>
    </div>`;
    h += `<div class="ver" style="left:126mm;top:24mm"><span>Version</span><b>${esc(o.version)}</b></div>`;
    h += `<div class="abs" style="left:${L.qr.x}mm;top:${L.qr.y}mm">${qrSvg(['LH1', o.testId, o.version, o.student && o.student.id].join('|'), L.qr.size)}</div>`;
    h += `<div class="abs help" style="left:24mm;top:68mm;width:162mm">
      Fill in <b>one</b> circle for each question, completely, with a dark pen: <span class="ex f"></span> &nbsp;Not like this: <span class="ex">✓</span><span class="ex">✗</span>
      <br>Changed your mind? Cross out the wrong circle with a big ✗ and fill in the new one. Do not write anywhere else in the answer area.
    </div>`;
    const b = L.bubble;
    for (let q=1; q<=n; q++){
      const col = q <= b.perCol ? b.cols[0] : b.cols[1], row = (q-1) % b.perCol, y = b.y0 + row*b.dy;
      h += `<div class="qn" style="left:${col.numX-9}mm;top:${y-2.6}mm">${q}</div>`;
      col.x.forEach((x,i)=>{ h += `<div class="bub" style="left:${x-b.d/2}mm;top:${y-b.d/2}mm;width:${b.d}mm;height:${b.d}mm">${b.letters[i]}</div>`; });
    }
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

  function page(bodyHtml, title){
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title||'Test sheets')}</title><style>${CSS}</style></head><body>${bodyHtml}</body></html>`;
  }

  /* Whole print run for a class: alternates A/B down the class list (neighbours differ if seated in list order). */
  function printRun(o){
    // o: {testId, title, className, date, students:[{id,name}], papers:{A:{items}, B:{items}}}
    let h = '';
    ['A','B'].forEach(v=>{ if (o.papers[v]) h += questionPaper({title:o.title, className:o.className, version:v, items:o.papers[v].items}); });
    o.students.forEach((s,i)=>{ const v = i%2 ? 'B' : 'A'; h += answerSheet({testId:o.testId, title:o.title, className:o.className, date:o.date, version:v, student:s, n:(o.papers[v]||o.papers.A).items.length}); });
    return page(h, o.title);
  }

  window.LHSheets = {LAYOUT, answerSheet, questionPaper, printRun, page, qrSvg};
})();
