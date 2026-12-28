/* ITTAR shell: router, "the drop" page transition, intro loader, header, phone menu, cart drawer, toast, footer, 404.
   Owned by SHELL. Depends on gsap, ScrollTrigger, Lenis, js/core.js, js/data.js. */
(function(){
'use strict';
const I = window.ITTAR;
const RED = !!I.reduced;
const app = document.getElementById('app');
const root = document.documentElement;
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const lerp = (a,b,t) => a + (b - a) * t;
const now = () => performance.now();
const esc = s => I.esc(s);
const E = {
  in2: t => t*t, in3: t => t*t*t, out2: t => 1 - (1-t)*(1-t), out3: t => 1 - Math.pow(1-t,3),
  io3: t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2,
  outBack: t => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); }
};
const CLAY = '#B5643C', AMBER = '#C9822F';
function rgb(hex){ const h = hex.replace('#',''); const n = parseInt(h.length === 3 ? h.split('').map(c=>c+c).join('') : h, 16); return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]; }
function lum(hex){ const [r,g,b] = rgb(hex); return .2126*r + .7152*g + .0722*b; }
function el(html){ const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const SVG = {
  bag: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 8.2h14.8l-1.1 12.3H5.7L4.6 8.2z"/><path d="M8.8 8.2V6.6a3.2 3.2 0 0 1 6.4 0v1.6"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.4"/><path d="M15.4 15.4l4.6 4.6"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.4" r="3.9"/><path d="M4.6 20.2c.9-3.7 3.8-5.8 7.4-5.8s6.5 2.1 7.4 5.8"/></svg>',
  heart: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.6s-7.4-4.4-7.4-9.9A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.4 2.3c0 5.5-7.4 9.9-7.4 9.9z"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  drop: c => `<svg viewBox="0 0 20 28" aria-hidden="true"><path d="M10 .8C8.4 4.6 1 12.4 1 18.4a9 9 0 0 0 18 0C19 12.4 11.6 4.6 10 .8z" fill="${c}"/><path d="M5.6 17.4c0-2.4 1.6-5 3-6.6" stroke="rgba(255,255,255,.75)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`
};

/* ======================================================================
   STATE
   ====================================================================== */
const S = { route: null, params: {}, hash: null, cleanup: null, busy: false, pending: false,
  cartOpen: false, menuOpen: false, hidden: false, lastY: 0, intro: false };
I.shell = S;

/* ======================================================================
   LENIS
   ====================================================================== */
if (!RED && window.Lenis){
  try {
    const lenis = new Lenis({ lerp: 0.095, smoothWheel: true, wheelMultiplier: 0.95, touchMultiplier: 1.4 });
    I.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } catch(e){ console.warn('[shell] lenis', e); I.lenis = null; }
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
function lockScroll(on){ if (I.lenis){ on ? I.lenis.stop() : I.lenis.start(); } root.classList.toggle('sh-locked', on); }
function scrollTop(){ if (I.lenis) I.lenis.scrollTo(0, { immediate: true, force: true }); window.scrollTo(0, 0); }

/* ======================================================================
   HEADER
   ====================================================================== */
const header = el(`<header class="sh-hd is-solid" role="banner">
  <div class="sh-hd__in">
    <nav class="sh-hd__l" aria-label="Primary">
      <a class="sh-hd__a" href="#/shop" data-r="shop"><span>Shop</span></a>
      <a class="sh-hd__a" href="#/kannauj" data-r="kannauj"><span>Kannauj</span></a>
      <a class="sh-hd__a" href="#/journal" data-r="journal"><span>Journal</span></a>
      <a class="sh-hd__a" href="#/about" data-r="about"><span>About</span></a>
    </nav>
    <button class="sh-hd__menu" type="button" aria-label="Open menu" aria-expanded="false"><i></i><i></i></button>
    <a class="sh-hd__logo" href="#/" aria-label="youssefparfum, home">youssefparfum</a>
    <div class="sh-hd__r">
      <a class="sh-hd__ic sh-hd__ic--search" href="#/search" data-r="search" aria-label="Search">${SVG.search}</a>
      <a class="sh-hd__ic sh-hd__ic--acct" href="#/account" data-r="account" aria-label="Your account">${SVG.user}</a>
      <a class="sh-hd__ic sh-hd__ic--wish" href="#/wishlist" data-r="wishlist" aria-label="Wishlist, 0 saved">${SVG.heart}<b class="sh-hd__dot" aria-hidden="true">0</b></a>
      <button class="sh-hd__bag" type="button" aria-label="Open bag, 0 items">${SVG.bag}<span class="sh-hd__count" aria-hidden="true">0</span></button>
    </div>
  </div>
</header>`);
(app.parentNode || document.body).insertBefore(header, app); /* #app may sit inside a builder wrapper */
const bagBtn = header.querySelector('.sh-hd__bag');
const countEl = header.querySelector('.sh-hd__count');
const menuBtn = header.querySelector('.sh-hd__menu');
bagBtn.addEventListener('click', () => cart.open());
menuBtn.addEventListener('click', () => S.menuOpen ? closeMenu() : openMenu());

function heroBottom(){
  if (S.route !== 'home') return -1;
  const slot = app.querySelector('[data-slot="hero"]');
  if (!slot) return -1;
  const r = slot.getBoundingClientRect();
  if (r.height < 120) return -1;
  return r.bottom;
}
function updateHeader(){
  const y = window.scrollY;
  const hb = heroBottom();
  const over = hb > 0 && hb > 76 * 0.6;
  header.classList.toggle('is-over', over || S.menuOpen);
  header.classList.toggle('is-solid', !over && !S.menuOpen);
  let dy = y - S.lastY; S.lastY = y;
  if (I.lenis && I.lenis.isScrolling && Math.abs(dy) <= 2) dy = I.lenis.direction * 3;
  if (S.busy || S.cartOpen || S.menuOpen){ setHidden(false); return; }
  if (y > 160 && dy > 2) setHidden(true);
  else if (dy < -2 || y <= 160) setHidden(false);
}
function setHidden(h){ if (h === S.hidden) return; S.hidden = h; header.classList.toggle('is-hidden', h); }
addEventListener('scroll', updateHeader, { passive: true });
if (I.lenis) I.lenis.on('scroll', updateHeader);
addEventListener('resize', updateHeader);
function markActive(){
  const grp = { post:'journal', jcategory:'journal', jauthor:'journal', orders:'account', login:'account', register:'account', forgot:'account', category:'shop', product:'shop' };
  const cur = grp[S.route] || S.route;
  header.querySelectorAll('[data-r]').forEach(a => a.classList.toggle('is-on', a.dataset.r === cur));
}
/* wishlist count on the heart */
function renderWish(){
  const n = I.wishlist ? I.wishlist.count() : 0;
  const w = header.querySelector('.sh-hd__ic--wish');
  w.querySelector('.sh-hd__dot').textContent = n;
  w.classList.toggle('has-n', n > 0);
  w.setAttribute('aria-label', `Wishlist, ${n} saved`);
}
I.on('wish:change', renderWish);

/* ======================================================================
   PHONE MENU (drips in)
   ====================================================================== */
const menu = el(`<div class="sh-menu" aria-hidden="true">
  <svg class="sh-menu__bg" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
  <nav class="sh-menu__nav" aria-label="Menu">
    <a href="#/shop" class="sh-menu__a">Shop</a>
    <a href="#/kannauj" class="sh-menu__a">Kannauj</a>
    <a href="#/journal" class="sh-menu__a">Journal</a>
    <button type="button" class="sh-menu__a sh-menu__bagl">Bag<sup class="sh-menu__n">0</sup></button>
  </nav>
  <nav class="sh-menu__more" aria-label="More">
    <a href="#/about">About</a><a href="#/stores">Stores</a><a href="#/faqs">FAQs</a><a href="#/contact">Contact</a>
    <a href="#/account">Account</a><a href="#/wishlist">Wishlist</a><a href="#/track-order">Track order</a><a href="#/search">Search</a>
  </nav>
  <div class="sh-menu__foot"><p>${esc(I.house.studio)}</p><p>${esc(I.house.hours)}</p></div>
</div>`);
document.body.appendChild(menu);
const menuPath = menu.querySelector('path');
menu.querySelectorAll('.sh-menu__a').forEach(a => {
  const label = a.childNodes[0].textContent;
  a.childNodes[0].replaceWith(...[...label].map(ch => { const s = document.createElement('span'); s.className = 'sh-ch'; s.textContent = ch; return s; }));
});
menu.querySelector('.sh-menu__bagl').addEventListener('click', () => { closeMenu(true); setTimeout(() => cart.open(), 260); });
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeMenu(true)));

/* drip edge path: covers from top down to an edge with hanging drips. p in [0,1] */
function dripPath(W, H, p, seed, dir){
  const n = Math.min(220, Math.max(90, Math.round(W / 8))), drips = [];
  let s = seed;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 7; i++) drips.push({ x: W * (0.05 + 0.9 * rnd()), w: W * (0.035 + 0.05 * rnd()), l: H * (0.06 + 0.16 * rnd()) });
  const maxL = H * 0.24;
  const base = p * (H + maxL + 10) - maxL * (dir < 0 ? 0 : 1) * (1 - p) - 4;
  const grow = Math.sin(Math.PI * clamp(p, 0, 1));
  let d = `M0,0 L${W},0 `;
  for (let i = n; i >= 0; i--){
    const x = W * i / n;
    let y = base + Math.sin(x * 0.012 + p * 6) * 6 * grow;
    for (const k of drips){ const u = (x - k.x) / k.w; if (Math.abs(u) < 1){ const c = 1 - u*u; y += k.l * grow * Math.sqrt(c) * (0.35 + 0.65 * c); } }
    d += `L${x.toFixed(1)},${Math.max(0, y).toFixed(1)} `;
  }
  return d + 'Z';
}
let menuTl = null;
function openMenu(){
  if (S.menuOpen) return;
  S.menuOpen = true; lockScroll(true);
  menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false');
  menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Close menu');
  header.classList.add('is-menu'); updateHeader();
  const W = innerWidth, H = innerHeight, seed = 17;
  const svg = menu.querySelector('svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (menuTl) menuTl.kill();
  const st = { p: 0 };
  const chars = menu.querySelectorAll('.sh-ch, .sh-menu__n');
  menuTl = gsap.timeline();
  if (RED){ menuPath.setAttribute('d', dripPath(W, H, 1, seed)); gsap.set(chars, { opacity: 1, y: 0, scaleY: 1, filter: 'none' }); gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: .2 }); return; }
  menuTl.to(st, { p: 1, duration: .75, ease: 'power2.inOut', onUpdate(){ menuPath.setAttribute('d', dripPath(W, H, st.p, seed)); } }, 0)
    .fromTo(chars, { yPercent: -70, scaleY: 1.7, opacity: 0, filter: 'blur(6px)' },
      { yPercent: 0, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: .9, ease: 'elastic.out(1,0.55)', stagger: { each: .028 } }, .28)
    .fromTo(menu.querySelectorAll('.sh-menu__more a'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: 'power3.out', stagger: .025 }, .5)
    .fromTo(menu.querySelector('.sh-menu__foot'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: 'power3.out' }, .6);
}
function closeMenu(fast){
  if (!S.menuOpen) return;
  S.menuOpen = false;
  menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Open menu');
  header.classList.remove('is-menu');
  const W = innerWidth, H = innerHeight;
  if (menuTl) menuTl.kill();
  const st = { p: 1 };
  const done = () => { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); gsap.set(menu, { clearProps: 'opacity' }); if (!S.cartOpen && !S.busy) lockScroll(false); updateHeader(); };
  if (RED || fast){ gsap.to(menu, { opacity: 0, duration: fast ? .25 : .15, onComplete: done }); return; }
  menuTl = gsap.timeline({ onComplete: done })
    .to(menu.querySelectorAll('.sh-ch'), { yPercent: -40, opacity: 0, duration: .3, ease: 'power2.in', stagger: .008 }, 0)
    .to(st, { p: 0, duration: .55, ease: 'power2.inOut', onUpdate(){ menuPath.setAttribute('d', dripPath(W, H, st.p, 17)); } }, .1);
}
matchMedia('(min-width: 801px)').addEventListener('change', e => { if (e.matches) closeMenu(true); });

/* ======================================================================
   TOAST
   ====================================================================== */
const toasts = el('<div class="sh-toasts" role="status" aria-live="polite"></div>');
document.body.appendChild(toasts);
I.toast = function(msg, opts = {}){
  const t = el(`<div class="sh-toast"><span class="sh-toast__drop">${SVG.drop(opts.color || AMBER)}</span><span></span></div>`);
  t.lastElementChild.textContent = msg;
  toasts.appendChild(t);
  if (RED){ setTimeout(() => t.remove(), opts.ms || 2800); return; }
  gsap.fromTo(t, { y: 24, opacity: 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'power3.out' });
  gsap.to(t, { y: -10, opacity: 0, filter: 'blur(6px)', duration: .45, ease: 'power2.in', delay: (opts.ms || 2800) / 1000, onComplete: () => t.remove() });
};

/* ======================================================================
   CART
   ====================================================================== */
const KEY = 'ittar.cart', FREE = 5000, MAXQ = 10;
function loadCart(){
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(a)) return [];
    return a.filter(x => x && I.bySlug(x.slug)).map(x => { const size = String(x.size) === '12' ? '12' : '100'; return { key: x.slug + ':' + size, slug: x.slug, size, qty: clamp(parseInt(x.qty, 10) || 1, 1, MAXQ) }; });
  } catch(e){ return []; }
}
let items = loadCart();
const unitPrice = it => { const s = I.bySlug(it.slug); return s ? (it.size === '12' ? s.priceSmall : s.price) : 0; };
function commit(){
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch(e){}
  I.emit('cart:change', { items: cart.items(), count: cart.count(), subtotal: cart.subtotal() });
}
let lastPress = null;
const notePress = e => { lastPress = { el: (e.target.closest && e.target.closest('button,a,[role="button"],label')) || e.target, x: e.clientX, y: e.clientY, t: now() }; };
document.addEventListener('pointerdown', notePress, true);
document.addEventListener('click', notePress, true);

const cart = I.cart = {
  FREE,
  add(slug, opts = {}){
    const s = I.bySlug(slug); if (!s) return null;
    const size = String(opts.size || '100') === '12' ? '12' : '100';
    const qty = clamp(parseInt(opts.qty, 10) || 1, 1, MAXQ);
    const key = slug + ':' + size;
    let it = items.find(x => x.key === key);
    if (it) it.qty = clamp(it.qty + qty, 1, MAXQ); else { it = { key, slug, size, qty }; items.push(it); }
    S.justAdded = key;
    holdBadge = true;
    commit();
    S.flying = true;
    flyDrop(s, opts.from, () => { S.flying = false; holdBadge = false; renderBadge(true); if (opts.open !== false || S.openAfterFly) openCart(true); S.openAfterFly = false; });
    return Object.assign({}, it);
  },
  remove(key){ const n = items.length; items = items.filter(x => x.key !== key); if (items.length !== n) commit(); },
  setQty(key, n){ n = parseInt(n, 10) || 0; if (n <= 0) return cart.remove(key); const it = items.find(x => x.key === key); if (!it) return; it.qty = clamp(n, 1, MAXQ); commit(); },
  items(){ return items.map(x => Object.assign({}, x)); },
  count(){ return items.reduce((a, x) => a + x.qty, 0); },
  subtotal(){ return items.reduce((a, x) => a + unitPrice(x) * x.qty, 0); },
  clear(){ items = []; commit(); },
  isOpen(){ return S.cartOpen; },
  open(){ openCart(); }, close(){ closeCart(); }, toggle(){ S.cartOpen ? closeCart() : openCart(); }
};
addEventListener('storage', e => { if (e.key === KEY){ items = loadCart(); I.emit('cart:change', { items: cart.items(), count: cart.count(), subtotal: cart.subtotal() }); } });

let holdBadge = false;
function renderBadge(bump){
  const n = cart.count();
  countEl.textContent = n;
  header.classList.toggle('has-items', n > 0);
  bagBtn.setAttribute('aria-label', `Open bag, ${n} item${n === 1 ? '' : 's'}`);
  menu.querySelector('.sh-menu__n').textContent = n;
  if (bump && !RED){ bagBtn.classList.remove('is-bump'); void bagBtn.offsetWidth; bagBtn.classList.add('is-bump'); }
}

/* drop flies from the add button into the bag */
function flyDrop(s, from, done){
  let sx, sy;
  let src = from || (lastPress && now() - lastPress.t < 2000 ? lastPress.el : null);
  if (src && src.getBoundingClientRect){ const r = src.getBoundingClientRect(); sx = r.left + r.width / 2; sy = r.top + r.height / 2; }
  else if (src && 'x' in src){ sx = src.x; sy = src.y; }
  if (RED || sx == null || (sx === 0 && sy === 0)){ done(); return; }
  setHidden(false);
  const br = bagBtn.getBoundingClientRect();
  const tx = br.left + br.width / 2, ty = br.top + br.height / 2 - 2;
  const d = el(`<div class="sh-fly">${SVG.drop(s.liquid)}</div>`);
  document.body.appendChild(d);
  const cx = (sx + tx) / 2 + (tx > sx ? -60 : 60), cy = Math.min(sy, ty) - Math.max(120, Math.abs(sy - ty) * 0.35);
  const st = { t: 0 };
  let px = sx, py = sy;
  gsap.fromTo(d, { scale: 0.2 }, { scale: 1, duration: .25, ease: 'back.out(3)' });
  gsap.to(st, { t: 1, duration: .78, ease: 'power2.inOut', onUpdate(){
    const t = st.t, u = 1 - t;
    const x = u*u*sx + 2*u*t*cx + t*t*tx, y = u*u*sy + 2*u*t*cy + t*t*ty;
    const vx = x - px, vy = y - py; px = x; py = y;
    const sp = Math.min(Math.hypot(vx, vy) / 18, 1);
    const ang = Math.atan2(vy, vx) * 180 / Math.PI - 90 + 180;
    d.style.transform = `translate(${x - 12}px,${y - 17}px) rotate(${sp > .05 ? ang : 0}deg) scale(${1 - sp * .15},${1 + sp * .45}) scale(${1 - t * .45})`;
  }, onComplete(){ d.remove(); done(); } });
}

/* drawer */
const drawer = el(`<div class="sh-cart" aria-hidden="true">
  <div class="sh-cart__bd"></div>
  <aside class="sh-cart__panel" role="dialog" aria-modal="true" aria-label="Your bag" tabindex="-1">
    <header class="sh-cart__hd"><h2 class="sh-cart__t">Your bag<sup class="sh-cart__c">0</sup></h2>
      <button class="sh-cart__x" type="button" aria-label="Close bag">${SVG.close}</button></header>
    <div class="sh-cart__ship"><p class="sh-cart__shipt"></p>
      <div class="sh-tube" aria-hidden="true"><i class="sh-tube__fill"><b></b></i></div></div>
    <div class="sh-cart__body" data-lenis-prevent><ul class="sh-cart__list"></ul><div class="sh-cart__empty"></div></div>
    <footer class="sh-cart__ft">
      <dl class="sh-cart__sum">
        <div><dt>Subtotal</dt><dd class="sh-cart__sub">₹0</dd></div>
        <div class="sh-cart__sv" hidden><dt>Savings</dt><dd class="sh-cart__save">−₹0</dd></div>
        <div class="sh-cart__dl"><dt>Delivery</dt><dd class="sh-cart__del">Free above ₹5,000</dd></div>
      </dl>
      <p class="sh-cart__note">Packed in a cedar box with a glass dabber. Taxes included.</p>
      <button class="sh-cart__co" type="button"><span>Checkout</span><span class="sh-cart__cot">₹0</span></button>
      <a class="sh-cart__view link-u" href="#/cart">View full bag and apply a coupon</a>
    </footer>
  </aside>
</div>`);
document.body.appendChild(drawer);
const panel = drawer.querySelector('.sh-cart__panel');
const listEl = drawer.querySelector('.sh-cart__list');
const emptyEl = drawer.querySelector('.sh-cart__empty');
const tubeFill = drawer.querySelector('.sh-tube__fill');
drawer.querySelector('.sh-cart__bd').addEventListener('click', () => closeCart());
drawer.querySelector('.sh-cart__x').addEventListener('click', () => closeCart());
drawer.querySelector('.sh-cart__co').addEventListener('click', () => { closeCart(); location.hash = '#/checkout'; });
drawer.querySelector('.sh-cart__view').addEventListener('click', () => closeCart());
const mitti = I.bySlug('mitti');
emptyEl.innerHTML = `<p class="sh-cart__eh">Your bag is empty.</p>
  <p class="sh-cart__ep">Most people start with Mitti, the smell of first rain on hot clay.</p>
  <div class="sh-cart__sug" style="--bg:${mitti.bg}">
    <a href="#/attar/mitti" class="sh-cart__sugimg"><img src="${mitti.cut}" alt="Ittar Mitti bottle" width="690" height="1220"></a>
    <div><a href="#/attar/mitti" class="sh-cart__sugn">Mitti</a><p class="sh-cart__sugl">12 ml discovery size · ${I.money(mitti.priceSmall)}</p>
    <button type="button" class="sh-cart__suga">Add to bag</button></div>
  </div>
  <a href="#/shop" class="sh-cart__all link-u">See all six attars</a>`;
emptyEl.querySelector('.sh-cart__suga').addEventListener('click', e => cart.add('mitti', { size: '12', from: e.currentTarget, open: false }));
emptyEl.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeCart()));

function itemHTML(it){
  const s = I.bySlug(it.slug);
  return `<li class="sh-ci" data-key="${it.key}" style="--bg:${s.bg};--liq:${s.liquid}">
    <a class="sh-ci__img" href="#/attar/${s.slug}" aria-label="${esc(s.full)}"><img src="${s.cut}" alt="" width="690" height="1220"></a>
    <div class="sh-ci__main">
      <div class="sh-ci__top"><a class="sh-ci__name" href="#/attar/${s.slug}">${esc(s.name)}</a><span class="sh-ci__price">${I.money(unitPrice(it) * it.qty)}</span></div>
      <p class="sh-ci__meta">${it.size} ml · ${esc(s.family)}${it.qty > 1 ? ` · ${I.money(unitPrice(it))} each` : ''}</p>
      <div class="sh-ci__row">
        <div class="sh-step" role="group" aria-label="Quantity for ${esc(s.name)}">
          <button type="button" data-q="-1" aria-label="One less">−</button><output>${it.qty}</output><button type="button" data-q="1" aria-label="One more"${it.qty >= MAXQ ? ' disabled' : ''}>+</button>
        </div>
        <button type="button" class="sh-ci__rm">Remove</button>
      </div>
    </div></li>`;
}
function renderCart(){
  const n = cart.count(), sub = cart.subtotal();
  drawer.querySelector('.sh-cart__c').textContent = n;
  drawer.classList.toggle('is-empty', n === 0);
  const prev = new Map([...listEl.children].map(li => [li.dataset.key, li]));
  const keys = items.map(x => x.key);
  // rebuild while keeping order; animate newly added rows
  listEl.innerHTML = items.map(itemHTML).join('');
  listEl.querySelectorAll('.sh-ci').forEach(li => {
    if (!prev.has(li.dataset.key) && S.cartOpen && !RED) gsap.from(li, { opacity: 0, y: 18, filter: 'blur(6px)', duration: .7, ease: 'power3.out', clearProps: 'filter,opacity,transform' });
    else if (S.justAdded === li.dataset.key && !RED){ li.classList.add('is-new'); setTimeout(() => li.classList.remove('is-new'), 1200); }
  });
  S.justAdded = null;
  drawer.querySelector('.sh-cart__sub').textContent = I.money(sub);
  /* the checkout button shows what will actually be paid: bundle saving and any coupon taken off */
  const tt = I.totals ? I.totals() : null;
  const saved = tt ? tt.bundle + tt.coupon : 0;
  drawer.querySelector('.sh-cart__sv').style.display = saved ? '' : 'none';
  drawer.querySelector('.sh-cart__save').textContent = '−' + I.money(saved);
  drawer.querySelector('.sh-cart__cot').textContent = I.money(tt ? tt.total : sub);
  drawer.querySelector('.sh-cart__del').textContent = sub >= FREE ? 'Free' : sub > 0 ? I.money(tt ? tt.delivery : 250) : 'Free above ' + I.money(FREE);
  const left = FREE - sub;
  drawer.querySelector('.sh-cart__shipt').innerHTML = sub >= FREE ? '<b>Free delivery</b> is yours, anywhere in India.'
    : sub > 0 ? `<b>${I.money(left)}</b> away from free delivery.` : `Free delivery on orders above <b>${I.money(FREE)}</b>.`;
  const pct = clamp(sub / FREE, 0, 1);
  drawer.classList.toggle('is-free', pct >= 1);
  const xp = (pct - 1) * 100;
  if (RED || !S.cartOpen) gsap.set(tubeFill, { x: 0, xPercent: xp, overwrite: true });
  else gsap.to(tubeFill, { x: 0, xPercent: xp, duration: 1.5, ease: 'elastic.out(1,0.55)', delay: .15, overwrite: true });
  void keys;
}
listEl.addEventListener('click', e => {
  const li = e.target.closest('.sh-ci'); if (!li) return;
  const key = li.dataset.key; const it = items.find(x => x.key === key); if (!it) return;
  const q = e.target.closest('[data-q]');
  if (q){ const nq = it.qty + parseInt(q.dataset.q, 10); if (nq <= 0) removeRow(li, key); else cart.setQty(key, nq); return; }
  if (e.target.closest('.sh-ci__rm')) removeRow(li, key);
  if (e.target.closest('a')) closeCart();
});
function removeRow(li, key){
  if (RED){ cart.remove(key); return; }
  gsap.timeline({ onComplete: () => cart.remove(key) })
    .to(li, { opacity: 0, x: 40, filter: 'blur(6px)', duration: .35, ease: 'power2.in' })
    .to(li, { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, borderWidth: 0, duration: .35, ease: 'power3.inOut' });
}
I.on('cart:change', () => { renderCart(); if (!holdBadge) renderBadge(false); });

let lastFocus = null;
function openCart(force){
  if (S.cartOpen) return;
  if (S.flying && !force){ S.openAfterFly = true; return; }
  if (S.menuOpen) closeMenu(true);
  S.cartOpen = true; lastFocus = document.activeElement;
  if (!RED) gsap.set(tubeFill, { x: 0, xPercent: -100, overwrite: true });
  renderCart();
  drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
  root.classList.add('sh-cart-open'); lockScroll(true); setHidden(false);
  if (!RED){
    gsap.fromTo(listEl.children, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .7, ease: 'power3.out', stagger: .06, delay: .15, clearProps: 'opacity,transform' });
  }
  setTimeout(() => panel.focus({ preventScroll: true }), 60);
}
function closeCart(){
  if (!S.cartOpen) return;
  S.cartOpen = false;
  drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
  root.classList.remove('sh-cart-open');
  if (!S.menuOpen && !S.busy) lockScroll(false);
  if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){ if (S.cartOpen) closeCart(); else if (S.menuOpen) closeMenu(); }
  if (e.key === 'Tab' && S.cartOpen){
    const f = [...panel.querySelectorAll('a[href],button:not([disabled]),input')].filter(x => x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === panel)){ e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
  }
});

/* ======================================================================
   FOOTER (minimal: wordmark + one link row + baseline)
   ====================================================================== */
const H = I.house;
/* the wordmark doubles as a shelf: one attar per letter. Mogra is the sixth and is not shown here. */
const NAV = [['#/shop','Shop'],['#/kannauj','Kannauj'],['#/journal','Journal'],['#/about','About'],['#/stores','Stores'],['#/contact','Contact'],['#/faqs','FAQs'],['#/privacy','Privacy']];

const footer = el(`<footer class="sh-ft" role="contentinfo">
  <div class="sh-ft__shelf">${I.scents.map(s => `
    <a class="sh-sh" href="#/attar/${s.slug}" style="--sc:${s.bg}">
      <span class="sh-sh__stage">
        <img class="sh-sh__b" src="${s.cut}" alt="" width="690" height="1220" loading="lazy" decoding="async">
        <span class="sh-sh__refl" aria-hidden="true"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy" decoding="async"></span>
      </span>
      <span class="sh-sh__n">${esc(s.name)}</span>
    </a>`).join('')}</div>

  <div class="sh-ft__in">
    <p class="sh-ft__logo">youssefparfum</p>
    <nav class="sh-ft__nav" aria-label="Footer">${NAV.map(([h, t]) => `<a class="link-u" href="${h}">${t}</a>`).join('')}</nav>
  </div>

  <div class="sh-ft__base">
    <span>&copy; 2026 youssefparfum. ${esc(H.founded)}.</span>
    <span>${esc(H.address)}</span>
    <span>Prices in &#8377;, delivered across India in a cedar box.</span>
  </div>
</footer>`);
/* CTA band above the footer: a photo, not another bottle. Hidden mid-purchase (see shell.css). */
const cta = el(`<section class="sh-cta" aria-labelledby="sh-cta-h">
  <div class="sh-cta__ph"><img src="${I.asset('assets/img/footer-roof.webp')}" alt="Rose petals drying on a Kannauj rooftop before distillation" width="1122" height="1402" loading="lazy" decoding="async"></div>
  <div class="sh-cta__tx">
    <p class="sh-cta__k">Not sure which one?</p>
    <h2 class="sh-cta__h" id="sh-cta-h">Wear it for a week before you choose.</h2>
    <p class="sh-cta__p">Every attar comes in a 12 ml discovery size from ${I.money(Math.min(...I.scents.map(s => s.priceSmall)))}. Or smell all six at our shops in Kannauj, Mumbai and New Delhi.</p>
    <div class="sh-cta__a"><a class="btn btn--light" href="#/shop">Shop the 12 ml sizes</a><a class="link-u sh-cta__l" href="#/stores">Find a store</a></div>
  </div>
</section>`);
document.body.appendChild(cta);
document.body.appendChild(footer);

/* liquid wordmark: text mask texture + ripple shader */
const Mark = (function(){
  const wrap = footer.querySelector('.sh-ft__mark'), cv = footer.querySelector('.sh-ft__cv');
  let gl, prog, tex, U = {}, W = 0, Hh = 0, dpr = 1, raf = 0, visible = false, t0 = now(), ok = false;
  const pts = []; // {x,y,t,a}
  const st = { level: 1.08, tilt: 0, tv: 0, lastX: null, lastT: 0, nextRain: 0 };
  const vs = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const fs = `precision highp float;
  varying vec2 v; uniform sampler2D T; uniform vec2 R; uniform float tm, lv, tl; uniform vec4 P[12];
  uniform vec3 cA, cB, cG;
  float rip(vec2 p){ float h=0.; for(int i=0;i<12;i++){ vec4 q=P[i]; if(q.w<=0.) continue; float age=q.z; float d=length(p-q.xy);
    float fr=age*560.; float env=exp(-age*1.5)*q.w*smoothstep(fr+30.,fr-90.,d)*exp(-d*.0028);
    h+=env*sin(d*.05-age*15.);} return h; }
  void main(){
    vec2 p=vec2(v.x,1.-v.y)*R;
    float h=rip(p), hx=rip(p+vec2(2.,0.)), hy=rip(p+vec2(0.,2.));
    vec2 g=vec2(hx-h,hy-h)*.5;
    vec2 q=p+g*46.;
    vec2 uv=q/R;
    float m=texture2D(T,uv).a;
    float x=p.x/R.x;
    float L=lv*R.y+tl*(x-.5)*R.y+5.*sin(x*13.+tm*1.5)+3.5*sin(x*29.-tm*2.2)+h*7.;
    float inL=smoothstep(L-1.2,L+1.2,q.y);
    float dep=clamp((q.y-L)/(R.y*.7),0.,1.);
    vec3 n=normalize(vec3(-g*26.,1.));
    float sp=pow(max(dot(n,normalize(vec3(-.35,-.55,1.))),0.),26.);
    vec3 liq=mix(cA,cB,smoothstep(0.,1.,dep));
    liq+=vec3(1.,.86,.62)*exp(-abs(q.y-L)/2.2)*.55*inL;
    liq+=sp*.55*inL;
    liq*=.92+.08*sin(q.x*.006+q.y*.01+tm*.7);
    float rim=clamp(m-texture2D(T,uv+vec2(-2.,-2.)/R).a,0.,1.);
    vec3 glass=cG*(.16+rim*.75)+sp*.35;
    float ga=.16+rim*.7+sp*.2;
    vec3 col=mix(glass,liq,inL);
    float a=m*mix(clamp(ga,0.,1.),1.,inL);
    gl_FragColor=vec4(col*a,a);
  }`;
  function sh(type, src){ const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function init(){
    try {
      gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return;
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['T','R','tm','lv','tl','P','cA','cB','cG'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.uniform3fv(U.cA, rgb('#D99A46')); gl.uniform3fv(U.cB, rgb('#8E4321')); gl.uniform3fv(U.cG, rgb('#B5643C'));
      ok = true; wrap.classList.add('is-gl');
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; wrap.classList.remove('is-gl'); });
    } catch(e){ console.warn('[shell] footer gl', e); ok = false; }
  }
  function layout(){
    if (!ok) return;
    const cw = wrap.clientWidth;
    dpr = Math.min(devicePixelRatio || 1, 2);
    // measure text
    const m = document.createElement('canvas').getContext('2d');
    m.font = '600 200px Fraunces';
    const mt = m.measureText('youssefparfum');
    const asc = mt.actualBoundingBoxAscent || 140, wid = (mt.actualBoundingBoxRight + mt.actualBoundingBoxLeft) || mt.width;
    const fsz = 200 * (cw * 0.965) / wid;
    const cap = asc * fsz / 200;
    W = cw; Hh = Math.round(cap * 0.80 + cw * 0.012);
    wrap.style.height = Hh + 'px';
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const x = c.getContext('2d');
    x.scale(dpr, dpr);
    x.font = `600 ${fsz}px Fraunces`; x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = '#fff';
    x.fillText('youssefparfum', W / 2, cw * 0.012 + cap);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(U.R, W, Hh);
    draw();
  }
  function addPt(x, y, a){ pts.unshift({ x, y, t: now(), a }); if (pts.length > 12) pts.length = 12; }
  function draw(){
    if (!ok) return;
    const t = now();
    const arr = new Float32Array(48);
    pts.forEach((p, i) => { const age = (t - p.t) / 1000; arr.set([p.x, p.y, age, age < 4 ? p.a : 0], i * 4); });
    gl.uniform4fv(U.P, arr);
    gl.uniform1f(U.tm, (t - t0) / 1000);
    gl.uniform1f(U.lv, st.level);
    gl.uniform1f(U.tl, st.tilt);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(){
    raf = 0;
    if (!visible || document.hidden || !ok) return;
    const t = now();
    // slosh spring
    st.tv += (-st.tilt) * 0.035; st.tv *= 0.93; st.tilt += st.tv; st.tilt = clamp(st.tilt, -0.22, 0.22);
    // rain: random drops fall into the letters
    if (t > st.nextRain){ addPt(W * (0.08 + Math.random() * 0.84), Hh * (st.level + 0.05 + Math.random() * 0.3), 0.7 + Math.random() * 0.5); st.nextRain = t + 900 + Math.random() * 1500; }
    draw();
    raf = requestAnimationFrame(loop);
  }
  function kick(){ if (!raf && visible && !document.hidden && ok) raf = requestAnimationFrame(loop); }
  function fill(){
    if (!ok) return;
    if (RED){ st.level = 0.42; draw(); return; }
    gsap.fromTo(st, { level: 1.08 }, { level: 0.42, duration: 2.4, ease: 'power2.out' });
    st.tv += 0.05;
  }
  return {
    start(){
      if (!wrap || !cv) return;
      init(); if (!ok) return;
      const ready = (document.fonts && document.fonts.load) ? document.fonts.load('600 200px Fraunces').catch(() => {}) : Promise.resolve();
      ready.then(() => { layout(); });
      let filled = false;
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.isIntersecting;
        if (visible && !filled){ filled = true; fill(); }
        kick();
      }), { rootMargin: '80px' }).observe(wrap);
      document.addEventListener('visibilitychange', kick);
      let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(layout, 150); });
      const onMove = e => {
        const r = cv.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top, t = now();
        if (st.lastX != null){
          const dt = Math.max(t - st.lastT, 8), vx = (x - st.lastX) / dt;
          st.tv += clamp(vx, -3, 3) * 0.010;
          const p0 = pts[0];
          if (!p0 || Math.hypot(p0.x - x, p0.y - y) > 34 || t - p0.t > 140) addPt(x, y, clamp(0.45 + Math.abs(vx) * 0.5, 0.45, 1.25));
        }
        st.lastX = x; st.lastT = t; kick();
      };
      wrap.addEventListener('pointermove', onMove);
      wrap.addEventListener('pointerleave', () => { st.lastX = null; });
      wrap.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); addPt(e.clientX - r.left, e.clientY - r.top, 1.5); st.tv += 0.04; kick(); });
      // route change: drain and refill when next seen
      I.on('route:after', () => { filled = false; gsap.killTweensOf(st); st.level = 1.08; pts.length = 0; });
    },
    debug(){ return { ok, W, Hh, level: st.level }; }
  };
})();

/* ======================================================================
   THE DROP: page transition (WebGL metaball liquid)
   ====================================================================== */
const Drop = (function(){
  let cv, gl, prog, U = {}, ok = null, W = 0, Hh = 0, dpr = 1;
  let labelWrap, label;
  const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const fs = `#extension GL_OES_standard_derivatives : enable
  precision highp float;
  uniform vec2 uR; uniform float uD, uT, uSeed;
  uniform vec4 uDrop; uniform vec3 uDS; uniform vec3 uNeck; uniform vec4 uPool; uniform vec3 uJet; uniform vec3 uDrain;
  uniform vec3 uDeep, uLiq;
  float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
  float hs(float n){ return fract(sin(n)*43758.5453); }
  float ucap(vec2 p,float r1,float r2,float h){ p.x=abs(p.x); float b=(r1-r2)/h; float a=sqrt(max(1.-b*b,0.)); float k=dot(p,vec2(-b,a));
    if(k<0.) return length(p)-r1; if(k>a*h) return length(p-vec2(0.,h))-r2; return dot(p,vec2(a,b))-r1; }
  float seg(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h); }
  float field(vec2 p){
    if(uDrain.y>.5){
      float L=uDrain.x;
      float sy=L+13.*sin(p.x*.010+uT*5.2+uSeed)+7.*sin(p.x*.026-uT*7.4+1.3);
      float d=sy-p.y;
      for(int i=0;i<8;i++){
        float fi=float(i);
        float x=uR.x*(.04+.92*hs(fi*12.99+uSeed));
        float w=9.+26.*hs(fi*78.23+uSeed);
        float len=uR.y*(.06+.30*hs(fi*39.4+uSeed))*smoothstep(0.,.55,uDrain.z);
        vec2 q=vec2(p.x-x,(L+40.)-p.y);
        d=smin(d,ucap(q,w,w*.82,len+40.),24.);
      }
      return d;
    }
    float d=1e5;
    if(uDS.z>.5){
      vec2 q=p-uDrop.xy; q.y=-q.y; q/=uDS.xy;
      d=ucap(q,uDrop.z,uDrop.z*.16,max(uDrop.w,.01))*min(uDS.x,uDS.y);
    }
    if(uNeck.z>.5){
      float dx=(p.x-uDrop.x)/(uR.x*.11);
      float top=p.y-uNeck.x*max(1.-dx*dx,0.)-1.5;
      float nd=seg(p,vec2(uDrop.x,-30.),uDrop.xy)-uNeck.y;
      d=smin(d,smin(nd,top,26.),16.);
    }
    if(uPool.z>0.){
      vec2 q=p-uPool.xy; float a=atan(q.y,q.x); float l=length(q); float R=uPool.z;
      float wob=.085*sin(3.*a+uT*2.3+uSeed)+.05*sin(5.*a-uT*3.1+uSeed*2.)+.03*sin(9.*a+uT*4.6)+.018*sin(15.*a-uT*6.);
      float pd=l-R*(1.+wob*smoothstep(10.,140.,R));
      for(int i=0;i<11;i++){
        float fi=float(i);
        float ang=fi*.5712+uSeed+.3*sin(fi*7.31);
        float lead=(.12+.3*hs(fi*12.9898+uSeed))*(1.-uPool.w*.85);
        float dist=R*(1.+lead)+8.*(1.-uPool.w);
        vec2 c=uPool.xy+vec2(cos(ang),sin(ang))*dist;
        float rr=(3.+7.*hs(fi*78.233+uSeed))*(1.+R*.012);
        pd=smin(pd,length(p-c)-rr,rr*1.5+8.);
      }
      d=smin(d,pd,20.);
    }
    if(uJet.z>.5){
      vec2 tip=uPool.xy-vec2(0.,uJet.x);
      float jd=seg(p,uPool.xy,tip)-uJet.y*.55;
      float ball=length(p-tip+vec2(0.,uJet.y*.4))-uJet.y;
      d=smin(d,smin(jd,ball,8.),12.);
    }
    return d;
  }
  void main(){
    vec2 p=vec2(gl_FragCoord.x,uR.y*uD-gl_FragCoord.y)/uD;
    float d=field(p);
    float a=smoothstep(.9,-.9,d);
    float bev=15.;
    vec3 n=vec3(0.,0.,1.);
    if(d<2.&&d>-bev-3.){
      float e=2.2;
      float h=sqrt(clamp(-d/bev,0.,1.));
      float hx=sqrt(clamp(-field(p+vec2(e,0.))/bev,0.,1.));
      float hy=sqrt(clamp(-field(p+vec2(0.,e))/bev,0.,1.));
      vec2 g=vec2(hx-h,hy-h)/e;
      n=normalize(vec3(-g*bev*.9,1.));
    }
    vec3 Ld=normalize(vec3(-.5,-.66,.72));
    float edge=1.-n.z;
    vec2 nd=n.xy/max(length(n.xy),1e-4);
    vec2 ld=normalize(Ld.xy);
    float lit=dot(nd,ld);
    float sp=pow(max(dot(n,normalize(Ld+vec3(0.,0.,1.))),0.),64.);
    float sp2=pow(max(dot(n,normalize(vec3(.6,.5,1.))),0.),22.);
    vec3 col=mix(uDeep,uLiq,.22+.18*(1.-p.y/uR.y));
    col*=.95+.07*sin(p.x*.0045+p.y*.007+uT*1.4)*sin(p.y*.003-uT*.9+p.x*.002);
    col=mix(col,min(uLiq*1.35+.06,vec3(1.)),clamp(-lit,0.,1.)*edge*.95);
    col*=mix(1.,.55,clamp(lit,0.,1.)*edge);
    col+=sp*.95+sp2*.12*edge;
    col+=vec3(1.)*smoothstep(-3.,-.6,d)*smoothstep(.6,-.6,d)*.08;
    float sh=(1.-a)*.2*exp(-max(d,0.)/7.);
    gl_FragColor=vec4(col*a,a+sh);
  }`;
  function init(){
    if (ok !== null) return ok;
    cv = el('<canvas class="sh-drop" aria-hidden="true"></canvas>');
    labelWrap = el('<div class="sh-droplabel" aria-hidden="true"><span></span></div>');
    label = labelWrap.firstElementChild;
    document.body.appendChild(cv); document.body.appendChild(labelWrap);
    try {
      gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl || !gl.getExtension('OES_standard_derivatives')) throw new Error('no webgl/derivatives');
      const mk = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      prog = gl.createProgram(); gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['uR','uD','uT','uSeed','uDrop','uDS','uNeck','uPool','uJet','uDrain','uDeep','uLiq'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
      ok = true;
    } catch(e){ console.warn('[shell] drop gl fallback', e); ok = false; }
    addEventListener('resize', size);
    size();
    return ok;
  }
  function size(){
    W = innerWidth; Hh = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    if (!cv) return;
    cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
    if (ok){ gl.viewport(0, 0, cv.width, cv.height); }
  }
  /* geometry for time t (s) of the fill phase */
  const T = { form: .11, fall: .27, splash: .06, flood: .27 };
  T.impact = T.form + T.fall; T.cover = T.impact + T.splash + T.flood;
  function geom(t, seed){
    const cx = W / 2, r = clamp(Math.min(W, Hh) * 0.03, 15, 30);
    const Iy = Hh * 0.56;
    const Rmax = Math.hypot(Math.max(cx, W - cx), Math.max(Iy, Hh - Iy)) * 1.32 + 60;
    const g = { drop: [cx, -100, r, 0], ds: [1, 1, 0], neck: [-10, 0, 0], pool: [cx, Iy, 0, 0], jet: [0, 0, 0] };
    if (t < T.form){
      const u = E.out2(t / T.form);
      const y = lerp(-r * 0.6, r * 1.9, u);
      g.drop = [cx, y, r * lerp(.55, 1, u), r * 0.5 * u]; g.ds = [1, 1, 1];
      g.neck = [lerp(2, 9, u), r * lerp(.75, .12, E.in2(u)), 1];
    } else if (t < T.impact){
      const u = (t - T.form) / T.fall;
      const y = lerp(r * 1.9, Iy, E.in2(u));
      const v = u;
      g.drop = [cx, y, r, r * (0.55 + 2.3 * v)]; g.ds = [1 - 0.12 * v, 1 + 0.06 * v, 1];
      const film = clamp(1 - u * 3.2, 0, 1);
      if (film > 0) g.neck = [9 * film, r * 0.12 * (1 - E.out2(Math.min(u * 6, 1))), 1];
    } else if (t < T.cover){
      const k = t - T.impact;
      const sq = clamp(k / 0.07, 0, 1);
      if (sq < 1){ g.drop = [cx, Iy, r * (1 - 0.35 * sq), r * 2.8 * (1 - sq)]; g.ds = [1 + 0.9 * E.out2(sq), 1 - 0.55 * E.out2(sq), 1]; }
      let R;
      if (k < T.splash){ R = r * 2.4 * E.out2(k / T.splash); }
      else { const u = (k - T.splash) / T.flood; R = r * 2.4 + (Rmax - r * 2.4) * (0.18 * u + 0.82 * u * u * u); }
      g.pool = [cx, Iy, Math.max(R, 0.01), clamp((k - T.splash) / T.flood, 0, 1)];
      const ju = clamp((k - 0.015) / 0.2, 0, 1);
      if (ju > 0 && ju < 1) g.jet = [r * 5.2 * Math.sin(Math.PI * ju), r * 0.42, 1];
    } else {
      g.pool = [cx, Iy, Rmax, 1];
    }
    return g;
  }
  function draw(g, time, seed, drain, deep, liq){
    gl.uniform2f(U.uR, W, Hh); gl.uniform1f(U.uD, dpr); gl.uniform1f(U.uT, time); gl.uniform1f(U.uSeed, seed);
    gl.uniform4fv(U.uDrop, g.drop); gl.uniform3fv(U.uDS, g.ds); gl.uniform3fv(U.uNeck, g.neck);
    gl.uniform4fv(U.uPool, g.pool); gl.uniform3fv(U.uJet, g.jet); gl.uniform3fv(U.uDrain, drain || [0, 0, 0]);
    gl.uniform3fv(U.uDeep, deep); gl.uniform3fv(U.uLiq, liq);
    gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const DRAIN = .42;
  function drainL(u){ const maxDrip = Hh * 0.36 + 40; return lerp(-40, Hh + maxDrip + 60, E.in2(u) * 0.85 + u * 0.15); }
  function colors(c){
    const deep = rgb(c.deep), liq = rgb(c.liq);
    return { deep, liq };
  }
  /* run: resolves after drain; calls swap() when fully covered */
  function run(c, swap){
    init();
    const seed = Math.random() * 6.28;
    const col = colors(c);
    label.textContent = c.label || '';
    label.style.fontSize = c.label && c.label.length > 9 ? 'clamp(40px,9.5vw,150px)' : '';
    label.style.color = c.ink;
    labelWrap.style.clipPath = 'inset(0 0 0 0)';
    cv.classList.add('is-on'); labelWrap.classList.add('is-on');
    if (!ok){
      // fallback: colour fade
      cv.style.background = c.deep;
      return new Promise(res => {
        gsap.fromTo(cv, { opacity: 0 }, { opacity: 1, duration: .35, ease: 'power2.out', onComplete: async () => {
          await swap();
          gsap.to(cv, { opacity: 0, duration: .45, delay: .05, ease: 'power2.in', onComplete: () => { cv.classList.remove('is-on'); labelWrap.classList.remove('is-on'); cv.style.background = ''; res(); } });
        } });
      });
    }
    return new Promise(res => {
      const t0 = now();
      let phase = 'fill', tD = 0, swapping = false;
      gsap.set(label, { opacity: 0, y: 30, filter: 'blur(12px)' });
      const frame = () => {
        const t = (now() - t0) / 1000;
        if (phase === 'fill'){
          draw(geom(Math.min(t, T.cover), seed), t, seed, null, col.deep, col.liq);
          if (t > T.cover - 0.2 && !label._in){ label._in = true; gsap.to(label, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .45, ease: 'power3.out' }); }
          if (t >= T.cover && !swapping){
            swapping = true;
            draw(geom(T.cover, seed), t, seed, null, col.deep, col.liq);
            Promise.resolve(swap()).then(() => { requestAnimationFrame(() => { phase = 'drain'; tD = now(); requestAnimationFrame(frame); }); });
            return;
          }
          if (!swapping) requestAnimationFrame(frame);
        } else {
          const u = clamp((now() - tD) / 1000 / DRAIN, 0, 1);
          const L = drainL(u);
          draw(geom(T.cover, seed), t, seed, [L, 1, u], col.deep, col.liq);
          labelWrap.style.clipPath = `inset(${Math.max(0, L + 10).toFixed(1)}px 0 0 0)`;
          label.style.transform = `translateY(${(Math.max(0, L) * 0.55).toFixed(1)}px)`;
          if (u < 1) requestAnimationFrame(frame);
          else {
            gl.clear(gl.COLOR_BUFFER_BIT);
            cv.classList.remove('is-on'); labelWrap.classList.remove('is-on'); label._in = false;
            label.style.transform = ''; gsap.set(label, { clearProps: 'all' });
            res();
          }
        }
      };
      requestAnimationFrame(frame);
    });
  }
  /* QA helper: render one still frame. t in seconds of the fill (0..T.cover) or drain u (1+u) */
  function preview(t, c){
    init(); if (!ok) return false;
    const col = colors(c || { deep: CLAY, liq: AMBER });
    cv.classList.add('is-on');
    if (t <= T.cover) draw(geom(t, 1.7), t, 1.7, null, col.deep, col.liq);
    else { const u = clamp(t - T.cover, 0, 1); draw(geom(T.cover, 1.7), t, 1.7, [drainL(u), 1, u], col.deep, col.liq); }
    return true;
  }
  function hide(){ if (cv){ cv.classList.remove('is-on'); } }
  return { run, preview, hide, T, DRAIN };
})();

/* ======================================================================
   404
   ====================================================================== */
I.registerPage('notfound', {
  title: 'Evaporated · youssefparfum',
  render(){
    const m = I.bySlug('mitti');
    return `<section class="pg-notfound" style="--liq:${m.liquid}">
      <div class="pg-notfound__num" aria-label="404">
        <span class="pg-notfound__d">4</span>
        <span class="pg-notfound__b"><img src="${m.cut}" alt="" width="690" height="1220"><i class="pg-notfound__drip"></i></span>
        <span class="pg-notfound__d">4</span>
      </div>
      <div class="pg-notfound__txt">
        <h1 class="pg-notfound__h">This page<br>evaporated.</h1>
        <p class="pg-notfound__p">Attar left uncapped slowly disappears into the air. The page you were looking for went the same way.</p>
        <div class="pg-notfound__ctas"><a class="btn" href="#/shop">Back to the attars</a><a class="link-u pg-notfound__home" href="#/">Home</a></div>
      </div>
    </section>`;
  },
  mount(el){
    if (RED) return null;
    const ctx = gsap.context(() => {
      gsap.from('.pg-notfound__d, .pg-notfound__b', { yPercent: 30, opacity: 0, filter: 'blur(10px)', duration: 1, ease: 'power3.out', stagger: .08, delay: .1 });
      gsap.from('.pg-notfound__h, .pg-notfound__p, .pg-notfound__ctas', { y: 28, opacity: 0, filter: 'blur(10px)', duration: .9, ease: 'power3.out', stagger: .08, delay: .3 });
      gsap.to('.pg-notfound__b img', { rotate: 7, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }, el);
    return () => ctx.revert();
  }
});

/* ======================================================================
   ROUTER
   ====================================================================== */
function parse(hash){
  const h = (hash || '').replace(/^#\/?/, '').split('?')[0].replace(/\/$/, '');
  for (const [pat, name] of I.routeTable){
    const a = pat.split('/'), b = h.split('/');
    if (a.length !== b.length) continue;
    const params = {}; let okk = true;
    a.forEach((s, i) => { if (s.startsWith(':')) params[s.slice(1)] = decodeURIComponent(b[i] || ''); else if (s !== b[i]) okk = false; });
    if (okk) return { name, params };
  }
  return { name: h ? 'notfound' : 'home', params: {} };
}
function resolve(r){
  if (r.name === 'product' && !I.bySlug(r.params.slug)) return { name: 'notfound', params: {} };
  if (!I.pages[r.name]){
    if (r.name === 'notfound' || !I.routeTable.some(x => x[1] === r.name)) return { name: 'notfound', params: {} };
    const nm = r.name.charAt(0).toUpperCase() + r.name.slice(1);
    I.pages[r.name] = { title: nm + ' · youssefparfum', render: () => `<section class="pg-pending" style="min-height:100vh;padding-top:var(--header-h)"></section>` };
  }
  return r;
}
function titleOf(def, params){
  try { const t = typeof def.title === 'function' ? def.title(params) : def.title; if (t) return t; } catch(e){}
  return 'youssefparfum';
}
function routeColor(r){
  if (r.name === 'product'){ const s = I.bySlug(r.params.slug); return { deep: s.bg, liq: s.liquid, ink: s.ink, label: s.name }; }
  if (r.name === 'category' && I.families.includes(r.params.family)){ const s = I.scents.find(x => x.family === r.params.family); return { deep: s.bg, liq: s.liquid, ink: s.ink, label: r.params.family }; }
  const labels = { home: 'youssefparfum', shop: 'Shop', kannauj: 'Kannauj', notfound: '', cart: 'Bag', checkout: 'Checkout', thankyou: 'Thank you', track: 'Track',
    wishlist: 'Wishlist', compare: 'Compare', coupons: 'Coupons', account: 'Account', orders: 'Orders', login: 'Log in', register: 'Welcome', forgot: '',
    about: 'About', faqs: 'FAQs', contact: 'Contact', stores: 'Stores', privacy: 'Privacy', comingsoon: 'Kesar', journal: 'Journal', post: '', jcategory: 'Journal', jauthor: 'Journal', search: 'Search' };
  return { deep: CLAY, liq: AMBER, ink: '#FFFFFF', label: labels[r.name] != null ? labels[r.name] : '' };
}
function render(r){
  if (S.cleanup){ try { S.cleanup(); } catch(e){ console.error('[shell] cleanup', e); } S.cleanup = null; }
  const def = I.pages[r.name];
  S.route = r.name; S.params = r.params; S.hash = location.hash;
  root.dataset.route = r.name;
  let html = '';
  try { html = def.render(r.params) || ''; } catch(e){ console.error('[shell] render ' + r.name, e); }
  app.innerHTML = `<main class="page" data-page="${r.name}" id="main">${html}</main>`;
  scrollTop();
  document.title = titleOf(def, r.params);
  try { const c = def.mount ? def.mount(app.firstElementChild, r.params) : null; S.cleanup = typeof c === 'function' ? c : null; }
  catch(e){ console.error('[shell] mount ' + r.name, e); }
  markActive();
  setHidden(false); S.lastY = 0;
  /* ScrollTrigger restores its remembered scroll on refresh; clear it so every page opens at the top */
  if (ScrollTrigger.clearScrollMemory) ScrollTrigger.clearScrollMemory('manual');
  ScrollTrigger.refresh();
  scrollTop();
  updateHeader();
  requestAnimationFrame(() => { ScrollTrigger.refresh(); scrollTop(); updateHeader(); });
  I.emit('route:after', { name: r.name, params: r.params });
}
async function navigate(){
  if (S.busy){ S.pending = true; return; }
  const r = resolve(parse(location.hash));
  if (S.cartOpen) closeCart();
  if (S.menuOpen) closeMenu(true);
  if (S.route && r.name === S.route && JSON.stringify(r.params) === JSON.stringify(S.params)){ S.hash = location.hash; return; }
  S.busy = true; lockScroll(true); root.classList.add('sh-busy');
  try {
    if (RED){
      await new Promise(res => gsap.to(app, { opacity: 0, duration: .1, onComplete: res }));
      render(r);
      await new Promise(res => gsap.to(app, { opacity: 1, duration: .1, onComplete: res }));
    } else {
      await Drop.run(routeColor(r), () => render(r));
    }
  } catch(e){ console.error('[shell] nav', e); render(r); }
  S.busy = false; root.classList.remove('sh-busy');
  if (!S.cartOpen && !S.menuOpen) lockScroll(false);
  updateHeader();
  if (S.pending){ S.pending = false; if (location.hash !== S.hash) navigate(); }
}
addEventListener('hashchange', navigate);
/* clicking a link to the page you are on: glide to top */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#/"], a[href="#"]');
  if (!a || e.metaKey || e.ctrlKey) return;
  const href = a.getAttribute('href');
  const target = href === '#' ? '#/' : href;
  const cur = location.hash || '#/';
  if (target === cur || (target === '#/' && (cur === '#' || cur === ''))){
    e.preventDefault();
    if (I.lenis) I.lenis.scrollTo(0, { duration: 1.2 }); else window.scrollTo({ top: 0, behavior: RED ? 'auto' : 'smooth' });
  }
});

/* ======================================================================
   INTRO LOADER: ITTAR fills with amber from the bottom, then lifts away
   ====================================================================== */
function wantIntro(){
  if (RED) return false;
  if (/[?&]intro(hold)?\b/.test(location.search) || /[?&]intro\b/.test(location.hash)) return true;
  if (/[?&]nointro\b/.test(location.search)) return false;
  try { return !sessionStorage.getItem('ittar.intro'); } catch(e){ return true; }
}
function intro(){
  return new Promise(resolveIntro => {
    try { sessionStorage.setItem('ittar.intro', '1'); } catch(e){}
    const ld = el(`<div class="sh-ld" aria-hidden="true">
      <svg class="sh-ld__bg" preserveAspectRatio="none"><path/></svg>
      <div class="sh-ld__in">
        <svg class="sh-ld__word" viewBox="-450 20 1900 320">
          <defs>
            <clipPath id="sh-ld-clip"><text class="sh-ld__t" x="500" y="250" text-anchor="middle">youssefparfum</text></clipPath>
            <linearGradient id="sh-ld-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7A955"/><stop offset=".45" stop-color="#C9822F"/><stop offset="1" stop-color="#8E4321"/></linearGradient>
          </defs>
          <text class="sh-ld__t sh-ld__o" x="500" y="250" text-anchor="middle">youssefparfum</text>
          <g clip-path="url(#sh-ld-clip)"><path class="sh-ld__w2" fill="#E7A955" fill-opacity=".42"/><path class="sh-ld__w1" fill="url(#sh-ld-g)"/><path class="sh-ld__men" fill="rgba(255,232,190,.75)"/></g>
        </svg>
        <p class="sh-ld__cap">Distilled in Kannauj</p>
      </div>
    </div>`);
    document.body.appendChild(ld);
    root.classList.add('sh-intro');
    lockScroll(true);
    const word = ld.querySelector('.sh-ld__word');
    const w1 = ld.querySelector('.sh-ld__w1'), w2 = ld.querySelector('.sh-ld__w2'), men = ld.querySelector('.sh-ld__men');
    const bgp = ld.querySelector('.sh-ld__bg path');
    const Wv = innerWidth, Hv = innerHeight;
    ld.querySelector('.sh-ld__bg').setAttribute('viewBox', `0 0 ${Wv} ${Hv}`);
    bgp.setAttribute('d', `M0,0 H${Wv} V${Hv} H0 Z`);
    const fontReady = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('600 200px Fraunces'), new Promise(r => setTimeout(r, 700))]) : Promise.resolve();
    fontReady.catch(() => {}).then(() => {
      let bb = { x: -450, y: 60, width: 1900, height: 240 };
      try {
        const b = ld.querySelector('.sh-ld__o').getBBox();
        const mc = document.createElement('canvas').getContext('2d'); mc.font = '600 260px Fraunces';
        const mm = mc.measureText('youssefparfum');
        const asc = mm.actualBoundingBoxAscent || 190, desc = Math.max(0, mm.actualBoundingBoxDescent || 0);
        if (b.width) bb = { x: b.x, y: 250 - asc, width: b.width, height: asc + desc };
      } catch(e){}
      const pad = 6;
      word.setAttribute('viewBox', `${bb.x - pad} ${bb.y - pad} ${bb.width + pad * 2} ${bb.height + pad * 2}`);
      const x0 = bb.x - pad, x1 = bb.x + bb.width + pad, top = bb.y - 4, bot = bb.y + bb.height + 2;
      const N = 48;
      const wave = (lvl, amp, ph, k) => { let d = `M${x0},${bot + 20} `; for (let i = 0; i <= N; i++){ const x = lerp(x0, x1, i / N); const y = lvl + Math.sin(i / N * Math.PI * k + ph) * amp + Math.sin(i / N * Math.PI * k * 2.3 - ph * 1.7) * amp * .35; d += `L${x.toFixed(1)},${y.toFixed(1)} `; } return d + `L${x1},${bot + 20} Z`; };
      const line = (lvl, amp, ph, k) => { let d = ''; for (let i = 0; i <= N; i++){ const x = lerp(x0, x1, i / N); const y = lvl + Math.sin(i / N * Math.PI * k + ph) * amp + Math.sin(i / N * Math.PI * k * 2.3 - ph * 1.7) * amp * .35; d += (i ? 'L' : 'M') + `${x.toFixed(1)},${y.toFixed(1)} `; } for (let i = N; i >= 0; i--){ const x = lerp(x0, x1, i / N); const y = lvl + 2.2 + Math.sin(i / N * Math.PI * k + ph) * amp + Math.sin(i / N * Math.PI * k * 2.3 - ph * 1.7) * amp * .35; d += `L${x.toFixed(1)},${y.toFixed(1)} `; } return d + 'Z'; };
      const st = { p: 0, ph: 0 };
      const upd = () => {
        const h = bb.height;
        const lvl = lerp(bot + 8, top - 14, st.p);
        const amp = h * 0.045 * (0.4 + Math.sin(Math.PI * clamp(st.p, 0, 1)) * 0.9);
        w2.setAttribute('d', wave(lvl - h * 0.02, amp * 1.1, st.ph + 1.9, 3));
        w1.setAttribute('d', wave(lvl, amp, st.ph, 2.4));
        men.setAttribute('d', line(lvl, amp, st.ph, 2.4));
      };
      upd();
      gsap.set(ld.querySelector('.sh-ld__in'), { opacity: 1 });
      document.querySelectorAll('.sh-ld--static').forEach(n => n.remove()); /* hand over from the pre-script copy */
      const lift = { p: 1 };
      const tl = gsap.timeline({ onComplete(){ ld.remove(); root.classList.remove('sh-intro'); if (!S.busy && !S.cartOpen) lockScroll(false); S.intro = false; I.introDone = true; I.emit('intro:done'); } });
      S.introTl = tl;
      /* the word and caption are on screen from the first frame (the static copy in the page markup paints them before any script) */
      tl.set([word, ld.querySelector('.sh-ld__cap')], { opacity: 1 }, 0)
        .to(st, { p: 1, duration: 1.2, ease: 'power1.inOut', onUpdate: upd }, .1)
        .to(st, { ph: 9, duration: 1.4, ease: 'none', onUpdate: upd }, .1)
        .add(() => { I.emit('intro:lift'); header.classList.add('sh-hd--in'); }, 1.32)
        .to(ld.querySelector('.sh-ld__in'), { y: -Hv * 0.35, opacity: 0, filter: 'blur(6px)', duration: .62, ease: 'power3.in' }, 1.3)
        .to(lift, { p: 0, duration: .72, ease: 'power3.inOut', onUpdate(){ bgp.setAttribute('d', dripPath(Wv, Hv, lift.p, 41)); } }, 1.36);
      if (/[?&]introhold\b/.test(location.search)) tl.pause();
      resolveIntro();
    });
  });
}

/* ======================================================================
   NEWSLETTER POPUP: "Wait. Before you leave." (exit intent, once per session)
   ====================================================================== */
const Popup = (function(){
  const SKIP = ['checkout', 'thankyou', 'cart', 'login', 'register', 'forgot'];
  let shown = false, node = null, armedAt = now();
  const seen = () => { try { return !!sessionStorage.getItem('ittar.popup'); } catch(e){ return false; } };
  const mark = () => { try { sessionStorage.setItem('ittar.popup', '1'); } catch(e){} };
  function can(){ return !shown && !seen() && !S.busy && !S.cartOpen && !S.menuOpen && !S.intro && !SKIP.includes(S.route) && now() - armedAt > 8000; }
  function open(force){
    if (!force && !can()) return;
    shown = true; mark();
    node = el(`<div class="sh-pop" role="dialog" aria-modal="true" aria-labelledby="sh-pop-h">
      <div class="sh-pop__bd" data-x></div>
      <div class="sh-pop__card">
        <button class="sh-pop__x" type="button" aria-label="Close" data-x>${SVG.close}</button>
        <figure class="sh-pop__img"><img src="${I.pageImg.popup}" alt="A cedar box of three attars in dried rose petals" width="1024" height="1024"></figure>
        <div class="sh-pop__txt">
          <h2 class="sh-pop__h" id="sh-pop-h">Wait. Before<br>you leave.</h2>
          <p class="sh-pop__p">Take 30% off your first order of ₹3,000 or more. Leave your email and we will also write when the next batch comes off the deg.</p>
          <div class="sh-pop__code"><span>Your code</span><b>RAIN30</b><button type="button" class="sh-pop__copy">Copy</button></div>
          <form class="sh-pop__form" novalidate>
            <label class="sr-only" for="sh-pop-email">Email address</label>
            <input id="sh-pop-email" class="ui-input" type="email" placeholder="Your email" autocomplete="email" inputmode="email">
            <button class="ui-btn ui-btn--clay" type="submit">Keep the code</button>
          </form>
          <p class="sh-pop__msg" aria-live="polite"></p>
          <button type="button" class="sh-pop__no link-u" data-x>No thanks, I will pay full price</button>
        </div>
      </div>
    </div>`);
    document.body.appendChild(node); lockScroll(true);
    const card = node.querySelector('.sh-pop__card'), bd = node.querySelector('.sh-pop__bd');
    const prevFocus = document.activeElement;
    const close = () => {
      document.removeEventListener('keydown', onKey);
      const fin = () => { node.remove(); node = null; if (!S.busy && !S.cartOpen && !S.menuOpen) lockScroll(false); try { prevFocus && prevFocus.focus(); } catch(e){} };
      if (RED) return fin();
      gsap.to(card, { y: 30, opacity: 0, filter: 'blur(8px)', duration: .35, ease: 'power2.in' });
      gsap.to(bd, { opacity: 0, duration: .4, onComplete: fin });
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    node.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', close));
    node.querySelector('.sh-pop__copy').addEventListener('click', e => {
      const b = e.currentTarget;
      const ok = () => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText('RAIN30').then(ok, ok); else ok();
    });
    const form = node.querySelector('form'), msg = node.querySelector('.sh-pop__msg');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const v = form.querySelector('input').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)){ msg.textContent = 'That email does not look right yet.'; msg.className = 'sh-pop__msg is-err'; return; }
      msg.textContent = 'Saved. RAIN30 works at checkout for the next 30 days.'; msg.className = 'sh-pop__msg is-ok';
      form.querySelector('button').disabled = true;
      setTimeout(close, 1800);
    });
    if (!RED){
      gsap.fromTo(bd, { opacity: 0 }, { opacity: 1, duration: .45 });
      gsap.fromTo(card, { y: 40, opacity: 0, filter: 'blur(12px)', scale: .97 }, { y: 0, opacity: 1, filter: 'blur(0px)', scale: 1, duration: .8, ease: 'expo.out', clearProps: 'filter,transform' });
      gsap.fromTo(node.querySelector('.sh-pop__img img'), { scale: 1.12 }, { scale: 1, duration: 1.6, ease: 'expo.out' });
    }
    setTimeout(() => { try { node.querySelector('.sh-pop__x').focus({ preventScroll: true }); } catch(e){} }, 50);
  }
  /* desktop: cursor leaves through the top edge. phone: after 45 s of browsing */
  document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY <= 4) open(); });
  if (I.touch) setTimeout(function tick(){ if (can()) open(); else if (!shown && !seen()) setTimeout(tick, 15000); }, 45000);
  if (/[?&]popup\b/.test(location.search)) setTimeout(() => open(true), 1200);
  return { open: () => open(true) };
})();
I.shell.popup = Popup;

/* ======================================================================
   BOOT
   ====================================================================== */
function boot(){
  renderBadge(false);
  renderWish();
  renderCart();
  Mark.start();
  const first = resolve(parse(location.hash));
  S.intro = wantIntro();
  if (!S.intro) document.querySelectorAll('.sh-ld--static').forEach(n => n.remove());
  if (S.intro) intro();
  else { I.introDone = true; }
  render(first);
  if (!S.intro && !RED) gsap.fromTo(header, { yPercent: -100 }, { yPercent: 0, duration: .9, ease: 'power3.out', delay: .1, clearProps: 'transform' });
}
I.shell.preview = (t, c) => Drop.preview(t, c);
I.shell.hidePreview = () => Drop.hide();
I.shell.drop = Drop;
I.shell.mark = Mark;
boot();
})();
