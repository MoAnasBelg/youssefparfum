/* account pages: owned by the account agent.
   Routes: #/account (gate or dashboard) · #/account/orders · #/login · #/register · #/forgot-password
   Demo only: nothing leaves the browser, passwords are never stored. */
(function(){
  const I = window.ITTAR;
  const esc = s => I.esc(s);
  const G = () => (window.gsap && !I.reduced) ? window.gsap : null;
  const toast = (m, o) => { if (I.toast) I.toast(m, o); };
  const firstName = u => (u && u.name ? String(u.name).trim().split(/\s+/)[0] : 'there');
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(e){ return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };

  /* ===================================================================
     validation helpers
     =================================================================== */
  const V = {
    email(v){ v = v.trim(); if (!v) return 'Add your email.'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'That email does not look right.'; return ''; },
    name(v){ return v.trim().length < 2 ? 'Add your name.' : ''; },
    phone(v){ v = v.replace(/[\s-]/g, ''); if (!v) return ''; return /^(\+?91)?[6-9]\d{9}$/.test(v) ? '' : 'Use a 10 digit Indian mobile number.'; },
    pin(v){ return /^\d{6}$/.test(v.trim()) ? '' : 'A PIN code has 6 digits.'; },
    req(v, msg){ return v.trim() ? '' : msg; }
  };
  function setErr(input, msg){
    const f = input.closest('.ui-field'); if (!f) return !msg;
    const e = f.querySelector('.ui-err');
    f.classList.toggle('is-err', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (e){ e.textContent = msg || ''; if (e.id) input.setAttribute('aria-describedby', e.id); }
    return !msg;
  }
  /* live re-check once a field has been touched */
  function live(form, rules){
    const onIn = e => { const r = rules[e.target.name]; if (r && e.target.dataset.touched) setErr(e.target, r(e.target.value)); };
    const onBlur = e => { const r = rules[e.target.name]; if (r && e.target.value){ e.target.dataset.touched = '1'; setErr(e.target, r(e.target.value)); } };
    form.addEventListener('input', onIn); form.addEventListener('focusout', onBlur);
    return () => { form.removeEventListener('input', onIn); form.removeEventListener('focusout', onBlur); };
  }
  function checkAll(form, rules){
    let first = null;
    Object.keys(rules).forEach(n => { const inp = form.elements[n]; if (!inp) return; inp.dataset.touched = '1'; const ok = setErr(inp, rules[n](inp.type === 'checkbox' ? inp.checked : inp.value)); if (!ok && !first) first = inp; });
    if (first){ first.focus(); const g = G(); const f = first.closest('.ui-field') || first.closest('.ui-check'); if (g && f) g.fromTo(f, { x: -6 }, { x: 0, duration: .5, ease: 'elastic.out(1,.35)' }); }
    return !first;
  }

  /* ===================================================================
     form markup
     =================================================================== */
  const field = (id, label, input, hint) => `<div class="ui-field"><label for="${id}">${label}${hint ? ` <small>${hint}</small>` : ''}</label>${input}<p class="ui-err" id="${id}-e" aria-live="polite"></p></div>`;
  const pwInput = (id, name, auto, ph) => `<div class="acc-pw"><input class="ui-input" id="${id}" name="${name}" type="password" autocomplete="${auto}" placeholder="${ph}" spellcheck="false"><button type="button" class="acc-pw__t" data-pw aria-controls="${id}" aria-pressed="false">Show</button></div>`;
  const flask = () => `<div class="acc-str" data-str aria-live="polite">
      <svg class="acc-str__flask" viewBox="0 0 30 42" aria-hidden="true">
        <defs><clipPath id="acc-flask-clip"><path d="M11 2h8v11l8.6 17.4A6 6 0 0 1 22.2 39H7.8a6 6 0 0 1-5.4-8.6L11 13z"/></clipPath></defs>
        <g clip-path="url(#acc-flask-clip)"><rect x="0" y="0" width="30" height="42" fill="rgba(18,13,10,.06)"/><path class="acc-str__liq" d="M-4 6 Q 3.5 3 11 6 T 26 6 T 41 6 V 50 H -4 Z" transform="translate(0,40)"/></g>
        <path d="M11 2h8v11l8.6 17.4A6 6 0 0 1 22.2 39H7.8a6 6 0 0 1-5.4-8.6L11 13z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.5 2h11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
      </svg>
      <p class="acc-str__t"><b data-str-t>Use 8 or more characters</b><span data-str-s>Mix in a number and a capital to make it stronger.</span></p>
    </div>`;

  function loginForm(p, opts = {}){
    const remembered = load('ittar.remember', '');
    return `<form class="ui-form acc-form" data-login novalidate>
      ${opts.title !== false ? `<h2 class="acc-form__h">${opts.title || 'Log in'}</h2>` : ''}
      ${field(p + '-email', 'Email', `<input class="ui-input" id="${p}-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" value="${esc(remembered)}">`)}
      ${field(p + '-pw', 'Password', pwInput(p + '-pw', 'password', 'current-password', 'Your password'))}
      <div class="acc-form__row"><label class="ui-check"><input type="checkbox" name="remember"${remembered ? ' checked' : ''}><span>Remember me</span></label><a class="link-u acc-form__fg" href="#/forgot-password">Forgot password?</a></div>
      <button class="ui-btn ui-btn--block" type="submit">Log in</button>
      ${opts.foot !== false ? `<p class="acc-form__alt">New to youssefparfum? <a class="link-u" href="#/register">Create an account</a></p>` : ''}
    </form>`;
  }
  function registerForm(p, opts = {}){
    return `<form class="ui-form acc-form" data-register novalidate>
      ${opts.title !== false ? `<h2 class="acc-form__h">${opts.title || 'Create an account'}</h2>` : ''}
      ${field(p + '-name', 'Full name', `<input class="ui-input" id="${p}-name" name="name" type="text" autocomplete="name" placeholder="Your name">`)}
      ${field(p + '-email', 'Email', `<input class="ui-input" id="${p}-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com">`)}
      ${field(p + '-phone', 'Mobile', `<input class="ui-input" id="${p}-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="98200 41126">`, 'optional, for delivery updates')}
      ${field(p + '-pw', 'Password', pwInput(p + '-pw', 'password', 'new-password', 'At least 8 characters') + flask())}
      <label class="ui-check"><input type="checkbox" name="terms"><span>I agree to the <a class="link-u" href="#/privacy">privacy policy</a> and terms of sale.</span></label>
      <p class="ui-err acc-terms-err" aria-live="polite"></p>
      <label class="ui-check"><input type="checkbox" name="news" checked><span>Send me one short note when a batch comes off the deg.</span></label>
      <button class="ui-btn ui-btn--block ui-btn--clay" type="submit">Create account</button>
      ${opts.foot !== false ? `<p class="acc-form__alt">Already have an account? <a class="link-u" href="#/login">Log in</a></p>` : ''}
    </form>`;
  }

  /* show / hide password */
  function bindPw(root){
    const fn = e => { const b = e.target.closest('[data-pw]'); if (!b) return; const inp = root.querySelector('#' + b.getAttribute('aria-controls')); if (!inp) return;
      const show = inp.type === 'password'; inp.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', String(show)); inp.focus(); };
    root.addEventListener('click', fn); return () => root.removeEventListener('click', fn);
  }
  function score(pw){
    if (!pw) return 0;
    let s = 0; if (pw.length >= 8) s++; if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++; if (pw.length >= 12) s++;
    if (pw.length < 8) s = Math.min(s, 1);
    return Math.max(1, Math.min(4, s));
  }
  const STR = [['Use 8 or more characters', 'Mix in a number and a capital to make it stronger.', '#6F655D'],
    ['Too short', 'Keep going: 8 characters is the minimum.', '#C0502E'], ['Weak', 'Add a number or a capital letter.', '#C9822F'],
    ['Fair', 'Add a symbol, or make it longer.', '#C9A13A'], ['Strong', 'That will hold.', '#2F5A3C']];
  function bindStrength(form){
    const inp = form.elements.password, box = form.querySelector('[data-str]'); if (!inp || !box) return () => {};
    const liq = box.querySelector('.acc-str__liq'), t = box.querySelector('[data-str-t]'), sub = box.querySelector('[data-str-s]');
    const st = { y: 40, ph: 0 }; let raf = 0, last = 0;
    const draw = () => { liq.setAttribute('transform', `translate(${(-st.ph % 15).toFixed(2)},${st.y.toFixed(2)})`); };
    const tick = ts => { if (last) st.ph += (ts - last) * .012; last = ts; draw(); raf = requestAnimationFrame(tick); };
    const upd = () => {
      const s = score(inp.value); const [a, b, c] = STR[inp.value ? s : 0];
      t.textContent = a; sub.textContent = b; box.style.setProperty('--str', c);
      const y = inp.value ? 40 - [0, 9, 18, 26, 34][s] : 40;
      const g = G(); if (g) g.to(st, { y, duration: .9, ease: 'elastic.out(1,.55)', onUpdate: draw }); else { st.y = y; draw(); }
    };
    inp.addEventListener('input', upd); upd();
    if (G()) raf = requestAnimationFrame(tick);
    return () => { inp.removeEventListener('input', upd); cancelAnimationFrame(raf); };
  }

  /* wire a log-in form. onOK(user) */
  function bindLogin(form, onOK){
    const rules = { email: V.email, password: v => v ? (v.length < 4 ? 'That password is too short.' : '') : 'Add your password.' };
    const off = live(form, rules);
    const sub = e => {
      e.preventDefault();
      if (!checkAll(form, rules)) return;
      const email = form.elements.email.value.trim();
      save('ittar.remember', form.elements.remember.checked ? email : '');
      const btn = form.querySelector('[type=submit]'); btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Logging in';
      setTimeout(() => { const u = I.account.login(email); form.reset(); onOK(u); }, 450);
    };
    form.addEventListener('submit', sub);
    return () => { off(); form.removeEventListener('submit', sub); };
  }
  function bindRegister(form, onOK){
    const rules = { name: V.name, email: V.email, phone: V.phone, password: v => !v ? 'Choose a password.' : v.length < 8 ? 'Use at least 8 characters.' : '' };
    const off = live(form, rules), offS = bindStrength(form);
    const termsErr = form.querySelector('.acc-terms-err');
    const onTerms = () => { if (form.elements.terms.checked) termsErr.textContent = ''; };
    form.elements.terms.addEventListener('change', onTerms);
    const sub = e => {
      e.preventDefault();
      let ok = checkAll(form, rules);
      if (!form.elements.terms.checked){ termsErr.textContent = 'Please accept the terms to continue.'; if (ok){ form.elements.terms.focus(); } ok = false; }
      if (!ok) return;
      const name = form.elements.name.value.trim().replace(/\s+/g, ' '), email = form.elements.email.value.trim();
      const phone = form.elements.phone.value.trim();
      const btn = form.querySelector('[type=submit]'); btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Creating your account';
      setTimeout(() => {
        const u = I.account.login(email, name);
        if (phone){ const a = load('ittar.address', null) || {}; a.phone = phone; a.name = a.name || name; save('ittar.address', a); }
        form.reset(); onOK(u);
      }, 500);
    };
    form.addEventListener('submit', sub);
    return () => { off(); offS(); form.elements.terms.removeEventListener('change', onTerms); form.removeEventListener('submit', sub); };
  }

  /* bottle-on-scent-ground visual shared by login + register. A drop keeps falling beside the bottle. */
  function visual(s, h, p){
    return `<aside class="acc-vis" style="--bg:${s.bg};--vis-ink:${s.ink};--liq:${s.liquid}">
      <h1 class="acc-vis__h">${h}</h1>
      <div class="acc-vis__stage" aria-hidden="true">
        <i class="acc-vis__drip"></i><i class="acc-vis__ring"></i><i class="acc-vis__ring acc-vis__ring--2"></i>
        <i class="acc-vis__shadow"></i>
        <img class="acc-vis__bottle" src="${s.cut}" alt="" width="690" height="1220">
      </div>
      <div class="acc-vis__foot"><p class="acc-vis__p">${p}</p><a class="link-u acc-vis__a" href="#/attar/${s.slug}">${esc(s.full)} · ${I.money(s.price)}</a></div>
    </aside>`;
  }
  function swayBottle(root){
    const g = G(); if (!g) return () => {};
    const b = root.querySelector('.acc-vis__bottle'); if (!b) return () => {};
    const tw = g.to(b, { rotate: 2.4, y: -6, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, transformOrigin: '50% 92%' });
    return () => tw.kill();
  }
  function loggedInNote(){
    const u = I.account.user(); if (!u) return '';
    return `<p class="ui-msg acc-note">You are logged in as <b>${esc(u.email)}</b>. <a class="link-u" href="#/account">Go to your account</a></p>`;
  }

  /* ===================================================================
     LOGIN  #/login
     =================================================================== */
  I.registerPage('login', {
    title: 'Log in · youssefparfum',
    render(){
      const s = I.bySlug('oudh-kamrup');
      return `<div class="ui-page pg-login"><div class="acc-split">
        ${visual(s, 'Welcome back<br>to the deg.', 'Your orders, saved attars and coupons are kept here. Log in to pick up where you left off.')}
        <div class="acc-side"><div class="acc-side__in">
          <p class="ui-kicker">Account</p>
          ${loggedInNote()}
          ${loginForm('lg', { title: 'Log in' })}
        </div></div>
      </div></div>`;
    },
    mount(root){
      const c = [];
      const form = root.querySelector('[data-login]');
      c.push(bindPw(root), bindLogin(form, u => { toast(`Welcome back, ${firstName(u)}`); location.hash = '#/account'; }));
      c.push(swayBottle(root), I.reveal(root, '.acc-vis__h, .acc-vis__foot, .acc-side .ui-kicker, .acc-note, .acc-form > *'));
      return () => c.forEach(f => f());
    }
  });

  /* ===================================================================
     REGISTER  #/register
     =================================================================== */
  I.registerPage('register', {
    title: 'Create an account · youssefparfum',
    render(){
      const s = I.bySlug('rooh-gulab');
      return `<div class="ui-page pg-register"><div class="acc-split">
        ${visual(s, 'Start a shelf<br>of your own.', 'Members get first word on new batches, faster checkout and a coupon on their first order.')}
        <div class="acc-side"><div class="acc-side__in">
          <p class="ui-kicker">New here</p>
          ${loggedInNote()}
          ${registerForm('rg', { title: 'Create an account' })}
        </div></div>
      </div></div>`;
    },
    mount(root){
      const c = [];
      const form = root.querySelector('[data-register]');
      c.push(bindPw(root), bindRegister(form, u => { toast(`Welcome to youssefparfum, ${firstName(u)}`); location.hash = '#/account'; }));
      c.push(swayBottle(root), I.reveal(root, '.acc-vis__h, .acc-vis__foot, .acc-side .ui-kicker, .acc-note, .acc-form > *', { stagger: .04 }));
      return () => c.forEach(f => f());
    }
  });

  /* ===================================================================
     FORGOT  #/forgot-password
     =================================================================== */
  I.registerPage('forgot', {
    title: 'Reset your password · youssefparfum',
    render(){
      return `<div class="ui-page pg-forgot"><div class="fg-wrap">
        <div class="fg-drop" aria-hidden="true">${I.dropSVG('#C9822F', 'fg-drop__svg')}<i class="fg-drop__ring"></i><i class="fg-drop__ring fg-drop__ring--2"></i></div>
        <div class="fg-pane" data-pane="ask">
          <p class="ui-kicker">Account</p>
          <h1 class="ui-title ui-title--md fg-h">Forgot it?</h1>
          <p class="fg-p">It happens. Give us the email you signed up with and we will send a link to set a new password. The link works for 30 minutes.</p>
          <form class="ui-form fg-form" novalidate data-forgot>
            ${field('fg-email', 'Email', `<input class="ui-input" id="fg-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com">`)}
            <button class="ui-btn ui-btn--block" type="submit">Send the reset link</button>
          </form>
          <p class="fg-alt"><a class="link-u" href="#/login">Back to log in</a></p>
        </div>
        <div class="fg-pane" data-pane="sent" hidden>
          <h1 class="ui-title ui-title--md fg-h" tabindex="-1">Check your inbox.</h1>
          <p class="fg-p">If an account exists for <b data-sent-to></b>, a reset link is on its way. Look in spam if it has not arrived in a few minutes.</p>
          <div class="fg-resend"><button type="button" class="ui-btn ui-btn--ghost" data-resend aria-disabled="true">Resend the link</button><span class="ui-mute ui-num" data-count aria-live="polite">You can resend in 30 s</span></div>
          <p class="fg-alt"><a class="link-u" href="#/login">Back to log in</a> <span aria-hidden="true">·</span> <button type="button" class="link-u" data-again>Use a different email</button></p>
        </div>
      </div></div>`;
    },
    mount(root){
      const c = [];
      const form = root.querySelector('[data-forgot]');
      const ask = root.querySelector('[data-pane="ask"]'), sent = root.querySelector('[data-pane="sent"]');
      const resend = root.querySelector('[data-resend]'), count = root.querySelector('[data-count]');
      const rules = { email: V.email };
      c.push(live(form, rules));
      let timer = 0;
      const countdown = () => {
        clearInterval(timer); let n = 30;
        resend.setAttribute('aria-disabled', 'true'); count.hidden = false; count.textContent = `You can resend in ${n} s`;
        timer = setInterval(() => { n--; if (n <= 0){ clearInterval(timer); resend.removeAttribute('aria-disabled'); count.hidden = true; return; } count.textContent = `You can resend in ${n} s`; }, 1000);
      };
      const swap = (from, to) => {
        const g = G();
        const show = () => { from.hidden = true; to.hidden = false; const h = to.querySelector('.fg-h'); if (h && to === sent) h.focus({ preventScroll: true });
          if (g) g.fromTo(to.children, { opacity: 0, y: 24, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, ease: 'expo.out', stagger: .06, clearProps: 'all' }); };
        if (g) g.to(from.children, { opacity: 0, y: -16, filter: 'blur(8px)', duration: .35, ease: 'power2.in', stagger: .03, onComplete(){ g.set(from.children, { clearProps: 'all' }); show(); } }); else show();
        const d = root.querySelector('.fg-drop'); if (g && d){ d.classList.remove('is-fall'); void d.offsetWidth; d.classList.add('is-fall'); }
      };
      const onSub = e => {
        e.preventDefault(); if (!checkAll(form, rules)) return;
        sent.querySelector('[data-sent-to]').textContent = form.elements.email.value.trim();
        swap(ask, sent); countdown();
      };
      const onClick = e => {
        if (e.target.closest('[data-resend]')){ if (resend.getAttribute('aria-disabled') === 'true') return; toast('Sent again. Check your inbox.'); countdown(); }
        if (e.target.closest('[data-again]')){ clearInterval(timer); form.reset(); delete form.elements.email.dataset.touched; setErr(form.elements.email, ''); swap(sent, ask); setTimeout(() => form.elements.email.focus(), 400); }
      };
      form.addEventListener('submit', onSub); root.addEventListener('click', onClick);
      const u = I.account.user(); if (u) form.elements.email.value = u.email;
      c.push(() => { clearInterval(timer); form.removeEventListener('submit', onSub); root.removeEventListener('click', onClick); });
      c.push(I.reveal(root, '.fg-drop, [data-pane="ask"] > *'));
      return () => c.forEach(f => f());
    }
  });

  /* ===================================================================
     ACCOUNT  #/account
     =================================================================== */
  const DEFAULT_ADDR = u => ({ name: u ? u.name : '', phone: '+91 98200 41126', line1: '7 Sea Breeze, Carter Road', line2: 'Bandra West', city: 'Mumbai', pin: '400050' });
  const addr = u => Object.assign(DEFAULT_ADDR(u), load('ittar.address', {}) || {});
  const pill = st => `<span class="ui-pill ${st === 'Delivered' ? 'ui-pill--ok' : 'ui-pill--go'}">${esc(st)}</span>`;
  const qtyOf = o => o.items.reduce((a, x) => a + (x[2] || 1), 0);
  const thumb = ([slug, size]) => { const s = I.bySlug(slug); return s ? `<a class="ui-thumb ui-thumb--cut" href="#/attar/${s.slug}" style="--scent:${s.bg}" aria-label="${esc(s.full)}, ${size} ml"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"></a>` : ''; };

  function gateHTML(){
    return `<div class="ui-page pg-account">
      <header class="ui-head"><p class="ui-kicker">Your account</p><h1 class="ui-title">Account</h1>
        <p class="ui-intro">Log in to see your orders and saved attars, or create an account in under a minute.</p></header>
      <div class="acc-gate" data-tab="login">
        <figure class="acc-gate__img ui-img"><img src="${I.pageImg.account}" alt="A glass dabber drawing amber attar from a bottle" width="1600" height="2000"></figure>
        <div class="acc-tabs" role="tablist" aria-label="Log in or create an account">
          <button type="button" role="tab" id="acc-t-login" aria-controls="acc-p-login" aria-selected="true" data-t="login">Log in</button>
          <button type="button" role="tab" id="acc-t-register" aria-controls="acc-p-register" aria-selected="false" tabindex="-1" data-t="register">Create account</button>
          <i class="acc-tabs__ind" aria-hidden="true"></i>
        </div>
        <div class="acc-gate__pane" id="acc-p-login" role="tabpanel" aria-labelledby="acc-t-login" data-p="login">${loginForm('ag', { title: 'Log in', foot: false })}</div>
        <div class="acc-gate__pane" id="acc-p-register" role="tabpanel" aria-labelledby="acc-t-register" data-p="register">${registerForm('ar', { title: 'New to youssefparfum', foot: false })}</div>
      </div>
    </div>`;
  }

  function dashHTML(u){
    const o = I.orders.all()[0];
    const a = addr(u);
    const steps = I.orderSteps, p = o ? Math.max(0, Math.min(1, o.step / (steps.length - 1))) : 0;
    const gul = I.bySlug('rooh-gulab'), kh = I.bySlug('khus'), sh = I.bySlug('shamama');
    const tiles = [
      ['#/account/orders', I.orders.all().length, 'Orders', 'Every bottle you have bought', '#B5643C'],
      ['#/wishlist', I.wishlist.count(), 'Wishlist', 'Attars you have saved', gul.bg],
      ['#/compare', I.compare.count(), 'Compare', 'Up to three, side by side', kh.bg],
      ['#/coupons', I.coupons.filter(c => c.status === 'active').length, 'Coupons', 'Ready to use at checkout', sh.bg]
    ];
    return `<div class="ui-page pg-account is-in">
      <header class="ui-head"><p class="ui-kicker">Your account</p>
        <h1 class="ui-title ui-title--md acc-hi">Namaste, <span data-first>${esc(firstName(u))}</span>.</h1>
        <p class="ui-intro">Member since ${esc(u.since || '2026')} · <span data-mail>${esc(u.email)}</span></p></header>
      <div class="ui-acct">
        ${I.acctNav('account')}
        <div class="acc-main">
          ${o ? `<section class="acc-latest ui-panel" aria-labelledby="acc-latest-id">
            <div class="acc-latest__top"><p class="ui-label">Latest order</p>${pill(o.status)}</div>
            <h2 class="acc-latest__id" id="acc-latest-id">${esc(o.id)}</h2>
            <p class="acc-latest__meta ui-mute">Placed ${esc(I.fmtDate(o.date))} · ${qtyOf(o)} item${qtyOf(o) === 1 ? '' : 's'} · ${I.money(o.total)}${o.city ? ' · to ' + esc(o.city) : ''}</p>
            <div class="acc-tube" style="--p:${p}" role="progressbar" aria-label="Delivery progress" aria-valuemin="0" aria-valuemax="${steps.length - 1}" aria-valuenow="${o.step}" aria-valuetext="${esc(steps[o.step] || o.status)}"><i class="acc-tube__fill"><b></b></i></div>
            <ol class="acc-steps">${steps.map((s, i) => `<li class="${i < o.step ? 'is-done' : i === o.step ? 'is-now' : ''}">${esc(s)}</li>`).join('')}</ol>
            <div class="acc-latest__foot">
              <div class="acc-latest__items">${o.items.map(thumb).join('')}</div>
              <div class="acc-latest__ctas"><a class="ui-btn ui-btn--sm" href="#/track-order?id=${encodeURIComponent(o.id)}">Track this order</a><a class="link-u" href="#/account/orders">All orders</a></div>
            </div>
          </section>` : ''}
          <div class="acc-tiles">${tiles.map(([h, n, t, s, c]) => `<a class="acc-tile" href="${h}" style="--tc:${c}"><span class="acc-tile__n ui-num">${n}</span><span class="acc-tile__t">${t}</span><span class="acc-tile__s">${s}</span></a>`).join('')}</div>
          <div class="acc-two">
            <section class="acc-addr ui-panel ui-panel--line" aria-labelledby="acc-addr-h" data-addr>
              <div class="acc-sec__top"><h2 class="ui-h3" id="acc-addr-h">Delivery address</h2><button type="button" class="ui-btn ui-btn--ghost ui-btn--sm" data-addr-edit aria-expanded="false">Edit</button></div>
              <address class="acc-addr__view" data-addr-view>${addrView(a)}</address>
              <form class="ui-form acc-addr__form" data-addr-form novalidate hidden>
                <div class="ui-row">${field('ad-name', 'Name', `<input class="ui-input" id="ad-name" name="name" autocomplete="name" value="${esc(a.name)}">`)}${field('ad-phone', 'Mobile', `<input class="ui-input" id="ad-phone" name="phone" type="tel" autocomplete="tel" value="${esc(a.phone)}">`)}</div>
                ${field('ad-l1', 'House and street', `<input class="ui-input" id="ad-l1" name="line1" autocomplete="address-line1" value="${esc(a.line1)}">`)}
                ${field('ad-l2', 'Area', `<input class="ui-input" id="ad-l2" name="line2" autocomplete="address-line2" value="${esc(a.line2)}">`)}
                <div class="ui-row">${field('ad-city', 'City', `<input class="ui-input" id="ad-city" name="city" autocomplete="address-level2" value="${esc(a.city)}">`)}${field('ad-pin', 'PIN code', `<input class="ui-input" id="ad-pin" name="pin" inputmode="numeric" autocomplete="postal-code" maxlength="6" value="${esc(a.pin)}">`)}</div>
                <div class="acc-sec__btns"><button class="ui-btn ui-btn--sm" type="submit">Save address</button><button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-addr-cancel>Cancel</button></div>
              </form>
            </section>
            <section class="acc-det ui-panel ui-panel--line" aria-labelledby="acc-det-h">
              <div class="acc-sec__top"><h2 class="ui-h3" id="acc-det-h">Account details</h2></div>
              <form class="ui-form" data-det novalidate>
                ${field('dt-name', 'Full name', `<input class="ui-input" id="dt-name" name="name" autocomplete="name" value="${esc(u.name)}">`)}
                ${field('dt-email', 'Email', `<input class="ui-input" id="dt-email" name="email" type="email" autocomplete="email" value="${esc(u.email)}">`)}
                <fieldset class="acc-pwset"><legend>Change password <small>leave blank to keep the current one</small></legend>
                  ${field('dt-cur', 'Current password', pwInput('dt-cur', 'current', 'current-password', ''))}
                  <div class="ui-row">${field('dt-new', 'New password', pwInput('dt-new', 'next', 'new-password', ''))}${field('dt-conf', 'Confirm', pwInput('dt-conf', 'confirm', 'new-password', ''))}</div>
                </fieldset>
                <div class="acc-sec__btns"><button class="ui-btn ui-btn--sm" type="submit">Save changes</button></div>
              </form>
            </section>
          </div>
        </div>
      </div>
    </div>`;
  }
  function addrView(a){
    return `<b>${esc(a.name)}</b><br>${esc(a.line1)}<br>${esc(a.line2)}<br>${esc(a.city)} ${esc(a.pin)}<br><span class="ui-mute">${esc(a.phone)}</span>`;
  }

  function mountGate(root, again){
    const c = [];
    const gate = root.querySelector('.acc-gate');
    const tabs = Array.from(root.querySelectorAll('[role=tab]')), ind = root.querySelector('.acc-tabs__ind');
    const placeInd = anim => {
      const on = tabs.find(t => t.getAttribute('aria-selected') === 'true'); if (!on || !ind) return;
      const r = on.getBoundingClientRect(), pr = on.parentElement.getBoundingClientRect();
      const g = G(); const v = { x: r.left - pr.left, width: r.width };
      if (g && anim) g.to(ind, Object.assign({ duration: .6, ease: 'expo.out' }, v)); else { ind.style.width = v.width + 'px'; ind.style.transform = `translateX(${v.x}px)`; }
    };
    const select = (k, focus) => {
      gate.dataset.tab = k;
      tabs.forEach(t => { const on = t.dataset.t === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      placeInd(true);
      const pane = root.querySelector(`[data-p="${k}"]`); const g = G();
      if (g && getComputedStyle(root.querySelector('.acc-tabs')).display !== 'none') g.fromTo(pane.querySelectorAll('.acc-form > *'), { opacity: 0, y: 18, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .7, ease: 'expo.out', stagger: .035, clearProps: 'all' });
    };
    const onTab = e => { const t = e.target.closest('[role=tab]'); if (t) select(t.dataset.t); };
    const onKey = e => { if (!e.target.closest('[role=tab]')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); select(gate.dataset.tab === 'login' ? 'register' : 'login', true); } };
    root.querySelector('.acc-tabs').addEventListener('click', onTab); root.querySelector('.acc-tabs').addEventListener('keydown', onKey);
    const onRs = () => placeInd(false); addEventListener('resize', onRs);
    requestAnimationFrame(() => placeInd(false));
    c.push(() => { removeEventListener('resize', onRs); });
    c.push(bindPw(root));
    c.push(bindLogin(root.querySelector('[data-login]'), u => { toast(`Welcome back, ${firstName(u)}`); again(); }));
    c.push(bindRegister(root.querySelector('[data-register]'), u => { toast(`Welcome to youssefparfum, ${firstName(u)}`); again(); }));
    c.push(I.reveal(root, '.ui-head > *, .acc-gate__img, .acc-tabs, .acc-gate__pane .acc-form > *', { stagger: .03 }));
    return () => c.forEach(f => f());
  }

  function mountDash(root){
    const c = [];
    c.push(I.bindLogout(root), bindPw(root));
    /* tube fills like oil rising in a pipe */
    const fill = root.querySelector('.acc-tube__fill'); const g = G();
    if (fill && g){ const tw = g.fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1.6, ease: 'power3.inOut', delay: .5, transformOrigin: '0 50%' }); c.push(() => tw.kill()); }

    /* address: inline edit */
    const box = root.querySelector('[data-addr]');
    if (box){
      const view = box.querySelector('[data-addr-view]'), form = box.querySelector('[data-addr-form]'), edit = box.querySelector('[data-addr-edit]');
      const rules = { name: V.name, phone: v => v.trim() ? V.phone(v) : 'Add a mobile number for the courier.', line1: v => V.req(v, 'Add your house and street.'), city: v => V.req(v, 'Add your city.'), pin: V.pin };
      c.push(live(form, rules));
      const open = on => {
        form.hidden = !on; view.hidden = on; edit.setAttribute('aria-expanded', String(on)); edit.textContent = on ? 'Close' : 'Edit';
        const g2 = G(); const target = on ? form : view;
        if (g2) g2.fromTo(on ? form.children : target, { opacity: 0, y: 16, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, ease: 'expo.out', stagger: .04, clearProps: 'all' });
        if (on) form.elements.name.focus(); refreshST();
      };
      const onEdit = () => open(form.hidden);
      const onCancel = () => open(false);
      const onSave = e => {
        e.preventDefault(); if (!checkAll(form, rules)) return;
        const a = {}; ['name', 'phone', 'line1', 'line2', 'city', 'pin'].forEach(k => a[k] = form.elements[k].value.trim());
        save('ittar.address', a); view.innerHTML = addrView(a); open(false); toast('Address saved');
      };
      edit.addEventListener('click', onEdit); box.querySelector('[data-addr-cancel]').addEventListener('click', onCancel); form.addEventListener('submit', onSave);
      c.push(() => { edit.removeEventListener('click', onEdit); form.removeEventListener('submit', onSave); });
    }

    /* account details */
    const det = root.querySelector('[data-det]');
    if (det){
      const rules = { name: V.name, email: V.email,
        current: v => (det.elements.next.value || det.elements.confirm.value) && !v ? 'Enter your current password first.' : '',
        next: v => v && v.length < 8 ? 'Use at least 8 characters.' : '',
        confirm: v => det.elements.next.value && v !== det.elements.next.value ? 'The two passwords do not match.' : '' };
      c.push(live(det, rules));
      const onSub = e => {
        e.preventDefault(); if (!checkAll(det, rules)) return;
        const changedPw = !!det.elements.next.value;
        const u = I.account.login(det.elements.email.value.trim(), det.elements.name.value.trim().replace(/\s+/g, ' '));
        ['current', 'next', 'confirm'].forEach(k => { det.elements[k].value = ''; delete det.elements[k].dataset.touched; setErr(det.elements[k], ''); });
        root.querySelector('[data-first]').textContent = firstName(u); root.querySelector('[data-mail]').textContent = u.email;
        toast(changedPw ? 'Details and password updated' : 'Details saved');
      };
      det.addEventListener('submit', onSub); c.push(() => det.removeEventListener('submit', onSub));
    }
    c.push(I.reveal(root, '.ui-head > *, .ui-acct__nav, .acc-latest, .acc-tile, .acc-addr, .acc-det', { stagger: .05 }));
    return () => c.forEach(f => f());
  }
  function refreshST(){ try { if (window.ScrollTrigger) ScrollTrigger.refresh(); if (I.lenis && I.lenis.resize) I.lenis.resize(); } catch(e){} }

  I.registerPage('account', {
    title: () => I.account.user() ? 'Your account · youssefparfum' : 'Log in or create an account · youssefparfum',
    render(){ const u = I.account.user(); return u ? dashHTML(u) : gateHTML(); },
    mount(root){
      let clean = () => {};
      const draw = first => {
        clean();
        const u = I.account.user();
        if (!first){ root.innerHTML = u ? dashHTML(u) : gateHTML(); document.title = u ? 'Your account · youssefparfum' : 'Log in or create an account · youssefparfum'; if (I.lenis) I.lenis.scrollTo(0, { immediate: true, force: true }); window.scrollTo(0, 0); refreshST(); }
        clean = u ? mountDash(root) : mountGate(root, () => draw(false));
      };
      draw(true);
      return () => clean();
    }
  });

  /* ===================================================================
     ORDERS  #/account/orders
     =================================================================== */
  function orderRows(list){
    return list.map((o, i) => {
      const done = o.status === 'Delivered';
      return `<tr class="or-row" data-k="${done ? 'delivered' : 'progress'}" data-i="${i}">
        <td class="or-id"><b>${esc(o.id)}</b></td>
        <td class="or-date" data-l="Placed">${esc(I.fmtDate(o.date))}</td>
        <td class="or-items ui-num" data-l="Items">${qtyOf(o)}</td>
        <td class="or-total ui-num" data-l="Total">${I.money(o.total)}</td>
        <td class="or-status">${pill(o.status)}</td>
        <td class="or-act"><button type="button" class="ui-btn ui-btn--ghost ui-btn--sm" data-view aria-expanded="false" aria-controls="or-d-${i}">View</button><a class="ui-btn ui-btn--sm" href="#/track-order?id=${encodeURIComponent(o.id)}">Track</a></td>
      </tr>
      <tr class="or-detail" id="or-d-${i}" data-k="${done ? 'delivered' : 'progress'}" hidden><td colspan="6"><div class="or-detail__in"><div class="or-detail__pad">
        <ul class="or-lines">${o.items.map(it => { const s = I.bySlug(it[0]); if (!s) return ''; const unit = I.unitPrice({ slug: it[0], size: it[1] });
          return `<li style="--scent:${s.bg}">${thumb(it)}<div><a class="or-lines__n link-u" href="#/attar/${s.slug}">${esc(s.full)}</a><p class="ui-mute">${esc(it[1])} ml · ${it[2]} × ${I.money(unit)}</p></div><span class="ui-num">${I.money(unit * it[2])}</span></li>`; }).join('')}</ul>
        <div class="or-detail__side"><p class="ui-mute">${o.city ? 'Delivering to ' + esc(o.city) + '. ' : ''}Packed in a cedar box in Kannauj.</p>
          <p class="or-detail__t">Order total <b class="ui-num">${I.money(o.total)}</b></p>
          ${done ? `<a class="link-u" href="#/attar/${esc(o.items[0][0])}">Buy ${esc((I.bySlug(o.items[0][0]) || {}).name || 'it')} again</a>` : `<a class="link-u" href="#/contact">Need to change something?</a>`}</div>
      </div></div></td></tr>`;
    }).join('');
  }
  I.registerPage('orders', {
    title: 'My orders · youssefparfum',
    render(){
      const list = I.orders.all(), u = I.account.user();
      const nP = list.filter(o => o.status !== 'Delivered').length, nD = list.length - nP;
      return `<div class="ui-page pg-orders">
        <header class="ui-head"><p class="ui-kicker">Your account</p><h1 class="ui-title ui-title--md">My orders<sup>${list.length}</sup></h1>
          <p class="ui-intro">Every order ships from Kannauj in a cedar box. Open one to see what was inside, or follow it on its way to you.</p></header>
        <div class="ui-acct">
          ${I.acctNav('orders')}
          <div class="or-main">
            ${u ? '' : `<p class="ui-msg or-note">You are seeing sample orders. <a class="link-u" href="#/login">Log in</a> to see your own.</p>`}
            <div class="or-chips" role="radiogroup" aria-label="Show orders">
              <button type="button" class="or-chip is-on" role="radio" aria-checked="true" data-f="all">All<i>${list.length}</i></button>
              <button type="button" class="or-chip" role="radio" aria-checked="false" data-f="progress"><b aria-hidden="true"></b>In progress<i>${nP}</i></button>
              <button type="button" class="or-chip" role="radio" aria-checked="false" data-f="delivered"><b aria-hidden="true" class="is-ok"></b>Delivered<i>${nD}</i></button>
            </div>
            <table class="ui-tbl or-tbl">
              <thead><tr><th scope="col">Order</th><th scope="col">Date</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead>
              <tbody>${orderRows(list)}</tbody>
            </table>
            <div class="ui-empty or-empty" hidden>${I.dropSVG()}<p class="ui-empty__h">Nothing here yet.</p><p class="ui-empty__p">No orders match this filter.</p><a class="ui-btn" href="#/shop">Shop the attars</a></div>
          </div>
        </div>
      </div>`;
    },
    mount(root){
      const c = [];
      c.push(I.bindLogout(root));
      const rows = Array.from(root.querySelectorAll('.or-row')), empty = root.querySelector('.or-empty'), tbl = root.querySelector('.or-tbl');
      const close = (row, anim) => {
        const btn = row.querySelector('[data-view]'), d = row.nextElementSibling; if (d.hidden) return;
        btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'View'; row.classList.remove('is-open');
        const g = G(), inn = d.querySelector('.or-detail__in');
        if (g && anim) g.to(inn, { height: 0, opacity: 0, duration: .45, ease: 'power3.inOut', onComplete(){ d.hidden = true; g.set(inn, { clearProps: 'all' }); refreshST(); } }); else { d.hidden = true; refreshST(); }
      };
      const open = row => {
        const btn = row.querySelector('[data-view]'), d = row.nextElementSibling;
        btn.setAttribute('aria-expanded', 'true'); btn.textContent = 'Hide'; row.classList.add('is-open'); d.hidden = false;
        const g = G(), inn = d.querySelector('.or-detail__in');
        if (g){ g.fromTo(inn, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .6, ease: 'expo.out', onComplete: refreshST });
          g.fromTo(inn.querySelectorAll('.or-lines li, .or-detail__side'), { y: 14, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'expo.out', stagger: .06, delay: .1, clearProps: 'all' }); }
        else refreshST();
      };
      const onClick = e => {
        const v = e.target.closest('[data-view]');
        if (v){ const row = v.closest('.or-row'); row.nextElementSibling.hidden ? open(row) : close(row, true); return; }
        const ch = e.target.closest('[data-f]'); if (!ch || ch.classList.contains('is-on')) return;
        root.querySelectorAll('[data-f]').forEach(b => { const on = b === ch; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
        const f = ch.dataset.f, shown = [];
        rows.forEach(r => { const ok = f === 'all' || r.dataset.k === f; close(r, false); r.hidden = !ok; if (ok) shown.push(r); });
        empty.hidden = shown.length > 0; tbl.hidden = shown.length === 0;
        const g = G(); if (g && shown.length) g.fromTo(shown, { opacity: 0, y: 20, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .7, ease: 'expo.out', stagger: .06, clearProps: 'all' });
        refreshST();
      };
      root.addEventListener('click', onClick); c.push(() => root.removeEventListener('click', onClick));
      c.push(I.reveal(root, '.ui-head > *, .ui-acct__nav, .or-note, .or-chips, .or-tbl thead, .or-row', { stagger: .05 }));
      return () => c.forEach(f => f());
    }
  });
})();
