/* 5-step booking: service → property → date/time → details → confirm. The request is emailed to Nkamont from the visitor’s mail app, plus an .ics file. */
(function () {
  'use strict';
  const d = document, $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const panes = $('#bkPanes'); if (!panes) return;
  const C = window.NK_CONFIG;
  const q = new URLSearchParams(location.search);
  const SERVICES = [
    ['site-assessment', 'Site assessment', 'Free visit to scope solar, backup or electrical work', 'panel'],
    ['coc-inspection', 'COC inspection', 'Inspection, testing and certificate', 'shield'],
    ['energy-management', 'Solar & energy', 'Solar PV, batteries, audits', 'sun'],
    ['electrical-installation', 'Electrical work', 'Installations, DB boards, repairs', 'bolt'],
    ['illumination', 'Lighting', 'Audits, LED retrofits and design', 'bulb'],
    ['telecommunication', 'Network & fibre', 'Fibre, Wi-Fi, cabling, VoIP', 'net'],
    ['hazloc-consulting', 'Hazloc', 'Hazardous area classification', 'hazard'],
    ['callback', 'Callback', 'Just call me back', 'phone'],
  ];
  const ICONS = { panel: '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M3 11h18M9 5v12M15 5v12M12 17v3"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>', net: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-3h14v3"/>', hazard: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>', phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2z"/>', home: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>', office: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2"/>', retail: '<path d="M3 9l2-5h14l2 5M3 9h18v11H3zM9 20v-6h6v6"/>', factory: '<path d="M2 20V10l6 4V10l6 4V6h8v14z"/>' };
  const svg = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;

  const pre = q.get('service');
  const preMatch = SERVICES.find(s => s[0] === pre) || (pre ? ['site-assessment'] : null);
  const B = { service: preMatch ? preMatch[0] : '', property: '', size: '', date: null, slot: '', name: '', phone: '', email: '', address: '', notes: '', contact: 'Call',
    sim: q.get('bill') ? `Simulator: bill R${q.get('bill')}, ${q.get('kwp')} kWp, ${q.get('bat')} kWh` : '' };
  let step = 0;
  const STEPS = ['Service', 'Property', 'Date & time', 'Your details', 'Confirm'];

  function strings() {
    $('#bkString').innerHTML = STEPS.map((s, i) => `<span class="c ${i <= step ? 'on' : ''}" title="${s}">${i + 1}</span>${i < STEPS.length - 1 ? `<span class="w ${i < step ? 'on' : ''}"><i></i></span>` : ''}`).join('');
    $('#bkStepLabel').textContent = `STEP ${step + 1} OF 5 · ${STEPS[step].toUpperCase()}`;
  }
  const svcName = () => (SERVICES.find(s => s[0] === B.service) || [, '—'])[1];
  function summary() {
    const rows = [['Service', svcName()], ['Property', B.property ? `${B.property}${B.size ? ' · ' + B.size : ''}` : '—'], ['When', B.date ? `${B.date.toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short' })}${B.slot ? ' · ' + B.slot : ''}` : '—'], ['Name', B.name || '—'], ['Contact', B.phone || '—']];
    if (B.sim) rows.push(['Estimate', B.sim.replace('Simulator: ', '')]);
    $('#bkSumRows').innerHTML = rows.map(([a, b]) => `<div class="sum-row"><span>${a}</span><span>${esc(b)}</span></div>`).join('') + `<p class="muted" style="font-size:.84rem;margin-top:14px">Nkamont will contact you to confirm the time.</p>`;
    $('#bkSumMini').textContent = `${svcName()}${B.date ? ' · ' + B.date.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }) : ''}`;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nav = (back = true, nextLabel = 'Continue', ok = true) => `<div class="btn-row" style="margin-top:30px">${back && step ? '<button type="button" class="btn btn-ghost" data-back>Back</button>' : ''}<button type="button" class="btn btn-lg" data-next ${ok ? '' : 'disabled'}>${nextLabel} <span class="chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button></div>`;

  const views = [
    () => `<h2 class="h2">What do you need?</h2><p class="muted">Pick one. You can add details later.</p>
      <div class="opt-grid" style="margin-top:24px">${SERVICES.map(([k, t, s, ic]) => `<button type="button" class="opt" aria-pressed="${B.service === k}" data-svc="${k}">${svg(ic)}<b>${t}</b><small>${s}</small></button>`).join('')}</div>${nav(false, 'Continue', !!B.service)}`,
    () => `<h2 class="h2">Tell us about the property.</h2>
      <div class="opt-grid" style="margin-top:24px">${[['Home', 'home'], ['Office', 'office'], ['Retail', 'retail'], ['Industrial', 'factory']].map(([t, ic]) => `<button type="button" class="opt" aria-pressed="${B.property === t}" data-prop="${t}">${svg(ic)}<b>${t}</b></button>`).join('')}</div>
      <div class="field" style="margin-top:22px"><label for="bkSize">Approximate size or monthly bill (optional)</label><input class="input" id="bkSize" value="${esc(B.size || (q.get('bill') ? 'Bill R' + q.get('bill') + '/month' : ''))}" placeholder="e.g. 3-bedroom house, or R4 000/month"></div>${nav(true, 'Continue', !!B.property)}`,
    () => {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const base = new Date(today.getFullYear(), today.getMonth() + (B._m || 0), 1);
      const first = (base.getDay() + 6) % 7, days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
      let cal = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map(x => `<span class="dh">${x}</span>`).join('') + '<span></span>'.repeat(first);
      for (let i = 1; i <= days; i++) {
        const dt = new Date(base.getFullYear(), base.getMonth(), i), wd = dt.getDay();
        const dis = dt <= today || wd === 0 || (!C.hours.days.includes(wd) && wd !== 6);
        cal += `<button type="button" data-day="${dt.toISOString()}" ${dis ? 'disabled' : ''} class="${B.date && +B.date === +dt ? 'sel' : ''}" aria-label="${dt.toDateString()}">${i}</button>`;
      }
      const sat = B.date && B.date.getDay() === 6;
      const slots = sat ? ['08:00', '10:00'] : ['08:00', '10:00', '12:00', '14:00', '15:30'];
      const seed = B.date ? B.date.getDate() : 0;
      return `<h2 class="h2">Pick a day and time.</h2><p class="muted">Times are a 2-hour arrival window.</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin:20px 0 10px"><button type="button" class="btn btn-ghost btn-sm" data-m="-1" ${!B._m ? 'disabled' : ''}>←</button><b class="ink">${base.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })}</b><button type="button" class="btn btn-ghost btn-sm" data-m="1" ${B._m >= 2 ? 'disabled' : ''}>→</button></div>
        <div class="cal">${cal}</div>
        ${B.date ? `<p class="label" style="margin:24px 0 10px">AVAILABLE TIMES</p><div class="slots">${slots.map((s, i) => `<button type="button" data-slot="${s}" class="${B.slot === s ? 'sel' : ''}" ${(seed + i) % 5 === 3 ? 'disabled' : ''}>${s}</button>`).join('')}</div>` : ''}
        ${nav(true, 'Continue', !!(B.date && B.slot))}`;
    },
    () => `<h2 class="h2">Your details.</h2>
      <div class="form-grid two" style="margin-top:24px">
        <div class="field"><label for="bkName">Full name</label><input class="input" id="bkName" autocomplete="name" value="${esc(B.name)}" required></div>
        <div class="field"><label for="bkPhone">Phone</label><input class="input" id="bkPhone" type="tel" inputmode="tel" autocomplete="tel" value="${esc(B.phone)}" required></div>
        <div class="field full"><label for="bkEmail">Email</label><input class="input" id="bkEmail" type="email" inputmode="email" autocomplete="email" value="${esc(B.email)}"></div>
        <div class="field full"><label for="bkAddr">Site address</label><input class="input" id="bkAddr" autocomplete="street-address" value="${esc(B.address)}" required></div>
        <div class="field full"><label for="bkNotes">Anything we should know?</label><textarea class="textarea" id="bkNotes">${esc(B.notes || B.sim)}</textarea></div>
        <div class="field full"><span class="label">Confirm by</span><div class="seg" id="bkContact">${['Call', 'SMS', 'Email'].map(c => `<button type="button" aria-pressed="${B.contact === c}" data-v="${c}">${c}</button>`).join('')}</div></div>
        <label class="check full"><input type="checkbox" id="bkPopia" required> I consent to Nkamont using these details to arrange this booking (POPIA).</label>
      </div><p class="err" id="bkErr" role="alert" style="color:#C0392B;min-height:1.4em;margin-top:10px"></p>${nav(true, 'Review booking')}`,
    () => `<h2 class="h2">Check and confirm.</h2>
      <div class="cell" style="margin-top:22px;padding:24px">${[['Service', svcName()], ['Property', B.property + (B.size ? ' · ' + B.size : '')], ['When', B.date.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + B.slot], ['Name', B.name], ['Phone', B.phone], ['Email', B.email || '—'], ['Address', B.address], ['Notes', B.notes || '—'], ['Confirm by', B.contact]].map(([a, b]) => `<div class="sum-row"><span>${a}</span><span>${esc(b)}</span></div>`).join('')}</div>
      ${nav(true, 'Confirm booking')}`,
  ];

  function render(dir = 1) {
    strings(); summary();
    panes.innerHTML = `<div class="step-pane">${views[step]()}</div>`;
    const pane = $('.step-pane', panes);
    if (window.gsap && !NK.reduced) gsap.from(pane, { x: 40 * dir, opacity: 0, duration: .6, ease: 'expo.out' });
    const sz = $('#bkSize'); if (sz) sz.addEventListener('input', () => { B.size = sz.value; summary(); });
    const ct = $('#bkContact'); if (ct) ct.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', ct).forEach(x => x.setAttribute('aria-pressed', String(x === b))); B.contact = b.dataset.v; });
  }
  panes.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.svc) { B.service = t.dataset.svc; render(0); return; }
    if (t.dataset.prop) { B.property = t.dataset.prop; render(0); return; }
    if (t.dataset.day) { B.date = new Date(t.dataset.day); B.slot = ''; render(0); return; }
    if (t.dataset.slot) { B.slot = t.dataset.slot; render(0); return; }
    if (t.dataset.m) { B._m = (B._m || 0) + +t.dataset.m; render(0); return; }
    if (t.hasAttribute('data-back')) { step--; render(-1); return; }
    if (t.hasAttribute('data-next')) {
      if (step === 3) {
        B.name = $('#bkName').value.trim(); B.phone = $('#bkPhone').value.trim(); B.email = $('#bkEmail').value.trim(); B.address = $('#bkAddr').value.trim(); B.notes = $('#bkNotes').value.trim();
        const err = !B.name ? 'Please add your name.' : B.phone.replace(/\D/g, '').length < 9 ? 'Please add a valid phone number.' : !B.address ? 'Please add the site address.' : !$('#bkPopia').checked ? 'Please tick the consent box.' : '';
        if (err) { $('#bkErr').textContent = err; return; }
      }
      if (step === 4) return confirm();
      step++; render(1);
      $('#booking').scrollIntoView({ behavior: NK.reduced ? 'auto' : 'smooth', block: 'start' });
    }
  });
  $('#bkSumToggle').addEventListener('click', () => $('#bkSum').classList.toggle('open'));

  function confirm() {
    const ref = 'NK-' + Date.now().toString(36).toUpperCase().slice(-6);
    const rec = { ref, type: 'booking', at: new Date().toISOString(), service: svcName(), property: B.property, size: B.size, date: B.date.toISOString(), slot: B.slot, name: B.name, phone: B.phone, email: B.email, address: B.address, notes: B.notes, contact: B.contact, status: 'New' };
    NK.store.push('nk-bookings', rec);
    const [hh, mm] = B.slot.split(':').map(Number);
    const st = new Date(B.date); st.setHours(hh, mm);
    const en = new Date(st.getTime() + 2 * 36e5);
    const f = dt => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Nkamont//Booking//EN\r\nBEGIN:VEVENT\r\nUID:${ref}@nkamont.co.za\r\nDTSTAMP:${f(new Date())}\r\nDTSTART:${f(st)}\r\nDTEND:${f(en)}\r\nSUMMARY:Nkamont: ${svcName()}\r\nLOCATION:${B.address.replace(/[,;]/g, ' ')}\r\nDESCRIPTION:Booking ${ref}. Nkamont +27 11 568 9969\r\nEND:VEVENT\r\nEND:VCALENDAR`;
    const icsUrl = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const mail = `mailto:info@nkamont.co.za?subject=${encodeURIComponent(`Booking request ${ref}: ${svcName()}`)}&body=${encodeURIComponent(`Service: ${svcName()}\nPreferred date: ${B.date.toLocaleDateString('en-ZA')} ${B.slot}\nName: ${B.name}\nPhone: ${B.phone}\nEmail: ${B.email}\nSite: ${B.address}\nContact me by: ${B.contact}\nNotes: ${B.notes}`)}`;
    setTimeout(() => { location.href = mail; }, 1400);
    step = 4; strings(); $$('#bkString .c, #bkString .w').forEach(x => x.classList.add('on'));
    panes.innerHTML = `<div class="confirm-anim"><svg viewBox="0 0 280 150" aria-hidden="true"><g>${Array.from({ length: 12 }, (_, i) => `<rect x="${20 + (i % 6) * 40}" y="${20 + Math.floor(i / 6) * 46}" width="34" height="40" rx="3" fill="#0D1F33" stroke="rgba(255, 201, 23,.4)"><animate attributeName="fill" to="#2B5F8E" begin="${i * .08}s" dur=".25s" fill="freeze"/></rect>`).join('')}</g><circle cx="140" cy="75" r="30" fill="#57D58E" opacity="0"><animate attributeName="opacity" to="1" begin="1s" dur=".3s" fill="freeze"/></circle><path d="M126 76l10 10 20-22" fill="none" stroke="#07111C" stroke-width="6" stroke-linecap="round" stroke-dasharray="60" stroke-dashoffset="60"><animate attributeName="stroke-dashoffset" to="0" begin="1.2s" dur=".4s" fill="freeze"/></path></svg>
      <span class="label accent">Request ready · ${ref}</span><h2 class="h2">Almost done.</h2>
      <p class="lead mx-auto">${B.date.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' })}, ${B.slot}. Your email app is opening with the request filled in. Press send and Nkamont will confirm the time with you.</p>
      <div class="btn-row" style="justify-content:center"><a class="btn btn-lg btn-gold" href="${mail}">Open email again</a><a class="btn btn-lg" href="${icsUrl}" download="nkamont-${ref}.ics">Add to calendar</a><a class="btn btn-ghost btn-lg" href="index.html">Back home</a></div></div>`;
  }
  render(0);
})();
