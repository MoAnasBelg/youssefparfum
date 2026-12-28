/* shop + product pages, owned by SHOP agent.
   Also defines the shared watery hover: ITTAR.fx.liquid(el, {image, hoverImage}) -> destroy() */
(function(){
  const I = window.ITTAR;
  const esc = s => I.esc(s);
  const G = () => window.gsap;
  const ST = () => window.ScrollTrigger;

  /* =====================================================================
     1. LIQUID HOVER (shared). One hidden WebGL renderer for every card;
        each card keeps a 2D canvas that receives a copy of its frame.
        CPU wave field (ripples) + flow field (cursor drag with inertia)
        -> displacement, chromatic edges, specular, and a liquid "flood"
        cross-fade to the hover image.
     ===================================================================== */
  const LQ = (function(){
    let gl = null, cv = null, prog = null, ok = null, gl2 = false, lost = false;
    const U = {};
    const texCache = new Map();
    const insts = new Set();
    let raf = 0, last = 0;

    const VS = 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    const FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uA,uB,uSim;
uniform vec2 uSA,uSB,uPx,uMouse;
uniform float uHover,uTime,uAsp,uHasB,uFlood;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
vec3 samp(sampler2D t,vec2 uv,vec2 s,vec2 off){
  vec2 u=(uv-.5)*s+.5;
  float r=texture2D(t,clamp(u+off,.001,.999)).r;
  float g=texture2D(t,clamp(u,.001,.999)).g;
  float b=texture2D(t,clamp(u-off,.001,.999)).b;
  return vec3(r,g,b);
}
void main(){
  vec2 uv=vUv;
  vec2 su=vec2(uv.x,1.-uv.y);
  vec4 s0=texture2D(uSim,su);
  float h=s0.r*2.-1.;
  vec2 o2=uPx*2.;
  float hl=texture2D(uSim,su-vec2(o2.x,0.)).r, hr=texture2D(uSim,su+vec2(o2.x,0.)).r;
  float hu=texture2D(uSim,su-vec2(0.,o2.y)).r, hd=texture2D(uSim,su+vec2(0.,o2.y)).r;
  vec2 grad=vec2(hr-hl,-(hd-hu))*.5;
  vec2 flow=vec2(s0.g*2.-1.,-(s0.b*2.-1.));
  float t=uTime;
  vec2 asp=vec2(uAsp,1.);
  /* liquid flood front for the cross-fade */
  float d=distance(uv*asp,uMouse*asp);
  float n=noise(uv*vec2(3.2,3.2)+vec2(t*.16,-t*.11))+.5*noise(uv*7.+vec2(-t*.2,t*.17));
  float thr=uHover*2.1-d*1.15-.2+(n-.75)*.55+h*1.1;
  float m=smoothstep(0.,.16,thr)*uHasB*uFlood;
  float rim=m*(1.-m)*4.;
  vec2 amb=vec2(noise(uv*vec2(4.,5.)+vec2(t*.35,0.))-.5,noise(uv*vec2(5.,4.)+vec2(0.,t*.3)+7.)-.5);
  vec2 radial=normalize((uv-uMouse)*asp+1e-5);
  vec2 disp=grad*.32+flow*.03+amb*.014*uHover+radial*rim*.014;
  float gm=length(grad);
  float ca=clamp(gm*.3+length(flow)*.004+rim*.003,0.,.0048)+.001*uHover;
  vec2 cdir=gm>1e-4?grad/gm:radial;
  vec3 a=samp(uA,uv+disp,uSA,cdir*ca);
  vec3 b=samp(uB,uv+disp*1.35,uSB,cdir*ca*1.3);
  vec3 col=mix(a,b,m);
  col+=rim*.07;
  vec3 N=normalize(vec3(-grad*5.-flow*.2,1.));
  float spec=pow(max(dot(N,normalize(vec3(-.45,.6,1.))),0.),70.);
  col+=spec*.35*smoothstep(.004,.04,gm+length(flow)*.03);
  col-=smoothstep(0.,.06,gm)*.03;
  gl_FragColor=vec4(col,1.);
}`;

    function init(){
      if (ok !== null) return ok && !lost;
      try {
        cv = document.createElement('canvas'); cv.width = cv.height = 8;
        const attrs = { alpha:false, antialias:false, depth:false, stencil:false, premultipliedAlpha:false, preserveDrawingBuffer:false, powerPreference:'high-performance' };
        gl = cv.getContext('webgl2', attrs); gl2 = !!gl;
        if (!gl) gl = cv.getContext('webgl', attrs);
        if (!gl) return ok = false;
        const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        ['uA','uB','uSim','uSA','uSB','uPx','uMouse','uHover','uTime','uAsp','uHasB','uFlood'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
        gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uSim, 2);
        cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; insts.forEach(i => i.fallback()); });
        ok = true;
      } catch (e) { console.warn('[liquid]', e); ok = false; }
      return ok;
    }

    function loadTex(url){
      let t = texCache.get(url);
      if (t) return t;
      t = { tex:null, w:1, h:1, ready:false };
      texCache.set(url, t);
      const im = new Image(); im.decoding = 'async'; im.src = url;
      (im.decode ? im.decode() : new Promise((r, j) => { im.onload = r; im.onerror = j; })).then(() => {
        if (!ok || lost) return;
        let src = im;
        if (!gl2) { // WebGL1: pre-scale to keep minification sane
          const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
          const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); src = c;
        }
        t.tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        if (gl2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
        else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        t.w = im.naturalWidth; t.h = im.naturalHeight; t.ready = true;
        insts.forEach(i => { if (i.texA === t || i.texB === t) i.kick(); });
      }).catch(() => {});
      return t;
    }

    const cover = (cw, ch, iw, ih) => { const ca = cw / ch, ia = iw / ih; return ca > ia ? [1, ia / ca] : [ca / ia, 1]; };

    function draw(inst, now){
      const r = inst.el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      const maxPx = 2.4e6; if (w * h > maxPx) { const k = Math.sqrt(maxPx / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
      if (inst.cv.width !== w || inst.cv.height !== h) { inst.cv.width = w; inst.cv.height = h; }
      if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      gl.viewport(0, 0, w, h);
      const A = inst.texA, B = inst.texB && inst.texB.ready ? inst.texB : A;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, inst.simTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, inst.GW, inst.GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, inst.px);
      const sa = cover(w, h, A.w, A.h), sb = cover(w, h, B.w, B.h);
      gl.uniform2f(U.uSA, sa[0], sa[1]); gl.uniform2f(U.uSB, sb[0], sb[1]);
      gl.uniform2f(U.uPx, 1 / inst.GW, 1 / inst.GH);
      gl.uniform2f(U.uMouse, inst.fx, 1 - inst.fy);
      gl.uniform1f(U.uHover, inst.hov); gl.uniform1f(U.uTime, now / 1000);
      gl.uniform1f(U.uAsp, w / h); gl.uniform1f(U.uHasB, inst.texB && inst.texB.ready ? 1 : 0);
      gl.uniform1f(U.uFlood, inst.flood);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      inst.ctx.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    }

    function loop(now){
      raf = 0;
      const dt = last ? Math.min(4, (now - last) / 16.667) : 1; last = now;
      let any = false;
      insts.forEach(i => {
        if (!i.visible || lost) return;
        const need = i.step(dt, now);
        if (need) { draw(i, now); i.show(true); any = true; }
        else i.show(false);
      });
      if (any && !document.hidden) raf = requestAnimationFrame(loop); else last = 0;
    }
    function wake(){ if (!raf && !document.hidden && ok && !lost) raf = requestAnimationFrame(loop); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

    function makeSimTex(){
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    return { init, loadTex, insts, wake, makeSimTex, gl: () => gl, alive: () => ok && !lost };
  })();

  class LiquidInst {
    constructor(el, opts){
      this.el = el; this.opts = opts;
      this.cv = document.createElement('canvas'); this.cv.className = 'fx-liquid'; this.cv.setAttribute('aria-hidden', 'true');
      this.ctx = this.cv.getContext('2d', { alpha:false });
      el.appendChild(this.cv);
      el.classList.add('fx-liquid-host');
      const r = el.getBoundingClientRect();
      const asp = r.width > 2 && r.height > 2 ? r.width / r.height : 0.8;
      this.GW = asp >= 1 ? 128 : Math.max(64, Math.round(128 * asp));
      this.GH = asp >= 1 ? Math.max(64, Math.round(128 / asp)) : 128;
      const n = this.GW * this.GH;
      this.h0 = new Float32Array(n); this.h1 = new Float32Array(n);
      this.vx = new Float32Array(n); this.vy = new Float32Array(n);
      this.px = new Uint8Array(n * 4);
      this.hov = 0; this.hovered = false; this.flood = opts.hoverImage ? 1 : 0;
      this.mx = .5; this.my = .5; this.sx = .5; this.sy = .5; this.fx = .5; this.fy = .5;
      this.acc = 0; this.energy = 0; this.visible = false; this.shown = false; this.nextRain = 0;
      this.texA = null; this.texB = null; this.simTex = null;
      this.off = [];
      const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); this.off.push(() => t.removeEventListener(ev, fn, o)); };
      const pos = e => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
      on(el, 'pointerenter', e => {
        if (e.pointerType !== 'mouse') return;
        this.ensure(); const [x, y] = pos(e);
        this.mx = this.sx = this.fx = x; this.my = this.sy = this.fy = y;
        this.hovered = true; this.drop(x, y, .09, .32); LQ.wake();
      });
      on(el, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const [x, y] = pos(e); this.mx = x; this.my = y; if (!this.hovered) { this.hovered = true; this.ensure(); } LQ.wake(); });
      on(el, 'pointerleave', e => { if (e.pointerType !== 'mouse') return; this.hovered = false; LQ.wake(); });
      on(el, 'pointerdown', e => {
        const [x, y] = pos(e); this.ensure();
        if (e.pointerType !== 'mouse') { this.fx = this.sx = this.mx = x; this.fy = this.sy = this.my = y; }
        this.drop(x, y, .11, .6); this.tapT = performance.now(); LQ.wake();
      });
      this.io = new IntersectionObserver(es => { es.forEach(en => { this.visible = en.isIntersecting; if (this.visible) { this.ensure(); LQ.wake(); } }); }, { rootMargin:'200px' });
      this.io.observe(el);
    }
    ensure(){
      if (this.texA) return;
      this.texA = LQ.loadTex(this.opts.image);
      if (this.opts.hoverImage) this.texB = LQ.loadTex(this.opts.hoverImage);
      this.simTex = LQ.makeSimTex();
    }
    kick(){ if (this.hovered) LQ.wake(); }
    drop(x, y, rad, s){
      const GW = this.GW, GH = this.GH, h = this.h1;
      const cx = x * GW, cy = y * GH, r = rad * GW, r2 = r * r;
      const x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(GW - 2, Math.ceil(cx + r));
      const y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(GH - 2, Math.ceil(cy + r));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = i - cx, dy = j - cy, d2 = dx * dx + dy * dy;
        if (d2 < r2) { const k = Math.cos(Math.sqrt(d2 / r2) * Math.PI) * .5 + .5; h[j * GW + i] += s * k; }
      }
    }
    push(x, y, vx, vy, rad){
      const GW = this.GW, GH = this.GH;
      const cx = x * GW, cy = y * GH, r = rad * GW, r2 = r * r;
      const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(GW - 1, Math.ceil(cx + r));
      const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(GH - 1, Math.ceil(cy + r));
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
        const dx = i - cx, dy = j - cy, d2 = dx * dx + dy * dy;
        if (d2 < r2) { const k = Math.exp(-d2 / (r2 * .3)); const o = j * GW + i; this.vx[o] += vx * k; this.vy[o] += vy * k; }
      }
    }
    simStep(){
      const GW = this.GW, GH = this.GH; let a = this.h0, b = this.h1; const vx = this.vx, vy = this.vy;
      let e = 0;
      for (let j = 1; j < GH - 1; j++) {
        const row = j * GW;
        for (let i = 1; i < GW - 1; i++) {
          const o = row + i;
          let v = (b[o - 1] + b[o + 1] + b[o - GW] + b[o + GW]) * .5 - a[o];
          v = v * .972 + (b[o] - v) * .06; if (v > .9) v = .9; else if (v < -.9) v = -.9;
          a[o] = v; e += v < 0 ? -v : v;
        }
      }
      this.h0 = b; this.h1 = a;
      const n = GW * GH;
      for (let o = 0; o < n; o++) { vx[o] *= .935; vy[o] *= .935; e += Math.abs(vx[o]) + Math.abs(vy[o]); }
      this.energy = e / n;
    }
    step(dt, now){
      if (!this.texA || !this.texA.ready) return false;
      const k = 1 - Math.pow(1 - .14, dt);
      const px = this.sx, py = this.sy;
      this.sx += (this.mx - this.sx) * k; this.sy += (this.my - this.sy) * k;
      const kf = 1 - Math.pow(1 - .06, dt);
      this.fx += (this.sx - this.fx) * kf; this.fy += (this.sy - this.fy) * kf;
      const vx = this.sx - px, vy = this.sy - py, sp = Math.hypot(vx, vy);
      const target = this.hovered ? 1 : 0;
      this.hov += (target - this.hov) * (1 - Math.pow(1 - (this.hovered ? .045 : .06), dt));
      if (this.hovered && sp > .0006) {
        this.drop(this.sx, this.sy, .07, Math.min(.16, sp * 7));
        this.push(this.sx, this.sy, vx * 16, vy * 16, .14);
      }
      if (this.hovered && now > this.nextRain) {
        this.nextRain = now + 380 + Math.random() * 520;
        this.drop(.12 + Math.random() * .76, .1 + Math.random() * .8, .045, .14);
      }
      this.acc += dt; let steps = 0;
      while (this.acc >= 1 && steps < 4) { this.simStep(); this.acc -= 1; steps++; }
      if (steps) this.encode();
      const tapping = this.tapT && now - this.tapT < 1600;
      return this.hovered || this.hov > .004 || this.energy > .0015 || tapping;
    }
    encode(){
      const n = this.GW * this.GH, p = this.px, h = this.h1, vx = this.vx, vy = this.vy;
      for (let o = 0, q = 0; o < n; o++, q += 4) {
        let a = h[o] * .5 + .5, b = vx[o] * .5 + .5, c = vy[o] * .5 + .5;
        p[q] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255;
        p[q + 1] = b <= 0 ? 0 : b >= 1 ? 255 : b * 255;
        p[q + 2] = c <= 0 ? 0 : c >= 1 ? 255 : c * 255;
        p[q + 3] = 255;
      }
    }
    show(v){ if (v !== this.shown) { this.shown = v; this.cv.classList.toggle('is-on', v); this.el.classList.toggle('is-liquid', v); } }
    fallback(){ this.show(false); this.el.classList.add('fx-liquid--css'); }
    destroy(){
      this.off.forEach(f => f()); this.io.disconnect();
      LQ.insts.delete(this);
      const gl = LQ.gl(); if (gl && this.simTex) gl.deleteTexture(this.simTex);
      this.cv.remove(); this.el.classList.remove('fx-liquid-host', 'is-liquid');
    }
  }

  I.fx = I.fx || {};
  I.fx.liquid = function(el, opts = {}){
    if (!el) return () => {};
    const img = el.querySelector('img');
    const o = { image: opts.image || (img && (img.currentSrc || img.getAttribute('src'))), hoverImage: opts.hoverImage || null };
    if (I.reduced || !o.image || !LQ.init()) {
      el.classList.add('fx-liquid--css');
      return () => el.classList.remove('fx-liquid--css');
    }
    const inst = new LiquidInst(el, o);
    LQ.insts.add(inst);
    return () => inst.destroy();
  };

  /* =====================================================================
     2. TILT + SLOSH (product signature). Drag the cut-out bottle left or
        right: it tips around its base and the attar inside stays level,
        overshoots and sloshes (WebGL surface inside the real glass).
     ===================================================================== */
  const TILT_FS = `precision highp float;
varying vec2 vUv;
uniform sampler2D uT;
uniform float uPsi,uLevel,uTime,uWave,uAsp,uAmb;
uniform vec3 uLiq;
float box(vec2 p,vec4 b,float e){return smoothstep(b.x-e,b.x+e,p.x)*(1.-smoothstep(b.z-e,b.z+e,p.x))*smoothstep(b.y-e,b.y+e,p.y)*(1.-smoothstep(b.w-e,b.w+e,p.y));}
void main(){
  vec2 uv=vec2(vUv.x,1.-vUv.y);
  float cav=box(uv,vec4(.062,.300,.938,.868),.01);
  float lab=box(uv,vec4(.122,.436,.878,.742),.002);
  float inside=cav*(1.-lab);
  float sx=uv.x-.5;
  float wv=uWave*(.017*sin(sx*13.-uTime*5.6)+.008*sin(sx*29.+uTime*8.1))+uAmb*.0032*sin(sx*9.+uTime*1.6);
  float surf=uLevel-tan(uPsi)*uAsp*sx+wv;
  float d=uv.y-surf;
  float liq=smoothstep(-.0016,.0016,d);
  vec2 r=uv+vec2(.0035*sin(uv.y*42.+uTime*6.),.0045*sin(uv.x*24.-uTime*5.))*uWave*inside*liq;
  vec4 o=texture2D(uT,vec2(uv.x,1.-uv.y));
  vec4 c=mix(o,texture2D(uT,vec2(r.x,1.-r.y)),inside*liq);
  float lum=dot(c.rgb,vec3(.299,.587,.114));
  float hi=smoothstep(.6,.95,lum);
  float wall=1.-smoothstep(.07,.115,uv.x)*(1.-smoothstep(.885,.93,uv.x));
  float floorG=smoothstep(.80,.884,uv.y);
  vec3 airC=mix(vec3(.955,.948,.935),vec3(1.),hi)*(1.-.12*wall);
  float airA=c.a*clamp(.26+.6*hi+.3*wall+.1*floorG,0.,1.);
  float am=inside*(1.-liq);
  vec3 rgb=mix(c.rgb,airC,am);
  float a=mix(c.a,airA,am);
  float men=exp(-pow(d/.0052,2.))*inside;
  rgb=mix(rgb,min(uLiq*1.35+.22,vec3(1.)),men*.6);
  float under=exp(-pow((d-.011)/.007,2.))*inside;
  rgb*=1.-under*.16;
  float caus=sin(uv.x*36.+uTime*2.6+sin(uv.y*21.-uTime*1.9)*2.2)*.5+.5;
  rgb+=inside*liq*pow(caus,7.)*.11*(.35+uWave);
  a=max(a,men*.7*cav);
  gl_FragColor=vec4(rgb*a,a);
}`;

  function mountTilt(wrap, s){
    const img = wrap.querySelector('img');
    if (!img) return () => {};
    if (I.reduced) { wrap.classList.add('is-static'); return () => {}; }
    let gl, prog, tex, U = {}, cv, ok = false;
    try {
      cv = document.createElement('canvas'); cv.className = 'tilt__gl'; cv.setAttribute('aria-hidden', 'true');
      gl = cv.getContext('webgl', { alpha:true, premultipliedAlpha:true, antialias:false, depth:false });
      if (gl) {
        const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 vUv;void main(){vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, TILT_FS));
        gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        gl.useProgram(prog);
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        ['uT','uPsi','uLevel','uTime','uWave','uAsp','uAmb','uLiq'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        ok = true;
      }
    } catch (e) { console.warn('[tilt]', e); ok = false; }
    const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const liq = hex(s.liquid || '#C9822F');
    const body = wrap.querySelector('.tilt__body') || wrap;
    if (ok) body.appendChild(cv);

    let th = 0, thv = 0, tht = 0, psi = 0, psiv = 0, wave = 0, drag = null, visible = false, raf = 0, lastT = 0, ready = false, hoverT = 0, dragged = false;
    const loadImg = new Image(); loadImg.src = img.currentSrc || img.src;
    (loadImg.decode ? loadImg.decode() : Promise.resolve()).then(() => {
      if (!ok) return;
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, loadImg);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U.uT, 0);
      ready = true; wake();
    }).catch(() => {});

    function render(now){
      const r = img.getBoundingClientRect();
      const bw = img.offsetWidth, bh = img.offsetHeight;
      if (bw < 2) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(bw * dpr), h = Math.round(bh * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.uPsi, th - psi); gl.uniform1f(U.uLevel, .385); gl.uniform1f(U.uTime, now / 1000);
      gl.uniform1f(U.uWave, wave); gl.uniform1f(U.uAsp, bw / bh); gl.uniform1f(U.uAmb, 1);
      gl.uniform3f(U.uLiq, liq[0], liq[1], liq[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!wrap.classList.contains('is-gl')) wrap.classList.add('is-gl');
      void r;
    }
    function frame(now){
      raf = 0;
      const dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 1 / 60; lastT = now;
      const sub = 4, h = dt / sub;
      for (let i = 0; i < sub; i++) {
        const a = 170 * (tht - th) - 19 * thv; thv += a * h; th += thv * h;
        const b = -48 * psi - 1.5 * psiv - .85 * a; psiv += b * h; psi += psiv * h;
      }
      if (psi > .6) { psi = .6; psiv *= -.3; } if (psi < -.6) { psi = -.6; psiv *= -.3; }
      const wt = Math.min(1.3, Math.abs(psiv) * .3 + Math.abs(thv) * .16);
      wave += (wt - wave) * (wt > wave ? .3 : .03);
      body.style.transform = `rotate(${th.toFixed(4)}rad)`;
      if (shadow) shadow.style.transform = `translateX(${(th * 60).toFixed(2)}px) scaleX(${(1 + Math.abs(th) * .6).toFixed(3)})`;
      if (ok && ready) render(now);
      const busy = drag || Math.abs(tht - th) > .0005 || Math.abs(thv) > .001 || Math.abs(psiv) > .002 || Math.abs(psi) > .001 || wave > .01;
      if (visible && !document.hidden && (busy || ok)) raf = requestAnimationFrame(frame); else lastT = 0;
    }
    function wake(){ if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame); }

    const shadow = wrap.querySelector('.tilt__shadow');
    const clampA = v => { const m = wrap.clientWidth < 520 ? .3 : .44; return Math.max(-m, Math.min(m, v)); };
    const onDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      e.stopPropagation();
      drag = { x: e.clientX, y: e.clientY, base: tht, id: e.pointerId, axis: e.pointerType === 'mouse' ? 'x' : null };
      try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
      wrap.classList.add('is-drag'); wake();
    };
    const onMove = e => {
      if (drag && e.pointerId === drag.id) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.axis) { if (Math.abs(dx) > 6 || Math.abs(dy) > 6) drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; else return; }
        if (drag.axis !== 'x') return;
        tht = clampA(drag.base + dx * .0042);
        if (!dragged && Math.abs(dx) > 12) { dragged = true; wrap.classList.add('was-dragged'); }
        wake();
      } else if (e.pointerType === 'mouse' && !drag) {
        const r = wrap.getBoundingClientRect();
        hoverT = ((e.clientX - r.left) / r.width - .5) * .12;
        tht = hoverT; wake();
      }
    };
    const onUp = e => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; tht = 0; wrap.classList.remove('is-drag');
      try { wrap.releasePointerCapture(e.pointerId); } catch (_) {}
      wake();
    };
    const onLeave = e => { if (!drag && e.pointerType === 'mouse') { tht = 0; wake(); } };
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);
    wrap.addEventListener('pointerleave', onLeave);
    const onKey = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); tht = e.key === 'ArrowLeft' ? -.4 : .4; wake(); setTimeout(() => { tht = 0; wake(); }, 380); } };
    wrap.addEventListener('keydown', onKey);
    let demoed = false, demoT = [];
    const io = new IntersectionObserver(es => es.forEach(en => {
      visible = en.isIntersecting;
      if (visible) {
        wake();
        if (!demoed && en.intersectionRatio > .5) {
          demoed = true;
          demoT.push(setTimeout(() => { if (!drag && !dragged) { tht = .32; wake(); } }, 650));
          demoT.push(setTimeout(() => { if (!drag && !dragged) { tht = -.2; wake(); } }, 1250));
          demoT.push(setTimeout(() => { if (!drag && !dragged) { tht = 0; wake(); } }, 1750));
        }
      }
    }), { threshold: [0, .55] });
    io.observe(wrap);
    const onVis = () => { if (!document.hidden) wake(); };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect(); demoT.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
      wrap.removeEventListener('pointerdown', onDown); wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerup', onUp); wrap.removeEventListener('pointercancel', onUp);
      wrap.removeEventListener('pointerleave', onLeave); wrap.removeEventListener('keydown', onKey);
      if (ok) { const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
      cv && cv.remove();
    };
  }

  /* =====================================================================
     3. helpers
     ===================================================================== */
  const FAMILIES = ['Earth', 'Floral', 'Green', 'Spice', 'Wood'];
  const FAMILY = {
    Earth: { img: 'clay', text: 'Pond clay baked in a kiln, then distilled until it smells of the first rain. Kannauj’s oldest trick.' },
    Floral: { img: 'rose', text: 'Flowers go into the deg within hours of picking. Roses before seven in the morning, mogra buds after dark.' },
    Green: { img: 'vetiver', text: 'Khus root from Rajasthan: the grass Indian homes hang in doorways and soak to cool the summer wind.' },
    Spice: { img: 'spice', text: 'Forty botanicals distilled one after another into a single batch of sandalwood oil.' },
    Wood: { img: 'oud', text: 'Agarwood from Assam, soaked for a month and distilled slowly. The darkest thing we make.' }
  };
  const ING_NAME = { clay: 'Baked clay', vetiver: 'Khus root', oud: 'Agarwood', rose: 'Damask rose', jasmine: 'Mogra buds', spice: 'Saffron and clove' };
  const PLACE = { 'rooh-gulab': ['field', 'Rose fields outside Kannauj, picked before 7 am'], mogra: ['distillery', 'Copper degs sealed with clay, bamboo chongas running to the bhapka'], 'oudh-kamrup': ['kuppi', 'Leather kuppis: the attar rests here before bottling'] };
  const lum = h => { const n = parseInt(h.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const liqInk = h => lum(h) > .2 ? '#120D0A' : '#FFFFFF';
  const famColor = f => (I.scents.find(s => s.family === f) || {}).bg || '#B5643C';
  const toEl = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  // numerals inside display type get their own span so they can be set tabular
  const numWrap = html => String(html).replace(/\d[\d.,:]*\d|\d/g, m => `<span class="num">${m}</span>`);
  function words(text, cls = 'w'){
    return String(text).split(/(\s+)/).map(p => /^\s+$/.test(p) ? ' ' : `<span class="${cls}"><span class="${cls}__i">${numWrap(esc(p))}</span></span>`).join('');
  }
  function rise(targets, o = {}){
    const g = G(); if (!g || !targets || (targets.length === 0)) return;
    if (I.reduced) { g.fromTo(targets, { opacity: 0 }, { opacity: 1, duration: .4, stagger: .02, delay: o.delay || 0, clearProps: 'opacity' }); return; }
    g.fromTo(targets, { opacity: 0, y: o.y ?? 28, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: o.dur || .9, ease: 'expo.out', stagger: o.stagger ?? .05, delay: o.delay || 0, clearProps: 'filter,transform,opacity' });
  }
  function reveal(root, sel){
    const g = G(), S = ST(); const els = Array.from(root.querySelectorAll(sel));
    if (!g || !S || I.reduced || !els.length) return;
    const below = els.filter(el => el.getBoundingClientRect().top > innerHeight * .9);
    if (!below.length) return;
    g.set(below, { opacity: 0, y: 28, filter: 'blur(10px)' });
    S.batch(below, { start: 'top 90%', once: true, onEnter: b => g.to(b, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .08, clearProps: 'filter,transform,opacity' }) });
  }
  function cartAdd(slug, size, qty){
    try { if (I.cart && typeof I.cart.add === 'function') I.cart.add(slug, { size: String(size), qty: qty || 1 }); }
    catch (e) { console.error('[cart.add]', e); }
  }
  const findRoot = (root, cls) => (root && root.classList && root.classList.contains(cls)) ? root : (root && root.querySelector('.' + cls));
  function attachCards(scope){
    const offs = [];
    scope.querySelectorAll('.pcard').forEach(c => {
      const s = I.bySlug(c.dataset.slug); const m = c.querySelector('.pcard__media');
      if (s && m && I.fx.liquid) offs.push(I.fx.liquid(m, { image: s.bottle, hoverImage: s.mood }));
    });
    return () => offs.forEach(f => { try { f(); } catch (_) {} });
  }
  const refresh = () => { const S = ST(); if (S) S.refresh(); if (I.lenis && I.lenis.resize) I.lenis.resize(); };

  /* =====================================================================
     4. SHOP PAGE  #/shop
     ===================================================================== */
  const SORTS = [['featured', 'Featured'], ['price-asc', 'Price, low to high'], ['price-desc', 'Price, high to low']];
  // desktop roles by visible position: rows of (big,small) mirrored, interlude after 4
  const ROLE_D = ['big-l', 'sm-r', 'sm-l', 'big-r', 'big-l', 'sm-r'];
  const ROLE_M = ['full', 'half', 'half', 'full', 'half', 'half'];

  const SHOP_INTRO = 'Every bottle starts in a copper deg over a wood fire, runs through a bamboo chonga into a bhapka sitting in cold water, and rests in leather kuppis before it reaches you. No alcohol, just oil.';
  const catTitle = f => f === 'all' ? 'Six attars' : f + ' attars';
  function shopHTML(params){
    const counts = f => I.scents.filter(s => s.family === f).length;
    const mitti = I.bySlug('mitti');
    const cat = params && FAMILIES.includes(params.family) ? params.family : null;
    const t = catTitle(cat || 'all');
    return `<div class="pg-shop${cat ? ' pg-shop--cat' : ''}">
      <header class="shp-head">
        <p class="shp-kicker">${cat ? `<a class="link-u" href="#/shop">Shop</a> / ${cat}` : 'Distilled in Kannauj'}</p>
        <h1 class="shp-title" aria-label="${t}" data-title>${words(t, 'ttl')}<sup class="shp-count" data-count>${cat ? counts(cat) : I.scents.length}</sup></h1>
        <p class="shp-intro" data-intro>${esc(cat ? FAMILY[cat].text : SHOP_INTRO)}</p>
      </header>
      <div class="shp-bar" role="toolbar" aria-label="Filter and sort">
        <div class="shp-fams" role="radiogroup" aria-label="Family">
          <button type="button" class="shp-fam is-on" data-fam="all" role="radio" aria-checked="true"><span>All</span><i>${I.scents.length}</i></button>
          ${FAMILIES.map(f => `<button type="button" class="shp-fam" data-fam="${f}" role="radio" aria-checked="false" style="--dot:${famColor(f)}"><b aria-hidden="true"></b><span>${f}</span><i>${counts(f)}</i></button>`).join('')}
        </div>
        <label class="shp-sort"><span>Sort</span>
          <select data-sort aria-label="Sort attars">${SORTS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
          <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>
        </label>
      </div>
      <p class="sr-only" aria-live="polite" data-live></p>
      <div class="shp-grid" data-grid>
        ${I.scents.map((s, i) => `<div class="shp-cell" data-slug="${s.slug}">${I.productCard(s, { eager: i < 2 })}<span class="shp-fam-tag" aria-hidden="true">${s.family}</span></div>`).join('')}
        <figure class="shp-inter" data-inter>
          <div class="shp-inter__img"><img src="${mitti.mood}" alt="A bottle of Mitti on cracked red earth in the first monsoon rain" width="2400" height="1350" loading="lazy"></div>
          <figcaption class="shp-inter__cap">
            <span class="shp-inter__h">${words('The smell of rain is a Kannauj recipe.', 'iw')}</span>
            <span class="shp-inter__p">Mitti is baked pond clay, distilled for eleven days over sandalwood oil. Hover the bottles: they all move like oil.</span>
          </figcaption>
        </figure>
        ${FAMILIES.map(f => `<aside class="shp-note" data-note="${f}" hidden style="--scent:${famColor(f)}">
          <img class="shp-note__img" src="${I.ingredientImg[FAMILY[f].img]}" alt="" width="500" height="460" loading="lazy">
          <p class="shp-note__h">${f}</p><p class="shp-note__p">${esc(FAMILY[f].text)}</p></aside>`).join('')}
      </div>
      <section class="shp-start" style="--scent:${mitti.bg};--liquid:${mitti.liquid};--liquid-ink:${liqInk(mitti.liquid)}">
        <a class="shp-start__media" href="#/attar/mitti" aria-label="Ittar Mitti">
          <img src="${mitti.cut}" alt="" width="697" height="1243" loading="lazy">
        </a>
        <div class="shp-start__copy">
          <p class="shp-kicker">First bottle</p>
          <h2 class="shp-start__h">Not sure? Start with Mitti.</h2>
          <p class="shp-start__p">${esc(mitti.line)} The 12 ml travel flask lasts about three months of daily wear, and it is the one most people come back for in a 100.</p>
          <div class="shp-start__acts">
            <button type="button" class="shp-btn pd-add" data-add-travel><span class="pd-add__fill" aria-hidden="true"></span><span class="pd-add__t" data-label>Add 12 ml travel</span><span class="pd-add__p">${I.money(mitti.priceSmall)}</span></button>
            <a class="shp-link link-u" href="#/attar/mitti">See Mitti</a>
          </div>
        </div>
      </section>
    </div>`;
  }

  function mountShop(main, params){
    const root = findRoot(main, 'pg-shop'); if (!root) return () => {};
    const g = G();
    const grid = root.querySelector('[data-grid]');
    const cells = new Map(Array.from(grid.querySelectorAll('.shp-cell')).map(c => [c.dataset.slug, c]));
    const inter = grid.querySelector('[data-inter]');
    const notes = Array.from(grid.querySelectorAll('[data-note]'));
    const live = root.querySelector('[data-live]');
    const sortSel = root.querySelector('[data-sort]');
    const count = root.querySelector('[data-count]');
    const famBtns = Array.from(root.querySelectorAll('[data-fam]'));
    const cleanups = [];
    const ctx = g ? g.context(() => {}, root) : null;
    let state = { fam: 'all', sort: 'featured' };
    try { const q = new URLSearchParams(location.hash.split('?')[1] || ''); const f = q.get('family'); if (f && FAMILIES.includes(f)) state.fam = f; const so = q.get('sort'); if (SORTS.some(x => x[0] === so)) state.sort = so; } catch (_) {}
    const isCat = !!(params && FAMILIES.includes(params.family));
    if (isCat) state.fam = params.family;

    cleanups.push(attachCards(grid));

    function list(){
      let l = I.scents.filter(s => state.fam === 'all' || s.family === state.fam);
      if (state.sort === 'price-asc') l = l.slice().sort((a, b) => a.price - b.price);
      if (state.sort === 'price-desc') l = l.slice().sort((a, b) => b.price - a.price);
      return l;
    }
    function layout(){
      const l = list();
      const order = [];
      l.forEach((s, i) => { order.push(cells.get(s.slug)); if (i === 3 && l.length >= 6) order.push(inter); });
      const note = notes.find(n => n.dataset.note === state.fam);
      if (note) order.push(note);
      // roles
      l.forEach((s, i) => { const c = cells.get(s.slug); c.dataset.d = ROLE_D[i] || 'sm-r'; c.dataset.m = ROLE_M[i] || 'half'; });
      if (l.length === 2) { cells.get(l[0].slug).dataset.m = 'half'; }
      if (note) { note.dataset.d = l.length % 2 ? 'note-r' : 'note-wide'; }
      return { l, order, note };
    }
    function apply(first){
      const { l, order, note } = layout();
      const shown = new Set(order);
      // DOM order: shown items in order, then hidden ones
      order.forEach(el => grid.appendChild(el));
      cells.forEach(c => { if (!shown.has(c)) { c.hidden = true; grid.appendChild(c); } else c.hidden = false; });
      inter.hidden = !shown.has(inter);
      notes.forEach(n => { n.hidden = n !== note; });
      famBtns.forEach(b => { const on = b.dataset.fam === state.fam; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', on); });
      sortSel.value = state.sort;
      (root.querySelector("[data-count]") || count).textContent = l.length;
      if (!first) live.textContent = `${l.length} attar${l.length === 1 ? '' : 's'} shown`;
      return order;
    }
    function writeURL(){
      const q = new URLSearchParams(); if (state.fam !== 'all') q.set('family', state.fam); if (state.sort !== 'featured') q.set('sort', state.sort);
      let url = '#/shop' + (q.toString() ? '?' + q : '');
      if (isCat){
        const q2 = new URLSearchParams(); if (state.sort !== 'featured') q2.set('sort', state.sort);
        url = (state.fam === 'all' ? '#/shop' : '#/category/' + state.fam) + (q2.toString() ? '?' + q2 : '');
        const h = root.querySelector('[data-title]'), t = catTitle(state.fam);
        if (h && h.getAttribute('aria-label') !== t){ h.setAttribute('aria-label', t); h.innerHTML = words(t, 'ttl') + `<sup class="shp-count" data-count>${state.fam === 'all' ? I.scents.length : I.scents.filter(x => x.family === state.fam).length}</sup>`; }
        const ip = root.querySelector('[data-intro]'); if (ip) ip.textContent = state.fam === 'all' ? SHOP_INTRO : FAMILY[state.fam].text;
      }
      if (location.hash !== url) history.replaceState(history.state, '', url);
    }
    let flipTl = null;
    function change(next){
      if (next.fam === state.fam && next.sort === state.sort) return;
      const items = Array.from(grid.children).filter(el => !el.hidden);
      const before = new Map(items.map(el => [el, el.getBoundingClientRect()]));
      if (flipTl) { flipTl.progress(1).kill(); flipTl = null; }
      state = Object.assign({}, state, next); writeURL();
      if (!g || I.reduced) {
        apply(false);
        if (g) g.fromTo(grid, { opacity: .2 }, { opacity: 1, duration: .35 });
        refresh(); return;
      }
      // ghosts for leavers: keep them visible, absolutely positioned, while they fall out
      const gR = grid.getBoundingClientRect();
      const order = apply(false);
      const after = new Set(order);
      const leavers = items.filter(el => !after.has(el));
      const tl = g.timeline({ onComplete(){ leavers.forEach(el => { el.style.cssText = ''; el.classList.remove('is-ghost'); if (!after.has(el)) el.hidden = true; }); flipTl = null; refresh(); } });
      flipTl = tl;
      const gR2 = grid.getBoundingClientRect();
      leavers.forEach(el => {
        const r = before.get(el);
        el.hidden = false; el.classList.add('is-ghost');
        Object.assign(el.style, { position: 'absolute', left: (r.left - gR2.left) + 'px', top: (r.top - gR2.top) + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 0 });
        tl.to(el, { opacity: 0, y: 40, scale: .94, filter: 'blur(14px)', duration: .55, ease: 'power2.in' }, 0);
      });
      order.forEach((el, i) => {
        const r0 = before.get(el); const r1 = el.getBoundingClientRect();
        if (r0) {
          const dx = r0.left - r1.left, dy = r0.top - r1.top, sx = r0.width / r1.width, sy = r0.height / r1.height;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < .01) return;
          const sc = (sx + sy) / 2;
          tl.fromTo(el, { x: dx, y: dy, scale: sc, transformOrigin: '0 0' }, { x: 0, y: 0, scale: 1, duration: 1.05, ease: 'expo.inOut', clearProps: 'transform,transformOrigin' }, .08 + i * .03);
        } else {
          tl.fromTo(el, { opacity: 0, y: 46, filter: 'blur(12px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'expo.out', clearProps: 'filter,transform,opacity' }, .35 + i * .06);
        }
      });
      void gR;
    }
    const onFam = e => { const b = e.target.closest('[data-fam]'); if (!b) return; change({ fam: b.dataset.fam }); };
    const onSort = () => change({ sort: sortSel.value });
    root.querySelector('.shp-fams').addEventListener('click', onFam);
    sortSel.addEventListener('change', onSort);
    cleanups.push(() => { root.querySelector('.shp-fams').removeEventListener('click', onFam); sortSel.removeEventListener('change', onSort); });

    const travel = root.querySelector('[data-add-travel]');
    const onTravel = () => { cartAdd('mitti', '12', 1); pour(travel, 'Added to bag'); };
    travel.addEventListener('click', onTravel); cleanups.push(() => travel.removeEventListener('click', onTravel));

    apply(true);

    // entrance
    if (g && ctx) ctx.add(() => {
      rise(root.querySelectorAll('.ttl__i'), { stagger: .08, y: 60, dur: 1.1 });
      rise([root.querySelector('.shp-head .shp-kicker'), root.querySelector('.shp-intro'), root.querySelector('.shp-bar')], { delay: .25, stagger: .08 });
      const vis = Array.from(grid.querySelectorAll('.shp-cell:not([hidden])')).filter(el => el.getBoundingClientRect().top < innerHeight);
      rise(vis, { delay: .35, stagger: .1, y: 40 });
      reveal(root, '.shp-cell:not([hidden]), .shp-start__media, .shp-start__copy');
      if (!I.reduced && ST()) {
        const img = inter.querySelector('img');
        g.fromTo(img, { yPercent: -10, scale: 1.12 }, { yPercent: 10, scale: 1.12, ease: 'none', scrollTrigger: { trigger: inter, start: 'top bottom', end: 'bottom top', scrub: true } });
        g.fromTo(inter.querySelectorAll('.iw__i'), { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: inter, start: 'top 70%', once: true } });
        g.fromTo(inter, { clipPath: 'inset(8% 6% 8% 6% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: inter, start: 'top bottom', end: 'top 25%', scrub: true } });
        const sb = root.querySelector('.shp-start__media img');
        g.fromTo(sb, { rotate: -7, y: 40 }, { rotate: 4, y: -30, ease: 'none', scrollTrigger: { trigger: root.querySelector('.shp-start'), start: 'top bottom', end: 'bottom top', scrub: true } });
      }
    });
    document.title = 'Shop all attars · youssefparfum';
    requestAnimationFrame(refresh);
    return () => { cleanups.forEach(f => { try { f(); } catch (_) {} }); if (flipTl) flipTl.kill(); if (ctx) ctx.revert(); };
  }

  // liquid fill feedback on a button: the scent liquid pours in from the bottom
  function pour(btn, label){
    const g = G(); if (!btn) return;
    btn.classList.remove('is-poured'); void btn.offsetWidth; btn.classList.add('is-poured');
    const t = btn.querySelector('[data-label]');
    if (t && label) { const old = t.dataset.orig || t.textContent; t.dataset.orig = old; t.textContent = label; clearTimeout(btn._pt); btn._pt = setTimeout(() => { t.textContent = old; btn.classList.remove('is-poured'); }, 1800); }
    else { clearTimeout(btn._pt); btn._pt = setTimeout(() => btn.classList.remove('is-poured'), 1800); }
    if (g && !I.reduced) g.fromTo(btn, { scale: .96 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.5)', clearProps: 'transform' });
  }

  /* =====================================================================
     5. PRODUCT PAGE  #/attar/:slug
     ===================================================================== */
  const STORY_IMG = {
    mitti: ['distillery', 'Copper degs over a wood fire, Kannauj'],
    'rooh-gulab': ['field', 'Damask roses picked before 7 am'],
    khus: ['kuppi', 'Leather kuppis, where the attar rests'],
    shamama: ['distillery', 'Forty botanicals, one deg, forty days'],
    mogra: ['distillery', 'Buds laid in the deg the night they open'],
    'oudh-kamrup': ['kuppi', 'Leather kuppis, where the attar rests']
  };
  const TIER = [['top', 'Top', 'The first ten minutes'], ['heart', 'Heart', 'Hours one to four'], ['base', 'Base', 'What stays on your collar']];
  function pairsFor(s){
    const others = I.scents.filter(x => x.slug !== s.slug);
    const i = I.scents.indexOf(s);
    return [1, 2, 3].map(k => I.scents[(i + k * 2 - 1 + I.scents.length * 2) % I.scents.length]).filter((x, j, a) => x.slug !== s.slug && a.indexOf(x) === j).concat(others).filter((x, j, a) => a.indexOf(x) === j).slice(0, 3);
  }
  const ICO_DROP = '<svg width="14" height="18" viewBox="0 0 14 18" aria-hidden="true"><path d="M7 1.2C7 1.2 1.5 7.6 1.5 11.4a5.5 5.5 0 0 0 11 0C12.5 7.6 7 1.2 7 1.2z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
  const ARR = d => `<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><path d="${d < 0 ? 'M7 1L2 6l5 5M2 6h15' : 'M11 1l5 5-5 5M16 6H1'}" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;

  function notFoundHTML(slug){
    return `<div class="pg-product pg-product--404">
      <section class="pd-404">
        <img class="pd-404__img" src="${I.scents[5].cut}" alt="" width="699" height="1242">
        <div><p class="shp-kicker">Not in the deg</p>
        <h1 class="pd-404__h">This attar has evaporated.</h1>
        <p class="pd-404__p">We don’t make “${esc(slug || '')}”. Six attars come out of Kannauj each season, and they are all on one page.</p>
        <a class="shp-btn" href="#/shop">See the six attars</a></div>
      </section></div>`;
  }

  function productHTML(params){
    const s = I.bySlug(params && params.slug);
    if (!s) return notFoundHTML(params && params.slug);
    const [placeKey, placeCap] = STORY_IMG[s.slug] || ['distillery', ''];
    const placeSrc = I.places[placeKey];
    const pairs = pairsFor(s);
    const dark = s.ink.toUpperCase() === '#FFFFFF';
    const ing = s.ingredients.map(k => ({ k, src: I.ingredientImg[k], name: ING_NAME[k] || k }));
    const slides = [
      { k: 'tilt', label: 'Bottle, tilt it' },
      { k: 'bottle', label: 'On its colour' },
      { k: 'mood', label: 'Campaign' }
    ];
    return `<div class="pg-product ${dark ? 'is-dark' : 'is-light'}" data-slug="${s.slug}" style="--scent:${s.bg};--scent-ink:${s.ink};--liquid:${s.liquid};--liquid-ink:${liqInk(s.liquid)}">
      <section class="pd-hero">
        <div class="pd-gal" data-gal>
          <div class="pd-gal__track" data-track tabindex="0" aria-label="${esc(s.full)} images" data-lenis-prevent-horizontal>
            <figure class="pd-slide pd-slide--tilt" data-i="0">
              <div class="tilt" data-tilt tabindex="0" role="img" aria-label="${esc(s.full)} bottle. Drag left or right to tilt it, or use the arrow keys.">
                <div class="tilt__shadow" aria-hidden="true"></div>
                <div class="tilt__body"><img src="${s.cut}" alt="" width="697" height="1243" draggable="false"></div>
              </div>
              <p class="tilt__hint" aria-hidden="true"><span class="tilt__hint-ic">${ICO_DROP}</span>Drag the bottle. The attar moves.</p>
            </figure>
            <figure class="pd-slide pd-slide--bottle" data-i="1"><img src="${s.bottle}" alt="${esc(s.full)} on its ${esc(s.family.toLowerCase())} backdrop" width="1200" height="1500" draggable="false"></figure>
            <figure class="pd-slide pd-slide--mood" data-i="2"><img src="${s.mood}" alt="${esc(s.full)} campaign photograph" width="2000" height="1125" loading="lazy" draggable="false"></figure>
          </div>
          <div class="pd-gal__ui">
            <div class="pd-gal__thumbs" role="tablist" aria-label="Choose image">
              ${slides.map((sl, i) => `<button type="button" class="pd-thumb${i === 0 ? ' is-on' : ''}" data-go="${i}" role="tab" aria-selected="${i === 0}" aria-label="${sl.label}">
                <img src="${i === 0 ? s.cut : i === 1 ? s.bottle : s.mood}" alt="" width="80" height="100" loading="lazy" draggable="false"></button>`).join('')}
            </div>
            <div class="pd-gal__arrows">
              <button type="button" class="pd-arrow" data-step="-1" aria-label="Previous image">${ARR(-1)}</button>
              <span class="pd-gal__n" data-n>1 / 3</span>
              <button type="button" class="pd-arrow" data-step="1" aria-label="Next image">${ARR(1)}</button>
            </div>
          </div>
        </div>
        <div class="pd-info">
          <nav class="pd-crumbs" aria-label="Breadcrumb"><a class="link-u" href="#/shop">Shop</a><span aria-hidden="true">/</span><a class="link-u" href="#/category/${s.family}">${s.family}</a></nav>
          <h1 class="pd-name">${words(s.name, 'nw')}</h1>
          <p class="pd-line">${esc(s.line)}</p>
          <div class="pd-price"><span class="pd-price__v" data-price>${I.money(s.price)}</span><span class="pd-price__s" data-price-sub>100 ml · in sandalwood oil</span></div>
          <fieldset class="pd-size">
            <legend>Size</legend>
            <label class="pd-opt is-on"><input type="radio" name="size-${s.slug}" value="100" checked>
              <span class="pd-opt__flask" aria-hidden="true"><i style="--h:82%"></i></span>
              <span class="pd-opt__t">100 ml</span><span class="pd-opt__s">Glass bottle</span><span class="pd-opt__p">${I.money(s.price)}</span></label>
            <label class="pd-opt"><input type="radio" name="size-${s.slug}" value="12">
              <span class="pd-opt__flask is-sm" aria-hidden="true"><i style="--h:70%"></i></span>
              <span class="pd-opt__t">12 ml travel</span><span class="pd-opt__s">With glass dauber</span><span class="pd-opt__p">${I.money(s.priceSmall)}</span></label>
          </fieldset>
          <div class="pd-buy">
            <div class="pd-qty" role="group" aria-label="Quantity">
              <button type="button" data-q="-1" aria-label="Decrease quantity">−</button>
              <output data-qty aria-live="polite">1</output>
              <button type="button" data-q="1" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="pd-add" data-add><span class="pd-add__fill" aria-hidden="true"></span><span class="pd-add__t" data-label>Add to bag</span><span class="pd-add__p" data-add-price>${I.money(s.price)}</span></button>
          </div>
          <div class="pd-acts">
            <button type="button" class="pd-act" data-wish aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.6s-7.4-4.4-7.4-9.9A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.4 2.3c0 5.5-7.4 9.9-7.4 9.9z"/></svg><span data-wish-t>Save to wishlist</span></button>
            <button type="button" class="pd-act" data-cmp aria-pressed="false"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M8 4v16M16 4v16M4 8h8M12 16h8"/></svg><span data-cmp-t>Compare</span></button>
          </div>
          <div class="pd-bundle" aria-label="Buy more, save more">
            <p class="pd-bundle__h">Buy more, save more</p>
            <div class="pd-bundle__tiers"><span><b>2 bottles</b> 5% off</span><span><b>3 or more</b> 10% off</span></div>
            <p class="pd-bundle__s">Mix any sizes and scents. Taken off automatically in your bag.</p>
          </div>
          <ul class="pd-perks">
            <li>Distilled ${esc(s.distilled)} · batch ${esc(s.batch)}</li>
            <li>Ships from Kannauj in two days, wrapped in khadi</li>
            <li>Alcohol free. One drop lasts ${s.hours} hours on skin</li>
          </ul>
        </div>
      </section>

      <section class="pd-story">
        <p class="pd-label">The story</p>
        <p class="pd-story__t">${words(s.story, 'sw')}</p>
        <figure class="pd-story__img"><img src="${placeSrc}" alt="${esc(placeCap)}" width="2000" height="1125" loading="lazy"><figcaption>${esc(placeCap)}</figcaption></figure>
      </section>

      <section class="pd-notes">
        <div class="pd-notes__head">
          <p class="pd-label">Notes</p>
          <h2 class="pd-h2">How ${esc(s.name)} opens, settles and stays.</h2>
        </div>
        <div class="pd-pyr">
          ${TIER.map(([k, t, sub], i) => `<div class="pd-tier pd-tier--${k}" style="--i:${i}">
            <div class="pd-tier__k"><span>${t}</span><small>${sub}</small></div>
            <div class="pd-tier__n">${s.notes[k].map(n => `<span>${numWrap(esc(n))}</span>`).join('<i aria-hidden="true">·</i>')}</div>
            ${ing[i] ? `<figure class="pd-tier__ing"><img src="${ing[i].src}" alt="" width="500" height="460" loading="lazy"><figcaption>${esc(ing[i].name)}</figcaption></figure>` : ''}
          </div>`).join('')}
        </div>
      </section>

      <section class="pd-facts" aria-label="Facts">
        <div class="pd-fact"><span class="pd-fact__k">Season</span><span class="pd-fact__v">${numWrap(esc(s.season))}</span></div>
        <div class="pd-fact"><span class="pd-fact__k">On skin</span><span class="pd-fact__v"><span class="num">${s.hours}</span><small> hours</small></span></div>
        <div class="pd-fact"><span class="pd-fact__k">Batch</span><span class="pd-fact__v"><span class="num">${esc(s.batch)}</span></span></div>
        <div class="pd-fact"><span class="pd-fact__k">Distilled</span><span class="pd-fact__v">${numWrap(esc(s.distilled))}</span></div>
        <div class="pd-fact pd-fact--io"><span class="pd-fact__k">In the deg, out of the bhapka</span><span class="pd-fact__v">${numWrap(esc(s.input))} <b aria-hidden="true">→</b><span class="sr-only"> becomes </span> ${numWrap(esc(s.output))}</span></div>
      </section>

      <section class="pd-wear">
        <div class="pd-wear__copy">
          <p class="pd-label">How to wear attar</p>
          <h2 class="pd-h2">One drop. Press, don’t rub.</h2>
          <ol class="pd-steps">
            <li><b>01</b><span>Touch the glass dauber to the inside of your wrist. Attar is pure oil, so a single drop is plenty.</span></li>
            <li><b>02</b><span>Press your wrists together and let skin warm it for a minute. Rubbing bruises the top notes.</span></li>
            <li><b>03</b><span>Carry it to the neck and behind the ears. A touch on a cotton collar holds it for days.</span></li>
          </ol>
        </div>
      </section>

      <section class="pd-mood" aria-label="${esc(s.full)} campaign">
        <div class="pd-mood__img"><img src="${s.mood}" alt="" width="2000" height="1125" loading="lazy"></div>
        <p class="pd-mood__cap">${words(s.line, 'mw')}</p>
      </section>

      ${reviewsHTML(s)}

      <section class="pd-pairs">
        <div class="pd-pairs__head"><h2 class="pd-h2 pd-h2--xl">Pairs well with</h2><a class="shp-link link-u" href="#/shop">All six attars</a></div>
        <div class="pd-pairs__grid">${pairs.map(p => I.productCard(p)).join('')}</div>
      </section>

      <div class="pd-sticky" data-sticky aria-hidden="true">
        <img class="pd-sticky__img" src="${s.cut}" alt="" width="40" height="72">
        <div class="pd-sticky__t"><span class="pd-sticky__n">${numWrap(esc(s.name))}</span><span class="pd-sticky__s" data-sticky-size>100 ml</span></div>
        <div class="pd-sticky__sz" role="group" aria-label="Size">
          <button type="button" data-ssize="100" class="is-on" tabindex="-1">100 ml</button><button type="button" data-ssize="12" tabindex="-1">12 ml</button>
        </div>
        <button type="button" class="pd-add pd-add--sm" data-sticky-add tabindex="-1"><span class="pd-add__fill" aria-hidden="true"></span><span class="pd-add__t" data-label>Add to bag</span><span class="pd-add__p" data-sticky-price>${I.money(s.price)}</span></button>
      </div>
    </div>`;
  }

  function reviewsHTML(s){
    const R = (I.reviews && I.reviews[s.slug]) || [];
    const avg = R.length ? R.reduce((a, r) => a + r[2], 0) / R.length : 0;
    const drops = n => `<span class="pd-rev__drops" aria-label="${n} out of 5">${[1,2,3,4,5].map(i => `<i class="${i <= Math.round(n) ? 'is-on' : ''}"></i>`).join('')}</span>`;
    return `<section class="pd-rev" style="--liquid:${s.liquid}">
      <div class="pd-rev__tabs" role="tablist" aria-label="Product details">
        <button type="button" role="tab" class="is-on" aria-selected="true" data-tab="rev">Reviews <i>${R.length}</i></button>
        <button type="button" role="tab" aria-selected="false" data-tab="ship">Delivery and returns</button>
        <button type="button" role="tab" aria-selected="false" data-tab="use">How to wear</button>
      </div>
      <div class="pd-rev__panel" role="tabpanel" data-panel="rev">
        <div class="pd-rev__sum"><p class="pd-rev__avg">${avg.toFixed(1)}</p>${drops(avg)}<p class="pd-rev__n">${R.length} reviews from verified orders</p></div>
        <ul class="pd-rev__list">${R.map(r => `<li class="pd-rev__it">${drops(r[2])}<p class="pd-rev__t">${esc(r[3])}</p><p class="pd-rev__by">${esc(r[0])} · ${esc(r[1])}</p></li>`).join('')}</ul>
      </div>
      <div class="pd-rev__panel" role="tabpanel" data-panel="ship" hidden>
        <ul class="pd-rev__plain"><li>Ships from Kannauj within two working days, in a cedar box tied with red thread.</li><li>Free delivery above ₹5,000, otherwise a flat ₹250 anywhere in India.</li><li>Unopened bottles can be returned within 14 days. Broken in transit? Send a photo and we replace it the same day.</li></ul>
        <a class="link-u pd-rev__more" href="#/faqs">All delivery questions</a>
      </div>
      <div class="pd-rev__panel" role="tabpanel" data-panel="use" hidden>
        <ul class="pd-rev__plain"><li>One drop on the inside of the wrist. Press, do not rub.</li><li>Touch the wrist to the side of your neck, then behind one ear.</li><li>Give it an hour to open. ${esc(s.name)} lasts about ${s.hours} hours on skin.</li></ul>
        <a class="link-u pd-rev__more" href="#/journal/one-drop-three-places">Read: One drop, three places</a>
      </div>
    </section>`;
  }
  function mountProduct(main, params){
    const root = findRoot(main, 'pg-product'); if (!root) return () => {};
    const g = G(); const cleanups = [];
    const ctx = g ? g.context(() => {}, root) : null;
    const on = (el, ev, fn, o) => { if (!el) return; el.addEventListener(ev, fn, o); cleanups.push(() => el.removeEventListener(ev, fn, o)); };
    const s = I.bySlug(params && params.slug);
    if (!s) {
      document.title = 'Not found · youssefparfum';
      if (ctx) ctx.add(() => rise(root.querySelectorAll('.pd-404 > *, .pd-404 > div > *'), { stagger: .08 }));
      return () => ctx && ctx.revert();
    }
    document.title = `${s.full} · youssefparfum`;

    /* --- state --- */
    let size = '100', qty = 1;
    const priceEl = root.querySelector('[data-price]'), priceSub = root.querySelector('[data-price-sub]');
    const addPrice = root.querySelector('[data-add-price]'), qtyEl = root.querySelector('[data-qty]');
    const sticky = root.querySelector('[data-sticky]'), sPrice = root.querySelector('[data-sticky-price]'), sSize = root.querySelector('[data-sticky-size]');
    const unit = () => size === '12' ? s.priceSmall : s.price;
    function paint(anim){
      const p = unit();
      priceEl.textContent = I.money(p);
      priceSub.textContent = size === '12' ? '12 ml travel flask · glass dauber' : '100 ml · in sandalwood oil';
      addPrice.textContent = I.money(p * qty); sPrice.textContent = I.money(p * qty);
      qtyEl.textContent = qty; sSize.textContent = size === '12' ? '12 ml travel' : '100 ml';
      root.querySelectorAll('.pd-opt').forEach(l => { const inp = l.querySelector('input'); inp.checked = inp.value === size; l.classList.toggle('is-on', inp.checked); });
      root.querySelectorAll('[data-ssize]').forEach(b => b.classList.toggle('is-on', b.dataset.ssize === size));
      if (anim && g && !I.reduced) g.fromTo([priceEl, addPrice], { y: 10, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .5, ease: 'expo.out', clearProps: 'all' });
    }
    root.querySelectorAll('.pd-opt input').forEach(inp => on(inp, 'change', () => { size = inp.value; paint(true); }));
    root.querySelectorAll('[data-q]').forEach(b => on(b, 'click', () => { qty = Math.max(1, Math.min(9, qty + Number(b.dataset.q))); paint(false); }));
    root.querySelectorAll('[data-ssize]').forEach(b => on(b, 'click', () => { size = b.dataset.ssize; paint(true); }));
    const addBtn = root.querySelector('[data-add]'), sAdd = root.querySelector('[data-sticky-add]');
    const doAdd = btn => { cartAdd(s.slug, size, qty); pour(btn, 'Added to bag'); };
    on(addBtn, 'click', () => doAdd(addBtn));
    on(sAdd, 'click', () => doAdd(sAdd));

    /* --- gallery: scroll-snap track, drag to scroll (not on the tilt stage), thumbs, arrows --- */
    const track = root.querySelector('[data-track]');
    const slides = Array.from(track.querySelectorAll('.pd-slide'));
    const thumbs = Array.from(root.querySelectorAll('[data-go]'));
    const nEl = root.querySelector('[data-n]');
    let cur = 0;
    const goTo = (i, smooth = true) => { i = Math.max(0, Math.min(slides.length - 1, i)); track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: smooth && !I.reduced ? 'smooth' : 'auto' }); };
    const sync = () => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i === cur) return; cur = i;
      thumbs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); });
      nEl.textContent = `${i + 1} / ${slides.length}`;
    };
    on(track, 'scroll', () => requestAnimationFrame(sync), { passive: true });
    thumbs.forEach(t => on(t, 'click', () => goTo(Number(t.dataset.go))));
    root.querySelectorAll('[data-step]').forEach(b => on(b, 'click', () => goTo(cur + Number(b.dataset.step))));
    on(track, 'keydown', e => { if (e.target !== track) return; if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur - 1); } });
    let dragS = null;
    on(track, 'pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('[data-tilt]')) return;
      dragS = { x: e.clientX, l: track.scrollLeft, moved: false }; track.classList.add('is-grab');
    });
    on(window, 'pointermove', e => {
      if (!dragS) return; const dx = e.clientX - dragS.x; if (Math.abs(dx) > 4) dragS.moved = true;
      track.style.scrollSnapType = 'none'; track.scrollLeft = dragS.l - dx;
    });
    on(window, 'pointerup', e => {
      if (!dragS) return; const dx = e.clientX - dragS.x; const st = dragS; dragS = null; track.classList.remove('is-grab');
      track.style.scrollSnapType = '';
      const w = track.clientWidth; let i = Math.round(st.l / w); if (dx < -60) i++; else if (dx > 60) i--; goTo(i);
    });
    cleanups.push(mountTilt(root.querySelector('[data-tilt]'), s));
    // the bottle photo slide gets the liquid hover too (bottle -> mood)
    if (I.fx.liquid) cleanups.push(I.fx.liquid(root.querySelector('.pd-slide--bottle'), { image: s.bottle, hoverImage: s.mood }));

    /* --- pairs cards --- */
    cleanups.push(attachCards(root.querySelector('.pd-pairs')));

    /* --- wishlist / compare / review tabs --- */
    const wishB = root.querySelector('[data-wish]'), cmpB = root.querySelector('[data-cmp]');
    const syncActs = () => {
      const w = I.wishlist.has(s.slug), c = I.compare.has(s.slug);
      wishB.setAttribute('aria-pressed', w); wishB.classList.toggle('is-on', w); wishB.querySelector('[data-wish-t]').textContent = w ? 'Saved to wishlist' : 'Save to wishlist';
      cmpB.setAttribute('aria-pressed', c); cmpB.classList.toggle('is-on', c); cmpB.querySelector('[data-cmp-t]').textContent = c ? 'In compare' : 'Compare';
    };
    syncActs();
    on(wishB, 'click', () => { const r = I.wishlist.toggle(s.slug); I.toast(r ? `${s.name} saved to your wishlist` : `${s.name} removed from your wishlist`, { color: s.liquid }); });
    on(cmpB, 'click', () => {
      const r = I.compare.toggle(s.slug);
      if (r === 'full') I.toast('Compare holds three attars. Remove one first.');
      else if (r) I.toast(`${s.name} added to compare`, { color: s.liquid });
    });
    cleanups.push(I.on('wish:change', syncActs), I.on('compare:change', syncActs));
    const tabs = Array.from(root.querySelectorAll('[data-tab]')), panels = Array.from(root.querySelectorAll('[data-panel]'));
    tabs.forEach(t => on(t, 'click', () => {
      tabs.forEach(x => { const onn = x === t; x.classList.toggle('is-on', onn); x.setAttribute('aria-selected', onn); });
      panels.forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
      const vis = panels.find(p => !p.hidden);
      if (g && !I.reduced) g.fromTo(vis, { opacity: 0, y: 14, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .55, ease: 'expo.out', clearProps: 'all' });
      refresh();
    }));

    /* --- sticky bar: visible once the main Add button scrolls above the viewport --- */
    let stickyOn = false;
    const setSticky = v => {
      if (v === stickyOn) return; stickyOn = v; sticky.classList.toggle('is-on', v); sticky.setAttribute('aria-hidden', !v);
      sticky.querySelectorAll('button').forEach(b => b.tabIndex = v ? 0 : -1);
    };
    const checkSticky = () => {
      const r = addBtn.getBoundingClientRect(); const pr = root.querySelector('.pd-pairs').getBoundingClientRect();
      setSticky(r.bottom < 0 && pr.top > innerHeight * .55);
    };
    on(window, 'scroll', checkSticky, { passive: true });
    on(window, 'resize', checkSticky);

    /* --- motion --- */
    if (g && ctx) ctx.add(() => {
      rise(root.querySelectorAll('.nw__i'), { y: 80, stagger: .09, dur: 1.15, delay: .1 });
      rise(root.querySelectorAll('.pd-crumbs, .pd-line, .pd-price, .pd-size, .pd-buy, .pd-perks'), { delay: .3, stagger: .07 });
      if (!I.reduced) g.fromTo(root.querySelector('.pd-gal'), { opacity: 0, y: 40, filter: 'blur(14px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', clearProps: 'all' });
      reveal(root, '.pd-label, .pd-story__img, .pd-notes__head, .pd-fact, .pd-wear__img, .pd-wear__copy, .pd-pairs__head, .pd-pairs .pcard');
      const S = ST(); if (!S || I.reduced) return;
      // story words brighten as you read
      g.fromTo(root.querySelectorAll('.sw__i'), { opacity: .16 }, { opacity: 1, stagger: .02, ease: 'none', scrollTrigger: { trigger: root.querySelector('.pd-story__t'), start: 'top 78%', end: 'bottom 45%', scrub: true } });
      // pyramid tiers pour in from the base up
      const tiers = Array.from(root.querySelectorAll('.pd-tier')).reverse();
      g.fromTo(tiers, { clipPath: 'inset(0 0 100% 0)', y: 30 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 1.2, ease: 'expo.out', stagger: .14, scrollTrigger: { trigger: root.querySelector('.pd-pyr'), start: 'top 78%', once: true }, clearProps: 'clipPath,transform' });
      root.querySelectorAll('.pd-tier__ing img').forEach((im, i) => g.fromTo(im, { y: 26, rotate: i % 2 ? 9 : -9 }, { y: -26, rotate: i % 2 ? -5 : 5, ease: 'none', scrollTrigger: { trigger: im.closest('.pd-tier'), start: 'top bottom', end: 'bottom top', scrub: true } }));
      // full-bleed mood parallax + caption
      const mood = root.querySelector('.pd-mood');
      g.fromTo(mood.querySelector('img'), { yPercent: -12 }, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: mood, start: 'top bottom', end: 'bottom top', scrub: true } });
      g.fromTo(mood.querySelectorAll('.mw__i'), { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: .05, scrollTrigger: { trigger: mood, start: 'top 60%', once: true } });
      g.fromTo(root.querySelector('.pd-story__img img'), { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: root.querySelector('.pd-story__img'), start: 'top bottom', end: 'bottom 40%', scrub: true } });
      g.fromTo(root.querySelector('.pd-wear__img img'), { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: root.querySelector('.pd-wear'), start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    paint(false);
    requestAnimationFrame(() => { refresh(); checkSticky(); });
    return () => { cleanups.forEach(f => { try { f(); } catch (_) {} }); if (ctx) ctx.revert(); };
  }

  /* =====================================================================
     6. register
     ===================================================================== */
  I.registerPage('shop', { title: 'Shop all attars · youssefparfum', render: () => shopHTML({}), mount: main => mountShop(main, {}) });
  I.registerPage('category', {
    title: p => (FAMILIES.includes(p && p.family) ? p.family + ' attars' : 'Shop') + ' · youssefparfum',
    render: p => FAMILIES.includes(p && p.family) ? shopHTML(p) : I.pages.notfound.render(),
    mount: (main, p) => FAMILIES.includes(p && p.family) ? mountShop(main, p) : (I.pages.notfound.mount ? I.pages.notfound.mount(main) : null)
  });
  I.registerPage('product', {
    title: 'Attar · youssefparfum',
    render: params => productHTML(params || {}),
    mount: (root, params) => mountProduct(root, params || {})
  });
})();
