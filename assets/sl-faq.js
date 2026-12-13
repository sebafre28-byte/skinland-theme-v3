/* sl-faq: una sola pregunta abierta a la vez (respaldo para navegadores sin <details name>) y aviso de claims omitidos. */
(function () {
  document.querySelectorAll('[data-sl-faq]').forEach(function (el) {
    var items = el.querySelectorAll('details.sl-faq__item');
    items.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        items.forEach(function (otro) { if (otro !== d && otro.open) otro.open = false; });
      });
    });
    var n = Number(el.dataset.slOmitidas || 0);
    if (n > 0 && window.console && console.warn) {
      console.warn('[sl-faq] Se omitieron ' + n + ' pregunta(s) por incluir claims no permitidos (%, clínico, combate, previene, elimina, bacterias). Corrige el contenido en el admin.');
    }
  });
})();
