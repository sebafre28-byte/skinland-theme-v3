/* sl-entrega · promesa de entrega calculada en hora de Chile (America/Santiago), solo días hábiles
   (lunes a viernes, sin los feriados de los ajustes). Antes de la hora de corte un día hábil despacha ese día;
   después, el siguiente día hábil. Despacho = base + preparación; Santiago y regiones = despacho + sus plazos. */
(function () {
  if (customElements.get('sl-entrega')) return;

  var SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  function ahoraEnChile() {
    var p = {};
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { dia: new Date(Date.UTC(+p.year, +p.month - 1, +p.day)), minutos: (+p.hour) * 60 + (+p.minute) };
  }

  function clave(d) { return d.toISOString().slice(0, 10); }
  function corta(d) { return SEMANA[d.getUTCDay()] + ' ' + d.getUTCDate(); }
  function conMes(d) { return corta(d) + ' ' + MESES[d.getUTCMonth()]; }
  function mas(d, n) { var x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; }
  function igual(a, b) { return a.getTime() === b.getTime(); }

  function rango(a, b) {
    if (igual(a, b)) return conMes(a);
    if (a.getUTCMonth() === b.getUTCMonth()) return corta(a) + ' – ' + corta(b) + ' ' + MESES[b.getUTCMonth()];
    return conMes(a) + ' – ' + conMes(b);
  }

  class SlEntrega extends HTMLElement {
    connectedCallback() {
      var ds = this.dataset;
      var n = function (v) { var x = parseInt(v, 10); return x > 0 ? x : 0; };
      var pMin = n(ds.prepMin), pMax = Math.max(n(ds.prepMax), pMin);
      var eMin = n(ds.entregaMin), eMax = Math.max(n(ds.entregaMax), eMin);
      var rMin = n(ds.regMin), rMax = Math.max(n(ds.regMax), rMin);
      if (!(eMax > 0)) return;

      var feriados = {};
      (ds.feriados || '').replace(/\d{4}-\d{2}-\d{2}/g, function (f) { feriados[f] = true; return f; });
      function habil(d) { var w = d.getUTCDay(); return w !== 0 && w !== 6 && !feriados[clave(d)]; }
      function siguienteHabil(d) { var x = mas(d, 1); while (!habil(x)) x = mas(x, 1); return x; }
      function sumar(d, k) { var x = d; while (k > 0) { x = siguienteHabil(x); k--; } return x; }

      var corte = /^(\d{1,2}):(\d{2})$/.exec((ds.corte || '').trim());
      var corteMin = corte ? (+corte[1]) * 60 + (+corte[2]) : 0;
      var ahora = ahoraEnChile();
      var hoy = ahora.dia;
      var base = (habil(hoy) && corte && ahora.minutos < corteMin) ? hoy : siguienteHabil(hoy);

      var despMin = sumar(base, pMin), despMax = sumar(base, pMax);
      var rm1 = sumar(despMin, eMin), rm2 = sumar(despMax, eMax);
      var re1 = sumar(despMin, rMin), re2 = sumar(despMax, rMax);

      var titulo;
      if (igual(despMin, hoy)) titulo = (ds.tHoy || '').replace('[hora]', corte ? corte[1].padStart(2, '0') + ':' + corte[2] : '');
      else if (igual(despMin, mas(hoy, 1))) titulo = ds.tManana || '';
      else titulo = (ds.tFecha || '').replace('[dia]', conMes(despMin));
      var t = this.querySelector('[data-sl-titulo]');
      if (t) { t.textContent = titulo; t.hidden = !titulo; }

      function linea(el, dos, uno, a, b) {
        if (!el) return;
        var txt = igual(a, b) ? (uno || '').replace('[dia]', conMes(a)) : (dos || '').replace('[dia1]', conMes(a)).replace('[dia2]', conMes(b));
        el.textContent = txt;
        el.hidden = !txt;
      }
      linea(this.querySelector('[data-sl-linea="rm"]'), ds.tRm, ds.tRmUno, rm1, rm2);
      if (rMax > 0) linea(this.querySelector('[data-sl-linea="reg"]'), ds.tReg, ds.tRegUno, re1, re2);

      var fin = rMax > 0 && re2 > rm2 ? re2 : rm2;
      var fechas = { compra: conMes(hoy), despacho: rango(despMin, despMax), entrega: rango(rm1, fin) };
      Object.keys(fechas).forEach(function (k) {
        var el = this.querySelector('[data-sl-fecha="' + k + '"]');
        if (el) el.textContent = fechas[k];
      }, this);
      this.hidden = false;
    }
  }

  customElements.define('sl-entrega', SlEntrega);
})();
