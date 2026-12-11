/* Página /cart · Skinland V3.
   En /cart no hay carrito lateral, así que el product-form nativo recarga /cart después de agregar.
   "Subir al kit": se guarda qué línea reemplaza el kit y, al volver a /cart, se quita con el
   mismo método de Dawn que usa el botón Quitar (CartItems.updateQuantity). */
(() => {
  const CLAVE = 'sl-carrito-reemplazo';
  const guardar = (v) => { try { sessionStorage.setItem(CLAVE, v); } catch (e) {} };
  const leer = () => { try { const v = sessionStorage.getItem(CLAVE); sessionStorage.removeItem(CLAVE); return v; } catch (e) { return null; } };

  document.addEventListener('submit', (e) => {
    if (!e.target.querySelector?.('[data-sl-upgrade]')) return;
    const tarjeta = e.target.closest('[data-sl-reemplaza]');
    if (tarjeta) guardar(tarjeta.dataset.slReemplaza);
  }, true);

  const quitar = () => {
    const variantId = leer();
    const items = document.getElementById('main-cart-items');
    if (!variantId || !items || typeof items.updateQuantity !== 'function') return;
    const input = items.querySelector(`input[data-quantity-variant-id="${variantId}"]`);
    if (!input) return;
    items.updateQuantity(input.dataset.index, 0, { currentTarget: null }, input.getAttribute('name'), variantId);
    const aviso = document.querySelector('#main-cart-footer [data-sl-aviso]');
    const texto = document.querySelector('[data-sl-texto-cambio]')?.dataset.slTextoCambio;
    if (aviso && texto) { aviso.textContent = texto; aviso.hidden = false; }
  };

  if (customElements.get('cart-items')) quitar();
  else customElements.whenDefined('cart-items').then(quitar);
})();
