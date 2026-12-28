/* journal pages: owned by the journal agent.
   Routes: #/journal · #/journal/:slug · #/journal/category/:cat · #/journal/author/:author · #/search?q= */
(function(){
  'use strict';
  const I = window.ITTAR;
  const esc = s => I.esc(s);
  const RED = !!I.reduced;
  const nf = () => I.pages.notfound;
  const byDate = (a, b) => b.date.localeCompare(a.date);
  const posts = () => I.journal.slice().sort(byDate);
  const catOf = p => I.jcat(p.cat) || { slug: p.cat, name: p.cat };
  const authOf = p => I.author(p.author) || { slug: '', name: '', role: '', img: '' };

  /* ---------- shared bits ---------- */
  /* one SVG filter per page for the watery hover on post images */
  const WATER = id => `<svg class="jr-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="${id}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;

  function meta(p, opts = {}){
    const a = authOf(p);
    return `<p class="jr-meta">${opts.noAuthor ? '' : `<a class="link-u" href="#/journal/author/${a.slug}">${esc(a.name)}</a><i aria-hidden="true">·</i>`}<time datetime="${p.date}">${esc(I.fmtDate(p.date))}</time><i aria-hidden="true">·</i><span>${p.mins} min read</span></p>`;
  }
  function media(p, cls, eager){
    return `<a class="jr-media ui-img ${cls || 'ui-img--32'}" href="#/journal/${p.slug}" tabindex="-1" aria-hidden="true">
      <img src="${p.img}" alt="" width="1672" height="941"${eager ? '' : ' loading="lazy"'}></a>`;
  }
  function card(p, opts = {}){
    const c = catOf(p);
    return `<article class="jr-card jr-rv">
      ${media(p, 'ui-img--32', opts.eager)}
      <div class="jr-card__body">
        <a class="jr-cat link-u" href="#/journal/category/${c.slug}">${esc(c.name)}</a>
        <h3 class="jr-card__t"><a href="#/journal/${p.slug}">${esc(p.title)}</a></h3>
        <p class="jr-card__d">${esc(p.dek)}</p>
        ${meta(p, opts)}
      </div>
    </article>`;
  }
  function chips(active){
    const all = [['', 'All', I.journal.length]].concat(I.jcats.map(c => [c.slug, c.name, I.journal.filter(p => p.cat === c.slug).length]));
    return `<nav class="jr-chips" aria-label="Journal categories">${all.map(([s, n, k]) =>
      `<a class="jr-chip${s === active ? ' is-on' : ''}" href="${s ? '#/journal/category/' + s : '#/journal'}"${s === active ? ' aria-current="page"' : ''}><span>${esc(n)}</span><i>${k}</i></a>`).join('')}</nav>`;
  }
  function strip(){
    return `<section class="jr-strip jr-rv" aria-label="Newsletter">
      <div class="jr-strip__in">
        ${I.dropSVG('#C9822F', 'jr-strip__drop')}
        <div class="jr-strip__copy"><h2 class="jr-strip__h">New stories when the degs are lit.</h2>
          <p class="jr-strip__p">About one letter a month: the harvest, the batch, and what Ramesh smelled first.</p></div>
        <form class="jr-nl" novalidate>
          <label class="sr-only" for="jr-nl-in">Email address</label>
          <input id="jr-nl-in" class="ui-input" type="email" placeholder="you@example.com" autocomplete="email" inputmode="email">
          <button class="ui-btn ui-btn--clay" type="submit">Subscribe</button>
          <p class="jr-nl__msg" aria-live="polite"></p>
        </form>
      </div>
    </section>`;
  }
  function bindNewsletter(root){
    const fn = e => {
      const f = e.target.closest('.jr-nl'); if (!f) return; e.preventDefault();
      const inp = f.querySelector('input'), msg = f.querySelector('.jr-nl__msg'), v = inp.value.trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      f.classList.toggle('is-err', !ok); f.classList.toggle('is-ok', ok);
      msg.textContent = ok ? 'You are on the list. The next letter leaves Kannauj soon.' : (v ? 'That email does not look right.' : 'Add your email first.');
      if (ok) inp.value = '';
    };
    root.addEventListener('submit', fn); return () => root.removeEventListener('submit', fn);
  }
  /* watery ripple on hover of any .jr-media inside root */
  function bindWater(root, id){
    if (RED || !window.gsap || matchMedia('(hover: none)').matches) return () => {};
    const disp = root.querySelector(`#${id} feDisplacementMap`), turb = root.querySelector(`#${id} feTurbulence`);
    if (!disp) return () => {};
    const st = { s: 0, f: 0 }; let cur = null, tw = null;
    const draw = () => { disp.setAttribute('scale', st.s.toFixed(2)); turb.setAttribute('baseFrequency', `${(0.012 + st.f * .006).toFixed(4)} ${(0.02 + st.f * .01).toFixed(4)}`); };
    const over = e => {
      const m = e.target.closest('.jr-media'); if (!m || m === cur) return;
      if (cur) cur.querySelector('img').style.filter = '';
      cur = m; const img = m.querySelector('img'); img.style.filter = `url(#${id})`;
      if (tw) tw.kill(); st.s = 0; st.f = 0;
      tw = gsap.timeline({ onUpdate: draw, onComplete(){ if (cur === m){ img.style.filter = ''; } } })
        .to(st, { s: 22, f: 1, duration: .45, ease: 'power2.out' })
        .to(st, { s: 0, f: 0, duration: 1.1, ease: 'sine.inOut' });
    };
    const out = e => { const m = e.target.closest('.jr-media'); if (m && m === cur && !m.contains(e.relatedTarget)){ cur = null; } };
    root.addEventListener('pointerover', over); root.addEventListener('pointerout', out);
    return () => { root.removeEventListener('pointerover', over); root.removeEventListener('pointerout', out); if (tw) tw.kill(); };
  }
  function bindCards(root){
    const offs = [];
    if (I.fx && I.fx.liquid) root.querySelectorAll('.pcard').forEach(c => {
      const s = I.bySlug(c.dataset.slug), m = c.querySelector('.pcard__media');
      if (s && m) offs.push(I.fx.liquid(m, { image: s.bottle, hoverImage: s.mood }));
    });
    return () => offs.forEach(f => { try { f(); } catch(_){} });
  }
  const join = fs => () => fs.forEach(f => { try { f && f(); } catch(_){} });

  /* =====================================================================
     JOURNAL LISTING  #/journal
     ===================================================================== */
  I.registerPage('journal', {
    title: 'Journal · youssefparfum',
    render(){
      const [lead, ...rest] = posts(); const c = catOf(lead);
      return `<div class="ui-page pg-journal">${WATER('jr-w')}
        <header class="ui-head">
          <p class="ui-kicker">Notes from Kannauj</p>
          <h1 class="ui-title jr-rv">Journal<sup>${I.journal.length}</sup></h1>
          <p class="ui-intro jr-rv">Stories from the degs, the rose fields and the old attar lanes. Written by the people who make every bottle.</p>
        </header>
        <div class="ui-wrap">${chips('')}</div>
        <article class="jr-lead ui-wrap">
          ${media(lead, 'jr-lead__img', true)}
          <div class="jr-lead__body jr-rv">
            <a class="jr-cat link-u" href="#/journal/category/${c.slug}">${esc(c.name)}</a>
            <h2 class="jr-lead__t"><a href="#/journal/${lead.slug}">${esc(lead.title)}</a></h2>
            <p class="jr-lead__d">${esc(lead.dek)}</p>
            ${meta(lead)}
            <a class="ui-btn jr-lead__cta" href="#/journal/${lead.slug}">Read the story</a>
          </div>
        </article>
        <section class="jr-grid ui-wrap" aria-label="More stories">${rest.map(p => card(p)).join('')}</section>
        ${strip()}
      </div>`;
    },
    mount(root){
      return join([I.reveal(root, '.jr-rv, .jr-lead__img'), bindWater(root, 'jr-w'), bindNewsletter(root)]);
    }
  });

  /* =====================================================================
     CATEGORY  #/journal/category/:cat
     ===================================================================== */
  I.registerPage('jcategory', {
    title: p => { const c = I.jcat(p && p.cat); return c ? `${c.name} · Journal · youssefparfum` : 'Evaporated · youssefparfum'; },
    render(params){
      const c = I.jcat(params.cat); if (!c) return nf().render();
      const list = posts().filter(p => p.cat === c.slug);
      return `<div class="ui-page pg-jcategory">${WATER('jc-w')}
        <header class="ui-head">
          <nav class="ui-crumbs" aria-label="Breadcrumb"><a class="link-u" href="#/journal">Journal</a><span aria-hidden="true">/</span><span>${esc(c.name)}</span></nav>
          <h1 class="ui-title jr-rv">${esc(c.name)}<sup>${list.length}</sup></h1>
          <p class="ui-intro jr-rv">${esc(c.line)}</p>
        </header>
        <div class="ui-wrap">${chips(c.slug)}</div>
        ${list.length ? `<section class="jr-grid jr-grid--cat ui-wrap" aria-label="${esc(c.name)} stories">${list.map((p, i) => card(p, { eager: i < 2 })).join('')}</section>`
          : `<div class="ui-empty">${I.dropSVG()}<p class="ui-empty__h">Nothing here yet.</p><p class="ui-empty__p">The next ${esc(c.name.toLowerCase())} story is still in the deg.</p><a class="ui-btn" href="#/journal">All stories</a></div>`}
        ${strip()}
      </div>`;
    },
    mount(root, params){
      if (!I.jcat(params.cat)) return nf().mount ? nf().mount(root) : null;
      return join([I.reveal(root, '.jr-rv'), bindWater(root, 'jc-w'), bindNewsletter(root)]);
    }
  });

  /* =====================================================================
     AUTHOR  #/journal/author/:author
     ===================================================================== */
  I.registerPage('jauthor', {
    title: p => { const a = I.author(p && p.author); return a ? `${a.name} · Journal · youssefparfum` : 'Evaporated · youssefparfum'; },
    render(params){
      const a = I.author(params.author); if (!a) return nf().render();
      const list = posts().filter(p => p.author === a.slug);
      const cats = [...new Set(list.map(p => catOf(p).name))];
      return `<div class="ui-page pg-jauthor">${WATER('ja-w')}
        <section class="ja-card ui-wrap">
          <figure class="ja-card__img ui-img ui-img--45 jr-rv"><img src="${a.img}" alt="Portrait of ${esc(a.name)}" width="1200" height="1500"></figure>
          <div class="ja-card__body">
            <nav class="ui-crumbs jr-rv" aria-label="Breadcrumb"><a class="link-u" href="#/journal">Journal</a><span aria-hidden="true">/</span><span>Authors</span></nav>
            <h1 class="ui-title ui-title--md jr-rv">${esc(a.name)}</h1>
            <p class="ja-card__role jr-rv">${esc(a.role)}</p>
            <p class="ja-card__bio jr-rv">${esc(a.bio)}</p>
            <dl class="ja-stats jr-rv">
              <div><dt>Stories</dt><dd class="ui-num">${list.length}</dd></div>
              <div><dt>Writes about</dt><dd>${esc(cats.join(', '))}</dd></div>
              <div><dt>Latest</dt><dd>${list[0] ? esc(I.fmtDate(list[0].date)) : '—'}</dd></div>
            </dl>
          </div>
        </section>
        <div class="ja-head ui-wrap"><h2 class="ui-h2 jr-rv">Stories by ${esc(a.name.split(' ')[0])}</h2></div>
        <section class="jr-grid ui-wrap" aria-label="Stories by ${esc(a.name)}">${list.map(p => card(p, { noAuthor: true })).join('')}</section>
        ${strip()}
      </div>`;
    },
    mount(root, params){
      if (!I.author(params.author)) return nf().mount ? nf().mount(root) : null;
      return join([I.reveal(root, '.jr-rv'), bindWater(root, 'ja-w'), bindNewsletter(root)]);
    }
  });

  /* =====================================================================
     POST  #/journal/:slug
     ===================================================================== */
  const NAMES = [['Priya S.', 'Lucknow'], ['Rahul M.', 'Bengaluru'], ['Fatima Z.', 'Hyderabad'], ['Dev K.', 'Pune'], ['Nisha A.', 'Jaipur'], ['Omar B.', 'Mumbai']];
  const SEEDC = {
    'how-we-bake-the-rain': ['I grew up near Kannauj and never knew this is how mitti attar was made. Now I need to smell the eleventh day.', 'Is the clay always from the same pond? Curious whether the smell changes year to year.'],
    'four-tonnes-before-breakfast': ['Four tonnes for one kilo explains the price completely. Thank you for being honest about it.', 'The brass balance detail made me smile. My grandfather had the same one.'],
    'the-house-that-cools-itself': ['We still hang a khus chik in Jodhpur every May. That smell is summer.', 'Is Khus good for office wear? It sounds lighter than the others.'],
    'one-drop-three-places': ['Pressing instead of rubbing changed how long it lasts on me. Small thing, big difference.', 'Does the same rule apply to Oudh Kamrup? It feels heavier.'],
    'picking-mogra-after-dark': ['An hour early smells green, an hour late smells of tea. I love that someone is paying this much attention.', 'Buying gajra will never be the same again.'],
    'why-oud-soaks-for-a-month': ['The fermentation step is new to me. That sweet note finally makes sense.', 'Fourteen days of slow fire. Worth it.']
  };
  const ckey = s => 'ittar.comments.' + s;
  function loadC(s){ try { const a = JSON.parse(localStorage.getItem(ckey(s)) || '[]'); return Array.isArray(a) ? a : []; } catch(e){ return []; } }
  function seeded(p, i0){
    const t = SEEDC[p.slug] || [];
    return t.map((txt, i) => { const [n, c] = NAMES[(i0 + i * 2) % NAMES.length]; return { name: n, city: c, text: txt, date: p.date, seed: true }; });
  }
  function commentHTML(c){
    const ini = esc(String(c.name).trim().charAt(0).toUpperCase() || 'A');
    return `<li class="jp-c"><span class="jp-c__av" aria-hidden="true">${ini}</span><div class="jp-c__b">
      <p class="jp-c__n"><b>${esc(c.name)}</b>${c.city ? `<span>${esc(c.city)}</span>` : ''}<time>${esc(I.fmtDate(c.date))}</time></p>
      <p class="jp-c__t">${esc(c.text)}</p></div></li>`;
  }
  function bodyHTML(p){
    return p.body.map(([k, t]) => k === 'h' ? `<h2 class="jp-h jr-rv">${esc(t)}</h2>`
      : k === 'q' ? `<blockquote class="jp-q jr-rv"><p>${esc(t)}</p><cite>${esc(authOf(p).name)}</cite></blockquote>`
      : `<p class="jp-p jr-rv">${esc(t)}</p>`).join('');
  }
  I.registerPage('post', {
    title: p => { const x = I.post(p && p.slug); return x ? `${x.title} · Journal · youssefparfum` : 'Evaporated · youssefparfum'; },
    render(params){
      const p = I.post(params.slug); if (!p) return nf().render();
      const all = posts(), i = all.findIndex(x => x.slug === p.slug);
      const prev = all[i + 1], next = all[i - 1];
      const a = authOf(p), c = catOf(p), s = I.bySlug(p.scent);
      const popular = all.filter(x => x.slug !== p.slug).slice(0, 4);
      const comments = seeded(p, i).concat(loadC(p.slug));
      const url = location.href.split('#')[0] + '#/journal/' + p.slug;
      const enc = encodeURIComponent;
      return `<div class="ui-page pg-post">${WATER('jp-w')}
        <header class="jp-head ui-wrap">
          <nav class="ui-crumbs jr-rv" aria-label="Breadcrumb"><a class="link-u" href="#/journal">Journal</a><span aria-hidden="true">/</span><a class="link-u" href="#/journal/category/${c.slug}">${esc(c.name)}</a></nav>
          <h1 class="jp-title jr-rv">${esc(p.title)}</h1>
          <p class="jp-dek jr-rv">${esc(p.dek)}</p>
          <div class="jp-by jr-rv">
            <a class="jp-by__av" href="#/journal/author/${a.slug}" aria-label="${esc(a.name)}"><img src="${a.img}" alt="" width="1200" height="1500"></a>
            <div><a class="jp-by__n link-u" href="#/journal/author/${a.slug}">${esc(a.name)}</a>${meta(p, { noAuthor: true })}</div>
          </div>
        </header>
        <figure class="jp-hero ui-wrap"><div class="jr-media ui-img ui-img--169"><img src="${p.img}" alt="${esc(p.title)}" width="1672" height="941"></div></figure>
        <div class="jp-layout ui-wrap">
          <article class="jp-art">
            <div class="jp-body">${bodyHTML(p)}</div>
            ${s ? `<section class="jp-scent jr-rv" style="--scent:${s.bg};--scent-ink:${s.ink};--liq:${s.liquid}" aria-label="The attar in this story">
              <div class="jp-scent__card">${I.productCard(s)}</div>
              <div class="jp-scent__copy">
                <p class="ui-label">The attar in this story</p>
                <h2 class="ui-h3">${esc(s.full)}</h2>
                <p class="jp-scent__l">${esc(s.line)}</p>
                <div class="jp-scent__btns">
                  <button type="button" class="ui-btn" data-add="100">Add 100 ml · ${I.money(s.price)}</button>
                  <button type="button" class="ui-btn ui-btn--ghost" data-add="12">12 ml · ${I.money(s.priceSmall)}</button>
                </div>
              </div>
            </section>` : ''}
            <div class="jp-share jr-rv" aria-label="Share this story">
              <span class="jp-share__k">Share</span>
              <button type="button" class="jp-share__a" data-copy="${esc(url)}">Copy link</button>
              <a class="jp-share__a" href="https://wa.me/?text=${enc(p.title + ' ' + url)}" target="_blank" rel="noopener">WhatsApp</a>
              <a class="jp-share__a" href="https://twitter.com/intent/tweet?text=${enc(p.title)}&url=${enc(url)}" target="_blank" rel="noopener">X</a>
              <a class="jp-share__a" href="mailto:?subject=${enc(p.title)}&body=${enc(p.dek + '\n\n' + url)}">Email</a>
            </div>
            <section class="jp-author jr-rv" aria-label="About the author">
              <a class="jp-author__img ui-img ui-img--45" href="#/journal/author/${a.slug}" tabindex="-1" aria-hidden="true"><img src="${a.img}" alt="" width="1200" height="1500" loading="lazy"></a>
              <div><p class="jp-author__k">Written by</p><h2 class="ui-h3"><a class="link-u" href="#/journal/author/${a.slug}">${esc(a.name)}</a></h2>
                <p class="jp-author__r">${esc(a.role)}</p><p class="jp-author__b">${esc(a.bio)}</p>
                <a class="link-u jp-author__all" href="#/journal/author/${a.slug}">All stories by ${esc(a.name.split(' ')[0])}</a></div>
            </section>
            <section class="jp-comments" aria-labelledby="jp-ch">
              <h2 class="ui-h3 jr-rv" id="jp-ch">Comments <sup class="ui-num" data-ccount>${comments.length}</sup></h2>
              <ul class="jp-clist" data-clist>${comments.map(commentHTML).join('')}</ul>
              <form class="jp-cform ui-form jr-rv" novalidate>
                <p class="jp-cform__h">Leave a comment</p>
                <label class="ui-field"><span>Name</span><input class="ui-input" name="name" autocomplete="name" maxlength="60"><em class="ui-err" data-err="name"></em></label>
                <label class="ui-field"><span>Comment</span><textarea class="ui-textarea" name="text" maxlength="800" placeholder="What did it make you smell?"></textarea><em class="ui-err" data-err="text"></em></label>
                <div><button type="submit" class="ui-btn">Post comment</button></div>
                <p class="jp-cform__note">Demo store: comments stay in this browser.</p>
              </form>
            </section>
          </article>
          <aside class="jp-side" aria-label="More from the journal">
            <div class="jp-side__in">
              <h2 class="jp-side__h">Popular in the journal</h2>
              <ol class="jp-pop">${popular.map((x, k) => `<li><a class="jp-pop__a" href="#/journal/${x.slug}">
                <span class="jp-pop__img ui-img"><img src="${x.img}" alt="" width="1672" height="941" loading="lazy"></span>
                <span class="jp-pop__t"><small>${esc(catOf(x).name)}</small>${esc(x.title)}</span></a></li>`).join('')}</ol>
              <form class="jr-nl jr-nl--mini" novalidate>
                <p class="jp-side__h">Letters from the deg</p>
                <p class="jp-side__p">One short note when a batch comes off the copper.</p>
                <label class="sr-only" for="jp-nl-in">Email address</label>
                <input id="jp-nl-in" class="ui-input" type="email" placeholder="Your email" autocomplete="email" inputmode="email">
                <button class="ui-btn ui-btn--block" type="submit">Subscribe</button>
                <p class="jr-nl__msg" aria-live="polite"></p>
              </form>
            </div>
          </aside>
        </div>
        <nav class="jp-pn ui-wrap" aria-label="More stories">
          ${prev ? `<a class="jp-pn__a jp-pn__a--prev" href="#/journal/${prev.slug}"><span class="jp-pn__k">Older story</span><span class="jp-pn__t">${esc(prev.title)}</span></a>` : '<span></span>'}
          ${next ? `<a class="jp-pn__a jp-pn__a--next" href="#/journal/${next.slug}"><span class="jp-pn__k">Newer story</span><span class="jp-pn__t">${esc(next.title)}</span></a>` : '<span></span>'}
        </nav>
      </div>`;
    },
    mount(root, params){
      const p = I.post(params.slug);
      if (!p) return nf().mount ? nf().mount(root) : null;
      const offs = [I.reveal(root, '.jr-rv, .jp-hero'), bindWater(root, 'jp-w'), bindNewsletter(root), bindCards(root)];
      const onClick = e => {
        const add = e.target.closest('[data-add]');
        if (add && I.cart){ I.cart.add(p.scent, { size: add.dataset.add, from: add }); return; }
        const cp = e.target.closest('[data-copy]');
        if (cp){
          const done = () => I.toast && I.toast('Link copied');
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cp.dataset.copy).then(done, done); else done();
        }
      };
      root.addEventListener('click', onClick); offs.push(() => root.removeEventListener('click', onClick));
      const form = root.querySelector('.jp-cform'), list = root.querySelector('[data-clist]'), cnt = root.querySelector('[data-ccount]');
      const onSub = e => {
        if (e.target !== form) return; e.preventDefault();
        const name = form.name.value.trim(), text = form.text.value.trim();
        const errs = { name: name ? '' : 'Add your name.', text: text.length >= 3 ? '' : 'Write a few words first.' };
        Object.entries(errs).forEach(([k, m]) => { form.querySelector(`[data-err="${k}"]`).textContent = m; form[k].closest('.ui-field').classList.toggle('is-err', !!m); });
        if (errs.name || errs.text) return;
        const c = { name, city: '', text, date: new Date().toISOString().slice(0, 10) };
        const saved = loadC(p.slug).concat(c);
        try { localStorage.setItem(ckey(p.slug), JSON.stringify(saved.slice(-30))); } catch(_){}
        list.insertAdjacentHTML('beforeend', commentHTML(c));
        cnt.textContent = list.children.length;
        form.reset();
        const li = list.lastElementChild;
        if (!RED && window.gsap) gsap.fromTo(li, { opacity: 0, y: 20, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, ease: 'expo.out', clearProps: 'all' });
        I.toast && I.toast('Comment posted');
      };
      root.addEventListener('submit', onSub); offs.push(() => root.removeEventListener('submit', onSub));
      return join(offs);
    }
  });

  /* =====================================================================
     SEARCH  #/search?q=
     ===================================================================== */
  const POPULAR = ['rain', 'rose', 'oud', 'vetiver', 'wedding'];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function hl(text, q){
    const t = esc(text); if (!q) return t;
    return t.replace(new RegExp('(' + reEsc(esc(q)) + ')', 'gi'), '<mark>$1</mark>');
  }
  function snippet(p, q){
    const lq = q.toLowerCase();
    const src = [p.dek].concat(p.body.map(b => b[1])).find(t => t.toLowerCase().includes(lq)) || p.dek;
    const at = src.toLowerCase().indexOf(lq);
    if (at < 0 || src.length <= 150) return hl(src, q);
    const st = Math.max(0, at - 60), en = Math.min(src.length, at + q.length + 80);
    return (st ? '… ' : '') + hl(src.slice(st, en), q) + (en < src.length ? ' …' : '');
  }
  function scentMatch(s, q){
    const lq = q.toLowerCase(); const out = [];
    [['top', 'top'], ['heart', 'heart'], ['base', 'base']].forEach(([k, n]) => s.notes[k].forEach(x => { if (x.toLowerCase().includes(lq)) out.push(`${hl(x, q)} <small>${n}</small>`); }));
    if (!out.length){
      if (s.family.toLowerCase().includes(lq)) out.push(`${hl(s.family, q)} <small>family</small>`);
      else if (s.season.toLowerCase().includes(lq)) out.push(`${hl(s.season, q)} <small>season</small>`);
      else if (s.line.toLowerCase().includes(lq)) out.push(hl(s.line, q));
      else out.push('In the story of how it is made');
    }
    return out.slice(0, 2).join(' · ');
  }
  function suggestions(label){
    return `<div class="js-sug"><p class="js-sug__k">${esc(label)}</p><div class="js-sug__row">${POPULAR.map(w => `<a class="jr-chip" href="#/search?q=${w}" data-q="${w}"><span>${w}</span></a>`).join('')}</div></div>`;
  }
  function resultsHTML(q){
    if (!q) return `${suggestions('Popular searches')}
      <section class="js-group"><h2 class="js-group__h">The six attars</h2><div class="js-cards">${I.scents.map(s => I.productCard(s)).join('')}</div></section>`;
    const r = I.search(q), n = r.scents.length + r.posts.length;
    if (!n) return `<div class="js-none">
        ${I.dropSVG('#B5643C', 'js-none__drop')}
        <p class="js-none__h">Nothing smells like “${esc(q)}” yet.</p>
        <p class="js-none__p">Try a note, a flower or a season. Or start with the six attars below.</p>
        ${suggestions('Try one of these')}
      </div>
      <section class="js-group"><h2 class="js-group__h">The six attars</h2><div class="js-cards">${I.scents.map(s => I.productCard(s)).join('')}</div></section>`;
    return `<p class="js-count" role="status">${n} result${n === 1 ? '' : 's'} for “${esc(q)}”</p>
      ${r.scents.length ? `<section class="js-group"><h2 class="js-group__h">Attars <sup class="ui-num">${r.scents.length}</sup></h2>
        <div class="js-cards">${r.scents.map(s => `<div class="js-cell">${I.productCard(s)}<p class="js-why">${scentMatch(s, q)}</p></div>`).join('')}</div></section>` : ''}
      ${r.posts.length ? `<section class="js-group"><h2 class="js-group__h">Journal <sup class="ui-num">${r.posts.length}</sup></h2>
        <ul class="js-rows">${r.posts.map(p => `<li><a class="js-row" href="#/journal/${p.slug}">
          <span class="js-row__img ui-img"><img src="${p.img}" alt="" width="1672" height="941" loading="lazy"></span>
          <span class="js-row__b"><small>${esc(catOf(p).name)} · ${p.mins} min read</small><span class="js-row__t">${hl(p.title, q)}</span><span class="js-row__s">${snippet(p, q)}</span></span>
          <span class="js-row__go" aria-hidden="true">→</span></a></li>`).join('')}</ul></section>` : ''}`;
  }
  I.registerPage('search', {
    title: () => { const q = I.query().get('q'); return q ? `“${q}” · Search · youssefparfum` : 'Search · youssefparfum'; },
    render(){
      const q = (I.query().get('q') || '').trim();
      return `<div class="ui-page pg-search">
        <header class="js-head ui-wrap">
          <p class="ui-kicker">Search</p>
          <form class="js-form" role="search" novalidate>
            <label class="sr-only" for="js-q">Search attars and stories</label>
            <svg class="js-form__i" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21" stroke-linecap="round"/></svg>
            <input id="js-q" class="js-form__in" type="search" name="q" value="${esc(q)}" placeholder="Rain, rose, oud…" autocomplete="off" spellcheck="false">
            <button type="button" class="js-form__x" aria-label="Clear search"${q ? '' : ' hidden'}>Clear</button>
          </form>
        </header>
        <div class="js-res ui-wrap" data-res aria-live="polite">${resultsHTML(q)}</div>
      </div>`;
    },
    mount(root){
      const inp = root.querySelector('#js-q'), res = root.querySelector('[data-res]'), clr = root.querySelector('.js-form__x');
      const offs = [bindCards(res)];
      let cardOff = offs[0], timer = 0, last = inp.value.trim();
      const run = (q, anim) => {
        if (q === last && !anim) return; last = q;
        const h = '#/search' + (q ? '?q=' + encodeURIComponent(q) : '');
        try { history.replaceState(history.state, '', location.pathname + location.search + h); } catch(_){}
        if (I.shell) I.shell.hash = location.hash;
        document.title = q ? `“${q}” · Search · youssefparfum` : 'Search · youssefparfum';
        clr.hidden = !q;
        cardOff(); res.innerHTML = resultsHTML(q); cardOff = bindCards(res);
        if (!RED && window.gsap) gsap.fromTo(res.querySelectorAll('.js-count, .js-group, .js-none, .js-sug'), { opacity: 0, y: 18, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .6, ease: 'expo.out', stagger: .05, clearProps: 'all' });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      };
      const onIn = () => { clearTimeout(timer); timer = setTimeout(() => run(inp.value.trim()), 180); };
      const onSub = e => { e.preventDefault(); clearTimeout(timer); run(inp.value.trim()); inp.blur(); };
      const onClr = () => { inp.value = ''; run(''); inp.focus(); };
      const onChip = e => { const c = e.target.closest('[data-q]'); if (!c) return; e.preventDefault(); inp.value = c.dataset.q; run(c.dataset.q); if (I.lenis) I.lenis.scrollTo(0, { duration: .8 }); else scrollTo(0, 0); };
      /* the shell ignores hash changes that only change ?q= on this route, so follow them here */
      const onHash = () => { if (!/^#\/search(\?|$)/.test(location.hash)) return; const q = (I.query().get('q') || '').trim(); if (q !== last){ inp.value = q; run(q); } };
      addEventListener('hashchange', onHash);
      inp.addEventListener('input', onIn); root.querySelector('.js-form').addEventListener('submit', onSub); clr.addEventListener('click', onClr); res.addEventListener('click', onChip);
      if (!I.touch && innerWidth > 900) setTimeout(() => { try { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); } catch(_){} }, 350);
      const rv = I.reveal(root, '.js-head, .js-count, .js-group, .js-sug, .js-none');
      return () => { clearTimeout(timer); cardOff(); rv(); removeEventListener('hashchange', onHash); inp.removeEventListener('input', onIn); clr.removeEventListener('click', onClr); res.removeEventListener('click', onChip); };
    }
  });
})();
