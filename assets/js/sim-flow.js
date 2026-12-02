/* Solar simulator stage: real house photo under a time-of-day sky, plus a live energy-flow
   readout (solar, home, battery, grid) modelled hour by hour from the simulator's estimate. */
(function () {
  'use strict';
  const stage = document.getElementById('simStage');
  if (!stage) return;
  const $ = s => stage.querySelector(s);
  let sys = { kwp: 4, battery: 5, use: 'even', type: 'home', monthly: 600 };
  let t = 12;

  // typical load shapes (share of daily kWh per hour), smoothed
  const SHAPES = {
    day:  [.02,.02,.02,.02,.02,.025,.035,.045,.06,.065,.07,.07,.07,.07,.065,.06,.05,.045,.04,.035,.03,.025,.02,.02],
    eve:  [.025,.02,.02,.02,.02,.03,.05,.05,.035,.03,.03,.03,.03,.03,.03,.035,.045,.07,.085,.085,.075,.06,.045,.035],
    even: [.025,.02,.02,.02,.02,.03,.045,.05,.045,.04,.04,.04,.04,.04,.04,.045,.05,.06,.065,.065,.06,.05,.04,.03],
  };
  const sunAt = h => Math.max(0, Math.sin((h - 6) / 12 * Math.PI));

  // simulate one day in 15-minute steps; battery starts the day at 40%
  function day() {
    const daily = sys.monthly / 30, shape = SHAPES[sys.use] || SHAPES.even, cap = Math.max(0, sys.battery);
    let soc = cap * .4; const out = [];
    for (let i = 0; i <= 96; i++) {
      const h = i / 4, hi = Math.min(23, Math.floor(h));
      const load = daily * shape[hi];                       // kW (kWh per hour)
      const pv = sys.kwp * sunAt(h) * .82;
      let bat = 0, grid = 0, net = pv - load;
      if (net > 0) { const ch = Math.min(net, cap ? (cap - soc) * 4 : 0, cap * .5); bat = ch; soc += ch / 4; grid = -(net - ch); }
      else { const dis = Math.min(-net, cap ? (soc - cap * .1) * 4 : 0, cap * .5); bat = -Math.max(0, dis); soc -= Math.max(0, dis) / 4; grid = -net + bat; }
      out.push({ h, load, pv, bat, grid, soc: cap ? soc / cap : 0 });
    }
    return out;
  }

  // cut the house out of its white studio background so the sky shows through
  const img = stage.querySelector('img[data-knock]');
  if (img) {
    const go = () => {
      const W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      try {
        const id = x.getImageData(0, 0, W, H), px = id.data, seen = new Uint8Array(W * H), st = [];
        const bg = i => { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; return r > 232 && g > 232 && b > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 14; };
        for (let k = 0; k < W; k++) st.push(k, (H - 1) * W + k);
        for (let k = 0; k < H; k++) st.push(k * W, k * W + W - 1);
        while (st.length) { const i = st.pop(); if (seen[i]) continue; seen[i] = 1; if (!bg(i)) continue; px[i * 4 + 3] = 0; const xx = i % W; if (xx > 0) st.push(i - 1); if (xx < W - 1) st.push(i + 1); if (i >= W) st.push(i - W); if (i < W * (H - 1)) st.push(i + W); }
        x.putImageData(id, 0, 0);
        c.className = 'sf-cut'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', img.alt);
        img.replaceWith(c);
      } catch (e) { /* keep the photo */ }
    };
    img.complete ? go() : img.addEventListener('load', go);
  }

  let model = day();

  function sky(h) {
    // colour stops through the day
    const s = sunAt(h), dawn = Math.max(0, 1 - Math.abs(h - 6.3) / 1.4), dusk = Math.max(0, 1 - Math.abs(h - 17.8) / 1.4);
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    let top = mix([6, 14, 28], [86, 150, 214], s), bot = mix([16, 32, 56], [196, 222, 244], s);
    const warm = Math.max(dawn, dusk);
    bot = mix(bot, [250, 168, 92], warm * .75); top = mix(top, [70, 80, 140], warm * .4);
    stage.style.setProperty('--sky-t', `rgb(${top})`); stage.style.setProperty('--sky-b', `rgb(${bot})`);
    stage.style.setProperty('--day', s.toFixed(3));
    stage.style.setProperty('--warm', warm.toFixed(3));
    // sun / moon along an arc
    const p = (h - 6) / 12, x = 8 + p * 84, y = 70 - Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * 58;
    const sunEl = $('.sf-sun');
    if (sunEl) { sunEl.style.left = x + '%'; sunEl.style.top = y + '%'; sunEl.style.opacity = s > 0 ? Math.min(1, s * 3 + .2) : 0; }
    const stars = $('.sf-stars'); if (stars) stars.style.opacity = Math.max(0, 1 - s * 4 - warm);
  }

  const fmt = v => Math.abs(v) < .05 ? '0.0' : Math.abs(v).toFixed(1);
  function render() {
    const i = Math.max(0, Math.min(96, Math.round(t * 4))), r = model[i];
    sky(t);
    const set = (sel, v) => { const e = $(sel); if (e) e.textContent = v; };
    set('[data-f="pv"]', fmt(r.pv)); set('[data-f="load"]', fmt(r.load));
    set('[data-f="bat"]', fmt(r.bat)); set('[data-f="grid"]', fmt(r.grid));
    set('[data-f="soc"]', Math.round(r.soc * 100) + '%');
    set('[data-f="batS"]', sys.battery ? (r.bat > .05 ? 'Charging' : r.bat < -.05 ? 'Discharging' : 'Idle') : 'No battery');
    set('[data-f="gridS"]', r.grid > .05 ? 'Importing' : r.grid < -.05 ? 'Exporting' : 'Idle');
    const socBar = $('.sf-soc i'); if (socBar) socBar.style.transform = `scaleX(${r.soc})`;
    const line = (k, v, rev) => { const el = $(`[data-l="${k}"]`); if (!el) return; const on = Math.abs(v) > .05; el.classList.toggle('on', on); el.classList.toggle('rev', !!rev); el.style.setProperty('--spd', on ? Math.max(.35, 2.2 - Math.abs(v) * .25) + 's' : '0s'); };
    line('pv', r.pv); line('load', r.load); line('bat', r.bat, r.bat < 0); line('grid', r.grid, r.grid < 0);
    stage.classList.toggle('is-night', sunAt(t) < .02);
    // self-sufficiency for the whole day
    const tot = model.reduce((a, m) => a + m.load, 0), imp = model.reduce((a, m) => a + Math.max(0, m.grid), 0);
    set('[data-f="self"]', Math.round(Math.max(0, 1 - imp / tot) * 100) + '%');
  }

  window.addEventListener('nk:sim', e => {
    const d = e.detail || {};
    sys = { kwp: d.kwp || sys.kwp, battery: d.battery ?? sys.battery, use: d.use || sys.use, type: d.type || sys.type, monthly: d.monthly || sys.monthly };
    model = day(); render();
  });
  window.addEventListener('nk:simtime', e => { t = e.detail.t; render(); });
  render();
})();
