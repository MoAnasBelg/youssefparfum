/* ITTAR · HERO (owned by HERO agent)
   Mitti on cracked red earth, seen through a rain-streaked window.
   Raw WebGL2 "rain on glass" (own take on the Heartfelt / BigWings approach):
   static beads + two sliding-drop layers refract a sharp photo, wet glass shows a blurred photo.
   Signature: the cursor / finger wipes the glass clean; it fogs and re-rains in ~5 s.
   Holding still makes new drops gather under the cursor. */
(function(){
  const IMG = ITTAR.asset('assets/img/mood-mitti.webp');
  const IW = 2400, IH = 1350;
  /* first frame of the live glass (same drops, centred, settled), shown until the visitor's first input */
  const POSTER_L = ITTAR.asset('assets/img/hero-poster-landscape.webp'), POSTER_P = ITTAR.asset('assets/img/hero-poster-portrait.webp');

  /* deterministic pseudo random for the CSS still-drops fallback */
  function rng(seed){ return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function stillDrops(){
    const r = rng(117), out = [];
    for (let i = 0; i < 70; i++){
      const big = r() < .18, s = big ? 10 + r() * 16 : 3 + r() * 7;
      out.push(`<i style="left:${(r()*100).toFixed(2)}%;top:${(r()*100).toFixed(2)}%;width:${s.toFixed(1)}px;height:${(s*(big?1.18:1.05)).toFixed(1)}px"></i>`);
    }
    for (let i = 0; i < 7; i++){
      const x = (8 + r() * 86).toFixed(2), t = (r() * 50).toFixed(2), h = (18 + r() * 34).toFixed(1);
      out.push(`<b style="left:${x}%;top:${t}%;height:${h}%"></b>`);
    }
    return out.join('');
  }

  const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

  const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 outColor;
uniform sampler2D uSharp, uBlur, uWipe;
uniform vec2 uRes;          // px
uniform vec4 uMap;          // screen uv -> image uv: scale.xy, offset.zw
uniform float uTime, uIntro, uScroll, uStill, uDrop;
uniform vec2 uMouse;        // screen uv (y up)
#define S(a,b,t) smoothstep(a,b,t)

vec3 N13(float p){
  vec3 p3 = fract(vec3(p) * vec3(.1031,.11369,.13787));
  p3 += dot(p3, p3.yzx + 19.19);
  return fract(vec3((p3.x+p3.y)*p3.z, (p3.x+p3.z)*p3.y, (p3.y+p3.z)*p3.x));
}
float N(float t){ return fract(sin(t*12345.564)*7658.76); }
float Saw(float b, float t){ return S(0., b, t) * S(1., b, t); }
float hash21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  float a = hash21(i), b = hash21(i+vec2(1,0)), c = hash21(i+vec2(0,1)), d = hash21(i+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }

/* sliding drops with trails */
vec2 DropLayer(vec2 uv, float t){
  vec2 UV = uv;
  uv.y += t * .75;
  vec2 a = vec2(6., 1.);
  vec2 grid = a * 2.;
  vec2 id = floor(uv * grid);
  uv.y += N(id.x);
  id = floor(uv * grid);
  vec3 n = N13(id.x * 35.2 + id.y * 2376.1);
  vec2 st = fract(uv * grid) - vec2(.5, 0.);
  float x = n.x - .5;
  float y = UV.y * 20.;
  float wiggle = sin(y + sin(y));
  x += wiggle * (.5 - abs(x)) * (n.z - .5);
  x *= .7;
  float ti = fract(t + n.z);
  y = (Saw(.85, ti) - .5) * .9 + .5;
  vec2 p = vec2(x, y);
  float d = length((st - p) * a.yx);
  float mainDrop = S(.4, 0., d);
  float r = sqrt(S(1., y, st.y));
  float cd = abs(st.x - x);
  float trail = S(.23 * r, .15 * r * r, cd);
  float trailFront = S(-.02, .02, st.y - y);
  trail *= trailFront * r * r;
  y = UV.y;
  y = fract(y * 10.) + (st.y - .5);
  float dd = length(st - vec2(x, y));
  float droplets = S(.3, 0., dd);
  float m = mainDrop + droplets * r * trailFront;
  return vec2(m, trail);
}

/* beads sitting on the glass */
float StaticDrops(vec2 uv, float t, float dens){
  uv *= dens;
  vec2 id = floor(uv);
  uv = fract(uv) - .5;
  vec3 n = N13(id.x * 107.45 + id.y * 3543.654);
  vec2 p = (n.xy - .5) * .7;
  float d = length(uv - p);
  float fade = Saw(.025, fract(t + n.z));
  return S(.3, 0., d) * fract(n.z * 10.) * fade;
}

vec2 Drops(vec2 uv, float t, float l0, float l1, float l2, float gather){
  float s = StaticDrops(uv, t, 40.) * l0;
  s += StaticDrops(uv + 3.7, t * 1.3, 16.) * gather * 2.6;
  s += StaticDrops(uv + 7.1, t * 1.1, 28.) * gather * 1.6;   /* bigger beads gather under a still cursor */
  s += StaticDrops(uv - 1.9, t * .9, 64.) * (l0 * .5 + gather);
  vec2 m1 = DropLayer(uv, t) * l1;
  vec2 m2 = DropLayer(uv * 1.85, t) * l2;
  float c = s + m1.x + m2.x;
  c = S(.3, 1., c);
  return vec2(c, max(m1.y * l0, m2.y * l1));
}

void main(){
  vec2 frag = vUv * uRes;
  float aspect = uRes.x / uRes.y;
  vec2 uv = (vUv - .5) * vec2(aspect, 1.) * uDrop;
  float T = uTime;
  float t = T * .2;

  /* wipe mask: soft, with a noisy edge as it fogs back over */
  vec2 wuv = vec2(vUv.x, 1. - vUv.y);
  float w = texture(uWipe, wuv).r;
  float fogN = vnoise(vUv * vec2(aspect, 1.) * 9.) * .55 + vnoise(vUv * vec2(aspect,1.) * 31.) * .25;
  float clear = S(.085 + fogN * .32, .30 + fogN * .34, w);
  /* water bead ridge left along the edge of the wipe */
  vec2 px = 1.5 / vec2(textureSize(uWipe, 0));
  float wx = texture(uWipe, wuv + vec2(px.x, 0.)).r - texture(uWipe, wuv - vec2(px.x, 0.)).r;
  float wy = texture(uWipe, wuv + vec2(0., px.y)).r - texture(uWipe, wuv - vec2(0., px.y)).r;
  vec2 ridge = vec2(wx, wy) * S(.05, .35, w) * S(.95, .45, w);

  /* gathering beads near a still cursor */
  vec2 md = (vUv - uMouse) * vec2(aspect, 1.);
  float gather = uStill * S(.30, .02, length(md)) * (1. - clear);

  float rain = .82;
  float l0 = S(-.5, 1., rain) * 2.;
  float l1 = S(.25, .75, rain);
  float l2 = S(.0, .5, rain);
  float keep = 1. - clear;
  vec2 c = Drops(uv, t, l0 * keep, l1 * keep, l2 * keep, gather);
  vec2 e = vec2(.0012, 0.);
  float cx = Drops(uv + e, t, l0 * keep, l1 * keep, l2 * keep, gather).x;
  float cy = Drops(uv + e.yx, t, l0 * keep, l1 * keep, l2 * keep, gather).x;
  vec2 n = vec2(cx - c.x, cy - c.x);

  /* photo uv (object-position + push + parallax done in JS) */
  vec2 iuv = vec2(vUv.x, 1. - vUv.y) * uMap.xy + uMap.zw;
  vec2 refr = vec2(n.x, -n.y) + ridge * .022;
  vec2 suv = iuv + refr * uMap.xy;

  /* wet glass = blurred photo, inside drops = sharp (flipped, magnified by the refraction) */
  float inDrop = S(.1, .2, c.x);
  float trail = clamp(c.y, 0., 1.);
  float wet = (1. - inDrop) * (1. - clear) * (1. - trail * .55);
  wet = max(wet, uScroll);
  vec3 sharp = texture(uSharp, suv).rgb;
  vec3 blur  = texture(uBlur, iuv + refr * uMap.xy * .6).rgb;
  vec3 col = mix(sharp, blur, wet * .86);

  /* condensation: the wet glass catches a little cool light */
  float fog = wet * (.07 + .05 * vUv.y);
  col = mix(col, vec3(.70, .72, .74) * dot(col, vec3(.3,.5,.2)) + .05, fog);
  /* drop highlights and dark rims so beads read as water */
  float rim = S(.0, .5, c.x) * S(1., .55, c.x);
  col *= 1. - rim * .18;
  col += S(.82, 1., c.x) * S(.02, -.01, n.y) * .06;
  /* wiped glass is warmer and clearer */
  col = mix(col, col * vec3(1.06, 1.0, .93) * 1.04, clear * .9);
  /* intro: from dark to light; scroll: fog over */
  col *= mix(.0, 1., S(0., 1., uIntro));
  col = mix(col, col * .62 + vec3(.04, .035, .03), uScroll * .7);
  /* vignette for the type */
  vec2 q = vUv - .5;
  col *= 1. - dot(q, q) * .38;
  outColor = vec4(col, 1.);
}`;

  function compile(gl, type, src){
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); gl.deleteShader(s); throw new Error(log); }
    return s;
  }

  /* object-position: place image point (fx,fy) at screen point (ax,ay), clamped to cover */
  function layout(W, H){
    const phone = W / H < 1.05;
    return phone ? { fx: .485, fy: .40, ax: .5, ay: .38 } : { fx: .45, fy: .45, ax: W / H > 1.5 ? .38 : .34, ay: .45 };
  }
  function coverMap(W, H, zoom, px, py){
    const L = layout(W, H);
    const s = Math.max(W / IW, H / IH) * zoom;
    const dw = IW * s, dh = IH * s;
    let left = L.ax * W - L.fx * dw + px * W, top = L.ay * H - L.fy * dh + py * H;
    left = Math.min(0, Math.max(W - dw, left)); top = Math.min(0, Math.max(H - dh, top));
    return { sx: W / dw, sy: H / dh, ox: -left / dw, oy: -top / dh, left, top, dw, dh };
  }

  /* ---------- rain on glass sound (WebAudio, no files) ---------- */
  function makeRain(){
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const ac = new AC();
    const len = ac.sampleRate * 3, buf = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++){ const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++){ const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0526; d[i] = (b0 + b1 + b2 + w * .1848) * .18; } }
    const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    /* steady hiss of rain on the pane */
    const hiss = ac.createBufferSource(); hiss.buffer = buf; hiss.loop = true;
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    const hg = ac.createGain(); hg.gain.value = .32;
    hiss.connect(hp).connect(lp).connect(hg).connect(master);
    /* low body of the storm behind the glass */
    const body = ac.createBufferSource(); body.buffer = buf; body.loop = true; body.playbackRate.value = .5;
    const blp = ac.createBiquadFilter(); blp.type = 'lowpass'; blp.frequency.value = 320;
    const bg = ac.createGain(); bg.gain.value = .5;
    body.connect(blp).connect(bg).connect(master);
    /* slow swell */
    const lfo = ac.createOscillator(); lfo.frequency.value = .09; const lfoG = ac.createGain(); lfoG.gain.value = .08;
    lfo.connect(lfoG).connect(hg.gain);
    hiss.start(); body.start(); lfo.start();
    /* individual drops ticking on glass */
    let timer = 0;
    function tick(){
      const now = ac.currentTime;
      for (let i = 0; i < 6; i++){
        const at = now + Math.random() * .12;
        const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = .8 + Math.random() * .8;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 4200; bp.Q.value = 6 + Math.random() * 10;
        const g = ac.createGain(); const peak = .05 + Math.random() * .22;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .002); g.gain.exponentialRampToValueAtTime(.0001, at + .03 + Math.random() * .05);
        src.connect(bp).connect(g).connect(master); src.start(at, Math.random() * 2.5, .1);
      }
      timer = setTimeout(tick, 70 + Math.random() * 60);
    }
    tick();
    return {
      on(){ ac.resume(); master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(.75, ac.currentTime, .35); },
      off(){ master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, .2); },
      destroy(){ clearTimeout(timer); try { ac.close(); } catch(e){} }
    };
  }

  ITTAR.registerHomeSection('hero', {
    render(){
      const m = ITTAR.bySlug('mitti') || { price: 4800 };
      const word = 'Mitti'.split('').map(ch => `<span class="s-hero__ch"><span>${ch}</span></span>`).join('');
      return `<section class="s-hero" aria-label="Ittar Mitti, first rain bottled">
  <div class="s-hero__stage">
    <img class="s-hero__img" src="${IMG}" alt="The Ittar Mitti bottle standing on cracked red earth in the first monsoon rain" width="${IW}" height="${IH}" fetchpriority="${ITTAR.reduced ? 'high' : 'low'}" decoding="async">
    <div class="s-hero__still" aria-hidden="true">${stillDrops()}</div>
    ${ITTAR.reduced ? '' : `<picture class="s-hero__poster" aria-hidden="true"><source media="(max-aspect-ratio: 1/1)" srcset="${POSTER_P}" width="780" height="1688"><img src="${POSTER_L}" alt="" width="2160" height="1350" fetchpriority="high" decoding="async"></picture>`}
    <canvas class="s-hero__gl" aria-hidden="true"></canvas>
    <div class="s-hero__shade" aria-hidden="true"></div>
  </div>
  <div class="s-hero__copy">
    <p class="s-hero__kicker"><span>First rain,</span> <span>bottled.</span></p>
    <p class="s-hero__line">Distilled from baked Kannauj clay into sandalwood oil. 100&nbsp;ml, ${ITTAR.money(m.price)}.</p>
    <div class="s-hero__actions">
      <a class="btn btn--light s-hero__buy" href="#/attar/mitti">Shop Mitti</a>
      <a class="s-hero__all link-u" href="#/shop">All six attars</a>
    </div>
  </div>
  <h1 class="s-hero__title display" aria-label="Mitti">${word}</h1>
  <div class="s-hero__foot">
    <span class="s-hero__label">Kannauj · Batch M-117</span>
    <button class="s-hero__sound" type="button" aria-pressed="false"><i aria-hidden="true"><b></b><b></b><b></b><b></b></i><span>Sound</span></button>
    <span class="s-hero__hint" aria-hidden="true"><span>${ITTAR.touch ? 'Drag a finger to wipe the glass' : 'Move to wipe the glass'}</span></span>
  </div>
</section>`;
    },

    mount(el){
      const reduced = !!ITTAR.reduced;
      const canvas = el.querySelector('.s-hero__gl');
      const img = el.querySelector('.s-hero__img');
      const title = el.querySelector('.s-hero__title');
      const hint = el.querySelector('.s-hero__hint');
      const soundBtn = el.querySelector('.s-hero__sound');
      const kill = [];
      let raf = 0, alive = true, visible = true, pageVisible = !document.hidden;

      const setObjPos = () => {
        const W = el.clientWidth, H = el.clientHeight; if (!W || !H) return;
        const m = coverMap(W, H, 1, 0, 0);
        const xr = W - m.dw ? m.left / (W - m.dw) : .5, yr = H - m.dh ? m.top / (H - m.dh) : .5;
        img.style.objectPosition = `${(xr * 100).toFixed(1)}% ${(yr * 100).toFixed(1)}%`;
      };
      setObjPos();

      /* ---------- sound toggle ---------- */
      let rain = null, soundOn = false;
      const onSound = () => {
        soundOn = !soundOn;
        if (soundOn && !rain) rain = makeRain();
        if (rain) soundOn ? rain.on() : rain.off();
        soundBtn.setAttribute('aria-pressed', String(soundOn));
        el.classList.toggle('is-sound', soundOn);
      };
      soundBtn.addEventListener('click', onSound);
      kill.push(() => { soundBtn.removeEventListener('click', onSound); if (rain) rain.destroy(); });

      /* ---------- entrance + scroll hand-over (GSAP) ---------- */
      const state = { scroll: 0 };
      const ctx = gsap.context(() => {
        const chars = el.querySelectorAll('.s-hero__ch > span');
        const copyBits = el.querySelectorAll('.s-hero__kicker span, .s-hero__line, .s-hero__actions > *, .s-hero__foot > *');
        if (reduced){ gsap.set([chars, copyBits], { clearProps: 'all' }); el.classList.add('is-in'); return; }
        const tl = gsap.timeline({ delay: .25, onComplete: () => el.classList.add('is-in') });
        tl.fromTo(chars, { yPercent: 70, scaleY: 1.35, filter: 'blur(18px)', opacity: 0 },
          { yPercent: 0, scaleY: 1, filter: 'blur(0px)', opacity: 1, duration: 1.6, ease: 'expo.out', stagger: .085 }, .35)
          .fromTo(copyBits, { y: 28, filter: 'blur(10px)', opacity: 0 },
          { y: 0, filter: 'blur(0px)', opacity: 1, duration: .9, ease: 'expo.out', stagger: .07 }, .9);
        if (window.ScrollTrigger){
          gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
            .to(title, { yPercent: -38, opacity: 0, filter: 'blur(8px)', ease: 'none' }, 0)
            .to(el.querySelector('.s-hero__copy'), { y: -90, opacity: 0, ease: 'none' }, 0)
            .to(el.querySelector('.s-hero__foot'), { opacity: 0, ease: 'none', duration: .4 }, 0)
            .to(el.querySelector('.s-hero__stage'), { yPercent: 18, ease: 'none' }, 0)
            .to(state, { scroll: 1, ease: 'none' }, 0);
        }
      }, el);
      kill.push(() => ctx.revert());

      /* ---------- WebGL rain on glass ----------
         Speed: the live glass starts on the visitor's first real input (pointer move, touch, wheel, key).
         Until then .s-hero__poster shows a still of its first frame, fading up from black like the shader intro.
         Reduced motion keeps the original CSS still-drops version. */
      const fullKill = () => { alive = false; if (raf) cancelAnimationFrame(raf); kill.forEach(k => { try { k(); } catch(e){} }); };
      let glKill = null;
      function initGL(fromPoster){
      let gl = null;
      try { if (!reduced) gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch(e){ gl = null; }
      if (!gl){
        el.classList.add('is-still'); el.classList.remove('is-poster');
        return null;
      }

      let prog;
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      } catch(err){
        console.warn('[hero] shader fallback', err);
        el.classList.add('is-still'); el.classList.remove('is-poster');
        return null;
      }
      gl.useProgram(prog);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      const U = {}; ['uSharp','uBlur','uWipe','uRes','uMap','uTime','uIntro','uScroll','uStill','uDrop','uMouse'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
      gl.uniform1i(U.uSharp, 0); gl.uniform1i(U.uBlur, 1); gl.uniform1i(U.uWipe, 2);

      function mkTex(unit, src, mip){
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
        if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D); }
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([28, 22, 18, 255]));
        return t;
      }
      const texSharp = mkTex(0, null, false), texBlur = mkTex(1, null, false);

      /* wipe mask: small float grid on the CPU. Strokes overdrive past 1 (glass stays clear ~1 s),
         then fog creeps back linearly; full re-fog in ~5 s. Uploaded as one 8-bit channel. */
      const GW = 200, GH = 125, grid = new Float32Array(GW * GH), bytes = new Uint8Array(GW * GH);
      const texWipe = mkTex(2, null, false);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GW, GH, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
      let wipeLive = false;

      let ready = false;
      const loadPhoto = () => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texSharp);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D);
        /* properly blurred copy for the wet glass */
        const bc = document.createElement('canvas'); bc.width = 960; bc.height = 540;
        const bx = bc.getContext('2d');
        bx.filter = 'blur(6px) saturate(.95)'; bx.drawImage(img, -30, -17, 1020, 574);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texBlur);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bc);
        ready = true; el.classList.add('is-gl');
        /* coming from the poster the glass is already faded up, so skip the shader's fade from black */
        introStart = performance.now() - (fromPoster ? 1600 : 0);
        if (fromPoster) setTimeout(() => { if (alive) el.classList.remove('is-poster'); }, 1000);
      };
      let introStart = 0;
      if (img.complete && img.naturalWidth) loadPhoto(); else img.addEventListener('load', loadPhoto, { once: true });

      /* sizing */
      /* the glass is mostly soft focus, so 1.5x is visually identical to 2x and ~45% fewer pixels */
      let dprMax = Math.min(window.devicePixelRatio || 1, 1.5), quality = 1, W = 1, H = 1;
      const resize = () => {
        W = el.clientWidth; H = el.clientHeight; setObjPos();
        const d = dprMax * quality;
        canvas.width = Math.max(1, Math.round(W * d)); canvas.height = Math.max(1, Math.round(H * d));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      resize();
      const ro = new ResizeObserver(resize); ro.observe(el); kill.push(() => ro.disconnect());

      /* pointer: wipe + parallax + stillness */
      const P = { x: .5, y: .5, tx: .5, ty: .5, last: null, moved: 0, inside: false, interacted: false };
      let still = 0;
      /* stamp a soft round "palm" into the grid along the segment (coords in css px) */
      const stamp = (cx, cy, R) => {
        const rx = R / W * GW, ry = R / H * GH, gx = cx / W * GW, gy = cy / H * GH;
        const x0 = Math.max(0, Math.floor(gx - rx)), x1 = Math.min(GW - 1, Math.ceil(gx + rx));
        const y0 = Math.max(0, Math.floor(gy - ry)), y1 = Math.min(GH - 1, Math.ceil(gy + ry));
        for (let y = y0; y <= y1; y++){ const dy = (y + .5 - gy) / ry; const row = y * GW;
          for (let x = x0; x <= x1; x++){ const dx = (x + .5 - gx) / rx; const d2 = dx * dx + dy * dy; if (d2 >= 1) continue;
            const f = (1 - d2); const v = f * f * 1.3; const i = row + x; if (grid[i] < v) grid[i] = Math.min(1.3, grid[i] * .25 + v); } }
      };
      const brush = (x0, y0, x1, y1, R) => {
        const dist = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.ceil(dist / (R * .3)));
        for (let i = 0; i <= steps; i++) stamp(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, R);
        wipeLive = true;
      };
      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) { P.last = null; return; }
        P.tx = x; P.ty = y; P.inside = true;
        const bx = x * r.width, by = y * r.height;
        const rad = r.width < 700 ? Math.max(70, r.width * .2) : Math.max(80, Math.min(150, r.height * .135));
        if (P.last) brush(P.last[0], P.last[1], bx, by, rad); else brush(bx, by, bx, by, rad);
        P.last = [bx, by]; P.moved = performance.now(); still = Math.max(0, still - .25);
        if (!P.interacted){ P.interacted = true; el.classList.add('is-wiped'); }
      };
      const onLeave = () => { P.last = null; P.inside = false; };
      el.addEventListener('pointermove', onMove, { passive: true });
      el.addEventListener('pointerdown', onMove, { passive: true });
      el.addEventListener('pointerleave', onLeave);
      el.addEventListener('pointerup', () => { if (ITTAR.touch) P.last = null; });
      kill.push(() => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onMove); el.removeEventListener('pointerleave', onLeave); });

      /* visibility */
      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }, { threshold: 0 });
      io.observe(el); kill.push(() => io.disconnect());
      const onVis = () => { pageVisible = !document.hidden; if (pageVisible) loop(); };
      document.addEventListener('visibilitychange', onVis); kill.push(() => document.removeEventListener('visibilitychange', onVis));

      /* render loop */
      const t0 = performance.now(); let prevNow = t0, lastT = t0, frames = 0, slowAcc = 0, judged = false;
      function frame(now){
        raf = 0;
        if (!alive || !visible || !pageVisible) return;
        const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
        const time = (now - t0) / 1000;
        const intro = ready ? Math.min(1, (now - introStart) / 1600) : 0;
        /* adaptive resolution: if the first ~90 frames are slow, render fewer pixels */
        const rawDt = (now - prevNow) / 1000; prevNow = now;
        if (!judged && ready && intro >= 1 && rawDt < .1){ frames++; slowAcc += rawDt;
          if (frames === 120){ judged = true; const avg = slowAcc / 120; if (avg > .024){ quality = avg > .034 ? .62 : .8; resize(); } } }

        /* fog creeps back: decay the wipe mask (~5 s to fully re-fog) */
        if (wipeLive){
          const dec = Math.min(.25, rawDt) / 4.8; let any = false;
          for (let i = 0; i < grid.length; i++){ let v = grid[i]; if (v > 0){ v -= dec; if (v < 0) v = 0; else any = true; grid[i] = v; } bytes[i] = v >= 1 ? 255 : v * 255; }
          gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texWipe);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RED, gl.UNSIGNED_BYTE, bytes);
          wipeLive = any;
        }

        /* stillness: drops gather under a resting cursor */
        const idle = P.inside && (now - P.moved) > 350;
        still += ((idle ? 1 : 0) - still) * Math.min(1, dt * (idle ? .9 : 4));

        P.x += (P.tx - P.x) * Math.min(1, dt * 3); P.y += (P.ty - P.y) * Math.min(1, dt * 3);
        const push = reduced ? 0 : Math.min(1, time / 20); const ease = 1 - Math.pow(1 - push, 2);
        const zoom = 1.045 + .06 * ease + state.scroll * .05;
        const m = coverMap(W, H, zoom, (P.x - .5) * -.018, (P.y - .5) * -.014);

        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform4f(U.uMap, m.sx, m.sy, m.ox, m.oy);
        gl.uniform1f(U.uTime, time + 40.);
        gl.uniform1f(U.uIntro, intro);
        gl.uniform1f(U.uScroll, state.scroll);
        gl.uniform1f(U.uStill, still);
        gl.uniform1f(U.uDrop, W / H < 1.05 ? 1.25 : 1.0);
        gl.uniform2f(U.uMouse, P.x, 1 - P.y);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        loop();
      }
      function loop(){ if (!raf && alive && visible && pageVisible) raf = requestAnimationFrame(frame); }
      loop();

      const onLost = (e) => { e.preventDefault(); alive = false; el.classList.remove('is-gl'); el.classList.add('is-still'); };
      canvas.addEventListener('webglcontextlost', onLost);

      return () => {
        canvas.removeEventListener('webglcontextlost', onLost);
        try { gl.deleteTexture(texSharp); gl.deleteTexture(texBlur); gl.deleteTexture(texWipe); gl.deleteBuffer(vb); gl.deleteProgram(prog); } catch(e){}
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
      };
      }

      if (reduced){ el.classList.add('is-still'); return fullKill; }
      el.classList.add('is-poster');
      const GO_EVENTS = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown'], goOpts = { passive: true, capture: true };
      const unGo = () => GO_EVENTS.forEach(e => removeEventListener(e, go, goOpts));
      function go(){ unGo(); if (!alive || glKill) return; glKill = initGL(true) || (() => {}); }
      GO_EVENTS.forEach(e => addEventListener(e, go, goOpts));
      kill.push(unGo);
      return () => { fullKill(); if (glKill) glKill(); };
    }
  });
})();
