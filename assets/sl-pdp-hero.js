/* sl-pdp-hero: galería deslizable (scroll-snap) con miniaturas y puntos, y versiones que conservan ?view= y los UTM. */
(function () {
  function iniciarGaleria(root) {
    var pista = root.querySelector('[data-sl-pista]');
    if (!pista) return;
    var items = Array.prototype.slice.call(pista.querySelectorAll('[data-sl-item]'));
    var minis = Array.prototype.slice.call(root.querySelectorAll('[data-sl-thumb]'));
    var puntos = root.querySelectorAll('[data-sl-punto]');
    var fila = root.querySelector('[data-sl-minis]');
    if (items.length < 2) return;
    var actual = 0;
    var suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function marcar(i) {
      actual = i;
      minis.forEach(function (mini, n) {
        mini.setAttribute('aria-pressed', n === i ? 'true' : 'false');
        mini.tabIndex = n === i ? 0 : -1;
      });
      puntos.forEach(function (p, n) { p.classList.toggle('is-activo', n === i); });
      var mini = minis[i];
      if (fila && mini) {
        var izq = mini.offsetLeft - fila.offsetLeft;
        if (izq < fila.scrollLeft || izq + mini.offsetWidth > fila.scrollLeft + fila.clientWidth) {
          fila.scrollTo({ left: izq - (fila.clientWidth - mini.offsetWidth) / 2, behavior: suave ? 'smooth' : 'auto' });
        }
      }
    }

    function ir(i) {
      if (i < 0 || i >= items.length) return;
      pista.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: suave ? 'smooth' : 'auto' });
      marcar(i);
    }

    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting && e.intersectionRatio >= 0.6) marcar(items.indexOf(e.target));
        });
      }, { root: pista, threshold: [0.6] });
      items.forEach(function (item) { obs.observe(item); });
    }

    minis.forEach(function (mini, n) {
      mini.addEventListener('click', function () { ir(n); });
      mini.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d || !minis[n + d]) return;
        e.preventDefault();
        ir(n + d);
        minis[n + d].focus();
      });
    });

    pista.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(Math.min(actual + 1, items.length - 1)); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(Math.max(actual - 1, 0)); }
    });
  }

  function conservarConsulta() {
    var consulta = window.location.search;
    if (!consulta) return;
    document.querySelectorAll('a[data-sl-version]').forEach(function (a) {
      if (a.getAttribute('aria-current') === 'page') return;
      var url = new URL(a.href, window.location.origin);
      new URLSearchParams(consulta).forEach(function (valor, clave) {
        if (!url.searchParams.has(clave)) url.searchParams.set(clave, valor);
      });
      a.href = url.pathname + url.search + url.hash;
    });
  }

  function init() {
    document.querySelectorAll('[data-sl-galeria]').forEach(function (root) {
      if (root.dataset.slReady) return;
      root.dataset.slReady = 'true';
      iniciarGaleria(root);
    });
    conservarConsulta();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('shopify:section:load', init);
})();
