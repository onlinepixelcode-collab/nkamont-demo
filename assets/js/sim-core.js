/* Shared solar maths for the mini simulator, the full simulator and the AI assistant. */
(function () {
  var C = window.NK_CONFIG;
  var typeProfile = { home: { day: .45 }, office: { day: .75 }, retail: { day: .7 }, factory: { day: .65 }, farm: { day: .7 } };
  function estimate(o) {
    var rate = o.rate || C.tariff, growth = o.growth != null ? o.growth : C.tariffGrowth;
    var sun = o.sun || C.sunHours, dirF = o.dir || 1;
    var usage = o.bill / rate;                         // kWh / month
    var dayShare = (typeProfile[o.type] || typeProfile.home).day;
    if (o.use === 'day') dayShare = Math.min(.9, dayShare + .2);
    if (o.use === 'eve') dayShare = Math.max(.25, dayShare - .2);
    var battery = o.battery != null ? o.battery : 1;   // 0..3
    var target = usage * Math.min(.95, dayShare + battery * .12);
    var perKwp = sun * 30 * C.performanceRatio * dirF; // kWh per kWp per month
    var kwp = target / perKwp;
    if (o.roof) kwp = Math.min(kwp, o.roof / C.panelArea * C.panelWp / 1000);
    kwp = Math.max(1.1, Math.round(kwp * 10) / 10);
    var panels = Math.ceil(kwp * 1000 / C.panelWp);
    kwp = panels * C.panelWp / 1000;
    var prod = kwp * perKwp;
    var selfUse = Math.min(prod, usage * Math.min(.95, dayShare + battery * .12));
    var batKwh = [0, 5, 10, 15][battery] || 0;
    if (o.hours != null && battery > 0) batKwh = Math.max(batKwh, Math.ceil(o.hours * (o.type === 'home' ? 0.9 : 2.5) / 0.8 / 5) * 5);
    if (o.type !== 'home' && battery > 0) batKwh *= Math.max(1, Math.round(usage / 1500));
    var inv = Math.max(3, Math.ceil(Math.max(kwp * .85, batKwh / 2)));
    var cost = kwp * C.costPerKwp + batKwh * C.costPerKwh;
    if (o.tax) cost = cost - cost * C.taxAllowance * C.companyTax;
    var save = selfUse * rate;
    var cum = [], tot = 0, payback = null;
    for (var y = 1; y <= 25; y++) {
      var s = save * 12 * Math.pow(1 + growth, y - 1) * Math.pow(1 - C.degradation, y - 1);
      tot += s; cum.push(tot);
      if (payback == null && tot >= cost) payback = y - 1 + (cost - (tot - s)) / s;
    }
    return {
      usage: usage, kwp: kwp, panels: panels, inverter: inv, battery: batKwh, production: prod,
      cover: Math.min(100, selfUse / usage * 100), save: save, newBill: Math.max(0, o.bill - save),
      cost: cost, payback: payback || 25, year1: save * 12, y10: cum[9], y25: cum[24], cum: cum,
      co2: prod * 12 * C.co2PerKwh / 1000, backupHours: batKwh ? batKwh * .8 / (o.type === 'home' ? .9 : 2.5) : 0
    };
  }
  function chart(svg, cum, cost, opts) {
    opts = opts || {};
    var W = +svg.viewBox.baseVal.width, H = +svg.viewBox.baseVal.height, pad = opts.pad || 24;
    var max = Math.max(cum[cum.length - 1], cost) * 1.08;
    var x = function (i) { return pad + i / (cum.length - 1) * (W - pad * 2); };
    var y = function (v) { return H - pad - v / max * (H - pad * 2); };
    var line = cum.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join('');
    var area = line + 'L' + x(cum.length - 1) + ' ' + (H - pad) + 'L' + x(0) + ' ' + (H - pad) + 'Z';
    var cy = y(cost);
    var cells = '';
    for (var i = 0; i < cum.length; i++) cells += '<rect x="' + (x(i) - 3) + '" y="' + y(cum[i]) + '" width="6" height="' + (H - pad - y(cum[i])) + '" rx="1" fill="url(#cg)" opacity=".25"/>';
    var labels = opts.labels === false ? '' : [0, 4, 9, 14, 19, 24].map(function (i) { return '<text x="' + x(i) + '" y="' + (H - 4) + '" text-anchor="middle">Y' + (i + 1) + '</text>'; }).join('');
    svg.innerHTML = '<defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#FFC917"/><stop offset="1" stop-color="#4A8BC7" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="cl" x1="0" x2="1"><stop offset="0" stop-color="#4A8BC7"/><stop offset="1" stop-color="#FFC917"/></linearGradient></defs>' +
      cells + '<path d="' + area + '" fill="url(#cg)" opacity=".18"/>' +
      '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + cy + '" y2="' + cy + '" stroke="#B3261E" stroke-dasharray="5 6" stroke-width="1.5"/>' +
      '<text x="' + (W - pad) + '" y="' + (cy - 8) + '" text-anchor="end" style="fill:#E07A6F">SYSTEM COST</text>' +
      '<path d="' + line + '" fill="none" stroke="url(#cl)" stroke-width="3" stroke-linecap="round" pathLength="1" class="cline"/>' + labels;
  }
  window.NKSim = { estimate: estimate, chart: chart };
})();
