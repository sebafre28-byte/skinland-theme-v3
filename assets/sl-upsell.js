/* Upsell del sérum en la ficha: tras agregar kit + sérum (envío nativo del product-form de Dawn),
   se oculta la fila para no repetirlo. Sin fetch propio. */
(function () {
  if (typeof subscribe === 'undefined' || typeof PUB_SUB_EVENTS === 'undefined') return;
  document.addEventListener('submit', function (e) {
    var fila = e.target && e.target.closest ? e.target.closest('[data-sl-upsell-ficha]') : null;
    if (fila) fila.setAttribute('data-sl-pendiente', '');
  }, true);
  subscribe(PUB_SUB_EVENTS.cartUpdate, function (d) {
    if (d.source !== 'product-form') return;
    document.querySelectorAll('[data-sl-upsell-ficha][data-sl-pendiente]').forEach(function (fila) {
      fila.hidden = true;
    });
  });
  subscribe(PUB_SUB_EVENTS.cartError, function () {
    document.querySelectorAll('[data-sl-upsell-ficha][data-sl-pendiente]').forEach(function (fila) {
      fila.removeAttribute('data-sl-pendiente');
    });
  });
})();
