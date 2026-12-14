/* Carrusel de reseñas bajo los medios de pago: se desliza con el dedo y marca el punto de la tarjeta visible. Sin librerías. */
(() => {
  document.querySelectorAll('[data-sl-rmini]').forEach((raiz) => {
    if (raiz.dataset.listo) return;
    raiz.dataset.listo = '1';
    const pista = raiz.querySelector('[data-sl-rmini-pista]');
    const items = pista ? Array.from(pista.children) : [];
    const puntos = Array.from(raiz.querySelectorAll('.sl-rmini__puntos i'));
    if (items.length < 2 || !puntos.length) return;
    let actual = 0;
    const marcar = (i) => {
      actual = i;
      puntos.forEach((p, j) => p.classList.toggle('is-activo', j === i));
    };
    let t = 0;
    pista.addEventListener('scroll', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const x = pista.scrollLeft;
        const base = items[0].offsetLeft;
        let mejor = 0;
        items.forEach((it, j) => {
          if (Math.abs(it.offsetLeft - base - x) < Math.abs(items[mejor].offsetLeft - base - x)) mejor = j;
        });
        if (pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4) mejor = items.length - 1;
        if (mejor !== actual) marcar(mejor);
      }, 60);
    }, { passive: true });
  });
})();
