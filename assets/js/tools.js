/* Small page tools: COC checker, tariff, forms, backup guide, contact map. */
(function () {
  'use strict';
  const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const C = window.NK_CONFIG;
  const money = n => NK.money(n);
  const ref = () => 'NK-' + Date.now().toString(36).toUpperCase().slice(-6);
  const thanks = (form, html) => {
    form.innerHTML = `<div class="confirm-anim"><svg viewBox="0 0 200 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" style="color:var(--accent)">${[0, 1, 2, 3, 4].map(i => `<rect x="${10 + i * 38}" y="40" width="30" height="40" rx="3" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${i * .12}s" dur=".3s" fill="freeze"/></rect>`).join('')}</g><path d="M70 62l20 18 40-40" fill="none" stroke="#57D58E" stroke-width="6" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="100"><animate attributeName="stroke-dashoffset" to="0" begin=".7s" dur=".5s" fill="freeze"/></path></svg>${html}</div>`;
  };

  /* ---------- project filters ---------- */
  const grid = $('[data-filter-grid]');
  if (grid) {
    const f = { sector: 'all', service: 'all' };
    $$('[data-filter-group]').forEach(g => g.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', g).forEach(x => x.classList.toggle('on', x === b));
      f[g.dataset.filterGroup] = b.dataset.f;
      $$('.proj', grid).forEach(p => p.classList.toggle('hide', !((f.sector === 'all' || p.dataset.sector === f.sector) && (f.service === 'all' || p.dataset.service === f.service))));
      window.ScrollTrigger && ScrollTrigger.refresh();
    }));
  }

  /* ---------- COC readiness checker ---------- */
  const quiz = $('#cocQuiz');
  if (quiz) {
    const Q = [
      ['Are you selling or transferring the property?', 'sell'],
      ['Has any electrical work been done since the last COC (new plugs, DB changes, solar, geyser)?', 'alt'],
      ['Do you have a COC issued within the last two years?', 'recent'],
      ['Does the earth leakage trip often, or are there burn marks on plugs or the board?', 'fault'],
      ['Is your insurer or a tenant asking for a COC?', 'ins'],
    ];
    const ans = {}; let i = 0;
    const str = $('#cocString'), bodyEl = $('#cocBody');
    const drawString = () => { str.innerHTML = Q.map((_, k) => `<span class="c ${k < i ? 'on' : ''}">${k + 1}</span>${k < Q.length - 1 ? `<span class="w ${k < i - 1 ? 'on' : ''}"><i></i></span>` : ''}`).join(''); };
    const ask = () => {
      drawString();
      if (i >= Q.length) return result();
      bodyEl.innerHTML = `<p class="label">QUESTION ${i + 1} OF ${Q.length}</p><p class="q-t">${Q[i][0]}</p><div class="q-opts"><button type="button" class="opt" data-a="1"><b>Yes</b></button><button type="button" class="opt" data-a="0"><b>No</b></button></div>${i ? '<button type="button" class="link-u" data-back style="margin-top:18px">← Back</button>' : ''}`;
      $('.opt', bodyEl).focus({ preventScroll: true });
    };
    bodyEl.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (b) { ans[Q[i][1]] = b.dataset.a === '1'; i++; ask(); return; }
      if (e.target.closest('[data-back]')) { i--; ask(); }
      if (e.target.closest('[data-restart]')) { i = 0; ask(); }
    });
    const result = () => {
      const need = ans.sell && !ans.recent || ans.alt || ans.ins;
      const urgent = ans.fault;
      bodyEl.innerHTML = `<div class="result ${need || urgent ? 'need' : 'ok'}"><span class="label">Result</span>
        <p class="verdict">${urgent ? 'Get it inspected now.' : need ? 'You likely need a new COC.' : 'You’re probably covered.'}</p>
        <p class="lead">${urgent ? 'Frequent tripping or burn marks can point to a fault. Switch off affected circuits if it’s safe and book an inspection.' : need ? (ans.sell ? 'A COC is required for transfer, and work since the last one means it no longer reflects the installation.' : 'Alterations or a third-party request mean a fresh inspection and certificate.') : 'Keep your current COC on file. Any future alterations will need a new certificate.'}</p>
        <div class="btn-row"><a class="btn btn-lg ${need || urgent ? 'btn-gold' : ''}" href="book.html?service=coc-inspection">Book a COC inspection</a><button class="btn btn-ghost btn-lg" type="button" data-restart>Start again</button></div></div>`;
    };
    ask();
  }

  /* ---------- tariff & load-shifting ---------- */
  const tChart = $('#tChart');
  if (tChart) {
    const TAR = { mega: [5.82, 1.78, 1.12], mini: [5.95, 1.83, 1.16], muni: [4.6, 2.4, 1.6] };
    const PAT = { office: h => (h >= 7 && h < 18 ? 1 : .25), shift: h => (h >= 6 && h < 22 ? 1 : .3), 24: () => .9 };
    const band = h => (h >= 7 && h < 10) || (h >= 17 && h < 20) ? 0 : (h >= 6 && h < 22 ? 1 : 2);
    let pat = 'office';
    const fill = () => { const t = TAR[$('#tTar').value]; $('#tPk').value = t[0]; $('#tSt').value = t[1]; $('#tOp').value = t[2]; };
    const run = () => {
      const r = [+$('#tPk').value, +$('#tSt').value, +$('#tOp').value], kw = +$('#tKw').value, pv = +$('#tPv').value, bat = +$('#tBat').value, shift = +$('#tShift').value / 100;
      $('#oPv').textContent = pv + ' kWp'; $('#oBatT').textContent = bat + ' kWh'; $('#oShift').textContent = Math.round(shift * 100) + '%';
      let before = 0, after = 0, peakB = 0, peakA = 0, batLeft = bat * .9, bars = '';
      const W = 800, H = 300, bw = (W - 40) / 24;
      const loads = Array.from({ length: 24 }, (_, h) => kw * PAT[pat](h));
      const peakLoad = loads.reduce((s, l, h) => s + (band(h) === 0 ? l : 0), 0);
      const moved = peakLoad * shift;
      const maxC = Math.max(...loads.map((l, h) => l * r[band(h)])) * 1.1;
      for (let h = 0; h < 24; h++) {
        const b = band(h), sun = Math.max(0, Math.sin((h + .5 - 6) / 12 * Math.PI));
        let l = loads[h]; const cb = l * r[b]; before += cb; if (b === 0) peakB += cb;
        if (b === 0) l *= (1 - shift); if (b === 2 && h >= 22 || h < 6) l += moved / 8;
        l = Math.max(0, l - pv * sun * .8);
        if (b === 0 && batLeft > 0) { const use = Math.min(l, batLeft / 6 * 1.5); l -= use; batLeft -= use; }
        const ca = l * r[b]; after += ca; if (b === 0) peakA += ca;
        const col = b === 0 ? '#B3261E' : b === 1 ? 'var(--glow)' : 'var(--line-2)';
        const x = 20 + h * bw;
        bars += `<rect x="${x + 2}" y="${H - 30 - cb / maxC * (H - 50)}" width="${bw - 4}" height="${cb / maxC * (H - 50)}" fill="${col}" opacity=".22" rx="2"/><rect x="${x + 2}" y="${H - 30 - ca / maxC * (H - 50)}" width="${bw - 4}" height="${ca / maxC * (H - 50)}" fill="${col}" rx="2"/>${h % 3 === 0 ? `<text x="${x + bw / 2}" y="${H - 10}" text-anchor="middle">${String(h).padStart(2, '0')}</text>` : ''}`;
      }
      tChart.innerHTML = bars;
      const m = 21.7;
      $('#tBefore').textContent = money(before * m); $('#tAfter').textContent = money(after * m);
      $('#tSave').textContent = NK.fmt((before - after) * m); $('#tYear').textContent = money((before - after) * m * 12);
      $('#tPeakCut').textContent = Math.round((1 - peakA / peakB) * 100) + '%';
    };
    $('#tTar').addEventListener('change', () => { fill(); run(); });
    ['#tPk', '#tSt', '#tOp', '#tKw', '#tPv', '#tBat', '#tShift'].forEach(s => $(s).addEventListener('input', run));
    $('[data-tseg]').addEventListener('change', e => { pat = e.detail; run(); });
    fill(); run();
  }


  /* ---------- lead forms ---------- */
  formHandler('#profileForm', 'profile', () => ({ name: $('#cpName').value, company: $('#cpCo').value, email: $('#cpEmail').value }),
    () => { setTimeout(() => window.open('https://nkamont.co.za/wp-content/uploads/2024/07/Nkamont-Broucher-V2_240516_062804.pdf', '_blank', 'noopener'), 900); return `<h2 class="h3">Your download is starting.</h2><p class="muted">If it doesn’t open, <a class="link-u ink" href="https://nkamont.co.za/wp-content/uploads/2024/07/Nkamont-Broucher-V2_240516_062804.pdf" target="_blank" rel="noopener">open the PDF here</a>.</p>`; });
  formHandler('#contactForm', 'contact', () => ({ name: $('#ctName').value, phone: $('#ctPhone').value, email: $('#ctEmail').value, service: $('#ctSvc').value, message: $('#ctMsg').value }),
    (r) => `<h2 class="h3">One more step.</h2><p class="muted">Your email app is opening with your message to info@nkamont.co.za. Press send to reach the team, or call <a class="link-u ink" href="tel:+27115689969">+27 11 568 9969</a>.</p>`);
  const ctSvc = $('#ctSvc'); const qp = new URLSearchParams(location.search);
  if (ctSvc && qp.get('product')) { $('#ctMsg').value = `Product enquiry: ${qp.get('product')}`; }

  function formHandler(sel, type, collect, done) {
    const f = $(sel); if (!f) return;
    f.addEventListener('submit', e => {
      e.preventDefault(); if (!f.reportValidity()) return;
      const v = collect(f), r = ref();
      const body = Object.entries(v).map(([k, x]) => `${k}: ${x}`).join('\n');
      if (type !== 'profile') setTimeout(() => { location.href = `mailto:info@nkamont.co.za?subject=${encodeURIComponent('Website enquiry (' + type + ') ' + r)}&body=${encodeURIComponent(body)}`; }, 600);
      thanks(f, done(r, v));
    });
  }

  /* ---------- backup power guide ---------- */
  const bpLoads = $('#bpLoads');
  if (bpLoads) {
    const L = [['Lights (LED)', 120, 1, 'lounge'], ['Wi-Fi & router', 20, 1, 'study'], ['TV & decoder', 150, 1, 'lounge'], ['Fridge', 150, 1, 'kitchen'], ['Alarm & gate', 60, 1, 'garage'], ['Laptops (2)', 130, 0, 'study'], ['Microwave', 1000, 0, 'kitchen'], ['Kettle', 2000, 0, 'kitchen'], ['Borehole pump', 750, 0, 'garage'], ['Geyser', 3000, 0, 'bath']];
    bpLoads.innerHTML = L.map(([n, w, on], i) => `<button type="button" class="opt" aria-pressed="${!!on}" data-i="${i}"><b>${n}</b><small>${w} W</small></button>`).join('');
    const rooms = { lounge: [40, 150, 200, 130], kitchen: [240, 150, 150, 130], study: [390, 150, 170, 130], garage: [40, 280, 260, 50], bath: [300, 280, 260, 50] };
    const run = () => {
      const sel = $$('.opt', bpLoads).filter(o => o.getAttribute('aria-pressed') === 'true').map(o => L[+o.dataset.i]);
      const load = sel.reduce((s, l) => s + l[1], 0), hrs = +$('#bpHrs').value;
      const avg = load * .55;
      $('#oBp').textContent = hrs + ' h'; $('#bpLoad').textContent = NK.fmt(load);
      $('#bpInv').textContent = Math.max(3, Math.ceil(load * 1.3 / 1000)); $('#bpBat').textContent = Math.max(2.5, Math.ceil(avg * hrs / 1000 / .8 / 2.5) * 2.5).toFixed(1);
      const onRooms = new Set(sel.map(l => l[3]));
      $('#bpSvg').innerHTML = `<path class="roof" d="M20 150L300 30 580 150"/><rect x="460" y="40" width="60" height="70" rx="3" transform="rotate(-23 490 75)" fill="var(--steel)" opacity=".8"/>` +
        Object.entries(rooms).map(([k, [x, y, w, h]]) => `<rect class="room ${onRooms.has(k) ? 'on' : ''}" x="${x}" y="${y}" width="${w - 6}" height="${h - 6}" rx="4"/><circle class="bulb ${onRooms.has(k) ? 'on' : ''}" cx="${x + w / 2 - 3}" cy="${y + 18}" r="6"/><text x="${x + 10}" y="${y + h - 16}">${k.toUpperCase()}</text>`).join('');
    };
    bpLoads.addEventListener('click', e => { const o = e.target.closest('.opt'); if (!o) return; o.setAttribute('aria-pressed', String(o.getAttribute('aria-pressed') !== 'true')); run(); });
    $('#bpHrs').addEventListener('input', run); run();
  }

  /* ---------- contact map ---------- */
  const office = $('#map[data-office]');
  if (office && window.L) {
    const m = L.map(office, { scrollWheelZoom: false, zoomControl: true }).setView([-26.3175, 28.1095], 14);
    const url = () => NK.theme === 'dark' ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    const tl = L.tileLayer(url(), { attribution: '&copy; OpenStreetMap &copy; CARTO', maxZoom: 19 }).addTo(m);
    NK.onTheme(() => tl.setUrl(url()));
    L.marker([-26.3175, 28.1095], { icon: L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [26, 26] }) }).addTo(m).bindPopup('<b>Nkamont</b><br>137 Hennie Alberts St, Brackenhurst');
  }
})();
