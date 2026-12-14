/* Carrusel de reseñas bajo el botón de compra: flechas, puntos y contador "1 de N". Sin librerías. */
(() => {
  document.querySelectorAll('[data-sl-rmini]').forEach((raiz) => {
    if (raiz.dataset.listo) return;
    raiz.dataset.listo = '1';
    const pista = raiz.querySelector('[data-sl-rmini-pista]');
    const items = pista ? Array.from(pista.children) : [];
    if (items.length < 2) return;
    const puntos = Array.from(raiz.querySelectorAll('.sl-rmini__puntos i'));
    const cuenta = raiz.querySelector('[data-sl-rmini-cuenta]');
    const ant = raiz.querySelector('[data-sl-rmini-paso="-1"]');
    const sig = raiz.querySelector('[data-sl-rmini-paso="1"]');
    let actual = 0;

    const marcar = (i) => {
      actual = i;
      puntos.forEach((p, j) => p.classList.toggle('is-activo', j === i));
      if (cuenta) cuenta.textContent = cuenta.dataset.texto.replace('[n]', i + 1).replace('[total]', cuenta.dataset.total);
      if (ant) ant.disabled = i === 0;
      if (sig) sig.disabled = i === items.length - 1;
    };
    const ir = (i) => {
      const j = Math.max(0, Math.min(items.length - 1, i));
      pista.scrollTo({ left: items[j].offsetLeft - items[0].offsetLeft, behavior: 'smooth' });
      marcar(j);
    };

    raiz.querySelectorAll('[data-sl-rmini-paso]').forEach((b) => {
      b.addEventListener('click', () => ir(actual + Number(b.dataset.slRminiPaso)));
    });
    let t = 0;
    pista.addEventListener('scroll', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const x = pista.scrollLeft;
        let mejor = 0;
        items.forEach((it, j) => {
          if (Math.abs(it.offsetLeft - items[0].offsetLeft - x) < Math.abs(items[mejor].offsetLeft - items[0].offsetLeft - x)) mejor = j;
        });
        if (mejor !== actual) marcar(mejor);
      }, 80);
    }, { passive: true });
    marcar(0);
  });
})();
