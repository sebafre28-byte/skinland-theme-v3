/* sl-zoom · abre la foto de la galería del producto en grande (dialog nativo, sin librerías) */
(function () {
  function init() {
    document.querySelectorAll('[data-sl-zoom]').forEach(function (dlg) {
      if (dlg.dataset.listo) return;
      dlg.dataset.listo = '1';
      var raiz = dlg.closest('.shopify-section') || document;
      var pista = dlg.querySelector('[data-sl-zoom-pista]');
      var items = dlg.querySelectorAll('[data-sl-zoom-item]');
      var contador = dlg.querySelector('[data-sl-zoom-contador]');
      var actual = 0;
      /* El video (si hay) va primero: sin controles ni sonido, se reproduce solo cuando está a la vista; se pausa al salir o cerrar */
      function videos() {
        items.forEach(function (it, i) {
          var v = it.querySelector('[data-sl-zoom-video]');
          if (!v) return;
          if (i === actual && dlg.open) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else { v.pause(); }
        });
      }

      function ir(i, suave) {
        actual = Math.max(0, Math.min(items.length - 1, i));
        pista.scrollTo({ left: actual * pista.clientWidth, behavior: suave ? 'smooth' : 'auto' });
        if (contador) contador.textContent = (actual + 1) + ' / ' + items.length;
        videos();
      }

      raiz.querySelectorAll('[data-sl-zoom-abrir]').forEach(function (el) {
        el.addEventListener('click', function () {
          if (typeof dlg.showModal !== 'function') return;
          dlg.showModal();
          document.documentElement.classList.add('sl-zoom-abierto');
          ir(Number(el.dataset.slZoomAbrir) || 0, false);
          pista.focus({ preventScroll: true });
        });
      });

      dlg.querySelector('[data-sl-zoom-cerrar]').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('close', function () { document.documentElement.classList.remove('sl-zoom-abierto'); videos(); });
      dlg.addEventListener('click', function (e) {
        /* tocar fuera de la foto (fondo difuminado) cierra */
        if (e.target === dlg || e.target === pista || e.target.hasAttribute('data-sl-zoom-item')) dlg.close();
      });
      dlg.querySelectorAll('[data-sl-zoom-paso]').forEach(function (b) {
        b.addEventListener('click', function () { ir(actual + Number(b.dataset.slZoomPaso), true); });
      });
      pista.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual + 1, true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual - 1, true); }
      });
      var t;
      pista.addEventListener('scroll', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          if (!pista.clientWidth) return;
          var i = Math.round(pista.scrollLeft / pista.clientWidth);
          if (i !== actual) { actual = i; if (contador) contador.textContent = (actual + 1) + ' / ' + items.length; videos(); }
        }, 80);
      }, { passive: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  document.addEventListener('shopify:section:load', init);
})();
