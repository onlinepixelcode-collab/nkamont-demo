/* Nkamont core runtime: theme, smooth scroll, pinned scenes, reveals, chrome. */
(function () {
  'use strict';
  const d = document, html = d.documentElement, body = d.body;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const reduced = html.classList.contains('reduced');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mobile = () => innerWidth < 900;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- public API used by scenes and tools ---------- */
  const sceneSubs = {}, themeSubs = [];
  const NK = window.NK = {
    reduced, mobile, finePointer, lenis: null,
    progress: {},
    onScene(name, cb) { (sceneSubs[name] = sceneSubs[name] || []).push(cb); if (NK.progress[name] != null) cb(NK.progress[name]); },
    emitScene(name, p) { NK.progress[name] = p; (sceneSubs[name] || []).forEach(f => f(p)); },
    get theme() { return html.getAttribute('data-theme'); },
    onTheme(cb) { themeSubs.push(cb); },
    fmt: (n) => Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' '),
    money: (n) => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' '),
    store: {
      get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
      push(k, v) { const a = NK.store.get(k, []); a.unshift(v); NK.store.set(k, a.slice(0, 200)); },
    },
    toast(msg) {
      let t = $('#nkToast');
      if (!t) { t = d.createElement('div'); t.id = 'nkToast'; t.className = 'toast frost frost-strong'; t.setAttribute('role', 'status'); body.appendChild(t); }
      t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3600);
    },
  };

  /* ---------- theme: auto by local time, manual override remembered ---------- */
  const themeFor = (mode) => mode === 'auto' ? ((h => h >= 6 && h < 18)(new Date().getHours()) ? 'light' : 'dark') : mode;
  function applyTheme(mode, animate, origin) {
    const next = themeFor(mode), prev = html.getAttribute('data-theme');
    html.setAttribute('data-theme-mode', mode);
    if (next === prev) return;
    const swap = () => { html.setAttribute('data-theme', next); themeSubs.forEach(f => f(next)); if (hasGsap) ScrollTrigger.refresh(); };
    const ts = $('.theme-sweep');
    // circular reveal from the button (View Transitions), sweep as fallback
    if (animate && !reduced && origin && d.startViewTransition) {
      const x = origin.x, y = origin.y, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      html.classList.add('theme-vt', next === 'dark' ? 'to-dark' : 'to-light');
      const vt = d.startViewTransition(swap);
      vt.ready.then(() => {
        html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 900, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' });
        html.animate({ transform: ['scale(1)', 'scale(.96)'], filter: ['brightness(1)', next === 'dark' ? 'brightness(.6)' : 'brightness(1.15)'] }, { duration: 900, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-old(root)' });
        const ring = d.createElement('span'); ring.className = 'theme-ring'; ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.style.setProperty('--r', r + 'px');
        d.body.appendChild(ring); setTimeout(() => ring.remove(), 1000);
      }).catch(() => {});
      vt.finished.finally(() => html.classList.remove('theme-vt', 'to-dark', 'to-light'));
      return;
    }
    if (animate && ts && !reduced) {
      ts.style.setProperty('--sx', next === 'light' ? '85%' : '15%');
      ts.classList.remove('go'); void ts.offsetWidth; ts.classList.add('go');
      setTimeout(swap, 380);
    } else swap();
  }
  $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
    const m = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('nk-theme', m); } catch (e) { /* ignore */ }
    const rc = b.getBoundingClientRect();
    b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    applyTheme(m, true, { x: rc.left + rc.width / 2, y: rc.top + rc.height / 2 });
  }));
  applyTheme(html.getAttribute('data-theme-mode') || 'auto', false);
  setInterval(() => { if (html.getAttribute('data-theme-mode') === 'auto') applyTheme('auto', true); }, 60000);

  /* ---------- smooth scroll ---------- */
  if (hasGsap && !reduced && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    NK.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: -90 });
    }));
  }

  /* ---------- text splitting ---------- */
  $$('.split-lines').forEach(el => {
    const parts = el.innerHTML.split(/<br\s*\/?>/i);
    el.innerHTML = parts.map(p => `<span class="ln"><span>${p.trim()}</span></span>`).join('');
  });
  $$('[data-words]').forEach(el => {
    const walk = (node) => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) frag.appendChild(d.createTextNode(w));
            else { const s = d.createElement('span'); s.className = 'w'; s.textContent = w; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- reveals ---------- */
  function revealLines(el, delay = 0) {
    const spans = $$('.ln > span', el);
    if (!hasGsap || reduced) return;
    gsap.fromTo(spans, { yPercent: 115, rotate: 2 }, { yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay });
  }
  const heroTitle = $('[data-hero-title]');
  if (hasGsap && !reduced) {
    $$('.split-lines').forEach(el => { if (el !== heroTitle) gsap.set($$('.ln > span', el), { yPercent: 115 }); });
    if (heroTitle) gsap.set($$('.ln > span', heroTitle), { yPercent: 115 });
  }
  const io = new IntersectionObserver((ents) => {
    ents.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target; io.unobserve(el);
      if (el.classList.contains('split-lines')) revealLines(el);
      else if (el.classList.contains('reveal')) {
        if (hasGsap && !reduced) {
          const sibs = $$('.reveal', el.parentElement).filter(x => !x._rv);
          const i = Math.max(0, sibs.indexOf(el));
          el._rv = 1;
          gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', delay: Math.min(i, 6) * 0.07 });
        } else { el.style.opacity = 1; el.style.transform = 'none'; }
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  $$('.reveal, .split-lines').forEach(el => { if (el !== heroTitle && !el.closest('[data-step]')) io.observe(el); });

  /* word-by-word scroll reveal */
  $$('[data-words]').forEach(el => {
    const ws = $$('.w', el);
    if (!hasGsap || reduced) { ws.forEach(w => w.classList.add('on')); return; }
    ScrollTrigger.create({ trigger: el, start: 'top 80%', end: 'bottom 40%', scrub: true,
      onUpdate: s => { const n = Math.round(s.progress * ws.length); ws.forEach((w, i) => w.classList.toggle('on', i < n)); } });
  });

  /* counters, ticks, bars */
  const io2 = new IntersectionObserver((ents) => ents.forEach(en => {
    if (!en.isIntersecting) return; const el = en.target; io2.unobserve(el);
    if (el.dataset.count != null) {
      const to = +el.dataset.count; if (reduced || !hasGsap) { el.textContent = to; return; }
      const o = { v: 0 }; gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
    }
    if (el.dataset.ticks != null) $$('i', el).forEach((t, i) => setTimeout(() => { t.classList.add('on'); if (i % 5 === 4) t.classList.add('mid'); }, reduced ? 0 : i * 28));
    if (el.hasAttribute('data-bars') && hasGsap && !reduced) gsap.from($$('.b span', el), { scaleY: 0, transformOrigin: 'bottom', duration: 1.2, ease: 'expo.out', stagger: 0.08 });
  }), { threshold: 0.3 });
  $$('[data-count],[data-ticks],[data-bars]').forEach(el => io2.observe(el));

  /* ---------- parallax ---------- */
  if (hasGsap && !reduced) {
    $$('[data-par]').forEach(el => {
      const k = parseFloat(el.dataset.par) || 0.15;
      gsap.fromTo(el, { yPercent: -k * 50 }, { yPercent: k * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('[data-float]').forEach(el => gsap.to(el, { y: -14, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
  }

  /* ---------- pinned 3D scenes with captions ---------- */
  function setupScenePin(pin) {
    const name = pin.dataset.scenePin;
    const lines = $$('.scene-line', pin), rows = $$('[data-hud-row]', pin);
    const bar = $('.scene-progress i', pin), pls = $$('[data-pl]', pin);
    const n = Math.max(lines.length, 1);
    const update = (p) => {
      if (bar) bar.style.transform = `scaleX(${p})`;
      const k = Math.min(n - 1, Math.floor(p * n * 0.999));
      lines.forEach((l, i) => {
        const on = i === k; if (l._on === on) return; l._on = on;
        if (hasGsap && !reduced) gsap.to(l, { autoAlpha: on ? 1 : 0, y: on ? 0 : (i < k ? -30 : 30), duration: .7, ease: 'expo.out' });
        else l.style.opacity = on ? 1 : 0;
      });
      rows.forEach((r, i) => {
        const ok = p > (i + 1) / (rows.length + 1.4);
        if (r._ok === ok) return; r._ok = ok; r.classList.toggle('ok', ok);
        const st = $('.st', r); if (!st) return;
        if (!r._orig) r._orig = st.textContent;
        st.textContent = ok ? (r.dataset.val || (r._orig === 'PENDING' || r._orig === '—' || r._orig === 'TESTING…' ? 'PASS' : r._orig)) : r._orig;
      });
      pls.forEach((el, i) => { el.style.opacity = Math.min(1, Math.max(0, (p - i * 0.08) * 6)); });
      NK.emitScene(name, p);
    };
    if (!hasGsap) { update(0.5); return; }
    ScrollTrigger.create({
      trigger: pin, start: 'top top', end: () => '+=' + (innerHeight * (n + 1.2)), pin: true, scrub: true, anticipatePin: 1,
      onUpdate: s => update(s.progress), onRefresh: s => update(s.progress),
    });
    update(0);
  }
  $$('[data-scene-pin]').forEach(setupScenePin);

  /* home story */
  const story = $('[data-story-pin]');
  if (story) {
    const steps = $$('[data-step]', story), chapters = $$('.story-chapters span', story), stats = $$('.stat', story);
    const cuts = [0, .17, .36, .55, .74, 1.01];
    const hv = $('#hudV'), hk = $('#hudKw'), hl = $('#hudLink');
    let cur = -1;
    const update = (p) => {
      const k = cuts.findIndex((c, i) => p >= c && p < cuts[i + 1]);
      if (k !== cur) {
        cur = k;
        steps.forEach((s, i) => {
          const on = +s.dataset.step === k;
          if (hasGsap && !reduced) gsap.to(s, { opacity: on ? 1 : 0, y: on ? 0 : 40, duration: .8, ease: 'expo.out', overwrite: true });
          else s.style.opacity = on ? 1 : 0;
          s.style.pointerEvents = on ? 'auto' : 'none';
        });
        chapters.forEach((c, i) => c.classList.toggle('on', i <= k));
        if (hasGsap && !reduced) gsap.to(stats, { opacity: k === 4 ? 1 : 0, y: k === 4 ? 0 : 40, duration: .8, stagger: .06, ease: 'expo.out', overwrite: true });
        else stats.forEach(s => { s.style.opacity = k === 4 ? 1 : 0; s.style.transform = 'none'; });
        if (k === 4) $$('[data-count]', story).forEach(el => { el.textContent = el.dataset.count; });
      }
      if (hv) hv.textContent = p > .17 ? '11 kV → 400 V' : '0 V';
      if (hk) hk.textContent = (p < .17 ? 0 : Math.min(1, (p - .17) / .4) * 186.4).toFixed(1) + ' kW';
      if (hl) hl.textContent = p > .55 ? '10 GBPS' : 'OFFLINE';
      NK.emitScene('story', p);
    };
    if (hasGsap) ScrollTrigger.create({ trigger: story, start: 'top top', end: () => '+=' + innerHeight * 5, pin: true, scrub: true, anticipatePin: 1, onUpdate: s => update(s.progress), onRefresh: s => update(s.progress) });
    update(0);
  }

  /* horizontal sectors */
  const hs = $('[data-hscroll]');
  if (hs && hasGsap && !reduced) {
    const track = $('.hscroll-track', hs);
    ScrollTrigger.matchMedia({
      '(min-width: 900px)': () => {
        const dist = () => track.scrollWidth - innerWidth;
        const tw = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true } });
        $$('[data-sx]', hs).forEach(img => gsap.fromTo(img, { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } }));
      },
    });
  }

  /* mobile: swipe progress for the sector row */
  if (hs) {
    const track = $('.hscroll-track', hs), bar = $('.hs-bar i', hs);
    const upd = () => { const max = track.scrollWidth - track.clientWidth; const p = max > 0 ? track.scrollLeft / max : 0; if (bar) bar.style.transform = 'scaleX(' + Math.max(.12, p) + ')'; if (p > .05) hs.classList.add('swiped'); };
    track.addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* full-bleed sector panels */
  if (hasGsap && !reduced) $$('[data-sector-full]').forEach(s => {
    const img = $('.sf-img', s), inn = $('.sf-in', s);
    gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.from(inn.children, { y: 60, opacity: 0, stagger: .08, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 30%' } });
  });

  /* EPC process line */
  const epcLine = $('[data-epc-line] i'), epc = $('[data-epc]');
  if (epc) {
    const st = $$('.step', epc);
    const upd = p => { if (epcLine) epcLine.style.transform = `scaleX(${p})`; st.forEach((s, i) => s.classList.toggle('on', p >= i / st.length + .02)); };
    if (hasGsap) ScrollTrigger.create({ trigger: epc, start: 'top 75%', end: 'bottom 45%', scrub: true, onUpdate: s => upd(s.progress) }); else upd(1);
  }

  /* engineering diagrams: draw on scroll */
  $$('[data-diagram]').forEach(fig => {
    const paths = $$('.draw', fig), nodes = $$('.node', fig);
    paths.forEach(p => { if (p.classList.contains('dash')) return; const L = p.getTotalLength ? p.getTotalLength() : 600; p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; p._L = L; });
    if (!reduced) nodes.forEach(n => { n.style.opacity = 0; n.style.transform = 'translateY(10px)'; n.style.transition = 'opacity .7s, transform .9s cubic-bezier(.16,1,.3,1)'; });
    const go = () => {
      fig.classList.add('live');
      nodes.forEach((n, i) => setTimeout(() => { n.style.opacity = 1; n.style.transform = 'none'; }, i * 70));
      if (hasGsap && !reduced) gsap.to(paths.filter(p => p._L), { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.06, delay: .2 });
      else paths.forEach(p => p.style.strokeDashoffset = 0);
    };
    if (reduced) { fig.classList.add('live'); return; }
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); go(); } }, { threshold: .25 }); o.observe(fig);
  });

  /* ---------- header ---------- */
  const hdr = $('#hdr');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    if (hdr) {
      hdr.classList.toggle('solid', y > 40);
      const menuOpen = html.classList.contains('menu-open') || $('#mega.open');
      if (menuOpen) hdr.classList.add('menu-on'); else hdr.classList.remove('menu-on');
    }
    lastY = y;
    const max = d.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? y / max : 0;
    const n = Math.round(p * progressCells.length);
    progressCells.forEach((c, i) => c.classList.toggle('on', i < n));
  };
  const progressCells = $$('.progress i');
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mega menu */
  const mega = $('#mega'), megaBtn = $('[data-mega]');
  if (mega && megaBtn) {
    const set = (open) => { mega.classList.toggle('open', open); megaBtn.setAttribute('aria-expanded', String(open)); };
    megaBtn.addEventListener('click', () => set(!mega.classList.contains('open')));
    if (finePointer) {
      let t; const li = megaBtn.parentElement;
      [li, mega].forEach(el => { el.addEventListener('mouseenter', () => { clearTimeout(t); set(true); }); el.addEventListener('mouseleave', () => { t = setTimeout(() => set(false), 220); }); });
    }
    d.addEventListener('click', e => { if (!mega.contains(e.target) && !megaBtn.contains(e.target)) set(false); });
    d.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* mobile nav */
  const menuBtn = $('.menu-btn'), mnav = $('#mnav');
  if (menuBtn && mnav) {
    const set = (open) => {
      html.classList.toggle('menu-open', open); menuBtn.setAttribute('aria-expanded', String(open)); mnav.setAttribute('aria-hidden', String(!open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (NK.lenis) open ? NK.lenis.stop() : NK.lenis.start();
      if (open && hasGsap && !reduced) gsap.from($$('.mnav-list > li, .mnav-foot', mnav), { x: 40, opacity: 0, stagger: .045, duration: .8, ease: 'expo.out', delay: .12 });
    };
    menuBtn.addEventListener('click', () => set(!html.classList.contains('menu-open')));
    $$('[data-tab-menu]').forEach(b => b.addEventListener('click', () => set(!html.classList.contains('menu-open'))));
    $$('[data-sub]', mnav).forEach(b => b.addEventListener('click', () => { const s = b.nextElementSibling; s.hidden = !s.hidden; b.setAttribute('aria-expanded', String(!s.hidden)); }));
    d.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }


  /* ---------- office hours: today + live open/closed (Johannesburg time) ---------- */
  $$('[data-hours]').forEach(card => {
    let H = []; try { H = JSON.parse(card.dataset.hours); } catch (e) { return; }
    const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    let day, h;
    try {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Johannesburg', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => (p.find(x => x.type === t) || {}).value;
      day = DOW.indexOf(g('weekday')); h = +g('hour') + (+g('minute')) / 60;
    } catch (e) { const n = new Date(); day = n.getDay(); h = n.getHours() + n.getMinutes() / 60; }
    const row = d => H.find(r => r[0] === d && r[1] != null);
    const hh = n => String(n).padStart(2, '0') + ':00';
    let open = false, text = 'Closed';
    const t = row(day);
    if (t && h >= t[1] && h < t[2]) { open = true; text = 'Open now · until ' + hh(t[2]); }
    else for (let i = 0; i < 8; i++) { const d = (day + i) % 7, r = row(d); if (!r || (i === 0 && h >= r[1])) continue; text = 'Closed · opens ' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : DOW[d]) + ' ' + hh(r[1]); break; }
    const pill = $('[data-open-pill]', card);
    if (pill) { pill.classList.toggle('is-open', open); $('span', pill).textContent = text; }
    const li = $('[data-dow="' + day + '"]', card);
    if (li) { li.classList.add('is-today'); $('.hd', li).insertAdjacentHTML('beforeend', '<em>Today</em>'); }
  });

  /* ---------- cursor, glare, magnetic, frost thaw ---------- */
  if (finePointer && !reduced) {
    html.classList.add('has-cursor');
    const cur = $('.cursor'), lbl = $('.cursor .lbl'), glare = $('.glare');
    let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      const t = e.target.closest ? e.target : null; if (!t) return;
      const hot = t.closest('a,button,[role="slider"],label,summary,.opt,input[type="range"]');
      cur.classList.toggle('hot', !!hot);
      const lab = t.closest('[data-cursor]');
      cur.classList.toggle('has-lbl', !!lab); if (lab) lbl.textContent = lab.dataset.cursor;
      const f = t.closest('.frost');
      if (f) { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    }, { passive: true });
    d.addEventListener('pointerleave', () => { cur.style.opacity = 0; });
    d.addEventListener('pointerenter', () => { cur.style.opacity = 1; });
    if (glare) glare.classList.add('on');
    const loop = () => {
      cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22;
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      if (glare) glare.style.transform = `translate3d(${mx}px,${my}px,0)`;
      requestAnimationFrame(loop);
    };
    loop();
    $$('[data-magnetic]:not(.btn)').forEach(el => {
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; el.style.transform = `translate(${x * .18}px,${y * .28}px)`; });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- before / after sliders ---------- */
  $$('[data-ba]').forEach(ba => {
    const btn = $('.handle button', ba);
    const set = (pct) => { pct = Math.max(2, Math.min(98, pct)); ba.style.setProperty('--pos', pct + '%'); btn && btn.setAttribute('aria-valuenow', Math.round(pct)); };
    let drag = false;
    const pos = e => { const r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    ba.addEventListener('pointerdown', e => { drag = true; ba.setPointerCapture(e.pointerId); pos(e); });
    ba.addEventListener('pointermove', e => { if (drag) pos(e); });
    ba.addEventListener('pointerup', () => { drag = false; });
    btn && btn.addEventListener('keydown', e => { const v = +btn.getAttribute('aria-valuenow'); if (e.key === 'ArrowLeft') { set(v - 5); e.preventDefault(); } if (e.key === 'ArrowRight') { set(v + 5); e.preventDefault(); } });
    if (hasGsap && !reduced) { const o = { v: 50 }; gsap.fromTo(o, { v: 82 }, { v: 50, duration: 1.6, ease: 'expo.out', onUpdate: () => set(o.v), scrollTrigger: { trigger: ba, start: 'top 75%' } }); }
  });

  /* range fill */
  const rangeFill = r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
  $$('input.range').forEach(r => { rangeFill(r); r.addEventListener('input', () => rangeFill(r)); });
  NK.rangeFill = rangeFill;

  /* segmented controls */
  $$('.seg').forEach(seg => seg.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', seg).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    seg.dispatchEvent(new CustomEvent('change', { detail: b.dataset.v, bubbles: true }));
  }));

  /* ---------- cookie banner (POPIA) ---------- */
  const ck = $('#cookie');
  if (ck && !NK.store.get('nk-cookie')) setTimeout(() => ck.classList.add('show'), 2600);
  $$('[data-cookie]').forEach(b => b.addEventListener('click', () => { NK.store.set('nk-cookie', { v: b.dataset.cookie, t: Date.now() }); ck.classList.remove('show'); }));

  /* ---------- clock / sun state ---------- */
  const clock = $('#localClock'), sun = $('#sunState');
  const tick = () => {
    const n = new Date(); if (clock) clock.textContent = n.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false });
    const h = n.getHours(); if (sun) sun.textContent = h >= 6 && h < 17 ? 'SUN UP' : h >= 17 && h < 19 ? 'GOLDEN HOUR' : 'NIGHT GRID';
  };
  tick(); setInterval(tick, 20000);

  /* ---------- house image: knock out the white studio background ---------- */
  const houseC = $('#houseCanvas');
  if (houseC) {
    const img = new Image(); img.decoding = 'async'; img.src = 'assets/img/house-solar.webp';
    img.onload = () => {
      const W = Math.min(1600, img.naturalWidth), H = Math.round(W * img.naturalHeight / img.naturalWidth);
      houseC.width = W; houseC.height = H;
      const ctx = houseC.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, W, H);
      try {
        const id = ctx.getImageData(0, 0, W, H), px = id.data, seen = new Uint8Array(W * H);
        const isBg = i => { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; return r > 232 && g > 232 && b > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 14; };
        const stack = [];
        for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
        for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }
        while (stack.length) {
          const i = stack.pop(); if (seen[i]) continue; seen[i] = 1;
          if (!isBg(i)) continue;
          px[i * 4 + 3] = 0;
          const x = i % W;
          if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1);
          if (i >= W) stack.push(i - W); if (i < W * (H - 1)) stack.push(i + W);
        }
        // feather edges: soften pixels that border transparency
        for (let i = W; i < W * (H - 1); i++) {
          if (px[i * 4 + 3] === 0) continue;
          const n = (px[(i - 1) * 4 + 3] === 0) + (px[(i + 1) * 4 + 3] === 0) + (px[(i - W) * 4 + 3] === 0) + (px[(i + W) * 4 + 3] === 0);
          if (n) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; const light = (r + g + b) / 3; px[i * 4 + 3] = light > 210 ? 90 : 200; }
        }
        ctx.putImageData(id, 0, 0);
        const nc = d.getElementById('houseNight');
        if (nc) {
          nc.width = W; nc.height = H;
          const nx = nc.getContext('2d'), nd = nx.createImageData(W, H), q = nd.data;
          for (let i = 0; i < px.length; i += 4) {
            const r = px[i], g = px[i + 1], b = px[i + 2];
            q[i + 3] = px[i + 3];
            const lum = .3 * r + .59 * g + .11 * b;
            const warm = r > 170 && g > 120 && b < 170 && r - b > 45;   // lit glass / interiors
            if (warm) {
              q[i] = Math.min(255, r * 1.1 + 12); q[i + 1] = Math.min(255, g * 1.0 + 4); q[i + 2] = b * .7;
            } else {
              const k = .2 + lum / 255 * .2;                            // dark, moonlit blue
              q[i] = r * k * .8 + 4; q[i + 1] = g * k * .9 + 10; q[i + 2] = b * k * 1.15 + 24;
            }
          }
          nx.putImageData(nd, 0, 0);
          // warm light spilling from the windows
          nx.globalCompositeOperation = 'lighter'; nx.filter = 'blur(' + Math.round(W / 80) + 'px)'; nx.globalAlpha = .55;
          const glow = d.createElement('canvas'); glow.width = W; glow.height = H; const gx = glow.getContext('2d'), gd = gx.createImageData(W, H), gq = gd.data;
          for (let i = 0; i < px.length; i += 4) { if (q[i + 3] && q[i] > 170 && q[i] - q[i + 2] > 60) { gq[i] = 255; gq[i + 1] = 170; gq[i + 2] = 60; gq[i + 3] = 160; } }
          gx.putImageData(gd, 0, 0); nx.drawImage(glow, 0, 0);
          nc.classList.add('ready');
        }
      } catch (e) { /* tainted canvas: keep the original image */ }
      houseC.classList.add('ready');
    };
  }

  /* ---------- home hero entrance ---------- */
  function heroIn() {
    if (heroTitle) revealLines(heroTitle, .1);
    const house = $('[data-house]');
    if (house && hasGsap && !reduced) {
      gsap.fromTo(house, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 2.2, ease: 'expo.out', delay: .15 });
      gsap.to(house, { yPercent: -10, scale: 1.06, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    const wm = $('[data-wordmark]');
    if (wm && hasGsap && !reduced) {
      gsap.from($$('.wm-text', wm), { yPercent: 30, opacity: 0, duration: 1.6, ease: 'expo.out', delay: .1 });
      gsap.from($$('.anchors > *', wm), { scale: 0, opacity: 0, transformOrigin: 'center', duration: .8, ease: 'back.out(2)', stagger: .04, delay: .7 });
    }
  }

  /* ---------- preloader: lights cells one by one, once per session ---------- */
  const pl = $('#preloader');
  const ready = () => { body.classList.add('is-ready'); d.dispatchEvent(new Event('nk:ready')); heroIn(); if (hasGsap) ScrollTrigger.refresh(); };
  let seenPl = false; try { seenPl = sessionStorage.getItem('nk-pl') === '1'; } catch (e) { /* ignore */ }
  if (pl && !seenPl && !reduced) {
    try { sessionStorage.setItem('nk-pl', '1'); } catch (e) { /* ignore */ }
    const bar = $('#plBar'), pct = $('#plPct'), fill = $('#plFill'), spark = $('#plSpark'), stage = $('#plStage');
    const nodes = $$('.pl-node', pl), stages = [[0, 'Harvesting sunlight'], [0.4, 'Converting power'], [0.85, 'Powering up']];
    if (NK.lenis) NK.lenis.stop();
    requestAnimationFrame(() => requestAnimationFrame(() => pl.classList.add('go')));
    const t0 = performance.now() + 250, total = 1900, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let lastStage = '';
    const tick = now => {
      const t = Math.max(0, Math.min(1, (now - t0) / total)), v = ease(t);
      bar.style.transform = 'scaleX(' + v + ')';
      if (spark) spark.style.left = (v * 100) + '%';
      if (fill) fill.setAttribute('width', String(Math.round(v * 1500)));
      pct.textContent = String(Math.round(v * 100)).padStart(3, '0');
      nodes.forEach(n => n.classList.toggle('on', v >= parseFloat(n.dataset.at)));
      const st = stages.filter(x => v >= x[0]).pop()[1];
      if (stage && st !== lastStage) { lastStage = st; stage.classList.toggle('swap', false); void stage.offsetWidth; stage.textContent = st; stage.classList.add('swap'); }
      if (t < 1) return requestAnimationFrame(tick);
      pl.classList.add('full');
      setTimeout(() => {
        pl.classList.add('lift');
        setTimeout(() => { pl.classList.add('done'); if (NK.lenis) NK.lenis.start(); ready(); setTimeout(() => pl.remove(), 1100); }, 450);
      }, 420);
    };
    requestAnimationFrame(tick);
  } else {
    if (pl) pl.remove();
    const sw = $('.sweep');
    let fromNav = false; try { fromNav = sessionStorage.getItem('nk-sweep') === '1'; sessionStorage.removeItem('nk-sweep'); } catch (e) { /* ignore */ }
    if (sw && fromNav && !reduced) {
      sw.classList.add('cover'); void sw.offsetWidth;
      requestAnimationFrame(() => { sw.classList.remove('cover'); sw.classList.add('out'); });
      setTimeout(() => sw.classList.remove('out'), 1000);
    }
    requestAnimationFrame(ready);
  }

  /* ---------- page transitions: sunlight sweep ---------- */
  if (!reduced) d.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    const href = a.getAttribute('href') || '';
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    if (!/\.html(\?|#|$)/.test(href) || /^https?:/.test(href)) return;
    if (href.split('#')[0] === location.pathname.split('/').pop() && href.includes('#')) return;
    e.preventDefault();
    const sw = $('.sweep'); try { sessionStorage.setItem('nk-sweep', '1'); } catch (er) { /* ignore */ }
    sw.classList.remove('out'); sw.classList.add('in');
    setTimeout(() => { location.href = href; }, 700);
  });
  addEventListener('pageshow', e => { if (e.persisted) { const sw = $('.sweep'); sw && sw.classList.remove('in', 'out'); } });

  /* footer wordmark current + reflection */
  if (hasGsap && !reduced) {
    const ftr = $('.ftr-sunset img:not(.ftr-refl)');
    if (ftr) gsap.fromTo(ftr, { scale: 1.15, yPercent: -6 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.ftr', start: 'top bottom', end: 'top 20%', scrub: true } });
  }

  /* refresh after fonts/images settle */
  addEventListener('load', () => { if (hasGsap) ScrollTrigger.refresh(); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => hasGsap && ScrollTrigger.refresh());
})();

/* mega menu: hovering a service row swaps the preview photo */
(function () {
  const m = document.querySelector('[data-mg]'); if (!m) return;
  const rows = [...m.querySelectorAll('[data-mg-i]')], imgs = [...m.querySelectorAll('[data-mg-media] img')], media = m.querySelector('[data-mg-media]');
  const n = m.querySelector('[data-mg-n]'), t = m.querySelector('[data-mg-t]'), tot = String(rows.length).padStart(2, '0');
  const on = i => { rows.forEach((r, k) => r.classList.toggle('is-on', k === i)); imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    n.textContent = String(i + 1).padStart(2, '0') + ' / ' + tot; t.textContent = rows[i].querySelector('b').textContent; media.href = rows[i].href; };
  rows.forEach((r, i) => { r.addEventListener('mouseenter', () => on(i)); r.addEventListener('focus', () => on(i)); });
})();
