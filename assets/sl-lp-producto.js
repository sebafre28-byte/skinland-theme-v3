/* Botón «Agregar pack x2» de la landing: deja el selector del hero en Pack x2 y envía el formulario nativo de Dawn. */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sl-lp-pack]');
    if (!b) return;
    var op = document.querySelector('[data-sl-pack-op="2"]');
    if (op && !op.disabled && op.getAttribute('aria-pressed') !== 'true') op.click();
  });
})();
