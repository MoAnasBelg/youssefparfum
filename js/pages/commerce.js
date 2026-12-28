/* commerce pages: owned by the commerce agent.
   cart · checkout · thankyou · track · wishlist · compare · coupons
   Demo only: nothing leaves the browser. */
(function(){
  'use strict';
  const I = window.ITTAR;
  const esc = s => I.esc(s);
  const M = n => I.money(n);
  const RED = () => !!I.reduced;
  const G = () => window.gsap || null;

  const ICON = {
    upi: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="6.5" y="2.8" width="11" height="18.4" rx="2.4"/><path d="M10.4 17.6h3.2"/><path d="M9.6 7.4h2.2v2.2H9.6zM12.2 10h2.2v2.2h-2.2z"/></svg>',
    card: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="5.4" width="18.4" height="13.2" rx="2.2"/><path d="M2.8 9.6h18.4M6.4 15h3.6"/></svg>',
    bank: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.2L12 4l9 5.2H3z"/><path d="M5.4 9.6v7.6M9.8 9.6v7.6M14.2 9.6v7.6M18.6 9.6v7.6M3.4 19.6h17.2"/></svg>',
    cash: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="6.4" width="18.4" height="11.2" rx="1.6"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.6v4.8M18 9.6v4.8"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.4" width="14" height="10" rx="2"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8M12 14.2v2.4"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    copy: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="8.4" y="8.4" width="11.6" height="11.6" rx="2"/><path d="M15.6 8.4V5.6a1.6 1.6 0 0 0-1.6-1.6H5.6A1.6 1.6 0 0 0 4 5.6V14a1.6 1.6 0 0 0 1.6 1.6h2.8"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.4 4.4L19 7.4"/></svg>'
  };
  /* numerals inside display type get their own span so they can be set tabular */
  const nums = html => String(html).replace(/[₹]?\d[\d,.%]*/g, m => `<span class="cm-n">${m}</span>`);
  const PAY = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', cod: 'Cash on delivery' };

  /* ---------- shared bits ---------- */
  const thumb = s => `<span class="ui-thumb ui-thumb--cut" style="--scent:${s.bg}"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"></span>`;
  const sizeLabel = sz => String(sz) === '12' ? '12 ml travel' : '100 ml';
  function security(){
    return `<ul class="cm-sec" aria-label="Ways to pay">
      <li>${ICON.upi}<span>UPI</span></li><li>${ICON.card}<span>Cards</span></li><li>${ICON.bank}<span>Net banking</span></li><li>${ICON.cash}<span>Cash on delivery</span></li><li>${ICON.lock}<span>256-bit SSL</span></li>
    </ul>`;
  }
  function sumHTML(t, opts = {}){
    const delivery = opts.delivery != null ? opts.delivery : t.delivery;
    const total = t.total - t.delivery + delivery;
    return `<dl class="ui-sum">
      <div><dt>Subtotal</dt><dd>${M(t.subtotal)}</dd></div>
      ${t.bundle ? `<div class="is-save"><dt>Buy more, save ${Math.round(I.bundleRate(t.count) * 100)}%</dt><dd>−${M(t.bundle)}</dd></div>` : ''}
      ${t.coupon ? `<div class="is-save"><dt>Code ${esc(t.couponCode)}${opts.removable ? ' <button type="button" class="cm-x link-u" data-coupon-clear>remove</button>' : ''}</dt><dd>−${M(t.coupon)}</dd></div>` : ''}
      <div><dt>${opts.deliveryLabel || 'Delivery'}</dt><dd>${delivery ? M(delivery) : 'Free'}</dd></div>
      <div class="is-total"><dt>Total</dt><dd>${M(total)}</dd></div>
    </dl>`;
  }
  /* horizontal tube that fills with amber to the current step */
  function tubeHTML(step){
    const n = I.orderSteps.length;
    return `<div class="cm-tube" style="--p:${step / (n - 1)}" data-tube data-step="${step}">
      <div class="cm-tube__track" aria-hidden="true"><i class="cm-tube__fill"><b></b></i></div>
      <ol class="cm-tube__steps">${I.orderSteps.map((s, i) => `<li class="${i < step ? 'is-done' : i === step ? 'is-now' : ''}"${i === step ? ' aria-current="step"' : ''}><span class="cm-tube__dot" aria-hidden="true"></span><span class="cm-tube__t">${esc(s)}</span></li>`).join('')}</ol>
    </div>`;
  }
  function fillTubes(root, delay = .2){
    const g = G();
    root.querySelectorAll('[data-tube]').forEach(t => {
      const fill = t.querySelector('.cm-tube__fill');
      const p = parseFloat(getComputedStyle(t).getPropertyValue('--p')) || 0;
      if (!g || RED()){ fill.style.transform = `scaleX(${p})`; t.classList.add('is-filled'); return; }
      g.fromTo(fill, { scaleX: 0 }, { scaleX: p, duration: 1.6, ease: 'power2.inOut', delay, onComplete: () => t.classList.add('is-filled') });
      g.fromTo(t.querySelectorAll('.cm-tube__steps li'), { opacity: .35 }, { opacity: 1, duration: .5, stagger: .22, delay: delay + .1, clearProps: 'opacity' });
    });
  }
  function emptyHTML(h, p, ctas, color){
    return `<div class="ui-empty cm-empty">${I.dropSVG(color || '#C9822F')}<h2 class="ui-empty__h">${h}</h2><p class="ui-empty__p">${p}</p><div class="cm-ctas">${ctas}</div></div>`;
  }
  function dripDrop(root){
    const g = G(); const d = root.querySelector('.cm-empty .ui-empty__drop');
    if (!g || !d || RED()) return;
    g.fromTo(d, { y: -60, scaleY: 1.3, opacity: 0 }, { y: 0, scaleY: 1, opacity: 1, duration: .9, ease: 'bounce.out', delay: .2, clearProps: 'all' });
  }
  function copyText(txt){
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).then(() => true, () => legacy());
    return Promise.resolve(legacy());
    function legacy(){ try { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;left:-9999px'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch(e){ return false; } }
  }
  const toast = (m, c) => I.toast ? I.toast(m, c ? { color: c } : {}) : null;
  function acctShell(name, kicker, title, intro, count){
    return `<header class="ui-head">
        <p class="ui-kicker">${kicker}</p>
        <h1 class="ui-title ui-title--md">${title}${count != null ? `<sup data-count>${count}</sup>` : ''}</h1>
        <p class="ui-intro">${intro}</p>
      </header>
      <div class="ui-acct">${I.acctNav(name)}<div class="cm-acct-main" data-main></div></div>`;
  }

  /* =====================================================================
     CART  #/cart
     ===================================================================== */
  function bundleHTML(count){
    const pct = Math.min(count, 3) / 3;
    const msg = count >= 3 ? '<b>10% off the whole bag.</b> That is the most it goes.'
      : count === 2 ? '<b>5% off now.</b> One more bottle and the whole bag is 10% off.'
      : count === 1 ? 'Add one more bottle and save <b>5%</b>. Three or more, <b>10%</b>.'
      : 'Two bottles save 5%. Three or more save 10%.';
    return `<div class="cm-bundle" style="--p:${pct}">
      <div class="cm-bundle__copy"><p class="cm-bundle__h">Buy more, save more</p><p class="cm-bundle__p">${msg}</p></div>
      <div class="cm-bundle__tube" aria-hidden="true"><i class="cm-bundle__fill"></i>
        ${[1, 2, 3].map(n => `<span class="cm-bundle__mk${count >= n ? ' is-on' : ''}" style="--x:${n / 3}"><em>${n === 1 ? '1' : n === 2 ? '2 · 5%' : '3+ · 10%'}</em></span>`).join('')}
      </div>
    </div>`;
  }
  function lineHTML(it){
    const s = I.bySlug(it.slug); const u = I.unitPrice(it);
    return `<li class="cm-line" data-key="${it.key}" style="--scent:${s.bg}">
      <a class="cm-line__img" href="#/attar/${s.slug}" aria-label="${esc(s.full)}"><img src="${s.cut}" alt="" width="690" height="1220"></a>
      <div class="cm-line__main">
        <div class="cm-line__top"><a class="cm-line__name" href="#/attar/${s.slug}">${esc(s.name)}</a><span class="cm-line__sub ui-num">${M(u * it.qty)}</span></div>
        <p class="cm-line__meta">${sizeLabel(it.size)} · ${esc(s.family)} · ${M(u)} each</p>
        <div class="cm-line__row">
          <div class="cm-step" role="group" aria-label="Quantity for ${esc(s.name)}">
            <button type="button" data-q="-1" aria-label="One less">−</button><output class="ui-num">${it.qty}</output><button type="button" data-q="1" aria-label="One more"${it.qty >= 10 ? ' disabled' : ''}>+</button>
          </div>
          <button type="button" class="cm-rm link-u" data-rm>Remove</button>
        </div>
      </div>
    </li>`;
  }
  function cartBody(state){
    const t = I.totals();
    if (!t.items.length){
      return emptyHTML('Your bag is empty.', 'Most people start with a 12 ml of Mitti, the smell of first rain on hot clay. It lasts about three hundred wears.',
        `<a class="ui-btn ui-btn--clay" href="#/attar/mitti">Try Mitti</a><a class="ui-btn ui-btn--ghost" href="#/shop">See all six attars</a>`);
    }
    const c = I.coupon.get();
    return `<div class="cm-cart">
      <div class="cm-cart__l">
        ${bundleHTML(t.count)}
        <ul class="cm-lines" aria-label="Items in your bag">${t.items.map(lineHTML).join('')}</ul>
        <div class="cm-cart__more"><a class="link-u" href="#/shop">Keep shopping</a><a class="link-u" href="#/wishlist">Your wishlist</a></div>
      </div>
      <aside class="cm-cart__r">
        <div class="ui-panel cm-sumbox">
          <h2 class="ui-h3">Order summary</h2>
          <form class="cm-coupon" data-coupon novalidate>
            <label class="sr-only" for="cm-code">Coupon code</label>
            <div class="cm-coupon__row"><input id="cm-code" class="ui-input" name="code" placeholder="Coupon code" autocomplete="off" autocapitalize="characters" value="${c ? esc(c.code) : ''}">
            <button class="ui-btn ui-btn--sm" type="submit">Apply</button></div>
            <p class="cm-coupon__msg${state.msgOk === false ? ' is-err' : state.msgOk ? ' is-ok' : ''}" aria-live="polite">${state.msg ? esc(state.msg) : 'Try <button type="button" class="link-u" data-try="RAIN30">RAIN30</button> on orders above ₹3,000.'}</p>
          </form>
          ${sumHTML(t, { removable: true })}
          <a class="ui-btn ui-btn--clay ui-btn--block cm-go" href="#/checkout"><span>Checkout</span><span class="ui-num">${M(t.total)}</span></a>
          <p class="cm-fine">Packed in a cedar box in Kannauj. Taxes included. ${t.subtotal >= 5000 ? 'Delivery is free.' : `${M(5000 - t.subtotal)} more for free delivery.`}</p>
        </div>
        ${security()}
      </aside>
    </div>`;
  }
  function renderCart(){
    return `<div class="ui-page pg-cart">
      <header class="ui-head">
        <p class="ui-kicker">Your bag</p>
        <h1 class="ui-title">Bag<sup data-count>${I.cart ? I.cart.count() : 0}</sup></h1>
        <p class="ui-intro">Everything here ships from Kannauj within two working days, wrapped in khadi inside a cedar box.</p>
      </header>
      <div class="cm-body ui-wrap" data-body>${cartBody({})}</div>
    </div>`;
  }
  function mountCart(root){
    const body = root.querySelector('[data-body]'); const countEl = root.querySelector('[data-count]');
    const state = { msg: '', msgOk: null };
    const cleanups = [];
    const draw = () => { body.innerHTML = cartBody(state); countEl.textContent = I.cart.count(); };
    let busy = false;
    cleanups.push(I.on('cart:change', () => { if (!busy) draw(); }));
    const onClick = e => {
      const q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]'), tr = e.target.closest('[data-try]'), cc = e.target.closest('[data-coupon-clear]');
      const line = e.target.closest('[data-key]');
      if (q && line){ const it = I.cart.items().find(x => x.key === line.dataset.key); if (it) I.cart.setQty(it.key, it.qty + (+q.dataset.q)); return; }
      if (rm && line){
        const g = G();
        if (!g || RED()){ I.cart.remove(line.dataset.key); return; }
        busy = true;
        g.to(line, { opacity: 0, x: -30, filter: 'blur(8px)', duration: .35, ease: 'power2.in' });
        g.to(line, { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, borderWidth: 0, duration: .4, ease: 'power3.inOut', delay: .3, onComplete(){ busy = false; I.cart.remove(line.dataset.key); } });
        return;
      }
      if (tr){ const inp = body.querySelector('#cm-code'); inp.value = tr.dataset.try; body.querySelector('[data-coupon]').requestSubmit(); return; }
      if (cc){ state.msg = 'Code removed.'; state.msgOk = null; I.coupon.clear(); return; }
    };
    const onSubmit = e => {
      if (!e.target.matches('[data-coupon]')) return;
      e.preventDefault();
      const v = e.target.code.value.trim();
      if (!v){ state.msg = 'Type a code first.'; state.msgOk = false; draw(); return; }
      /* set the message first: a valid code emits cart:change, which redraws straight away */
      busy = true; const res = I.coupon.apply(v); busy = false;
      state.msg = res.msg; state.msgOk = res.ok; draw();
      if (res.ok) toast(res.msg);
    };
    root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit);
    cleanups.push(() => { root.removeEventListener('click', onClick); root.removeEventListener('submit', onSubmit); });
    cleanups.push(I.reveal(root, '.ui-head > *, .cm-bundle, .cm-line, .cm-cart__more, .cm-sumbox, .cm-sec, .cm-empty > *'));
    dripDrop(root);
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     CHECKOUT  #/checkout
     ===================================================================== */
  const STATES = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];
  const EXPRESS = 450;
  const field = (name, label, attrs = '', full) => `<label class="ui-field${full ? ' cm-full' : ''}" data-f="${name}"><span>${label}</span><input class="ui-input" name="${name}" ${attrs}><small class="ui-err" aria-live="polite"></small></label>`;
  function coSummary(express){
    const t = I.totals();
    const std = t.delivery;
    return `<h2 class="ui-h3">Your order</h2>
      <ul class="cm-mini">${t.items.map(it => { const s = I.bySlug(it.slug); return `<li>${thumb(s)}<div><p class="cm-mini__n">${esc(s.name)}<i>×${it.qty}</i></p><p class="cm-mini__m">${sizeLabel(it.size)}</p></div><span class="ui-num">${M(I.unitPrice(it) * it.qty)}</span></li>`; }).join('')}</ul>
      ${sumHTML(t, { delivery: express ? EXPRESS : std, deliveryLabel: express ? 'Express delivery' : 'Delivery' })}`;
  }
  function renderCheckout(){
    const t = I.totals();
    if (!t.items.length){
      return `<div class="ui-page pg-checkout">${emptyHTML('Nothing to check out.', 'Your bag is empty, so there is nothing to pay for yet. The six attars are one click away.', `<a class="ui-btn ui-btn--clay" href="#/shop">Shop the attars</a><a class="ui-btn ui-btn--ghost" href="#/cart">View bag</a>`)}</div>`;
    }
    const u = I.account.user();
    return `<div class="ui-page pg-checkout">
      <header class="ui-head">
        <nav class="ui-crumbs" aria-label="Breadcrumb"><a class="link-u" href="#/cart">Bag</a><span aria-hidden="true">/</span><span aria-current="page">Checkout</span></nav>
        <h1 class="ui-title ui-title--md">Checkout</h1>
        <p class="ui-intro">Four short steps. Demo store: nothing is charged and nothing leaves this browser.</p>
      </header>
      <div class="cm-co ui-wrap">
        <form class="cm-co__form ui-form" novalidate data-co>
          <fieldset class="cm-sec-f"><legend class="cm-legend"><i>1</i>Contact</legend>
            <div class="ui-row">${field('email', 'Email', `type="email" autocomplete="email" inputmode="email" placeholder="you@example.com"${u ? ` value="${esc(u.email)}"` : ''}`)}${field('phone', 'Phone', 'type="tel" autocomplete="tel" inputmode="tel" placeholder="+91 98xxx xxxxx"')}</div>
          </fieldset>
          <fieldset class="cm-sec-f"><legend class="cm-legend"><i>2</i>Delivery address</legend>
            ${field('name', 'Full name', `autocomplete="name"${u ? ` value="${esc(u.name)}"` : ''}`, true)}
            ${field('address', 'Address', 'autocomplete="street-address" placeholder="House, street, area"', true)}
            <div class="ui-row cm-row3">
              ${field('city', 'City', 'autocomplete="address-level2"')}
              <label class="ui-field" data-f="state"><span>State</span><select class="ui-select" name="state" autocomplete="address-level1"><option value="">Choose</option>${STATES.map(s => `<option>${s}</option>`).join('')}</select><small class="ui-err" aria-live="polite"></small></label>
              ${field('pin', 'PIN code', 'inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="400050"')}
            </div>
          </fieldset>
          <fieldset class="cm-sec-f"><legend class="cm-legend"><i>3</i>Delivery</legend>
            <div class="cm-opts">
              <label class="cm-opt"><input type="radio" name="ship" value="standard" checked><span class="cm-opt__t">Standard</span><span class="cm-opt__s">3 to 7 days anywhere in India</span><span class="cm-opt__p" data-std>${t.delivery ? M(t.delivery) : 'Free'}</span></label>
              <label class="cm-opt"><input type="radio" name="ship" value="express"><span class="cm-opt__t">Express</span><span class="cm-opt__s">2 days to metro cities</span><span class="cm-opt__p">${M(EXPRESS)}</span></label>
            </div>
          </fieldset>
          <fieldset class="cm-sec-f"><legend class="cm-legend"><i>4</i>Payment</legend>
            <div class="cm-opts cm-opts--pay">
              ${[['upi', ICON.upi, 'Any UPI app'], ['card', ICON.card, 'Credit or debit'], ['netbanking', ICON.bank, 'All major banks'], ['cod', ICON.cash, 'Pay at your door']].map(([v, ic, s], i) => `<label class="cm-opt cm-opt--pay"><input type="radio" name="pay" value="${v}"${i === 0 ? ' checked' : ''}>${ic}<span class="cm-opt__t">${PAY[v]}</span><span class="cm-opt__s">${s}</span></label>`).join('')}
            </div>
            <div class="cm-card" data-card hidden>
              <p class="ui-msg">Demo store: nothing is charged. Any 16 digits will do.</p>
              ${field('cc', 'Card number', 'inputmode="numeric" autocomplete="off" placeholder="1234 5678 9012 3456" maxlength="19"', true)}
              <div class="ui-row">${field('exp', 'Expiry', 'inputmode="numeric" autocomplete="off" placeholder="MM/YY" maxlength="5"')}${field('cvv', 'CVV', 'inputmode="numeric" autocomplete="off" placeholder="123" maxlength="3"')}</div>
            </div>
          </fieldset>
          <label class="ui-field cm-full"><span>A note for the gift <em class="ui-mute">(optional, written by hand on the box)</em></span><textarea class="ui-textarea" name="note" maxlength="240" placeholder="For Amma, first rain of the year."></textarea></label>
          <label class="ui-check"><input type="checkbox" name="news" checked> Send me one short letter when a new batch comes off the deg.</label>
          <button class="ui-btn ui-btn--clay ui-btn--block cm-place" type="submit"><span>Place order</span><span class="ui-num" data-place-total>${M(t.total)}</span></button>
          <p class="cm-fine">By placing the order you agree to our <a class="link-u" href="#/privacy">privacy policy</a>.</p>
        </form>
        <aside class="cm-co__sum"><div class="ui-panel cm-sumbox" data-cosum>${coSummary(false)}</div>${security()}</aside>
      </div>
    </div>`;
  }
  const RULES = {
    email: v => !v ? 'Add your email.' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'That email does not look right.' : '',
    phone: v => { const d = v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, ''); return !v ? 'Add a phone number for the courier.' : d.length !== 10 ? 'Use a 10-digit mobile number.' : ''; },
    name: v => v.length < 2 ? 'Who is it for?' : '',
    address: v => v.length < 6 ? 'Add the house, street and area.' : '',
    city: v => !v ? 'Add the city.' : '',
    state: v => !v ? 'Choose a state.' : '',
    pin: v => !/^\d{6}$/.test(v) ? 'PIN codes have 6 digits.' : '',
    cc: v => v.replace(/\D/g, '').length !== 16 ? 'Card numbers have 16 digits.' : '',
    exp: v => { const m = /^(\d{2})\/(\d{2})$/.exec(v); return !m || +m[1] < 1 || +m[1] > 12 ? 'Use MM/YY.' : ''; },
    cvv: v => !/^\d{3}$/.test(v) ? 'Three digits on the back.' : ''
  };
  function mountCheckout(root){
    const form = root.querySelector('[data-co]');
    const cleanups = [I.reveal(root, '.ui-head > *, .cm-sec-f, .cm-co__form > .ui-field, .cm-co__form > .ui-check, .cm-place, .cm-sumbox, .cm-sec, .cm-empty > *')];
    dripDrop(root);
    if (!form) return () => cleanups.forEach(c => c());
    const sum = root.querySelector('[data-cosum]'), card = root.querySelector('[data-card]'), placeTotal = root.querySelector('[data-place-total]');
    let placing = false;
    const express = () => form.ship.value === 'express';
    const refresh = () => {
      const t = I.totals();
      if (!t.items.length && !placing){ location.hash = '#/cart'; return; }
      sum.innerHTML = coSummary(express());
      placeTotal.textContent = M(t.total - t.delivery + (express() ? EXPRESS : t.delivery));
      const std = root.querySelector('[data-std]'); if (std) std.textContent = t.delivery ? M(t.delivery) : 'Free';
    };
    cleanups.push(I.on('cart:change', () => { if (!placing) refresh(); }));
    const active = () => Object.keys(RULES).filter(k => form[k] && (!['cc', 'exp', 'cvv'].includes(k) || form.pay.value === 'card'));
    const check = (k, show) => {
      const inp = form[k]; const msg = RULES[k](inp.value.trim());
      const f = inp.closest('.ui-field');
      if (show){ f.classList.toggle('is-err', !!msg); f.querySelector('.ui-err').textContent = msg; inp.setAttribute('aria-invalid', msg ? 'true' : 'false'); }
      return !msg;
    };
    const onChange = e => {
      const n = e.target.name;
      if (n === 'ship') refresh();
      if (n === 'pay'){
        const on = form.pay.value === 'card';
        card.hidden = !on;
        if (on && G() && !RED()) G().fromTo(card, { opacity: 0, y: 12, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, ease: 'expo.out', clearProps: 'all' });
      }
    };
    const onBlur = e => { const n = e.target.name; if (RULES[n] && e.target.value) check(n, true); };
    const onInput = e => {
      const t = e.target, n = t.name;
      if (n === 'pin' || n === 'cvv') t.value = t.value.replace(/\D/g, '');
      if (n === 'cc') t.value = t.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
      if (n === 'exp'){ let d = t.value.replace(/\D/g, '').slice(0, 4); if (d.length > 2) d = d.slice(0, 2) + '/' + d.slice(2); t.value = d; }
      if (t.closest('.ui-field.is-err')) check(n, true);
    };
    const onSubmit = e => {
      e.preventDefault();
      const bad = active().filter(k => !check(k, true));
      if (bad.length){
        const first = form[bad[0]];
        const y = first.getBoundingClientRect().top + scrollY - 140;
        if (I.lenis) I.lenis.scrollTo(y, { duration: .8 }); else scrollTo({ top: y, behavior: 'smooth' });
        setTimeout(() => first.focus({ preventScroll: true }), 300);
        return;
      }
      placing = true;
      const btn = form.querySelector('.cm-place'); btn.setAttribute('aria-disabled', 'true'); btn.firstElementChild.textContent = 'Placing order…';
      const exp = express();
      const o = I.orders.place({ name: form.name.value.trim(), email: form.email.value.trim(), city: form.city.value.trim(), pay: PAY[form.pay.value] });
      /* express is a page-level option: patch the stored order so thank-you and track show the real total */
      try {
        const arr = JSON.parse(localStorage.getItem('ittar.orders') || '[]');
        if (arr[0] && arr[0].id === o.id){
          if (exp){ arr[0].total = arr[0].total - arr[0].lines.delivery + EXPRESS; arr[0].lines.delivery = EXPRESS; arr[0].lines.express = true; }
          arr[0].note = form.note.value.trim().slice(0, 240);
          localStorage.setItem('ittar.orders', JSON.stringify(arr));
        }
      } catch(err){}
      setTimeout(() => { location.hash = '#/thank-you'; }, 350);
    };
    form.addEventListener('change', onChange); form.addEventListener('focusout', onBlur); form.addEventListener('input', onInput); form.addEventListener('submit', onSubmit);
    cleanups.push(() => { form.removeEventListener('change', onChange); form.removeEventListener('focusout', onBlur); form.removeEventListener('input', onInput); form.removeEventListener('submit', onSubmit); });
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     THANK YOU  #/thank-you
     ===================================================================== */
  function itemsList(o){
    return `<ul class="cm-mini cm-mini--lg">${o.items.map(([slug, size, qty]) => { const s = I.bySlug(slug); if (!s) return ''; return `<li>${thumb(s)}<div><p class="cm-mini__n"><a class="link-u" href="#/attar/${s.slug}">${esc(s.name)}</a><i>×${qty}</i></p><p class="cm-mini__m">${sizeLabel(size)} · ${esc(s.family)}</p></div><span class="ui-num">${M(I.unitPrice({ slug, size }) * qty)}</span></li>`; }).join('')}</ul>`;
  }
  function renderThanks(){
    const o = I.orders.last();
    if (!o) return `<div class="ui-page pg-thankyou">${emptyHTML('No recent order here.', 'Orders placed in this browser show up on this page. Looking for an older one? Track it with its order number.', `<a class="ui-btn ui-btn--clay" href="#/track-order">Track an order</a><a class="ui-btn ui-btn--ghost" href="#/shop">Shop the attars</a>`)}</div>`;
    const first = (o.name || '').split(' ')[0];
    const L = o.lines || {};
    const lead = I.bySlug(o.items[0] && o.items[0][0]) || I.bySlug('mitti');
    return `<div class="ui-page pg-thankyou" style="--liq:${lead.liquid};--scent:${lead.bg}">
      <section class="ty-hero">
        <div class="ty-pour" aria-hidden="true">
          <svg class="ty-pour__svg" viewBox="0 0 200 260">
            <ellipse class="ty-ring ty-ring--1" cx="100" cy="226" rx="20" ry="5"/><ellipse class="ty-ring ty-ring--2" cx="100" cy="226" rx="20" ry="5"/><ellipse class="ty-ring ty-ring--3" cx="100" cy="226" rx="20" ry="5"/>
            <ellipse class="ty-pool" cx="100" cy="226" rx="58" ry="11"/>
            <g class="ty-drop"><path d="M100 8C94 24 70 54 70 76a30 30 0 0 0 60 0C130 54 106 24 100 8z"/><path class="ty-drop__hl" d="M84 74c0-8 5-17 10-22" fill="none" stroke-width="5" stroke-linecap="round"/></g>
          </svg>
          <img class="ty-bottle" src="${lead.cut}" alt="" width="690" height="1220">
        </div>
        <div class="ty-copy">
          <p class="ui-kicker">Order confirmed</p>
          <h1 class="ui-title ty-h">${first ? `Thank you,<br>${esc(first)}.` : 'Thank you.'}</h1>
          <p class="ty-p">Your order is on its way to the packing table in Kannauj. We will email ${o.email ? `<b>${esc(o.email)}</b>` : 'you'} when it leaves.</p>
        </div>
      </section>
      <section class="ty-body ui-wrap">
        <dl class="ty-meta">
          <div><dt>Order number</dt><dd class="ui-num">${esc(o.id)}</dd></div>
          <div><dt>Date</dt><dd>${I.fmtDate(o.date)}</dd></div>
          <div><dt>Total</dt><dd class="ui-num">${M(o.total)}</dd></div>
          <div><dt>Payment</dt><dd>${esc(o.pay || 'UPI')}</dd></div>
        </dl>
        <div class="ty-track">
          <h2 class="ui-h3">Where it is now</h2>
          ${tubeHTML(o.step)}
        </div>
        <div class="ty-grid">
          <div class="ty-items"><h2 class="ui-h3">What is coming</h2>${itemsList(o)}${o.note ? `<p class="ty-note"><span class="ui-mute">Note on the box:</span> ${esc(o.note)}</p>` : ''}</div>
          <div class="ui-panel ty-sum">
            <dl class="ui-sum">
              <div><dt>Subtotal</dt><dd>${M(L.subtotal != null ? L.subtotal : o.total)}</dd></div>
              ${L.bundle ? `<div class="is-save"><dt>Buy more, save more</dt><dd>−${M(L.bundle)}</dd></div>` : ''}
              ${L.coupon ? `<div class="is-save"><dt>Code ${esc(L.couponCode || '')}</dt><dd>−${M(L.coupon)}</dd></div>` : ''}
              <div><dt>${L.express ? 'Express delivery' : 'Delivery'}</dt><dd>${L.delivery ? M(L.delivery) : 'Free'}</dd></div>
              <div class="is-total"><dt>${o.pay === PAY.cod ? 'To pay on delivery' : 'Paid'}</dt><dd>${M(o.total)}</dd></div>
            </dl>
            <div class="cm-ctas cm-ctas--col">
              <a class="ui-btn ui-btn--clay ui-btn--block" href="#/track-order?id=${encodeURIComponent(o.id)}">Track this order</a>
              <a class="ui-btn ui-btn--ghost ui-btn--block" href="#/shop">Keep shopping</a>
            </div>
          </div>
        </div>
      </section>
    </div>`;
  }
  function mountThanks(root){
    const cleanups = [];
    const g = G();
    const hero = root.querySelector('.ty-hero');
    if (hero && g && !RED()){
      const ctx = g.context(() => {
        const tl = g.timeline({ delay: .25 });
        tl.fromTo('.ty-drop', { y: -150, scaleY: 1.25, opacity: 0, transformOrigin: '50% 100%' }, { y: 0, scaleY: 1, opacity: 1, duration: .75, ease: 'power3.in' })
          .to('.ty-drop', { scaleY: .45, scaleX: 1.5, duration: .14, ease: 'power2.out', transformOrigin: '100px 106px' })
          .to('.ty-drop', { y: 140, scaleY: 0, scaleX: 2.2, opacity: 0, duration: .32, ease: 'power2.in' })
          .fromTo('.ty-pool', { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .8, ease: 'elastic.out(1,.5)' }, '-=.22')
          .fromTo('.ty-bottle', { y: 50, opacity: 0, scaleY: .6, filter: 'blur(12px)', transformOrigin: '50% 100%' }, { y: 0, opacity: 1, scaleY: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', clearProps: 'filter' }, '<.1')
          .fromTo('.ty-ring', { scale: .4, opacity: .9, transformOrigin: '50% 50%' }, { scale: 4.2, opacity: 0, duration: 1.6, ease: 'power2.out', stagger: .22 }, '<')
          .fromTo('.ty-copy > *', { y: 28, opacity: 0, filter: 'blur(10px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .08, clearProps: 'all' }, '<.05');
      }, root);
      cleanups.push(() => ctx.revert());
    } else if (hero){ root.querySelector('.ty-drop').style.opacity = 0; }
    cleanups.push(I.reveal(root, '.ty-meta > div, .ty-track, .ty-items, .ty-sum, .cm-empty > *', { delay: 1.1 }));
    fillTubes(root, 1.4);
    dripDrop(root);
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     TRACK  #/track-order
     ===================================================================== */
  function trackResult(o){
    if (!o) return `<div class="ui-msg ui-msg--err cm-trk__err" role="alert">We could not find that order. Check the number on your confirmation email, it starts with IT-.</div>`;
    return `<article class="cm-trk__res">
      <header class="cm-trk__rh"><div><p class="cm-trk__id ui-num">${esc(o.id)}</p><p class="ui-mute">Placed ${I.fmtDate(o.date)}${o.city ? ` · to ${esc(o.city)}` : ''}</p></div>
        <span class="ui-pill ${o.step >= 4 ? 'ui-pill--ok' : 'ui-pill--go'}">${esc(o.status || I.orderSteps[o.step])}</span></header>
      ${tubeHTML(o.step)}
      ${itemsList(o)}
      <p class="cm-trk__tot"><span class="ui-mute">Total</span><span class="ui-num">${M(o.total)}</span></p>
    </article>`;
  }
  function renderTrack(){
    const id = I.query().get('id') || '';
    return `<div class="ui-page pg-track">
      <header class="ui-head">
        <p class="ui-kicker">Order tracking</p>
        <h1 class="ui-title ui-title--md">Where is<br>my attar?</h1>
        <p class="ui-intro">Every order leaves Kannauj in a cedar box tied with red thread. Put in your order number to see where yours is.</p>
      </header>
      <div class="cm-trk ui-wrap">
        <div class="cm-trk__l">
          <form class="ui-form cm-trk__form" novalidate data-trk>
            <div class="ui-row">
              <label class="ui-field" data-f="id"><span>Order number</span><input class="ui-input" name="id" placeholder="IT-20417" autocomplete="off" autocapitalize="characters" value="${esc(id)}"><small class="ui-err" aria-live="polite"></small></label>
              <label class="ui-field"><span>Email <em class="ui-mute">(optional)</em></span><input class="ui-input" name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com"></label>
            </div>
            <div class="cm-trk__go"><button class="ui-btn ui-btn--clay" type="submit">Track order</button><p class="cm-fine">Try <button type="button" class="link-u" data-try="IT-20417">IT-20417</button> or <button type="button" class="link-u" data-try="IT-20388">IT-20388</button>.</p></div>
          </form>
          <div class="cm-trk__out" data-out aria-live="polite"></div>
        </div>
        <figure class="cm-trk__img"><div class="ui-img ui-img--45"><img src="${I.pageImg.track}" alt="Cedar boxes tied with red thread, stacked for dispatch in Kannauj" width="1200" height="1500" loading="lazy"></div>
          <figcaption class="ui-mute">Packed by hand in Bara Bazar, Kannauj. Most orders leave within two working days.</figcaption></figure>
      </div>
    </div>`;
  }
  function mountTrack(root){
    const form = root.querySelector('[data-trk]'), out = root.querySelector('[data-out]');
    const cleanups = [I.reveal(root, '.ui-head > *, .cm-trk__form, .cm-trk__img')];
    const show = id => {
      const o = I.orders.find(id);
      out.innerHTML = trackResult(o);
      const g = G();
      if (g && !RED()) g.fromTo(out.firstElementChild, { opacity: 0, y: 24, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, ease: 'expo.out', clearProps: 'all' });
      fillTubes(out, .25);
    };
    const onSubmit = e => {
      e.preventDefault();
      const v = form.id.value.trim().toUpperCase(); const f = form.id.closest('.ui-field');
      const msg = !v ? 'Add your order number.' : !/^IT-\d{4,6}$/.test(v) ? 'Order numbers look like IT-20417.' : '';
      f.classList.toggle('is-err', !!msg); f.querySelector('.ui-err').textContent = msg;
      if (msg){ form.id.focus(); return; }
      form.id.value = v; show(v);
    };
    const onClick = e => { const t = e.target.closest('[data-try]'); if (!t) return; form.id.value = t.dataset.try; form.requestSubmit(); };
    form.addEventListener('submit', onSubmit); form.addEventListener('click', onClick);
    cleanups.push(() => { form.removeEventListener('submit', onSubmit); form.removeEventListener('click', onClick); });
    if (form.id.value) setTimeout(() => form.requestSubmit(), 450);
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     WISHLIST  #/wishlist
     ===================================================================== */
  function wishBody(){
    const list = I.wishlist.items().map(I.bySlug).filter(Boolean);
    if (!list.length) return emptyHTML('Nothing saved yet.', 'Tap the heart on any attar and it waits for you here, in this browser, for as long as you like.', `<a class="ui-btn ui-btn--clay" href="#/shop">Browse the six attars</a>`);
    return `<ul class="wl-grid">${list.map(s => `<li class="wl-card" data-slug="${s.slug}" style="--scent:${s.bg};--scent-ink:${s.ink};--liq:${s.liquid}">
      <a class="wl-card__media" href="#/attar/${s.slug}" aria-label="${esc(s.full)}"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"><span class="wl-card__fam">${esc(s.family)}</span></a>
      <button type="button" class="wl-card__x" data-wrm aria-label="Remove ${esc(s.name)} from wishlist">${ICON.x}</button>
      <div class="wl-card__meta"><a class="wl-card__name" href="#/attar/${s.slug}">${esc(s.name)}</a><span class="ui-num">${M(s.price)}</span></div>
      <p class="wl-card__line">${esc(s.line)}</p>
      <div class="wl-card__acts"><button type="button" class="ui-btn ui-btn--sm" data-wadd>Add to bag</button><button type="button" class="link-u wl-card__sm" data-wadd12>12 ml · ${M(s.priceSmall)}</button></div>
    </li>`).join('')}</ul>`;
  }
  function renderWish(){
    return `<div class="ui-page pg-wishlist">${acctShell('wishlist', 'Saved for later', 'Wishlist', 'The attars you are thinking about. Add one to the bag when you are ready, or start with the 12 ml.', I.wishlist.count())}</div>`;
  }
  function mountWish(root){
    const main = root.querySelector('[data-main]'), count = root.querySelector('[data-count]');
    const draw = () => { main.innerHTML = wishBody(); count.textContent = I.wishlist.count(); const nav = root.querySelector('.ui-acct__nav'); nav.outerHTML = I.acctNav('wishlist'); };
    main.innerHTML = wishBody();
    const cleanups = [I.bindLogout(root)];
    let busy = false;
    cleanups.push(I.on('wish:change', () => { if (!busy) draw(); }));
    cleanups.push(I.on('cart:change', () => {}));
    const onClick = e => {
      const card = e.target.closest('[data-slug]'); if (!card) return;
      const slug = card.dataset.slug;
      if (e.target.closest('[data-wadd]')){ I.cart.add(slug, { size: '100', from: e.target.closest('button') }); return; }
      if (e.target.closest('[data-wadd12]')){ I.cart.add(slug, { size: '12', from: e.target.closest('button') }); return; }
      if (e.target.closest('[data-wrm]')){
        const g = G();
        if (!g || RED()){ I.wishlist.remove(slug); return; }
        busy = true;
        g.to(card, { opacity: 0, scale: .94, y: 20, filter: 'blur(10px)', duration: .45, ease: 'power2.in', onComplete(){ busy = false; I.wishlist.remove(slug); } });
      }
    };
    root.addEventListener('click', onClick); cleanups.push(() => root.removeEventListener('click', onClick));
    cleanups.push(I.reveal(root, '.ui-head > *, .ui-acct__nav, .wl-card, .cm-empty > *'));
    dripDrop(root);
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     COMPARE  #/compare
     ===================================================================== */
  const ROWS = [
    ['100 ml', s => `<span class="ui-num">${M(s.price)}</span>`],
    ['12 ml travel', s => `<span class="ui-num">${M(s.priceSmall)}</span>`],
    ['Family', s => `<span class="cmp-fam" style="--dot:${s.bg}"><b aria-hidden="true"></b>${esc(s.family)}</span>`],
    ['Top notes', s => esc(s.notes.top.join(', '))],
    ['Heart notes', s => esc(s.notes.heart.join(', '))],
    ['Base notes', s => esc(s.notes.base.join(', '))],
    ['Season', s => esc(s.season)],
    ['On skin', s => `${s.hours} hours`],
    ['Distilled', s => esc(s.distilled)],
    ['Batch', s => `<span class="ui-num">${esc(s.batch)}</span>`],
    ['Yield', s => `${esc(s.input)} → ${esc(s.output)}`]
  ];
  function cmpBody(){
    const list = I.compare.items().map(I.bySlug).filter(Boolean);
    const rest = I.scents.filter(s => !list.includes(s));
    const full = list.length >= 3;
    const picker = `<section class="cmp-pick">
      <div class="cmp-pick__h"><h2 class="ui-h3">${list.length ? 'Add another' : 'Pick up to three'}</h2><p class="ui-mute">${full ? 'Three at a time. Remove one to add another.' : `${3 - list.length} more ${3 - list.length === 1 ? 'slot' : 'slots'} free.`}</p></div>
      <ul class="cmp-pick__list">${rest.map(s => `<li><button type="button" class="cmp-chip" data-cadd="${s.slug}" style="--scent:${s.bg}"${full ? ' disabled' : ''}><span class="cmp-chip__img"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"></span><span>${esc(s.name)}</span><span class="cmp-chip__plus" aria-hidden="true">+</span></button></li>`).join('')}</ul>
    </section>`;
    if (!list.length) return emptyHTML('Nothing to compare yet.', 'Put two or three attars side by side: price, notes, season and how long each one stays on skin.', '') + picker;
    const cols = list.length;
    return `<div class="cmp-scroll" data-lenis-prevent-horizontal tabindex="0" aria-label="Comparison table, scroll sideways on small screens">
      <table class="cmp-tbl" style="--cols:${cols}">
        <caption class="sr-only">Comparing ${list.map(s => s.name).join(', ')}</caption>
        <thead><tr><td class="cmp-corner"></td>${list.map(s => `<th scope="col" class="cmp-head" style="--scent:${s.bg};--scent-ink:${s.ink}">
          <div class="cmp-head__media"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"><button type="button" class="cmp-x" data-crm="${s.slug}" aria-label="Remove ${esc(s.name)} from compare">${ICON.x}</button></div>
          <a class="cmp-head__n" href="#/attar/${s.slug}">${esc(s.name)}</a><p class="cmp-head__l">${esc(s.line)}</p></th>`).join('')}</tr></thead>
        <tbody>${ROWS.map(([k, f]) => `<tr><th scope="row">${k}</th>${list.map(s => `<td>${f(s)}</td>`).join('')}</tr>`).join('')}
          <tr class="cmp-buy"><th scope="row"><span class="sr-only">Add to bag</span></th>${list.map(s => `<td><button type="button" class="ui-btn ui-btn--sm" data-cbuy="${s.slug}" style="--liq:${s.liquid}">Add to bag</button></td>`).join('')}</tr>
        </tbody>
      </table>
    </div>` + picker;
  }
  function renderCompare(){
    return `<div class="ui-page pg-compare">${acctShell('compare', 'Side by side', 'Compare', 'Six attars, six seasons. Line up to three of them and see how they differ, note by note.', I.compare.count())}</div>`;
  }
  function mountCompare(root){
    const main = root.querySelector('[data-main]'), count = root.querySelector('[data-count]');
    main.innerHTML = cmpBody();
    const draw = () => { main.innerHTML = cmpBody(); count.textContent = I.compare.count(); root.querySelector('.ui-acct__nav').outerHTML = I.acctNav('compare'); };
    const cleanups = [I.bindLogout(root), I.on('compare:change', () => {
      draw();
      const g = G(); if (g && !RED()) g.fromTo(main.querySelectorAll('.cmp-head, .cmp-tbl tbody td'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out', stagger: .006, clearProps: 'all' });
    })];
    const onClick = e => {
      const add = e.target.closest('[data-cadd]'), rm = e.target.closest('[data-crm]'), buy = e.target.closest('[data-cbuy]');
      if (add){ const r = I.compare.add(add.dataset.cadd); if (r === 'full') toast('Three at a time. Remove one first.'); return; }
      if (rm){ I.compare.remove(rm.dataset.crm); return; }
      if (buy){ I.cart.add(buy.dataset.cbuy, { size: '100', from: buy }); }
    };
    root.addEventListener('click', onClick); cleanups.push(() => root.removeEventListener('click', onClick));
    cleanups.push(I.reveal(root, '.ui-head > *, .ui-acct__nav, .cmp-scroll, .cmp-pick, .cm-empty > *'));
    dripDrop(root);
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* =====================================================================
     COUPONS  #/coupons
     ===================================================================== */
  function couponsBody(){
    const applied = I.coupon.get();
    return `<ul class="cp-list">${I.coupons.map(c => {
      const used = c.status !== 'active';
      const val = c.type === 'pct' ? `${c.value}<small>%</small>` : `<small>₹</small>${c.value}`;
      const on = applied && applied.code === c.code;
      return `<li class="cp${used ? ' is-used' : ''}${on ? ' is-on' : ''}" data-code="${c.code}">
        <div class="cp__stub"><span class="cp__val${c.type === 'flat' ? ' cp__val--flat' : ''}">${val}</span><span class="cp__off">off</span></div>
        <div class="cp__main">
          <div class="cp__top"><p class="cp__code">${esc(c.code)}</p>${used ? '<span class="ui-pill ui-pill--off">Used</span>' : on ? '<span class="ui-pill ui-pill--ok">In your bag</span>' : '<span class="ui-pill ui-pill--go">Active</span>'}</div>
          <h3 class="cp__t">${nums(esc(c.title))}</h3>
          <p class="cp__d">${esc(c.desc)}</p>
          <p class="cp__meta">${c.min ? `Orders above ${M(c.min)}` : 'Any order'} · ${used ? 'Expired' : 'Valid till'} ${I.fmtDate(c.expires)}</p>
          <div class="cp__acts">
            <button type="button" class="ui-btn ui-btn--ghost ui-btn--sm" data-copy${used ? ' disabled' : ''}>${ICON.copy}<span>Copy code</span></button>
            <button type="button" class="ui-btn ui-btn--sm" data-apply${used || on ? ' disabled' : ''}>${on ? 'Applied' : 'Apply to bag'}</button>
          </div>
        </div>
      </li>`; }).join('')}</ul>
      <p class="cm-fine cp-fine">One code per order. Codes work on top of Buy more, save more.</p>`;
  }
  function renderCoupons(){
    return `<div class="ui-page pg-coupons">${acctShell('coupons', 'Your codes', 'Coupons', 'Codes that are yours to use. Apply one here and it waits in your bag.', I.coupons.filter(c => c.status === 'active').length)}</div>`;
  }
  function mountCoupons(root){
    const main = root.querySelector('[data-main]');
    main.innerHTML = couponsBody();
    const cleanups = [I.bindLogout(root), I.on('cart:change', () => { main.innerHTML = couponsBody(); })];
    const onClick = e => {
      const card = e.target.closest('[data-code]'); if (!card) return;
      const code = card.dataset.code;
      if (e.target.closest('[data-copy]')){
        const b = e.target.closest('[data-copy]');
        copyText(code).then(ok => { toast(ok ? `${code} copied` : `Code: ${code}`); if (ok){ b.querySelector('span').textContent = 'Copied'; b.classList.add('is-done'); setTimeout(() => { if (b.isConnected){ b.querySelector('span').textContent = 'Copy code'; b.classList.remove('is-done'); } }, 1800); } });
        return;
      }
      if (e.target.closest('[data-apply]')){
        if (!I.cart.count()){ toast('Add an attar to the bag first, then apply the code.'); return; }
        const r = I.coupon.apply(code); toast(r.msg);
      }
    };
    root.addEventListener('click', onClick); cleanups.push(() => root.removeEventListener('click', onClick));
    cleanups.push(I.reveal(root, '.ui-head > *, .ui-acct__nav, .cp, .cp-fine'));
    return () => cleanups.forEach(c => { try { c(); } catch(e){} });
  }

  /* ---------- register ---------- */
  I.registerPage('cart', { title: 'Your bag · youssefparfum', render: renderCart, mount: mountCart });
  I.registerPage('checkout', { title: 'Checkout · youssefparfum', render: renderCheckout, mount: mountCheckout });
  I.registerPage('thankyou', { title: 'Thank you · youssefparfum', render: renderThanks, mount: mountThanks });
  I.registerPage('track', { title: 'Track your order · youssefparfum', render: renderTrack, mount: mountTrack });
  I.registerPage('wishlist', { title: 'Wishlist · youssefparfum', render: renderWish, mount: mountWish });
  I.registerPage('compare', { title: 'Compare attars · youssefparfum', render: renderCompare, mount: mountCompare });
  I.registerPage('coupons', { title: 'My coupons · youssefparfum', render: renderCoupons, mount: mountCoupons });
})();
