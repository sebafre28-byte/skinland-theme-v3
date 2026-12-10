/* sl-videos-producto: al tocar la portada inserta el video (carga diferida), lo reproduce con sonido
   y pausa cualquier otro; también pausa el que sale de pantalla. */
(function () {
  document.querySelectorAll('[data-sl-vp]').forEach(function (raiz) {
    var videos = [];
    function pausarOtros(actual) {
      videos.forEach(function (v) { if (v !== actual && !v.paused) v.pause(); });
    }
    var obs = 'IntersectionObserver' in window ? new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (!e.isIntersecting && !e.target.paused) e.target.pause(); });
    }, { threshold: 0.25 }) : null;
    raiz.addEventListener('click', function (e) {
      var boton = e.target.closest('[data-sl-vp-play]');
      if (!boton) return;
      var marco = boton.closest('[data-sl-vp-marco]');
      var video = marco.querySelector('video');
      if (!video) {
        var tpl = marco.querySelector('template[data-sl-vp-fuente]');
        if (!tpl) return;
        marco.appendChild(tpl.content.cloneNode(true));
        video = marco.querySelector('video');
        if (!video) return;
        video.muted = false;
        video.addEventListener('play', function () { pausarOtros(video); });
        videos.push(video);
        if (obs) obs.observe(video);
      }
      marco.classList.add('is-activo');
      pausarOtros(video);
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      video.focus({ preventScroll: true });
    });
  });
})();
