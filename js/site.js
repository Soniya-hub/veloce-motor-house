/* VELOCE — navigation, sticky header, collection filtering */
(function () {
  'use strict';

  const menu = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      if (open) document.getElementById('hdr')?.classList.add('is-stuck');
    });
  }

  const hdr = document.getElementById('hdr');
  if (hdr) {
    // over a full-bleed hero the header stays transparent until the hero is nearly gone
    const hero = document.getElementById('hero');
    const onScroll = () => {
      const trigger = hero ? hero.offsetHeight - hdr.offsetHeight - 10 : 8;
      hdr.classList.toggle('is-stuck', scrollY > trigger);
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* ---------- depth: tilt and reveal ---------- */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bindTilt(root) {
    if (reduced) return;
    (root || document).querySelectorAll('.tilt:not([data-tilt-bound])').forEach(el => {
      el.dataset.tiltBound = '1';
      el.addEventListener('pointermove', ev => {
        const r = el.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width - 0.5;
        const py = (ev.clientY - r.top) / r.height - 0.5;
        el.classList.add('is-live');
        el.style.transform =
          `perspective(900px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg) translateZ(6px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('is-live');
        el.style.transform = '';
      });
    });
  }

  let io;
  function bindRise(root) {
    if (reduced) return;
    if (!io) {
      io = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        }
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    (root || document).querySelectorAll('.rise:not(.in)').forEach(el => io.observe(el));
  }

  window.__veloceDepth = () => { bindTilt(); bindRise(); };
  window.__veloceDepth();

  /* ---------- collection page ---------- */
  const grid = document.getElementById('grid');
  if (!grid) return;

  const CARS = [
    { id:'c1',  make:'Porsche',       model:'911 Carrera',        year:2018, price:76950, miles:23400, body:'Coupe',     fuel:'Petrol',   box:'PDK',       note:'Certified' },
    { id:'c2',  make:'BMW',           model:'M4 Competition',     year:2021, price:57950, miles:18600, body:'Coupe',     fuel:'Petrol',   box:'Automatic', note:'' },
    { id:'c3',  make:'Jaguar',        model:'F-Type R',           year:2022, price:64500, miles:12900, body:'Coupe',     fuel:'Petrol',   box:'Automatic', note:'Just arrived' },
    { id:'c4',  make:'Land Rover',    model:'Defender 110',       year:2022, price:59950, miles:31200, body:'SUV',       fuel:'Diesel',   box:'Automatic', note:'' },
    { id:'c5',  make:'Porsche',       model:'Taycan 4S',          year:2022, price:68900, miles:16400, body:'Saloon',    fuel:'Electric', box:'Automatic', note:'Certified' },
    { id:'c6',  make:'Alpine',        model:'A110 S',             year:2021, price:48950, miles:14800, body:'Coupe',     fuel:'Petrol',   box:'Automatic', note:'' },
    { id:'c7',  make:'BMW',           model:'M5 Touring',         year:2020, price:52400, miles:38700, body:'Estate',    fuel:'Petrol',   box:'Automatic', note:'' },
    { id:'c8',  make:'Mercedes-Benz', model:'AMG GT 43',          year:2021, price:61200, miles:21500, body:'Saloon',    fuel:'Petrol',   box:'Automatic', note:'' },
    { id:'c9',  make:'Audi',          model:'RS6 Avant',          year:2020, price:67950, miles:34100, body:'Estate',    fuel:'Petrol',   box:'Automatic', note:'Certified' },
    { id:'c10', make:'Land Rover',    model:'Range Rover Velar',  year:2023, price:54900, miles:9800,  body:'SUV',       fuel:'Hybrid',   box:'Automatic', note:'Just arrived' },
    { id:'c11', make:'Porsche',       model:'718 Cayman GTS',     year:2020, price:58400, miles:19900, body:'Coupe',     fuel:'Petrol',   box:'Manual',    note:'' },
    { id:'c12', make:'Audi',          model:'e-tron GT',          year:2022, price:62750, miles:15300, body:'Saloon',    fuel:'Electric', box:'Automatic', note:'' }
  ];

  const state = { make: [], body: [], fuel: [], maxPrice: 80000, sort: 'price-asc' };

  const priceRange = document.getElementById('priceRange');
  const priceOut   = document.getElementById('priceOut');
  const sortBy     = document.getElementById('sortBy');
  const chipBox    = document.getElementById('chips');
  const countEl    = document.getElementById('count');
  const noneEl     = document.getElementById('none');

  const gbp = n => '£' + n.toLocaleString('en-GB');
  const mi  = n => n.toLocaleString('en-GB') + ' miles';

  const SORTS = {
    'price-asc':  (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'miles-asc':  (a, b) => a.miles - b.miles,
    'year-desc':  (a, b) => b.year - a.year
  };

  const matches = c =>
    (!state.make.length || state.make.includes(c.make)) &&
    (!state.body.length || state.body.includes(c.body)) &&
    (!state.fuel.length || state.fuel.includes(c.fuel)) &&
    c.price <= state.maxPrice;

  function card(c) {
    return `<article class="vcard tilt rise">
      <div class="vcard-media">
        <img data-real src="images/${c.id}.jpg" alt="" loading="lazy" onerror="this.remove()">
        <div class="ph"><svg viewBox="0 0 200 72"><use href="#coupe"></use></svg></div>
      </div>
      <div class="vcard-meta"><span>${c.year}</span><span>${mi(c.miles)}</span><span>${c.box}</span></div>
      <h3>${c.make} ${c.model}</h3>
      <div class="vcard-foot">
        <span class="vcard-price">${gbp(c.price)}</span>
        <a class="circ" href="#" aria-label="View the ${c.make} ${c.model}"><svg class="arw" width="11" height="11"><use href="#arw"></use></svg></a>
      </div>
    </article>`;
  }

  function chips() {
    const out = [];
    for (const key of ['make', 'body', 'fuel']) {
      for (const v of state[key]) {
        out.push(`<button class="chip" type="button" data-clear="${key}" data-val="${v}">${v}
          <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 1l6 6M7 1l-6 6" stroke="currentColor" stroke-width="1.2"/></svg></button>`);
      }
    }
    if (state.maxPrice < 80000) {
      out.push(`<button class="chip" type="button" data-clear="maxPrice">Under ${gbp(state.maxPrice)}
        <svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 1l6 6M7 1l-6 6" stroke="currentColor" stroke-width="1.2"/></svg></button>`);
    }
    chipBox.innerHTML = out.join('');
  }

  function render() {
    const list = CARS.filter(matches).sort(SORTS[state.sort]);
    grid.innerHTML = list.map(card).join('');
    countEl.textContent = list.length;
    noneEl.hidden = list.length > 0;
    chips();
    window.__veloceDepth();
  }

  document.querySelectorAll('[data-filter]').forEach(box => {
    box.addEventListener('change', () => {
      const k = box.dataset.filter, v = box.value, i = state[k].indexOf(v);
      if (box.checked && i === -1) state[k].push(v);
      if (!box.checked && i !== -1) state[k].splice(i, 1);
      render();
    });
  });

  priceRange.addEventListener('input', () => {
    state.maxPrice = Number(priceRange.value);
    priceOut.textContent = gbp(state.maxPrice);
    render();
  });

  sortBy.addEventListener('change', () => { state.sort = sortBy.value; render(); });

  chipBox.addEventListener('click', ev => {
    const chip = ev.target.closest('[data-clear]');
    if (!chip) return;
    const k = chip.dataset.clear;
    if (k === 'maxPrice') {
      state.maxPrice = 80000; priceRange.value = 80000; priceOut.textContent = gbp(80000);
    } else {
      state[k] = state[k].filter(v => v !== chip.dataset.val);
      document.querySelectorAll(`[data-filter="${k}"]`).forEach(b => {
        if (b.value === chip.dataset.val) b.checked = false;
      });
    }
    render();
  });

  document.getElementById('clearAll').addEventListener('click', () => {
    state.make = []; state.body = []; state.fuel = []; state.maxPrice = 80000;
    document.querySelectorAll('[data-filter]').forEach(b => { b.checked = false; });
    priceRange.value = 80000;
    priceOut.textContent = gbp(80000);
    render();
  });

  render();
})();
