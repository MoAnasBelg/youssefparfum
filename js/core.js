(function(){
  const L = {};
  const I = window.ITTAR = {
    scents: [], pages:{}, homeSections:{}, cart:null, lenis:null,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    touch: matchMedia('(hover: none)').matches,
    /* asset paths: a hosted build (WordPress media library) sets window.ITTAR_ASSET_MAP = { 'assets/img/x.webp': 'https://...' }.
       Without a map the relative path is used, so the plain static folder keeps working. */
    asset(p){ const m = window.ITTAR_ASSET_MAP; return (m && m[p]) || p; },
    bySlug(s){ return I.scents.find(x => x.slug === s); },
    money(n){ return '₹' + Math.round(n).toLocaleString('en-IN'); },
    routeTable: [ ['shop','shop'], ['attar/:slug','product'], ['kannauj','kannauj'] ],
    registerPage(name, def){ I.pages[name] = def; },
    registerHomeSection(name, def){ I.homeSections[name] = def; },
    on(e, fn){ (L[e] = L[e] || []).push(fn); return () => { L[e] = L[e].filter(f => f !== fn); }; },
    emit(e, d){ (L[e] || []).forEach(fn => { try { fn(d); } catch(err){ console.error(err); } }); },
    esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); },
    /* shared product card. Shop agent owns its look in css/pages/shop.css (.pcard) and may attach ITTAR.fx.liquid to .pcard__media */
    productCard(s, opts = {}){
      const lazy = opts.eager ? '' : ' loading="lazy"';
      return `<a class="pcard" href="#/attar/${s.slug}" data-slug="${s.slug}" style="--scent:${s.bg};--scent-ink:${s.ink};--liquid:${s.liquid}">
        <div class="pcard__media"><img class="pcard__bottle" src="${s.bottle}" alt="${I.esc(s.full)} bottle" width="1200" height="1500"${lazy}>
          <img class="pcard__mood" src="${s.mood}" alt="" aria-hidden="true" width="2000" height="1125" loading="lazy"></div>
        <div class="pcard__meta"><span class="pcard__name">${I.esc(s.name)}</span><span class="pcard__price">${I.money(s.price)}</span></div>
        <div class="pcard__line">${I.esc(s.line)}</div></a>`;
    },
    fx: {}
  };
})();
