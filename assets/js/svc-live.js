/* Interactive 2D service diagrams: two per service page.
   Markup: <article class="ld" data-ld="key"> with .ld-ctrl, .ld-read and <svg> inside. */
(function () {
  const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const R = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' ');
  const fx = (n, d = 1) => Number(n).toFixed(d);
  const box = (x, y, w, h) => `transform:translate(${x}px,${y}px) scale(${Math.max(w, 0.001)},${Math.max(h, 0.001)})`;

  function kit(el) {
    const svg = $(el, 'svg'), ctrl = $(el, '.ld-ctrl'), read = $(el, '.ld-read');
    const field = (label, inner) => { const w = document.createElement('div'); w.className = 'ld-field'; w.innerHTML = (label ? `<span class="ld-lab">${label}</span>` : '') + inner; ctrl.append(w); return w; };
    return {
      svg, el,
      draw(h) { svg.innerHTML = h; },
      q: s => $(svg, s), qa: s => $$(svg, s),
      seg(label, opts, val, cb) {
        const w = field(label, `<div class="ld-seg" role="radiogroup" aria-label="${label}">${opts.map(([v, t]) => `<button type="button" role="radio" aria-checked="${String(v) === String(val)}" data-v="${v}">${t}</button>`).join('')}</div>`);
        const bs = $$(w, 'button'); bs.forEach(b => b.addEventListener('click', () => { bs.forEach(x => x.setAttribute('aria-checked', String(x === b))); cb(b.dataset.v); }));
        return v => bs.forEach(x => x.setAttribute('aria-checked', String(x.dataset.v === String(v))));
      },
      chips(label, opts, on, cb) {
        const set = new Set(on);
        const w = field(label, `<div class="ld-seg ld-chips">${opts.map((t, i) => `<button type="button" aria-pressed="${set.has(i)}" data-i="${i}"><i></i>${t}</button>`).join('')}</div>`);
        const bs = $$(w, 'button');
        bs.forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; set.has(i) ? set.delete(i) : set.add(i); b.setAttribute('aria-pressed', String(set.has(i))); cb(set); }));
        return { set, sync: () => bs.forEach(b => b.setAttribute('aria-pressed', String(set.has(+b.dataset.i)))) };
      },
      slider(label, min, max, step, val, fmt, cb) {
        const w = field('', `<div class="ld-row"><span class="ld-lab">${label}</span><output class="ld-out">${fmt(val)}</output></div><input class="range" type="range" min="${min}" max="${max}" step="${step}" value="${val}" aria-label="${label}">`);
        const inp = $(w, 'input'), out = $(w, 'output');
        const paint = () => inp.style.setProperty('--p', ((inp.value - min) / (max - min) * 100) + '%');
        inp.addEventListener('input', () => { out.textContent = fmt(+inp.value); paint(); cb(+inp.value); }); paint();
        return v => { inp.value = v; out.textContent = fmt(+v); paint(); };
      },
      button(text, cb, cls = '') { const w = field('', `<button type="button" class="ld-btn ${cls}">${text}</button>`); const b = $(w, 'button'); b.addEventListener('click', cb); return b; },
      reads(rows) { read.innerHTML = rows.map(([k, l]) => `<div class="ld-r"><span>${l}</span><b data-r="${k}">—</b></div>`).join(''); },
      set(k, v, c = '') { const e = $(read, `[data-r="${k}"]`); if (e) { e.textContent = v; e.className = c; } },
    };
  }

  const D = {};

  /* ---------- ELECTRICAL INSTALLATION ---------- */
  D.board = k => {
    const C = [['Lights', 10, 2.4], ['Plugs', 20, 7.5], ['Geyser', 20, 13], ['Stove', 32, 15.5], ['Aircon', 16, 7.2]];
    const bx = i => 292 + i * 50; let trip = false;
    k.draw(`
      <text class="t" x="24" y="118">SUPPLY</text><text class="t dim" x="24" y="152">230 V</text>
      <path class="l" d="M24 130 H140"/><path class="f" data-sup d="M24 130 H140"/>
      <rect class="lb" x="120" y="54" width="430" height="150" rx="10"/><text class="t" x="136" y="76">DB BOARD · 8 WAY</text>
      <path class="l" d="M174 92 H${bx(4) + 15} M157 100 V92 M225 100 V92"/>
      <g><rect class="br" x="140" y="100" width="34" height="62" rx="4"/><rect class="lev" x="150" y="108" width="14" height="22" rx="2"/><text class="t c" x="157" y="186">MAIN 63A</text></g>
      <g data-rcd><rect class="br rcd" x="196" y="100" width="58" height="62" rx="4"/><rect class="lev" data-rcdlev x="208" y="108" width="14" height="22" rx="2"/><circle class="tst" cx="240" cy="148" r="6"/><text class="t c" x="225" y="186">RCD 30mA</text></g>
      ${C.map((c, i) => `<g class="pick" data-c="${i}"><path class="l" d="M${bx(i) + 15} 92 V100"/><rect class="br" x="${bx(i)}" y="100" width="30" height="62" rx="4"/><rect class="lev" data-lev="${i}" x="${bx(i) + 8}" y="108" width="14" height="22" rx="2"/><text class="t c" x="${bx(i) + 15}" y="186">${c[1]}A</text>
        <path class="l" d="M${bx(i) + 15} 204 V296"/><path class="f" data-cf="${i}" d="M${bx(i) + 15} 204 V296"/>
        <circle class="node" data-cn="${i}" cx="${bx(i) + 15}" cy="310" r="13"/><text class="tb c" x="${bx(i) + 15}" y="346">${c[0]}</text><text class="t c y" data-ca="${i}" x="${bx(i) + 15}" y="364">0 A</text></g>`).join('')}
      <text class="t" x="24" y="388">MAIN SWITCH LOAD</text><rect class="bar-bg" x="160" y="379" width="456" height="8" rx="4"/>
      <rect class="bar" data-hb x="0" y="0" width="1" height="1"/>`);
    const chips = k.chips('Circuits switched on', C.map(c => c[0]), [0, 1, 2], update);
    k.button('Test the RCD', () => { trip = true; update(); setTimeout(() => { trip = false; update(); }, 2200); }, 'gold');
    k.reads([['a', 'Load on main'], ['kw', 'Power'], ['h', 'Headroom'], ['s', 'Status']]);
    k.qa('[data-c]').forEach(g => g.addEventListener('click', () => { const i = +g.dataset.c; chips.set.has(i) ? chips.set.delete(i) : chips.set.add(i); chips.sync(); update(); }));
    function update() {
      let tot = 0;
      C.forEach((c, i) => { const on = chips.set.has(i), live = on && !trip; if (live) tot += c[2];
        k.q(`[data-lev="${i}"]`).classList.toggle('off', !on); k.q(`[data-cf="${i}"]`).style.opacity = live ? 1 : 0;
        k.q(`[data-cn="${i}"]`).classList.toggle('on', live); k.q(`[data-ca="${i}"]`).textContent = live ? fx(c[2]) + ' A' : '0 A'; });
      k.q('[data-rcdlev]').classList.toggle('off', trip); k.q('[data-rcd]').classList.toggle('trip', trip); k.q('[data-sup]').style.opacity = trip ? 0 : 1;
      k.q('[data-hb]').setAttribute('style', box(160, 379, 456 * cl(tot / 63), 8));
      k.set('a', fx(tot) + ' A'); k.set('kw', fx(tot * 0.23, 2) + ' kW'); k.set('h', Math.round(100 - tot / 63 * 100) + '%');
      k.set('s', trip ? 'RCD tripped · 24 ms' : 'Live', trip ? 'bad' : 'ok');
    }
    update();
  };

  D.rcd = k => {
    let mA = 6, trip = false; const IL = 8.7;
    k.draw(`
      <text class="t" x="20" y="140">L</text><text class="t" x="20" y="222">N</text>
      <path class="l" d="M36 150 H90 M36 230 H90"/>
      <rect class="lb" data-rbox x="90" y="104" width="104" height="170" rx="10"/><text class="t c" x="142" y="126">RCD</text>
      <circle class="toroid" cx="142" cy="190" r="30"/><path class="l" d="M90 150 H194 M90 230 H194"/>
      <rect class="lev" data-rl x="134" y="246" width="16" height="18" rx="2"/>
      <path class="l" d="M194 150 H460 M460 230 H194"/>
      <path class="f" data-ph d="M194 150 H460"/><path class="f fb" data-ne d="M460 230 H194"/>
      <text class="tb" x="250" y="140" data-il>8.70 A →</text><text class="tb" x="250" y="252" data-in>← 8.69 A</text>
      <rect class="lb" x="460" y="104" width="140" height="170" rx="10"/><text class="t c" x="530" y="126">APPLIANCE</text>
      <path class="l y" d="M488 190 l10 -16 l10 32 l10 -32 l10 32 l10 -32 l10 32 l10 -16"/><text class="t c dim" x="530" y="250">2 kW KETTLE</text>
      <path class="l" d="M530 274 V330"/><path class="f fr" data-lk d="M530 274 V330"/>
      <path class="l" d="M506 334 H554 M514 342 H546 M522 350 H538"/><text class="t c" x="530" y="372">EARTH</text>
      <text class="t" x="214" y="320">RCD compares current out (L)</text><text class="t" x="214" y="338">with current back (N).</text><text class="t y" x="214" y="360" data-diff>Difference: 6 mA</text>`);
    const setS = k.slider('Earth leakage', 0, 60, 1, mA, v => v + ' mA', v => { mA = v; if (v >= 30 && !trip) trip = true; update(); });
    k.button('Reset the RCD', () => { trip = false; mA = 6; setS(6); update(); });
    k.reads([['l', 'Current out (L)'], ['n', 'Current back (N)'], ['d', 'Difference'], ['s', 'Status']]);
    function update() {
      const live = !trip, il = live ? IL : 0, inn = live ? IL - mA / 1000 : 0;
      k.q('[data-ph]').style.opacity = live ? 1 : 0; k.q('[data-ne]').style.opacity = live ? 1 : 0; k.q('[data-lk]').style.opacity = live ? cl(mA / 30) : 0;
      k.q('[data-rl]').classList.toggle('off', trip); k.q('[data-rbox]').classList.toggle('trip', trip);
      k.q('[data-il]').textContent = fx(il, 2) + ' A →'; k.q('[data-in]').textContent = '← ' + fx(inn, 2) + ' A';
      k.q('[data-diff]').textContent = 'Difference: ' + (live ? mA : 0) + ' mA' + (mA >= 30 ? ' (limit 30)' : '');
      const t = Math.round(cl(40 - (mA - 30) * 0.8, 12, 40));
      k.set('l', fx(il, 2) + ' A'); k.set('n', fx(inn, 3) + ' A'); k.set('d', (live ? mA : 0) + ' mA', mA >= 30 ? 'bad' : mA >= 15 ? 'warn' : '');
      k.set('s', trip ? `Tripped in ${t} ms` : 'Holding', trip ? 'bad' : 'ok');
    }
    update();
  };

  /* ---------- ELECTRICAL COMPLIANCE ---------- */
  D.inspect = k => {
    const P = [['DB board', 130, 100, 'Main switch, RCD, labels: correct'], ['Socket outlets', 250, 270, 'Polarity and earth at every plug'], ['Geyser isolator', 500, 110, 'Isolator in reach, rated 20 A'], ['Light fittings', 390, 290, 'Fixed fittings secure, no live parts'], ['Earth & bonding', 545, 318, 'Earth spike 0.6 Ω, pipes bonded']];
    const done = new Set();
    k.draw(`
      <rect class="lb" x="70" y="50" width="500" height="300" rx="6"/>
      <path class="l" d="M70 200 H330 M330 50 V350 M330 230 H570 M450 50 V230"/>
      <text class="t dim" x="86" y="72">GARAGE</text><text class="t dim" x="86" y="222">LIVING</text><text class="t dim" x="346" y="72">KITCHEN</text><text class="t dim" x="466" y="72">BATH</text><text class="t dim" x="346" y="252">BEDROOM</text>
      ${P.slice(1).map((p, i) => `<path class="l dim" d="M130 100 C ${(130 + p[1]) / 2} 40, ${p[1]} ${p[2] - 60}, ${p[1]} ${p[2]}"/><path class="f" data-pf="${i + 1}" d="M130 100 C ${(130 + p[1]) / 2} 40, ${p[1]} ${p[2] - 60}, ${p[1]} ${p[2]}"/>`).join('')}
      ${P.map((p, i) => `<g class="pt pick" data-p="${i}" transform="translate(${p[1]} ${p[2]})"><circle class="pulse" r="20"/><circle class="dot" r="13"/><text class="tn c" y="4.5">${i + 1}</text><path class="ck" d="M-6 0 l4 4 l8 -9"/></g>`).join('')}
      <g class="stamp" data-stamp transform="translate(200 300)"><g><circle r="46"/><circle r="38"/><text class="c" y="-6">COC</text><text class="c sm" y="14">ISSUED</text></g></g>`);
    const run = k.button('Run full inspection', async () => { run.disabled = true; for (let i = 0; i < P.length; i++) { if (!done.has(i)) { done.add(i); update(i); await new Promise(r => setTimeout(r, 650)); } } run.disabled = false; }, 'gold');
    k.button('Start again', () => { done.clear(); update(); });
    k.reads([['n', 'Points checked'], ['last', 'Last check'], ['f', 'Faults found'], ['c', 'Certificate']]);
    k.qa('[data-p]').forEach(g => g.addEventListener('click', () => { const i = +g.dataset.p; done.add(i); update(i); }));
    function update(last) {
      P.forEach((p, i) => { const d = done.has(i); k.q(`[data-p="${i}"]`).classList.toggle('done', d); const f = k.q(`[data-pf="${i}"]`); if (f) f.style.opacity = d ? 1 : 0; });
      k.q('[data-stamp]').classList.toggle('on', done.size === P.length);
      k.set('n', `${done.size} / ${P.length}`); k.set('last', last != null ? P[last][3] : 'Tap a numbered point'); k.set('f', '0', 'ok');
      k.set('c', done.size === P.length ? 'Issued' : 'Pending', done.size === P.length ? 'ok' : '');
    }
    update();
  };

  D.tester = k => {
    const T = { ins: ['Insulation resistance', 'MΩ', 0, 500, [1, 500], [210, 340], 0.4, 0], cont: ['Earth continuity', 'Ω', 0, 2, [0, 0.5], [0.08, 0.32], 1.35, 2], rcd: ['RCD trip time', 'ms', 0, 60, [0, 40], [14, 28], 52, 0], loop: ['Earth loop impedance', 'Ω', 0, 3, [0, 1], [0.32, 0.8], 2.2, 2] };
    let key = 'ins', fault = false; const cx = 320, cy = 318, r = 210;
    const ang = (t, v) => Math.PI * (1 - (v - t[2]) / (t[3] - t[2]));
    const pt = (a, rr) => [cx + rr * Math.cos(a), cy - rr * Math.sin(a)];
    const arc = (a0, a1, rr) => { const [x0, y0] = pt(a0, rr), [x1, y1] = pt(a1, rr); return `M${x0} ${y0} A${rr} ${rr} 0 ${a0 - a1 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`; };
    k.draw(`<path class="l dim" d="${arc(Math.PI, 0, r)}"/><path class="band" data-band d=""/><g data-ticks></g>
      <line class="needle" data-nd x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r + 26}" style="transform-origin:${cx}px ${cy}px"/><circle class="hub" cx="${cx}" cy="${cy}" r="9"/>
      <text class="big c" data-v x="${cx}" y="${cy - 70}">0</text><text class="t c" data-u x="${cx}" y="${cy - 44}">MΩ</text>
      <text class="verdict c" data-pf x="${cx}" y="${cy + 46}">READY</text><text class="t c dim" data-lab x="${cx}" y="${cy + 70}"></text>`);
    k.seg('Test', [['ins', 'Insulation'], ['cont', 'Continuity'], ['rcd', 'RCD trip'], ['loop', 'Earth loop']], key, v => { key = v; scale(); measure(); });
    const fc = k.chips('', ['Simulate a fault'], [], s => { fault = s.has(0); measure(); });
    k.button('Run test', measure, 'gold');
    k.reads([['t', 'Test'], ['v', 'Reading'], ['lim', 'Limit'], ['s', 'Result']]);
    function scale() {
      const t = T[key];
      k.q('[data-band]').setAttribute('d', arc(ang(t, t[4][0]), ang(t, t[4][1]), r - 10));
      let h = ''; for (let i = 0; i <= 10; i++) { const v = t[2] + (t[3] - t[2]) * i / 10, a = ang(t, v), [x0, y0] = pt(a, r), [x1, y1] = pt(a, r - (i % 5 ? 10 : 18)), [tx, ty] = pt(a, r + 18); h += `<line class="l" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>${i % 5 ? '' : `<text class="t c" x="${tx}" y="${ty + 4}">${+v.toFixed(t[7])}</text>`}`; }
      k.q('[data-ticks]').innerHTML = h; k.q('[data-u]').textContent = t[1]; k.q('[data-lab]').textContent = t[0].toUpperCase();
    }
    function measure() {
      const t = T[key], v = fault ? t[6] : t[5][0] + Math.random() * (t[5][1] - t[5][0]), pass = v >= t[4][0] && v <= t[4][1];
      const nd = k.q('[data-nd]'); nd.style.transition = 'none'; nd.style.transform = 'rotate(-90deg)'; nd.getBoundingClientRect();
      nd.style.transition = ''; nd.style.transform = `rotate(${90 - ang(t, cl(v, t[2], t[3])) * 180 / Math.PI}deg)`;
      const vs = v >= 100 ? Math.round(v) : fx(v, t[7]);
      k.q('[data-v]').textContent = vs; const pf = k.q('[data-pf]'); pf.textContent = pass ? 'PASS' : 'FAIL'; pf.classList.toggle('bad', !pass);
      k.set('t', t[0]); k.set('v', vs + ' ' + t[1]); k.set('lim', key === 'ins' ? '≥ 1 MΩ' : '≤ ' + t[4][1] + ' ' + t[1]); k.set('s', pass ? 'Pass' : 'Fail: repair needed', pass ? 'ok' : 'bad');
    }
    scale(); setTimeout(measure, 300);
  };

  /* ---------- ENERGY MANAGEMENT ---------- */
  D.profile = k => {
    const base = [0.6, 0.5, 0.5, 0.5, 0.6, 0.9, 1.6, 2.2, 1.8, 1.2, 1.1, 1.1, 1.2, 1.2, 1.1, 1.2, 1.5, 2.4, 2.8, 2.6, 2.0, 1.5, 1.0, 0.8];
    const tar = h => (h >= 7 && h < 10) || (h >= 17 && h < 20) ? 'pk' : (h >= 6 && h < 22) ? 'st' : 'op';
    const rate = { pk: 4.2, st: 2.3, op: 1.5 }, X0 = 54, W = 23.6, Y0 = 330, S = 42;
    k.draw(`${base.map((_, h) => `<rect class="tz ${tar(h)}" x="${X0 + h * W}" y="56" width="${W}" height="274"/>`).join('')}
      <path class="l dim" d="M${X0} 330 H${X0 + 24 * W}"/>
      ${[0, 6, 12, 18, 24].map(h => `<text class="t c" x="${X0 + h * W}" y="350">${String(h).padStart(2, '0')}:00</text>`).join('')}
      ${[0, 2, 4, 6].map(v => `<text class="t" x="22" y="${Y0 - v * S + 4}">${v}</text>`).join('')}<text class="t" x="22" y="44">kW</text>
      ${base.map((_, h) => `<rect class="sb b0" data-b0="${h}" x="0" y="0" width="1" height="1"/><rect class="sb b1" data-b1="${h}" x="0" y="0" width="1" height="1"/><rect class="sb b2" data-b2="${h}" x="0" y="0" width="1" height="1"/>`).join('')}
      <g class="lg" transform="translate(300 380)"><rect class="tz pk" width="12" height="10" y="-9"/><text class="t" x="18">Peak</text><rect class="tz st" x="70" width="12" height="10" y="-9"/><text class="t" x="88">Standard</text><rect class="tz op" x="162" width="12" height="10" y="-9"/><text class="t" x="180">Off-peak</text></g>
      <g class="lg" transform="translate(40 380)"><rect class="b1" width="12" height="10" y="-9"/><text class="t" x="18">Geyser</text><rect class="b2" x="80" width="12" height="10" y="-9"/><text class="t" x="98">Pool pump</text></g>`);
    const ch = k.chips('Changes', ['Geyser timer', 'Pool pump off-peak', 'Stagger machines'], [], update);
    k.reads([['c', 'Cost per day'], ['p', 'Energy in peak'], ['m', 'Saving per month'], ['d', 'Highest demand']]);
    const cost = (g, p, st) => { let c = 0, pk = 0, mx = 0; base.forEach((b, h) => { let v = b + g[h] + p[h]; if (st && h >= 17 && h < 20) v -= 0.8; if (st && h >= 13 && h < 16) v += 0.8; c += v * rate[tar(h)]; if (tar(h) === 'pk') pk += v; mx = Math.max(mx, v); }); return [c, pk, mx]; };
    const arr = hs => base.map((_, h) => hs.includes(h) ? 1 : 0);
    function update(s = ch.set) {
      const g = arr(s.has(0) ? [3, 4, 14] : [6, 7, 18]).map(v => v * 3), p = arr(s.has(1) ? [0, 1, 2, 3, 4, 23] : [9, 10, 11, 12, 13, 14]).map(v => v * 1.1), st = s.has(2);
      base.forEach((b, h) => { let v = b; if (st && h >= 17 && h < 20) v -= 0.8; if (st && h >= 13 && h < 16) v += 0.8;
        const x = X0 + h * W + 3, w = W - 6; let y = Y0;
        [[v, 'b0'], [g[h], 'b1'], [p[h], 'b2']].forEach(([kw, c]) => { const hh = kw * S; y -= hh; k.q(`[data-${c}="${h}"]`).setAttribute('style', box(x, y, w, hh)); }); });
      const [c, pk, mx] = cost(g, p, st), [c0] = cost(arr([6, 7, 18]).map(v => v * 3), arr([9, 10, 11, 12, 13, 14]).map(v => v * 1.1), false);
      k.set('c', R(c)); k.set('p', fx(pk) + ' kWh'); k.set('m', R((c0 - c) * 30), c0 - c > 1 ? 'ok' : ''); k.set('d', fx(mx) + ' kW');
    }
    update();
  };

  D.waterfall = k => {
    const M = [['LED retrofit', 0.12], ['Solar PV', 0.32], ['Smart controls', 0.07], ['PF correction', 0.05], ['Load shifting', 0.06]];
    let bill = 60000; const X0 = 40, CW = 70, G = 12, Y0 = 320, H = 250;
    const cols = ['Bill now', ...M.map(m => m[0]), 'New bill'];
    k.draw(`<path class="l dim" d="M${X0 - 10} ${Y0} H${X0 + cols.length * (CW + G)}"/>
      ${cols.map((c, i) => { const x = X0 + i * (CW + G) + CW / 2, w = c.split(' '); return `<rect class="sb ${i === 0 ? 'b0' : i === cols.length - 1 ? 'b1' : 'bg'}" data-w="${i}" x="0" y="0" width="1" height="1"/><text class="tb c sm" data-wv="${i}" x="${x}" y="0"></text>${w.map((t, j) => `<text class="t c" x="${x}" y="${Y0 + 18 + j * 13}">${t}</text>`).join('')}`; }).join('')}
      <path class="l dash" data-conn d=""/>`);
    k.slider('Monthly electricity bill', 10000, 250000, 1000, bill, R, v => { bill = v; update(); });
    const ch = k.chips('Measures', M.map(m => m[0]), [0, 1], update);
    k.reads([['n', 'New bill'], ['m', 'Saving per month'], ['y', 'Saving per year'], ['p', 'Reduction']]);
    function update() {
      let rem = bill; const sc = H / bill, top = v => Y0 - v * sc; let conn = '';
      const put = (i, y0, y1) => { const x = X0 + i * (CW + G); k.q(`[data-w="${i}"]`).setAttribute('style', box(x, Math.min(y0, y1), CW, Math.abs(y1 - y0))); return x; };
      put(0, top(bill), Y0); k.q('[data-wv="0"]').setAttribute('y', top(bill) - 8); k.q('[data-wv="0"]').textContent = R(bill);
      M.forEach((m, j) => { const i = j + 1, s = ch.set.has(j) ? rem * m[1] : 0, x = put(i, top(rem), top(rem - s)); conn += `M${x - G} ${top(rem)} H${x}`;
        const t = k.q(`[data-wv="${i}"]`); t.setAttribute('y', top(rem) - 8); t.textContent = s ? '−' + R(s).slice(2) : ''; rem -= s; });
      const li = cols.length - 1, xl = put(li, top(rem), Y0); conn += `M${xl - G} ${top(rem)} H${xl}`;
      const t = k.q(`[data-wv="${li}"]`); t.setAttribute('y', top(rem) - 8); t.textContent = R(rem);
      k.q('[data-conn]').setAttribute('d', conn);
      k.set('n', R(rem)); k.set('m', R(bill - rem), 'ok'); k.set('y', R((bill - rem) * 12)); k.set('p', Math.round((1 - rem / bill) * 100) + '%');
    }
    update();
  };

  /* ---------- HAZLOC ---------- */
  D.zones = k => {
    const V = { poor: [3, 7.5, 1.5, 4], med: [1.5, 4.5, 1, 3], good: [1, 3, 0.5, 2] }, PX = 15;
    const Z = { 0: 'Zone 0: gas always present', 1: 'Zone 1: likely in normal use', 2: 'Zone 2: rare, short spells' };
    const EQ = { 0: 'Ex ia only (EPL Ga)', 1: 'Ex d, Ex e, Ex p, Ex ia (EPL Gb)', 2: 'Ex nA or better (EPL Gc)' };
    let v = 'med', sel = 1;
    k.draw(`<defs><pattern id="hzG" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" class="grid"/></pattern></defs>
      <rect x="0" y="0" width="640" height="400" fill="url(#hzG)"/>
      <circle class="z z2 pick" data-z="2" data-src="a" cx="220" cy="200" r="100"/><circle class="z z1 pick" data-z="1" data-src="a" cx="220" cy="200" r="50"/>
      <circle class="tank pick" data-z="0" cx="220" cy="200" r="38"/><text class="t c" x="220" y="196">FUEL</text><text class="t c" x="220" y="210">TANK</text>
      <circle class="z z2 pick" data-z="2" data-src="b" cx="470" cy="210" r="45"/><circle class="z z1 pick" data-z="1" data-src="b" cx="470" cy="210" r="15"/>
      <rect class="lb" x="455" y="196" width="30" height="28" rx="3"/><text class="t c" x="470" y="250">DISPENSER</text>
      <path class="l" d="M40 360 H${40 + 5 * PX}"/><path class="l" d="M40 354 V366 M${40 + 5 * PX} 354 V366"/><text class="t" x="${50 + 5 * PX}" y="364">5 m</text>
      <g transform="translate(470 330)"><circle class="z z2" r="7" cx="0"/><text class="t" x="12" y="4">ZONE 2</text><circle class="z z1" r="7" cx="80"/><text class="t" x="92" y="4">ZONE 1</text></g>
      <g transform="translate(470 356)"><circle class="tank" r="7"/><text class="t" x="12" y="4">ZONE 0</text></g>`);
    k.seg('Ventilation', [['poor', 'Poor'], ['med', 'Average'], ['good', 'Good']], v, x => { v = x; update(); });
    k.seg('Show zone', [['0', 'Zone 0'], ['1', 'Zone 1'], ['2', 'Zone 2']], sel, x => { sel = +x; update(); });
    k.reads([['r1', 'Zone 1 (tank vent)'], ['r2', 'Zone 2 (tank vent)'], ['d', 'Selected'], ['e', 'Equipment allowed']]);
    k.qa('[data-z]').forEach(c => c.addEventListener('click', () => { sel = +c.dataset.z; update(); }));
    function update() {
      const r = V[v];
      k.qa('[data-src="a"]').forEach(c => c.style.r = (c.dataset.z === '1' ? 38 + r[0] * PX : 38 + r[1] * PX) + 'px');
      k.qa('[data-src="b"]').forEach(c => c.style.r = ((c.dataset.z === '1' ? r[2] : r[3]) * PX + 15) + 'px');
      k.qa('[data-z]').forEach(c => c.classList.toggle('sel', +c.dataset.z === sel));
      k.set('r1', r[0] + ' m'); k.set('r2', r[1] + ' m'); k.set('d', Z[sel]); k.set('e', EQ[sel], 'ok');
    }
    update();
  };

  D.exgear = k => {
    const E = [['Ex ia', 'Intrinsic safety', 'Ga', [0, 1, 2, 3]], ['Ex d', 'Flameproof', 'Gb', [1, 2, 3]], ['Ex e', 'Increased safety', 'Gb', [1, 2, 3]], ['Ex p', 'Pressurised', 'Gb', [1, 2, 3]], ['Ex nA', 'Non-sparking', 'Gc', [2, 3]], ['IP65', 'Standard industrial', '—', [3]]];
    const EPL = ['Ga', 'Gb', 'Gc', 'None'], ZN = ['Zone 0', 'Zone 1', 'Zone 2', 'Safe area'];
    let z = 1;
    k.draw(E.map((e, i) => { const x = 24 + (i % 3) * 202, y = 30 + Math.floor(i / 3) * 176; return `<g class="ex" data-e="${i}" transform="translate(${x} ${y})">
      <rect class="lb" width="188" height="160" rx="12"/>
      <g transform="translate(94 58)">${[
        '<rect x="-22" y="-26" width="44" height="52" rx="6" class="l"/><path class="l" d="M-10 -10 h20 M-10 0 h20 M-10 10 h12"/>',
        '<rect x="-26" y="-24" width="52" height="48" rx="4" class="l"/><path class="l" d="M-26 -14 h52 M-26 14 h52"/><circle class="l" r="7"/>',
        '<rect x="-24" y="-22" width="48" height="44" rx="10" class="l"/><path class="l" d="M-8 -8 l16 16 M8 -8 l-16 16"/>',
        '<rect x="-24" y="-22" width="48" height="44" rx="6" class="l"/><path class="l" d="M-34 0 h10 M-30 -6 l6 6 l-6 6"/>',
        '<circle r="24" class="l"/><path class="l" d="M-10 0 h20"/>',
        '<rect x="-24" y="-22" width="48" height="44" rx="4" class="l"/>'][i]}</g>
      <text class="tb c" x="94" y="112">${e[0]}</text><text class="t c" x="94" y="130">${e[1].toUpperCase()}</text><text class="t c dim" x="94" y="146">EPL ${e[2]}</text>
      <g class="badge" transform="translate(166 22)"><circle r="12"/><path class="ok" d="M-5 0 l3 4 l7 -8"/><path class="no" d="M-4 -4 l8 8 M4 -4 l-8 8"/></g></g>`; }).join(''));
    k.seg('Area', ZN.map((t, i) => [i, t]), z, v => { z = +v; update(); });
    k.reads([['z', 'Area'], ['e', 'Protection level needed'], ['n', 'Equipment that may be used'], ['w', 'Why']]);
    function update() {
      let n = 0; E.forEach((e, i) => { const ok = e[3].includes(z); if (ok) n++; const g = k.q(`[data-e="${i}"]`); g.classList.toggle('ok', ok); g.classList.toggle('no', !ok); });
      k.set('z', ZN[z]); k.set('e', z === 3 ? 'None' : 'EPL ' + EPL[z]); k.set('n', `${n} of ${E.length}`, 'ok');
      k.set('w', ['Gas is always present', 'Gas likely in normal operation', 'Gas only in abnormal cases', 'No hazardous atmosphere'][z]);
    }
    update();
  };

  /* ---------- ILLUMINATION ---------- */
  D.lux = k => {
    const XS = [110, 250, 390, 530], N = 56, W = 10;
    let watt = 150;
    k.draw(`<defs><linearGradient id="lxC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE38A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC917" stop-opacity=".05"/></linearGradient></defs>
      <path class="l" d="M30 60 L320 30 L610 60"/><path class="l dim" d="M30 60 V320 M610 60 V320"/>
      ${XS.map((x, i) => `<g data-lm="${i}" class="pick"><polygon class="cone" points="${x - 10},92 ${x + 10},92 ${x + 100},320 ${x - 100},320" fill="url(#lxC)"/>
        <path class="l" d="M${x} ${48 - (x > 320 ? (610 - x) * 0.1 : (x - 30) * 0.1) + 10} V78"/><path class="lum" d="M${x - 18} 92 L${x - 12} 78 H${x + 12} L${x + 18} 92 Z"/><text class="t c" x="${x}" y="114">${'ABCD'[i]}</text></g>`).join('')}
      <path class="l" d="M30 320 H610"/>
      ${Array.from({ length: N }, (_, i) => `<rect class="cell" data-cell="${i}" x="${40 + i * W}" y="330" width="${W - 1}" height="20"/>`).join('')}
      <text class="t" x="40" y="370">FLOOR LUX</text><text class="t" x="600" y="370" text-anchor="end">TARGET 200 lx</text>
      <text class="tb" data-avgT x="40" y="392"></text>`);
    const ch = k.chips('Light banks on', ['Bank A', 'Bank B', 'Bank C', 'Bank D'], [0, 1, 2, 3], update);
    k.seg('Fitting', [[100, '100 W'], [150, '150 W'], [200, '200 W']], watt, v => { watt = +v; update(); });
    k.reads([['a', 'Average'], ['m', 'Darkest spot'], ['u', 'Uniformity'], ['s', 'Target 200 lx']]);
    k.qa('[data-lm]').forEach(g => g.addEventListener('click', () => { const i = +g.dataset.lm; ch.set.has(i) ? ch.set.delete(i) : ch.set.add(i); ch.sync(); update(); }));
    const col = l => { const t = cl(l / 320); return `rgb(${Math.round(20 + 235 * t)},${Math.round(30 + 171 * t)},${Math.round(50 + (t > .8 ? (t - .8) * 600 : -30 * t))})`; };
    function update() {
      const m = watt / 150; let s = 0, mn = 1e9;
      XS.forEach((x, i) => { const on = ch.set.has(i); k.q(`[data-lm="${i}"]`).classList.toggle('off', !on); });
      for (let i = 0; i < N; i++) { const px = 45 + i * W; let l = 0; XS.forEach((x, j) => { if (ch.set.has(j)) l += 250 * m * Math.exp(-(((px - x) / 95) ** 2)); }); s += l; mn = Math.min(mn, l); k.q(`[data-cell="${i}"]`).style.fill = col(l); }
      const avg = s / N, u = avg ? mn / avg : 0;
      k.set('a', Math.round(avg) + ' lx'); k.set('m', Math.round(mn) + ' lx'); k.set('u', fx(u, 2), u >= 0.6 ? 'ok' : u >= 0.4 ? 'warn' : 'bad');
      k.set('s', avg >= 200 && u >= 0.4 ? 'Met' : 'Not met', avg >= 200 && u >= 0.4 ? 'ok' : 'bad');
      k.q('[data-avgT]').textContent = `Average ${Math.round(avg)} lx · ${ch.set.size * watt} W installed`;
    }
    update();
  };

  D.retrofit = k => {
    let n = 80, h = 12; const OLD = 440, NEW = 150, T = 2.6, COST = 1800;
    k.draw(`<g transform="translate(80 120)"><circle class="meter" r="46"/><g class="disc" data-d0><circle r="40" fill="none"/><path class="l y" d="M0 -40 V-18"/></g><text class="t c" y="72">400 W HID</text></g>
      <g transform="translate(80 270)"><circle class="meter" r="46"/><g class="disc" data-d1><circle r="40" fill="none"/><path class="l g" d="M0 -40 V-18"/></g><text class="t c" y="72">150 W LED</text></g>
      <rect class="bar-bg" x="160" y="100" width="440" height="40" rx="6"/><rect class="sb b0" data-o x="0" y="0" width="1" height="1"/>
      <rect class="bar-bg" x="160" y="250" width="440" height="40" rx="6"/><rect class="sb bgreen" data-n x="0" y="0" width="1" height="1"/>
      <text class="tb" data-ot x="170" y="90"></text><text class="tb" data-nt x="170" y="240"></text>
      <text class="t" x="160" y="168">ENERGY PER MONTH</text><text class="t" x="160" y="318">ENERGY PER MONTH</text>
      <text class="save c" data-sv x="380" y="372"></text>`);
    k.slider('Number of fittings', 10, 300, 5, n, v => v + ' fittings', v => { n = v; update(); });
    k.slider('Hours on per day', 4, 24, 1, h, v => v + ' h', v => { h = v; update(); });
    k.reads([['k', 'Energy saved'], ['r', 'Money saved'], ['p', 'Payback'], ['c', 'CO₂ avoided']]);
    function update() {
      const ko = n * OLD * h * 30 / 1000, kn = n * NEW * h * 30 / 1000, sv = (ko - kn) * T;
      k.q('[data-o]').setAttribute('style', box(160, 100, 440, 40)); k.q('[data-n]').setAttribute('style', box(160, 250, 440 * kn / ko, 40));
      k.q('[data-ot]').textContent = Math.round(ko).toLocaleString('en-ZA') + ' kWh'; k.q('[data-nt]').textContent = Math.round(kn).toLocaleString('en-ZA') + ' kWh';
      k.q('[data-d0]').style.animationDuration = (60 / (ko / 1000 + 1)) / 6 + 's'; k.q('[data-d1]').style.animationDuration = (60 / (kn / 1000 + 1)) / 6 + 's';
      k.q('[data-sv]').textContent = `Saving ${R(sv)} every month`;
      k.set('k', Math.round(ko - kn).toLocaleString('en-ZA') + ' kWh/mo'); k.set('r', R(sv) + '/mo', 'ok'); k.set('p', fx(n * COST / sv) + ' months'); k.set('c', fx((ko - kn) * 12 * 0.95 / 1000) + ' t/yr');
    }
    update();
  };

  /* ---------- LIGHTING DESIGN ---------- */
  D.beam = k => {
    let H = 6, S = 5, B = 60; const F = 350, PX = 22, CX = 320;
    k.draw(`<defs><linearGradient id="bmC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE38A" stop-opacity=".5"/><stop offset="1" stop-color="#FFC917" stop-opacity=".06"/></linearGradient></defs>
      <path class="l" data-ceil d=""/><path class="l" d="M20 ${F} H620"/>
      ${[0, 1, 2].map(i => `<polygon class="cone" data-cn="${i}" fill="url(#bmC)" points=""/><path class="lum" data-lu="${i}" d=""/>`).join('')}
      <g data-foot></g>
      <path class="dim-l" data-dh d=""/><text class="t" data-th x="0" y="0"></text>
      <path class="dim-l" data-ds d=""/><text class="t c" data-ts x="0" y="0"></text>`);
    k.slider('Mounting height', 3, 12, 0.5, H, v => v + ' m', v => { H = v; update(); });
    k.slider('Spacing between fittings', 2, 10, 0.5, S, v => v + ' m', v => { S = v; update(); });
    k.seg('Beam angle', [[30, '30°'], [60, '60°'], [90, '90°'], [120, '120°']], B, v => { B = +v; update(); });
    k.reads([['r', 'Spacing ÷ height'], ['d', 'Beam width on floor'], ['o', 'Overlap'], ['s', 'Result']]);
    function update() {
      const yc = F - H * PX, half = H * Math.tan(B * Math.PI / 360), hp = half * PX, xs = [CX - S * PX, CX, CX + S * PX];
      k.q('[data-ceil]').setAttribute('d', `M20 ${yc - 14} H620`);
      let segs = [];
      xs.forEach((x, i) => { k.q(`[data-cn="${i}"]`).setAttribute('points', `${x - 8},${yc} ${x + 8},${yc} ${x + hp},${F} ${x - hp},${F}`); k.q(`[data-lu="${i}"]`).setAttribute('d', `M${x - 14} ${yc} L${x - 9} ${yc - 12} H${x + 9} L${x + 14} ${yc} Z`); segs.push([x - hp, x + hp]); });
      const gap = S > 2 * half, heavy = S < half * 0.9;
      let foot = '';
      segs.forEach(([a, b]) => foot += `<path class="ft" d="M${Math.max(20, a)} ${F + 6} H${Math.min(620, b)}"/>`);
      for (let i = 0; i < 2; i++) { const a = segs[i][1], b = segs[i + 1][0]; foot += a < b ? `<path class="ft gap" d="M${a} ${F + 6} H${b}"/>` : `<path class="ft ov" d="M${b} ${F + 6} H${a}"/>`; }
      k.q('[data-foot]').innerHTML = foot;
      k.q('[data-dh]').setAttribute('d', `M${xs[2] + 40} ${yc} V${F} M${xs[2] + 34} ${yc} h12 M${xs[2] + 34} ${F} h12`);
      const th = k.q('[data-th]'); th.setAttribute('x', Math.min(xs[2] + 50, 590)); th.setAttribute('y', (yc + F) / 2); th.textContent = 'H ' + H + ' m';
      k.q('[data-ds]').setAttribute('d', `M${xs[1]} ${yc - 30} H${xs[2]} M${xs[1]} ${yc - 36} v12 M${xs[2]} ${yc - 36} v12`);
      const ts = k.q('[data-ts]'); ts.setAttribute('x', (xs[1] + xs[2]) / 2); ts.setAttribute('y', yc - 38); ts.textContent = 'S ' + S + ' m';
      k.set('r', fx(S / H, 2)); k.set('d', fx(half * 2) + ' m');
      k.set('o', gap ? 'None: dark gaps' : Math.round((2 * half - S) / (2 * half) * 100) + '%');
      k.set('s', gap ? 'Dark spots between fittings' : heavy ? 'Too much overlap: wasted light' : 'Even coverage', gap ? 'bad' : heavy ? 'warn' : 'ok');
    }
    update();
  };

  D.cct = k => {
    let K = 4000;
    const rgb = t => { t /= 100; let r, g, b; if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; } else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; } return [r, g, b].map(v => Math.round(cl(v, 0, 255))); };
    const STOPS = [[2700, 'Homes'], [3000, 'Hospitality'], [4000, 'Offices'], [5000, 'Workshops'], [6500, 'Warehouses']];
    k.draw(`<defs><linearGradient id="ccG" x1="0" x2="1">${STOPS.map(([t]) => `<stop offset="${(t - 2700) / 3800}" stop-color="rgb(${rgb(t)})"/>`).join('')}</linearGradient>
        <radialGradient id="ccP"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <g data-room><rect class="wall" data-wall x="60" y="40" width="520" height="220"/><polygon class="wall fl" data-floor points="60,260 580,260 630,320 10,320"/></g>
      <rect class="lb" x="400" y="70" width="130" height="110" rx="2"/><path class="l" d="M465 70 V180 M400 125 H530"/>
      <path class="l" d="M110 260 V150 H230 V260 M110 190 H230 M110 225 H230"/>
      <path class="l" d="M260 230 H420 M280 230 V290 M400 230 V290 M310 230 V200 H360 V230"/><rect class="scr" x="312" y="203" width="46" height="24"/>
      <path class="l" d="M330 40 V96"/><path class="lum" d="M306 110 L316 94 H344 L354 110 Z"/>
      <ellipse data-pool cx="330" cy="270" rx="170" ry="34" fill="url(#ccP)"/>
      <rect x="60" y="348" width="520" height="12" rx="6" fill="url(#ccG)"/>
      ${STOPS.map(([t, l]) => `<text class="t c" x="${60 + (t - 2700) / 3800 * 520}" y="384">${t}K</text>`).join('')}
      <g data-mk><path d="M0 -8 L6 -16 H-6 Z" class="mk"/><circle r="9" class="mk2" cy="0"/></g>`);
    k.slider('Colour temperature', 2700, 6500, 100, K, v => v + ' K', v => { K = v; update(); });
    k.reads([['k', 'Colour temperature'], ['f', 'How it feels'], ['b', 'Best for'], ['t', 'Tip']]);
    function update() {
      const [r, g, b] = rgb(K), c = `rgb(${r},${g},${b})`;
      k.q('[data-wall]').style.fill = `rgba(${r},${g},${b},.16)`; k.q('[data-floor]').style.fill = `rgba(${r},${g},${b},.24)`;
      k.qa('#ccP stop').forEach(s => s.setAttribute('stop-color', c));
      k.q('[data-mk]').setAttribute('transform', `translate(${60 + (K - 2700) / 3800 * 520} 354)`); k.q('[data-mk] .mk2').style.fill = c;
      const st = STOPS.reduce((a, s) => Math.abs(s[0] - K) < Math.abs(a[0] - K) ? s : a);
      k.set('k', K + ' K'); k.set('f', K < 3300 ? 'Warm, relaxed' : K < 4500 ? 'Neutral, focused' : K < 5600 ? 'Cool, alert' : 'Daylight, crisp');
      k.set('b', st[1], 'ok'); k.set('t', K < 3300 ? 'Pair with dimming for evenings' : K < 4500 ? 'Good for screens and paperwork' : 'High CRI helps colour checks');
    }
    update();
  };

  /* ---------- PROJECT MANAGEMENT ---------- */
  D.gantt = k => {
    const P = [['Site survey', 1, 2.5], ['Design & quote', 2, 5], ['Procurement', 4, 8], ['Construction', 7, 14], ['Testing', 13, 15], ['Handover & COC', 15, 16.6]];
    const MS = [[5, 'Design signed'], [8, 'Kit on site'], [15.5, 'COC issued']];
    const X0 = 170, X1 = 616, wk = w => X0 + (w - 1) / 15.6 * (X1 - X0); let W = 6, raf = 0;
    k.draw(`${Array.from({ length: 16 }, (_, i) => `<path class="l dim" d="M${wk(i + 1)} 46 V320"/><text class="t c" x="${wk(i + 1) + 14}" y="40">${i + 1}</text>`).join('')}<text class="t" x="24" y="40">WEEK</text>
      ${P.map(([n, a, b], i) => `<text class="tb sm" x="24" y="${78 + i * 42}">${n}</text><rect class="gb" x="${wk(a)}" y="${64 + i * 42}" width="${wk(b) - wk(a)}" height="20" rx="4"/><rect class="gf" data-g="${i}" x="0" y="0" width="1" height="1"/>`).join('')}
      ${MS.map(([w, n]) => `<g transform="translate(${wk(w)} 344)"><path class="ms" data-ms="${w}" d="M0 -8 L8 0 L0 8 L-8 0 Z"/><text class="t c" y="26">${n}</text></g>`).join('')}
      <path class="today" data-td d=""/><text class="t y" data-tt x="0" y="58"></text>`);
    const setW = k.slider('Week', 1, 16.6, 0.1, W, v => 'Week ' + Math.floor(v), v => { W = v; update(); });
    const play = k.button('Play the project', () => { if (raf) return; let w = 1; const t0 = performance.now(); const step = t => { w = 1 + (t - t0) / 5500 * 15.6; if (w >= 16.6) { w = 16.6; raf = 0; } else raf = requestAnimationFrame(step); W = w; setW(w); update(); }; raf = requestAnimationFrame(step); }, 'gold');
    k.reads([['w', 'Week'], ['p', 'Overall progress'], ['s', 'Working on'], ['m', 'Next milestone']]);
    function update() {
      let done = 0, tot = 0, cur = [];
      P.forEach(([n, a, b], i) => { const f = cl((W - a) / (b - a)); done += f * (b - a); tot += b - a; if (f > 0 && f < 1) cur.push(n);
        k.q(`[data-g="${i}"]`).setAttribute('style', box(wk(a), 64 + i * 42, (wk(b) - wk(a)) * f, 20)); });
      MS.forEach(([w]) => k.q(`[data-ms="${w}"]`).classList.toggle('on', W >= w));
      const x = wk(Math.min(W, 16.6)); k.q('[data-td]').setAttribute('d', `M${x} 50 V326`); const tt = k.q('[data-tt]'); tt.setAttribute('x', x + 5); tt.textContent = 'TODAY';
      const nx = MS.find(m => W < m[0]);
      k.set('w', 'Week ' + Math.floor(W)); k.set('p', Math.round(done / tot * 100) + '%', done / tot > 0.99 ? 'ok' : ''); k.set('s', cur.join(' + ') || (W >= 16.5 ? 'Handed over' : '—')); k.set('m', nx ? nx[1] + ' · wk ' + Math.floor(nx[0]) : 'All done');
    }
    update();
  };

  D.contact = k => {
    const T = ['Electrical', 'Civil works', 'Procurement', 'ICT', 'Compliance', 'Solar & storage'];
    const C = [70, 200], PM = [250, 200], pos = T.map((_, i) => { const a = (-62 + i * 24.8) * Math.PI / 180; return [430 + 110 * Math.cos(a) - 40, 200 + 165 * Math.sin(a)]; });
    let mode = 'epc';
    const pairs = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) pairs.push([i, j]);
    k.draw(`<g data-mess>${pairs.map(([i, j]) => `<path class="mess" d="M${pos[i][0]} ${pos[i][1]} L${pos[j][0]} ${pos[j][1]}"/>`).join('')}
        ${pos.map(p => `<path class="l red" d="M${C[0]} ${C[1]} L${p[0]} ${p[1]}"/><path class="f fr" d="M${C[0]} ${C[1]} L${p[0]} ${p[1]}"/>`).join('')}</g>
      <g data-epc><path class="l" d="M${C[0]} ${C[1]} H${PM[0]}"/><path class="f thick" d="M${C[0]} ${C[1]} H${PM[0]}"/>
        ${pos.map(p => `<path class="l" d="M${PM[0]} ${PM[1]} L${p[0]} ${p[1]}"/><path class="f" d="M${PM[0]} ${PM[1]} L${p[0]} ${p[1]}"/>`).join('')}
        <g transform="translate(${PM[0]} ${PM[1]})"><circle class="node on big" r="34"/><text class="tn c" y="-2">NKAMONT</text><text class="t c dk" y="13">PROJECT LEAD</text></g></g>
      <g transform="translate(${C[0]} ${C[1]})"><circle class="node client" r="32"/><text class="tb c" y="5">You</text></g>
      ${pos.map((p, i) => `<g transform="translate(${p[0]} ${p[1]})"><circle class="node" r="9"/><text class="tb sm" x="18" y="5">${T[i]}</text></g>`).join('')}`);
    k.seg('How the job is run', [['sep', 'Separate contractors'], ['epc', 'Nkamont EPC']], mode, v => { mode = v; update(); });
    k.reads([['c', 'Your points of contact'], ['i', 'Interfaces to manage'], ['r', 'Who carries the risk'], ['d', 'Disputes over gaps']]);
    function update() {
      const e = mode === 'epc'; k.q('[data-mess]').style.opacity = e ? 0 : 1; k.q('[data-epc]').style.opacity = e ? 1 : 0;
      k.set('c', e ? '1' : String(T.length), e ? 'ok' : 'bad'); k.set('i', e ? '1' : String(T.length + pairs.length), e ? 'ok' : 'bad');
      k.set('r', e ? 'Nkamont' : 'You'); k.set('d', e ? 'None: one contract' : 'Likely', e ? 'ok' : 'warn');
    }
    update();
  };

  /* ---------- TELECOMMUNICATION ---------- */
  D.fibre = k => {
    let km = 2, type = 'sm';
    const TY = { sm: [0.35, 20, 266, 284, '100 Gbps'], mm: [3.0, 9, 248, 302, '10 Gbps ≤ 400 m'] };
    k.draw(`<g transform="translate(40 40)"><rect class="lb" width="90" height="110" rx="4"/>${[0, 1, 2].map(r => [0, 1].map(c => `<rect class="win" x="${16 + c * 36}" y="${16 + r * 30}" width="22" height="18"/>`).join('')).join('')}<text class="t c" x="45" y="130">SITE A</text></g>
      <g transform="translate(510 40)"><rect class="lb" width="90" height="110" rx="4"/>${[0, 1, 2].map(r => [0, 1].map(c => `<rect class="win" x="${16 + c * 36}" y="${16 + r * 30}" width="22" height="18"/>`).join('')).join('')}<text class="t c" x="45" y="130">SITE B</text></g>
      <path class="l" d="M130 120 C 240 190, 400 190, 510 120"/><path class="f" data-fl d="M130 120 C 240 190, 400 190, 510 120"/>
      <text class="tb c" data-km x="320" y="186">2 km</text>
      <rect class="clad" x="40" y="220" width="560" height="110" rx="55"/>
      <rect class="core" data-core x="40" y="266" width="560" height="18"/>
      <polyline class="ray" data-ray points=""/>
      <text class="t" x="40" y="352">CLADDING</text><text class="t" data-ct x="40" y="368">CORE · 9 µm</text>
      <rect class="bar-bg" x="610" y="220" width="10" height="110" rx="5"/><rect class="sb bgreen" data-rx x="0" y="0" width="1" height="1"/><text class="t c" x="615" y="352">RX</text>`);
    k.seg('Fibre type', [['sm', 'Single-mode'], ['mm', 'Multi-mode']], type, v => { type = v; update(); });
    k.slider('Distance between sites', 0.1, 20, 0.1, km, v => fx(v) + ' km', v => { km = v; update(); });
    k.reads([['l', 'Total loss'], ['m', 'Margin left'], ['b', 'Speed'], ['s', 'Link']]);
    function update() {
      const t = TY[type], loss = km * t[0] + 1.2, mg = t[1] - loss, ok = mg > 3 && (type === 'sm' || km <= 2);
      k.q('[data-core]').setAttribute('y', t[2]); k.q('[data-core]').setAttribute('height', t[3] - t[2]);
      let pts = '', y = t[2] + 2, up = false; const step = type === 'sm' ? 140 : 46; for (let x = 40; x <= 600; x += step) { pts += `${x},${y} `; y = up ? t[2] + 2 : t[3] - 2; up = !up; }
      k.q('[data-ray]').setAttribute('points', type === 'sm' ? `40,275 600,275` : pts); k.q('[data-ray]').style.opacity = cl(mg / t[1] + 0.25, 0.15, 1);
      k.q('[data-ct]').textContent = type === 'sm' ? 'CORE · 9 µm' : 'CORE · 50 µm';
      const lv = cl(mg / t[1], 0, 1); k.q('[data-rx]').setAttribute('style', box(610, 330 - 110 * lv, 10, 110 * lv)); k.q('[data-rx]').classList.toggle('bred', !ok);
      k.q('[data-km]').textContent = fx(km) + ' km'; k.q('[data-fl]').style.opacity = ok ? 1 : 0.25;
      k.set('l', fx(loss) + ' dB'); k.set('m', fx(mg) + ' dB', mg > 3 ? 'ok' : 'bad'); k.set('b', t[4]); k.set('s', ok ? 'Healthy' : type === 'mm' ? 'Too long for multi-mode' : 'Not enough margin', ok ? 'ok' : 'bad');
    }
    update();
  };

  D.network = k => {
    const N = { net: [320, 34, 'Internet'], fw: [320, 92, 'Firewall'], core: [320, 150, 'Core switch'], a: [160, 232, 'Building A'], b: [480, 232, 'Building B'],
      a1: [90, 330, 'Wi-Fi AP'], a2: [160, 330, 'Desk PC'], a3: [230, 330, 'Camera'], b1: [410, 330, 'Wi-Fi AP'], b2: [480, 330, 'VoIP phone'], b3: [550, 330, 'Camera'] };
    const E = [['net', 'fw'], ['fw', 'core'], ['core', 'a'], ['core', 'b'], ['a', 'a1'], ['a', 'a2'], ['a', 'a3'], ['b', 'b1'], ['b', 'b2'], ['b', 'b3']];
    const L = { fibre: ['10 Gbps', '< 1 ms', 'Up to 10 km', true], wifi: ['1 Gbps', '2–4 ms', 'Up to 5 km, line of sight', true], cu: ['1 Gbps', '< 1 ms', '100 m max', false] };
    let link = 'fibre', dev = 'b2';
    k.draw(`${E.map(([a, b]) => `<path class="l edge" data-e="${a}-${b}" d="M${N[a][0]} ${N[a][1]} L${N[b][0]} ${N[b][1]}"/><path class="f" data-ef="${a}-${b}" d="M${N[a][0]} ${N[a][1]} L${N[b][0]} ${N[b][1]}"/>`).join('')}
      <g data-wl><path class="wave" d="M360 175 q10 -12 20 0 M372 168 q14 -18 28 0"/><path class="wave" d="M440 205 q10 -12 20 0 M428 198 q14 -18 28 0"/></g>
      <g data-x transform="translate(400 191)"><circle r="11" class="xb"/><path class="xr" d="M-5 -5 l10 10 M5 -5 l-10 10"/></g>
      <text class="t c" x="400" y="222" data-lt>FIBRE · 300 m</text>
      ${Object.entries(N).map(([id, [x, y, n]]) => `<g class="nd${id.length === 2 ? ' pick dev' : ''}" data-n="${id}" transform="translate(${x} ${y})"><rect x="-26" y="-14" width="52" height="28" rx="${id === 'net' ? 14 : 5}" class="nb"/><text class="t c" y="${id.length === 2 ? 30 : -20}">${n.toUpperCase()}</text>${id.length === 2 ? '<circle class="led" cx="16" cy="-6" r="2.6"/>' : ''}</g>`).join('')}`);
    k.seg('Link between buildings', [['fibre', 'Fibre'], ['wifi', 'Wireless PtP'], ['cu', 'Copper']], link, v => { link = v; update(); });
    k.reads([['d', 'Traced device'], ['r', 'Route'], ['s', 'Link speed'], ['st', 'Status']]);
    k.qa('.dev').forEach(g => g.addEventListener('click', () => { dev = g.dataset.n; update(); }));
    function update() {
      const l = L[link], side = dev[0], route = ['net-fw', 'fw-core', `core-${side}`, `${side}-${dev}`], down = side === 'b' && !l[3];
      E.forEach(([a, b]) => { const id = `${a}-${b}`, on = route.includes(id); k.q(`[data-e="${id}"]`).classList.toggle('hot', on); k.q(`[data-ef="${id}"]`).style.opacity = on && !(down && route.indexOf(id) >= 2) ? 1 : 0; });
      const cb = k.q('[data-e="core-b"]'); cb.classList.toggle('wl', link === 'wifi'); cb.classList.toggle('bad', !l[3]);
      k.q('[data-wl]').style.opacity = link === 'wifi' ? 1 : 0; k.q('[data-x]').style.opacity = l[3] ? 0 : 1;
      k.q('[data-lt]').textContent = ({ fibre: 'FIBRE', wifi: 'WIRELESS', cu: 'COPPER' })[link] + ' · 300 m';
      k.qa('[data-n]').forEach(g => g.classList.toggle('sel', g.dataset.n === dev));
      k.set('d', N[dev][2] + ' · ' + N[dev[0]][2]); k.set('r', 'Internet → firewall → core → ' + N[side][2]);
      k.set('s', side === 'a' ? '1 Gbps (local)' : l[0] + ' · ' + l[1]); k.set('st', down ? 'Down: copper only runs 100 m' : 'Connected', down ? 'bad' : 'ok');
    }
    update();
  };

  $$(document, '[data-ld]').forEach(el => { const f = D[el.dataset.ld]; if (f) { try { f(kit(el)); } catch (e) { console.error('diagram', el.dataset.ld, e); } } });
})();
