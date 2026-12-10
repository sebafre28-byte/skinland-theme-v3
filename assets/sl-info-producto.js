/* sl-info-producto: al abrir una fila se cierran las demás de la misma sección.
   Respaldo para navegadores sin el atributo name en <details>. */
(function () {
  document.querySelectorAll('.sl-info').forEach(function (raiz) {
    var filas = raiz.querySelectorAll('details.sl-info__fila');
    filas.forEach(function (f) {
      f.addEventListener('toggle', function () {
        if (!f.open) return;
        filas.forEach(function (o) { if (o !== f && o.open) o.open = false; });
      });
    });
  });
})();
