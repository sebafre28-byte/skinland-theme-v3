/* Test de piel v2 · motor por reglas (sin puntajes). Función pura: recibe el perfil y el catálogo, devuelve el plan y por qué.
   Lo usa assets/sl-quiz-v2.js; no toca el DOM. Reglas, en orden:
   1. Seguridad: con embarazo o lactancia, fuera lo marcado (etiqueta precaucion-embarazo o lista del ajuste), en el producto o en sus componentes.
      Si la piel reacciona casi siempre, fuera la intensidad alta. La intensidad de un kit o rutina es la más alta de sus componentes.
   2. Línea de piel: reacciona casi siempre o su prioridad es calmar → línea sensible; si no, la de su piel.
   3. Prioridad: si tiene kit (ajuste "Prioridades que llevan a kit") y el kit es apto para su piel y seguro → kit. Si no → rutina de su línea.
   4. Pasos: 3 o 4 según el tiempo; en kits, 4 = se ofrece su sérum (custom.upsell_serum).
   5. Súmale (máximo 1): el complemento que cubre la prioridad si el plan no la cubre; si no, el sérum del kit (4 pasos) o la 2.ª prioridad. */
(function (w) {
  var NIVEL = { 'intensidad-suave': 1, 'intensidad-baja': 1, 'intensidad-media': 2, 'intensidad-alta': 3 };

  function lista(t) { return String(t || '').toLowerCase().split(',').map(function (s) { return s.trim(); }).filter(Boolean); }
  function tags(p) { if (!p) return []; if (!p._t) p._t = lista(p.tags); return p._t; }
  function tiene(p, t) { return !!t && tags(p).indexOf(t) !== -1; }
  function orden(a, b) { return (a.orden || 0) - (b.orden || 0); }

  /* "valor | col2 | col3" por línea → { valor: [col2, col3, …] } */
  function tabla(txt) {
    var o = {};
    String(txt || '').split(/\r?\n/).forEach(function (l) {
      var c = l.split('|').map(function (s) { return s.trim(); });
      if (c[0] && c[1]) o[c[0].toLowerCase()] = c.slice(1);
    });
    return o;
  }

  function intensidad(p) {
    var fuentes = (p.comps && p.comps.length) ? p.comps : [p], m = 0;
    fuentes.forEach(function (c) { tags(c).forEach(function (t) { if (NIVEL[t] > m) m = NIVEL[t]; }); });
    return m;
  }
  function conPrecaucion(p, ids) {
    var todos = [p].concat(p.comps || []);
    return todos.some(function (c) { return tiene(c, 'precaucion-embarazo') || ids.indexOf(Number(c.id)) !== -1; });
  }
  /* Apto: el kit o rutina tiene la etiqueta de piel, o todos sus componentes la tienen */
  function apto(p, t) {
    if (tiene(p, t)) return true;
    return !!(p.comps && p.comps.length) && p.comps.every(function (c) { return tiene(c, t); });
  }

  function recomendar(perfil, cat, cfg) {
    var prods = cat.products || [], comps = cat.complementos || [], ids = (cat.precaucion || []).map(Number);
    var LIN = tabla(cfg.lineas), KIT = tabla(cfg.kits);
    var reac = perfil.reactividad || '', muy = reac === 'sensibilidad-muy-reactiva', algo = reac === 'sensibilidad-reactiva' || muy;
    var n1 = perfil.necesidades[0] || '', n2 = perfil.necesidades[1] || '';
    var pasos = Number(perfil.pasos) === 4 ? 4 : 3;
    var traza = [];

    /* 2. Línea */
    var claveLinea = (muy || n1 === 'objetivo-calmar') && LIN['tipo-piel-sensible'] ? 'tipo-piel-sensible' : perfil.piel;
    var lin = LIN[claveLinea] || LIN[perfil.piel] || [];
    var lineaTag = lin[0] || '', aptoTag = lin[1] || perfil.piel, lineaNombre = lin[2] || '';
    traza.push('línea: ' + claveLinea + ' → ' + lineaTag + ' (apto: ' + aptoTag + ')');

    /* 1. Seguridad */
    function seguro(p, comoSuma) {
      if (perfil.embarazo && conPrecaucion(p, ids)) return false;
      if (intensidad(p) === 3 && (muy || (comoSuma && algo))) return false;
      return true;
    }
    function rutina(n) {
      return prods.filter(function (p) { return p.quiz_tipo === 'rutina' && tiene(p, lineaTag) && Number(p.routine_steps) === n && seguro(p); }).sort(orden)[0] || null;
    }

    /* 3. Prioridad */
    var plan = null, kitBloqueo = '', kitTag = (KIT[n1] || [])[0] || '';
    if (kitTag) {
      var kit = prods.filter(function (p) { return p.quiz_tipo === 'kit' && tiene(p, kitTag); }).sort(orden)[0];
      if (!kit) kitBloqueo = 'sin-kit';
      else if (!apto(kit, aptoTag)) kitBloqueo = 'piel';
      else if (perfil.embarazo && conPrecaucion(kit, ids)) kitBloqueo = 'embarazo';
      else if (!seguro(kit)) kitBloqueo = 'intensidad';
      else plan = kit;
      traza.push('kit para ' + n1 + ': ' + (kit ? kit.title : 'ninguno disponible') + (kitBloqueo ? ' → no (' + kitBloqueo + ')' : ' → sí'));
    }
    /* 4. Pasos */
    var otro = pasos === 4 ? 3 : 4, pasosFallback = false;
    if (!plan) { plan = rutina(pasos); if (!plan) { plan = rutina(otro); pasosFallback = !!plan; } }
    if (!plan) { traza.push('sin rutina disponible en la línea'); return { plan: null, traza: traza, lineaNombre: lineaNombre }; }
    traza.push('plan: ' + plan.title);

    function cubre(p, obj) { return !!obj && tiene(p, obj); }
    var dentro = [Number(plan.id)].concat((plan.comps || []).map(function (c) { return Number(c.id); }));
    function sumable(c) { return c && c.available !== false && c.single !== false && dentro.indexOf(Number(c.id)) === -1 && seguro(c, true); }
    function refuerzo(obj) {
      var pref = perfil.granitos === 'granitos-brotes' ? 'paso-serum' : 'paso-tratamiento-local';
      return comps.filter(function (c) { return tiene(c, obj) && sumable(c); }).sort(function (a, b) {
        var pa = tiene(a, aptoTag) ? 0 : 1, pb = tiene(b, aptoTag) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        if (obj === 'objetivo-antiacne') { var ca = tiene(a, pref) ? 0 : 1, cb = tiene(b, pref) ? 0 : 1; if (ca !== cb) return ca - cb; }
        return orden(a, b);
      })[0] || null;
    }

    /* 5. Súmale */
    var suma = null, sumaMotivo = '';
    if (n1 && !cubre(plan, n1)) { suma = refuerzo(n1); if (suma) sumaMotivo = 'prioridad'; }
    else if (plan.quiz_tipo === 'kit' && pasos === 4 && sumable(plan.upsell)) { suma = plan.upsell; sumaMotivo = 'tiempo'; }
    else if (n2 && !cubre(plan, n2)) { suma = refuerzo(n2); if (suma) sumaMotivo = 'segunda'; }
    if (suma) traza.push('súmale (' + sumaMotivo + '): ' + suma.title);

    /* Alternativa: si es kit, la rutina de su línea; si es rutina, el otro tamaño */
    var alt = plan.quiz_tipo === 'kit' ? (rutina(pasos) || rutina(otro)) : rutina(plan.routine_steps == 4 ? 3 : 4);
    if (alt && alt.id === plan.id) alt = null;

    var int = intensidad(plan);
    return {
      plan: plan, suma: suma, sumaMotivo: sumaMotivo, alternativa: alt,
      claveLinea: claveLinea, lineaNombre: lineaNombre, lineaSensible: claveLinea === 'tipo-piel-sensible' && claveLinea !== perfil.piel,
      kitBloqueo: kitBloqueo, pasos: pasos, pasosFallback: pasosFallback,
      cubrePrioridad: !n1 || cubre(plan, n1) || (!!suma && tiene(suma, n1)),
      cubreSegunda: !n2 || cubre(plan, n2) || (!!suma && tiene(suma, n2)),
      planCubreN1: cubre(plan, n1),
      aptoPiel: apto(plan, aptoTag), suave: int > 0 && int <= 1, intensidad: int,
      traza: traza
    };
  }

  w.SLQuiz2Motor = { recomendar: recomendar, tabla: tabla, intensidad: intensidad, lista: lista };
})(typeof window !== 'undefined' ? window : globalThis);
