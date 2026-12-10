/* sl-videos-producto: inserta cada video al acercarse a la pantalla (carga diferida) y lo reproduce
   en bucle y sin sonido; lo pausa al salir. Sin controles ni interacción. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      var marco = e.target;
      var video = marco.querySelector('video');
      if (e.isIntersecting) {
        if (!video) {
          var tpl = marco.querySelector('template[data-sl-vp-fuente]');
          if (!tpl) return;
          marco.appendChild(tpl.content.cloneNode(true));
          video = marco.querySelector('video');
          if (!video) return;
          video.muted = true;
          video.setAttribute('aria-hidden', 'true');
          video.tabIndex = -1;
        }
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else if (video && !video.paused) {
        video.pause();
      }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('[data-sl-vp] [data-sl-vp-marco]').forEach(function (m) { obs.observe(m); });
})();
