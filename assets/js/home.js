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
