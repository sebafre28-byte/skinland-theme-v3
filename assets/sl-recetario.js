/* sl-recetario: los chips cambian la rutina que se ve. */
(function () {
  document.querySelectorAll('[data-sl-receta]').forEach(function (raiz) {
    var chips = raiz.querySelectorAll('[data-sl-receta-chip]');
    var cards = raiz.querySelectorAll('[data-sl-receta-card]');
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var i = Number(chip.getAttribute('data-sl-receta-chip'));
        chips.forEach(function (c, n) { c.setAttribute('aria-selected', n === i ? 'true' : 'false'); });
        cards.forEach(function (c, n) { c.hidden = n !== i; });
      });
    });
  });
})();
