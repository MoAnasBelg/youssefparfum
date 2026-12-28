/* ITTAR store layer (lead-owned). Loaded after data.js, before pages and shell.
   Demo state lives in localStorage: wishlist, compare, account, orders, applied coupon.
   Content data for the WooCommerce-style page set: journal, authors, stores, FAQs, coupons, privacy. */
(function(){
  const I = window.ITTAR;
  const img = n => I.asset(`assets/img/${n}`);

  /* ---------- routes (order matters: longer, more specific first) ---------- */
  I.routeTable.push(
    ['category/:family', 'category'],
    ['cart', 'cart'], ['checkout', 'checkout'], ['thank-you', 'thankyou'], ['track-order', 'track'],
    ['wishlist', 'wishlist'], ['compare', 'compare'], ['coupons', 'coupons'],
    ['account', 'account'], ['account/orders', 'orders'], ['login', 'login'], ['register', 'register'], ['forgot-password', 'forgot'],
    ['about', 'about'], ['faqs', 'faqs'], ['contact', 'contact'], ['stores', 'stores'], ['privacy', 'privacy'], ['coming-soon', 'comingsoon'],
    ['journal', 'journal'], ['journal/category/:cat', 'jcategory'], ['journal/author/:author', 'jauthor'], ['journal/:slug', 'post'],
    ['search', 'search']
  );
  I.families = ['Earth', 'Floral', 'Green', 'Spice', 'Wood'];
  /* query string after the hash route, e.g. #/search?q=rose */
  I.query = () => { try { return new URLSearchParams(location.hash.split('?')[1] || ''); } catch(e){ return new URLSearchParams(); } };

  /* ---------- tiny persisted lists ---------- */
  function load(k, d){ try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch(e){ return d; } }
  function save(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
  function slugList(key, evt, max){
    let a = load(key, []).filter(s => I.bySlug(s));
    const api = {
      items(){ return a.slice(); },
      has(s){ return a.includes(s); },
      count(){ return a.length; },
      add(s){ if (!I.bySlug(s) || a.includes(s)) return false; if (max && a.length >= max) return 'full'; a.push(s); commit(); return true; },
      remove(s){ a = a.filter(x => x !== s); commit(); },
      toggle(s){ return a.includes(s) ? (api.remove(s), false) : api.add(s); },
      clear(){ a = []; commit(); }
    };
    function commit(){ save(key, a); I.emit(evt, { items: a.slice(), count: a.length }); }
    addEventListener('storage', e => { if (e.key === key){ a = load(key, []).filter(s => I.bySlug(s)); I.emit(evt, { items: a.slice(), count: a.length }); } });
    return api;
  }
  I.wishlist = slugList('ittar.wish', 'wish:change');
  I.compare = slugList('ittar.compare', 'compare:change', 3);

  /* ---------- coupons + totals ---------- */
  I.coupons = [
    { code:'RAIN30',   title:'30% off your first order', desc:'From the "before you leave" note. One use, orders above ₹3,000.', type:'pct', value:30, min:3000, expires:'2026-12-31', status:'active' },
    { code:'KUPPI500', title:'₹500 off', desc:'For orders above ₹8,000. Works with any size.', type:'flat', value:500, min:8000, expires:'2027-01-31', status:'active' },
    { code:'DEG10',    title:'10% off large orders', desc:'For orders above ₹15,000, gifting and weddings included.', type:'pct', value:10, min:15000, expires:'2027-03-31', status:'active' },
    { code:'WINTER40', title:'40% off Shamama', desc:'Last winter’s batch release. Already used on order IT-20419.', type:'pct', value:40, min:0, expires:'2026-02-28', status:'used' }
  ];
  /* Buy more, save more: 2 bottles = 5% off, 3 or more = 10% off */
  I.bundleRate = n => n >= 3 ? .10 : n === 2 ? .05 : 0;
  I.coupon = {
    get(){ const c = load('ittar.coupon', null); return c && I.coupons.find(x => x.code === c && x.status === 'active') || null; },
    apply(code){
      const c = I.coupons.find(x => x.code === String(code || '').trim().toUpperCase());
      if (!c) return { ok:false, msg:'That code does not exist.' };
      if (c.status !== 'active') return { ok:false, msg:'That code has already been used.' };
      const sub = I.cart ? I.cart.subtotal() : 0;
      if (sub < c.min) return { ok:false, msg:`${c.code} needs an order above ${I.money(c.min)}.` };
      save('ittar.coupon', c.code); I.emit('cart:change', {}); return { ok:true, msg:`${c.code} applied: ${c.title}.` };
    },
    clear(){ save('ittar.coupon', null); I.emit('cart:change', {}); }
  };
  I.totals = function(){
    const cart = I.cart; const items = cart ? cart.items() : [];
    const count = items.reduce((a, x) => a + x.qty, 0);
    const subtotal = cart ? cart.subtotal() : 0;
    const bundle = Math.round(subtotal * I.bundleRate(count));
    let c = I.coupon.get(); if (c && subtotal < c.min) c = null;
    const after = subtotal - bundle;
    const coupon = c ? Math.round(c.type === 'pct' ? after * c.value / 100 : Math.min(c.value, after)) : 0;
    const delivery = subtotal === 0 || subtotal >= 5000 ? 0 : 250;
    return { items, count, subtotal, bundle, coupon, couponCode: c ? c.code : null, delivery, total: Math.max(0, after - coupon + delivery) };
  };

  /* ---------- account (demo only, nothing leaves the browser) ---------- */
  I.account = {
    user(){ return load('ittar.user', null); },
    login(email, name){ const u = { email, name: name || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), since:'2026' }; save('ittar.user', u); I.emit('account:change', u); return u; },
    logout(){ save('ittar.user', null); I.emit('account:change', null); }
  };
  /* sample past orders so the Orders and Track pages have something real to show */
  const SEED = [
    { id:'IT-20417', date:'2026-11-02', status:'Out for delivery', step:3, items:[['mitti','100',1],['khus','12',1]], total:6400, city:'Mumbai' },
    { id:'IT-20388', date:'2026-10-14', status:'Delivered', step:4, items:[['rooh-gulab','12',2]], total:5510, city:'Mumbai' },
    { id:'IT-20291', date:'2026-08-21', status:'Delivered', step:4, items:[['oudh-kamrup','100',1]], total:18900, city:'Pune' }
  ];
  I.orders = {
    all(){ return load('ittar.orders', []).concat(SEED); },
    find(id){ id = String(id || '').trim().toUpperCase(); return I.orders.all().find(o => o.id === id) || null; },
    place(info){
      const t = I.totals();
      const o = { id:'IT-' + (20420 + Math.floor(Math.random() * 500)), date:new Date().toISOString().slice(0, 10), status:'Being packed', step:1,
        items:t.items.map(x => [x.slug, x.size, x.qty]), total:t.total, city:info.city || '', name:info.name || '', email:info.email || '', pay:info.pay || 'UPI',
        lines:{ subtotal:t.subtotal, bundle:t.bundle, coupon:t.coupon, couponCode:t.couponCode, delivery:t.delivery } };
      save('ittar.orders', [o].concat(load('ittar.orders', [])).slice(0, 10));
      save('ittar.lastOrder', o.id);
      I.coupon.clear(); if (I.cart) I.cart.clear();
      return o;
    },
    last(){ return I.orders.find(load('ittar.lastOrder', '')); }
  };
  I.orderSteps = ['Order placed', 'Being packed', 'Shipped from Kannauj', 'Out for delivery', 'Delivered'];

  /* ---------- journal ---------- */
  I.authors = [
    { slug:'ramesh-pathak', name:'Ramesh Pathak', role:'Master distiller, Kannauj', img:img('author-pathak.webp'),
      bio:'Ramesh has run copper degs in Bara Bazar for forty-one years, like his father and grandfather. He decides when a batch is finished by smell alone.' },
    { slug:'aanya-rao', name:'Aanya Rao', role:'Nose and journal editor, Mumbai', img:img('author-aanya.webp'),
      bio:'Aanya trained in Grasse, came home to Kannauj in 2019 and never left. She writes about how attar is worn, gifted and argued over.' }
  ];
  I.jcats = [
    { slug:'process', name:'Process', line:'Degs, fire, bamboo and patience.' },
    { slug:'harvest', name:'Harvest', line:'Where the flowers, roots and clay come from.' },
    { slug:'culture', name:'Culture', line:'Attar in Indian homes, streets and weddings.' },
    { slug:'wearing', name:'Wearing', line:'How to put it on and make it last.' }
  ];
  I.journal = [
    { slug:'how-we-bake-the-rain', title:'How we bake the rain', cat:'process', author:'ramesh-pathak', date:'2026-10-28', mins:6, img:img('journal-kiln.webp'), scent:'mitti',
      dek:'Mitti starts as a dry pond bed in May. Eleven days later it smells like the first storm of June.',
      body:[
        ['p','Every May, when the ponds around Kannauj dry out, we cut the cracked clay from the bed in thin plates. It has to be the top two inches, where the summer sun has baked the earth and the algae have left their smell.'],
        ['p','The plates are fired in a small brick kiln until they ring when you tap them. Then they go into the copper deg with water, and the steam carries the smell of hot clay through the bamboo chonga into a bhapka of sandalwood oil sitting in cold water.'],
        ['h','Eleven days, one smell'],
        ['p','We change the clay every day and keep the same oil. On the eleventh morning the oil has taken in so much petrichor that one drop on the back of the hand smells like the street outside after rain.'],
        ['q','If it smells of earth, it is not ready. When it smells of rain, it is.'],
        ['p','Thirty-eight kilos of baked clay give us roughly a kilo of Mitti. It rests in leather kuppis for three months before it is bottled.']
      ] },
    { slug:'four-tonnes-before-breakfast', title:'Four tonnes before breakfast', cat:'harvest', author:'ramesh-pathak', date:'2026-10-09', mins:5, img:img('journal-rose-market.webp'), scent:'rooh-gulab',
      dek:'The rose mandi opens at five. By seven, the petals that will become Rooh Gulab are already in the deg.',
      body:[
        ['p','Damask roses lose their smell fast once the sun is up, so the farmers pick in the dark and bring the petals to the mandi in jute sacks. The price is set by the basket and by the nose.'],
        ['h','Weighed by hand'],
        ['p','Every load goes onto an old brass balance. We buy only petals that are still cold and a little wet. Anything warm goes to the gulkand makers instead.'],
        ['q','Four tonnes of roses, one kilo of rooh. That is the whole economics of this bottle.'],
        ['p','Rooh is the oil that floats to the top of the receiver when roses are distilled with water alone. Nothing is added. It is the most expensive thing we make that is not oud.']
      ] },
    { slug:'the-house-that-cools-itself', title:'The house that cools itself', cat:'culture', author:'aanya-rao', date:'2026-09-17', mins:4, img:img('journal-khus.webp'), scent:'khus',
      dek:'Before air conditioning, North India hung wet roots in its doorways. That is where Khus comes from.',
      body:[
        ['p','A khus chik is a screen woven from vetiver roots. Hang it in a doorway, splash it with water, and the hot loo wind turns cool and green as it passes through.'],
        ['p','My grandmother kept a brass lota by the door just for this. The smell of the house in May was wet roots and dust.'],
        ['h','Bottling a doorway'],
        ['p','Our Khus is distilled from two-year-old roots for nine days. It is the coldest smell we make: cut grass, lime peel, and a thin line of smoke underneath.']
      ] },
    { slug:'one-drop-three-places', title:'One drop, three places', cat:'wearing', author:'aanya-rao', date:'2026-08-30', mins:3, img:img('journal-attar-shop.webp'), scent:'shamama',
      dek:'Attar is oil, not spray. It sits close, lasts all day and asks to be worn differently.',
      body:[
        ['p','In the old attar shops of Kannauj, the seller draws a thin glass rod from the bottle and touches it to the back of your wrist. That single line is how you are meant to wear it.'],
        ['h','Where to put it'],
        ['p','One drop on the inside of the wrist, pressed, not rubbed. Touch the wrist to the side of the neck. Whatever is left goes behind one ear.'],
        ['q','Rubbing breaks the top notes. Press and let it sit.'],
        ['p','Because there is no alcohol, attar warms with your skin and opens slowly. Expect the first hour to be quiet and the fourth to be the best.']
      ] },
    { slug:'picking-mogra-after-dark', title:'Picking mogra after dark', cat:'harvest', author:'aanya-rao', date:'2026-07-12', mins:4, img:img('journal-mogra.webp'), scent:'mogra',
      dek:'Jasmine buds are picked closed in the evening and distilled the moment they open.',
      body:[
        ['p','Mogra opens after sunset, and that is when it smells strongest. The pickers work in the last hour of light and bring the buds in tight, still green at the tips.'],
        ['p','In the flower market the same buds become gajra strings for hair and wedding garlands. We buy from the same sellers, earlier in the evening.'],
        ['h','Timing is everything'],
        ['p','We lay the buds in the deg as they start to split. An hour early and the oil smells green; an hour late and it smells of tea.']
      ] },
    { slug:'why-oud-soaks-for-a-month', title:'Why oud soaks for a month', cat:'process', author:'ramesh-pathak', date:'2026-06-03', mins:5, img:img('journal-agarwood.webp'), scent:'oudh-kamrup',
      dek:'Agarwood from Kamrup is hard, dark and stubborn. It has to be soaked before it will give anything up.',
      body:[
        ['p','Oud comes from agarwood trees that turn dark and resinous after an infection. The best of it grows in the Kamrup district of Assam.'],
        ['p','We chip the wood by hand and soak it in water for a month, until it softens and starts to ferment. That sweet animal note in Oudh Kamrup comes from this step.'],
        ['h','Slow fire'],
        ['p','The distillation runs low and slow for fourteen days. A hundred and twenty kilos of wood give us half a kilo of oil.'],
        ['q','Everything about oud is patience, including the price.']
      ] }
  ];
  I.post = s => I.journal.find(p => p.slug === s);
  I.author = s => I.authors.find(a => a.slug === s);
  I.jcat = s => I.jcats.find(c => c.slug === s);
  I.fmtDate = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' }); } catch(e){ return d; } };

  /* ---------- stores ---------- */
  I.stores = [
    { slug:'kannauj', name:'Kannauj Distillery Shop', city:'Kannauj', img:img('store-kannauj.webp'),
      address:'Bara Bazar, Kannauj, Uttar Pradesh 209725', phone:'+91 5694 234 118', email:'kannauj@youssefparfum.in', hours:'Every day, 8:00 to 19:00',
      note:'Smell the degs running in the courtyard behind the shop. Rose season is April.' },
    { slug:'mumbai', name:'Pali Hill Studio', city:'Mumbai', img:img('store-mumbai.webp'),
      address:'14 Pali Hill, Bandra West, Mumbai 400050', phone:'+91 22 4971 0214', email:'studio@youssefparfum.in', hours:'Wed to Sun, 11:00 to 19:30',
      note:'Book a 40-minute blending session and leave with a 12 ml bottle of your own.' },
    { slug:'delhi', name:'Mehrauli Counter', city:'New Delhi', img:img('store-delhi.webp'),
      address:'Kalka Das Marg, Mehrauli, New Delhi 110030', phone:'+91 11 4105 7720', email:'delhi@youssefparfum.in', hours:'Tue to Sun, 11:00 to 20:00',
      note:'A small counter in a 1930s haveli courtyard. All six attars, plus the kuppi-aged reserves.' }
  ];

  /* ---------- FAQs ---------- */
  I.faqs = [
    { cat:'Attar', q:'What is attar, and how is it different from perfume?', a:'Attar is a perfume oil distilled into a base of sandalwood oil, or taken pure as with Rooh Gulab. There is no alcohol, so it sits closer to the skin, lasts much longer and opens slowly with body heat.' },
    { cat:'Attar', q:'How long does one bottle last?', a:'A 12 ml bottle is roughly 300 single-drop wears. The 100 ml bottle is meant to be decanted, gifted or kept for years: attar improves as it ages.' },
    { cat:'Attar', q:'Will it stain my clothes?', a:'Darker attars like Shamama and Oudh Kamrup can mark white cotton. Wear them on skin, not fabric, and let them dry for a minute before you dress.' },
    { cat:'Orders', q:'How long does delivery take?', a:'Every order ships from Kannauj within two working days, packed in a cedar box. Metro cities usually get it in three to four days, the rest of India in five to seven.' },
    { cat:'Orders', q:'Is delivery free?', a:'Delivery is free on orders above ₹5,000. Below that it is a flat ₹250 anywhere in India.' },
    { cat:'Orders', q:'Can I change or cancel an order?', a:'Write to hello@youssefparfum.in within twelve hours of ordering and we will change or cancel it before it is packed.' },
    { cat:'Returns', q:'Can I return an attar?', a:'Unopened bottles can be returned within 14 days. Opened bottles cannot, which is why we suggest starting with the 12 ml size.' },
    { cat:'Returns', q:'My bottle arrived broken.', a:'Send us a photo within 48 hours of delivery and we will send a new one the same day. No need to return the pieces.' },
    { cat:'Gifting', q:'Do you gift wrap?', a:'Every order already comes in a cedar box tied with red thread. Add a note at checkout and we will write it by hand.' },
    { cat:'Gifting', q:'Can I order for a wedding?', a:'Yes. For 20 or more bottles we make custom batches and labels. Write to studio@youssefparfum.in at least six weeks before the date.' }
  ];

  /* ---------- privacy (short, real-world structure, fictional company) ---------- */
  I.privacy = [
    ['What we collect', 'Your name, email, phone and delivery address when you order, and your payment status from our payment partner. We never see or store full card numbers.'],
    ['Why we collect it', 'To pack and deliver your order, send order updates and, only if you subscribe, the occasional letter when a new batch comes off the deg.'],
    ['Cookies', 'This site keeps your bag, wishlist and compare list in your own browser. We use no advertising cookies and no cross-site tracking.'],
    ['Who we share it with', 'Our courier partners get your name, address and phone to deliver. Our payment partner processes payments. Nobody else.'],
    ['How long we keep it', 'Order records are kept for eight years because Indian tax law asks us to. Newsletter details are deleted the day you unsubscribe.'],
    ['Your rights', 'You can ask for a copy of your data, ask us to correct it, or ask us to delete it, subject to legal record-keeping. Write to privacy@youssefparfum.in and we reply within 30 days.']
  ];

  /* ---------- extra imagery for the new pages ---------- */
  I.pageImg = {
    aboutFamily: img('about-family.webp'), aboutBlend: img('about-blending.webp'),
    contact: img('contact-letter.webp'), track: img('track-boxes.webp'),
    comingSoon: img('coming-kesar.webp'), popup: img('popup-box.webp'), account: img('account-dabber.webp')
  };

  /* ---------- reviews for product pages ---------- */
  I.reviews = {
    'mitti':[ ['Ishita M.', 'Mumbai', 5, 'I opened it in a Mumbai October and the whole room went to June. Lasts the full day on my wrist.'], ['Karan S.', 'Delhi', 5, 'Bought the 12 ml to try, came back for the 100 ml in a week.'], ['Neha P.', 'Pune', 4, 'Very earthy in the first ten minutes, then soft and warm. Exactly as described.'] ],
    'rooh-gulab':[ ['Farah K.', 'Lucknow', 5, 'This is what my nani’s cupboard smelled like. Real rose, not soap rose.'], ['Arjun D.', 'Bengaluru', 4, 'Strong. One drop is enough, two is too much.'] ],
    'khus':[ ['Meera V.', 'Jaipur', 5, 'Cold, green and smoky. My summer scent now.'], ['Rohan T.', 'Chennai', 4, 'Lighter than I expected, reapply after lunch.'] ],
    'shamama':[ ['Zoya A.', 'Hyderabad', 5, 'Saffron and clove for days. Wore it to a winter wedding and three people asked.'], ['Vikram R.', 'Kolkata', 5, 'Dense, warm and sweet. Not for summer.'] ],
    'mogra':[ ['Anjali N.', 'Kochi', 5, 'Exactly like a fresh gajra. Creamy and bright.'], ['Sana Q.', 'Mumbai', 4, 'Beautiful, a little green at first.'] ],
    'oudh-kamrup':[ ['Imran H.', 'Delhi', 5, 'Smoky leather with a sweetness underneath. Worth every rupee.'], ['Devika L.', 'Goa', 5, 'Lasts two days on a scarf. Unreal.'] ]
  };

  /* ---------- shared page helpers ---------- */
  I.dropSVG = (c = '#C9822F', cls = 'ui-empty__drop') => `<svg class="${cls}" viewBox="0 0 20 28" aria-hidden="true"><path d="M10 .8C8.4 4.6 1 12.4 1 18.4a9 9 0 0 0 18 0C19 12.4 11.6 4.6 10 .8z" fill="${c}"/><path d="M5.6 17.4c0-2.4 1.6-5 3-6.6" stroke="rgba(255,255,255,.75)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  /* entrance: blur(10px)+y28 -> 0, staggered; items below the fold reveal on scroll. Returns cleanup. */
  I.reveal = function(root, sel, opts = {}){
    if (I.reduced || !window.gsap) return () => {};
    const els = Array.from(root.querySelectorAll(sel)); if (!els.length) return () => {};
    const ctx = gsap.context(() => {
      const vh = innerHeight * .92;
      const above = els.filter(e => e.getBoundingClientRect().top < vh), below = els.filter(e => e.getBoundingClientRect().top >= vh);
      if (above.length) gsap.fromTo(above, { opacity:0, y:28, filter:'blur(10px)' }, { opacity:1, y:0, filter:'blur(0px)', duration:.9, ease:'expo.out', stagger:opts.stagger ?? .06, delay:opts.delay ?? .15, clearProps:'filter,transform,opacity' });
      if (below.length && window.ScrollTrigger){
        gsap.set(below, { opacity:0, y:28, filter:'blur(10px)' });
        ScrollTrigger.batch(below, { start:'top 92%', once:true, onEnter:b => gsap.to(b, { opacity:1, y:0, filter:'blur(0px)', duration:.9, ease:'expo.out', stagger:.08, clearProps:'filter,transform,opacity' }) });
      }
    }, root);
    return () => ctx.revert();
  };
  /* account side nav, shared by account / orders / wishlist / coupons / compare */
  I.acctNav = function(active){
    const u = I.account.user();
    const L = [['account','#/account','Dashboard'],['orders','#/account/orders','My orders', I.orders.all().length],['wishlist','#/wishlist','Wishlist', I.wishlist.count()],['compare','#/compare','Compare', I.compare.count()],['coupons','#/coupons','My coupons', I.coupons.filter(c => c.status === 'active').length],['track','#/track-order','Track an order']];
    return `<nav class="ui-acct__nav" aria-label="Account">${L.map(([k, h, t, n]) => `<a href="${h}" class="${k === active ? 'is-on' : ''}"${k === active ? ' aria-current="page"' : ''}>${t}${n != null ? `<i>${n}</i>` : ''}</a>`).join('')}${u ? '<button type="button" data-logout>Log out</button>' : '<a href="#/login">Log in</a>'}</nav>`;
  };
  /* wire any [data-logout] inside root */
  I.bindLogout = function(root){
    const fn = e => { const b = e.target.closest('[data-logout]'); if (!b) return; I.account.logout(); I.toast && I.toast('Logged out'); location.hash = '#/login'; };
    root.addEventListener('click', fn); return () => root.removeEventListener('click', fn);
  };
  /* cart line helpers */
  I.unitPrice = it => { const s = I.bySlug(it.slug); return s ? (String(it.size) === '12' ? s.priceSmall : s.price) : 0; };

  /* ---------- search ---------- */
  I.search = function(q){
    q = String(q || '').trim().toLowerCase();
    if (!q) return { scents: [], posts: [] };
    const hit = t => String(t).toLowerCase().includes(q);
    const scents = I.scents.filter(s => [s.name, s.full, s.family, s.line, s.story, s.season, ...s.notes.top, ...s.notes.heart, ...s.notes.base].some(hit));
    const posts = I.journal.filter(p => [p.title, p.dek, I.jcat(p.cat).name, ...p.body.map(b => b[1])].some(hit));
    return { scents, posts };
  };
})();
