/* drydown: "How it wears". Pinned split: the wrist-to-neck photograph on one side, a Mitti vial on the other
   that drains like time passing (0 min to 9 h). Scroll drives it; the liquid level can also be dragged to scrub. */
(function(){
  const STAGES = [
    { t:'0 min',  title:'Wet clay',    notes:'wet clay, ozone',          body:'The first drop on hot ground. Cold, mineral and loud for a few minutes, the way rain smells before it settles.' },
    { t:'20 min', title:'Cool earth',  notes:'wet clay, vetiver',        body:'The ozone lifts. What stays is the clay itself, cool and damp, with the first green edge of vetiver root.' },
    { t:'2 h',    title:'Baked earth', notes:'baked earth, vetiver',     body:'The heart. Dry, warm earth and smoky vetiver, like a courtyard an hour after the shower has passed.' },
    { t:'6 h',    title:'Sandalwood',  notes:'sandalwood, baked earth',  body:'The sandalwood oil it was distilled into comes forward, soft and creamy, the earth now a shadow underneath.' },
    { t:'9 h',    title:'Skin',        notes:'sandalwood, musk',         body:'Sandalwood and musk, close to skin. Someone has to lean in to find it.' }
  ];
  const MINUTES = [0, 20, 120, 360, 540];
  /* photo grade per stage: saturate, sepia, brightness, contrast, hue-rotate */
  const GRADE = [ [0.74,0.00,0.93,1.07,-12], [0.86,0.04,0.96,1.05,-6], [1.00,0.09,1.00,1.02,0], [1.08,0.15,1.02,1.00,3], [1.14,0.21,1.03,0.98,6] ];
  /* ingredient cut-outs: window in stage units, depth (1 near, 0 far) */
  const CUTS = [
    { k:'clay',    from:-1,  to:1.6, depth:1.0,  rot:-8 },
    { k:'vetiver', from:0.7, to:3.3, depth:0.55, rot:14 },
    { k:'oud',     from:2.5, to:9,   depth:0.8,  rot:-4 }
  ];
  const L0 = 0.93, L1 = 0.07;      /* liquid level at 0 min and 9 h */

  function render(){
    const s = ITTAR.bySlug('mitti') || { priceSmall: 1450 };
    const words = str => str.split(' ').map((w, i) => `<span class="dd-w" style="--i:${i}">${ITTAR.esc(w)}</span>`).join(' ');
    const stages = STAGES.map((st, i) => `<article class="dd-st${i === 0 ? ' is-on' : ''}" data-i="${i}">
        <p class="dd-st__t">${st.t} on skin</p>
        <h3 class="dd-st__title">${words(st.title)}</h3>
        <p class="dd-st__notes">${ITTAR.esc(st.notes)}</p>
        <p class="dd-st__body">${ITTAR.esc(st.body)}</p>
      </article>`).join('');
    const ticks = STAGES.map((st, i) => { const lv = L0 - (L0 - L1) * i / 4;
      return `<li class="dd-tick${i === 0 ? ' is-on' : ''}" style="--lv:${lv.toFixed(3)}" data-i="${i}"><span>${st.t}</span></li>`; }).join('');
    const cuts = CUTS.map((c, i) => `<div class="dd-cut dd-cut--${c.k}" data-i="${i}"><img src="${ITTAR.ingredientImg[c.k]}" alt="" width="500" height="460" loading="lazy" decoding="async"></div>`).join('');
    return `<section class="s-drydown" aria-label="How Mitti wears">
  <div class="dd-stage">
    <div class="dd-field" aria-hidden="true"></div>
    <div class="dd-cuts" aria-hidden="true">${cuts}</div>
    <div class="dd-panel">
      <div class="dd-head">
        <div class="dd-head__t">
          <p class="dd-label">Drydown</p>
          <h2 class="dd-h">How it wears</h2>
        </div>
      </div>
    <figure class="dd-photo">
      <div class="dd-photo__in"><img class="dd-img" src="${s.cut}" width="690" height="1220" loading="lazy" decoding="async" alt="A bottle of Ittar Mitti"></div>
      <div class="dd-photo__wet" aria-hidden="true"></div>
    </figure>
      <div class="dd-stages" aria-live="polite">${stages}</div>
      <p class="dd-last">Mitti lasts about 9 hours on skin, longer on cotton.</p>
    </div>
    <div class="dd-ribbon">
        <div class="dd-vial" role="slider" tabindex="0" aria-label="Time on skin" aria-valuemin="0" aria-valuemax="540" aria-valuenow="0" aria-valuetext="0 minutes">
          <div class="dd-cap" aria-hidden="true"></div>
          <div class="dd-tube" aria-hidden="true">
            <div class="dd-liq"><div class="dd-liq__body"><svg class="dd-wave" viewBox="0 0 240 24" preserveAspectRatio="none"><path d="M0 12 C20 4 40 4 60 12 S100 20 120 12 S160 4 180 12 S220 20 240 12 V24 H0Z"/></svg><span class="dd-liq__shine"></span></div></div>
            <span class="dd-glass"></span>
          </div>
          <ol class="dd-ticks" aria-hidden="true">${ticks}</ol>
          <div class="dd-knob" aria-hidden="true"><span class="dd-knob__grip"></span></div>
        </div>
      <div class="dd-foot">
        <div class="dd-buy">
          <button class="dd-add" type="button"><span class="dd-add__t">Add 12 ml</span><span class="dd-add__p">${ITTAR.money(s.priceSmall)}</span></button>
          <a class="dd-more link-u" href="#/attar/mitti">Ittar Mitti, 100 ml</a>
        </div>
      </div>
    </div>
  </div>
</section>`;
  }

  function mount(root){
    const stage = root.querySelector('.dd-stage');
    const img = root.querySelector('.dd-img');
    const inner = root.querySelector('.dd-photo__in');
    const wet = root.querySelector('.dd-photo__wet');
    const vial = root.querySelector('.dd-vial');
    const tube = root.querySelector('.dd-tube');
    const sts = [...root.querySelectorAll('.dd-st')];
    const ticks = [...root.querySelectorAll('.dd-tick')];
    const cuts = [...root.querySelectorAll('.dd-cut')];
    const addBtn = root.querySelector('.dd-add');
    const offs = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
    const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const lerp = (a, b, t) => a + (b - a) * t;
    let alive = true, raf = 0, visible = false, active = 0, addTimer = 0;

    /* cart */
    on(addBtn, 'click', () => {
      try { ITTAR.cart && ITTAR.cart.add && ITTAR.cart.add('mitti', { size:'12', qty:1 }); ITTAR.cart && ITTAR.cart.open && ITTAR.cart.open(); } catch(e){ console.error(e); }
      addBtn.classList.add('is-added'); addBtn.querySelector('.dd-add__t').textContent = 'Added';
      clearTimeout(addTimer); addTimer = setTimeout(() => { addBtn.classList.remove('is-added'); addBtn.querySelector('.dd-add__t').textContent = 'Add 12 ml'; }, 1800);
    });

    /* fit-text: every stage word must fit its column. Measure the widest word at the CSS size, scale down if needed. */
    const titles = [...root.querySelectorAll('.dd-st__title')];
    function fitTitles(){
      titles.forEach(t => {
        t.style.fontSize = '';
        const colW = t.clientWidth; if (!colW) return;
        let widest = 0; t.querySelectorAll('.dd-w').forEach(w => { widest = Math.max(widest, w.offsetWidth); });
        if (widest > colW * 0.97){
          const base = parseFloat(getComputedStyle(t).fontSize);
          t.style.fontSize = Math.floor(base * (colW * 0.97) / widest) + 'px';
        }
      });
    }
    fitTitles();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (alive) fitTitles(); });
    let fitT = 0;
    const fitRO = new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(() => { if (alive) fitTitles(); }, 60); });
    fitRO.observe(root.querySelector('.dd-stages'));
    offs.push(() => { fitRO.disconnect(); clearTimeout(fitT); });

    if (ITTAR.reduced){
      root.classList.add('is-static');
      fitTitles();
      return () => { alive = false; clearTimeout(addTimer); offs.forEach(f => f()); };
    }

    const horiz = () => true;   /* the vial is a horizontal time ribbon at every width */

    /* ----- scroll <-> progress ----- */
    function progress(){
      const r = root.getBoundingClientRect(); const span = r.height - innerHeight;
      return span > 0 ? clamp01(-r.top / span) : 0;
    }
    /* stage units 0..4 with a short hold at both ends */
    const toT = p => clamp01((p - 0.04) / 0.9) * 4;
    const fromT = t => 0.04 + (t / 4) * 0.9;
    function scrollForP(p){
      const r = root.getBoundingClientRect(); const span = r.height - innerHeight;
      return Math.round(window.scrollY + r.top + p * span);
    }
    function jump(y, smooth){
      const L = ITTAR.lenis;
      if (L && L.scrollTo){ L.scrollTo(y, smooth ? { duration: 0.9, easing: t => 1 - Math.pow(1 - t, 4) } : { immediate: true, force: true }); return; }
      if (!smooth){ if (snapTw) snapTw.kill(); window.scrollTo({ top: y, behavior: 'instant' }); return; }
      const o = { y: window.scrollY };
      if (snapTw) snapTw.kill();
      snapTw = gsap.to(o, { y, duration: 0.8, ease: 'power3.out', overwrite: true, onUpdate: () => window.scrollTo({ top: o.y, behavior: 'instant' }) });
    }

    /* ----- drag the liquid ----- */
    let dragging = false, dragT = 0, snapTw = null;
    function levelFromPointer(e){
      const r = tube.getBoundingClientRect();
      return horiz() ? clamp01(1 - (e.clientX - r.left) / r.width) : clamp01(1 - (e.clientY - r.top) / r.height);
    }
    function tFromLevel(lv){ return clamp01((L0 - lv) / (L0 - L1)) * 4; }
    function onDown(e){
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; vial.setPointerCapture && vial.setPointerCapture(e.pointerId);
      root.classList.add('is-dragging');
      onDrag(e); e.preventDefault();
    }
    function onDrag(e){
      if (!dragging) return;
      dragT = tFromLevel(levelFromPointer(e));
      jump(scrollForP(fromT(dragT)), false);
    }
    function onUp(){
      if (!dragging) return; dragging = false; root.classList.remove('is-dragging');
      jump(scrollForP(fromT(Math.round(dragT))), true);   /* settle on the nearest stage */
    }
    on(vial, 'pointerdown', onDown);
    on(vial, 'pointermove', onDrag);
    on(vial, 'pointerup', onUp); on(vial, 'pointercancel', onUp); on(vial, 'lostpointercapture', onUp);
    on(vial, 'keydown', e => {
      const k = e.key; let d = 0;
      if (k === 'ArrowUp' || k === 'ArrowLeft') d = -1; else if (k === 'ArrowDown' || k === 'ArrowRight') d = 1; else return;
      e.preventDefault(); jump(scrollForP(fromT(Math.max(0, Math.min(4, active + d)))), true);
    });
    ticks.forEach(li => on(li, 'click', () => jump(scrollForP(fromT(+li.dataset.i)), true)));

    /* ----- pointer parallax for cut-outs ----- */
    let mx = 0, my = 0, smx = 0, smy = 0;
    on(stage, 'pointermove', e => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive:true });

    function setStage(i){
      if (i === active) return; const dir = i > active ? 1 : -1; active = i;
      root.style.setProperty('--dir', dir);
      sts.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.classList.toggle('is-past', k < i); });
      ticks.forEach((el, k) => { el.classList.toggle('is-on', k === i); el.classList.toggle('is-done', k < i); });
      vial.setAttribute('aria-valuenow', MINUTES[i]);
      vial.setAttribute('aria-valuetext', STAGES[i].t.replace('min', 'minutes').replace(' h', ' hours'));
    }

    let lastT = -1, sT = 0, t0 = performance.now(), lastFilter = '';
    function frame(now){
      raf = 0; if (!alive || !visible) return;
      raf = requestAnimationFrame(frame);
      const tt = (now - t0) / 1000;
      const target = toT(progress());
      sT += (target - sT) * (dragging ? 0.5 : 0.16);
      if (Math.abs(target - sT) < 0.0005) sT = target;
      const T = sT, k = T / 4;

      if (Math.abs(T - lastT) > 0.0004){
        lastT = T;
        const lv = L0 - (L0 - L1) * k;
        vial.style.setProperty('--lv', lv.toFixed(4));
        setStage(Math.min(4, Math.max(0, Math.round(T))));
        /* photo: grade warms, camera eases in towards the neck */
        const a = Math.min(3, Math.floor(T)), f = T - a, g0 = GRADE[a], g1 = GRADE[a + 1];
        const g = g0.map((v, j) => lerp(v, g1[j], f));
        const filt = `saturate(${g[0].toFixed(3)}) sepia(${g[1].toFixed(3)}) brightness(${g[2].toFixed(3)}) contrast(${g[3].toFixed(3)}) hue-rotate(${g[4].toFixed(1)}deg)`;
        if (filt !== lastFilter){ img.style.filter = filt; lastFilter = filt; }
        inner.style.transform = `scale(${(1.16 - 0.1 * k).toFixed(4)}) translate3d(${(-1.5 + 3 * k).toFixed(3)}%, ${(1.5 - 3.5 * k).toFixed(3)}%, 0)`;
        wet.style.opacity = String(Math.max(0, 1 - T * 0.9).toFixed(3));
      }
      /* cut-outs: float in with depth inside their window, drift with the pointer */
      smx += (mx - smx) * 0.06; smy += (my - smy) * 0.06;
      cuts.forEach((el, i) => {
        const c = CUTS[i];
        const vin = clamp01((T - c.from) / 0.7), vout = clamp01((c.to - T) / 0.7), v = Math.min(vin, vout);
        const e = 1 - Math.pow(1 - v, 3);
        const leaving = vout < vin;
        const y = (1 - e) * (leaving ? -70 : 90) + Math.sin(tt * 0.8 + i * 2) * 8 * c.depth + smy * -18 * c.depth;
        const x = smx * -26 * c.depth + Math.cos(tt * 0.6 + i) * 4;
        const sc = (0.78 + 0.22 * e) * (0.75 + 0.35 * c.depth);
        const rot = c.rot + (1 - e) * 10 + Math.sin(tt * 0.5 + i) * 2;
        el.style.opacity = e.toFixed(3);
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        const bl = (1 - e) * 10 + (1 - c.depth) * 2.2;
        const fs = bl.toFixed(1);
        if (el._b !== fs){ el._b = fs; el.style.filter = `blur(${fs}px)`; }
      });
    }
    function start(){ if (!raf && alive && visible) raf = requestAnimationFrame(frame); }
    function stop(){ if (raf){ cancelAnimationFrame(raf); raf = 0; } }
    const io = new IntersectionObserver(es => {
      visible = es[es.length - 1].isIntersecting && document.visibilityState === 'visible';
      if (visible){ sT = toT(progress()); lastT = -1; start(); } else stop();
    }, { rootMargin: '150px 0px' });
    io.observe(root);
    on(document, 'visibilitychange', () => {
      if (document.visibilityState !== 'visible'){ visible = false; stop(); }
      else { const r = root.getBoundingClientRect(); visible = r.bottom > -150 && r.top < innerHeight + 150; start(); }
    });

    return () => { alive = false; stop(); io.disconnect(); clearTimeout(addTimer); offs.forEach(f => f()); if (snapTw) snapTw.kill(); };
  }

  ITTAR.registerHomeSection('drydown', { render, mount });
})();
