/* sl-articulo: la barra fija aparece después de la imagen principal y se esconde
   cuando la caja del producto está en pantalla. */
(function () {
  var barra = document.querySelector('[data-sl-art-barra]');
  var caja = document.querySelector('[data-sl-art-reco]');
  if (!barra || !caja || !('IntersectionObserver' in window)) return;
  var cajaVisible = false;
  var pasoInicio = false;
  var inicio = document.querySelector('.sl-art__imagen') || document.querySelector('.sl-art__titulo');

  function pintar() { barra.hidden = !pasoInicio || cajaVisible; }

  new IntersectionObserver(function (e) {
    cajaVisible = e[0].isIntersecting || e[0].boundingClientRect.top < 0;
    pintar();
  }).observe(caja);

  new IntersectionObserver(function (e) {
    pasoInicio = !e[0].isIntersecting && e[0].boundingClientRect.top < 0;
    pintar();
  }).observe(inicio);
})();
