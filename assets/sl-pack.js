/* sl-pack · selector "1 unidad / Pack x2".
   Cambia la cantidad del <product-form> nativo (sin fetch propio) y actualiza los textos de los botones y de la barra de envío
   gratis que ya vienen dibujados en el HTML (atributos data-*). Sin JS el formulario queda en 1 unidad. */
(function () {
  var raiz = document.querySelector('[data-sl-pack]');
  if (!raiz) return;
  var form = document.getElementById(raiz.dataset.form);
  var cantidad = form && form.querySelector('input[name="quantity"]');
  if (!cantidad) return;
  var botones = raiz.querySelectorAll('[data-sl-pack-op]');
  var packOk = raiz.dataset.packOk === 'true';

  function fijar(n) {
    if (n === 2 && !packOk) n = 1;
    cantidad.value = String(n);
    botones.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.slPackOp === String(n) ? 'true' : 'false'); });
    document.querySelectorAll('[data-sl-pack-texto]').forEach(function (el) {
      var t = el.dataset['texto' + n];
      if (t) el.textContent = t;
    });
    document.querySelectorAll('[data-sl-pack-envio]').forEach(function (el) {
      el.hidden = el.dataset.slPackEnvio !== String(n);
    });
  }

  botones.forEach(function (b) {
    b.addEventListener('click', function () { if (!b.disabled) fijar(Number(b.dataset.slPackOp)); });
  });

  var url = new URLSearchParams(window.location.search).get('pack');
  var inicial = url === '1' || url === '2' ? Number(url) : Number(raiz.dataset.default) === 1 ? 1 : 2;
  fijar(inicial);
})();
