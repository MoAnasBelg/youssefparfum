/* rainmask: "Petrichor". The word MITTI fills with the slow-motion splash video like a glass filling with
   muddy rain water as you scroll; the cursor ripples the water (CPU wave sim -> WebGL displacement of the video).
   When full, the camera dives through the first I and the video floods the screen, then one fact line. */
(function(){
  const WORD = 'MITTI';
  const FACT = 'Petrichor: the word for the smell of rain on dry earth. In Kannauj they have bottled it since long before the word existed.';

  function render(){
    const s = ITTAR.bySlug('mitti') || { price: 4800 };
    const words = FACT.split(' ').map((w, i) => `<span class="rm-w" style="--i:${i}">${ITTAR.esc(w)}</span>`).join(' ');
    return `<section class="s-rainmask" aria-label="Petrichor">
  <div class="rm-stage">
    <video class="rm-video" src="${ITTAR.video.splash}" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>
    <div class="rm-static" aria-hidden="true"><span class="rm-static__word">${WORD}</span></div>
    <canvas class="rm-gl" aria-hidden="true"></canvas>
    <div class="rm-shade" aria-hidden="true"></div>
    <h2 class="sr-only">Mitti: the first monsoon rain, bottled</h2>
    <div class="rm-ui">
      <p class="rm-label">Monsoon, Kannauj</p>
      <p class="rm-cap">The first rain of June on sun-baked clay.<br>Distilled over sandalwood oil, poured into Mitti.</p>
      <p class="rm-hint"><span class="rm-hint__dot" aria-hidden="true"></span><span class="rm-hint__t">${ITTAR.touch ? 'Drag a finger through the water' : 'Move through the water'}</span></p>
      <a class="rm-shop" href="#/attar/mitti"><span>Ittar Mitti</span><span class="rm-shop__p">${ITTAR.money(s.price)}</span></a>
    </div>
    <div class="rm-fact"><p class="rm-fact__line">${words}</p></div>
  </div>
</section>`;
  }

  const VS = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
  const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uVid, uMask, uH;
uniform vec2 uRes, uVidScale, uTexel, uZC;
uniform vec4 uBox;
uniform float uTime, uFill, uZoom, uFull, uWave, uHasVid;
float H(vec2 p){ return texture2D(uH, p).r - 0.502; }
vec3 grade(vec3 c){
  float l = dot(c, vec3(0.299,0.587,0.114));
  c = mix(vec3(l), c, 0.62);
  c *= vec3(1.16, 0.97, 0.76);
  c.g = mix(c.g, (c.r + c.b) * 0.5, 0.18);
  c = (c - 0.5) * 1.14 + 0.47;
  return clamp(c, 0., 1.);
}
void main(){
  vec2 uv = vUv;
  float hx = H(uv + vec2(uTexel.x,0.)) - H(uv - vec2(uTexel.x,0.));
  float hy = H(uv + vec2(0.,uTexel.y)) - H(uv - vec2(0.,uTexel.y));
  vec2 n = vec2(hx, hy);
  vec2 vuv = (uv - 0.5) * uVidScale + 0.5 + n * 0.22;
  vec3 vid = texture2D(uVid, clamp(vuv, 0.001, 0.999)).rgb;
  vid = mix(vec3(0.42,0.36,0.29), vid, uHasVid);
  vid = grade(vid);
  float spec = clamp((-hx + hy) * 7.0, 0., 1.);
  spec = spec * spec;

  vec2 tuv = uZC + (uv - uZC) / uZoom;
  vec2 tp = 1.25 / uRes / uZoom;
  float m = texture2D(uMask, tuv).r;
  float mN = (texture2D(uMask, tuv + vec2(tp.x,0.)).r + texture2D(uMask, tuv - vec2(tp.x,0.)).r
            + texture2D(uMask, tuv + vec2(0.,tp.y)).r + texture2D(uMask, tuv - vec2(0.,tp.y)).r) * 0.25;
  float edge = clamp(abs(m - mN) * 3.2, 0., 1.);
  m = max(m, uFull);

  float lvl = mix(uBox.y - 0.015, uBox.w + 0.03, uFill);
  float w = sin(uv.x * 9.0 + uTime * 1.35) * 0.0065 + sin(uv.x * 23.0 - uTime * 2.1) * 0.0032 + sin(uv.x * 47.0 + uTime * 3.3) * 0.0012;
  float surf = lvl + w * uWave + H(vec2(uv.x, lvl)) * 0.05;
  float aa = 1.5 / uRes.y;
  float below = 1.0 - smoothstep(surf - aa, surf + aa, uv.y);
  below = max(below, step(0.999, uFill));
  below = max(below, uFull);

  vec3 ink = vec3(0.071, 0.051, 0.039);
  float lum = dot(vid, vec3(0.333));
  vec3 col = ink + vid * 0.055 * (1.0 - uFull);
  float gy = smoothstep(uBox.y, uBox.w, uv.y);
  vec3 glass = ink * 1.5 + vec3(lum) * 0.15 + vec3(0.9,0.86,0.8) * (0.035 + 0.06 * gy);
  col = mix(col, glass, m * (1.0 - below));
  vec3 water = vid + spec * vec3(1.0, 0.95, 0.86) * 0.55;
  float depth = clamp((surf - uv.y) / max(uBox.w - uBox.y, 0.05), 0., 1.);
  water *= mix(1.0, 0.86, depth * (1.0 - uFull));
  col = mix(col, water, m * below);
  float men = smoothstep(0.010, 0.0, abs(uv.y - surf + 0.002)) * (1.0 - step(0.999, uFill)) * (1.0 - uFull);
  col += vec3(0.95,0.88,0.76) * men * 0.42 * m;
  col += vec3(0.92,0.86,0.78) * edge * 0.34 * (1.0 - uFull) * (0.55 + 0.45 * (1.0 - below));
  gl_FragColor = vec4(col, 1.0);
}`;

  function mount(root){
    const stage = root.querySelector('.rm-stage');
    const canvas = root.querySelector('.rm-gl');
    const video = root.querySelector('.rm-video');
    const fact = root.querySelector('.rm-fact');
    const ui = root.querySelector('.rm-ui');
    const shade = root.querySelector('.rm-shade');
    const offs = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };
    let raf = 0, visible = false, alive = true, hintGone = false;

    /* ---------- static path (reduced motion or no WebGL): CSS multiply mask over a still frame ---------- */
    let gl = null;
    if (!ITTAR.reduced) {
      try { gl = canvas.getContext('webgl', { alpha:false, antialias:false, premultipliedAlpha:false, powerPreference:'high-performance' }); } catch(e){ gl = null; }
    }
    const staticMode = () => {
      root.classList.add('is-static');
      video.removeAttribute('loop'); video.pause();
      const freeze = () => { try { video.currentTime = 1.4; } catch(e){} };
      if (video.readyState >= 1) freeze(); else on(video, 'loadedmetadata', freeze);
      return () => { offs.forEach(f => f()); try { video.removeAttribute('src'); video.load(); } catch(e){} };
    };
    if (!gl) return staticMode();

    /* ---------- GL setup ---------- */
    function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch(e){ console.warn('[rainmask] shader', e); return staticMode(); }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uVid','uMask','uH','uRes','uVidScale','uTexel','uZC','uBox','uTime','uFill','uZoom','uFull','uWave','uHasVid'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    function tex(unit){ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,255])); return t; }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const tVid = tex(0), tMask = tex(1), tH = tex(2);
    gl.uniform1i(U.uVid, 0); gl.uniform1i(U.uMask, 1); gl.uniform1i(U.uH, 2);

    /* ---------- ripple simulation (CPU height field, uploaded as a luminance texture) ---------- */
    let GW = 0, GH = 0, A, B, U8;
    function initSim(w, h){
      GW = w < 700 ? 110 : 200; GH = Math.max(40, Math.round(GW * h / w));
      A = new Float32Array(GW*GH); B = new Float32Array(GW*GH); U8 = new Uint8Array(GW*GH).fill(128);
      gl.uniform2f(U.uTexel, 1.5/GW, 1.5/GH);
    }
    function drop(x, y, r, s){ /* x,y in 0..1 from top-left */
      if (!A) return;
      const cx = x*(GW-1), cy = y*(GH-1), R = Math.ceil(r);
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++){
        const gx = Math.round(cx)+i, gy = Math.round(cy)+j; if (gx < 1 || gy < 1 || gx >= GW-1 || gy >= GH-1) continue;
        const d = Math.hypot(gx-cx, gy-cy); if (d > r) continue;
        A[gy*GW+gx] += s * (0.5 + 0.5*Math.cos(Math.PI * d / r));
      }
    }
    function stepSim(){
      for (let y = 1; y < GH-1; y++){ const row = y*GW;
        for (let x = 1; x < GW-1; x++){ const i = row+x;
          B[i] = ((A[i-1] + A[i+1] + A[i-GW] + A[i+GW]) * 0.5 - B[i]) * 0.982; } }
      const t = A; A = B; B = t;
      for (let i = 0; i < A.length; i++){ const v = 128 + A[i]*36; U8[i] = v < 0 ? 0 : v > 255 ? 255 : v; }
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tH);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, GW, GH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, U8);
    }

    /* ---------- text mask (Fraunces 700 drawn to a 2D canvas) ---------- */
    const mc = document.createElement('canvas'); const mx = mc.getContext('2d', { willReadFrequently: true });
    let W = 1, Hh = 1, dpr = 1, box = [0,0,1,1], zc = [0.3,0.5];
    function drawMask(){
      mc.width = Math.round(W*dpr); mc.height = Math.round(Hh*dpr);
      mx.fillStyle = '#000'; mx.fillRect(0,0,mc.width,mc.height);
      mx.fillStyle = '#fff'; mx.textBaseline = 'alphabetic'; mx.textAlign = 'left';
      const font = sz => `700 ${sz}px Fraunces, serif`;
      mx.font = font(100);
      const two = W / Hh < 0.85;
      const lines = two ? ['MIT','TI'] : [WORD];
      const mets = lines.map(l => mx.measureText(l));
      const asc = mets[0].actualBoundingBoxAscent || 70, desc = Math.max(0, mets[0].actualBoundingBoxDescent || 0);
      const capH = asc + desc;
      const widest = Math.max(...mets.map(m => m.width));
      const gap = 0.08 * capH;
      const blockH = capH * lines.length + gap * (lines.length - 1);
      const maxW = W * (two ? 0.9 : 0.9), maxH = Hh * (two ? 0.6 : 0.62);
      const k = Math.min(maxW / widest, maxH / blockH);
      const sz = 100 * k * dpr;
      mx.font = font(sz);
      const bH = blockH * k * dpr, cap = capH * k * dpr, g = gap * k * dpr;
      const top = (mc.height - bH) / 2 + mc.height * 0.02;
      let firstI = null;
      lines.forEach((l, li) => {
        const m = mx.measureText(l); const x = (mc.width - m.width) / 2;
        const base = top + li*(cap + g) + asc * k * dpr;
        mx.fillText(l, x, base);
        if (!firstI){ const iIdx = l.indexOf('I'); if (iIdx >= 0){
          const pre = mx.measureText(l.slice(0, iIdx)).width, iw = mx.measureText('I').width;
          firstI = [ (x + pre + iw*0.5) / mc.width, (base - cap*0.5) / mc.height ]; } }
      });
      if (firstI){ /* centre the dive on the thickest run of the I stem */
        const sy = Math.round(firstI[1]*mc.height), sx = Math.round(firstI[0]*mc.width), span = Math.max(4, Math.round(cap*0.14));
        const x0 = Math.max(0, sx-span);
        const row = mx.getImageData(x0, sy, span*2, 1).data; let best = -1, bx = sx, run = 0, rs = 0;
        for (let i = 0; i < span*2; i++){ if (row[i*4] > 200){ if (!run) rs = i; run++; if (run > best){ best = run; bx = x0 + rs + run/2; } } else run = 0; }
        zc = [bx / mc.width, 1 - firstI[1]];
      }
      box = [ 0, 1 - (top + bH)/mc.height, 1, 1 - top/mc.height ];
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tMask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
      gl.uniform4f(U.uBox, box[0], box[1], box[2], box[3]);
      gl.uniform2f(U.uZC, zc[0], zc[1]);
    }
    function resize(){
      const r = stage.getBoundingClientRect();
      W = Math.max(1, r.width); Hh = Math.max(1, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W*dpr); canvas.height = Math.round(Hh*dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      const A1 = W / Hh, Av = 16/9;
      gl.uniform2f(U.uVidScale, Math.min(1, A1/Av), Math.min(1, Av/A1));
      initSim(W, Hh);
      drawMask();
    }
    resize();
    (document.fonts && document.fonts.load ? document.fonts.load('700 200px Fraunces') : Promise.resolve())
      .then(() => { if (alive) { drawMask(); root.classList.add('is-ready'); } }).catch(() => root.classList.add('is-ready'));
    let lastW = W, lastH = Hh;
    const ro = new ResizeObserver(() => { clearTimeout(ro._t); ro._t = setTimeout(() => {
      if (!alive) return; const r = stage.getBoundingClientRect();
      /* ignore tiny height jitter from mobile toolbars */
      if (Math.abs(r.width - lastW) > 1 || Math.abs(r.height - lastH) > 80){ lastW = r.width; lastH = r.height; resize(); }
    }, 120); });
    ro.observe(stage);

    /* ---------- video ---------- */
    let hasVid = 0;
    const tryPlay = () => { const p = video.play(); if (p && p.catch) p.catch(()=>{}); };
    function uploadVideo(){
      if (video.readyState < 2) return;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tVid);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video); hasVid = 1; } catch(e){}
    }

    /* ---------- pointer ripples ---------- */
    let last = null;
    function onMove(e){
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (x < 0 || y < 0 || x > 1 || y > 1){ last = null; return; }
      if (last){ const dx = x - last[0], dy = y - last[1], d = Math.hypot(dx*GW, dy*GH), n = Math.min(12, Math.ceil(d / 2));
        const s = Math.min(2.4, 0.6 + d*0.08);
        for (let i = 1; i <= n; i++) drop(last[0] + dx*i/n, last[1] + dy*i/n, 3.2, s / Math.sqrt(n)); }
      else drop(x, y, 3, 1.2);
      last = [x, y];
      if (!hintGone){ hintGone = true; root.classList.add('is-touched'); }
    }
    on(stage, 'pointermove', onMove, { passive:true });
    on(stage, 'pointerdown', e => { const r = stage.getBoundingClientRect(); drop((e.clientX-r.left)/r.width, (e.clientY-r.top)/r.height, 4, 3.2); last = null; }, { passive:true });
    on(stage, 'pointerleave', () => { last = null; });

    /* ---------- scroll progress (own maths: robust to layout shifts in sections above) ---------- */
    function progress(){
      const r = root.getBoundingClientRect(); const span = r.height - innerHeight;
      return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
    }
    const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const easeInOut = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2;
    let fill = 0, wave = 1, t0 = performance.now(), lastT = t0, rainAcc = 0, factOn = false, simAcc = 0;

    function frame(now){
      raf = 0; if (!alive || !visible) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
      const p = progress();
      /* phases: 0-.07 empty glass, .07-.56 fill, .58-.80 dive through the I, .80+ fact */
      const target = easeInOut(clamp01((p - 0.07) / 0.49));
      const prev = fill;
      fill += (target - fill) * Math.min(1, dt * 7);
      if (Math.abs(target - fill) < 0.0005) fill = target;
      const fillV = Math.abs(fill - prev) / dt;
      wave += ((1 + Math.min(3.2, fillV * 9)) - wave) * Math.min(1, dt * 3);
      const e = clamp01((p - 0.58) / 0.22);
      const zoom = Math.pow(70, Math.pow(e, 2.4));
      const full = clamp01((e - 0.82) / 0.18);

      /* rain keeps landing in the water inside the letters, everywhere once flooded */
      rainAcc += dt;
      if (rainAcc > (full > 0.5 ? 0.16 : 0.3)){
        rainAcc = 0;
        if (full > 0.5) drop(Math.random(), Math.random(), 2.2, 1.1);
        else if (fill > 0.04){
          const surfTop = 1 - (box[1] - 0.015 + (box[3] + 0.045 - box[1]) * fill), yb = 1 - box[1];
          drop(0.06 + Math.random()*0.88, surfTop + Math.random()*Math.max(0.01, yb - surfTop), 2, 0.9);
        }
      }
      simAcc += dt; let steps = 0;
      while (simAcc > 1/60 && steps < 3){ stepSim(); simAcc -= 1/60; steps++; }

      uploadVideo();
      gl.uniform1f(U.uTime, (now - t0) / 1000);
      gl.uniform1f(U.uFill, fill);
      gl.uniform1f(U.uZoom, zoom);
      gl.uniform1f(U.uFull, full);
      gl.uniform1f(U.uWave, wave);
      gl.uniform1f(U.uHasVid, hasVid);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      ui.style.opacity = String(1 - clamp01((p - 0.5) / 0.1));
      ui.style.visibility = p > 0.62 ? 'hidden' : '';
      shade.style.opacity = String(clamp01((p - 0.74) / 0.08));
      const wantFact = p > 0.8;
      if (wantFact !== factOn){ factOn = wantFact; fact.classList.toggle('is-on', factOn); }
    }
    function start(){ if (!raf && alive && visible){ lastT = performance.now(); raf = requestAnimationFrame(frame); } }
    function stop(){ if (raf){ cancelAnimationFrame(raf); raf = 0; } }

    const io = new IntersectionObserver(es => {
      visible = es[es.length-1].isIntersecting && document.visibilityState === 'visible';
      if (visible){ tryPlay(); start(); } else { video.pause(); stop(); }
    }, { rootMargin: '200px 0px' });
    io.observe(root);
    /* speed: the 10 MB film starts downloading when the section is half a screen away, not on page load */
    const near = new IntersectionObserver(es => { if (es[es.length-1].isIntersecting){ near.disconnect(); if (video.preload !== 'auto'){ video.preload = 'auto'; video.load(); } } }, { rootMargin: '50% 0px' });
    near.observe(root); offs.push(() => near.disconnect());
    on(document, 'visibilitychange', () => {
      if (document.visibilityState !== 'visible'){ visible = false; video.pause(); stop(); }
      else { const r = root.getBoundingClientRect(); visible = r.bottom > -200 && r.top < innerHeight + 200; if (visible){ tryPlay(); start(); } }
    });
    on(video, 'loadeddata', uploadVideo);
    on(canvas, 'webglcontextlost', e => { e.preventDefault(); stop(); alive = false; root.classList.add('is-static'); video.pause(); });

    return () => {
      alive = false; stop(); io.disconnect(); ro.disconnect(); clearTimeout(ro._t);
      offs.forEach(f => f());
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch(e){}
      try { gl.deleteTexture(tVid); gl.deleteTexture(tMask); gl.deleteTexture(tH); gl.deleteBuffer(buf); gl.deleteProgram(prog);
        const lx = gl.getExtension('WEBGL_lose_context'); if (lx) lx.loseContext(); } catch(e){}
    };
  }

  /* speed: the WebGL water, text mask and video wiring start when the section is half a screen away.
     Its height and sticky stage are pure CSS, so nothing above or below moves while it waits. */
  function lazyMount(root){
    let clean = null, done = false;
    const io = new IntersectionObserver(es => {
      if (done || !es[es.length - 1].isIntersecting) return;
      done = true; io.disconnect(); clean = mount(root);
    }, { rootMargin: '50% 0px' });
    io.observe(root);
    return () => { io.disconnect(); if (typeof clean === 'function') clean(); };
  }
  ITTAR.registerHomeSection('rainmask', { render, mount: lazyMount });
})();
