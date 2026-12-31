/* Learning Hub – answer-sheet reader (runs in the teacher's browser; nothing is uploaded).
   Reads a phone photo of an answer sheet printed by test-sheets.js:
   1. find the four black corner squares  2. map the page (mm) onto the photo (homography)
   3. read the QR (test | version | student) with jsQR  4. measure how dark each bubble is.
   Two page layouts (LHSheets.LAYOUTS): LH2 = the one-page test (10 questions), LH1 = the older separate answer sheet (20). Both are tried; the QR decides.
   Needs: window.LHSheets.LAYOUTS (test-sheets.js) and window.jsQR (vendor/jsqr.js, Apache-2.0).
   Result: {ok, qr:{test,version,student}|null, rows:[{q, scores:[4], pick:'a'|'b'|'c'|'d'|null, status:'ok'|'blank'|'double'|'unsure'}], warnings:[]} */
(function(){
  const MAXW = 1600;               // working resolution (long side)
  const FILLED = 0.42, EMPTY = 0.22, MARGIN = 0.18;   // bubble darkness thresholds (0 = paper, 1 = black)

  function toGray(img){
    const s = Math.min(1, MAXW / Math.max(img.width, img.height));
    const w = Math.round(img.width*s), h = Math.round(img.height*s);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w*h);
    for (let i=0, j=0; i<g.length; i++, j+=4) g[i] = 0.299*d[j] + 0.587*d[j+1] + 0.114*d[j+2];
    return {g, w, h, canvas:c, ctx:x, scale:s};
  }

  /* adaptive threshold (local mean) → dark mask */
  function darkMask(G){
    const {g, w, h} = G, I = new Float64Array((w+1)*(h+1));
    for (let y=0; y<h; y++){ let row = 0; for (let x=0; x<w; x++){ row += g[y*w+x]; I[(y+1)*(w+1)+x+1] = I[y*(w+1)+x+1] + row; } }
    const r = Math.max(8, Math.round(Math.max(w,h)/40)), m = new Uint8Array(w*h);
    for (let y=0; y<h; y++){ const y0=Math.max(0,y-r), y1=Math.min(h,y+r+1);
      for (let x=0; x<w; x++){ const x0=Math.max(0,x-r), x1=Math.min(w,x+r+1);
        const mean = (I[y1*(w+1)+x1] - I[y0*(w+1)+x1] - I[y1*(w+1)+x0] + I[y0*(w+1)+x0]) / ((y1-y0)*(x1-x0));
        m[y*w+x] = g[y*w+x] < mean*0.72 && g[y*w+x] < 150 ? 1 : 0; } }
    return m;
  }

  /* area of the smallest rotated rectangle around a set of points (convex hull + rotating edges) */
  function minRectArea(pts){
    pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]), lo=[], up=[];
    for (const p of pts){ while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); }
    for (let i=pts.length-1;i>=0;i--){ const p=pts[i]; while(up.length>=2&&cross(up[up.length-2],up[up.length-1],p)<=0) up.pop(); up.push(p); }
    const hull = lo.slice(0,-1).concat(up.slice(0,-1));
    if (hull.length < 3) return Infinity;
    let best = Infinity;
    for (let i=0;i<hull.length;i++){
      const a=hull[i], b=hull[(i+1)%hull.length], L=Math.hypot(b[0]-a[0],b[1]-a[1]); if (!L) continue;
      const ux=(b[0]-a[0])/L, uy=(b[1]-a[1])/L; let mn1=Infinity,mx1=-Infinity,mn2=Infinity,mx2=-Infinity;
      for (const p of hull){ const d1=p[0]*ux+p[1]*uy, d2=-p[0]*uy+p[1]*ux; if(d1<mn1)mn1=d1; if(d1>mx1)mx1=d1; if(d2<mn2)mn2=d2; if(d2>mx2)mx2=d2; }
      best = Math.min(best, (mx1-mn1+1)*(mx2-mn2+1));
    }
    return best;
  }

  /* connected components of the dark mask; keep solid squares (corner markers) */
  function squareBlobs(m, w, h){
    const lab = new Int32Array(w*h), out = [], stack = [];
    let id = 0;
    for (let s=0; s<w*h; s++){
      if (!m[s] || lab[s]) continue;
      id++; let n=0, minx=w, maxx=0, miny=h, maxy=0, sx=0, sy=0; const edge = [];
      stack.push(s); lab[s]=id;
      while (stack.length){ const p = stack.pop(), px = p%w, py = (p/w)|0; n++; sx+=px; sy+=py;
        if (px<minx) minx=px; if (px>maxx) maxx=px; if (py<miny) miny=py; if (py>maxy) maxy=py;
        let border = false;
        const nb = [p-1, p+1, p-w, p+w];
        for (let k=0; k<4; k++){ const q = nb[k];
          if (q<0 || q>=w*h || (k===0 && px===0) || (k===1 && px===w-1)){ border = true; continue; }
          if (!m[q]) border = true; else if (!lab[q]){ lab[q]=id; stack.push(q); } }
        if (border && edge.length < 4000) edge.push([px,py]);
      }
      const bw = maxx-minx+1, bh = maxy-miny+1, side = Math.sqrt(n);
      if (side < Math.max(w,h)*0.006 || side > Math.max(w,h)*0.09) continue;
      if (bw/bh < 0.45 || bw/bh > 2.2 || n/(bw*bh) < 0.45) continue;
      const rect = n / minRectArea(edge);          // square ≈ 0.9–1, filled circle ≈ 0.78, pen scribble lower
      if (rect < (window.LH_RECT_MIN||0.7)) continue;
      out.push({x: sx/n, y: sy/n, n, side, rect});
    }
    return out;
  }

  /* pick 4 markers: best convex quadrilateral of similar-size squares, spread over the photo */
  function pickCorners(bl, w, h){
    if (bl.length < 4) return null;
    bl = bl.sort((a,b)=>b.n-a.n).slice(0, 14);
    let best = null;
    const area = (P)=>{ let a=0; for (let i=0;i<4;i++){ const p=P[i], q=P[(i+1)%4]; a += p.x*q.y - q.x*p.y; } return Math.abs(a)/2; };
    const order = (P)=>{ const cx=P.reduce((s,p)=>s+p.x,0)/4, cy=P.reduce((s,p)=>s+p.y,0)/4;
      return P.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx)); };
    for (let a=0;a<bl.length;a++) for (let b=a+1;b<bl.length;b++) for (let c=b+1;c<bl.length;c++) for (let d=c+1;d<bl.length;d++){
      const P = [bl[a],bl[b],bl[c],bl[d]], sz = P.map(p=>p.n), r = Math.max(...sz)/Math.min(...sz);
      if (r > 2.6) continue;
      const O = order(P), A = area(O);
      // the page is ~180 × 267 mm between marker centres: check side ratio loosely
      const len = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y), s = [len(O[0],O[1]),len(O[1],O[2]),len(O[2],O[3]),len(O[3],O[0])];
      const ar = Math.max(s[0]+s[2], s[1]+s[3]) / Math.min(s[0]+s[2], s[1]+s[3]);
      if (ar < 1.15 || ar > 1.95) continue;
      const score = A / Math.pow(Math.max(...sz), 0.15);
      if (!best || score > best.score) best = {score, P:O};
    }
    if (!best) return null;
    // label TL, TR, BR, BL: page is portrait – long sides are left/right. Top = the side whose markers are nearer the QR (resolved later)
    let O = best.P, cx=O.reduce((s,p)=>s+p.x,0)/4, cy=O.reduce((s,p)=>s+p.y,0)/4;
    // start from the point with smallest angle from centre pointing up-left
    let i0 = 0, bestv = Infinity; O.forEach((p,i)=>{ const v = p.x + p.y; if (v<bestv){bestv=v;i0=i;} });
    O = [0,1,2,3].map(k=>O[(i0+k)%4]);               // TL, TR, BR, BL (clockwise in image coords)
    // make sure TL→TR is a short side (portrait page); if not, rotate labels by one
    const d01 = Math.hypot(O[0].x-O[1].x,O[0].y-O[1].y), d12 = Math.hypot(O[1].x-O[2].x,O[1].y-O[2].y);
    if (d01 > d12) O = [O[3],O[0],O[1],O[2]];
    return O;
  }

  /* homography mapping page mm (u,v) → image px (x,y) from 4 point pairs */
  function homography(src, dst){
    const A = [], b = [];
    for (let i=0;i<4;i++){ const [u,v] = src[i], [x,y] = dst[i];
      A.push([u,v,1,0,0,0,-u*x,-v*x]); b.push(x); A.push([0,0,0,u,v,1,-u*y,-v*y]); b.push(y); }
    // Gaussian elimination
    for (let c=0;c<8;c++){ let p=c; for (let r=c+1;r<8;r++) if (Math.abs(A[r][c])>Math.abs(A[p][c])) p=r;
      [A[c],A[p]]=[A[p],A[c]]; [b[c],b[p]]=[b[p],b[c]];
      for (let r=0;r<8;r++){ if (r===c) continue; const f=A[r][c]/A[c][c]; for (let k=c;k<8;k++) A[r][k]-=f*A[c][k]; b[r]-=f*b[c]; } }
    const h = b.map((v,i)=>v/A[i][i]); h.push(1);
    return (u,v)=>{ const z = h[6]*u+h[7]*v+1; return [(h[0]*u+h[1]*v+h[2])/z, (h[3]*u+h[4]*v+h[5])/z]; };
  }

  const sample = (G,x,y)=>{ x=Math.max(0,Math.min(G.w-1,x)); y=Math.max(0,Math.min(G.h-1,y));
    const x0=x|0, y0=y|0, x1=Math.min(G.w-1,x0+1), y1=Math.min(G.h-1,y0+1), fx=x-x0, fy=y-y0, g=G.g, w=G.w;
    return (g[y0*w+x0]*(1-fx)+g[y0*w+x1]*fx)*(1-fy) + (g[y1*w+x0]*(1-fx)+g[y1*w+x1]*fx)*fy; };

  /* mean brightness inside a circle (mm) and of the paper ring just outside it */
  function bubbleScore(G, H, cx, cy, r){
    let s=0, n=0, p=0, pn=0;
    for (let dy=-r; dy<=r; dy+=0.35) for (let dx=-r; dx<=r; dx+=0.35){
      const d = Math.hypot(dx,dy);
      if (d <= r*0.62){ const [x,y]=H(cx+dx,cy+dy); s += sample(G,x,y); n++; } }
    for (let a=0; a<24; a++){ const t=a/24*2*Math.PI, R=r+1.6; const [x,y]=H(cx+R*Math.cos(t), cy+R*Math.sin(t)); p += sample(G,x,y); pn++; }
    const inside = s/n, paper = Math.max(p/pn, inside+1);
    return Math.max(0, Math.min(1, 1 - inside/paper));
  }

  function readQR(G, H, L, img){
    if (!window.jsQR) return null;
    const pad = 4, x0 = L.qr.x - pad, y0 = L.qr.y - pad, S = L.qr.size + 2*pad;
    // where the QR area lies in the original photo
    const P = [[x0,y0],[x0+S,y0],[x0+S,y0+S],[x0,y0+S]].map(([u,v])=>H(u,v).map(c=>c/G.scale));
    const bx0 = Math.max(0, Math.floor(Math.min(...P.map(p=>p[0])))), by0 = Math.max(0, Math.floor(Math.min(...P.map(p=>p[1]))));
    const bx1 = Math.min(img.width, Math.ceil(Math.max(...P.map(p=>p[0])))), by1 = Math.min(img.height, Math.ceil(Math.max(...P.map(p=>p[1]))));
    if (bx1-bx0 < 10 || by1-by0 < 10) return null;
    const cw = bx1-bx0, ch = by1-by0, c0 = document.createElement('canvas'); c0.width = cw; c0.height = ch;
    const x0c = c0.getContext('2d', {willReadFrequently:true}); x0c.drawImage(img, bx0, by0, cw, ch, 0, 0, cw, ch);
    const d0 = x0c.getImageData(0,0,cw,ch).data, F = {w:cw, h:ch, g:new Float32Array(cw*ch)};
    for (let i=0,j=0;i<F.g.length;i++,j+=4) F.g[i] = 0.299*d0[j]+0.587*d0[j+1]+0.114*d0[j+2];
    const Hf = (u,v)=>{ const [x,y]=H(u,v); return [x/G.scale - bx0, y/G.scale - by0]; };
    const ppm = Math.max(4, Math.min(12, Math.round(Math.sqrt(cw*ch)/S)));   // pixels per mm, close to the photo's own
    const tries = [ppm, Math.max(4, Math.round(ppm*0.7)), ppm+3];
    for (const mm of tries){
      const N = Math.round(S*mm), c = document.createElement('canvas'); c.width = N; c.height = N;
      const im = c.getContext('2d').createImageData(N, N);
      for (let j=0;j<N;j++) for (let i=0;i<N;i++){ const [x,y] = Hf(x0+i/mm, y0+j/mm), v = sample(F,x,y), k=(j*N+i)*4;
        im.data[k]=im.data[k+1]=im.data[k+2]=v; im.data[k+3]=255; }
      const r = window.jsQR(im.data, N, N, {inversionAttempts:'dontInvert'});
      if (r && /^LH[12]\|/.test(r.data)){ const [code, test, version, student] = r.data.split('|'); return {code, test, version, student, raw:r.data}; }
    }
    return null;
  }

  function decide(scores){
    const idx = [0,1,2,3].sort((a,b)=>scores[b]-scores[a]), top = scores[idx[0]], second = scores[idx[1]];
    if (top < EMPTY) return {pick:null, status:'blank'};
    if (second >= FILLED) return {pick:null, status:'double'};
    if (top >= FILLED && top - second >= MARGIN) return {pick:'abcd'[idx[0]], status:'ok'};
    return {pick: top - second >= MARGIN/2 ? 'abcd'[idx[0]] : null, status:'unsure'};
  }

  /* how well the printed bubble outlines line up for a given page→photo mapping (0 = not at all) */
  function ringFit(G, H, L){
    const B = L.bubble, r = B.d/2, vals = [];
    for (let q=1; q<=2*B.perCol; q++){
      const col = q <= B.perCol ? B.cols[0] : B.cols[1], y = B.y0 + ((q-1)%B.perCol)*B.dy;
      for (const x of col.x){ let ring=0, out=0;
        for (let a=0; a<12; a++){ const t=a/12*2*Math.PI, c=Math.cos(t), s=Math.sin(t);
          const p=H(x+r*c, y+r*s), o=H(x+(r+1.8)*c, y+(r+1.8)*s); ring += sample(G,p[0],p[1]); out += sample(G,o[0],o[1]); }
        vals.push((out-ring)/Math.max(out,1)); } }
    vals.sort((a,b)=>a-b);
    return vals[Math.floor(vals.length*0.3)];            // 30th percentile: most outlines must line up
  }

  /* choose the four corner squares: try plausible sets, keep the one where the bubble outlines fit best */
  function findSheet(G, blobs, L){
    const cand = blobs.sort((a,b)=>b.rect-a.rect).slice(0, 22);
    if (cand.length < 4) return null;
    const cc = L.corner.centres, page = [cc[0], cc[1], cc[3], cc[2]];
    const order = (P)=>{ const cx=P.reduce((s,p)=>s+p.x,0)/4, cy=P.reduce((s,p)=>s+p.y,0)/4;
      return P.slice().sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx)); };
    const len = (p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
    let best = null;
    for (let a=0;a<cand.length;a++) for (let b=a+1;b<cand.length;b++) for (let c=b+1;c<cand.length;c++) for (let d=c+1;d<cand.length;d++){
      const Q = [cand[a],cand[b],cand[c],cand[d]], sz = Q.map(p=>p.n);
      if (Math.max(...sz)/Math.min(...sz) > 7) continue;
      const O = order(Q), s = [len(O[0],O[1]),len(O[1],O[2]),len(O[2],O[3]),len(O[3],O[0])];
      const ar = Math.max(s[0]+s[2], s[1]+s[3]) / Math.min(s[0]+s[2], s[1]+s[3]);
      if (ar < 1.1 || ar > 2.1) continue;
      const side = Math.sqrt(sz.reduce((x,y)=>x+y,0)/4);          // markers are 8 mm, the page 180 × 267 mm between them
      const span = Math.max(s[0]+s[2], s[1]+s[3]) / 2;
      if (span/side < 18 || span/side > 55) continue;
      // portrait: start from a short side; try the two 180° orientations
      let P = O; if (len(P[0],P[1]) > len(P[1],P[2])) P = [P[3],P[0],P[1],P[2]];
      for (const R of [P, [P[2],P[3],P[0],P[1]]]){
        const H = homography(page, R.map(p=>[p.x,p.y])), fit = ringFit(G, H, L);
        if (!best || fit > best.fit) best = {fit, P:R};
      }
    }
    return best && best.fit > 0.03 ? best : null;
  }

  /* main entry: img = HTMLImageElement / ImageBitmap / canvas; n = number of questions on the sheet */
  function read(img, n){
    const LS = window.LHSheets.LAYOUTS, G = toGray(img), blobs = squareBlobs(darkMask(G), G.w, G.h);
    /* the layout whose circles line up best first; if the QR names the other one, read it with that */
    const found = Object.values(LS).map(L=>({L, C:findSheet(G, blobs.slice(), L)})).filter(x=>x.C).sort((a,b)=>b.C.fit-a.C.fit);
    let first = null;
    for (const x of found){ const r = readAs(img, n, G, x.C, x.L); if (r.qr && r.qr.code===x.L.code) return r; first = first || r; }
    return first || readAs(img, n, G, null, LS.LH2);
  }
  function readAs(img, n, G, C, L){
    const warnings = [];
    if (!C) return {ok:false, error:'Could not find the four black corner squares. Photograph the whole sheet, flat, with all four corners in the picture.'};
    const cc = L.corner.centres, page = [cc[0], cc[1], cc[3], cc[2]];   // layout lists TL, TR, BL, BR → clockwise TL, TR, BR, BL
    const tryOrient = (Cs)=>{ const H = homography(page, Cs.map(p=>[p.x,p.y])); return {H, qr: readQR(G, H, L, img)}; };
    let o = tryOrient(C.P), flipped = false;
    if (!o.qr){ const o2 = tryOrient([C.P[2],C.P[3],C.P[0],C.P[1]]); if (o2.qr){ o = o2; flipped = true; } }
    if (C.fit < 0.06) warnings.push('The sheet was hard to line up – check the answers carefully.');
    if (!o.qr) warnings.push('QR code not read – choose the student by hand.');
    const B = L.bubble, rows = [], N = Math.min(n || L.max, L.max);
    for (let q=1; q<=N; q++){
      const col = q <= B.perCol ? B.cols[0] : B.cols[1], yy = B.y0 + ((q-1)%B.perCol)*B.dy;
      const scores = col.x.map(x=>bubbleScore(G, o.H, x, yy, B.d/2));
      rows.push({q, scores: scores.map(s=>+s.toFixed(3)), ...decide(scores)});
    }
    const P = flipped ? [C.P[2],C.P[3],C.P[0],C.P[1]] : C.P;
    return {ok:true, layout:L.code, qr:o.qr, rows, warnings, corners:P.map(p=>[p.x/G.scale, p.y/G.scale]), flipped, fit:+C.fit.toFixed(3)};
  }

  /* marking against a key ('abcd…' string). unsure/double/blank rows are counted only after the teacher confirms them */
  function mark(rows, key){
    let score = 0; const need = [];
    rows.forEach((r,i)=>{ if (r.status !== 'ok' && !r.confirmed) need.push(r.q); if (r.pick && r.pick === key[i]) score++; });
    return {score, total: key.length, needsCheck: need};
  }
  function grade(score, total){   // AKG English bands – same rule as hub_akg_grade() in the database (% rounded first)
    const p = Math.round(score/total*100); return p >= 88 ? 5 : p >= 76 ? 4 : p >= 63 ? 3 : p >= 51 ? 2 : 0;
  }

  window.LHScanner = {read, mark, grade, _internals:{toGray, darkMask, squareBlobs, pickCorners, homography, bubbleScore, decide}};
})();
