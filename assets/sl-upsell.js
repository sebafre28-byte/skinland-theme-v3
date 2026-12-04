/* Upsell del sérum en la ficha: al marcar la casilla, el envío nativo del formulario de compra
   (product-form de Dawn) lleva el kit y el sérum juntos en una sola petición. No hay fetch propio. */
document.addEventListener('formdata', function (e) {
  var form = e.target;
  if (!form || !form.id) return;
  var casilla = document.querySelector('[data-sl-upsell-check][data-form="' + form.id + '"]');
  if (!casilla || !casilla.checked) return;
  var datos = e.formData;
  var kit = datos.get('id');
  if (!kit) return;
  var cantidad = datos.get('quantity') || '1';
  datos.delete('id');
  datos.delete('quantity');
  datos.append('items[0][id]', kit);
  datos.append('items[0][quantity]', cantidad);
  datos.append('items[1][id]', casilla.getAttribute('data-variant'));
  datos.append('items[1][quantity]', '1');
});
