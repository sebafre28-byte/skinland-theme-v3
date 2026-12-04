/* Favoritos de la home: flechas del carrusel (el deslizar táctil es nativo) */
document.querySelectorAll('.sl-fav').forEach(function (sec) {
  var pista = sec.querySelector('[data-sl-fav-pista]');
  if (!pista) return;
  sec.querySelectorAll('.sl-fav__flecha').forEach(function (b) {
    b.addEventListener('click', function () {
      var item = pista.querySelector('.sl-fav__item');
      if (!item) return;
      pista.scrollBy({ left: (item.offsetWidth + 14) * parseInt(b.getAttribute('data-dir'), 10) });
    });
  });
});
