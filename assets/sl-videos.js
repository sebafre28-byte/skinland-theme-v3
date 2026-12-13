/* sl-videos: visor tipo historias (Skinland). Se desliza entre videos, toque = pausa, barras de avance arriba,
   pasa solo al siguiente al terminar y deslizar hacia abajo cierra. Las tarjetas solo muestran la portada. */
(function () {
  function iniciar(root) {
    var modal = root.querySelector('[data-sl-video-modal]');
    if (!modal || typeof modal.showModal !== 'function') return;
    var pista = modal.querySelector('[data-sl-video-escena]');
    var barras = modal.querySelector('[data-sl-hist-barras]');
    var titulo = modal.querySelector('[data-sl-video-titulo]');
    var colab = modal.querySelector('[data-sl-video-colab]');
    var sonido = modal.querySelector('[data-sl-hist-sonido]');
    var botones = Array.prototype.slice.call(root.querySelectorAll('[data-sl-video-open]'));
    var videos = [];
    var actual = -1;
    var silenciado = false;
    var opener = null;
    var scrollGuardado = 0;
    var esperaScroll = null;

    function cerrar() { if (modal.open) modal.close(); }

    function marcarSonido() {
      sonido.setAttribute('aria-pressed', silenciado ? 'false' : 'true');
      modal.classList.toggle('is-silenciado', silenciado);
    }

    function reproducir(v) {
      v.muted = silenciado;
      var p = v.play();
      if (p && p.catch) {
        p.catch(function () {
          /* Si el navegador no deja partir con sonido, parte silenciado. */
          if (!v.muted) { silenciado = true; marcarSonido(); v.muted = true; v.play().catch(function () {}); }
        });
      }
    }

    function activar(i) {
      if (i < 0 || i >= videos.length) return;
      actual = i;
      videos.forEach(function (v, j) {
        var barra = barras.children[j].firstElementChild;
        if (j !== i) {
          v.pause();
          if (j < i) barra.style.width = '100%';
          if (j > i) { barra.style.width = '0%'; v.currentTime = 0; }
        }
        if (j === i + 1 && v.preload === 'none') v.preload = 'metadata';
      });
      var v = videos[i];
      v.preload = 'auto';
      modal.classList.remove('is-pausado');
      reproducir(v);
      var b = botones[i];
      titulo.textContent = b.dataset.titulo || '';
      colab.hidden = b.dataset.colab !== 'true';
    }

    function ir(i, suave) {
      if (i < 0 || i >= videos.length) return;
      pista.scrollTo({ left: i * pista.clientWidth, behavior: suave ? 'smooth' : 'auto' });
      activar(i);
    }

    function armar() {
      pista.innerHTML = '';
      barras.innerHTML = '';
      videos = [];
      botones.forEach(function (boton, i) {
        var fuente = boton.closest('li').querySelector('template[data-sl-video-fuente]');
        var slide = document.createElement('div');
        slide.className = 'sl-historias__slide';
        if (fuente) slide.appendChild(fuente.content.cloneNode(true));
        var v = slide.querySelector('video') || document.createElement('video');
        v.removeAttribute('controls');
        v.setAttribute('playsinline', '');
        v.preload = 'none';
        v.addEventListener('timeupdate', function () {
          if (i === actual && v.duration) barras.children[i].firstElementChild.style.width = (v.currentTime / v.duration * 100) + '%';
        });
        v.addEventListener('ended', function () {
          if (i < videos.length - 1) ir(i + 1, true);
          else modal.classList.add('is-pausado');
        });
        slide.addEventListener('click', function () {
          if (i !== actual) return;
          if (v.paused) { modal.classList.remove('is-pausado'); reproducir(v); }
          else { v.pause(); modal.classList.add('is-pausado'); }
        });
        videos.push(v);
        pista.appendChild(slide);
        var seg = document.createElement('span');
        seg.appendChild(document.createElement('span'));
        barras.appendChild(seg);
      });
    }

    botones.forEach(function (boton, i) {
      boton.addEventListener('click', function () {
        opener = boton;
        scrollGuardado = window.scrollY;
        armar();
        document.documentElement.classList.add('sl-sin-scroll');
        modal.showModal();
        ir(i, false);
      });
    });

    /* Al deslizar, el video que queda al centro es el que se reproduce. */
    pista.addEventListener('scroll', function () {
      clearTimeout(esperaScroll);
      esperaScroll = setTimeout(function () {
        var i = Math.round(pista.scrollLeft / pista.clientWidth);
        if (i !== actual) activar(i);
      }, 120);
    }, { passive: true });

    /* Deslizar hacia abajo cierra, como en las historias. */
    var y0 = null; var x0 = 0;
    pista.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
    pista.addEventListener('touchend', function (e) {
      if (y0 === null) return;
      var dy = e.changedTouches[0].clientY - y0;
      var dx = Math.abs(e.changedTouches[0].clientX - x0);
      y0 = null;
      if (dy > 90 && dx < 60) cerrar();
    }, { passive: true });

    modal.querySelectorAll('[data-sl-hist-paso]').forEach(function (b) {
      b.addEventListener('click', function () { ir(actual + Number(b.dataset.slHistPaso), true); });
    });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') ir(actual + 1, true);
      if (e.key === 'ArrowLeft') ir(actual - 1, true);
    });
    sonido.addEventListener('click', function () {
      silenciado = !silenciado;
      marcarSonido();
      if (videos[actual]) videos[actual].muted = silenciado;
    });
    modal.querySelector('[data-sl-video-close]').addEventListener('click', cerrar);

    modal.addEventListener('close', function () {
      videos.forEach(function (v) { v.pause(); v.removeAttribute('src'); });
      pista.innerHTML = '';
      barras.innerHTML = '';
      videos = [];
      actual = -1;
      document.documentElement.classList.remove('sl-sin-scroll');
      /* Vuelve exactamente a donde estaba la persona, sin saltar a otra sección. */
      if (opener) opener.focus({ preventScroll: true });
      window.scrollTo(0, scrollGuardado);
    });

    /* Las portadas se piden antes de llegar a la sección (las tarjetas fuera de pantalla en el carrusel horizontal no esperan al scroll lateral). */
    var imgs = root.querySelectorAll('.sl-video-card__portada[loading="lazy"]');
    function cargarPortadas() { imgs.forEach(function (img) { img.loading = 'eager'; }); }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entradas) {
        if (entradas.some(function (e) { return e.isIntersecting; })) { cargarPortadas(); io.disconnect(); }
      }, { rootMargin: '600px 0px' });
      io.observe(root);
    } else {
      cargarPortadas();
    }

    /* Al agregar al carrito desde el visor, se cierra para dejar ver el carrito lateral. */
    if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
      subscribe(PUB_SUB_EVENTS.cartUpdate, cerrar);
    }
  }

  function init() {
    document.querySelectorAll('[data-sl-videos]').forEach(function (root) {
      if (root.dataset.slReady) return;
      root.dataset.slReady = 'true';
      iniciar(root);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('shopify:section:load', init);
})();
