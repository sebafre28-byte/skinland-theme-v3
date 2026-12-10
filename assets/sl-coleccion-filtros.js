/* Filtros Skinland para colecciones: tipo de piel, problema, tipo de producto, marca y precio, más orden.
   Lee los data-* de cada tarjeta, arma las opciones con su cantidad y oculta las tarjetas que no cumplen.
   Entre grupos se exige todo (Y); dentro de un grupo basta uno (O).
   La selección vive en la URL (?piel=Sensible&tipo=Crema&orden=precio-asc) para poder enlazarla. */
(function () {
  var raiz = document.querySelector('[data-sl-filtros]');
  var lista = document.getElementById('product-grid');
  if (!raiz || !lista) return;
  var d = raiz.dataset;
  var rangos = (d.rangos || '').split(',').map(function (par) {
    var kv = par.split('=');
    var lim = (kv[0] || '').split('-');
    return { nombre: (kv[1] || '').trim(), min: parseInt(lim[0], 10) || 0, max: parseInt(lim[1], 10) || Infinity };
  }).filter(function (r) { return r.nombre; });
  var grupos = [
    { clave: 'piel', url: 'piel', titulo: d.tPiel },
    { clave: 'necesidad', url: 'problema', titulo: d.tNecesidad },
    { clave: 'categoria', url: 'tipo', titulo: d.tCategoria },
    { clave: 'precio', url: 'precio', titulo: d.tPrecio, orden: rangos.map(function (r) { return r.nombre; }) },
    { clave: 'marca', url: 'marca', titulo: d.tMarca }
  ];
  var $ = function (s) { return raiz.querySelector(s); };
  var cont = $('[data-sl-grupos]'), activos = $('[data-sl-activos]'), badge = $('[data-sl-badge]');
  var conteo = document.querySelector('[data-sl-conteo]'), ver = $('[data-sl-ver]'), orden = $('[data-sl-orden]');
  var panel = $('[data-sl-panel]'), fondo = $('.sl-fx__fondo'), abrir = $('[data-sl-abrir]');
  var vacio = document.querySelector('[data-sl-vacio]');
  var cards = Array.prototype.slice.call(lista.querySelectorAll('[data-sl-tarjeta]'));
  var sel = {};

  function valores(t, g) {
    if (g.clave === 'precio') {
      var p = parseInt(t.dataset.precio, 10) || 0;
      return rangos.filter(function (r) { return p >= r.min && p < r.max; }).map(function (r) { return r.nombre; });
    }
    var v = t.dataset[g.clave] || '';
    return (g.clave === 'marca' ? [v] : v.split('|')).map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function cumple(t, saltar) {
    return grupos.every(function (g) {
      if (g === saltar || !sel[g.clave].length) return true;
      var tiene = valores(t, g);
      return sel[g.clave].some(function (v) { return tiene.indexOf(v) > -1; });
    });
  }

  // Estado inicial desde la URL.
  var q = new URLSearchParams(location.search);
  // Acepta nombres (?tipo=Crema) o etiquetas (?tipo=categoria-crema), que se traducen con el mapa de ajustes.
  function mapa(texto) {
    var m = {};
    (texto || '').split(',').forEach(function (par) { var kv = par.split('='); if (kv[1]) m[kv[0].trim()] = kv[1].trim(); });
    return m;
  }
  var mapas = { piel: mapa(d.mapaPiel), necesidad: mapa(d.mapaNecesidad), categoria: mapa(d.mapaCategoria) };
  grupos.forEach(function (g) {
    var m = mapas[g.clave] || {};
    sel[g.clave] = (q.get(g.url) || '').split(',').map(function (x) { x = x.trim(); return m[x] || x; })
      .filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  });
  if (q.get('orden')) orden.value = q.get('orden');

  // Opciones de cada grupo (todas las que existen en la página), con su cantidad actualizada en pintar().
  grupos.forEach(function (g) {
    var cuenta = {};
    cards.forEach(function (t) { valores(t, g).forEach(function (v) { cuenta[v] = (cuenta[v] || 0) + 1; }); });
    g.opciones = Object.keys(cuenta).sort(function (a, b) {
      if (g.orden) return g.orden.indexOf(a) - g.orden.indexOf(b);
      if (g.clave === 'marca') return a.localeCompare(b);
      return cuenta[b] - cuenta[a] || a.localeCompare(b);
    });
    if (g.opciones.length < 2) { g.opciones = []; sel[g.clave] = []; return; }
    var caja = document.createElement('details');
    caja.className = 'sl-fx__grupo';
    caja.open = true;
    var s = document.createElement('summary');
    s.textContent = g.titulo;
    var fila = document.createElement('div');
    fila.className = 'sl-fx__opciones';
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', g.titulo);
    g.botones = g.opciones.map(function (v) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sl-fx__op';
      b.dataset.grupo = g.clave;
      b.dataset.valor = v;
      b.innerHTML = '<span></span><small></small>';
      b.firstChild.textContent = v;
      fila.appendChild(b);
      return b;
    });
    caja.appendChild(s);
    caja.appendChild(fila);
    cont.appendChild(caja);
  });

  function ordenar() {
    var o = orden.value;
    var arr = cards.slice().sort(function (a, b) {
      if (o === 'precio-asc') return a.dataset.precio - b.dataset.precio;
      if (o === 'precio-desc') return b.dataset.precio - a.dataset.precio;
      if (o === 'nombre') return a.dataset.nombre.localeCompare(b.dataset.nombre, 'es');
      return a.dataset.i - b.dataset.i;
    });
    arr.forEach(function (t) { lista.appendChild(t); });
  }

  function pintar() {
    var visibles = 0, total = 0;
    cards.forEach(function (t) { var ok = cumple(t); t.hidden = !ok; if (ok) visibles++; });
    grupos.forEach(function (g) {
      (g.botones || []).forEach(function (b) {
        var v = b.dataset.valor, n = 0;
        cards.forEach(function (t) { if (cumple(t, g) && valores(t, g).indexOf(v) > -1) n++; });
        var on = sel[g.clave].indexOf(v) > -1;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.lastChild.textContent = n;
        b.disabled = !n && !on;
      });
      total += sel[g.clave].length;
    });
    if (conteo) conteo.textContent = (d.tConteo || '').replace('[n]', visibles);
    ver.textContent = (d.tVer || '').replace('[n]', visibles);
    badge.textContent = total;
    badge.hidden = !total;
    if (vacio) vacio.hidden = visibles > 0;
    activos.textContent = '';
    grupos.forEach(function (g) {
      sel[g.clave].forEach(function (v) {
        var c = document.createElement('button');
        c.type = 'button';
        c.className = 'sl-fx__activo';
        c.dataset.grupo = g.clave;
        c.dataset.valor = v;
        c.setAttribute('aria-label', g.titulo + ': ' + v + ' ×');
        c.textContent = v + ' ×';
        activos.appendChild(c);
      });
    });
    activos.hidden = !total;
    // URL compartible, sin recargar.
    var u = new URL(location.href);
    grupos.forEach(function (g) { if (sel[g.clave].length) u.searchParams.set(g.url, sel[g.clave].join(',')); else u.searchParams.delete(g.url); });
    if (orden.value) u.searchParams.set('orden', orden.value); else u.searchParams.delete('orden');
    history.replaceState(history.state, '', u);
  }

  function alternar(g, v) {
    var a = sel[g], i = a.indexOf(v);
    if (i > -1) a.splice(i, 1); else a.push(v);
    pintar();
  }
  function limpiar() { grupos.forEach(function (g) { sel[g.clave] = []; }); pintar(); }

  var movil = window.matchMedia('(max-width: 989px)');
  function abierto(si) {
    raiz.classList.toggle('sl-fx--abierto', si);
    fondo.hidden = !si;
    abrir.setAttribute('aria-expanded', si ? 'true' : 'false');
    document.documentElement.classList.toggle('sl-fx-bloqueo', si);
    if (si) panel.querySelector('button').focus(); else abrir.focus();
  }
  abrir.addEventListener('click', function () {
    if (movil.matches) abierto(true);
    else panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  raiz.addEventListener('click', function (e) {
    var op = e.target.closest('.sl-fx__op, .sl-fx__activo');
    if (op) return alternar(op.dataset.grupo, op.dataset.valor);
    if (e.target.closest('[data-sl-limpiar]')) return limpiar();
    if (e.target.closest('[data-sl-cerrar]')) abierto(false);
  });
  if (vacio) vacio.addEventListener('click', function (e) { if (e.target.closest('[data-sl-limpiar]')) limpiar(); });
  raiz.addEventListener('keydown', function (e) { if (e.key === 'Escape' && raiz.classList.contains('sl-fx--abierto')) abierto(false); });
  orden.addEventListener('change', function () { ordenar(); pintar(); });

  raiz.hidden = false;
  if (!cont.children.length) { raiz.classList.add('sl-fx--sin-grupos'); raiz.parentNode.classList.remove('sl-coleccion__cuerpo'); }
  ordenar();
  pintar();
})();
