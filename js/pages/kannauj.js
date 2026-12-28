/* kannauj page: the town and the house. Signature: WebGL steam over the distillery photo that the cursor stirs. */
(function(){
  const I = window.ITTAR;
  const esc = s => I.esc(s);

  const PARTS = [
    { k:'town', n:'01', h:'A town that smells of rose', img:I.places.field, alt:'Women picking roses at dawn near Kannauj',
      p:['Kannauj sits on the Ganga in Uttar Pradesh, about two hours west of Lucknow. Its families have distilled attar here for centuries, long before anyone sold perfume in glass.',
         'In April and May the rose fields around the town are picked at dawn. By seven the sacks are on their way to the degs.'] },
    { k:'deg', n:'02', h:'Deg and bhapka', img:I.places.distillery, alt:'Copper degs over wood fires with bamboo pipes',
      p:['A deg is a round copper still set into a brick hearth over a wood fire. Flowers and water go in, the lid is sealed with clay, and the steam leaves through a bamboo pipe called a chonga.',
         'The chonga runs into a bhapka, a copper receiver sitting in a tank of cool water. The distiller judges the heat by touch and by the sound of the water.'] },
    { k:'oil', n:'03', h:'Sandalwood, then clay', img:I.places.kuppi, alt:'Leather kuppi flasks ageing attar',
      p:['The bhapka is not empty. It holds sandalwood oil, and the scented steam condenses straight into it. Run the same oil through fresh petals again and again and it becomes attar.',
         'Mitti is the strangest of them: discs of clay from a dried pond bed, baked in a kiln and distilled the same way. It smells of the first rain on hot ground.'] },
    { k:'house', n:'04', h:'The house', img:I.bySlug('mitti').mood, alt:'Ittar Mitti bottle on cracked red earth in the rain',
      p:[`${I.house.founded}. Six attars, each made in its season: rose in spring, khus and mogra in the heat, mitti before the monsoon, shamama in winter.`,
         'Every bottle carries its batch number and the month it left the deg.'] }
  ];

  function render(){
    const M = I.bySlug('mitti');
    const word = 'Kannauj'.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
    return `<article class="pg-kannauj">
      <header class="pg-kannauj__open" data-open>
        <img class="pg-kannauj__open-img" src="${I.places.distillery}" alt="Copper degs sealed with clay over wood fires in a Kannauj distillery" width="2000" height="1125" fetchpriority="high">
        <canvas class="pg-kannauj__steam" aria-hidden="true"></canvas>
        <div class="pg-kannauj__open-shade" aria-hidden="true"></div>
        <p class="pg-kannauj__kicker pg-kannauj__fade" style="--i:2">Uttar Pradesh, India</p>
        <h1 class="pg-kannauj__word" aria-label="Kannauj">${word}</h1>
        <p class="pg-kannauj__open-lead pg-kannauj__fade" style="--i:6">Where attar is still distilled in copper over wood fires. Move through the steam.</p>
      </header>

      <section class="pg-kannauj__story" aria-label="The story of Kannauj attar">
        <div class="pg-kannauj__stack" aria-hidden="true">
          <div class="pg-kannauj__stack-in">
            ${PARTS.map((p, i) => `<figure class="pg-kannauj__shot${i === 0 ? ' is-on' : ''}" data-shot="${i}"><img src="${p.img}" alt="" width="2000" height="1125" loading="lazy" decoding="async"></figure>`).join('')}
            <ol class="pg-kannauj__dots">${PARTS.map((p, i) => `<li class="${i === 0 ? 'is-on' : ''}" data-dot="${i}">${p.n}</li>`).join('')}</ol>
          </div>
        </div>
        <div class="pg-kannauj__essay">
          ${PARTS.map((p, i) => `<section class="pg-kannauj__part" data-part="${i}">
            <figure class="pg-kannauj__inline"><img src="${p.img}" alt="${esc(p.alt)}" width="2000" height="1125" loading="lazy" decoding="async"></figure>
            <span class="pg-kannauj__n pg-kannauj__fade" style="--i:0">${p.n}</span>
            <h2 class="pg-kannauj__h pg-kannauj__fade" style="--i:1">${esc(p.h)}</h2>
            ${p.p.map((t, j) => `<p class="pg-kannauj__p pg-kannauj__fade" style="--i:${j + 2}">${esc(t)}</p>`).join('')}
          </section>`).join('')}
          <blockquote class="pg-kannauj__pull pg-kannauj__part" data-part="3">
            <span class="pg-kannauj__fade" style="--i:0">${esc(M.input)}</span>
            <span class="pg-kannauj__fade" style="--i:1">→ ${esc(M.output)}</span>
            <cite class="pg-kannauj__fade" style="--i:2">Mitti, batch ${esc(M.batch)}, distilled ${esc(M.distilled)}</cite>
          </blockquote>
        </div>
      </section>

      <section class="pg-kannauj__six" aria-label="The six attars">
        <div class="pg-kannauj__six-head">
          <h2 class="pg-kannauj__six-h pg-kannauj__fade" style="--i:0">Six attars, six seasons</h2>
          <a class="pg-kannauj__six-all link-u pg-kannauj__fade" style="--i:1" href="#/shop">Shop all</a>
        </div>
        <div class="pg-kannauj__rail">${I.scents.map(s => `<div class="pg-kannauj__cell"><span class="pg-kannauj__season">${esc(s.season)}</span>${I.productCard(s)}</div>`).join('')}</div>
      </section>

      <section class="pg-kannauj__visit" aria-label="Visit">
        <figure class="pg-kannauj__visit-img"><img src="${I.places.kuppi}" alt="Leather kuppi flasks on a stone ledge in the Kannauj distillery" width="2000" height="1125" loading="lazy" decoding="async"></figure>
        <div class="pg-kannauj__visit-txt">
          <h2 class="pg-kannauj__visit-h pg-kannauj__fade" style="--i:0">Come and smell it</h2>
          <dl class="pg-kannauj__dl">
            <div class="pg-kannauj__fade" style="--i:1"><dt>Distillery</dt><dd>${esc(I.house.address)}</dd></div>
            <div class="pg-kannauj__fade" style="--i:2"><dt>Studio</dt><dd>${esc(I.house.studio.replace(/^Studio:\s*/, ''))}</dd></div>
            <div class="pg-kannauj__fade" style="--i:3"><dt>Hours</dt><dd>${esc(I.house.hours)}</dd></div>
            <div class="pg-kannauj__fade" style="--i:4"><dt>Call</dt><dd><a class="link-u" href="tel:${I.house.phone.replace(/\s/g, '')}">${esc(I.house.phone)}</a></dd></div>
          </dl>
          <p class="pg-kannauj__visit-note pg-kannauj__fade" style="--i:5">In rose season, April to May, the degs run from dawn. Ask the studio and we will tell you which days.</p>
          <a class="btn btn--light pg-kannauj__fade" style="--i:6" href="#/attar/mitti">Start with Mitti · ${I.money(I.bySlug('mitti').price)}</a>
        </div>
      </section>
    </article>`;
  }

  /* ---------- WebGL steam ---------- */
  const VS = `attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FS = `precision highp float;
varying vec2 v; uniform sampler2D img; uniform vec2 res, ir; uniform float t, ld; uniform vec4 pt[12];
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
void main(){
  vec2 uv = v; uv.y = 1. - uv.y;
  float ar = res.x / res.y; vec2 P = vec2(uv.x * ar, uv.y);
  vec2 sw = vec2(0.); float stir = 0.;
  for (int i = 0; i < 12; i++){
    vec4 q = pt[i]; if (q.w <= 0.) continue;
    vec2 d = P - vec2(q.x * ar, q.y); float r = length(d);
    float f = q.w * exp(-r * r / .022);
    sw += vec2(-d.y, d.x) * f * 2.2 + d * f * .6; stir += f;
  }
  vec2 sp = P * 2.2 + sw * 1.6;
  vec2 q2 = vec2(fbm(sp + vec2(0., t * .12)), fbm(sp + vec2(5.2, t * .09 + 1.3)));
  float sm = fbm(sp * 1.3 + q2 * 1.8 + vec2(t * .03, t * .2));
  float band = smoothstep(.95, .15, uv.y) * .55 + .3;
  float dens = smoothstep(.42, .92, sm) * band * ld;
  dens += stir * smoothstep(.3, .8, sm) * .9;
  vec2 tuv = uv + (q2 - .5) * .01 * (1. + stir * 2.) + sw * .028;
  vec2 s = res / ir; float sc = max(s.x, s.y); vec2 c = (tuv - .5) * s / sc + .5;
  vec3 col = texture2D(img, c).rgb;
  vec3 steam = vec3(.97, .93, .88);
  col = mix(col, steam, clamp(dens * .62, 0., .82));
  col += vec3(1., .78, .5) * stir * .05;
  gl_FragColor = vec4(col, 1.);
}`;

  function steam(wrap, cv, src){
    const gl = cv.getContext('webgl', { alpha:false, antialias:false, premultipliedAlpha:false, preserveDrawingBuffer:false });
    if (!gl) return null;
    const mk = (type, s) => { const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)){ console.warn(gl.getShaderInfoLog(sh)); return null; } return sh; };
    const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return null;
    const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(pr, n);
    const uRes = U('res'), uIr = U('ir'), uT = U('t'), uPt = U('pt'), uLd = U('ld');
    const tex = gl.createTexture(); let ready = false, iw = 2000, ih = 1125;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { if (gl.isContextLost()) return; gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); iw = im.naturalWidth; ih = im.naturalHeight; ready = true; wrap.classList.add('is-gl'); };
    im.src = src;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const size = () => { const r = wrap.getBoundingClientRect(); const w = Math.round(r.width * dpr * .75), h = Math.round(r.height * dpr * .75); if (w !== W || h !== H){ W = cv.width = w; H = cv.height = h; gl.viewport(0, 0, w, h); } };
    size();
    const pts = []; let mx = -1, my = -1, last = 0, auto = 0;
    const pushPt = (x, y, s) => { pts.unshift({ x, y, w:s }); if (pts.length > 12) pts.pop(); };
    const onMove = e => { const r = wrap.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const sp = mx < 0 ? 0 : Math.hypot(x - mx, y - my); mx = x; my = y; last = performance.now(); if (sp > .004 || !pts.length) pushPt(x, y, Math.min(1, .35 + sp * 14)); };
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerdown', onMove);
    const arr = new Float32Array(48);
    let ld = 0;
    function frame(now, dt){
      if (!ready) return;
      size();
      // idle: a slow invisible hand drifts through so the steam is never static
      if (now - last > 2200){ auto += dt; const ax = .5 + .32 * Math.sin(auto * .45), ay = .45 + .18 * Math.sin(auto * .71 + 1); if ((auto * 10 | 0) % 2 === 0) pushPt(ax, ay, .45); }
      ld = Math.min(1, ld + dt * .5);
      for (let i = 0; i < 12; i++){ const q = pts[i]; if (q){ q.w *= Math.pow(.25, dt); arr.set([q.x, q.y, 0, q.w > .01 ? q.w : 0], i * 4); } else arr.set([0, 0, 0, 0], i * 4); }
      gl.uniform2f(uRes, W, H); gl.uniform2f(uIr, iw, ih); gl.uniform1f(uT, now / 1000); gl.uniform1f(uLd, ld); gl.uniform4fv(uPt, arr);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return { frame, destroy(){ wrap.removeEventListener('pointermove', onMove); wrap.removeEventListener('pointerdown', onMove); im.onload = null;
      gl.deleteTexture(tex); gl.deleteBuffer(buf); gl.deleteProgram(pr); const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } };
  }

  function mount(root){
    const offs = [];
    const open = root.querySelector('[data-open]'), cv = root.querySelector('.pg-kannauj__steam');
    requestAnimationFrame(() => open.classList.add('is-in'));
    // steam
    let fx = null, raf = 0, vis = true, lastT = 0;
    if (!I.reduced) fx = steam(open, cv, I.places.distillery);
    const loop = now => { raf = requestAnimationFrame(loop); const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0; lastT = now; if (vis && !document.hidden && fx) fx.frame(now, dt); };
    if (fx){
      raf = requestAnimationFrame(loop);
      const io = new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; }), { threshold:0 }); io.observe(open); offs.push(() => io.disconnect());
    }
    // opener parallax
    const word = root.querySelector('.pg-kannauj__word');
    const onScroll = () => { const r = open.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / r.height));
      word.style.transform = `translate3d(0,${(p * -18).toFixed(2)}vh,0)`; open.style.setProperty('--fade', (1 - p * .7).toFixed(3)); };
    window.addEventListener('scroll', onScroll, { passive:true }); offs.push(() => window.removeEventListener('scroll', onScroll)); onScroll();
    // reveals
    const rev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add('is-in'); rev.unobserve(e.target); } }), { rootMargin:'0px 0px -12% 0px' });
    root.querySelectorAll('.pg-kannauj__part,.pg-kannauj__six,.pg-kannauj__visit').forEach(n => rev.observe(n)); offs.push(() => rev.disconnect());
    if (I.reduced) root.querySelectorAll('.pg-kannauj__part,.pg-kannauj__six,.pg-kannauj__visit').forEach(n => n.classList.add('is-in'));
    // sticky stack swap
    const shots = [...root.querySelectorAll('[data-shot]')], dots = [...root.querySelectorAll('[data-dot]')];
    let cur = 0;
    const set = i => { if (i === cur) return; const prev = cur; cur = i;
      shots.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('is-prev', k === prev); s.classList.toggle('is-up', k < i); });
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i)); };
    const parts = [...root.querySelectorAll('.pg-kannauj__part[data-part]')];
    const spy = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) set(+e.target.dataset.part); }); }, { rootMargin:'-45% 0px -45% 0px' });
    parts.forEach(p => spy.observe(p)); offs.push(() => spy.disconnect());
    // stack parallax inside frame
    const stackIn = root.querySelector('.pg-kannauj__stack-in');
    const onSc2 = () => { const r = stackIn.getBoundingClientRect(); const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; stackIn.style.setProperty('--py', (c * -4).toFixed(2) + '%'); };
    window.addEventListener('scroll', onSc2, { passive:true }); offs.push(() => window.removeEventListener('scroll', onSc2)); onSc2();
    // watery hover on cards if shop agent provides it
    if (I.fx && typeof I.fx.liquid === 'function'){ root.querySelectorAll('.pg-kannauj__rail .pcard__media').forEach(m => { try { const c = I.fx.liquid(m, {}); if (typeof c === 'function') offs.push(c); } catch(e){} }); }
    return () => { cancelAnimationFrame(raf); if (fx) fx.destroy(); offs.forEach(f => { try { f(); } catch(e){} }); };
  }

  I.registerPage('kannauj', { title:'Kannauj · youssefparfum', render, mount });
})();
