/* LINEUP: "Six attars". Six real bottle cut-outs on a shelf; choosing one pours its colour into the section
   as a liquid with a simulated, wobbly meniscus (WebGL2 height-field, Canvas2D fallback). */
(function(){
  const I = window.ITTAR;
  const N = 64;            // surface columns per liquid layer
  const MAXL = 6;          // max simultaneous liquid layers
  const BASE = '#FAF8F5';  // resting stage colour
  const DIMS = { mitti:[697,1243], gulab:[673,1193], khus:[665,1187], shamama:[656,1169], mogra:[673,1194], oudh:[699,1242] };
  const keyOf = s => s.slug === 'rooh-gulab' ? 'gulab' : s.slug === 'oudh-kamrup' ? 'oudh' : s.slug;
  const rgb = h => { h = h.replace('#',''); return [0,2,4].map(i => parseInt(h.slice(i,i+2),16)/255); };
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

  /* ---------------- liquid flood renderer ---------------- */
  const VS = `#version 300 es
  void main(){ vec2 p = vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); gl_Position = vec4(p*2.0-1.0,0.0,1.0); }`;
  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uTime; uniform vec3 uBase; uniform int uN;
  uniform vec3 uCol[${MAXL}]; uniform vec3 uOil[${MAXL}];
  uniform vec4 uH[${MAXL*N/4}];
  uniform vec4 uS; uniform vec4 uSC; uniform vec4 uD[14];
  out vec4 o;
  float hAt(int L,int i){ i = clamp(i,0,${N-1}); int k = L*${N}+i; return uH[k>>2][k&3]; }
  float surf(int L,float x){
    float f = clamp(x,0.0,1.0)*${(N-1).toFixed(1)}; int i = int(floor(f)); float t = f-float(i);
    float p0=hAt(L,i-1),p1=hAt(L,i),p2=hAt(L,i+1),p3=hAt(L,i+2);
    return p1 + 0.5*t*(p2-p0 + t*(2.0*p0-5.0*p1+4.0*p2-p3 + t*(3.0*(p1-p2)+p3-p0)));
  }
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ return 0.62*vn(p) + 0.38*vn(p*2.07+7.13); }
  void main(){
    vec2 fc = gl_FragCoord.xy;
    float x = fc.x/uRes.x, y = fc.y/uRes.y, px = 1.0/uRes.y, asp = uRes.x/uRes.y, t = uTime;
    vec3 c = uBase; float liq = 0.0;
    for(int L=0; L<${MAXL}; L++){
      if(L>=uN) break;
      float h = surf(L,x); float d = h - y;
      if(d < -0.06) continue;
      float n = 0.5;
      if(abs(d) < 0.12) n = fbm(vec2(x*asp*4.2 + t*0.06 + float(L)*3.1, y*7.5 - t*0.42));
      float band = exp(-abs(d)*34.0);
      float dw = d + (n-0.5)*0.05*band*liq;
      float a = smoothstep(-1.1*px, 1.1*px, dw);
      vec3 lc = uCol[L];
      float oilT = 0.032 + 0.009*sin(x*asp*5.0 + t*1.25 + float(L)*1.7);
      float oil = smoothstep(oilT+0.014, oilT-0.003, d);
      lc = mix(lc, uOil[L], 0.86*oil);
      lc *= 1.0 - 0.10*smoothstep(0.0, 0.95, d);
      if(d < 0.25){
        float cs = fbm(vec2(x*asp*8.0 - t*0.22, y*13.0 + t*0.5 + n));
        lc += 0.05*smoothstep(0.62,0.9,cs)*smoothstep(0.24,0.03,d);
      }
      float lip = smoothstep(4.0*px, 0.0, d) * smoothstep(-0.8*px, 0.9*px, d);
      lc = mix(lc, vec3(1.0), 0.38*lip);
      float under = exp(-pow((d - 7.0*px)/(3.5*px), 2.0));
      lc *= 1.0 - 0.12*under;
      float m = liq * smoothstep(0.07, 0.0, d) * smoothstep(0.32, 0.78, n);
      lc = mix(lc, c, 0.5*m);
      c = mix(c, lc, a);
      liq = max(liq, a);
    }
    if(uSC.a > 0.001 && fc.y <= uS.y && fc.y >= uS.z - 3.0){
      float k = clamp((uS.y - fc.y)/max(uS.y - uS.z, 1.0), 0.0, 1.0);
      float w = uS.w * mix(1.0, 0.42, sqrt(k));
      float wob = sin(fc.y*0.035 + t*13.0)*1.2 + sin(fc.y*0.09 - t*19.0)*0.6;
      float sx = uS.x + wob*k;
      float dx = abs(fc.x - sx);
      float sa = smoothstep(w+1.0, w-1.0, dx) * smoothstep(uS.z - 2.0, uS.z + 4.0, fc.y);
      vec3 sc = mix(uSC.rgb, vec3(1.0), 0.4*smoothstep(w*0.35, 0.0, abs(fc.x - sx + w*0.38)));
      if(uN > 0){ float hn = surf(uN-1, x); sa *= smoothstep(hn - px, hn + 2.0*px, y); }
      c = mix(c, sc, sa*uSC.a);
    }
    for(int i=0;i<14;i++){
      vec4 dp = uD[i]; if(dp.w <= 0.0) continue;
      float dd = length(fc - dp.xy);
      float da = smoothstep(dp.z+1.0, dp.z-1.0, dd) * dp.w;
      vec3 dc = mix(uSC.rgb, vec3(1.0), 0.45*smoothstep(dp.z*0.6, 0.0, length(fc - dp.xy - vec2(-dp.z*0.3, dp.z*0.3))));
      c = mix(c, dc, da);
    }
    o = vec4(c, 1.0);
  }`;

  function createFlood(canvas){
    let gl = null, prog = null, U = {}, vao = null, c2 = null;
    try { gl = canvas.getContext('webgl2', { antialias:false, alpha:false, depth:false, stencil:false, powerPreference:'low-power' }); } catch(e){ gl = null; }
    if (gl){
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('[lineup] shader', gl.getShaderInfoLog(s)); return null; } return s; };
      const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
      if (v && f){ prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[lineup] link', gl.getProgramInfoLog(prog)); prog = null; } }
      if (prog){
        ['uRes','uTime','uBase','uN','uCol','uOil','uH','uS','uSC','uD'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
        vao = gl.createVertexArray();
      } else gl = null;
    }
    if (!gl) c2 = canvas.getContext('2d');

    const base = rgb(BASE);
    const layers = [];
    const drops = [];
    const stream = { a:0, x:0, top:0, head:0, w:7, rgb:[0,0,0], owner:null };
    const HA = new Float32Array(MAXL*N), CA = new Float32Array(MAXL*3), OA = new Float32Array(MAXL*3), DA = new Float32Array(14*4);
    let W = 1, H = 1, dpr = 1, cssW = 1, cssH = 1, time = 0;

    function resize(w, h){
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cssW = Math.max(1, w); cssH = Math.max(1, h);
      W = Math.round(cssW*dpr); H = Math.round(cssH*dpr);
      if (canvas.width !== W || canvas.height !== H){ canvas.width = W; canvas.height = H; }
    }
    const gushAt = (L, x) => L.gush ? L.gush*Math.exp(-Math.pow((x - L.bx)/L.gw, 2)) : 0;
    const amb = (L, x, t) => 0.0055*Math.sin(x*8.2 + t*1.6 + L.ph) + 0.003*Math.sin(x*23.0 - t*2.4 + L.ph*2.0);
    function heightAt(L, x, t){
      const i = Math.max(0, Math.min(1, x))*(N-1), i0 = Math.min(N-1, Math.floor(i)), i1 = Math.min(N-1, i0+1), f = i - i0;
      return L.level + L.d[i0]*(1-f) + L.d[i1]*f + gushAt(L, x) + amb(L, x, t);
    }

    function evictOne(){
      // drop the layer that currently shows the least on screen
      let best = 0, bestA = Infinity;
      for (let i = 0; i < layers.length; i++){
        let cover = 0;
        for (let j = i+1; j < layers.length; j++) cover = Math.max(cover, layers[j].level);
        const area = Math.max(0, Math.min(1, layers[i].level) - Math.max(0, cover));
        if (area < bestA){ bestA = area; best = i; }
      }
      const L = layers.splice(best, 1)[0]; if (L && L.tl) L.tl.kill();
    }

    function pour(hex, oilHex, bxCss, shelfCss, reduced, ink){
      const col = rgb(hex), oil = rgb(oilHex);
      if (reduced){
        layers.forEach(L => L.tl && L.tl.kill()); layers.length = 0; drops.length = 0; stream.a = 0;
        layers.push({ rgb:col, oil, hex, ink, level:1.3, d:new Float32Array(N), v:new Float32Array(N), gush:0, bx:.5, gw:.1, ph:0, tl:null });
        return;
      }
      while (layers.length >= MAXL) evictOne();
      const bx = bxCss / cssW;
      const L = { rgb:col, oil, hex, ink, level:-0.05, d:new Float32Array(N), v:new Float32Array(N), gush:0, bx, gw: Math.max(0.05, 95/cssW), ph: Math.random()*6.28, tl:null };
      layers.push(L);
      gsap.killTweensOf(stream);
      Object.assign(stream, { rgb:oil, x:bxCss*dpr, top:shelfCss*dpr, head:shelfCss*dpr, a:1, w:Math.max(7, cssW*0.0062)*dpr, owner:L });
      L.tl = gsap.timeline({ onComplete(){
          const idx = layers.indexOf(L);
          if (idx > 0) layers.splice(0, idx).forEach(o => o.tl && o.tl.kill());
        } })
        .to(stream, { head: 0, duration: .34, ease: 'power2.in' }, 0)
        .to(L, { level: 1.34, duration: 1.75, ease: 'power1.inOut' }, .2)
        .to(L, { gush: .085, duration: .5, ease: 'power2.out' }, .22)
        .to(L, { gush: 0, duration: .95, ease: 'power2.inOut' }, .72)
        .to(stream, { a: 0, duration: .35, ease: 'power1.out' }, .95);
    }

    function drain(reduced){
      if (reduced){ layers.forEach(L => L.tl && L.tl.kill()); layers.length = 0; drops.length = 0; stream.a = 0; return; }
      if (stream.a > 0){ gsap.killTweensOf(stream); gsap.to(stream, { a: 0, duration: .2 }); }
      layers.forEach(L => {
        if (L.tl) L.tl.kill();
        for (let i = 0; i < N; i++) L.v[i] += (Math.random() - .5) * .004;
        L.tl = gsap.timeline({ onComplete(){ const i = layers.indexOf(L); if (i > -1) layers.splice(i, 1); } })
          .to(L, { gush: 0, duration: .3 }, 0)
          .to(L, { level: -0.22, duration: 1.15, ease: 'power2.inOut' }, 0);
      });
    }

    function step(dt){
      time += dt;
      const frames = Math.max(1, Math.min(3, Math.round(dt*60)));
      for (const L of layers){
        const d = L.d, v = L.v;
        for (let s = 0; s < frames*2; s++){
          for (let i = 0; i < N; i++){
            const l = d[i > 0 ? i-1 : 1], r = d[i < N-1 ? i+1 : N-2];
            v[i] += (l + r - 2*d[i]) * .19 - d[i]*.0016;
          }
          for (let i = 0; i < N; i++){ v[i] *= .991; d[i] += v[i]; }
        }
      }
      // the falling stream hits the newest surface: ripples + splash
      const L = stream.owner;
      const live = L && layers.includes(L);
      if (live && stream.a > .4){
        const sx = stream.x / W, surfPx = Math.max(0, heightAt(L, sx, time)) * H;
        if (stream.head <= surfPx + 2 && surfPx < stream.top - 4){
          const j = Math.round(sx*(N-1));
          for (let k = -2; k <= 2; k++){ const jj = j + k; if (jj >= 0 && jj < N) L.v[jj] -= (k === 0 ? .0016 : .0007) * (0.6 + Math.random()*.8) * frames; }
          if (drops.length < 14 && Math.random() < .55){
            const dir = Math.random() < .5 ? -1 : 1;
            drops.push({ x: stream.x + dir*Math.random()*stream.w, y: surfPx + 2,
              vx: dir*(60 + Math.random()*170)*dpr, vy: (220 + Math.random()*320)*dpr, r: (1.6 + Math.random()*3.4)*dpr });
          }
        }
      }
      const g = 1500*dpr;
      for (let i = drops.length - 1; i >= 0; i--){
        const p = drops[i]; p.vy -= g*dt; p.x += p.vx*dt; p.y += p.vy*dt;
        const surf = live ? heightAt(L, p.x / W, time) * H : -1;
        if ((p.vy < 0 && p.y < surf) || p.y < -10) drops.splice(i, 1);
      }
      return busy();
    }
    function busy(){
      if (stream.a > 0.001 || drops.length) return true;
      for (const L of layers){ if ((L.tl && L.tl.isActive()) || (L.level > -0.15 && L.level < 1.1)) return true; }
      return false;
    }

    function draw(){
      const n = Math.min(layers.length, MAXL);
      if (gl){
        gl.viewport(0, 0, W, H);
        gl.useProgram(prog); gl.bindVertexArray(vao);
        HA.fill(-1); CA.fill(0); OA.fill(0); DA.fill(0);
        for (let li = 0; li < n; li++){
          const L = layers[li];
          for (let i = 0; i < N; i++){ const x = i/(N-1); HA[li*N+i] = L.level + L.d[i] + gushAt(L, x) + amb(L, x, time); }
          CA.set(L.rgb, li*3); OA.set(L.oil, li*3);
        }
        drops.forEach((p, i) => { if (i < 14) DA.set([p.x, p.y, p.r, 1], i*4); });
        gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uTime, time); gl.uniform3fv(U.uBase, base); gl.uniform1i(U.uN, n);
        gl.uniform3fv(U.uCol, CA); gl.uniform3fv(U.uOil, OA); gl.uniform4fv(U.uH, HA);
        gl.uniform4f(U.uS, stream.x, stream.top, stream.head, stream.w);
        gl.uniform4f(U.uSC, stream.rgb[0], stream.rgb[1], stream.rgb[2], stream.a);
        gl.uniform4fv(U.uD, DA);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return;
      }
      if (!c2) return;
      const css = a => `rgb(${a.map(v => Math.round(v*255)).join(',')})`;
      c2.fillStyle = BASE; c2.fillRect(0, 0, W, H);
      for (let li = 0; li < n; li++){
        const L = layers[li];
        c2.beginPath(); c2.moveTo(0, H);
        for (let i = 0; i <= 96; i++){ const x = i/96; c2.lineTo(x*W, H - heightAt(L, x, time)*H); }
        c2.lineTo(W, H); c2.closePath(); c2.fillStyle = css(L.rgb); c2.fill();
      }
      if (stream.a > 0.01){ c2.globalAlpha = stream.a; c2.fillStyle = css(stream.rgb); c2.fillRect(stream.x - stream.w*.5, H - stream.top, stream.w, stream.top - stream.head); c2.globalAlpha = 1; }
    }

    function destroy(){
      layers.forEach(L => L.tl && L.tl.kill()); gsap.killTweensOf(stream); layers.length = 0;
      if (gl){ const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    }
    /* colour of the liquid at height f (0 bottom, 1 top) at column x, or null for the bare stage */
    function colourAt(f, x){
      for (let i = layers.length - 1; i >= 0; i--){ if (heightAt(layers[i], x, time) >= f) return layers[i]; }
      return null;
    }
    return { resize, pour, drain, step, draw, busy, destroy, colourAt, get count(){ return layers.length; }, get webgl(){ return !!gl; } };
  }

  /* ---------------- markup ---------------- */
  function render(){
    const items = I.scents.map((s, i) => {
      const [w, h] = DIMS[keyOf(s)] || [690, 1230];
      const tilt = i < 3 ? 2.6 : -2.6;
      const shadow = [1, .94, 1.04, .97, 1.02, .96][i] || 1;
      return `<li class="lu-item" style="--i:${i};--tilt:${tilt}deg;--sh:${shadow}">
        <a class="lu-b" href="#/attar/${s.slug}" data-i="${i}" aria-label="${I.esc(s.full)}, ${I.money(s.price)}. ${I.esc(s.line)}">
          <span class="lu-b__stand">
            <span class="lu-b__shadow" aria-hidden="true"></span>
            <span class="lu-b__refl" aria-hidden="true"><img src="${s.cut}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></span>
            <span class="lu-b__drop"><span class="lu-b__lift"><span class="lu-b__breathe"><img class="lu-b__img" src="${s.cut}" alt="${I.esc(s.full)} bottle" width="${w}" height="${h}" loading="lazy" decoding="async"></span></span></span>
            <span class="lu-b__glint" aria-hidden="true"></span>
          </span>
          <span class="lu-b__tag"><span class="lu-b__name">${I.esc(s.name)}</span><span class="lu-b__price">${I.money(s.price)}</span></span>
        </a></li>`;
    }).join('');
    return `<section class="s-lineup" aria-label="Six attars">
      <canvas class="lu-flood" aria-hidden="true" width="1" height="1" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none"></canvas>
      <div class="lu-head">
        <div class="lu-head__l"><p class="lu-kicker">The collection</p><h2 class="lu-title">Six attars</h2></div>
        <p class="lu-intro">One town, six oils. Each is distilled in a copper deg over sandalwood oil, then rested in leather kuppi before it reaches a bottle.</p>
      </div>
      <div class="lu-stage">
        <div class="lu-shelfwrap">
          <div class="lu-names" aria-hidden="true"></div>
          <div class="lu-shelf" aria-hidden="true"></div>
          <ul class="lu-row" role="list" data-lenis-prevent>${items}</ul>
        </div>
        <div class="lu-info" aria-live="polite">${restHTML(false)}</div>
      </div>
    </section>`;
  }
  function restHTML(touch){
    return `<div class="lu-info__in lu-info__in--rest">
      <p class="lu-info__hint">${touch ? 'Swipe the shelf. Each bottle pours its colour.' : 'Hover a bottle and it pours its colour.'}</p>
      <a class="lu-cta" href="#/shop">Shop all six</a>
    </div>`;
  }
  function infoHTML(s){
    return `<div class="lu-info__in" data-k="${s.slug}">
      <div class="lu-info__lead lu-r">
        <p class="lu-info__fam"><span>${I.esc(s.family)}</span><span>${I.esc(s.season)}</span><span>${s.hours} hours on skin</span></p>
        <p class="lu-info__line">${I.esc(s.line)}</p>
      </div>
      <dl class="lu-notes">${['top','heart','base'].map(k => `<div class="lu-notes__g lu-r"><dt>${cap(k)}</dt><dd>${s.notes[k].map(I.esc).join(', ')}</dd></div>`).join('')}</dl>
      <div class="lu-buy lu-r">
        <p class="lu-price">${I.money(s.price)}<span>100 ml, or 12 ml for ${I.money(s.priceSmall)}</span></p>
        <a class="lu-cta" href="#/attar/${s.slug}">Discover ${I.esc(s.name)}</a>
      </div>
    </div>`;
  }

  /* ---------------- behaviour ---------------- */
  function mount(el){
    const reduced = !!I.reduced;
    const ctx = gsap.context(() => {}, el);
    const canvas = el.querySelector('.lu-flood');
    const row = el.querySelector('.lu-row');
    const stage = el.querySelector('.lu-stage');
    const namesEl = el.querySelector('.lu-names');
    const info = el.querySelector('.lu-info');
    const btns = [...el.querySelectorAll('.lu-b')];
    const mq = matchMedia('(max-width: 820px)');
    const isPhone = () => mq.matches;
    const touchy = () => !!I.touch || isPhone();
    /* speed: the liquid's WebGL context and shader are created when the section scrolls into view,
       not on page load. Until then calls are held (resize) or skipped (draw), so it is drawn before it is seen. */
    let floodReal = null, floodSize = null;
    const armFlood = () => { if (!floodReal){ floodReal = createFlood(canvas); if (floodSize) floodReal.resize(floodSize[0], floodSize[1]); } return floodReal; };
    const flood = {
      resize(w, h){ floodSize = [w, h]; if (floodReal) floodReal.resize(w, h); },
      draw(){ if (floodReal) floodReal.draw(); },
      step(dt){ return floodReal ? floodReal.step(dt) : false; },
      colourAt(f, x){ return floodReal ? floodReal.colourAt(f, x) : null; },
      pour(...a){ return armFlood().pour(...a); },
      drain(...a){ return armFlood().drain(...a); },
      destroy(){ if (floodReal) floodReal.destroy(); }
    };
    const offs = [];
    const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); offs.push(() => t.removeEventListener(ev, fn, o)); };

    let active = -1, visible = false, raf = 0, last = 0, intentT = 0, leaveT = 0, scrollT = 0, autoT = 0, landed = reduced;
    let nameEl = null;

    if (touchy()) info.innerHTML = restHTML(true);

    /* render loop: only while visible and something moves */
    function frame(now){
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(.05, Math.max(.001, (now - last)/1000)); last = now;
      const busy = flood.step(dt);
      flood.draw();
      tint();
      if (busy) raf = requestAnimationFrame(frame);
    }
    function kick(){ if (!raf && visible && !document.hidden){ last = performance.now(); raf = requestAnimationFrame(frame); } }

    /* each text zone takes the ink of whatever liquid is behind it, the moment the liquid passes it */
    const zones = [el.querySelector('.lu-head'), el.querySelector('.lu-shelfwrap'), info].map(z => ({ z, ink:'', f:.5, x:.3 }));
    function measureZones(){
      const r = el.getBoundingClientRect();
      zones.forEach(o => { const b = o.z.getBoundingClientRect();
        o.f = (r.bottom - (b.top + b.height*(o.z === info ? .45 : .5))) / Math.max(1, r.height);
        o.x = Math.min(.9, Math.max(.1, (b.left + Math.min(b.width, 400)*.5 - r.left) / Math.max(1, r.width))); });
    }
    function tint(){
      zones.forEach(o => {
        const L = flood.colourAt(o.f, o.x);
        const ink = L ? L.ink : '', bg = L ? L.hex : '';
        if (ink === o.ink && o.bg === bg) return;
        o.ink = ink; o.bg = bg;
        if (ink){ o.z.style.setProperty('--fg', ink); o.z.style.setProperty('--bgc', bg); }
        else { o.z.style.removeProperty('--fg'); o.z.style.removeProperty('--bgc'); }
      });
    }
    function sizeCanvas(){ flood.resize(Math.min(el.clientWidth, 4000), Math.min(el.clientHeight, Math.max(1400, innerHeight*1.5))); measureZones(); flood.draw(); tint(); kick(); }
    let lastW = 0, lastH = 0;
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (w === lastW && h === lastH) return; lastW = w; lastH = h; sizeCanvas(); if (nameEl) fitName(nameEl); });
    ro.observe(el);
    sizeCanvas();
    const nearIO = new IntersectionObserver(es => { if (es[es.length - 1].isIntersecting){ nearIO.disconnect(); armFlood(); sizeCanvas(); } }, { rootMargin: '-8% 0px' });
    nearIO.observe(el); offs.push(() => nearIO.disconnect());

    function autoPhone(){
      clearTimeout(autoT);
      autoT = setTimeout(() => { if (isPhone() && visible && landed && active < 0) select(centerIndex()); }, 250);
    }
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        visible = e.isIntersecting;
        el.classList.toggle('is-off', !visible);
        if (visible){ flood.draw(); kick(); autoPhone(); }
      });
    }, { threshold: [0, .35] });
    io.observe(el);
    on(document, 'visibilitychange', () => { if (!document.hidden) kick(); });

    /* giant name rising out of the liquid */
    function fitName(n){
      const vw = el.clientWidth;
      const target = vw * (isPhone() ? .92 : .84);
      const ref = 100; n.style.fontSize = ref + 'px';
      const w = Math.max(...[...n.children].map(l => l.scrollWidth)) || 1;
      const lo = vw * .16, hi = isPhone() ? vw * .46 : Math.min(vw * .3, el.clientHeight * .36);
      n.style.fontSize = Math.max(lo, Math.min(hi, ref * target / w)) + 'px';
    }
    function showName(s){
      const old = nameEl;
      if (old){
        const chs = old.querySelectorAll('.lu-name__ch');
        old.classList.add('is-out');
        if (reduced) old.remove();
        else gsap.to(chs, { yPercent: 118, duration: .45, ease: 'power3.in', stagger: .012, overwrite: true, onComplete: () => old.remove() });
      }
      nameEl = null;
      if (!s) return;
      const n = document.createElement('div');
      n.className = 'lu-name'; n.style.color = s.ink;
      const lines = [s.name];
      n.innerHTML = lines.map(w => `<span class="lu-name__line">${[...w].map(ch => ch === ' ' ? '<span class="lu-name__ch lu-name__sp">&nbsp;</span>' : `<span class="lu-name__ch">${I.esc(ch)}</span>`).join('')}</span>`).join('');
      namesEl.appendChild(n);
      fitName(n);
      nameEl = n;
      if (reduced) return;
      gsap.fromTo(n.querySelectorAll('.lu-name__ch'), { yPercent: 118, rotate: i => (i % 2 ? 7 : -7) },
        { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', stagger: .045, delay: .62 });
    }

    /* info panel */
    function showInfo(s){
      [...info.children].forEach(o => {
        if (o.classList.contains('is-out')) return;
        o.classList.add('is-out');
        if (reduced) o.remove();
        else gsap.to(o, { autoAlpha: 0, y: -12, filter: 'blur(6px)', duration: .28, ease: 'power2.in', onComplete: () => o.remove() });
      });
      const wrap = document.createElement('div');
      wrap.innerHTML = s ? infoHTML(s) : restHTML(touchy());
      const nu = wrap.firstElementChild;
      info.appendChild(nu);
      if (reduced) return;
      gsap.fromTo(nu.querySelectorAll('.lu-r, .lu-info__hint, .lu-cta'), { autoAlpha: 0, y: 28, filter: 'blur(10px)' },
        { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .06, delay: .55, clearProps: 'filter' });
    }

    function geom(i){
      const r = el.getBoundingClientRect();
      const st = btns[i].querySelector('.lu-b__stand').getBoundingClientRect();
      return { bx: st.left + st.width/2 - r.left, shelf: r.bottom - st.bottom + 2 };
    }

    function select(i){
      if (i === active || i < 0 || i >= btns.length) return;
      clearTimeout(leaveT);
      active = i;
      const s = I.scents[i];
      btns.forEach((b, k) => b.parentElement.classList.toggle('is-active', k === i));
      el.classList.add('is-on');
      el.dataset.dir = 'pour';
      const g = geom(i);
      measureZones();
      flood.pour(s.bg, s.liquid, g.bx, g.shelf, reduced, s.ink);
      flood.draw(); tint(); kick();
      showName(s);
      showInfo(s);
    }
    function release(){
      if (active < 0) return;
      active = -1;
      btns.forEach(b => b.parentElement.classList.remove('is-active'));
      el.classList.remove('is-on');
      el.dataset.dir = 'drain';
      flood.drain(reduced);
      flood.draw(); tint(); kick();
      showName(null);
      showInfo(null);
    }

    /* desktop: hover / focus / keys; touch tablets: first tap pours, second opens */
    btns.forEach((b, i) => {
      on(b, 'pointerenter', e => {
        if (e.pointerType !== 'mouse' || isPhone() || !landed) return;
        clearTimeout(leaveT); clearTimeout(intentT);
        intentT = setTimeout(() => select(i), 70);
      });
      on(b, 'pointerleave', e => { if (e.pointerType === 'mouse') clearTimeout(intentT); });
      on(b, 'focus', () => { if (isPhone()) scrollToItem(i); else select(i); });
      on(b, 'click', e => {
        if (isPhone()){ if (i !== centerIndex()){ e.preventDefault(); scrollToItem(i); } return; }
        if (I.touch && active !== i){ e.preventDefault(); select(i); }
      });
    });
    on(stage, 'pointerleave', e => {
      if (e.pointerType !== 'mouse' || isPhone()) return;
      clearTimeout(intentT);
      leaveT = setTimeout(release, 260);
    });
    on(stage, 'pointerenter', () => clearTimeout(leaveT));
    on(row, 'keydown', e => {
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
        e.preventDefault();
        const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
        btns[n].focus({ preventScroll: true });
      } else if (e.key === 'Escape'){ release(); btns[i].blur(); }
    });
    on(stage, 'focusout', e => { if (!isPhone() && !stage.contains(e.relatedTarget) && !stage.matches(':hover')) release(); });

    /* phone: snap carousel, the centred bottle drives the flood */
    function centerIndex(){
      const r = row.getBoundingClientRect(), c = r.left + r.width/2;
      let best = 0, bd = Infinity;
      btns.forEach((b, i) => { const br = b.parentElement.getBoundingClientRect(); const d = Math.abs(br.left + br.width/2 - c); if (d < bd){ bd = d; best = i; } });
      return best;
    }
    function scrollToItem(i){
      const li = btns[i].parentElement;
      row.scrollTo({ left: li.offsetLeft - (row.clientWidth - li.offsetWidth)/2, behavior: reduced ? 'auto' : 'smooth' });
    }
    on(row, 'scroll', () => {
      if (!isPhone()) return;
      clearTimeout(scrollT);
      scrollT = setTimeout(() => { if (landed) select(centerIndex()); }, 110);
    }, { passive: true });
    on(mq, 'change', () => { if (active > -1){ const a = active; active = -1; select(a); } });

    /* scroll entrance: bottles drop onto the shelf one by one */
    ctx.add(() => {
      const q = sel => btns.map(b => b.querySelector(sel));
      const drops = q('.lu-b__drop'), shadows = q('.lu-b__shadow'), refl = q('.lu-b__refl'), glints = q('.lu-b__glint'), tags = q('.lu-b__tag');
      const head = el.querySelectorAll('.lu-kicker, .lu-title, .lu-intro');
      if (reduced){ landed = true; return; }
      gsap.set(drops, { y: () => -Math.min(window.innerHeight*.6, 480), autoAlpha: 0 });
      gsap.set(shadows, { scaleX: .25, autoAlpha: 0 });
      gsap.set(refl, { autoAlpha: 0 });
      gsap.set(tags, { autoAlpha: 0, y: 10 });
      gsap.set(head, { autoAlpha: 0, y: 28, filter: 'blur(10px)' });
      const tl = gsap.timeline({ paused: true, onComplete(){ landed = true; autoPhone(); } });
      tl.to(head, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .08, clearProps: 'filter' }, 0);
      drops.forEach((d, i) => {
        const t = .15 + i*.13, land = t + .5;
        tl.to(d, { autoAlpha: 1, duration: .12 }, t)
          .to(d, { y: 0, duration: .5, ease: 'power3.in' }, t)
          .to(d, { y: -11, duration: .13, ease: 'power2.out' }, land)
          .to(d, { y: 0, duration: .15, ease: 'power2.in' }, land + .13)
          .to(d, { rotation: i % 2 ? 1.4 : -1.4, duration: .08, ease: 'power1.out' }, land)
          .to(d, { rotation: 0, duration: .7, ease: 'elastic.out(1, .35)' }, land + .08)
          .to(shadows[i], { scaleX: 1, autoAlpha: 1, duration: .5, ease: 'power3.in' }, t)
          .to(refl[i], { autoAlpha: 1, duration: .4 }, land)
          .fromTo(glints[i], { autoAlpha: 0, scaleX: .2 }, { autoAlpha: 1, scaleX: 1, duration: .07, ease: 'none' }, land)
          .to(glints[i], { autoAlpha: 0, scaleX: 1.4, duration: .55, ease: 'power2.out' }, land + .07)
          .to(tags[i], { autoAlpha: 1, y: 0, duration: .6, ease: 'expo.out' }, land + .05);
      });
      ScrollTrigger.create({ trigger: el, start: 'top 72%', once: true, onEnter: () => tl.play() });
    });

    return () => {
      clearTimeout(intentT); clearTimeout(leaveT); clearTimeout(scrollT); clearTimeout(autoT);
      if (raf) cancelAnimationFrame(raf);
      offs.forEach(f => f());
      ro.disconnect(); io.disconnect();
      flood.destroy();
      gsap.killTweensOf(el.querySelectorAll('.lu-name__ch, .lu-info *'));
      ctx.revert();
    };
  }

  I.registerHomeSection('lineup', { render, mount });
})();
