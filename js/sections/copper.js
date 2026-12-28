/* copper: "From field to kuppi". Pinned horizontal journey through deg-bhapka distillation.
   Signature: one continuous distillate stream (canvas) runs through every photo, droplets travel it,
   drips fall between chapters, colour goes from clear vapour to amber oil. Phone: vertical stream. */
(function(){
  const I = window.ITTAR;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const esc = s => I.esc(s);

  function split(str){ const p = str.split(' '); return { num: p[0] + ' ' + p[1], what: p.slice(2).join(' ') }; }
  function stat(s){
    const a = split(s.input), b = split(s.output);
    return `<div class="s-copper__stat s-copper__fade" style="--i:4">
      <div class="s-copper__q"><b>${esc(a.num)}</b><span>${esc(a.what)}</span></div>
      <span class="s-copper__to" aria-hidden="true">→</span>
      <div class="s-copper__q"><b>${esc(b.num)}</b><span>${esc(b.what)}</span></div>
      <p class="s-copper__src">${esc(s.name)}, batch ${esc(s.batch)}</p></div>`;
  }

  function chapters(){
    const G = I.bySlug('rooh-gulab'), Mo = I.bySlug('mogra'), K = I.bySlug('khus'), O = I.bySlug('oudh-kamrup');
    return [
      { k:'pick', n:'01', name:'Picking', h:['Picked','before seven'], img:I.places.field, alt:'Women picking Damask roses at dawn in a field near Kannauj',
        body:'Damask roses open at first light in the fields around Kannauj. They are picked before the sun warms them and reach the deg the same morning.', s:G, cut:I.ingredientImg.rose },
      { k:'deg', n:'02', name:'The deg', h:['Sealed','in copper'], img:I.places.distillery, alt:'Copper degs sealed with clay over a wood fire',
        body:'Petals and water go into a copper deg over a wood fire. The lid is sealed with clay, so the only way out is the bamboo pipe.', s:Mo, cut:I.ingredientImg.clay },
      { k:'bhapka', n:'03', name:'The bhapka', h:['Down','the chonga'], img:I.places.distillery, alt:'Copper bhapka receiver sitting in a tank of cool water',
        body:'Vapour runs down the chonga into the bhapka, a copper receiver sitting in cool water. It condenses into the sandalwood oil waiting inside.', s:K },
      { k:'kuppi', n:'04', name:'The kuppi', h:['Weeks','in leather'], img:I.places.kuppi, alt:'Camel leather kuppi flasks ageing attar on a stone ledge',
        body:'The new attar rests for weeks in kuppi, flasks of camel leather. The leather breathes out the last water and keeps the oil.', s:O }
    ];
  }

  function render(){
    const M = I.bySlug('mitti');
    const chs = chapters().map(c => `
      <article class="s-copper__ch s-copper__ch--${c.k}" data-ch="${c.k}">
        <div class="s-copper__frame" data-frame="${c.k}"><img class="s-copper__img" src="${c.img}" alt="${esc(c.alt)}" width="2000" height="1125" loading="lazy" decoding="async"></div>
        ${c.cut ? `<img class="s-copper__cut s-copper__cut--${c.k}" src="${c.cut}" alt="" aria-hidden="true" width="500" height="480" loading="lazy" decoding="async">` : ''}
        <h3 class="s-copper__h"><span class="s-copper__num s-copper__fade" style="--i:0">${c.n}<span class="s-copper__nm">${c.name}</span></span>${c.h.map((l, i) => `<span class="s-copper__ln" style="--i:${i + 1}">${esc(l)}</span>`).join('')}</h3>
        <div class="s-copper__copy"><p class="s-copper__body s-copper__fade" style="--i:3">${esc(c.body)}</p>${stat(c.s)}</div>
      </article>`).join('');
    return `<section class="s-copper" aria-label="From field to kuppi: how youssefparfum attar is distilled">
      <div class="s-copper__pin">
        <canvas class="s-copper__stream" aria-hidden="true"></canvas>
        <div class="s-copper__track">
          <header class="s-copper__intro">
            <p class="s-copper__eyebrow s-copper__fade" style="--i:0">Deg and bhapka, Kannauj</p>
            <h2 class="s-copper__title"><span class="s-copper__ln" style="--i:1">From field</span><span class="s-copper__ln" style="--i:2">to kuppi</span></h2>
            <p class="s-copper__lead s-copper__fade" style="--i:3">Kannauj has distilled attar in copper for centuries. This is the same method, one stop at a time. Follow the oil.</p>
          </header>
          ${chs}
          <article class="s-copper__ch s-copper__ch--bottle" data-ch="bottle">
            <span class="s-copper__giant" aria-hidden="true">Mitti</span>
            <div class="s-copper__bottle" data-bottle>
              <img class="s-copper__glass" src="${M.cut}" alt="" aria-hidden="true" width="697" height="1243" loading="lazy" decoding="async">
              <img class="s-copper__oil" src="${M.cut}" alt="${esc(M.full)} bottle, 100 ml" width="697" height="1243" loading="lazy" decoding="async">
            </div>
            <div class="s-copper__end">
              <h3 class="s-copper__h s-copper__h--end"><span class="s-copper__num s-copper__fade" style="--i:0">05<span class="s-copper__nm">The bottle</span></span><span class="s-copper__ln" style="--i:1">Into</span><span class="s-copper__ln" style="--i:2">the bottle</span></h3>
              <p class="s-copper__body s-copper__fade" style="--i:3">${esc(M.story.split('. ')[0])}. Distilled ${esc(M.distilled)}.</p>
              ${stat(M)}
              <div class="s-copper__buy s-copper__fade" style="--i:5">
                <button class="btn btn--light s-copper__add" type="button" data-add="mitti">Add Mitti · ${I.money(M.price)}</button>
                <a class="s-copper__more link-u" href="#/attar/mitti">100 ml or 12 ml</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>`;
  }

  /* colour of the distillate by stage: 0 clear, ~1 steam, ~2.3 condensed oil, 4 amber */
  const STOPS = [[0,[214,226,232,.42]],[1.9,[232,232,226,.5]],[2.35,[238,214,160,.92]],[3.2,[214,148,60,1]],[4,[201,116,38,1]]];
  function colAt(s){
    for (let i = 1; i < STOPS.length; i++){ if (s <= STOPS[i][0]){ const a = STOPS[i-1], b = STOPS[i], t = (s - a[0]) / (b[0] - a[0]);
      return [lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t), lerp(a[1][3], b[1][3], t)]; } }
    return STOPS[STOPS.length-1][1].slice();
  }
  const rgba = (c, a) => `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a.toFixed(3)})`;
  const vap = s => sstep(0.55, 1.0, s) * (1 - sstep(1.85, 2.4, s));
  const liq = s => sstep(1.9, 2.5, s);

  function wave(r, t, ph, dir){
    const amp = 0.07, N = 16, e = r * (1 + 2 * amp) - amp, pts = [];
    const off = u => e + amp * (0.62 * Math.sin(u * 6.3 + t * 2.1 + ph) + 0.38 * Math.sin(u * 13.7 - t * 3.3 + ph * 1.7));
    if (dir === 'x'){ pts.push('0% 0%'); for (let k = 0; k <= N; k++){ const u = k / N; pts.push(`${(off(u)*100).toFixed(2)}% ${(u*100).toFixed(2)}%`); } pts.push('0% 100%'); }
    else if (dir === 'y'){ pts.push('0% 0%', '100% 0%'); for (let k = N; k >= 0; k--){ const u = k / N; pts.push(`${(u*100).toFixed(2)}% ${(off(u)*100).toFixed(2)}%`); } }
    else { /* fill from bottom: r = level */ pts.push('0% 100%', '100% 100%'); for (let k = N; k >= 0; k--){ const u = k / N; const y = 1 - r + 0.018 * Math.sin(u * 9 + t * 3 + ph); pts.push(`${(u*100).toFixed(2)}% ${(y*100).toFixed(2)}%`); } }
    return `polygon(${pts.join(',')})`;
  }

  function mount(el){
    const pin = el.querySelector('.s-copper__pin'), track = el.querySelector('.s-copper__track'), cv = el.querySelector('.s-copper__stream');
    const ctx = cv.getContext('2d');
    const intro = el.querySelector('.s-copper__intro');
    const chEls = [...el.querySelectorAll('.s-copper__ch')];
    const frames = [...el.querySelectorAll('[data-frame]')].map((f, i) => ({ el:f, img:f.querySelector('img'), ch:f.closest('.s-copper__ch'), ph:i * 1.7 + .4, last:'' }));
    const cuts = [...el.querySelectorAll('.s-copper__cut')];
    const bottle = el.querySelector('[data-bottle]'), oil = el.querySelector('.s-copper__oil'), endCh = el.querySelector('.s-copper__ch--bottle');
    const mq = matchMedia('(max-width: 767px)');
    const reduced = I.reduced;
    let mode = 'h', vw = 0, vh = 0, trackW = 0, cur = 0, S = [], total = 0, drips = [], bottleR = null, scale = 1;
    let tipDraw = 0, raf = 0, running = false, visible = false, stickyBroken = false, frameN = 0, lastT = 0, cw = 0, ch = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const puffs = [];

    // soft steam sprite
    const sprite = document.createElement('canvas'); sprite.width = sprite.height = 128;
    { const g = sprite.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      rg.addColorStop(0, 'rgba(246,240,232,1)'); rg.addColorStop(.45, 'rgba(246,240,232,.35)'); rg.addColorStop(1, 'rgba(246,240,232,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }

    function checkSticky(){
      stickyBroken = false;
      for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement){
        const cs = getComputedStyle(a); if (/(hidden|auto|scroll)/.test(cs.overflowX + cs.overflowY)){ stickyBroken = true; break; }
      }
      if (!stickyBroken){ pin.style.transform = ''; if (mode === 'v') cv.style.transform = ''; }
    }

    function rel(node, tr){ const r = node.getBoundingClientRect(); const l = r.left - tr.left, t = r.top - tr.top; return { l, t, w:r.width, h:r.height, r:l + r.width, b:t + r.height, cx:l + r.width / 2 }; }

    function buildPath(A){
      // Catmull-Rom through anchors, sampled ~4px
      const out = []; let len = 0;
      for (let i = 0; i < A.length - 1; i++){
        const p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[i + 1], p3 = A[Math.min(A.length - 1, i + 2)];
        const segL = Math.hypot(p2.x - p1.x, p2.y - p1.y), n = Math.max(4, Math.ceil(segL / 4));
        for (let k = (i === 0 ? 0 : 1); k <= n; k++){
          const t = k / n, t2 = t * t, t3 = t2 * t;
          const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
          const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
          const prev = out[out.length - 1]; if (prev) len += Math.hypot(x - prev.x, y - prev.y);
          out.push({ x, y, len, s:lerp(p1.s, p2.s, t), nx:0, ny:0 });
          if (k === 0 && p1.drip) drips.push({ i:out.length - 1 });
          if (k === n && p2.drip) drips.push({ i:out.length - 1 });
        }
      }
      for (let i = 0; i < out.length; i++){ const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; out[i].nx = -dy / d; out[i].ny = dx / d; out[i].tx = dx / d; out[i].ty = dy / d; }
      drips = drips.map((d, k) => ({ i:d.i, len:out[d.i].len, seed:k * 0.37 }));
      return out;
    }

    function measure(){
      mode = mq.matches ? 'v' : 'h';
      vw = window.innerWidth; vh = window.innerHeight; scale = clamp(vw / 1440, .62, 1.15);
      if (mode === 'h'){ track.style.transform = 'translate3d(0,0,0)'; trackW = track.offsetWidth; const h = Math.round(trackW - pin.clientWidth + vh); if (el.style.height !== h + 'px'){ el.style.height = h + 'px'; } }
      else { el.style.height = ''; track.style.transform = ''; pin.style.transform = ''; }
      checkSticky();
      const tr = track.getBoundingClientRect();
      const F = frames.map(f => rel(f.el, tr));
      const IN = rel(intro, tr), B = rel(bottle, tr), H = mode === 'h' ? pin.clientHeight : vh;
      bottleR = B; drips = [];
      const A = [];
      const P = (x, y, s, drip) => A.push({ x, y, s, drip:!!drip });
      if (mode === 'h'){
        const fr = [ [[.04,.72,.1],[.5,.6,.2],[.96,.7,.32]], [[.06,.42,.8],[.42,.24,1.1],[.95,.3,1.4]], [[.12,.18,1.7],[.52,.62,2.2],[.9,.84,2.5]], [[.04,.58,2.9],[.5,.46,3.2],[.96,.6,3.5]] ];
        const sag = [.45, 1.55, 2.7, 3.7];
        P(IN.l - 40, H * .86, 0); P(IN.l + IN.w * .45, H * .84, .03); P(IN.r - IN.w * .08, H * .8, .06);
        F.forEach((f, k) => {
          fr[k].forEach(([u, v, s]) => P(f.l + f.w * u, f.t + f.h * v, s));
          const nx = k < 3 ? F[k + 1].l : B.l - B.w * .9;
          if (k === 0 || k === 2) P((f.r + nx) / 2, H * .93, sag[k], true);
          if (k === 3) P((f.r + B.l) / 2, H * .3, 3.72);
        });
        P(B.cx - B.w * .7, Math.max(H * .1, B.t - H * .08), 3.88); P(B.cx - 4, B.t - 8, 3.97); P(B.cx, B.t + B.h * .05, 4);
      } else {
        const W = track.clientWidth, gx = W - Math.max(14, W * .055);
        const st = [[.1,.2,.32],[.8,1.1,1.4],[1.7,2.2,2.5],[2.9,3.2,3.5]];
        P(IN.cx, IN.t + IN.h * .55, 0); P(gx, IN.b - 20, .05);
        F.forEach((f, k) => {
          P(f.r - f.w * .1, f.t + f.h * .05, st[k][0]); P(f.l + f.w * .3, f.t + f.h * .5, st[k][1]); P(f.r - f.w * .08, f.b - f.h * .04, st[k][2]);
          const nt = k < 3 ? F[k + 1].t : B.t - vh * .12; P(gx, (f.b + nt) / 2, st[k][2] + .2);
        });
        P(B.cx + B.w * .4, B.t - vh * .08, 3.9); P(B.cx, B.t + B.h * .05, 4);
      }
      S = buildPath(A); total = S.length ? S[S.length - 1].len : 0;
      // canvas size
      const w = mode === 'h' ? pin.clientWidth : track.clientWidth || vw, h = mode === 'h' ? pin.clientHeight : vh;
      if (w !== cw || h !== ch){ cw = w; ch = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }

    function pointAt(L){
      let lo = 0, hi = S.length - 1; if (hi < 0) return null;
      while (lo < hi){ const m = (lo + hi) >> 1; if (S[m].len < L) lo = m + 1; else hi = m; }
      const b = S[lo], a = S[Math.max(0, lo - 1)]; const d = b.len - a.len || 1, t = clamp((L - a.len) / d);
      return { x:lerp(a.x, b.x, t), y:lerp(a.y, b.y, t), s:lerp(a.s, b.s, t), nx:b.nx, ny:b.ny, tx:b.tx, ty:b.ty, len:L };
    }
    const width = s => (5.2 + 6.4 * sstep(1.9, 4, s)) * scale;

    function draw(t, dt, ox, oy){
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, cw, ch);
      if (!S.length || tipDraw < 2) return;
      const M = 120, V = [];
      for (let i = 0; i < S.length; i++){ const s = S[i]; if (s.len > tipDraw) break; const x = s.x + ox, y = s.y + oy; if (x < -M || x > cw + M || y < -M || y > ch + M){ if (V.length && V[V.length-1] !== null) V.push(null); continue; } V.push(s); }
      const tip = pointAt(tipDraw); const tipOn = tip && tip.x + ox > -M && tip.x + ox < cw + M && tip.y + oy > -M && tip.y + oy < ch + M;
      if (tipOn) V.push(tip);
      // split into runs
      const runs = []; let r = [];
      V.forEach(p => { if (p === null){ if (r.length > 1) runs.push(r); r = []; } else r.push(p); }); if (r.length > 1) runs.push(r);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const STEP = 6;
      const pass = (styleFn, offFn) => { runs.forEach(run => { for (let a = 0; a < run.length - 1; a += STEP){ const b = Math.min(run.length - 1, a + STEP), mid = run[(a + b) >> 1];
        if (styleFn(mid, run[a]) === false) continue; ctx.beginPath();
        for (let k = a; k <= b; k++){ const p = run[k], o = offFn ? offFn(p) : 0, x = p.x + ox + p.nx * o, y = p.y + oy + p.ny * o; k === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke(); } }); };
      // glow
      pass(p => { const l = liq(p.s); if (l < .02) return false; ctx.strokeStyle = rgba(colAt(p.s), .1 * l); ctx.lineWidth = width(p.s) * 2.8; });
      // steam strands
      for (let k = 0; k < 3; k++){
        pass(p => { const v = vap(p.s); if (v < .03) return false; ctx.strokeStyle = `rgba(240,236,228,${(.11 * v).toFixed(3)})`; ctx.lineWidth = (16 - k * 4.5) * scale; },
             p => vap(p.s) * (8 + k * 5) * scale * Math.sin(p.len * (.011 + k * .004) - t * (1.3 + k * .5) + k * 2.1));
      }
      // body
      pass(p => { const c = colAt(p.s), v = vap(p.s); ctx.strokeStyle = rgba(c, c[3] * (1 - .55 * v)); ctx.lineWidth = width(p.s); });
      // glass edge (clear stage reads as water)
      pass(p => { const l = liq(p.s); if (l > .95) return false; ctx.strokeStyle = `rgba(255,255,255,${(.22 * (1 - l)).toFixed(3)})`; ctx.lineWidth = 1; }, p => width(p.s) * .5);
      // highlight + flowing shimmer
      pass(p => { ctx.setLineDash([]); ctx.strokeStyle = `rgba(255,248,232,${(.34 + .2 * liq(p.s)).toFixed(3)})`; ctx.lineWidth = Math.max(1, width(p.s) * .2); }, p => -width(p.s) * .24);
      pass((p, a) => { ctx.setLineDash([14 * scale, 52 * scale]); ctx.lineDashOffset = -(a.len - t * 110); ctx.strokeStyle = `rgba(255,252,240,${(.35 + .25 * liq(p.s)).toFixed(3)})`; ctx.lineWidth = Math.max(1.2, width(p.s) * .32); }, p => -width(p.s) * .12);
      ctx.setLineDash([]);
      // droplets travelling inside the stream
      if (runs.length){
        const SP = 170 * scale, mv = t * 84 * scale, hsh = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
        const lo = runs[0][0].len, hi = Math.min(tipDraw - 10, runs[runs.length - 1][runs[runs.length - 1].length - 1].len);
        for (let k = Math.floor((lo - mv) / SP) - 1, kEnd = Math.ceil((hi - mv) / SP); k <= kEnd; k++){
          const L = k * SP + mv + hsh(k) * SP * .55; if (L < lo || L > hi) continue; const p = pointAt(L); if (!p) continue;
          const x = p.x + ox, y = p.y + oy; if (x < -20 || x > cw + 20 || y < -20 || y > ch + 20) continue;
          const c = colAt(p.s), w = width(p.s), l = liq(p.s), v = vap(p.s);
          const rr = w * (.5 + .22 * l) * (.75 + .6 * hsh(k + 9.3)) + 1;
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(p.ty, p.tx)); ctx.scale(1.6, 1);
          ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.fillStyle = rgba([Math.min(255, c[0] + 16), Math.min(255, c[1] + 12), Math.min(255, c[2] + 6)], (.5 + .5 * l) * (1 - .6 * v)); ctx.fill();
          ctx.beginPath(); ctx.arc(-rr * .2, -rr * .4, rr * .3, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${(.7 - .4 * v).toFixed(2)})`; ctx.fill();
          ctx.restore();
        }
      }
      // drips between chapters
      drips.forEach(d => {
        if (d.len > tipDraw - 30) return; const p = S[d.i]; const x = p.x + ox, y0 = p.y + oy; if (x < -40 || x > cw + 40) return;
        const c = colAt(p.s), w = width(p.s), per = 2.1, ph = ((t + d.seed * per) / per) % 1;
        const dr = (yy, rad, stretch, a) => { ctx.beginPath(); ctx.ellipse(x, yy, rad, rad * stretch, 0, 0, Math.PI * 2); ctx.fillStyle = rgba(c, a * Math.max(.55, c[3])); ctx.fill();
          ctx.beginPath(); ctx.arc(x - rad * .3, yy - rad * stretch * .35, rad * .28, 0, Math.PI * 2); ctx.fillStyle = `rgba(255,255,255,${(.7 * a).toFixed(2)})`; ctx.fill(); };
        if (ph < .62){ const g = sstep(0, .62, ph), rad = w * (.35 + .55 * g); dr(y0 + w * .3 + rad * (1 + .5 * g), rad, 1 + .55 * g, 1); }
        else { const ft = (ph - .62) * per, yy = y0 + w * 1.6 + 1800 * scale * ft * ft, rad = w * .82; const fade = 1 - sstep(ch * .9, ch * 1.05, yy); if (fade > 0) dr(yy, rad, 1.35, fade);
          if (ph < .7){ const g = (ph - .62) / .08; dr(y0 + w * .35, w * .38 * (1 - g), 1, 1 - g); } }
      });
      // steam puffs
      if (!reduced && runs.length && dt > 0){
        for (let k = 0; k < 2; k++){ const run = runs[(Math.random() * runs.length) | 0], p = run[(Math.random() * run.length) | 0]; const v = vap(p.s);
          if (v > .3 && Math.random() < .55 && puffs.length < 70) puffs.push({ x:p.x, y:p.y, vx:(Math.random() - .5) * 14, vy:-(18 + Math.random() * 26), age:0, life:2.2 + Math.random() * 1.6, v, r:Math.random() * 6.28 }); }
      }
      for (let i = puffs.length - 1; i >= 0; i--){ const q = puffs[i]; q.age += dt; if (q.age > q.life){ puffs.splice(i, 1); continue; }
        q.x += q.vx * dt; q.y += q.vy * dt; const a = q.age / q.life, sz = lerp(22, 120, Math.sqrt(a)) * scale;
        ctx.globalAlpha = .2 * Math.sin(Math.PI * a) * q.v; ctx.drawImage(sprite, q.x + ox - sz / 2, q.y + oy - sz / 2, sz, sz); }
      ctx.globalAlpha = 1;
      // leading tip
      if (tipOn && tipDraw < total - 1){
        const c = colAt(tip.s), w = width(tip.s), v = vap(tip.s), x = tip.x + ox, y = tip.y + oy, wob = 1 + .1 * Math.sin(t * 7);
        if (v > .3){ const sz = 70 * scale * wob; ctx.globalAlpha = .35 * v; ctx.drawImage(sprite, x - sz / 2, y - sz / 2, sz, sz); ctx.globalAlpha = 1; }
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(tip.ty, tip.tx));
        ctx.beginPath(); ctx.ellipse(w * .2, 0, w * .95 * wob, w * .78 / wob, 0, 0, Math.PI * 2); ctx.fillStyle = rgba(c, Math.max(.55, c[3]) * (1 - .4 * v)); ctx.fill();
        ctx.beginPath(); ctx.arc(w * .1, -w * .3, w * .26, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); ctx.restore();
      }
    }

    function tick(now){
      raf = requestAnimationFrame(tick);
      if (!running) return;
      const t = reduced ? 0 : now / 1000, dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0; lastT = now;
      if (++frameN % 40 === 0) checkSticky();
      const rect = el.getBoundingClientRect();
      let ox = 0, oy = 0, limit = 0;
      if (mode === 'h'){
        const dist = Math.max(1, trackW - pin.clientWidth), span = Math.max(1, rect.height - vh);
        const target = clamp(-rect.top / span) * dist;
        cur = reduced ? target : (Math.abs(target - cur) < .3 ? target : lerp(cur, target, .14));
        track.style.transform = `translate3d(${(-cur).toFixed(2)}px,0,0)`;
        if (stickyBroken) pin.style.transform = `translate3d(0,${clamp(-rect.top, 0, span).toFixed(2)}px,0)`;
        ox = -cur; oy = 0;
        const enter = clamp((vh - rect.top) / (vh * .9));
        limit = cur + vw * .7 * enter;
      } else {
        if (stickyBroken){ const pr = pin.getBoundingClientRect(); cv.style.transform = `translate3d(0,${clamp(-pr.top, 0, Math.max(0, pr.height - vh)).toFixed(2)}px,0)`; }
        const tr = track.getBoundingClientRect(), cr = cv.getBoundingClientRect();
        ox = tr.left - cr.left; oy = tr.top - cr.top; limit = vh * .74 - tr.top;
      }
      // tip from scroll
      const key = mode === 'h' ? 'x' : 'y'; let i = 0; while (i < S.length && S[i][key] <= limit) i++;
      let tipT = 0; if (i >= S.length) tipT = total; else if (i > 0){ const a = S[i - 1], b = S[i], d = (b[key] - a[key]) || 1; tipT = lerp(a.len, b.len, clamp((limit - a[key]) / d)); }
      tipDraw = reduced ? tipT : lerp(tipDraw, tipT, .12);
      // photo reveals + inner parallax
      frames.forEach(f => {
        const r = f.el.getBoundingClientRect(); let rev, par;
        if (mode === 'h'){ rev = clamp((vw * 1.02 - r.left) / (r.width * .82)); par = ((r.left + r.width / 2) - vw / 2) / vw; }
        else { rev = clamp((vh * 1.02 - r.top) / (r.height * .8)); par = ((r.top + r.height / 2) - vh / 2) / vh; }
        let cp; if (rev >= 1) cp = 'none'; else if (rev <= 0) cp = mode === 'h' ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)'; else cp = wave(rev, t, f.ph, mode === 'h' ? 'x' : 'y');
        if (cp !== f.last){ f.el.style.clipPath = cp; f.last = cp; }
        const sc = 1 + .14 * (1 - sstep(0, 1, rev));
        f.img.style.transform = mode === 'h' ? `translate3d(${(-par * 6).toFixed(2)}%,0,0) scale(${sc.toFixed(3)})` : `translate3d(0,${(-par * 5).toFixed(2)}%,0) scale(${(sc + .08).toFixed(3)})`;
        if (rev > .3 && !f.ch.classList.contains('is-in')) f.ch.classList.add('is-in');
      });
      cuts.forEach((c, k) => { const r = c.getBoundingClientRect(); const par = mode === 'h' ? ((r.left + r.width / 2) - vw / 2) / vw : ((r.top + r.height / 2) - vh / 2) / vh;
        c.style.transform = mode === 'h' ? `translate3d(${(-par * 90).toFixed(1)}px,${(Math.sin(t * .8 + k) * 6).toFixed(1)}px,0) rotate(${(par * -14 + (k ? 8 : -6)).toFixed(2)}deg)` : `translate3d(0,${(-par * 50).toFixed(1)}px,0) rotate(${(par * -10).toFixed(2)}deg)`; });
      if (!intro.classList.contains('is-in') && (mode === 'h' ? rect.top < vh * .55 : intro.getBoundingClientRect().top < vh * .75)) intro.classList.add('is-in');
      // bottle fills as the oil arrives
      if (bottleR){
        const startL = S.length ? S[S.length - 1].len - 40 * scale : 0;
        let fill;
        if (mode === 'h'){ const dist = Math.max(1, trackW - pin.clientWidth); fill = Math.min(clamp((tipDraw - startL) / (40 * scale) + .02), sstep(.84, .985, cur / dist) * 1.02); }
        else fill = clamp((limit - bottleR.t) / (bottleR.h * .9));
        fill = clamp(fill);
        oil.style.clipPath = fill >= .999 ? 'none' : fill <= 0 ? 'inset(100% 0 0 0)' : wave(fill, t, 1, 'fill');
        if (fill > .15 && !endCh.classList.contains('is-in')) endCh.classList.add('is-in');
      }
      draw(t, dt, ox, oy);
    }

    function setRun(){ const r = visible && !document.hidden; if (r && !running){ lastT = 0; } running = r; }
    const io = new IntersectionObserver(es => { es.forEach(e => { visible = e.isIntersecting; }); setRun(); }, { rootMargin:'200px 0px' });
    io.observe(el);
    const onVis = () => setRun();
    document.addEventListener('visibilitychange', onVis);
    let rzT = 0; const onResize = () => { clearTimeout(rzT); rzT = setTimeout(measure, 120); };
    window.addEventListener('resize', onResize);
    const onMq = () => measure(); mq.addEventListener('change', onMq);
    const add = el.querySelector('[data-add]');
    const onAdd = () => { if (I.cart && I.cart.add){ I.cart.add('mitti', { size:'100', qty:1 }); if (I.cart.open) I.cart.open(); } };
    add.addEventListener('click', onAdd);
    // remeasure when images/fonts settle
    const imgs = [...el.querySelectorAll('img')]; const onImg = () => onResize(); imgs.forEach(im => { if (!im.complete) im.addEventListener('load', onImg, { once:true }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) measure(); });
    if (reduced) [intro, ...chEls].forEach(n => n.classList.add('is-in'));
    measure();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf); io.disconnect(); clearTimeout(rzT);
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', onResize); mq.removeEventListener('change', onMq);
      add.removeEventListener('click', onAdd); imgs.forEach(im => im.removeEventListener('load', onImg));
      el.style.height = ''; cv.width = cv.height = 0;
    };
  }

  I.registerHomeSection('copper', { render, mount });
})();
