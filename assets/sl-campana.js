/* Landing de campaña: el filtro por tipo de piel, y los tramos sin colección, filtran la grilla sin recargar.
   Los tramos con colección son enlaces normales a su página (no llevan data-sl-tramo).
   Sin JS, los tramos sin colección son enlaces a #regalos y se ve la grilla completa. */
(() => {
  const root = document.querySelector('[data-sl-campana]');
  if (!root) return;
  // En celular la fila de tramos se desliza: el de la página actual queda centrado a la vista.
  const actual = root.querySelector('.sl-cr__pildora--tramo[aria-current="page"]');
  if (actual && actual.parentElement.scrollWidth > actual.parentElement.clientWidth) {
    const fila = actual.parentElement;
    const delta = actual.getBoundingClientRect().left - fila.getBoundingClientRect().left;
    fila.scrollLeft += delta - (fila.clientWidth - actual.offsetWidth) / 2;
  }
  const grilla = root.querySelector('#regalos') || root;
  const items = [...root.querySelectorAll('[data-sl-precio]')];
  const tramos = [...root.querySelectorAll('[data-sl-tramo]')];
  const pieles = [...root.querySelectorAll('[data-sl-piel-btn]')];
  const estado = root.querySelector('[data-sl-estado]');
  const estadoTexto = root.querySelector('[data-sl-estado-texto]');
  const vacio = root.querySelector('[data-sl-vacio]');
  const tConteo = root.dataset.tConteo || '[n]';
  const suave = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let tramo = null;
  let piel = '';

  const aplicar = () => {
    let n = 0;
    items.forEach((li) => {
      const precio = Number(li.dataset.slPrecio);
      const enTramo = !tramo || (precio > tramo.min && (!tramo.max || precio <= tramo.max));
      const enPiel = !piel || (li.dataset.slPiel || '').includes(`|${piel}|`);
      li.hidden = !(enTramo && enPiel);
      if (!li.hidden) n += 1;
    });
    tramos.forEach((t) => t.setAttribute('aria-current', tramo && tramo.el === t ? 'true' : 'false'));
    pieles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.slPielBtn === piel)));
    const partes = [];
    if (tramo) partes.push(tramo.el.dataset.titulo);
    if (piel) {
      const boton = pieles.find((b) => b.dataset.slPielBtn === piel);
      if (boton) partes.push(boton.textContent.trim());
    }
    if (estado && estadoTexto) {
      estado.hidden = partes.length === 0;
      estadoTexto.textContent = partes.concat(tConteo.replace('[n]', n)).join(' · ');
    }
    if (vacio) vacio.hidden = n > 0;
  };

  tramos.forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      tramo = tramo && tramo.el === el ? null : { el, min: Number(el.dataset.min), max: Number(el.dataset.max) };
      aplicar();
      grilla.scrollIntoView({ behavior: suave, block: 'start' });
    });
  });
  pieles.forEach((b) => {
    b.addEventListener('click', () => {
      piel = b.dataset.slPielBtn;
      aplicar();
    });
  });
  const limpiar = root.querySelector('[data-sl-limpiar]');
  if (limpiar) {
    limpiar.addEventListener('click', () => {
      tramo = null;
      piel = '';
      aplicar();
    });
  }
})();
