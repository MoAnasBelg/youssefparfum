/* lead-owned: home page = ordered section slots */
(function(){
  const ORDER = ['hero','lineup','rainmask','notes'];
  ITTAR.registerPage('home', {
    title: 'youssefparfum · Attars distilled in Kannauj',
    render(){ return ORDER.map(n => `<div class="h-slot" data-slot="${n}">${ITTAR.homeSections[n] ? ITTAR.homeSections[n].render() : ''}</div>`).join(''); },
    mount(root){
      const cleanups = [];
      ORDER.forEach(n => { const def = ITTAR.homeSections[n]; const el = root.querySelector(`[data-slot="${n}"]`);
        if (def && def.mount && el) { try { const c = def.mount(el.firstElementChild || el); if (typeof c === 'function') cleanups.push(c); } catch(e){ console.error('[section '+n+']', e); } } });
      return () => cleanups.forEach(c => { try { c(); } catch(e){} });
    }
  });
})();
