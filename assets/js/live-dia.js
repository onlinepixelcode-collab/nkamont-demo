/* Live diagrams: sector load profiles, COC test bench, product system map, EPC timeline */
(function () {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const onView = (el, fn, th = .3) => {
    if (!('IntersectionObserver' in window)) return fn();
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th }); o.observe(el);
  };
  const visible = new WeakMap();
  const track = el => { const o = new IntersectionObserver(e => visible.set(el, e[0].isIntersecting)); o.observe(el); };

  /* draw-on paths */
  const prepDraw = root => $$('.lp-draw', root).forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = reduced ? 0 : L; });

  /* 1. load profiles */
  $$('[data-lp]').forEach(fig => {
    let d; try { d = JSON.parse(fig.dataset.lp); } catch (e) { return; }
    prepDraw(fig); track(fig);
    const cur = fig.querySelector('.lp-cur'), dl = fig.querySelector('.lp-dl'), ds = fig.querySelector('.lp-ds');
    const r = k => fig.querySelector(`[data-r="${k}"]`);
    const X = h => 44 + h / 24 * 536, Y = v => 214 - v / d.max * 170;
    const fmt = v => d.max < 20 ? v.toFixed(1) + ' ' + d.unit : Math.round(v) + ' ' + d.unit;
    const show = h => {
      const i = Math.min(96, Math.max(0, Math.round(h * 4))), l = d.load[i], s = d.pv[i];
      cur.setAttribute('transform', `translate(${X(h).toFixed(1)} 0)`);
      dl.setAttribute('cy', Y(l).toFixed(1)); ds.setAttribute('cy', Y(s).toFixed(1));
      const hh = Math.floor(h), mm = Math.round((h - hh) * 60 / 15) * 15 % 60;
      r('t').textContent = String(hh % 24).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
      r('l').textContent = fmt(l); r('s').textContent = fmt(s);
      r('p').textContent = Math.round(Math.min(1, s / l) * 100) + '%';
    };
    show(12);
    let h = 5, last = 0, hover = false;
    const svg = fig.querySelector('svg');
    svg.addEventListener('pointermove', e => { const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 600; hover = true; show(Math.min(24, Math.max(0, (x - 44) / 536 * 24))); });
    svg.addEventListener('pointerleave', () => { hover = false; });
    const loop = t => {
      if (!last) last = t; const dt = Math.min(.1, (t - last) / 1000); last = t;
      if (!hover && visible.get(fig)) { h += dt * 1.6; if (h > 23.75) h = 0; show(h); }
      requestAnimationFrame(loop);
    };
    onView(fig, () => {
      fig.classList.add('in');
      $$('.lp-draw', fig).forEach((p, i) => { p.style.transition = `stroke-dashoffset 2.2s cubic-bezier(.65,0,.35,1) ${i * .25}s`; p.style.strokeDashoffset = 0; });
      if (!reduced) setTimeout(() => requestAnimationFrame(loop), 2200);
    });
  });

  /* 2. COC bench */
  $$('[data-cb]').forEach(cb => onView(cb, () => {
    cb.classList.add('in');
    $$('.cb-card', cb).forEach((c, i) => {
      const b = c.querySelector('[data-to]'), to = +b.dataset.to, dec = +b.dataset.dec, shown = b.dataset.shown;
      setTimeout(() => {
        c.classList.add('run');
        const t0 = performance.now(), dur = reduced ? 1 : 1400;
        const step = t => {
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          b.textContent = k >= 1 && shown ? shown : (to * e).toFixed(dec);
          if (k < 1) requestAnimationFrame(step); else c.classList.add('ok');
        };
        requestAnimationFrame(step);
      }, reduced ? 0 : 300 + i * 650);
    });
    setTimeout(() => cb.classList.add('done'), reduced ? 0 : 300 + 4 * 650 + 900);
  }, .25));

  /* 3. product system */
  $$('[data-ps]').forEach(ps => {
    onView(ps, () => ps.classList.add('in'), .2);
    const nodes = $$('.ps-node', ps), cards = $$('[data-node]').filter(c => !ps.contains(c));
    const focus = k => { ps.classList.toggle('focus', !!k); nodes.forEach(n => n.classList.toggle('on', n.dataset.node === k)); cards.forEach(c => c.classList.toggle('ps-on', c.dataset.node === k)); };
    cards.forEach(c => { c.addEventListener('pointerenter', () => focus(c.dataset.node)); c.addEventListener('pointerleave', () => focus(null)); });
    nodes.forEach(n => { n.addEventListener('pointerenter', () => focus(n.dataset.node)); n.addEventListener('pointerleave', () => focus(null)); });
  });

  /* 4. EPC timeline */
  $$('[data-gt]').forEach(gt => onView(gt, () => {
    gt.classList.add('in');
    const w = gt.querySelector('[data-gt-w]'), now = gt.querySelector('.gt-now'), tr = gt.querySelector('.gt-track');
    if (reduced) { w.textContent = 12; return; }
    const step = () => { const a = tr.getBoundingClientRect(), x = now.getBoundingClientRect().left, k = Math.min(1, Math.max(0, (x - a.left) / a.width));
      const done = getComputedStyle(now).opacity === '0' && k > .5; w.textContent = done ? 12 : Math.min(12, Math.ceil(k * 12));
      if (!done) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, .3));
})();
