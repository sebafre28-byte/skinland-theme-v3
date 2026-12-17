/* Celebración breve al cumplir una meta del carrito (envío gratis o regalo).
   Compara el estado de la franja [data-sl-metas] ("envío regalo": 1 cumplido, 0 falta) con el último visto
   en esta pestaña. Si una meta pasa de 0 a 1, lanza confeti sobre la franja. Sin librerías; no bloquea clics. */
(() => {
  if (window.slCelebra) return;
  window.slCelebra = true;

  const CLAVE = 'slMetas';
  const COLORES = ['--sl-lima', '--sl-menta', '--sl-durazno', '--sl-lila', '--sl-celeste', '--sl-rosa', '--sl-amarillo'];
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ultimo = null;

  const leer = () => { try { return sessionStorage.getItem(CLAVE); } catch (e) { return null; } };
  const guardar = (v) => { try { sessionStorage.setItem(CLAVE, v); } catch (e) { /* sin almacenamiento */ } };

  const confeti = (franja) => {
    const caja = franja.getBoundingClientRect();
    if (!caja.width) return;
    const capa = document.createElement('div');
    capa.className = 'sl-confeti';
    capa.setAttribute('aria-hidden', 'true');
    const alto = Math.max(200, window.innerHeight - caja.top);
    capa.style.cssText = `left:${caja.left}px;top:${caja.top}px;width:${caja.width}px;height:${alto}px`;
    const estilo = getComputedStyle(document.documentElement);
    for (let i = 0; i < 80; i++) {
      const p = document.createElement('i');
      const color = estilo.getPropertyValue(COLORES[i % COLORES.length]).trim() || '#dcf56c';
      p.style.cssText = `left:${Math.random() * 100}%;background:${color};` +
        `--x:${Math.round((Math.random() - 0.5) * 140)}px;--y:${Math.round(alto * (0.6 + Math.random() * 0.4))}px;` +
        `--r:${Math.round((Math.random() - 0.5) * 1440)}deg;--d:${(2.4 + Math.random() * 1.4).toFixed(2)}s;` +
        `animation-delay:${Math.round(Math.random() * 900)}ms;${i % 3 ? '' : 'width:6px;height:6px;border-radius:50%;'}`;
      capa.appendChild(p);
    }
    document.body.appendChild(capa);
    setTimeout(() => capa.remove(), 5200);
  };

  const revisar = () => {
    const franja = document.querySelector('[data-sl-metas]');
    if (!franja) {
      // Carrito vacío: nada cumplido todavía, así el primer producto que da envío gratis también celebra.
      if (document.querySelector('cart-drawer.is-empty, cart-drawer-items.is-empty')) ultimo = '0 0';
      return;
    }
    const ahora = franja.dataset.slMetas;
    if (ahora === ultimo) return;
    const antes = ultimo === null ? leer() : ultimo;
    ultimo = ahora;
    guardar(ahora);
    if (!antes || !franja.hasAttribute('data-sl-celebrar') || quieto.matches) return;
    const a = antes.split(' ');
    const b = ahora.split(' ');
    const gano = b.some((v, i) => v === '1' && a[i] === '0');
    if (!gano) return;
    lanzar(Date.now());
  };

  // Al agregar con el formulario de producto, Dawn pinta el carrito dos veces (respuesta del agregar y
  // recarga del carrito), y el lateral entra con animación. Por eso se busca la franja vigente en cada
  // cuadro y se lanza cuando está visible y quieta (máx. 2,5 s).
  let previa = '';
  const lanzar = (inicio) => {
    const franja = document.querySelector('[data-sl-metas]');
    const caja = franja && franja.getBoundingClientRect();
    const visible = caja && caja.width && caja.left >= -1 && caja.right <= window.innerWidth + 1;
    const pos = visible ? `${Math.round(caja.left)} ${Math.round(caja.top)}` : '';
    if (!visible || pos !== previa) {
      previa = pos;
      if (Date.now() - inicio < 2500) requestAnimationFrame(() => lanzar(inicio));
      return;
    }
    previa = '';
    franja.classList.add('sl-cart__metas--fiesta');
    confeti(franja);
  };

  let pendiente = 0;
  // Se agrupa sin reiniciar la espera, para que una app que mueve el DOM seguido no la posponga siempre.
  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = setTimeout(() => { pendiente = 0; revisar(); }, 60);
  }).observe(document.body, { childList: true, subtree: true });
  revisar();
})();
