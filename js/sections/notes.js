/* notes: "What goes in the copper", owned by NOTES agent.
   Signature: ingredient rain. Pick a scent and its real ingredients (cut-out photos) rain into the section with
   rigid-body physics (matter-js 0.19, vendored in assets/notes/), pile up around the scent's bottle and can be
   grabbed and thrown. Switching scent drops the old pile through the floor. */
(function () {
  const I = window.ITTAR;
  if (!I || !I.registerHomeSection) return;

  const MATTER_SRC = ITTAR.asset('assets/notes/matter.min.js');
  function loadMatter() {
    if (window.Matter) return Promise.resolve(window.Matter);
    if (I._matterP) return I._matterP;
    I._matterP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = MATTER_SRC; s.async = true;
      s.onload = () => (window.Matter ? res(window.Matter) : rej(new Error('matter missing')));
      s.onerror = () => { I._matterP = null; rej(new Error('matter failed to load')); };
      document.head.appendChild(s);
    });
    return I._matterP;
  }

  /* ingredient look-up: caption on hover, image aspect (w/h of the tightly cropped cut-out), body shape */
  const ING = {
    rose:    { cap: 'Damask rose', sub: 'picked before 7 am', ar: 533 / 490, k: 1.0,  shape: 'circle' },
    vetiver: { cap: 'Khus root', sub: 'two years old, Rajasthan', ar: 574 / 516, k: 1.12, shape: 'box', sx: 0.62, sy: 0.7 },
    jasmine: { cap: 'Mogra buds', sub: 'picked closed at dusk', ar: 459 / 469, k: 1.05, shape: 'box', sx: 0.78, sy: 0.8 },
    oud:     { cap: 'Agarwood', sub: 'Kamrup, Assam', ar: 504 / 457, k: 1.05, shape: 'box', sx: 0.86, sy: 0.72 },
    clay:    { cap: 'Pond clay', sub: 'baked in a Kannauj kiln', ar: 436 / 422, k: 0.95, shape: 'box', sx: 0.86, sy: 0.74 },
    spice:   { cap: 'Clove, cinnamon, cardamom', sub: '3 of 40 spices', ar: 514 / 420, k: 1.08, shape: 'box', sx: 0.86, sy: 0.7 },
    sandalwood: { cap: 'Sandalwood', sub: 'the oil it is distilled into', ar: 500 / 414, k: 1.06, shape: 'box', sx: 0.84, sy: 0.72 },
    saffron:    { cap: 'Saffron', sub: 'threads and crocus', ar: 500 / 466, k: 1.0, shape: 'box', sx: 0.8, sy: 0.78 }
  };
  const RECIPE = {
    'mitti': 'Baked pond clay, khus root and a thread of agarwood, distilled over sandalwood oil for eleven days.',
    'rooh-gulab': 'Four tonnes of Damask roses and a pinch of spice. No sandalwood: rooh is the oil that floats to the top.',
    'khus': 'Two-year-old khus roots and a little baked earth, nine days in the deg. Cold and green on skin.',
    'shamama': 'Saffron, clove, cinnamon, black cardamom and thirty-six more, then agarwood. Forty days in one oil.',
    'mogra': 'Mogra buds laid in the deg the moment they open, softened with a handful of Damask roses.',
    'oudh-kamrup': 'Kamrup agarwood soaked for a month, warmed with clove and cinnamon, distilled slowly.'
  };
  /* the shared spice cut-out keeps its white studio shadow as an opaque halo; a cleaned copy lives in assets/notes */
  const imgOf = k => (k === 'spice' ? I.asset('assets/notes/cut-spice.webp') : I.ingredientImg[k]);
  const BOTTLE_AR = 697 / 1243;       // cut-bottle aspect
  const CAP_W = 0.57, CAP_H = 0.27;   // cap share of bottle width / height (measured from the alpha mask)
  const CAT = { LIVE: 0x1, FLOOR: 0x2, WALL: 0x4, BOTTLE: 0x8, GONE: 0x10 };

  const esc = s => I.esc(s);

  function render() {
    const sc = I.scents;
    const first = sc[0];
    const tabs = sc.map((s, i) => `<button class="s-notes__tab${i === 0 ? ' is-on' : ''}" type="button" role="tab" aria-selected="${i === 0}" data-slug="${s.slug}" style="--scent:${s.bg};--scent-ink:${s.ink}">${esc(s.name)}</button>`).join('');
    const bottles = sc.map((s, i) => `<img class="s-notes__bimg${i === 0 ? ' is-on' : ''}" data-slug="${s.slug}" ${i === 0 ? `src="${s.cut}"` : `data-src="${s.cut}"`} alt="" width="697" height="1243" loading="lazy" decoding="async" draggable="false">`).join('');
    const words = 'What goes in the copper'.split(' ').map(w => `<span class="s-notes__w"><span>${w}</span></span>`).join(' ');
    return `
<section class="s-notes" style="--scent:${first.bg};--scent-ink:${first.ink}" aria-label="What goes into each attar">
  <div class="s-notes__head">
    <h2 class="s-notes__t">${words}</h2>
    <div class="s-notes__tabs" role="tablist" aria-label="Choose an attar">${tabs}</div>
    <div class="s-notes__copy" aria-live="polite">
      <p class="s-notes__recipe">${esc(RECIPE[first.slug] || first.line)}</p>
      <a class="s-notes__buy" href="#/attar/${first.slug}"><span class="link-u">${esc(first.full)}, 100 ml</span><b>${I.money(first.price)}</b></a>
      <p class="s-notes__hint"><span class="s-notes__hint-d">Grab an ingredient and throw it.</span><span class="s-notes__hint-t">Drag an ingredient and fling it.</span></p>
    </div>
  </div>
  <div class="s-notes__stage">
    <a class="s-notes__bottle" href="#/attar/${first.slug}" aria-label="${esc(first.full)}, ${I.money(first.price)}" draggable="false">${bottles}</a>
    <div class="s-notes__tag" aria-hidden="true"><b class="s-notes__tag-n"></b><span class="s-notes__tag-s"></span></div>
  </div>
</section>`;
  }

  const imgReady = img => (img.complete && img.naturalWidth ? Promise.resolve(img)
    : new Promise(r => { img.addEventListener('load', () => r(img), { once: true }); img.addEventListener('error', () => r(img), { once: true }); }));

  function mount(root) {
    const sec = root.classList && root.classList.contains('s-notes') ? root : root.querySelector('.s-notes');
    if (!sec) return () => {};
    const stage = sec.querySelector('.s-notes__stage');
    const bottleA = sec.querySelector('.s-notes__bottle');
    const tabsEl = [...sec.querySelectorAll('.s-notes__tab')];
    const recipeEl = sec.querySelector('.s-notes__recipe');
    const buyEl = sec.querySelector('.s-notes__buy');
    const tag = sec.querySelector('.s-notes__tag');
    const tagN = tag.querySelector('.s-notes__tag-n'), tagS = tag.querySelector('.s-notes__tag-s');
    const reduced = !!(I.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches);
    const touchy = !!(I.touch || matchMedia('(hover: none)').matches);
    if (touchy) sec.classList.add('is-touch');
    if (reduced) sec.classList.add('is-reduced');

    let dead = false, M = null, engine = null, raf = 0, running = false, inView = false, ratio = 0, docVisible = !document.hidden;
    let built = false, started = false, W = 0, H = 0, step = 0, acc = 0, last = 0, drag = null;
    let current = I.scents[0].slug;
    let floor = null, walls = [], bottleParts = [], bottleBox = null;
    const items = [];       // live + gone bodies: {el, body, w, h, kind, gone}
    const queue = [];       // pending spawns: {at(step), kind, size}
    const offs = [];
    const timers = new Set();
    const on = (t, e, f, o) => { t.addEventListener(e, f, o); offs.push(() => t.removeEventListener(e, f, o)); };
    const later = (f, ms) => { const id = setTimeout(() => { timers.delete(id); if (!dead) f(); }, ms); timers.add(id); return id; };

    /* ---------- entrance (headline words, tabs) ---------- */
    let ctx = null;
    if (window.gsap && !reduced) {
      ctx = gsap.context(() => {
        gsap.set(sec.querySelectorAll('.s-notes__w > span'), { yPercent: 0, y: 28, opacity: 0, filter: 'blur(10px)' });
        gsap.set(sec.querySelectorAll('.s-notes__tab, .s-notes__copy > *'), { y: 18, opacity: 0, filter: 'blur(8px)' });
      }, sec);
    }
    let entered = false;
    function enter() {
      if (entered) return; entered = true;
      if (!ctx) return;
      ctx.add(() => {
        gsap.to(sec.querySelectorAll('.s-notes__w > span'), { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.07 });
        gsap.to(sec.querySelectorAll('.s-notes__tab'), { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.8, ease: 'expo.out', stagger: 0.05, delay: 0.3 });
        gsap.to(sec.querySelectorAll('.s-notes__copy > *'), { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.45, clearProps: 'filter' });
      });
    }

    /* ---------- sizing ---------- */
    const phone = () => W < 600;
    function measure() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; }
    function bottleSize() {
      let bh = phone() ? Math.min(H * 0.34, 290) : Math.min(H * 0.5, W * 0.42, 470);
      bh = Math.max(bh, 170);
      return { w: bh * BOTTLE_AR, h: bh };
    }
    function baseSize() {
      if (phone()) return Math.max(54, Math.min(W * 0.19, 84));
      return Math.max(62, Math.min(W * 0.072, 122)) * Math.min(1, Math.max(0.7, H / 860));
    }
    function count() { return phone() ? 15 : W < 1100 ? 24 : 32; }

    /* ---------- world ---------- */
    const T = 400;
    function setStatic() {
      const { Bodies, Composite } = M;
      const tall = H * 8 + 4000;
      if (floor) Composite.remove(engine.world, [floor, ...walls, ...bottleParts]);
      const opt = (cat, mask) => ({ isStatic: true, friction: 0.8, restitution: 0.15, collisionFilter: { category: cat, mask } });
      floor = Bodies.rectangle(W / 2, H + T / 2, W + T * 2, T, opt(CAT.FLOOR, CAT.LIVE));
      walls = [
        Bodies.rectangle(-T / 2, H - tall / 2, T, tall, opt(CAT.WALL, CAT.LIVE)),
        Bodies.rectangle(W + T / 2, H - tall / 2, T, tall, opt(CAT.WALL, CAT.LIVE))
      ];
      // bottle stands in the middle on the floor: glass body + narrower cap
      const b = bottleSize();
      const cx = W / 2, by = H;
      const bodyH = b.h * (1 - CAP_H), capH = b.h * CAP_H;
      const glass = Bodies.rectangle(cx, by - bodyH / 2, b.w * 0.97, bodyH, { ...opt(CAT.BOTTLE, CAT.LIVE), chamfer: { radius: b.w * 0.05 } });
      const cap = Bodies.rectangle(cx, by - bodyH - capH / 2 + 2, b.w * CAP_W, capH + 4, { ...opt(CAT.BOTTLE, CAT.LIVE), chamfer: { radius: b.w * 0.03 } });
      bottleParts = [glass, cap];
      bottleBox = { x: cx - b.w / 2, y: by - b.h, w: b.w, h: b.h };
      Composite.add(engine.world, [floor, ...walls, ...bottleParts]);
      bottleA.style.width = b.w + 'px'; bottleA.style.height = b.h + 'px';
      bottleA.style.transform = `translate3d(${(cx - b.w / 2).toFixed(1)}px,${(by - b.h).toFixed(1)}px,0)`;
    }

    function makeItem(kind, size) {
      const { Bodies } = M;
      const d = ING[kind];
      const s = size * d.k;
      const w = s * Math.sqrt(d.ar), h = s / Math.sqrt(d.ar);
      const common = {
        friction: 0.6, frictionStatic: 0.9, frictionAir: 0.014, restitution: 0.28, density: 0.0016, sleepThreshold: 45,
        collisionFilter: { category: CAT.LIVE, mask: CAT.LIVE | CAT.FLOOR | CAT.WALL | CAT.BOTTLE }
      };
      let body;
      if (d.shape === 'circle') body = Bodies.circle(0, 0, Math.min(w, h) * 0.47, { ...common, restitution: 0.34 });
      else body = Bodies.rectangle(0, 0, w * d.sx, h * d.sy, { ...common, chamfer: { radius: Math.min(w * d.sx, h * d.sy) * 0.3 } });
      const el = document.createElement('img');
      el.className = 's-notes__i';
      el.src = imgOf(kind);
      el.alt = ''; el.draggable = false; el.decoding = 'async';
      el.width = Math.round(w); el.height = Math.round(h);
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.dataset.kind = kind;
      stage.appendChild(el);
      return { el, body, w, h, kind, gone: false };
    }

    /* build a spawn list for a scent: first ingredient dominates, rest share */
    function recipeList(slug) {
      const s = I.bySlug(slug);
      const ks = (s && s.ingredients && s.ingredients.length ? s.ingredients : ['clay']).filter(k => ING[k]);
      const n = count();
      const weights = ks.length === 1 ? [1] : ks.length === 2 ? [0.6, 0.4] : [0.46, 0.32, 0.22];
      const list = [];
      ks.forEach((k, i) => { const m = Math.max(2, Math.round(n * (weights[i] || 0.2))); for (let j = 0; j < m; j++) list.push(k); });
      for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; }
      return list.slice(0, n + 2);
    }

    function queueRain(slug, delaySteps = 0) {
      const list = recipeList(slug);
      const G = baseSize();
      const gap = phone() ? 5 : 3; // steps between drops
      list.forEach((k, i) => queue.push({ at: step + delaySteps + i * gap + ((Math.random() * 2) | 0), kind: k, size: G * (0.74 + Math.random() * 0.5) }));
    }

    function spawn(q) {
      const it = makeItem(q.kind, q.size);
      const { Body, Composite } = M;
      const margin = Math.max(it.w * 0.6, W * 0.04);
      // bias drops a little toward the bottle so the pile hugs it
      const r = Math.random();
      const x = r < 0.35 ? W / 2 + (Math.random() - 0.5) * Math.min(W * 0.36, 420) : margin + Math.random() * Math.max(10, W - margin * 2);
      Body.setPosition(it.body, { x, y: -it.h - 10 - Math.random() * 40 });
      Body.setAngle(it.body, (Math.random() - 0.5) * 2.4);
      Body.setVelocity(it.body, { x: (Math.random() - 0.5) * 2.4, y: 5 + Math.random() * 5 });
      Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.12);
      Composite.add(engine.world, it.body);
      items.push(it);
      place(it);
      requestAnimationFrame(() => it.el.classList.add('is-in'));
    }

    function sweep() {
      for (const it of items) {
        if (it.gone) continue;
        it.gone = true;
        it.el.classList.add('is-gone');
        it.body.collisionFilter = { category: CAT.GONE, mask: 0, group: 0 };
        M.Sleeping.set(it.body, false);
        M.Body.setVelocity(it.body, { x: (Math.random() - 0.5) * 3, y: 2 + Math.random() * 4 });
        M.Body.setAngularVelocity(it.body, (Math.random() - 0.5) * 0.12);
      }
      if (drag) endDrag(null);
      queue.length = 0;
      hideTag();
    }

    function place(it) {
      const b = it.body;
      it.el.style.transform = `translate3d(${(b.position.x - it.w / 2).toFixed(2)}px,${(b.position.y - it.h / 2).toFixed(2)}px,0) rotate(${b.angle.toFixed(4)}rad)`;
    }

    function stepOnce() {
      while (queue.length && queue[0].at <= step) spawn(queue.shift());
      M.Engine.update(engine, 1000 / 60);
      step++;
      // remove swept bodies once they are below the floor; guard live ones against tunnelling
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i], p = it.body.position;
        if (it.gone) {
          if (p.y > H + Math.max(it.w, it.h) + 40) { M.Composite.remove(engine.world, it.body); it.el.remove(); items.splice(i, 1); }
        } else if (p.y > H + 80 || p.x < -150 || p.x > W + 150) {
          M.Body.setPosition(it.body, { x: Math.min(W - 60, Math.max(60, p.x)), y: -it.h });
          M.Body.setVelocity(it.body, { x: 0, y: 2 });
        }
      }
    }

    function quiet() {
      if (queue.length || drag) return false;
      for (const it of items) if (it.gone || !it.body.isSleeping) return false;
      return true;
    }

    function tick(t) {
      raf = 0;
      if (dead || !running) return;
      const dt = Math.min(64, last ? t - last : 16.67); last = t;
      acc += dt;
      let n = 0;
      while (acc >= 1000 / 60 && n < 3) { stepOnce(); acc -= 1000 / 60; n++; }
      if (n === 3) acc = 0;
      for (const it of items) place(it);
      if (drag && tagFor) moveTagTo(drag.it);
      if (quiet()) { running = false; sec.classList.add('is-settled'); return; }
      raf = requestAnimationFrame(tick);
    }
    function wake() {
      if (!built || dead || reduced) return;
      sec.classList.remove('is-settled');
      if (!running && inView && docVisible) { running = true; last = 0; acc = 0; raf = requestAnimationFrame(tick); }
    }
    function pause() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    /* reduced motion: settle the pile silently and show it arranged */
    function settleStatic(slug) {
      for (const it of items) { M.Composite.remove(engine.world, it.body); it.el.remove(); }
      items.length = 0; queue.length = 0;
      queueRain(slug, 0);
      for (let k = 0; k < 1100; k++) stepOnce();
      for (const it of items) { place(it); it.el.classList.add('is-in'); }
    }

    /* ---------- scent switch ---------- */
    function setBottle(s) {
      bottleA.href = '#/attar/' + s.slug;
      bottleA.setAttribute('aria-label', `${s.full}, ${I.money(s.price)}`);
      bottleA.querySelectorAll('.s-notes__bimg').forEach(im => {
        const onNow = im.dataset.slug === s.slug;
        if (onNow && !im.getAttribute('src')) { im.loading = 'eager'; im.src = im.dataset.src; }
        im.classList.toggle('is-on', onNow);
      });
    }
    function setCopy(s) {
      sec.style.setProperty('--scent', s.bg);
      sec.style.setProperty('--scent-ink', s.ink);
      tabsEl.forEach(b => { const o = b.dataset.slug === s.slug; b.classList.toggle('is-on', o); b.setAttribute('aria-selected', o); });
      const swap = () => {
        recipeEl.textContent = RECIPE[s.slug] || s.line;
        buyEl.href = '#/attar/' + s.slug;
        buyEl.innerHTML = `<span class="link-u">${esc(s.full)}, 100 ml</span><b>${I.money(s.price)}</b>`;
      };
      if (window.gsap && !reduced && entered) {
        const els = [recipeEl, buyEl];
        gsap.killTweensOf(els);
        gsap.to(els, { opacity: 0, y: -8, filter: 'blur(6px)', duration: 0.22, ease: 'power2.in', onComplete: () => {
          swap();
          gsap.fromTo(els, { opacity: 0, y: 16, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'expo.out', stagger: 0.06, clearProps: 'filter' });
        } });
      } else swap();
    }
    function choose(slug, force) {
      const s = I.bySlug(slug);
      if (!s || (slug === current && !force)) return;
      current = slug;
      setCopy(s); setBottle(s);
      if (!built) return;
      if (reduced) { settleStatic(slug); return; }
      sweep();
      queueRain(slug, 8);
      started = true;
      wake();
    }
    tabsEl.forEach(b => on(b, 'click', () => {
      if (b.dataset.slug === current && started && !reduced) { // same tab again: shake the pile up and rain once more
        sweep(); queueRain(current, 8); wake(); return;
      }
      choose(b.dataset.slug);
    }));
    on(sec.querySelector('.s-notes__tabs'), 'keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const i = tabsEl.findIndex(b => b.dataset.slug === current);
      const n = tabsEl[(i + (e.key === 'ArrowRight' ? 1 : tabsEl.length - 1)) % tabsEl.length];
      n.focus(); choose(n.dataset.slug); e.preventDefault();
    });

    function firstRain() {
      if (started || !built) return;
      started = true;
      if (reduced) { settleStatic(current); return; }
      queueRain(current, 0);
      wake();
      // warm the other bottles + ingredient images once the first rain is underway
      later(() => {
        bottleA.querySelectorAll('.s-notes__bimg[data-src]').forEach(im => { if (!im.getAttribute('src')) { const p = new Image(); p.decoding = 'async'; p.src = im.dataset.src; } });
        Object.keys(ING).forEach(k => { const p = new Image(); p.src = imgOf(k); });
      }, 2600);
    }

    /* ---------- build ---------- */
    async function build() {
      const first = I.bySlug(current);
      const ks = new Set(first.ingredients);
      await Promise.all([...ks].map(k => { const p = new Image(); p.src = imgOf(k); return imgReady(p); }));
      const bon = bottleA.querySelector('.s-notes__bimg.is-on');
      bon.loading = 'eager';
      await Promise.race([imgReady(bon), new Promise(r => setTimeout(r, 2500))]);
      M = await loadMatter();
      if (dead) return;
      engine = M.Engine.create({ enableSleeping: true, positionIterations: 8, velocityIterations: 6 });
      engine.gravity.y = 1.1;
      measure();
      setStatic();
      built = true;
      sec.classList.add('is-ready');
      if (inView && ratio >= (phone() ? 0.3 : 0.42)) firstRain();
    }

    /* ---------- visibility ---------- */
    const io = new IntersectionObserver(es => {
      for (const e of es) {
        inView = e.isIntersecting; ratio = e.intersectionRatio;
        if (inView) {
          if (ratio > 0.15) enter();
          if (ratio >= (W && W < 600 ? 0.3 : 0.42)) firstRain();
          if (started) wake();
        } else pause();
      }
    }, { threshold: [0, 0.15, 0.3, 0.42, 0.6] });
    io.observe(sec);
    on(document, 'visibilitychange', () => { docVisible = !document.hidden; if (docVisible) wake(); else pause(); });

    let building = false;
    const near = new IntersectionObserver(es => {
      if (building || !es.some(e => e.isIntersecting)) return;
      building = true; near.disconnect();
      build().catch(err => { console.error('[notes]', err); sec.classList.add('is-fallback'); });
    }, { rootMargin: '0px 0px 120% 0px' });
    near.observe(sec);

    let rsT = 0;
    const ro = new ResizeObserver(() => {
      clearTimeout(rsT);
      rsT = setTimeout(() => {
        if (!engine || dead) return;
        const oW = W; measure();
        if (Math.abs(oW - W) < 1 && Math.abs(H - (bottleBox ? bottleBox.y + bottleBox.h : H)) < 1) return;
        setStatic();
        for (const it of items) {
          if (!it.gone && it.body.position.x > W - 20) M.Body.setPosition(it.body, { x: W - 60, y: Math.min(it.body.position.y, H - 60) });
          M.Sleeping.set(it.body, false);
        }
        if (reduced && started) settleStatic(current); else wake();
      }, 140);
    });
    ro.observe(stage);

    /* ---------- grab and throw ---------- */
    function local(e) { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function itemOf(target) {
      const n = target && target.closest && target.closest('.s-notes__i');
      return n ? items.find(i => i.el === n && !i.gone) : null;
    }
    let suppressClick = false;
    function onDown(e) {
      if (!built || reduced || (e.button !== undefined && e.button !== 0)) return;
      const it = itemOf(e.target);
      if (!it) return;
      e.preventDefault();
      if (drag) endDrag(null);
      const p = local(e), b = it.body;
      M.Sleeping.set(b, false);
      const dx = p.x - b.position.x, dy = p.y - b.position.y;
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const con = M.Constraint.create({ pointA: { x: p.x, y: p.y }, bodyB: b, pointB: { x: dx * c - dy * s, y: dx * s + dy * c }, stiffness: 0.2, damping: 0.08, length: 0 });
      M.Composite.add(engine.world, con);
      drag = { it, con, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, hist: [{ x: p.x, y: p.y, t: performance.now() }] };
      suppressClick = true;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      sec.classList.add('is-dragging'); it.el.classList.add('is-grabbed');
      showTag(it, e);
      wake();
    }
    function onMove(e) {
      if (drag && e.pointerId === drag.id) {
        const p = local(e);
        drag.con.pointA.x = p.x; drag.con.pointA.y = p.y;
        if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) drag.moved = true;
        const now = performance.now();
        drag.hist.push({ x: p.x, y: p.y, t: now });
        while (drag.hist.length > 2 && now - drag.hist[0].t > 90) drag.hist.shift();
        M.Sleeping.set(drag.it.body, false);
        if (!running) wake();
        return;
      }
      if (e.pointerType === 'mouse') hover(e);
    }
    function endDrag(e) {
      if (!drag) return;
      const d = drag; drag = null;
      if (engine) M.Composite.remove(engine.world, d.con);
      d.it.el.classList.remove('is-grabbed'); sec.classList.remove('is-dragging');
      try { stage.releasePointerCapture(d.id); } catch (_) {}
      if (e && d.moved && d.hist.length > 1) {
        const a = d.hist[0], z = d.hist[d.hist.length - 1];
        const dt = Math.max(8, z.t - a.t);
        let vx = (z.x - a.x) / dt * 16.67, vy = (z.y - a.y) / dt * 16.67;
        const sp = Math.hypot(vx, vy), max = 44;
        if (sp > max) { vx *= max / sp; vy *= max / sp; }
        const bv = d.it.body.velocity;
        let fx = bv.x * 0.3 + vx * 0.7, fy = bv.y * 0.3 + vy * 0.7;
        const fs = Math.hypot(fx, fy), cap = 25;
        if (fs > cap) { fx *= cap / fs; fy *= cap / fs; }
        M.Body.setVelocity(d.it.body, { x: fx, y: fy });
        M.Body.setAngularVelocity(d.it.body, Math.max(-0.4, Math.min(0.4, d.it.body.angularVelocity * 0.5 + fx * 0.004)));
      } else if (d.it.body.speed > 25) {
        const k = 25 / d.it.body.speed;
        M.Body.setVelocity(d.it.body, { x: d.it.body.velocity.x * k, y: d.it.body.velocity.y * k });
      }
      if (e && e.pointerType === 'mouse' && d.moved) hideTag();
      else if (!e || e.pointerType !== 'mouse') later(hideTag, 900);
      later(() => { suppressClick = false; }, 60);
      wake();
    }
    function onUp(e) { if (drag && e.pointerId === drag.id) endDrag(e); }

    /* hover caption: "Damask rose · picked before 7 am" */
    let tagFor = null;
    function showTag(it, e) {
      if (tagFor !== it) {
        tagFor = it;
        const d = ING[it.kind];
        tagN.textContent = d.cap; tagS.textContent = d.sub;
        tag.classList.add('is-on');
      }
      if (e && e.pointerType === 'mouse') moveTag(local(e)); else moveTagTo(it);
    }
    function moveTag(q) {
      const tw = tag.offsetWidth || 200, th = tag.offsetHeight || 30;
      const x = Math.max(8, Math.min(W - tw - 8, q.x + 16)), y = Math.max(8, q.y - th - 14);
      tag.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
    function moveTagTo(it) {
      const p = it.body.position, tw = tag.offsetWidth || 200;
      moveTag({ x: p.x - tw / 2 - 16, y: p.y - it.h * 0.55 });
    }
    function hover(e) {
      if (drag) return;
      const it = itemOf(e.target);
      if (it) { showTag(it, e); return; }
      if (bottleA.contains(e.target)) {
        const s = I.bySlug(current);
        if (tagFor !== 'bottle') { tagFor = 'bottle'; tagN.textContent = s.full; tagS.textContent = `100 ml · ${I.money(s.price)}`; tag.classList.add('is-on'); }
        moveTag(local(e));
        return;
      }
      hideTag();
    }
    function hideTag() { if (tagFor && !drag) { tagFor = null; tag.classList.remove('is-on'); } }

    on(stage, 'pointerdown', onDown);
    on(stage, 'pointermove', onMove);
    on(stage, 'pointerup', onUp);
    on(stage, 'pointercancel', onUp);
    on(stage, 'lostpointercapture', e => { if (drag && e.pointerId === drag.id) endDrag(e); });
    on(stage, 'pointerleave', e => { if (!drag && e.pointerType === 'mouse') hideTag(); });
    on(stage, 'dragstart', e => e.preventDefault());
    on(stage, 'contextmenu', e => { if (itemOf(e.target)) e.preventDefault(); });
    on(bottleA, 'click', e => { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);

    return () => {
      dead = true; pause();
      io.disconnect(); near.disconnect(); ro.disconnect(); clearTimeout(rsT);
      timers.forEach(clearTimeout); timers.clear();
      offs.forEach(f => f()); offs.length = 0;
      if (ctx) ctx.revert();
      if (window.gsap) gsap.killTweensOf([recipeEl, buyEl]);
      if (engine && M) { M.Composite.clear(engine.world, false); M.Engine.clear(engine); }
      items.forEach(it => it.el.remove());
      engine = null; items.length = 0; queue.length = 0; drag = null;
    };
  }

  I.registerHomeSection('notes', { render, mount });
})();
