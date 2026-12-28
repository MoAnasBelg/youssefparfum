/* company pages: about, faqs, contact, stores, privacy, coming soon. Owned by the COMPANY agent. */
(function(){
  const I = window.ITTAR;
  const esc = s => I.esc(s);
  const G = () => window.gsap;
  const words = (t, cls = 'cw') => esc(t).split(' ').map(w => `<span class="${cls}"><span class="${cls}__i">${w}</span></span>`).join(' ');
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());

  /* title words rise out of an oil line */
  function riseTitle(root){
    const g = G(); if (!g || I.reduced) return () => {};
    const ctx = g.context(() => {
      g.fromTo(root.querySelectorAll('.cw__i'), { yPercent: 105, filter: 'blur(6px)' }, { yPercent: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', stagger: .07, delay: .1, clearProps: 'all' });
    }, root);
    return () => ctx.revert();
  }

  /* ---------- accordion (one open at a time, smooth height) ---------- */
  function accHTML(list, idp){
    return list.map((f, i) => `<div class="co-acc" data-acc data-cat="${esc(f.cat)}">
      <h3 class="co-acc__h"><button type="button" class="co-acc__b" aria-expanded="false" aria-controls="${idp}-${i}" id="${idp}-b${i}">
        <span class="co-acc__q">${esc(f.q)}</span><span class="co-acc__ic" aria-hidden="true"><i></i><i></i></span></button></h3>
      <div class="co-acc__p" id="${idp}-${i}" role="region" aria-labelledby="${idp}-b${i}" hidden><div class="co-acc__in"><p>${esc(f.a)}</p></div></div>
    </div>`).join('');
  }
  function bindAcc(root){
    const g = G();
    function set(item, open, anim = true){
      const b = item.querySelector('.co-acc__b'), p = item.querySelector('.co-acc__p');
      if ((b.getAttribute('aria-expanded') === 'true') === open) return;
      b.setAttribute('aria-expanded', String(open)); item.classList.toggle('is-open', open);
      if (!g || I.reduced || !anim){ p.hidden = !open; p.style.height = ''; return; }
      g.killTweensOf(p);
      if (open){ p.hidden = false; g.fromTo(p, { height: 0 }, { height: p.scrollHeight, duration: .6, ease: 'expo.out', onComplete(){ p.style.height = ''; } });
        g.fromTo(p.querySelector('p'), { y: 14, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .6, ease: 'expo.out', delay: .05, clearProps: 'all' }); }
      else g.fromTo(p, { height: p.offsetHeight }, { height: 0, duration: .45, ease: 'power3.inOut', onComplete(){ p.hidden = true; p.style.height = ''; } });
    }
    const fn = e => {
      const b = e.target.closest('.co-acc__b'); if (!b || !root.contains(b)) return;
      const item = b.closest('[data-acc]'); const open = b.getAttribute('aria-expanded') !== 'true';
      root.querySelectorAll('[data-acc].is-open').forEach(x => x !== item && set(x, false));
      set(item, open);
      setTimeout(() => { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 700);
    };
    root.addEventListener('click', fn);
    return { close: item => set(item, false, false), destroy: () => root.removeEventListener('click', fn) };
  }

  /* ---------- simple form validation ---------- */
  function validate(form, rules){
    let first = null;
    Object.entries(rules).forEach(([name, test]) => {
      const inp = form.elements[name]; if (!inp) return;
      const field = inp.closest('.ui-field'); const msg = test(inp.value);
      field.classList.toggle('is-err', !!msg);
      let err = field.querySelector('.ui-err');
      if (!err){ err = document.createElement('p'); err.className = 'ui-err'; err.id = 'err-' + name + '-' + Math.random().toString(36).slice(2, 6); field.appendChild(err); }
      err.textContent = msg || '';
      if (msg){ inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', err.id); if (!first) first = inp; }
      else { inp.removeAttribute('aria-invalid'); }
    });
    if (first) first.focus();
    return !first;
  }
  const emailRule = v => !v.trim() ? 'Add your email.' : !emailOk(v) ? 'That email does not look right.' : '';

  /* =====================================================================
     ABOUT  #/about
     ===================================================================== */
  const PRINCIPLES = [
    ['01', 'No alcohol', 'Every attar is oil: distilled into sandalwood, or taken pure. It sits close to the skin, warms with you, and lasts the day.'],
    ['02', 'One place', 'Everything is made in Bara Bazar, Kannauj, on the same six degs. We buy from farmers we can drive to, apart from the agarwood from Assam.'],
    ['03', 'Seasons, not trends', 'Rose in April, khus in May, mitti before the monsoon, shamama in winter. When a batch is gone, it is gone until next year.']
  ];
  function aboutHTML(){
    const reviews = [['mitti', 0], ['rooh-gulab', 0], ['shamama', 0], ['oudh-kamrup', 1]].map(([slug, i]) => ({ s: I.bySlug(slug), r: I.reviews[slug][i] }));
    const faqs = I.faqs.filter((_, i) => [0, 3, 8].includes(i));
    const posts = I.journal.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    return `<div class="ui-page pg-about">
      <header class="ui-head co-ab-head">
        <p class="ui-kicker co-rv">About youssefparfum</p>
        <h1 class="ui-title" aria-label="A house of oil">${words('A house of oil')}</h1>
        <p class="ui-intro co-rv">A small attar house split between a distillery courtyard in Kannauj and a studio on Pali Hill, Mumbai. Six attars, made the slow way, sold in their season.</p>
      </header>

      <section class="co-ab-house ui-wrap">
        <figure class="ui-img co-ab-house__img co-rv"><img src="${I.pageImg.aboutFamily}" alt="The Pathak family and distillers beside the copper degs in Kannauj" width="1672" height="941" loading="eager"></figure>
        <div class="co-ab-house__txt">
          <h2 class="ui-h2 co-rv">Who we are</h2>
          <p class="co-ab-lead co-rv">${esc(I.house.founded)}. Ramesh Pathak runs the fires, his sons run the bhapkas, and a team of nine in Mumbai bottles, packs and answers your messages.</p>
          <p class="co-rv ui-mute">The Pathak degs have been in Bara Bazar for three generations. In 2019 we started bottling under one name, with the batch, the month and the town on every label, so you know exactly which fire your attar came from.</p>
          <dl class="co-ab-facts co-rv">
            <div><dt>Distillery</dt><dd>${esc(I.house.address)}</dd></div>
            <div><dt>Studio</dt><dd>${esc(I.house.studio.replace(/^Studio:\s*/, ''))}</dd></div>
          </dl>
        </div>
      </section>

      <section class="co-ab-vision ui-wrap" aria-labelledby="co-vis-h">
        <h2 class="ui-h2 co-rv" id="co-vis-h">Three things we will not change</h2>
        <ol class="co-ab-prin">${PRINCIPLES.map(([n, h, p]) => `<li class="co-rv"><span class="co-ab-prin__n ui-num">${n}</span><h3 class="ui-h3">${h}</h3><p class="ui-mute">${p}</p></li>`).join('')}</ol>
      </section>

      <section class="co-ab-make" aria-labelledby="co-make-h" data-make style="--fl:${I.scents[0].bg}">
        <div class="co-ab-make__fill" aria-hidden="true"></div>
        <div class="co-ab-make__head ui-wrap">
          <h2 class="ui-h2 co-rv" id="co-make-h">What we make</h2>
          <p class="co-ab-make__now co-rv" aria-live="polite"><span data-make-name>${esc(I.scents[0].name)}</span> · <span data-make-line>${esc(I.scents[0].line)}</span></p>
        </div>
        <ul class="co-ab-make__row ui-wrap">${I.scents.map((s, i) => `<li><a class="co-ab-bottle co-rv" href="#/attar/${s.slug}" data-i="${i}" style="--bg:${s.bg};--ink:${s.ink}">
          <span class="co-ab-bottle__img"><img src="${s.cut}" alt="" width="690" height="1220" loading="lazy"></span>
          <span class="co-ab-bottle__n">${esc(s.name)}</span><span class="co-ab-bottle__p ui-num">${I.money(s.price)}</span></a></li>`).join('')}</ul>
      </section>

      <section class="co-ab-blend ui-wrap">
        <div class="co-ab-blend__txt">
          <h2 class="ui-h2 co-rv">Blend your own at Pali Hill</h2>
          <p class="co-ab-lead co-rv">Forty minutes at the long teak counter with one of our noses. You smell the six attars on paper, then on skin, then start layering.</p>
          <p class="ui-mute co-rv">You leave with a 12 ml bottle of your own blend, its recipe written on the label, and a card we keep on file so you can reorder it. Sessions run Wednesday to Sunday and cost ${I.money(3500)}, redeemable against any 100 ml bottle.</p>
          <a class="ui-btn co-rv" href="#/contact">Book a session</a>
        </div>
        <figure class="ui-img co-ab-blend__img co-rv"><img src="${I.pageImg.aboutBlend}" alt="Hands testing attar on paper blotters at the studio counter" width="1672" height="941" loading="lazy"></figure>
      </section>

      <section class="co-ab-say ui-wrap" aria-labelledby="co-say-h">
        <h2 class="ui-h2 co-rv" id="co-say-h">What people write back</h2>
        <div class="co-ab-say__grid">${reviews.map(({ s, r }) => `<figure class="co-ab-q co-rv" style="--bg:${s.bg};--liq:${s.liquid}">
          <span class="co-drops" role="img" aria-label="${r[2]} out of 5">${[0,1,2,3,4].map(k => I.dropSVG(k < r[2] ? s.liquid : 'rgba(18,13,10,.14)', 'co-drop')).join('')}</span>
          <blockquote>${esc(r[3])}</blockquote>
          <figcaption><b>${esc(r[0])}</b>, ${esc(r[1])} · on <a class="link-u" href="#/attar/${s.slug}">${esc(s.name)}</a></figcaption></figure>`).join('')}</div>
      </section>

      <section class="co-ab-faq ui-wrap" aria-labelledby="co-faq-h">
        <div class="co-ab-faq__head"><h2 class="ui-h2 co-rv" id="co-faq-h">Asked often</h2><a class="link-u co-rv" href="#/faqs">All questions</a></div>
        <div class="co-accs co-rv">${accHTML(faqs, 'abf')}</div>
      </section>

      <section class="co-ab-journal ui-wrap" aria-labelledby="co-j-h">
        <div class="co-ab-faq__head"><h2 class="ui-h2 co-rv" id="co-j-h">From the journal</h2><a class="link-u co-rv" href="#/journal">Read the journal</a></div>
        <div class="co-ab-posts">${posts.map(p => `<a class="co-post co-rv" href="#/journal/${p.slug}">
          <span class="ui-img ui-img--32"><img src="${p.img}" alt="" width="1672" height="941" loading="lazy"></span>
          <span class="co-post__meta">${esc(I.jcat(p.cat).name)} · ${p.mins} min read</span>
          <span class="co-post__t">${esc(p.title)}</span>
          <span class="co-post__d ui-mute">${esc(p.dek)}</span></a>`).join('')}</div>
      </section>

      <section class="co-ab-cta" aria-labelledby="co-cta-h">
        <div class="co-ab-cta__in ui-wrap">
          <h2 class="co-ab-cta__h co-rv" id="co-cta-h">Smell it before you buy it.</h2>
          <div class="co-ab-cta__side co-rv">
            <p>Three counters: the distillery shop in Kannauj, the Pali Hill studio in Mumbai and a haveli courtyard in Mehrauli, Delhi. Every attar is open to try on paper or skin.</p>
            <a class="ui-btn" href="#/stores">Find a store</a>
          </div>
        </div>
      </section>
    </div>`;
  }
  function aboutMount(root){
    const cl = [riseTitle(root), I.reveal(root, '.co-rv')];
    const acc = bindAcc(root.querySelector('.co-ab-faq')); cl.push(acc.destroy);
    /* signature: hover a bottle, its scent colour floods the strip */
    const make = root.querySelector('[data-make]'), fill = make.querySelector('.co-ab-make__fill');
    const nm = make.querySelector('[data-make-name]'), ln = make.querySelector('[data-make-line]');
    let cur = -1;
    const pick = i => {
      if (i === cur) return; cur = i; const s = I.scents[i];
      make.style.setProperty('--fl', s.bg); make.style.setProperty('--fink', s.ink);
      make.querySelectorAll('.co-ab-bottle').forEach((b, k) => b.classList.toggle('is-on', k === i));
      nm.textContent = s.name; ln.textContent = s.line;
      const g = G();
      if (g && !I.reduced){
        g.fromTo(fill, { clipPath: 'ellipse(80% 0% at 50% 100%)' }, { clipPath: 'ellipse(120% 140% at 50% 100%)', duration: .9, ease: 'expo.out' });
        g.fromTo(make.querySelector('.co-ab-make__now'), { y: 8, opacity: .2, filter: 'blur(4px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .5, ease: 'expo.out', clearProps: 'all' });
      }
    };
    const over = e => { const b = e.target.closest('.co-ab-bottle'); if (b) pick(+b.dataset.i); };
    make.addEventListener('pointerover', over); make.addEventListener('focusin', over);
    pick(0);
    cl.push(() => { make.removeEventListener('pointerover', over); make.removeEventListener('focusin', over); });
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* =====================================================================
     FAQS  #/faqs
     ===================================================================== */
  function faqsHTML(){
    const cats = [...new Set(I.faqs.map(f => f.cat))];
    return `<div class="ui-page pg-faqs">
      <header class="ui-head">
        <p class="ui-kicker co-rv">Questions</p>
        <h1 class="ui-title" aria-label="Asked often">${words('Asked often')}<sup>${I.faqs.length}</sup></h1>
        <p class="ui-intro co-rv">Attar, orders, returns and gifting. If the answer is not here, write to us and a person in the Mumbai studio will reply.</p>
      </header>
      <div class="co-fq ui-wrap">
        <div class="co-fq__bar co-rv">
          <div class="co-fq__chips" role="radiogroup" aria-label="Topic">
            <button type="button" class="co-chip is-on" role="radio" aria-checked="true" data-cat="all">All<i>${I.faqs.length}</i></button>
            ${cats.map(c => `<button type="button" class="co-chip" role="radio" aria-checked="false" data-cat="${esc(c)}">${esc(c)}<i>${I.faqs.filter(f => f.cat === c).length}</i></button>`).join('')}
          </div>
          <label class="co-fq__search"><span class="sr-only">Search questions</span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5" stroke-linecap="round"/></svg>
            <input class="co-fq__in" type="search" placeholder="Search, e.g. delivery or stain" data-q autocomplete="off"></label>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
        <div class="co-accs co-fq__list co-rv">${accHTML(I.faqs, 'fq')}</div>
        <div class="co-fq__none" hidden data-none>${I.dropSVG('#C9822F', 'co-fq__drop')}<p class="ui-h3">Nothing matches that yet.</p><p class="ui-mute">Try another word, or ask us directly below.</p></div>
        <aside class="co-fq__more co-rv">
          <div><h2 class="ui-h2">Still curious?</h2><p class="ui-mute">Write, call or message on WhatsApp. We answer within one working day, usually sooner.</p></div>
          <div class="co-fq__more-ctas"><a class="ui-btn ui-btn--clay" href="#/contact">Contact us</a><a class="ui-btn ui-btn--ghost" href="https://wa.me/912249710214" target="_blank" rel="noopener">WhatsApp</a></div>
        </aside>
      </div>
    </div>`;
  }
  function faqsMount(root){
    const cl = [riseTitle(root), I.reveal(root, '.co-rv')];
    const list = root.querySelector('.co-fq__list'); const acc = bindAcc(list); cl.push(acc.destroy);
    const items = Array.from(list.querySelectorAll('[data-acc]'));
    const q = root.querySelector('[data-q]'), none = root.querySelector('[data-none]'), live = root.querySelector('[data-live]');
    let cat = 'all';
    function apply(){
      const t = q.value.trim().toLowerCase(); let n = 0;
      const shown = [];
      items.forEach((it, i) => {
        const f = I.faqs[i];
        const ok = (cat === 'all' || f.cat === cat) && (!t || (f.q + ' ' + f.a).toLowerCase().includes(t));
        if (!ok && it.classList.contains('is-open')) acc.close(it);
        if (ok && it.hidden) shown.push(it);
        it.hidden = !ok; if (ok) n++;
      });
      none.hidden = n > 0;
      live.textContent = n + ' question' + (n === 1 ? '' : 's') + ' shown';
      const g = G();
      if (g && !I.reduced && shown.length) g.fromTo(shown, { opacity: 0, y: 16, filter: 'blur(6px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .55, ease: 'expo.out', stagger: .04, clearProps: 'all' });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    }
    const onChip = e => { const b = e.target.closest('.co-chip'); if (!b) return; cat = b.dataset.cat;
      root.querySelectorAll('.co-chip').forEach(c => { const on = c === b; c.classList.toggle('is-on', on); c.setAttribute('aria-checked', String(on)); }); apply(); };
    const chips = root.querySelector('.co-fq__chips');
    chips.addEventListener('click', onChip); q.addEventListener('input', apply);
    cl.push(() => { chips.removeEventListener('click', onChip); q.removeEventListener('input', apply); });
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* =====================================================================
     CONTACT  #/contact
     ===================================================================== */
  function contactHTML(){
    const H = I.house;
    return `<div class="ui-page pg-contact">
      <header class="ui-head">
        <p class="ui-kicker co-rv">Contact</p>
        <h1 class="ui-title" aria-label="Write to us">${words('Write to us')}</h1>
        <p class="ui-intro co-rv">Orders, weddings, wholesale or a question about a smell you half remember. A person in the Mumbai studio reads every message.</p>
      </header>
      <div class="co-ct ui-wrap">
        <div class="co-ct__form">
          <form class="ui-form co-rv" novalidate data-form>
            <div class="ui-row">
              <label class="ui-field"><span>Your name</span><input class="ui-input" name="name" autocomplete="name"></label>
              <label class="ui-field"><span>Email</span><input class="ui-input" name="email" type="email" autocomplete="email" inputmode="email"></label>
            </div>
            <div class="ui-row">
              <label class="ui-field"><span>Topic</span><select class="ui-select" name="topic">
                <option value="">Choose one</option><option value="order">An order</option><option value="wholesale">Wholesale and weddings</option><option value="press">Press</option><option value="other">Something else</option></select></label>
              <label class="ui-field"><span>Order number <em class="co-opt">optional</em></span><input class="ui-input" name="order" placeholder="IT-20417" autocomplete="off"></label>
            </div>
            <label class="ui-field"><span>Message</span><textarea class="ui-textarea" name="message" rows="6" placeholder="Tell us what you need"></textarea></label>
            <div class="co-ct__send"><button class="ui-btn ui-btn--clay" type="submit">Send message</button><p class="ui-mute co-ct__fine">This is a demo store: messages are not sent anywhere.</p></div>
          </form>
          <div class="co-ct__ok" hidden data-ok tabindex="-1">
            ${I.dropSVG('#C9822F', 'co-ct__drop')}
            <h2 class="ui-h2">Thank you, <span data-ok-name></span>.</h2>
            <p class="ui-mute">Your message is with the studio. We reply within one working day, to <b data-ok-email></b>.</p>
            <button type="button" class="ui-btn ui-btn--ghost" data-again>Write another</button>
          </div>
        </div>
        <aside class="co-ct__side">
          <figure class="ui-img co-ct__img co-rv"><img src="${I.pageImg.contact}" alt="A handwritten note beside an attar bottle on the studio table" width="1672" height="941" loading="lazy"></figure>
          <dl class="co-ct__dl co-rv">
            <div><dt>Email</dt><dd><a class="link-u" href="mailto:hello@youssefparfum.in">hello@youssefparfum.in</a></dd></div>
            <div><dt>Phone</dt><dd><a class="link-u" href="tel:${H.phone.replace(/\s/g, '')}">${esc(H.phone)}</a></dd></div>
            <div><dt>WhatsApp</dt><dd><a class="link-u" href="https://wa.me/912249710214" target="_blank" rel="noopener">Message the studio</a></dd></div>
            <div><dt>Studio</dt><dd>${esc(H.studio.replace(/^Studio:\s*/, ''))}<br>${esc(H.hours.replace(/^Studio open\s*/, 'Open '))}</dd></div>
          </dl>
          <p class="co-ct__more co-rv">Visiting? See all <a class="link-u" href="#/stores">three stores</a>, or check the <a class="link-u" href="#/faqs">FAQs</a> first.</p>
        </aside>
      </div>
    </div>`;
  }
  function contactMount(root){
    const cl = [riseTitle(root), I.reveal(root, '.co-rv')];
    const form = root.querySelector('[data-form]'), ok = root.querySelector('[data-ok]');
    const rules = {
      name: v => !v.trim() ? 'Add your name.' : '',
      email: emailRule,
      topic: v => !v ? 'Choose a topic.' : '',
      order: v => v.trim() && !/^IT-?\d{5}$/i.test(v.trim()) ? 'Order numbers look like IT-20417.' : '',
      message: v => v.trim().length < 10 ? 'Write at least a sentence.' : ''
    };
    let tried = false;
    const onInput = e => { if (!tried) return; const n = e.target.name; if (rules[n]) validate.call(null, { elements: form.elements }, { [n]: rules[n] }); };
    const onSubmit = e => {
      e.preventDefault(); tried = true;
      if (!validate(form, rules)) return;
      ok.querySelector('[data-ok-name]').textContent = form.elements.name.value.trim().split(' ')[0];
      ok.querySelector('[data-ok-email]').textContent = form.elements.email.value.trim();
      const g = G();
      const show = () => { form.hidden = true; ok.hidden = false; ok.focus({ preventScroll: true });
        if (g && !I.reduced){ g.fromTo(ok.querySelector('.co-ct__drop'), { y: -80, scaleY: 1.4, opacity: 0 }, { y: 0, scaleY: 1, opacity: 1, duration: .8, ease: 'bounce.out' });
          g.fromTo(ok.querySelectorAll('h2, p, button'), { y: 24, opacity: 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: .8, ease: 'expo.out', stagger: .08, delay: .25, clearProps: 'all' }); } };
      if (g && !I.reduced) g.to(form, { opacity: 0, y: -20, filter: 'blur(8px)', duration: .4, ease: 'power2.in', onComplete(){ g.set(form, { clearProps: 'all' }); show(); } });
      else show();
    };
    const again = () => { form.reset(); tried = false; form.querySelectorAll('.is-err').forEach(f => f.classList.remove('is-err')); form.querySelectorAll('.ui-err').forEach(x => x.textContent = ''); ok.hidden = true; form.hidden = false; form.elements.name.focus(); };
    form.addEventListener('submit', onSubmit); form.addEventListener('input', onInput); form.addEventListener('change', onInput);
    ok.querySelector('[data-again]').addEventListener('click', again);
    cl.push(() => { form.removeEventListener('submit', onSubmit); form.removeEventListener('input', onInput); form.removeEventListener('change', onInput); });
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* =====================================================================
     STORES  #/stores
     ===================================================================== */
  function storesHTML(){
    return `<div class="ui-page pg-stores">
      <header class="ui-head">
        <p class="ui-kicker co-rv">Stores</p>
        <h1 class="ui-title" aria-label="Three counters">${words('Three counters')}</h1>
        <p class="ui-intro co-rv">Every attar is open to try. Bring nothing, leave with a line of oil on your wrist and the name of the one you liked.</p>
        <nav class="co-st__switch co-rv" aria-label="Jump to a store">${I.stores.map((s, i) => `<a href="#/stores" data-jump="${s.slug}"><span class="ui-num">0${i + 1}</span>${esc(s.city)}</a>`).join('')}</nav>
      </header>
      <div class="co-st ui-wrap">${I.stores.map((s, i) => {
        const q = encodeURIComponent(s.name + ', ' + s.address);
        return `<article class="co-st__card${i % 2 ? ' is-rev' : ''}" id="store-${s.slug}" data-store="${s.slug}">
          <figure class="ui-img co-st__img co-rv"><img src="${s.img}" alt="${esc(s.name)}, ${esc(s.city)}" width="1672" height="941" loading="${i ? 'lazy' : 'eager'}"></figure>
          <div class="co-st__txt">
            <p class="co-st__city co-rv"><span class="ui-num">0${i + 1}</span> ${esc(s.city)}</p>
            <h2 class="ui-h2 co-rv">${esc(s.name)}</h2>
            <p class="co-st__note co-rv">${esc(s.note)}</p>
            <dl class="co-st__dl co-rv">
              <div><dt>Address</dt><dd>${esc(s.address)}</dd></div>
              <div><dt>Hours</dt><dd>${esc(s.hours)}</dd></div>
              <div><dt>Phone</dt><dd><a class="link-u" href="tel:${s.phone.replace(/\s/g, '')}">${esc(s.phone)}</a></dd></div>
              <div><dt>Email</dt><dd><a class="link-u" href="mailto:${s.email}">${esc(s.email)}</a></dd></div>
            </dl>
            <a class="ui-btn co-rv" href="https://www.google.com/maps/search/?api=1&amp;query=${q}" target="_blank" rel="noopener">Get directions<span class="sr-only"> to ${esc(s.name)} (opens Google Maps)</span></a>
          </div>
        </article>`; }).join('')}</div>
      <section class="co-st__ship ui-wrap co-rv">
        <p class="ui-h3">Not near any of them?</p>
        <p class="ui-mute">Order the 12 ml sizes and try at home. Delivery is free above ${I.money(5000)}, and unopened bottles can be returned within 14 days.</p>
        <a class="link-u" href="#/shop">Shop the 12 ml sizes</a>
      </section>
    </div>`;
  }
  function storesMount(root){
    const cl = [riseTitle(root), I.reveal(root, '.co-rv')];
    const sw = root.querySelector('.co-st__switch');
    const onJump = e => {
      const a = e.target.closest('[data-jump]'); if (!a) return; e.preventDefault(); e.stopPropagation();
      const t = root.querySelector('#store-' + a.dataset.jump); if (!t) return;
      const y = t.getBoundingClientRect().top + scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76) - 20;
      if (I.lenis) I.lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: I.reduced ? 'auto' : 'smooth' });
    };
    sw.addEventListener('click', onJump, true);
    /* mark the store in view */
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ const s = en.target.dataset.store; sw.querySelectorAll('a').forEach(a => a.classList.toggle('is-on', a.dataset.jump === s)); } }), { rootMargin: '-45% 0px -45% 0px' });
    root.querySelectorAll('[data-store]').forEach(c => io.observe(c));
    /* gentle image drift */
    const g = G();
    if (g && window.ScrollTrigger && !I.reduced){
      const ctx = g.context(() => { root.querySelectorAll('.co-st__img img').forEach(im => g.fromTo(im, { yPercent: -5, scale: 1.1 }, { yPercent: 5, scale: 1.1, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } })); }, root);
      cl.push(() => ctx.revert());
    }
    cl.push(() => { sw.removeEventListener('click', onJump, true); io.disconnect(); });
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* =====================================================================
     PRIVACY  #/privacy
     ===================================================================== */
  const slugify = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function privacyHTML(){
    return `<div class="ui-page pg-privacy">
      <header class="ui-head ui-head--solo">
        <p class="ui-kicker co-rv">Privacy policy</p>
        <h1 class="ui-title ui-title--md" aria-label="What we keep, and why">${words('What we keep, and why')}</h1>
        <p class="ui-mute co-rv co-pv__upd">Last updated 1 November 2026 · youssefparfum, ${esc(I.house.address)}</p>
      </header>
      <div class="co-pv ui-wrap">
        <nav class="co-pv__toc co-rv" aria-label="On this page"><p class="co-pv__tt">On this page</p>
          <ol>${I.privacy.map(([h], i) => `<li><a href="#/privacy" data-to="pv-${slugify(h)}"><span class="ui-num">${String(i + 1).padStart(2, '0')}</span>${esc(h)}</a></li>`).join('')}</ol></nav>
        <article class="co-pv__body">
          <p class="co-pv__lead co-rv">We are a small attar house. We collect only what we need to make and deliver your order, and we keep it for as short a time as the law allows. This page explains what that means in plain words.</p>
          ${I.privacy.map(([h, p], i) => `<section class="co-pv__sec co-rv" id="pv-${slugify(h)}" data-sec>
            <h2 class="ui-h3"><span class="ui-num co-pv__n">${String(i + 1).padStart(2, '0')}</span>${esc(h)}</h2><p>${esc(p)}</p></section>`).join('')}
          <section class="co-pv__sec co-pv__contact co-rv">
            <h2 class="ui-h3">Questions about your data</h2>
            <p>Write to <a class="link-u" href="mailto:privacy@youssefparfum.in">privacy@youssefparfum.in</a> or post to youssefparfum, ${esc(I.house.address)}. We reply within 30 days. If we change this policy, we will update the date at the top and tell newsletter subscribers.</p>
          </section>
        </article>
      </div>
    </div>`;
  }
  function privacyMount(root){
    const cl = [riseTitle(root), I.reveal(root, '.co-rv')];
    const toc = root.querySelector('.co-pv__toc');
    const onTo = e => { const a = e.target.closest('[data-to]'); if (!a) return; e.preventDefault(); e.stopPropagation();
      const t = root.querySelector('#' + a.dataset.to); if (!t) return;
      if (I.lenis) I.lenis.scrollTo(t, { offset: -120, duration: 1.1 }); else scrollTo({ top: t.getBoundingClientRect().top + scrollY - 120, behavior: I.reduced ? 'auto' : 'smooth' }); };
    toc.addEventListener('click', onTo, true);
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) toc.querySelectorAll('a').forEach(a => a.classList.toggle('is-on', a.dataset.to === en.target.id)); }), { rootMargin: '-30% 0px -60% 0px' });
    root.querySelectorAll('[data-sec]').forEach(s => io.observe(s));
    cl.push(() => { toc.removeEventListener('click', onTo, true); io.disconnect(); });
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* =====================================================================
     COMING SOON  #/coming-soon
     ===================================================================== */
  const LAUNCH = new Date('2027-03-01T10:00:00+05:30').getTime();
  function comingHTML(){
    const unit = (k, l) => `<div class="co-cs__u"><span class="co-cs__d ui-num" data-u="${k}" aria-hidden="true"><b>00</b></span><span class="co-cs__l">${l}</span></div>`;
    return `<div class="ui-page pg-comingsoon">
      <section class="co-cs">
        <figure class="co-cs__bg"><img src="${I.pageImg.comingSoon}" alt="Purple saffron crocus flowers in a field at Pampore, Kashmir" width="1672" height="941" fetchpriority="high"></figure>
        <div class="co-cs__shade" aria-hidden="true"></div>
        <div class="co-cs__in ui-wrap">
          <p class="co-cs__k co-rv">Arriving 1 March 2027 · Pampore, Kashmir</p>
          <h1 class="co-cs__h" aria-label="Kesar">${'Kesar'.split('').map((c, i) => `<span class="co-cs__ch" style="--i:${i}">${c}</span>`).join('')}</h1>
          <p class="co-cs__line co-rv">A seventh attar. Saffron from the October harvest in Pampore, distilled over sandalwood in the new year. Warm, honeyed, a little like hay in the sun.</p>
          <div class="co-cs__clock co-rv" role="timer" aria-live="off" aria-label="Time until launch" data-clock>
            ${unit('d', 'Days')}${unit('h', 'Hours')}${unit('m', 'Minutes')}${unit('s', 'Seconds')}
          </div>
          <p class="sr-only" data-sr></p>
          <form class="co-cs__form co-rv" novalidate data-form>
            <label class="sr-only" for="co-cs-email">Email address</label>
            <div class="co-cs__row"><input id="co-cs-email" class="co-cs__in-e" type="email" name="email" placeholder="Your email" autocomplete="email" inputmode="email">
              <button class="co-cs__go" type="submit">Tell me first</button></div>
            <p class="co-cs__msg" aria-live="polite" data-msg></p>
          </form>
          <p class="co-cs__note co-rv">First batch: 400 bottles of 12 ml. Subscribers get a 48 hour head start. Until then, <a class="link-u" href="#/attar/shamama">Shamama</a> is our warmest attar.</p>
        </div>
      </section>
    </div>`;
  }
  function comingMount(root){
    const cl = [];
    const g = G();
    if (g && !I.reduced){
      /* plain tweens, no ScrollTrigger: everything sits in the first screen */
      const ctx = g.context(() => {
        g.fromTo('.co-rv', { opacity: 0, y: 28, filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .9, ease: 'expo.out', stagger: .07, delay: .5, clearProps: 'filter,transform,opacity' });
        g.fromTo('.co-cs__ch', { yPercent: -60, opacity: 0, filter: 'blur(12px)' }, { yPercent: 0, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'bounce.out', stagger: .07, delay: .15 });
        g.fromTo('.co-cs__bg img', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      }, root);
      cl.push(() => ctx.revert());
    }
    const U = {}; root.querySelectorAll('[data-u]').forEach(el => U[el.dataset.u] = el);
    const sr = root.querySelector('[data-sr]');
    const last = {};
    function set(k, v){
      const s = String(v).padStart(2, '0'); if (last[k] === s) return; const first = last[k] == null; last[k] = s;
      const box = U[k], old = box.querySelector('b:not(.is-out)');
      const nb = document.createElement('b'); nb.textContent = s; box.appendChild(nb);
      if (old){
        if (g && !I.reduced && !first){
          old.classList.add('is-out');
          g.to(old, { yPercent: 70, scaleY: 1.25, opacity: 0, filter: 'blur(5px)', duration: .55, ease: 'power2.in', onComplete: () => old.remove() });
          g.fromTo(nb, { yPercent: -80, scaleY: 1.3, opacity: 0, filter: 'blur(6px)' }, { yPercent: 0, scaleY: 1, opacity: 1, filter: 'blur(0px)', duration: .8, ease: 'elastic.out(1,.55)' });
        } else old.remove();
      }
    }
    function tick(){
      let ms = Math.max(0, LAUNCH - Date.now());
      const d = Math.floor(ms / 864e5); ms -= d * 864e5;
      const h = Math.floor(ms / 36e5); ms -= h * 36e5;
      const m = Math.floor(ms / 6e4); ms -= m * 6e4;
      const s = Math.floor(ms / 1e3);
      set('d', d); set('h', h); set('m', m); set('s', s);
      if (s === 0 || !sr.textContent) sr.textContent = `${d} days, ${h} hours and ${m} minutes until Kesar launches.`;
    }
    tick(); const iv = setInterval(tick, 1000);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener('visibilitychange', onVis);
    cl.push(() => { clearInterval(iv); document.removeEventListener('visibilitychange', onVis); });
    /* notify form */
    const form = root.querySelector('[data-form]'), msg = root.querySelector('[data-msg]');
    const onSub = e => { e.preventDefault(); const v = form.elements.email.value;
      const err = emailRule(v); form.classList.toggle('is-err', !!err); form.classList.toggle('is-ok', !err);
      msg.textContent = err || 'You are on the list. We will write once, the morning Kesar comes off the deg.';
      if (!err){ form.elements.email.value = ''; form.elements.email.blur(); } else form.elements.email.focus(); };
    form.addEventListener('submit', onSub);
    cl.push(() => form.removeEventListener('submit', onSub));
    return () => cl.forEach(f => { try { f(); } catch(e){} });
  }

  /* ---------- register ---------- */
  I.registerPage('about', { title: 'About · youssefparfum', render: aboutHTML, mount: aboutMount });
  I.registerPage('faqs', { title: 'FAQs · youssefparfum', render: faqsHTML, mount: faqsMount });
  I.registerPage('contact', { title: 'Contact · youssefparfum', render: contactHTML, mount: contactMount });
  I.registerPage('stores', { title: 'Stores · youssefparfum', render: storesHTML, mount: storesMount });
  I.registerPage('privacy', { title: 'Privacy policy · youssefparfum', render: privacyHTML, mount: privacyMount });
  I.registerPage('comingsoon', { title: 'Kesar, coming soon · youssefparfum', render: comingHTML, mount: comingMount });
})();
