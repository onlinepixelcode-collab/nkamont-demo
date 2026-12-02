/* Full solar savings simulator */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  if (!$('#simForm') || !window.NKSim) return;
  const state = { type: 'home', dir: 1, use: 'even', bat: 1 };
  const q = new URLSearchParams(location.search);
  if (q.get('bill')) $('#sBill').value = q.get('bill');
  const CIRCUITS = { home: ['Lights', 'Wi-Fi & router', 'TV', 'Fridge', 'Alarm & gate', 'Laptops', 'Geyser', 'Stove'], office: ['Lights', 'Network', 'Desks & PCs', 'Server', 'Access control', 'Kitchen', 'HVAC', 'Lifts'], retail: ['Lights', 'Tills & POS', 'Network', 'Fridges', 'Security', 'Signage', 'HVAC', 'Bakery ovens'], factory: ['Lights', 'Network & PLC', 'Office', 'Security', 'Compressors', 'Conveyors', 'Welding', 'HVAC'] };

  $$('[data-seg]').forEach(seg => seg.addEventListener('change', e => { state[seg.dataset.seg] = isNaN(+e.detail) ? e.detail : +e.detail; run(); }));
  $('#sTariff').addEventListener('change', e => { if (e.target.value !== 'custom') $('#sRate').value = (+e.target.value).toFixed(2); run(); });
  ['#sBill', '#sCity', '#sRoof', '#sHrs', '#sRate', '#sInc'].forEach(s => $(s).addEventListener('input', run));
  $('#sTime').addEventListener('input', time);

  let last;
  function run() {
    const bill = +$('#sBill').value, roof = +$('#sRoof').value, hrs = +$('#sHrs').value;
    const r = NKSim.estimate({ bill, type: state.type, sun: +$('#sCity').value, roof, dir: state.dir, use: state.use, battery: state.bat, hours: hrs, rate: +$('#sRate').value || 3.6, growth: (+$('#sInc').value || 0) / 100, tax: false });
    last = r;
    $('#oBill').textContent = NK.money(bill); $('#oRoof').textContent = roof + ' m²'; $('#oHrs').textContent = hrs + ' h';
    const set = (id, v) => { $(id).textContent = v; };
    set('#kSave', NK.fmt(r.save)); set('#kNew', NK.money(r.newBill)); set('#kOld', NK.money(bill));
    set('#kKwp', r.kwp.toFixed(1)); set('#kPanels', r.panels); set('#kInv', r.inverter);
    set('#kBat', r.battery); set('#kBackup', r.backupHours.toFixed(1));
    set('#kProd', NK.fmt(r.production)); set('#kCover', Math.round(r.cover));
    set('#kPay', r.payback.toFixed(1)); set('#kCost', NK.money(r.cost));
    set('#kYear', NK.money(r.year1)); set('#k10', NK.money(r.y10)); set('#k25', NK.money(r.y25));
    set('#kCo2', r.co2.toFixed(1)); set('#kTrees', NK.fmt(r.co2 * 45));
    set('#kBreak', 'BREAK-EVEN ≈ YEAR ' + Math.ceil(r.payback));
    NKSim.chart($('#simChart'), r.cum, r.cost);
    const list = CIRCUITS[state.type], on = state.bat === 0 ? 0 : Math.min(list.length, 3 + state.bat + (hrs < 4 ? 1 : 0));
    $('#simCircuits').innerHTML = list.map((c, i) => `<span class="${i < on ? 'on' : ''}"><i></i>${c}</span>`).join('');
    $('#simBook').href = `book.html?service=energy-management&bill=${bill}&kwp=${r.kwp.toFixed(1)}&bat=${r.battery}`;
    NK.store.set('nk-sim', { bill, type: state.type, kwp: r.kwp, battery: r.battery, save: r.save });
    window.dispatchEvent(new CustomEvent('nk:sim', { detail: { panels: r.panels, kwp: r.kwp, battery: r.battery, roof, use: state.use, type: state.type, monthly: bill / (+$('#sRate').value || 3.6) } }));
    time();
  }
  function time() {
    const t = +$('#sTime').value, h = Math.floor(t), m = Math.round((t - h) * 60);
    const sun = Math.max(0, Math.sin((t - 6) / 12 * Math.PI));
    const gen = last ? last.kwp * sun * 0.82 : 0;
    $('#simClock').innerHTML = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} · SOLAR <b id="simGen">${gen.toFixed(1)}</b> kW`;
    window.dispatchEvent(new CustomEvent('nk:simtime', { detail: { t } }));
  }
  $('#simPdf').addEventListener('click', () => window.print());
  $('#simAi').addEventListener('click', () => window.NKChat && NKChat.open(`What would solar save me on R${$('#sBill').value} a month?`));
  run();
})();
