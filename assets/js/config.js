/* Assumptions behind the website calculators. Indicative only, not Nkamont quoted prices. */
(function () {
  var defaults = {
    sunHours: 5.6,            // average Gauteng peak sun hours / day
    performanceRatio: 0.8,    // system losses
    panelWp: 550,             // watt-peak per panel
    panelArea: 2.6,           // m² per panel incl. spacing
    costPerKwp: 16500,        // R per kWp installed (PV + inverter + install)
    costPerKwh: 9500,         // R per kWh of lithium storage
    tariff: 3.6,              // R per kWh
    tariffGrowth: 0.12,       // yearly increase
    degradation: 0.005,       // panel output loss per year
    co2PerKwh: 0.95,          // kg CO2 per kWh (Eskom grid factor)
    taxAllowance: 1.0,        // Section 12B: 100% first year
    companyTax: 0.27,
    hours: { open: 8, close: 17, days: [1, 2, 3, 4, 5] },
    eskomSePushKey: '',
    plans: { Essential: null, Professional: null, Complete: null },
    aiEndpoint: ''            // optional: POST {messages} → {reply}. Empty = built-in rules assistant
  };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('nk-config') || '{}'); } catch (e) { saved = {}; }
  var cfg = {};
  for (var k in defaults) cfg[k] = (saved[k] !== undefined && saved[k] !== '') ? saved[k] : defaults[k];
  window.NK_CONFIG = cfg;
  window.NK_CONFIG_DEFAULTS = defaults;
})();
