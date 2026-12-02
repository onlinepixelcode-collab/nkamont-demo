/* Home: mini savings simulator */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var bill = $('#miniBill'); if (!bill || !window.NKSim) return;
  var type = 'home';
  function run() {
    var r = NKSim.estimate({ bill: +bill.value, type: type, battery: 1 });
    $('#miniBillOut').textContent = NK.money(+bill.value);
    $('#miniKwp').textContent = r.kwp.toFixed(1);
    $('#miniPay').textContent = r.payback.toFixed(1);
    $('#miniSave').textContent = NK.fmt(r.save);
    $('#mini25').textContent = NK.money(r.y25);
    NKSim.chart($('#miniChart'), r.cum, r.cost, { labels: false, pad: 10 });
  }
  bill.addEventListener('input', run);
  $('#miniType').addEventListener('change', function (e) { type = e.detail; run(); });
  run();
})();

/* hero: live local time */
(function () { const el = document.querySelector('[data-hx-clock]'); if (!el) return;
  const f = () => { el.textContent = 'Alberton · ' + new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' }); };
  f(); setInterval(f, 30000); })();

/* story: cards slide sideways as the page scrolls down */
(function () {
  const hz = document.querySelector('[data-hz]'); if (!hz) return;
  const track = hz.querySelector('[data-hz-track]'), cards = [...hz.querySelectorAll('[data-hz-card]')];
  const nEl = hz.querySelector('[data-hz-n]'), cEl = hz.querySelector('[data-hz-clock]'), bar = hz.querySelector('[data-hz-bar]');
  const meta = cards.map(c => { const t = c.querySelector('.hz-time'); return t.lastChild.textContent + ' · ' + t.querySelector('b').textContent; });
  let dist = 0, cur = -1;
  const size = () => { dist = Math.max(0, track.scrollWidth - innerWidth); hz.style.height = (innerHeight + dist) + 'px'; tick(); };
  function tick() {
    const r = hz.getBoundingClientRect(), p = dist ? Math.min(1, Math.max(0, -r.top / dist)) : 0;
    track.style.transform = `translate3d(${-p * dist}px,0,0)`;
    bar.style.transform = `scaleX(${p})`;
    const i = Math.min(cards.length - 1, Math.round(p * (cards.length - 1)));
    if (i !== cur) { cur = i; nEl.textContent = String(i + 1).padStart(2, '0'); cEl.textContent = meta[i]; cards.forEach((c, k) => c.classList.toggle('on', k === i)); }
    cards.forEach(c => { const b = c.getBoundingClientRect(), mid = (b.left + b.width / 2) / innerWidth - .5; c.style.setProperty('--tilt', mid.toFixed(3)); });
  }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', size);
  if (window.NK && NK.lenis) NK.lenis.on('scroll', tick);
  addEventListener('load', size); size();
})();

/* day-to-night home: live cutaway diagram */
(function () {
  const st = document.querySelector('[data-dx-stage]'); if (!st || !window.NK) return;
  const pin = st.closest('.scene-pin'), sky = pin.querySelector('.dx-sky');
  const L = c => sky.querySelector(c), day = L('.dx-s-day'), dusk = L('.dx-s-dusk'), night = L('.dx-s-night'), stars = L('.dx-stars');
  const sun = st.querySelector('[data-dx-sun]'), moon = st.querySelector('[data-dx-moon]'), xg = st.querySelector('[data-dx-x]');
  const paths = [...st.querySelectorAll('.dx-p')], rooms = [...st.querySelectorAll('.dx-room')], socs = [...st.querySelectorAll('[data-soc]')];
  const q = k => document.querySelector(`[data-dh="${k}"]`), cv = k => st.querySelector(`[data-cv="${k}"]`), rv = [...st.querySelectorAll('[data-rv]')], inv = st.querySelector('[data-dx-inv]'), bar = document.querySelector('[data-dh-bar]');
  const cl = v => Math.min(1, Math.max(0, v)), sg = (p, a, b) => cl((p - a) / (b - a)), lp = (a, b, t) => a + (b - a) * t;
  const pw = (p, k) => { let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++; return lp(k[i][1], k[i + 1][1], sg(p, k[i][0], k[i + 1][0])); };
  const ROOMLOAD = [[0.05, 0.12], [0.05, 0.1], [0.32, 0.12], [0.35, 0.55], [0.6, 0.3]];
  let last = '';
  const draw = p => {
    const ds = sg(p, 0.22, 0.42) * (1 - sg(p, 0.5, 0.68)), nt = sg(p, 0.42, 0.66);
    day.style.opacity = 1 - sg(p, 0.25, 0.48); dusk.style.opacity = ds; night.style.opacity = nt; stars.style.opacity = sg(p, 0.55, 0.8);
    const sp = sg(p, 0, 0.5); sun.setAttribute('transform', `translate(${lp(960, 1150, sp)} ${lp(120, 610, sp * sp)})`); sun.style.opacity = 1 - sg(p, 0.46, 0.52);
    const mp = sg(p, 0.55, 1); moon.setAttribute('transform', `translate(${lp(80, 210, mp)} ${lp(600, 120, Math.sqrt(mp))})`); moon.style.opacity = sg(p, 0.55, 0.62);
    const solar = Math.pow(1 - sg(p, 0.26, 0.52), 1.2), lit = sg(p, 0.36, 0.6), shed = p > 0.5 && p < 0.97;
    const soc = pw(p, [[0, 0.62], [0.38, 1], [0.52, 0.97], [1, 0.56]]);
    const amt = { solar, charge: cl(1 - sg(p, 0.3, 0.42)), discharge: sg(p, 0.4, 0.52), db: 1, house: 0.75, grid: shed ? 0 : 0.25 * (1 - solar) * (1 - sg(p, 0.4, 0.5)) };
    paths.forEach(e => { const v = amt[e.dataset.f]; e.style.opacity = v; });
    st.classList.toggle('is-shed', shed); st.classList.toggle('is-night', nt > 0.5);
    rooms.forEach((r, i) => r.style.setProperty('--lit', cl(lit * 1.6 - i * 0.12)));
    socs.forEach((e, i) => { const v = cl(soc * 3 - i); e.style.transform = `scaleX(${v})`; e.style.opacity = 0.25 + 0.75 * (v > 0); });
    if (innerWidth <= 860) st.style.setProperty('--pan', `${lp(20, -20, p)}%`); else st.style.removeProperty('--pan');
    const hr = pw(p, [[0, 12], [0.42, 17.6], [0.6, 19.4], [0.75, 21], [1, 23.5]]), H = Math.floor(hr), M = Math.floor((hr - H) * 12) * 5;
    const loads = ROOMLOAD.map(([d, n]) => lp(d, n + 0.08, lit) + 0.05);
    const load = loads.reduce((a, b) => a + b, 0) + 0.25, sol = 8.2 * solar, src = p < 0.3 ? 'Solar' : p < 0.5 ? 'Solar + battery' : shed ? 'Battery · grid off' : 'Battery';
    const flowTxt = p < 0.3 ? 'Solar → house + battery' : p < 0.5 ? 'Solar + battery → house' : 'Battery → house';
    const vals = [String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'), sol.toFixed(1) + ' kW', Math.round(soc * 100) + '%', load.toFixed(1) + ' kW', src,
      `4.4 kWp · ${sol.toFixed(1)} kW`, flowTxt, `${Math.round(soc * 100)}% · ${p < 0.36 ? 'charging' : p < 0.42 ? 'holding' : 'discharging'}`, shed ? 'OFF · Stage 4' : p < 0.3 ? 'Standby · 0 kW' : 'Standby', ...loads.map(v => v.toFixed(2) + ' kW'), (p < 0.45 ? sol : load).toFixed(1)];
    const key = vals.join('|'); if (key === last) return; last = key;
    ['t', 'solar', 'bat', 'load', 'src'].forEach((k, i) => { const e = q(k); if (e) e.textContent = vals[i]; });
    ['solar', 'inv', 'bat', 'grid'].forEach((k, i) => { const e = cv(k); if (e) e.textContent = vals[5 + i]; });
    rv.forEach((e, i) => { e.textContent = vals[9 + i]; }); if (inv) inv.textContent = vals[14];
    if (bar) bar.style.transform = `scaleX(${soc})`;
  };
  NK.onScene('dayhome', draw); draw(0);
})();

/* savings simulator v2: inputs → numbers → animated system diagram */
(function () {
  const root = document.querySelector('[data-sxsim]'); if (!root || !window.NKSim) return;
  const $ = id => document.getElementById(id);
  const RANGE = { home: [500, 15000, 3500], office: [2000, 150000, 25000], retail: [2000, 150000, 18000], factory: [10000, 600000, 120000], farm: [2000, 120000, 15000] };
  const NAME = { home: 'Home system', office: 'Office system', retail: 'Retail system', factory: 'Industrial system', farm: 'Farm system' };
  const LOADS = {
    home: ['Lights', 'Geyser', 'Fridge', 'Wi-Fi & TV'], office: ['Computers', 'Aircon', 'Lighting', 'Server room'],
    retail: ['Fridges', 'Tills & POS', 'Lighting', 'Aircon'], factory: ['Motors', 'Compressor', 'High-bays', 'Controls'],
    farm: ['Borehole pump', 'Cold room', 'Irrigation', 'Farmhouse'],
  };
  const SHARE = { home: [.12, .38, .2, .3], office: [.42, .3, .18, .1], retail: [.4, .15, .25, .2], factory: [.5, .25, .15, .1], farm: [.35, .3, .2, .15] };
  const st = { type: 'home', use: 'day', back: 0 };
  const bill = $('sxBill');
  const segs = id => $(id).addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    [...$(id).children].forEach(x => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
    if (id === 'sxType') { st.type = b.dataset.v; const [mn, mx, dv] = RANGE[st.type]; bill.min = mn; bill.max = mx; bill.step = Math.max(100, Math.round(mx / 300 / 100) * 100); bill.value = dv; $('sxMin').textContent = NK.money(mn); $('sxMax').textContent = NK.money(mx); drawBuilding = true; }
    if (id === 'sxUse') st.use = b.dataset.v;
    if (id === 'sxBack') st.back = +b.dataset.v;
    run();
  });
  ['sxType', 'sxUse', 'sxBack'].forEach(segs);
  bill.addEventListener('input', run);

  // animated numbers
  const cur = {};
  const tween = (id, to, fmt) => {
    const el = $(id), from = cur[id] ?? 0; cur[id] = to; const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const n0 = v => NK.fmt(Math.round(v)), n1 = v => v.toFixed(1);

  let drawBuilding = true;
  function run() {
    const b = +bill.value;
    const r = NKSim.estimate({ bill: b, type: st.type === 'farm' ? 'farm' : st.type, use: st.use === 'both' ? undefined : st.use, battery: st.back });
    $('sxBillOut').textContent = NK.money(b);
    tween('sxSave', r.save, n0);
    $('sxNow').textContent = NK.money(b); $('sxNew').textContent = NK.money(r.newBill);
    tween('sxKwp', r.kwp, n1); tween('sxPanels', r.panels, n0); tween('sxInv', r.inverter, n0); tween('sxBat', r.battery, n0);
    tween('sxHours', r.backupHours, n1); tween('sxCover', r.cover, n0); tween('sxProd', r.production, n0); tween('sxCo2', r.co2, n1);
    tween('sxPay', r.payback, n1);
    $('sxCost').textContent = NK.money(r.cost); $('sx25').textContent = NK.money(r.y25);
    $('sxTag').textContent = NAME[st.type];
    NKSim.chart($('sxChart'), r.cum, r.cost, { labels: false, pad: 10 });
    diagram(r);
  }

  /* ---------- diagram ---------- */
  const svg = $('sxDia');
  const BLD = {
    home: { body: '<path class="sx-b" d="M60 236 V330 H250 V236"/><path class="sx-b" d="M42 238 L155 160 L268 238"/><rect class="sx-w" x="86" y="262" width="38" height="30"/><rect class="sx-w" x="186" y="262" width="38" height="30"/><path class="sx-b" d="M140 330 V284 H170 V330"/>', roof: [[160, 166, 262, 234]], cap: 18 },
    office: { body: '<rect class="sx-b" x="92" y="132" width="136" height="198"/>' + Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect class="sx-w" x="${106 + c * 30}" y="${148 + r * 34}" width="18" height="20"/>`).join('')).join(''), roof: [[98, 126, 222, 126]], cap: 14 },
    retail: { body: '<rect class="sx-b" x="48" y="222" width="224" height="108"/><path class="sx-b sx-awn" d="M48 246 H272 L262 266 H58 Z"/><rect class="sx-w" x="66" y="276" width="70" height="54"/><rect class="sx-w" x="184" y="276" width="70" height="54"/>', roof: [[54, 216, 266, 216]], cap: 16 },
    factory: { body: '<path class="sx-b" d="M30 330 V214 L95 180 V214 L160 180 V214 L225 180 V214 L290 180 V330 Z"/><rect class="sx-w" x="60" y="270" width="200" height="22"/><path class="sx-b" d="M250 214 V140 H266 V214"/>', roof: [[33, 210, 92, 179], [98, 210, 157, 179], [163, 210, 222, 179], [228, 210, 287, 179]], cap: 28 },
    farm: { body: '<path class="sx-b" d="M58 330 V250 L80 214 L130 196 L180 214 L202 250 V330 Z"/><path class="sx-b" d="M104 330 V282 H156 V330 M104 282 L156 330 M156 282 L104 330"/><path class="sx-b" d="M222 330 V196 A20 20 0 0 1 262 196 V330"/><path class="sx-b" d="M222 220 H262 M222 250 H262 M222 280 H262"/><path class="sx-g" d="M20 352 L52 338 M60 352 L92 338 M100 352 L132 338"/>', roof: [[132, 200, 178, 216], [82, 216, 128, 200]], cap: 14 },
  };
  const LY = [168, 214, 260, 306];
  function diagram(r) {
    const B = BLD[st.type], k = Math.min(r.panels, B.cap), loads = LOADS[st.type], sh = SHARE[st.type];
    const loadKw = r.usage / 30 / 10;           // rough daytime kW draw
    // panels along roof lines
    let pn = '', left = k, per = Math.ceil(k / B.roof.length);
    B.roof.forEach(([x1, y1, x2, y2]) => {
      const m = Math.min(left, per); left -= m; const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, rows = m > 8 && B.roof.length === 1 ? 2 : 1, cols = Math.ceil(m / rows);
      for (let i = 0; i < m; i++) {
        const c = i % cols, rr = Math.floor(i / cols), t = (c + 0.5) / cols, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t - rr * 9;
        pn += `<rect class="sx-pv" x="${(x - 5.5).toFixed(1)}" y="${(y - 8).toFixed(1)}" width="11" height="7" rx="1" transform="rotate(${ang.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" style="animation-delay:${(i * 0.03).toFixed(2)}s"/>`;
      }
    });
    const top = B.roof[B.roof.length - 1], rx = Math.max(top[0], top[2]), ry = Math.min(top[1], top[3]);
    const hasBat = r.battery > 0, bh = hasBat ? 46 * Math.min(1, r.battery / (st.type === 'home' ? 15 : 60)) + 8 : 0;
    const flowSpeed = (1.6 - Math.min(1, r.kwp / 60) * 0.9).toFixed(2);
    const backed = [0, 2, 3, 4][st.back];
    svg.style.setProperty('--fs', flowSpeed + 's');
    svg.innerHTML = `
      <g class="sx-sun"><circle cx="58" cy="54" r="15"/><g class="sx-rays">${Array.from({ length: 8 }, (_, i) => `<path d="M58 ${54 - 24} V${54 - 31}" transform="rotate(${i * 45} 58 54)"/>`).join('')}</g></g>
      <path class="sx-ray" d="M74 66 L${rx - 20} ${ry - 6}"/>
      <path class="sx-ground" d="M14 330 H626"/>
      <g class="sx-bld${drawBuilding ? ' in' : ''}">${B.body}${pn}</g>
      <text class="sx-t" x="${(B.roof[0][0] + rx) / 2}" y="${ry - 22}" text-anchor="middle">${r.panels} PANELS · ${r.kwp.toFixed(1)} kWp</text>
      <path class="sx-f" d="M${rx} ${ry} C ${rx + 40} ${ry}, 300 ${ry + 10}, 318 220 L350 220"/>
      <g class="sx-dev"><rect x="350" y="192" width="44" height="58" rx="6"/><rect class="sx-scr" x="358" y="202" width="28" height="14" rx="2"/><path d="M362 232 h20 M362 240 h20"/></g>
      <text class="sx-t" x="372" y="186" text-anchor="middle">INVERTER ${r.inverter} kW</text>
      <g class="sx-dev${hasBat ? '' : ' off'}"><rect x="352" y="282" width="40" height="58" rx="6"/><rect class="sx-lvl" x="358" y="${334 - bh}" width="28" height="${bh}" rx="2"/></g>
      <text class="sx-t${hasBat ? '' : ' off'}" x="372" y="356" text-anchor="middle">${hasBat ? `BATTERY ${r.battery} kWh` : 'NO BATTERY'}</text>
      ${hasBat ? `<path class="sx-f sx-gr" d="M372 250 V282"/>` : ''}
      <path class="sx-f" d="M394 221 H446"/>
      <g class="sx-dev"><rect x="446" y="196" width="34" height="50" rx="4"/>${[0, 1, 2, 3].map(i => `<rect class="sx-brk" x="${452 + i * 6}" y="206" width="4" height="12" rx="1"/>`).join('')}</g>
      <text class="sx-t" x="463" y="262" text-anchor="middle">BOARD</text>
      <g class="sx-grid"><path d="M592 34 L578 112 M592 34 L606 112 M584 70 H600 M580 92 H604 M576 50 H608"/></g>
      <text class="sx-t" x="592" y="26" text-anchor="middle">GRID</text>
      <path class="sx-f sx-bl" d="M592 112 V150 H463 V196"/>
      ${loads.map((l, i) => `
      <path class="sx-f" style="animation-duration:calc(var(--fs) * ${(1 + i * .15).toFixed(2)})" d="M480 ${214 + i * 6} C 505 ${214 + i * 6}, 500 ${LY[i]}, 512 ${LY[i]}"/>
      <circle class="sx-ld${i < backed ? ' bk' : ''}" cx="520" cy="${LY[i]}" r="7"/>
      <text class="sx-lt" x="534" y="${LY[i] - 2}">${l}</text>
      <text class="sx-lk" x="534" y="${LY[i] + 11}">${(loadKw * sh[i]).toFixed(1)} kW${i < backed ? ' · BACKUP' : ''}</text>`).join('')}
    `;
    drawBuilding = false;
  }
  run();
})();

/* pins are created in different scripts; sort them by page order once everything has loaded */
addEventListener('load', () => { if (window.ScrollTrigger) { ScrollTrigger.sort(); ScrollTrigger.refresh(); } });

/* partner marquee: duplicate logos once so the loop is seamless */
document.querySelectorAll('[data-marquee]').forEach(m => [...m.children].forEach(c => { const k = c.cloneNode(true); k.classList.add('pt-clone'); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('img').forEach(i => i.alt = ''); m.appendChild(k); }));

/* yellow manifesto: words light up with scroll */
(function () {
  const m = document.querySelector('[data-mani]'); if (!m) return;
  const ws = [...m.querySelectorAll('.w')], bar = m.querySelector('[data-mani-bar]');
  const tick = () => {
    const r = m.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const k = Math.round(p * 1.15 * ws.length);
    ws.forEach((w, i) => w.classList.toggle('is-on', i < k));
    if (bar) bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', tick, { passive: true }); tick();
})();

/* why choose us: auto-playing slider */
(function () {
  const wx = document.querySelector('[data-wx]'); if (!wx) return;
  const track = wx.querySelector('[data-wx-track]'), cards = [...track.children], dots = [...wx.querySelectorAll('.wx-dots button')], num = wx.querySelector('[data-wx-n]');
  const T = 5500, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, timer = 0, inView = false;
  const mark = n => {
    i = (n + cards.length) % cards.length;
    cards.forEach((c, k) => c.classList.toggle('on', k === i));
    dots.forEach((d, k) => { d.toggleAttribute('aria-selected', k === i); d.classList.toggle('done', k < i); });
    dots[i].querySelector('i').replaceWith(dots[i].querySelector('i').cloneNode(true)); // restart bar
    num.textContent = String(i + 1).padStart(2, '0');
  };
  const go = n => { mark(n); const c = cards[i]; track.scrollTo({ left: c.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft), behavior: reduced ? 'auto' : 'smooth' }); arm(); };
  const arm = () => { clearTimeout(timer); if (!reduced && inView && !wx.classList.contains('paused')) timer = setTimeout(() => go(i + 1), T); };
  wx.querySelector('[data-wx-next]').addEventListener('click', () => go(i + 1));
  wx.querySelector('[data-wx-prev]').addEventListener('click', () => go(i - 1));
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  // follow manual swipes
  let st; track.addEventListener('scroll', () => { clearTimeout(st); st = setTimeout(() => {
    const x = track.scrollLeft; let best = 0, bd = 1e9; cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft - track.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft) - x); if (d < bd) { bd = d; best = k; } });
    if (best !== i) { mark(best); arm(); } }, 120); }, { passive: true });
  // drag with mouse
  let down = false, sx = 0, sl = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = track.scrollLeft; track.style.scrollSnapType = 'none'; });
  addEventListener('pointermove', e => { if (down) track.scrollLeft = sl - (e.clientX - sx); });
  addEventListener('pointerup', () => { if (!down) return; down = false; track.style.scrollSnapType = ''; });
  wx.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; wx.classList.add('paused'); clearTimeout(timer); });
  wx.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; wx.classList.remove('paused'); arm(); });
  new IntersectionObserver(e => { inView = e[0].isIntersecting; arm(); }, { threshold: .35 }).observe(wx);
  wx.style.setProperty('--wx-t', T / 1000 + 's');
  mark(0);
})();

/* home banner: pinned day-to-night scroll story (dark mode runs night to day) */
(function () {
  const ph = document.querySelector('[data-hx-photo]'); if (!ph) return;
  const track = document.querySelector('[data-hx-track]'), day = ph.querySelector('.hx-day'), tl = document.querySelector('[data-hx-tl]');
  const html = document.documentElement, reduced = html.classList.contains('reduced');
  const T = el => el && el.textContent;
  const time = tl && tl.querySelector('[data-hx-time]'), phase = tl && tl.querySelector('[data-hx-phase]'), bar = tl && tl.querySelector('[data-hx-bar]'), says = tl ? [...tl.querySelectorAll('[data-step]')] : [];
  const DAY = [[12, 'Midday', 0], [17.5, 'Dusk', 1], [21, 'Night', 2]];
  const NIGHT_TXT = ['Lights on after dark, powered by the sun you stored at noon.', 'The battery carries the house through the night. No grid, no gap.', 'Sunrise. The panels wake up and the battery starts to fill again.'];
  const DAY_TXT = says.map(T);
  /* line the night photo up with the day photo (same aspect, different framing) */
  function align() {
    const nt = ph.querySelector('.hx-nt'); if (!nt || !nt.dataset.align || !day.naturalWidth) return;
    const [k, px, py] = nt.dataset.align.split(',').map(Number);
    const W = ph.clientWidth, H = ph.clientHeight, iw = day.naturalWidth, ih = day.naturalHeight, S = Math.max(W / iw, H / ih);
    const pos = getComputedStyle(day).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const ox = (W - iw * S) * pos[0], oy = (H - ih * S) * (pos[1] ?? .5);
    nt.style.transformOrigin = `${ox + iw * S * px}px ${oy + ih * S * py}px`; nt.style.transform = `scale(${k})`;
  }
  day.complete ? align() : day.addEventListener('load', align); addEventListener('resize', align);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let lastStep = -1, lastDark = null;
  function tick() {
    const dark = html.getAttribute('data-theme') === 'dark';
    const r = track.getBoundingClientRect(), span = Math.max(1, track.offsetHeight - innerHeight);
    const p = Math.min(1, Math.max(0, -r.top / span));
    const n = dark ? 1 - sm(.3, .9, p) : sm(.25, .85, p);           // night amount
    const dusk = Math.max(0, 1 - Math.abs(p - .5) / .32) * (dark ? .6 : 1);
    ph.style.setProperty('--hx-n', n.toFixed(3));
    day.style.filter = `saturate(${1 - .25 * dusk}) sepia(${.38 * dusk}) brightness(${1 - .2 * dusk}) hue-rotate(${-8 * dusk}deg)`;
    if (!reduced) ph.style.transform = `scale(${1.08 - .08 * p})`;
    if (!tl) return;
    const hrs = dark ? 21 + p * 9 : 12 + p * 9, hh = Math.floor(hrs) % 24, mm = Math.floor((hrs % 1) * 60 / 5) * 5;
    time.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
    bar.style.transform = `scaleX(${p})`;
    const step = p < .34 ? 0 : p < .67 ? 1 : 2;
    if (step !== lastStep || dark !== lastDark) {
      lastStep = step; lastDark = dark;
      const txt = dark ? NIGHT_TXT : DAY_TXT;
      says.forEach((el, i) => { el.textContent = txt[i]; el.classList.toggle('on', i === step); });
      phase.textContent = dark ? ['Night', 'Late night', 'Sunrise'][step] : DAY[step][1];
    }
  }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick);
  new MutationObserver(tick).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.NK && NK.lenis) NK.lenis.on('scroll', tick);
  tick();
})();

/* services list: photo preview follows the cursor */
(function () {
  const l = document.querySelector('[data-svx]'), fl = document.querySelector('[data-svx-float]'); if (!l || !fl || !matchMedia('(hover: hover) and (min-width: 901px)').matches) return;
  const img = fl.querySelector('img'); let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
  const loop = () => { x += (tx - x) * .16; y += (ty - y) * .16; fl.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${(tx - x) * .04}deg)`; raf = on || Math.abs(tx - x) > .5 ? requestAnimationFrame(loop) : 0; };
  l.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
  l.querySelectorAll('.svx-row').forEach(r => r.addEventListener('mouseenter', e => { if (!on) { x = tx = e.clientX; y = ty = e.clientY; } on = true; img.src = r.dataset.img; fl.classList.add('is-on'); if (!raf) raf = requestAnimationFrame(loop); }));
  l.addEventListener('mouseleave', () => { on = false; fl.classList.remove('is-on'); });
})();
