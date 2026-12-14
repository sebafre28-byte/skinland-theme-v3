/* sl-pack · selector "1 unidad / Pack x2 / Pack x3 / Kit".
   Cambia la cantidad (pack) o la variante (kit) del <product-form> nativo, sin fetch propio, y actualiza los textos
   de los botones y de la barra de envío gratis que ya vienen dibujados en el HTML (atributos data-*).
   Sin JS el formulario queda en 1 unidad del producto. */
(function () {
  var raiz = document.querySelector('[data-sl-pack]');
  if (!raiz) return;
  var form = document.getElementById(raiz.dataset.form);
  var cantidad = form && form.querySelector('input[name="quantity"]');
  var idInput = form && form.querySelector('[name="id"]');
  if (!cantidad || !idInput) return;
  var idOriginal = idInput.value;
  var botones = raiz.querySelectorAll('[data-sl-pack-op]');
  var packOk = raiz.dataset.packOk === 'true';
  var pack3Ok = raiz.dataset.pack3Ok === 'true';
  var kitId = raiz.dataset.kitVariante;

  function fijar(op) {
    if (op === '3' && !pack3Ok) op = '2';
    if (op === '2' && !packOk) op = '1';
    if (op === 'kit' && !kitId) op = '1';
    var esKit = op === 'kit';
    idInput.value = esKit ? kitId : idOriginal;
    cantidad.value = esKit ? '1' : op;
    raiz.dataset.sel = op;
    raiz.querySelectorAll('[data-sl-pack-msg]').forEach(function (el) { el.hidden = el.dataset.slPackMsg !== op; });
    botones.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.slPackOp === op ? 'true' : 'false'); });
    document.querySelectorAll('[data-sl-pack-texto], [data-sl-opc]').forEach(function (el) {
      var t;
      if (esKit) t = el.dataset.slOpc === 'precio' ? raiz.dataset.kitPrecio : el.dataset.slOpc === 'boton' ? raiz.dataset.kitBoton : null;
      else t = el.dataset['texto' + op];
      if (t) el.textContent = t;
    });
    raiz.querySelectorAll('[data-sl-kit-lista]').forEach(function (el) { el.hidden = !esKit; });
    document.querySelectorAll('[data-sl-pack-envio]').forEach(function (el) {
      el.hidden = esKit || el.dataset.slPackEnvio !== (op === '3' ? '2' : op);
    });
  }

  // Foto grande: al elegir Lleva 2 o 3, la primera foto de la galería pasa a la de custom.foto_x2 / foto_x3
  // (atributos data-sl-foto-2/3 que dibuja el hero). Con Lleva 1 o sin esa foto vuelve la original.
  var fotoGal = document.querySelector('[data-sl-galeria] img[data-sl-foto-2], [data-sl-galeria] img[data-sl-foto-3]');
  if (fotoGal) {
    fotoGal.dataset.slFoto1 = fotoGal.getAttribute('src');
    fotoGal.dataset.slFoto1Set = fotoGal.getAttribute('srcset') || '';
  }
  function fotoPack(op) {
    if (!fotoGal) return;
    var n = op === '2' || op === '3' ? op : '1';
    var src = (n !== '1' && fotoGal.getAttribute('data-sl-foto-' + n)) || fotoGal.dataset.slFoto1;
    var set = (n !== '1' && fotoGal.getAttribute('data-sl-foto-' + n + '-set')) || fotoGal.dataset.slFoto1Set;
    if (fotoGal.getAttribute('src') === src) return;
    fotoGal.removeAttribute('loading');
    fotoGal.setAttribute('srcset', set);
    fotoGal.setAttribute('src', src);
    var item = fotoGal.closest('[data-sl-item]');
    var pista = fotoGal.closest('[data-sl-pista]');
    if (item && pista) pista.scrollTo({ left: item.offsetLeft - pista.querySelector('[data-sl-item]').offsetLeft, behavior: 'smooth' });
  }

  botones.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      fijar(b.dataset.slPackOp);
      fotoPack(raiz.dataset.sel);
    });
  });

  var url = new URLSearchParams(window.location.search).get('pack');
  var d = raiz.dataset.default;
  var inicial = url === '1' || url === '2' || url === '3' || url === 'kit' ? url : d === '1' || d === 'kit' ? d : '2';
  fijar(inicial);
})();
