/* Nkamont AI: on-site assistant. Runs a rules + intent engine in the browser.
   If NK_CONFIG.aiEndpoint is set, messages are POSTed there first ({messages}) and its {reply} is used. */
(function () {
  'use strict';
  const d = document, $ = s => d.querySelector(s);
  const chat = $('#chat'), log = $('#chatLog'), form = $('#chatForm'), input = $('#chatIn'), chips = $('#chatChips'), file = $('#chatFile');
  if (!chat) return;
  const C = window.NK_CONFIG || {};
  const PHONE = '+27 11 568 9969', TEL = 'tel:+27115689969', MAIL = 'mailto:info@nkamont.co.za';
  const history = [];
  let booking = null, opened = false;

  const SVC = {
    'electrical-installation': ['Electrical Installation', 'New installations, DB boards, rewiring, maintenance and repairs to code, for homes, offices, retail and industrial sites.'],
    'electrical-compliance': ['Electrical Compliance (COC)', 'Inspections, testing and Certificates of Compliance to SANS 10142-1, with a clear fault list and quote if anything fails.'],
    'energy-management': ['Energy Management & Solar', 'Energy audits, solar PV, batteries, monitoring and load management to cut consumption and keep you running during load-shedding.'],
    'hazloc-consulting': ['Hazloc Consulting', 'Hazardous-area classification, equipment selection and compliance for sites with flammable gases, vapours or dusts.'],
    'illumination': ['Illumination', 'Lighting audits and LED retrofits that hit target lux levels while lowering energy use.'],
    'lighting-design': ['Lighting Design', 'Fixture layouts, beam calculations and rendered designs for warehouses, offices, retail and exteriors.'],
    'project-management': ['Project Management (EPC)', 'One accountable team from survey and design through procurement, build, commissioning and handover.'],
    'telecommunication': ['Telecommunication', 'Fibre, wireless links, structured cabling, network racks and VoIP, from mast to rack to desk.'],
  };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const scrollEnd = () => { log.scrollTop = log.scrollHeight; };

  function add(role, htmlStr, opts = {}) {
    const m = d.createElement('div'); m.className = 'msg ' + role; m.innerHTML = htmlStr; log.appendChild(m); scrollEnd();
    if (role === 'bot') history.push({ role: 'assistant', content: m.textContent });
    if (opts.chips) setChips(opts.chips);
    return m;
  }
  function typing() { const t = d.createElement('div'); t.className = 'msg bot typing'; t.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(t); scrollEnd(); return t; }
  function bot(htmlStr, opts) { const t = typing(); return new Promise(r => setTimeout(() => { t.remove(); r(add('bot', htmlStr, opts)); }, 420 + Math.min(900, htmlStr.length * 3))); }
  function setChips(list) { chips.innerHTML = list.map(c => `<button type="button" class="tag">${esc(c)}</button>`).join(''); }
  chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });

  const acts = (arr) => `<div class="acts">${arr.map(([t, h, attr]) => h ? `<a href="${h}" ${/^https?:|^tel:/.test(h) ? 'target="_blank" rel="noopener"' : ''}>${t}</a>` : `<button type="button" ${attr || ''}>${t}</button>`).join('')}</div>`;

  function open(q) {
    chat.classList.add('open'); chat.setAttribute('aria-hidden', 'false');
    d.documentElement.classList.add('chat-open');
    if (!opened) {
      opened = true;
      add('bot', `<p>Hi, I’m the <b>Nkamont assistant</b>. I can estimate solar savings, explain COCs, help with load-shedding backup, or book a site assessment.</p><p>What are you working on?</p>`,
        { chips: ['What would solar save me?', 'Do I need a COC?', 'Book a site assessment', 'Power fault'] });
    }
    if (q) send(q); else setTimeout(() => input.focus({ preventScroll: true }), 300);
  }
  function restart() {
    booking = null; history.length = 0; log.innerHTML = ''; chips.innerHTML = ''; input.value = ''; input.style.height = 'auto';
    opened = false; open();
  }
  function close() { chat.classList.remove('open'); chat.setAttribute('aria-hidden', 'true'); d.documentElement.classList.remove('chat-open'); }
  d.addEventListener('click', e => {
    const o = e.target.closest('[data-chat-open]'); if (o) { e.preventDefault(); open(o.dataset.chatQ); return; }
    if (e.target.closest('[data-chat-close]')) close();
    if (e.target.closest('[data-chat-restart]')) restart();
    const bk = e.target.closest('[data-chat-book]'); if (bk) startBooking(bk.dataset.chatBook);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && chat.classList.contains('open')) close(); });
  window.NKChat = { open, send: (q) => open(q) };

  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  input.addEventListener('input', () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; });
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; input.value = ''; input.style.height = 'auto'; send(v); });

  file.addEventListener('change', () => {
    const f = file.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    add('me', `<img src="${url}" alt="Uploaded photo">${esc(f.name)}`);
    bot(`<p>Thanks, I’ve attached your photo. I can’t diagnose faults from a picture, but an engineer will review it with your request.</p><p>If you see <b>scorch marks, melting, a burning smell or sparking</b>, switch off at the main switch only if it’s safe and call us now.</p>` +
      acts([['Call ' + PHONE, TEL], ['Book an inspection', '', 'data-chat-book="electrical-compliance"']]));
    file.value = '';
  });

  const money = n => 'R ' + Math.round(n).toLocaleString('en-ZA').replace(/,/g, ' ');
  const has = (t, ...w) => w.some(x => t.includes(x));

  async function send(text) {
    add('me', esc(text)); history.push({ role: 'user', content: text }); chips.innerHTML = '';
    if (booking) return bookingStep(text);
    if (C.aiEndpoint) {
      try {
        const r = await fetch(C.aiEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: history.slice(-12) }) });
        if (r.ok) { const j = await r.json(); if (j.reply) return bot(esc(j.reply).replace(/\n/g, '<br>')); }
      } catch (e) { /* fall back to built-in */ }
    }
    respond(text.toLowerCase());
  }

  function respond(t) {
    const num = (t.replace(/\s/g, '').match(/r?(\d{3,7})/) || [])[1];
    if (has(t, 'fire', 'smoke', 'spark', 'burning', 'shock', 'electrocut')) {
      return bot(`<p><b>Safety first.</b> Keep everyone clear. If it’s safe, switch off at the main switch. For fire or injury call <b>112</b> or <b>10177</b> now.</p><p>Once everyone is safe, call our team. Please don’t attempt any repair yourself.</p>` +
        acts([['Call ' + PHONE, TEL]]));
    }
    if (has(t, 'fault', 'no power', 'tripping', 'trips', 'outage', 'emergency')) {
      return bot(`<p>Sorry you’re without power. A few safe checks first:</p><ul><li>Is it only your property? Check with neighbours or your municipality.</li><li>Has the earth leakage or main switch tripped? If it trips again immediately, leave it off.</li></ul><p>Don’t open the DB board or touch wiring. We can send an electrician.</p>` +
        acts([['Call ' + PHONE, TEL], ['Book an electrician', 'book.html?service=electrical-installation']]), { chips: ['Backup power options'] });
    }
    if (has(t, 'solar', 'save', 'saving', 'bill', 'panel', 'pv') || (num && has(t, 'r', 'month'))) {
      if (num && window.NKSim) {
        const r = NKSim.estimate({ bill: +num, type: has(t, 'office', 'business') ? 'office' : has(t, 'factory', 'warehouse') ? 'factory' : 'home', battery: 1 });
        return bot(`<p>On a <b>${money(+num)}</b> monthly bill, a rough estimate:</p>
          <div class="card-r"><span>Estimated monthly saving</span><b>${money(r.save)}</b>
          <div class="r"><span>System</span><span>${r.kwp.toFixed(1)} kWp · ${r.panels} panels</span></div>
          <div class="r"><span>Battery</span><span>${r.battery} kWh</span></div>
          <div class="r"><span>Payback</span><span>${r.payback.toFixed(1)} years</span></div>
          <div class="r"><span>25-year saving</span><span>${money(r.y25)}</span></div></div>
          <p style="margin-top:8px;font-size:.85rem;opacity:.8">Indicative only. A site assessment confirms your system and price.</p>` +
          acts([['Open full simulator', `solar-savings.html?bill=${num}`], ['Book assessment', '', 'data-chat-book="energy-management"']]));
      }
      return bot(`<p>Happy to estimate it. Roughly what is your <b>monthly electricity bill</b>? (e.g. “R3500”)</p>`, { chips: ['R1 500', 'R3 500', 'R8 000', 'R25 000'] });
    }
    if (has(t, 'coc', 'certificate', 'compliance', 'selling', 'transfer')) {
      return bot(`<p>A <b>Certificate of Compliance (COC)</b> confirms the fixed electrical installation meets SANS 10142-1. You typically need one when selling a property, after alterations, or for some insurance claims.</p><p>We inspect, test and issue the certificate. If something fails, you get a clear list and quote before the retest.</p>` +
        acts([['Take the 30-sec check', 'coc-checker.html'], ['Book a COC inspection', '', 'data-chat-book="electrical-compliance"']]), { chips: ['How long is a COC valid?', 'What gets inspected?'] });
    }
    if (has(t, 'valid', 'expire')) return bot(`<p>A COC has no fixed expiry date, but it only covers the installation as it was inspected. Any change needs a new one, and many buyers ask for one issued within the last two years.</p>` + acts([['COC hub', 'coc-hub.html']]));
    if (has(t, 'inspect')) return bot(`<p>The DB board and breakers, earth leakage, wiring and conduits, earthing and bonding, plugs, switches, isolators and fixed fittings. Each test is recorded against SANS limits.</p>` + acts([['Book inspection', '', 'data-chat-book="electrical-compliance"']]));
    if (has(t, 'load', 'shedding', 'backup', 'inverter', 'battery', 'ups')) {
      return bot(`<p>For load-shedding, a hybrid inverter with lithium batteries keeps your essentials on: lights, Wi-Fi, TV, fridge and alarm. Add solar panels to recharge for free during the day.</p><p>The backup guide gives you a first idea of the size you need.</p>` +
        acts([['Backup power guide', 'backup-power.html'], ['Book assessment', '', 'data-chat-book="energy-management"']]));
    }
    if (has(t, 'price', 'cost', 'how much', 'quote', 'rate')) {
      return bot(`<p>Every site is different, so we quote after a site assessment. For solar, the simulator gives you an indicative range right now.</p>` +
        acts([['Request a quote', 'book.html'], ['Solar simulator', 'solar-savings.html']]));
    }
    if (has(t, 'book', 'assessment', 'appointment', 'callout', 'visit', 'call me', 'callback')) return startBooking();
    if (has(t, 'hour', 'open', 'where', 'address', 'located', 'contact', 'phone', 'email')) {
      return bot(`<p>We’re in <b>Brackenhurst, Alberton</b> (137 Hennie Alberts St) and work across Gauteng.</p><p>📞 <a href="${TEL}">${PHONE}</a><br>✉️ <a href="mailto:info@nkamont.co.za">info@nkamont.co.za</a></p>` + acts([['Contact page', 'contact.html']]));
    }
    for (const [slug, [name, desc]] of Object.entries(SVC)) {
      const words = name.toLowerCase().replace(/[()&]/g, '').split(/\s+/).filter(w => w.length > 4);
      if (words.some(w => t.includes(w)) || (slug === 'telecommunication' && has(t, 'fibre', 'network', 'wifi', 'voip', 'telecom')) || (slug === 'illumination' && has(t, 'led', 'lux')) || (slug === 'hazloc-consulting' && has(t, 'hazardous', 'zone', 'atex')) || (slug === 'electrical-installation' && has(t, 'wiring', 'db board', 'install', 'rewire'))) {
        return bot(`<p><b>${name}</b>: ${desc}</p>` + acts([['Learn more', slug + '.html'], ['Book this service', '', `data-chat-book="${slug}"`]]));
      }
    }
    if (has(t, 'hi', 'hello', 'hey', 'morning', 'afternoon', 'sawubona', 'dumela')) return bot(`<p>Hello! How can I help today?</p>`, { chips: ['Solar savings', 'COC inspection', 'Backup power', 'Book an assessment'] });
    if (has(t, 'thank')) return bot(`<p>You’re welcome. Anything else I can help with?</p>`);
    bot(`<p>I can help with solar and energy savings, COCs and compliance, electrical installations, lighting, hazloc and telecoms, or booking a visit.</p><p>Could you tell me a bit more about the site and what you need?</p>`,
      { chips: ['What would solar save me?', 'Do I need a COC?', 'Talk to a person'] });
  }

  /* ---- conversational booking: collects details, then opens an email to Nkamont ---- */
  function startBooking(slug) {
    booking = { step: slug ? 1 : 0, data: { service: slug ? SVC[slug][0] : '' } };
    if (slug) return bot(`<p>Let’s book <b>${SVC[slug][0]}</b>. What’s your <b>name</b>?</p>`);
    bot(`<p>Sure. Which service is it for?</p>`, { chips: ['Site assessment', 'COC inspection', 'Solar & backup', 'Electrical work', 'Callback only'] });
  }
  function bookingStep(text) {
    const b = booking;
    if (/^(cancel|stop|never ?mind)$/i.test(text.trim())) { booking = null; return bot('<p>No problem, booking cancelled.</p>'); }
    if (b.step === 0) { b.data.service = text; b.step = 1; return bot('<p>Great. What’s your <b>name</b>?</p>'); }
    if (b.step === 1) { b.data.name = text; b.step = 2; return bot(`<p>Thanks ${esc(text.split(' ')[0])}. Best <b>phone number</b> to reach you?</p>`); }
    if (b.step === 2) {
      if (!/\d{9,}/.test(text.replace(/\D/g, ''))) return bot('<p>That doesn’t look like a full phone number. Could you check it?</p>');
      b.data.phone = text; b.step = 3; return bot('<p>And the <b>suburb or address</b> of the site?</p>');
    }
    if (b.step === 3) { b.data.address = text; b.step = 4; return bot('<p>Any notes, or a preferred day and time?</p>', { chips: ['Weekday morning', 'Weekday afternoon', 'ASAP', 'No preference'] }); }
    if (b.step === 4) {
      b.data.notes = text; booking = null;
      const ref = 'NK-' + Date.now().toString(36).toUpperCase().slice(-6);
      window.NK && NK.store.push('nk-leads', { ref, type: 'chat', at: new Date().toISOString(), ...b.data });
      const msg = `Hi Nkamont, booking request ${ref}\nService: ${b.data.service}\nName: ${b.data.name}\nPhone: ${b.data.phone}\nSite: ${b.data.address}\nNotes: ${b.data.notes}`;
      return bot(`<p>Here’s your request, reference <b>${ref}</b>.</p><div class="card-r"><div class="r"><span>Service</span><span>${esc(b.data.service)}</span></div><div class="r"><span>Name</span><span>${esc(b.data.name)}</span></div><div class="r"><span>Site</span><span>${esc(b.data.address)}</span></div></div><p style="margin-top:8px">Send it to the team by email, or call us to arrange a time.</p>` +
        acts([['Send by email', MAIL + '?subject=' + encodeURIComponent('Booking request ' + ref) + '&body=' + encodeURIComponent(msg)], ['Call ' + PHONE, TEL]]));
    }
  }

  /* voice input */
  const mic = d.getElementById('chatMic');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic && !SR) mic.hidden = true;
  if (mic && SR) {
    let rec = null, listening = false, base = '', heard = '';
    const setUI = (on) => { listening = on; mic.classList.toggle('on', on); mic.setAttribute('aria-pressed', on); mic.setAttribute('aria-label', on ? 'Stop listening' : 'Speak your message'); input.placeholder = on ? 'Listening…' : 'Ask about your project…'; };
    const stop = () => { if (rec) rec.stop(); };
    mic.addEventListener('click', () => {
      if (listening) return stop();
      rec = new SR(); rec.lang = 'en-ZA'; rec.interimResults = true; rec.continuous = false;
      base = input.value ? input.value.trim() + ' ' : ''; heard = '';
      rec.onresult = (e) => { let t = ''; for (const r of e.results) t += r[0].transcript; heard = t; input.value = base + t; input.dispatchEvent(new Event('input')); };
      rec.onerror = (e) => { setUI(false); if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { input.placeholder = 'Microphone blocked. Allow it in your browser to talk.'; } };
      rec.onend = () => { const said = heard.trim(); setUI(false); if (said) form.requestSubmit(); };
      try { rec.start(); setUI(true); } catch (_) { setUI(false); }
    });
    d.addEventListener('keydown', e => { if (e.key === 'Escape' && listening) stop(); });
  }
})();
