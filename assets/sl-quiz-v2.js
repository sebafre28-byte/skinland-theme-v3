/* Test de piel v2 · conversación con Aly (misma ventana de chat que sl-quiz.js) y resultado del motor por reglas (sl-quiz-v2-motor.js).
   Agrega al carro con el <product-form> nativo de Dawn. No envía a ninguna parte la respuesta de embarazo o lactancia. */
(function(){
  var ROOT=document.querySelector('[data-sl-quiz2]');
  if(!ROOT) return;
  var QID=ROOT.dataset.qid, NS=ROOT.dataset.ns, VERSION='v2';
  var DATA={}, NOMBRE='';
  var SIN_MOVIMIENTO=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var state={ answers:{}, hist:[], cur:0, multi:[] };

  function $id(id){ return document.getElementById(id); }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function T(k,def){ var u=DATA.ui||{}; return (u[k]!==undefined&&u[k]!=='')?u[k]:(def||''); }
  function conNombre(t){
    t=String(t==null?'':t).replace(/\{([^{}]*)\}/g,NOMBRE?'$1':''); if(NOMBRE) return t.replace(/\[nombre\]/g,esc(NOMBRE));
    t=t.replace(/\[nombre\]\s*,\s*/g,'').replace(/\s*,?\s*\[nombre\]/g,'').trim();
    return t.replace(/^([¡¿]?)(\p{Ll})/u,function(m,a,c){ return a+c.toUpperCase(); });
  }
  /* Primer nombre, solo letras, con mayúscula inicial */
  function limpiarNombre(v){
    v=(String(v||'').trim().split(/\s+/)[0]||'').replace(/[^\p{L}'’-]/gu,'').slice(0,20);
    if(v.length>1&&v===v.toUpperCase()) v=v.charAt(0)+v.slice(1).toLowerCase();
    return v?v.charAt(0).toUpperCase()+v.slice(1):'';
  }
  function minus(t){ t=String(t||''); return t.charAt(0).toLowerCase()+t.slice(1); }
  function unique(a){ return a.filter(function(x,i){ return a.indexOf(x)===i; }); }

  /* Dinero con el formato de la tienda */
  function dinero(cents){
    var fmt=(DATA.config||{}).money_format||'${{amount_no_decimals_with_comma_separator}}';
    function miles(n,sep){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,sep); }
    var v=Number(cents)/100, ent=Math.round(v);
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/,function(_,k){
      if(k==='amount_no_decimals') return miles(ent,',');
      if(k==='amount_no_decimals_with_comma_separator') return miles(ent,'.');
      if(k==='amount_with_comma_separator') return miles(Math.floor(v),'.')+','+(Number(cents)%100+'').padStart(2,'0');
      return miles(Math.floor(v),',')+'.'+(Number(cents)%100+'').padStart(2,'0');
    }).replace(/<[^>]+>/g,'');
  }

  /* ── Preguntas ── */
  function steps(){ return DATA.steps||[]; }
  function valoresPrevios(hasta){
    var v=[]; for(var j=0;j<hasta;j++){ (state.answers[steps()[j].id]||[]).forEach(function(x){ v.push(x); }); } return v;
  }
  /* "mostrar_si" acepta uno o varios valores separados por coma: basta con que haya elegido uno */
  function aplica(i){
    var s=steps()[i]; if(!s) return false; if(!s.mostrar_si) return true;
    var prev=valoresPrevios(i);
    return s.mostrar_si.split(',').some(function(v){ v=v.trim(); return !!v && prev.indexOf(v)!==-1; });
  }
  function siguiente(i){ for(var j=i+1;j<steps().length;j++){ if(aplica(j)) return j; } return -1; }
  function totalPasos(){ var n=0; for(var j=0;j<steps().length;j++){ if(aplica(j)) n++; } return n+1; }
  function porRol(rol){ var s=steps().filter(function(x){ return x.role===rol; })[0]; return s?(state.answers[s.id]||[]):[]; }
  function chipDe(rol,valor){ var s=steps().filter(function(x){ return x.role===rol; })[0]; if(!s||!valor) return ''; var c=(s.chips||{})[valor]; if(c) return c; var o=s.options.filter(function(x){ return x.value===valor; })[0]; return o?o.label:''; }

  function perfil(){
    var pasos=porRol('tiempo')[0]||'';
    return {
      piel:porRol('piel')[0]||'',
      necesidades:porRol('necesidades').slice(0,2),
      granitos:porRol('granitos')[0]||'',
      embarazo:(porRol('embarazo')[0]||'')==='embarazo-si',
      reactividad:porRol('reactividad')[0]||'',
      pasos:/4/.test(pasos)?4:3
    };
  }
  function recomendacion(){
    var c=DATA.config||{};
    return window.SLQuiz2Motor.recomendar(perfil(),{ products:DATA.products, complementos:DATA.complementos, precaucion:DATA.precaucion },{ lineas:c.lineas, kits:c.kits });
  }
  /* Respuestas que sí pueden salir de la página (nunca embarazo) */
  function respuestasPublicas(){
    var out=[]; steps().forEach(function(s){ if(s.role==='embarazo') return; (state.answers[s.id]||[]).forEach(function(v){ out.push(v); }); }); return unique(out);
  }

  /* ── Chat (mismo diseño que el test actual) ── */
  function chatNombre(){ return ROOT.dataset.chatNombre||'Aly'; }
  var AV_CARA='<ellipse class="av-cara" cx="50" cy="52" rx="23.5" ry="26"/>';
  var AV_RASGOS='<g class="av-ojos"><ellipse cx="40" cy="54" rx="3.3" ry="4.2"/><ellipse cx="60" cy="54" rx="3.3" ry="4.2"/><circle class="av-brilloojo" cx="41.3" cy="52.6" r="1.2"/><circle class="av-brilloojo" cx="61.3" cy="52.6" r="1.2"/></g><path class="av-pestana" d="M36.4 52.4l-2.2-1.6M63.6 52.4l2.2-1.6"/><path class="av-ceja" d="M34.5 46.5q5.5-3.2 11-1M54.5 45.5q5.5-2.2 11 1"/><ellipse class="av-rubor" cx="33.5" cy="61" rx="4.6" ry="2.6"/><ellipse class="av-rubor" cx="66.5" cy="61" rx="4.6" ry="2.6"/><path class="av-boca" d="M43.5 65q6.5 5.5 13 0"/>';
  var AV_CUERPO='<path class="av-ropa" d="M12 112c0-26 14-40 38-40s38 14 38 40z"/><path class="av-cuello" d="M42 64h16v13c-3 5-13 5-16 0z"/>';
  var AV_DESTELLOS='<g class="av-destellos"><path d="M10 16l1.5 3.4 3.4 1.5-3.4 1.5L10 26l-1.5-3.6L5 20.9l3.5-1.5z"/><path d="M91 54l1.2 2.7 2.7 1.2-2.7 1.2L91 62l-1.2-2.9-2.7-1.2 2.7-1.2z"/></g>';
  var AV_ATRAS='<circle class="av-pelo" cx="26" cy="22" r="11"/><circle class="av-pelo" cx="74" cy="22" r="11"/><circle class="av-lazo" cx="26" cy="22" r="3.4"/><circle class="av-lazo" cx="74" cy="22" r="3.4"/><ellipse class="av-pelo" cx="50" cy="46" rx="31" ry="33"/><path class="av-pelo" d="M27 40c-3.5 13 .5 28 7 38c-2.5-12-3-26-1-38z"/><path class="av-pelo" d="M73 40c3.5 13-.5 28-7 38c2.5-12 3-26 1-38z"/>';
  var AV_FRENTE='<path class="av-pelo" d="M24.5 50C23.5 31 35 19.5 50 19.5S76.5 31 75.5 50C73 41 67 36.5 59 36C55 40.5 45 40.5 41 36C33 36.5 27 41 24.5 50z"/><path class="av-mecha" d="M46 24c-.5 4-2.5 7-5.5 9.5M54 24c.5 4 2.5 7 5.5 9.5"/>';
  var AV_EXTRA='<path class="av-estrella" d="M71 35l1.7 3.5 3.9.5-2.8 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.8-2.7 3.9-.5z"/>';
  /* Mano que saluda: aparece y se mueve solo cuando llega el saludo (y nunca con movimiento reducido) */
  var AV_MANO='<g class="av-mano"><path class="av-ropa" d="M73 106l5-26c2-4 9-4 11 0l3 26z"/><rect class="av-cara" x="74.6" y="53" width="4.2" height="13" rx="2.1"/><rect class="av-cara" x="78.6" y="51" width="4.2" height="14" rx="2.1"/><rect class="av-cara" x="82.6" y="51.5" width="4.2" height="14" rx="2.1"/><rect class="av-cara" x="86.4" y="54" width="4" height="12" rx="2"/><ellipse class="av-cara" cx="73.5" cy="69" rx="2.4" ry="4.2" transform="rotate(-30 73.5 69)"/><ellipse class="av-cara" cx="82.5" cy="68" rx="8.2" ry="8"/></g>';
  function avatarHTML(tam){
    var foto=ROOT.dataset.chatFoto;
    if(foto) return '<span class="slqc-av slqc-av--'+tam+' slqc-av--foto" aria-hidden="true"><img src="'+esc(foto)+'" alt=""></span>';
    if(ROOT.dataset.chatAvatar==='letra') return '<span class="slqc-av slqc-av--'+tam+' slqc-av--letra" aria-hidden="true">'+esc(chatNombre().charAt(0))+'</span>';
    return '<span class="slqc-av slqc-av--'+tam+' slqc-av--v1" aria-hidden="true"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g class="av-cuerpo">'+AV_CUERPO+'<g class="av-cabeza">'+AV_ATRAS+AV_CARA+AV_FRENTE+AV_RASGOS+AV_EXTRA+'</g>'+AV_MANO+'</g>'+AV_DESTELLOS+'</svg></span>';
  }
  function saluda(r){
    var el=$id(r); if(!el||SIN_MOVIMIENTO) return;
    el.classList.remove('slqc--saluda'); void el.offsetWidth; el.classList.add('slqc--saluda');
    setTimeout(function(){ el.classList.remove('slqc--saluda'); },2800);
  }
  /* WhatsApp con el nombre y el resultado. Solo en enlaces wa.me o api.whatsapp.com; un enlace propio queda tal cual */
  function waConResultado(url,plan){
    var t=T('wa_resultado','');
    if(!url||!t||!plan) return url;
    t=t.replace(/\{([^{}]*)\}/g,NOMBRE?'$1':'').replace(/\[nombre\]/g,NOMBRE).replace(/\[resultado\]/g,plan).replace(/\s+/g,' ').trim();
    try{
      var u=new URL(url); if(!/^(wa\.me|api\.whatsapp\.com)$/i.test(u.hostname)) return url;
      u.searchParams.delete('text'); var q=u.searchParams.toString();
      return u.origin+u.pathname+'?'+(q?q+'&':'')+'text='+encodeURIComponent(t);
    }catch(e){ return url; }
  }
  function hora(){ var d=new Date(); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
  function medir(){
    var w=$id(QID+'-wrap'); if(!w) return;
    var alto=(window.visualViewport?window.visualViewport.height:window.innerHeight)-w.getBoundingClientRect().top;
    w.style.setProperty('--slqc-alto',Math.max(380,Math.floor(alto))+'px');
  }
  function bajar(r){ var c=$id(r+'-cuerpo'); if(c) c.scrollTo({ top:c.scrollHeight, behavior:SIN_MOVIMIENTO?'auto':'smooth' }); }
  function habla(r,on){
    var el=$id(r); if(el) el.classList.toggle('slqc--habla',!!on);
    var e=el&&el.querySelector('.slqc-estado'); if(!e) return;
    if(!e.dataset.base) e.dataset.base=e.textContent;
    e.textContent=on?'escribiendo…':e.dataset.base;
  }
  function msg(r,who,html){
    var h=$id(r+'-hilo'); if(!h) return null;
    var prev=h.lastElementChild, d=document.createElement('div');
    d.className='slqc-msg slqc-msg--'+who+((prev&&prev.classList.contains('slqc-msg--'+who))?' slqc-msg--seguido':'');
    var hr=html.indexOf('slqc-escribiendo')===-1?'<span class="slqc-hora">'+hora()+(who==='yo'?' <b class="slqc-visto">✓✓</b>':'')+'</span>':'';
    d.innerHTML='<div class="slqc-burbuja">'+html+hr+'</div>';
    h.appendChild(d); bajar(r); return d;
  }
  function escribe(r,cb,ms){
    if(SIN_MOVIMIENTO){ cb(); return; }
    var d=msg(r,'aly','<span class="slqc-escribiendo" aria-label="'+esc(chatNombre())+' está escribiendo"><i></i><i></i><i></i></span>');
    habla(r,true);
    setTimeout(function(){ if(d&&d.parentNode) d.parentNode.removeChild(d); habla(r,false); cb(); },ms||1800);
  }
  function progreso(r,hechos){
    var total=totalPasos(), pf=$id(r+'-pf'), pl=$id(r+'-pl');
    if(pf) pf.style.width=Math.round((hechos/total)*100)+'%';
    if(pl) pl.textContent=Math.min(hechos+1,total)+' / '+total;
  }
  function volverBtn(r){ return '<button type="button" class="slqc-volver" onclick="'+NS+'Q.atras(\''+r+'\')">'+esc(T('atras','← Atrás'))+'</button>'; }
  function pregunta(s){ return '<strong>'+esc(s.heading)+'</strong>'+(s.sub?'<span class="slqc-sub">'+esc(s.sub)+'</span>':''); }
  function etiquetas(s,vals){ return vals.map(function(v){ var o=s.options.filter(function(x){ return x.value===v; })[0]; return o?o.label:v; }); }
  function unir(a){ return a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:(a[0]||''); }

  function preguntar(r,i,instant){
    var s=steps()[i], tray=$id(r+'-bandeja'); if(!s||!tray) return;
    state.cur=i; state.multi=[]; progreso(r,state.hist.length); tray.innerHTML='';
    function mostrar(){
      msg(r,'aly',pregunta(s));
      var multi=Number(s.max)>1;
      var H='<div class="slqc-resp-cab"><span>Tu respuesta</span><span>'+(multi?esc(T('elige_hasta','Toca hasta [n], en orden').replace('[n]',s.max)):'Toca una opción')+' ↓</span></div>';
      H+='<div class="slqc-ops'+(s.options.length>=4?' slqc-ops--muchas':'')+(multi?' slq2-multi':'')+'" role="group" aria-label="'+esc(s.heading)+'">';
      s.options.forEach(function(o,k){
        H+='<button type="button" class="slqc-op" data-k="'+k+'"'+(multi?' aria-pressed="false"':'')+' onclick="'+NS+'Q.'+(multi?'marcar':'elegir')+'(\''+r+'\','+i+','+k+')"><span class="slqc-op__t">'+esc(o.label)+'</span>'+(o.desc?'<span class="slqc-op__d">'+esc(o.desc)+'</span>':'')+(multi?'<i class="slq2-orden" aria-hidden="true"></i>':'')+'</button>';
      });
      H+='</div>';
      if(multi) H+='<button type="button" class="slq-btn slq-btn--primary slq2-listo" id="'+r+'-listo" disabled onclick="'+NS+'Q.confirmar(\''+r+'\','+i+')">'+esc(T('listo','Listo →'))+'</button>';
      if(state.hist.length) H+=volverBtn(r);
      tray.innerHTML=H; tray.scrollTop=0; bajar(r);
    }
    if(instant) mostrar(); else escribe(r,mostrar);
  }
  function responder(r,i,vals){
    var s=steps()[i], tray=$id(r+'-bandeja'); if(tray) tray.innerHTML='';
    state.answers[s.id]=vals; state.hist.push(i);
    msg(r,'yo',esc(unir(etiquetas(s,vals))));
    var reply=(s.replies||{})[vals[0]];
    function seguir(){ var n=siguiente(i); if(n>=0) preguntar(r,n); else captura(r); }
    if(reply) escribe(r,function(){ msg(r,'aly',conNombre(esc(reply))); setTimeout(seguir,SIN_MOVIMIENTO?0:Math.min(4500,Math.max(1800,reply.length*40))); });
    else seguir();
  }

  function cargarForm(){
    if($id(QID+'-customer-form')) return;
    var tpl=$id(QID+'-form-tpl'); if(tpl&&tpl.content) document.body.appendChild(tpl.content.cloneNode(true));
  }
  function captura(r,instant){
    cargarForm();
    var cap=DATA.capture||{}, tray=$id(r+'-bandeja'); if(!tray) return;
    state.cur=steps().length; progreso(r,state.hist.length); tray.innerHTML='';
    function mostrar(){
      msg(r,'aly','<strong>'+conNombre(esc(cap.heading))+'</strong><span class="slqc-sub">'+conNombre(esc(cap.sub))+'</span>');
      var H='<div class="slqc-resp-cab"><span>Tu respuesta</span><span>'+(NOMBRE?esc(T('escribe_correo','Escribe tu correo')):'Escribe tus datos')+' ↓</span></div><div class="slqc-form">';
      if(!NOMBRE) H+='<input class="slq-input" type="text" id="'+r+'-name" aria-label="'+esc(T('nombre','Nombre'))+'" placeholder="'+esc(T('nombre_ph','Tu nombre'))+'" autocomplete="given-name">';
      H+='<input class="slq-input" type="email" id="'+r+'-em" aria-label="'+esc(T('email','Email'))+'" placeholder="'+esc(T('email_ph','tu@email.cl'))+'" autocomplete="email" inputmode="email">';
      H+='<label class="slq-consent"><input type="checkbox" id="'+r+'-consent" onchange="'+NS+'Q.consentir(\''+r+'\')"><span>'+esc(cap.consent_text)+'</span></label>';
      H+='<p class="slq-consent-error" id="'+r+'-consent-err">'+esc(T('consent_error','Debes aceptar para continuar.'))+'</p>';
      H+='<button class="slq-btn slq-btn--primary slqc-enviar" id="'+r+'-submit" onclick="'+NS+'Q.enviar(\''+r+'\')">'+esc(T('ver_rutina','Ver mi plan →'))+'</button>';
      H+='<div class="slqc-form__pie">'+volverBtn(r)+'<button class="slq-skip" onclick="'+NS+'Q.resultado(\''+r+'\',null)">'+esc(T('sin_datos','Ver mi plan sin dejar datos'))+'</button></div></div>';
      tray.innerHTML=H; tray.scrollTop=0; bajar(r);
    }
    if(instant) mostrar(); else escribe(r,mostrar);
  }
  function empezar(r){
    var h=$id(r+'-hilo'), tray=$id(r+'-bandeja');
    /* Si vuelve a empezar y ya dio su nombre, no se lo pedimos otra vez */
    var pedir=!!T('pide_nombre','')&&!NOMBRE;
    state={ answers:{}, hist:[], cur:0, multi:[], pidio:pedir };
    if(h) h.innerHTML=''; if(tray) tray.innerHTML='';
    progreso(r,0);
    var pl=$id(r+'-pl'); if(pedir&&pl) pl.textContent='';
    var saludo=ROOT.dataset.chatSaludo, primera=siguiente(-1);
    function ir(){ if(primera>=0) preguntar(r,primera,SIN_MOVIMIENTO); }
    function luego(){ if(pedir) escribe(r,function(){ msg(r,'aly',esc(T('pide_nombre',''))); pideNombre(r); },1500); else ir(); }
    if(!saludo){ luego(); return; }
    escribe(r,function(){ msg(r,'aly',esc(saludo)); saluda(r); setTimeout(luego,SIN_MOVIMIENTO?0:900); },1400);
  }
  function pideNombre(r){
    var tray=$id(r+'-bandeja'); if(!tray) return;
    var H='<div class="slqc-resp-cab"><span>Tu respuesta</span><span>'+esc(T('escribe_nombre','Escribe tu nombre'))+' ↓</span></div>';
    H+='<form class="slqc-form slqc-nombre" novalidate onsubmit="'+NS+'Q.nombre(\''+r+'\');return false;">';
    H+='<input class="slq-input" type="text" id="'+r+'-nom" aria-label="'+esc(T('nombre','Nombre'))+'" placeholder="'+esc(T('nombre_ph','Tu nombre'))+'" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="40">';
    H+='<button type="submit" class="slq-btn slq-btn--primary slqc-enviar">'+esc(T('nombre_seguir','Seguir →'))+'</button>';
    H+='<button type="button" class="slq-skip" onclick="'+NS+'Q.nombre(\''+r+'\',true)">'+esc(T('nombre_saltar','Prefiero no decirlo'))+'</button>';
    H+='</form>';
    tray.innerHTML=H; tray.scrollTop=0; bajar(r);
    /* En computador queda listo para escribir; en celular el teclado se abre recién cuando la persona toca */
    if(window.matchMedia&&window.matchMedia('(pointer: fine)').matches){ var i=$id(r+'-nom'); if(i) i.focus({ preventScroll:true }); }
  }
  /* Al volver atrás se rehace el hilo: saludo, nombre y respuesta de Aly, sin animación */
  function introHistorial(r){
    var saludo=ROOT.dataset.chatSaludo, hola=T('hola_nombre','');
    if(saludo) msg(r,'aly',esc(saludo));
    if(!state.pidio) return;
    msg(r,'aly',esc(T('pide_nombre','')));
    msg(r,'yo',esc(NOMBRE||T('nombre_saltar','Prefiero no decirlo')));
    if(hola) msg(r,'aly',conNombre(esc(hola)));
  }
  function armar(r){
    var R=DATA.results||{};
    var H='<div class="slq-root slqc slq2" id="'+r+'">';
    H+='<div class="slqc-top"><a class="slqc-salir" href="'+esc(ROOT.dataset.chatSalir||'/')+'" aria-label="Salir del test"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>'+avatarHTML('grande')+'<div class="slqc-quien"><strong>'+esc(chatNombre())+'</strong><span class="slqc-estado">Asistente de Skinland</span></div><span class="slq-prog-label" id="'+r+'-pl">1 / '+totalPasos()+'</span></div>';
    H+='<div class="slq-prog-bar slqc-barra"><div class="slq-prog-fill" id="'+r+'-pf" style="width:0%"></div></div>';
    H+='<div class="slqc-cuerpo" id="'+r+'-cuerpo"><div class="slqc-hilo" id="'+r+'-hilo" role="log" aria-live="polite"></div>';
    H+='<div class="slq-results" id="'+r+'-res"><div class="slq-results-hdr"><h2 class="slq-results-heading">'+esc(R.heading)+'</h2><p class="slq-results-sub">'+esc(R.sub)+'</p></div>';
    H+='<div id="'+r+'-success"></div><div id="'+r+'-rc"></div>';
    H+='<button class="slq-restart" onclick="'+NS+'Q.reiniciar(\''+r+'\')">'+esc(T('reiniciar','Empezar de nuevo'))+'</button></div></div>';
    H+='<div class="slqc-bandeja" id="'+r+'-bandeja"></div></div>';
    return H;
  }

  /* ── Registro (formulario nativo de Shopify y Klaviyo, igual que el test actual) ── */
  function emailValido(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function guardarShopify(name,email,tags){
    return new Promise(function(resolve){
      var wr=$id(QID+'-customer-form'), form=wr?wr.querySelector('form'):null, frame=$id(QID+'-shopify-target');
      if(!form||!frame){ resolve(false); return; }
      form.querySelector('[name="contact[first_name]"]').value=(name||'').split(' ')[0];
      form.querySelector('[name="contact[email]"]').value=email;
      form.querySelector('[name="contact[tags]"]').value=tags.join(',');
      var fin=false, timer=null;
      function done(ok){ if(fin) return; fin=true; if(timer) clearTimeout(timer); frame.onload=null; resolve(ok); }
      frame.onload=function(){ try{ done((frame.contentWindow.location.pathname||'').indexOf('/challenge')===-1); }catch(e){ done(true); } };
      form.setAttribute('target',frame.name);
      function enviar(){ try{ form.submit(); timer=setTimeout(function(){ done(true); },5000); }catch(e){ done(false); } }
      if(window.Shopify&&window.Shopify.captcha&&typeof window.Shopify.captcha.protect==='function'){ try{ window.Shopify.captcha.protect(form,enviar); return; }catch(e){} }
      enviar();
    });
  }
  function etiquetasCliente(rec){
    var t=['quiz-skinland','quiz-completado','quiz-version-'+VERSION].concat(respuestasPublicas());
    if(rec.plan){
      t.push('quiz-resultado-'+rec.plan.handle, 'quiz-formato-'+rec.plan.quiz_tipo);
      if(rec.plan.quiz_tipo==='rutina'&&Number(rec.plan.routine_steps)) t.push('quiz-resultado-'+Number(rec.plan.routine_steps)+'-pasos');
    } else t.push('quiz-sin-match');
    if(rec.suma) t.push('quiz-suma-'+rec.suma.handle);
    return unique(t.filter(Boolean));
  }
  function klaviyo(name,email,rec){
    var cap=DATA.capture||{};
    if(!cap.klaviyo_public_key||!cap.klaviyo_list_id) return Promise.resolve(false);
    var pr=perfil(), plan=rec.plan||{}, suma=rec.suma||{};
    var piel=(rec.claveLinea||'').replace('tipo-piel-','');
    var objetivos=pr.necesidades.map(function(t){ return t.replace('objetivo-',''); });
    var sens=pr.reactividad==='sensibilidad-ninguna'?'ninguna':(pr.reactividad?'alta':'');
    var img=String(plan.image||''); if(img.indexOf('//')===0) img='https:'+img;
    var props={ quiz_skin_type:(pr.piel||'').replace('tipo-piel-',''), quiz_primary_concern:objetivos[0]||'', quiz_secondary_concern:objetivos[1]||'', quiz_sensitivity:(pr.reactividad||'').replace('sensibilidad-',''), quiz_requested_steps:pr.pasos, quiz_recommended_steps:Number(plan.routine_steps)||0, quiz_format:plan.quiz_tipo||'', quiz_result_title:plan.title||'', quiz_result_handle:plan.handle||'', quiz_result_type:plan.quiz_tipo||'', quiz_addon_handle:suma.handle||'', quiz_version:VERSION, sl_tipo_piel:piel, sl_rec_handle:plan.handle||'', sl_objetivos:objetivos, sl_sensibilidad:sens };
    function req(path,payload){
      return fetch('https://a.klaviyo.com'+path+'?company_id='+encodeURIComponent(cap.klaviyo_public_key),{ method:'POST', headers:{ 'content-type':'application/vnd.api+json', 'revision':'2026-04-15' }, body:JSON.stringify(payload) })
        .then(function(r){ if(!r.ok) return r.text().then(function(x){ throw new Error(x||('HTTP '+r.status)); }); return true; });
    }
    var sub={ data:{ type:'subscription', attributes:{ custom_source:'Skinland Quiz v2', profile:{ data:{ type:'profile', attributes:{ email:email, first_name:name, properties:props, subscriptions:{ email:{ marketing:{ consent:'SUBSCRIBED' } } } } } } }, relationships:{ list:{ data:{ type:'list', id:cap.klaviyo_list_id } } } } };
    var ev={ data:{ type:'event', attributes:{ unique_id:'skin-quiz-v2-'+Date.now()+'-'+Math.random().toString(36).slice(2,9), properties:{ QuizVersion:VERSION, AnswerTags:respuestasPublicas(), Format:plan.quiz_tipo||'', RequestedRoutineSteps:pr.pasos, RecommendedRoutineSteps:Number(plan.routine_steps)||0, CoversPriority:!!rec.cubrePrioridad, RecommendedProductID:plan.id||'', RecommendedProductHandle:plan.handle||'', RecommendedProductTitle:plan.title||'', RecommendedProductURL:plan.absolute_url||plan.url||'', RecommendedProductImage:img, RecommendedProductPrice:plan.price||'', RecommendedAddonHandle:suma.handle||'', RecommendedAddonTitle:suma.title||'', AddonReason:rec.sumaMotivo||'', AlternativeHandle:rec.alternativa?rec.alternativa.handle:'', SkinType:piel, MainGoal:objetivos[0]||'', Sensitivity:sens }, metric:{ data:{ type:'metric', attributes:{ name:cap.klaviyo_event_name||'Skin Quiz Completed' } } }, profile:{ data:{ type:'profile', attributes:{ email:email, first_name:name, properties:props } } } } } };
    return req('/client/subscriptions',sub).then(function(){ return req('/client/events',ev); }).then(function(){ return true; }).catch(function(e){ console.error('[Skinland Quiz v2] Klaviyo:',e); return false; });
  }

  /* ── Resultado ── */
  var ORDEN_PASO=['paso-limpieza','paso-serum','paso-crema','paso-spf','paso-proteccion-solar','paso-tratamiento-local'];
  function tagsDe(p){ return window.SLQuiz2Motor.lista(p&&p.tags); }
  function pasoDe(p){ var t=tagsDe(p); for(var j=0;j<ORDEN_PASO.length;j++){ if(t.indexOf(ORDEN_PASO[j])!==-1) return ORDEN_PASO[j]; } return ''; }
  function usos(p){ var t=tagsDe(p); var am=t.indexOf('uso-am')!==-1||t.indexOf('uso-am-pm')!==-1, pm=t.indexOf('uso-pm')!==-1||t.indexOf('uso-am-pm')!==-1; if(!am&&!pm) am=pm=true; return {am:am,pm:pm}; }
  function filaUso(p,extra){
    var n=((DATA.config||{}).pasos||{})[pasoDe(p)]||'';
    return '<li'+(extra?' class="slq2-uso__extra"':'')+'>'+(n?'<b>'+esc(n)+'</b> · ':'')+'<span>'+esc(p.title)+'</span>'+(extra?' <em>('+esc(T('uso_suma','si lo sumas'))+')</em>':'')+'</li>';
  }
  function bloqueUso(plan,suma){
    var lista=(plan.comps||[]).slice();
    if(!lista.length) return '';
    var orden=function(a,b){ return ORDEN_PASO.indexOf(pasoDe(a))-ORDEN_PASO.indexOf(pasoDe(b)); };
    var todos=lista.concat(suma?[suma]:[]).sort(orden);
    var am='',pm='';
    todos.forEach(function(p){ var u=usos(p), x=p===suma; if(u.am) am+=filaUso(p,x); if(u.pm) pm+=filaUso(p,x); });
    return '<div class="slq2-uso"><p class="slq2-tit">'+esc(T('uso_titulo','Cómo se usa'))+'</p><div class="slq2-uso__cols"><div><span class="slq2-uso__m">'+esc(T('uso_am','Mañana'))+'</span><ol>'+am+'</ol></div><div><span class="slq2-uso__m">'+esc(T('uso_pm','Noche'))+'</span><ol>'+pm+'</ol></div></div></div>';
  }
  function spinner(){ var t=$id(QID+'-spinner'); return t?t.innerHTML:'<div class="loading__spinner hidden"></div>'; }
  function formulario(fid,variantes,texto,clase){
    var accion=(DATA.config||{}).cart_add_url||'/cart/add';
    var H='<product-form class="slq2-pf" data-hide-errors="false"><form method="post" action="'+esc(accion)+'" id="'+fid+'" accept-charset="UTF-8" class="form" enctype="multipart/form-data" novalidate="novalidate" data-type="add-to-cart-form"><input type="hidden" name="form_type" value="product"><input type="hidden" name="utf8" value="✓">';
    if(variantes.length===1){
      H+='<input type="hidden" name="id" value="'+Number(variantes[0])+'"><input type="hidden" name="quantity" value="1"><input type="hidden" name="properties[_quiz]" value="'+VERSION+'">';
    } else {
      variantes.forEach(function(v,k){ H+='<input type="hidden" name="items['+k+'][id]" value="'+Number(v)+'"><input type="hidden" name="items['+k+'][quantity]" value="1"><input type="hidden" name="items['+k+'][properties][_quiz]" value="'+VERSION+'">'; });
    }
    H+='<div class="product-form__error-message-wrapper slq2-error" role="alert" hidden><span class="product-form__error-message"></span></div>';
    H+='<button type="submit" name="add" class="'+clase+'"><span>'+esc(texto)+'</span>'+spinner()+'</button></form></product-form>';
    return H;
  }
  function reemplazos(t,rec,n){ return String(t||'').replace(/\[prioridad\]/g,esc(n)).replace(/\[piel\]/g,esc(rec.lineaNombre)).replace(/\[pasos\]/g,esc(rec.plan.routine_steps)).replace(/\[plan\]/g,esc(rec.plan.title)); }

  function htmlResultado(){
    var rec=recomendacion(), R=DATA.results||{}, pr=perfil(), H='';
    var n1=minus(chipDe('necesidades',pr.necesidades[0])), n2=minus(chipDe('necesidades',pr.necesidades[1]));
    /* Perfil */
    var chips=[chipDe('piel',pr.piel), chipDe('reactividad',pr.reactividad)];
    if(pr.necesidades[0]) chips.push(T('chip_prioridad','Prioridad: [prioridad]').replace('[prioridad]',chipDe('necesidades',pr.necesidades[0])));
    if(pr.necesidades[1]) chips.push(T('chip_segunda','También: [prioridad]').replace('[prioridad]',chipDe('necesidades',pr.necesidades[1])));
    chips.push(chipDe('tiempo',porRol('tiempo')[0]));
    H+='<ul class="slq2-chips" aria-label="Tu perfil">'+chips.filter(Boolean).map(function(c,k){ return '<li'+(k===2?' class="slq2-chips__prio"':'')+'>'+esc(c)+'</li>'; }).join('')+'</ul>';

    if(!rec.plan){
      H+='<div class="slq-no-results"><h3>'+esc(R.no_match_heading)+'</h3><p>'+esc(R.no_match_text)+'</p><a href="'+esc(R.no_match_url||'/collections/all')+'">'+esc(R.no_match_cta)+'</a></div>';
      return H+cierre(R,rec);
    }
    var plan=rec.plan, suma=rec.suma, esKit=plan.quiz_tipo==='kit';
    /* Por qué: solo frases cuya regla se cumplió */
    var why=[];
    if(rec.lineaSensible) why.push(T('why_sensible'));
    if(esKit){ why.push(T('why_kit')); if(rec.aptoPiel) why.push(T('why_apto')); }
    else {
      if(rec.kitBloqueo==='piel') why.push(T('why_kit_piel'));
      else if(rec.kitBloqueo==='intensidad') why.push(T('why_kit_intenso'));
      else if(rec.kitBloqueo==='embarazo') why.push(T('why_kit_embarazo'));
      else if(rec.kitBloqueo==='sin-kit') why.push(T('why_kit_sin'));
      why.push(T('why_rutina'));
      if(rec.planCubreN1&&pr.necesidades[0]) why.push(T('why_cubre'));
    }
    if(rec.suave&&pr.reactividad&&pr.reactividad!=='sensibilidad-ninguna') why.push(T('why_suave'));
    why=why.filter(Boolean).map(function(w){ return reemplazos(w,rec,n1); });

    var notas=[];
    if(pr.granitos==='granitos-profundos') notas.push(T('nota_derma'));
    if(pr.embarazo) notas.push(T('nota_embarazo'));
    if(pr.reactividad&&pr.reactividad!=='sensibilidad-ninguna') notas.push(T('nota_reactiva'));
    if(!rec.cubrePrioridad&&pr.necesidades[0]) notas.push(reemplazos(T('nota_sin_producto'),rec,n1));

    H+='<div class="slq-kit slq2-plan" data-sl-color="'+esc(plan.color||'menta')+'">';
    if(plan.image) H+='<img src="'+esc(plan.image)+'" alt="'+esc(plan.alt)+'" loading="lazy">';
    H+='<div class="slq-kit-body">';
    H+='<p class="slq-kit-tag">'+esc(esKit?T('etiqueta_kit','Kit recomendado'):T('etiqueta_rutina','Rutina recomendada'))+'</p>';
    H+='<h3 class="slq-kit-title">'+esc(plan.title)+'</h3>';
    H+='<div class="slq-kit-prices"><span class="slq-kit-price">'+esc(plan.price)+'</span>'+(plan.suma&&plan.ahorro?'<span class="sl-sticker">'+esc(T('ahorras','Ahorras [ahorro]').replace('[ahorro]','−'+plan.ahorro))+'</span>':'')+'</div>';
    if(plan.suma&&plan.ahorro) H+='<p class="slq-kit-ahorro"><span class="slq-kit-compare">'+esc(T('por_separado','Si compras los productos por separado pagarías'))+' <s>'+esc(plan.suma)+'</s></span></p>';
    if(why.length) H+='<div class="slq2-why"><p class="slq2-tit">'+esc(T('why_titulo','Por qué este plan'))+'</p><ul>'+why.map(function(w){ return '<li>'+w+'</li>'; }).join('')+'</ul></div>';
    if(suma){
      var motivo=rec.sumaMotivo==='tiempo'?T('suma_tiempo'):rec.sumaMotivo==='segunda'?reemplazos(T('suma_segunda'),rec,n2):reemplazos(T('suma_prioridad'),rec,n1);
      H+='<div class="slq2-suma">'+(suma.image?'<img src="'+esc(suma.image)+'" alt="" width="48" height="48" loading="lazy">':'<span></span>')+'<div><span class="slq2-suma__e">'+esc(T('suma_etiqueta','Súmale'))+'</span><a class="slq2-suma__t" href="'+esc(suma.url)+'">'+esc(suma.title)+'</a><span class="slq2-suma__p"><b>+ '+esc(suma.price)+'</b> · '+esc(motivo)+'</span></div></div>';
    }
    if(notas.length) H+='<ul class="slq2-notas">'+notas.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>';
    H+='<div class="slq2-btns">';
    if(suma){
      H+=formulario(QID+'-f-ambos',[plan.variant_id,suma.variant_id],T('btn_con_suma','Agregar los dos · [total]').replace('[total]',dinero(Number(plan.price_cents)+Number(suma.price_cents))),'slq-kit-btn slq2-btn');
      H+=formulario(QID+'-f-plan',[plan.variant_id],T('btn_solo','Agregar solo el plan · [precio]').replace('[precio]',plan.price),'slq2-btn slq2-btn--sec');
    } else {
      H+=formulario(QID+'-f-plan',[plan.variant_id],T('btn_plan','Agregar al carro · [precio]').replace('[precio]',plan.price),'slq-kit-btn slq2-btn');
    }
    H+='<a class="slq2-detalle" href="'+esc(plan.url)+'" data-quiz-result="'+esc(plan.handle)+'">'+reemplazos(T('ver_detalle','Ver detalle de [plan] →'),rec,n1)+'</a></div>';
    /* Cómo se usa: después de los botones, para que la compra quede arriba */
    H+=bloqueUso(plan,suma);
    H+='</div></div>';

    if(rec.alternativa){
      var alt=rec.alternativa, txt=esKit?T('alt_kit'):(Number(alt.routine_steps)>Number(plan.routine_steps)?T('alt_mas'):T('alt_menos'));
      H+='<div class="slq-routine-alt" data-sl-color="'+esc(plan.color||'menta')+'"><div class="slq-routine-alt-copy"><span class="slq-routine-alt-label">'+reemplazos(txt,rec,n1)+'</span><strong class="slq-routine-alt-title">'+esc(alt.title)+'</strong><span class="slq-routine-alt-price">'+esc(alt.price)+'</span></div><a class="slq-routine-alt-btn" href="'+esc(alt.url)+'">'+esc(T('alt_boton','Ver →'))+'</a></div>';
    }
    H+=cierre(R,rec);
    return H;
  }
  function cierre(R,rec){
    var H='';
    if(R.wa_url) H+='<div class="slq-wa"><strong class="slq-wa__t">'+conNombre(esc(R.wa_titulo||''))+'</strong><p class="slq-wa__p">'+conNombre(esc(R.wa_texto||''))+'</p><a class="slq-btn slq-btn--primary slq-wa__b" href="'+esc(waConResultado(R.wa_url,rec&&rec.plan&&rec.plan.title))+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/></svg>'+esc(R.wa_boton||'WhatsApp')+'</a></div>';
    if((DATA.capture||{}).debug_mode){
      var pr=perfil();
      var d='MOTOR v2 — cómo decidió\nperfil: '+JSON.stringify(pr)+'\n'+(rec.traza||[]).join('\n')+'\ncubre prioridad: '+(rec.cubrePrioridad?'sí':'no')+' · intensidad: '+(rec.intensidad||'—');
      H+='<div class="slq-debug">'+esc(d)+'</div>';
    }
    return H;
  }

  /* Tras agregar con el product-form: el botón usado confirma; si hay error, vuelve a su estado */
  function escucharCarro(){
    if(typeof subscribe==='undefined'||typeof PUB_SUB_EVENTS==='undefined') return;
    document.addEventListener('submit',function(e){ var f=e.target&&e.target.closest?e.target.closest('.slq2-pf'):null; if(f) f.setAttribute('data-pendiente',''); },true);
    subscribe(PUB_SUB_EVENTS.cartUpdate,function(d){
      if(!d||d.source!=='product-form') return;
      document.querySelectorAll('.slq2-pf[data-pendiente]').forEach(function(pf){
        pf.removeAttribute('data-pendiente');
        var b=pf.querySelector('button[type="submit"] span'); if(b) b.textContent=T('agregado','Listo, está en tu carro ✓');
        pf.classList.add('slq2-pf--ok');
      });
    });
    subscribe(PUB_SUB_EVENTS.cartError,function(){ document.querySelectorAll('.slq2-pf[data-pendiente]').forEach(function(pf){ pf.removeAttribute('data-pendiente'); }); });
  }

  window[NS+'Q']={
    elegir:function(r,i,k){ var s=steps()[i]; if(s&&s.options[k]) responder(r,i,[s.options[k].value]); },
    marcar:function(r,i,k){
      var s=steps()[i]; if(!s) return;
      var v=s.options[k].value, pos=state.multi.indexOf(v);
      if(pos!==-1) state.multi.splice(pos,1); else if(state.multi.length<Number(s.max)) state.multi.push(v);
      var tray=$id(r+'-bandeja'); if(!tray) return;
      tray.querySelectorAll('.slq2-multi .slqc-op').forEach(function(b){
        var val=s.options[Number(b.dataset.k)].value, n=state.multi.indexOf(val);
        b.setAttribute('aria-pressed',n!==-1?'true':'false');
        b.classList.toggle('slq2-on',n!==-1);
        b.classList.toggle('slq2-off',n===-1&&state.multi.length>=Number(s.max));
        var o=b.querySelector('.slq2-orden'); if(o) o.textContent=n!==-1?String(n+1):'';
      });
      var l=$id(r+'-listo'); if(l) l.disabled=!state.multi.length;
    },
    nombre:function(r,saltar){
      var inp=$id(r+'-nom'), tray=$id(r+'-bandeja');
      var n=saltar?'':limpiarNombre(inp&&inp.value);
      if(!saltar&&!n){ if(inp){ inp.classList.add('error'); inp.focus(); } return; }
      if(inp) inp.blur();
      NOMBRE=n; if(tray) tray.innerHTML='';
      msg(r,'yo',esc(n||T('nombre_saltar','Prefiero no decirlo')));
      var hola=T('hola_nombre',''), primera=siguiente(-1);
      function ir(){ if(primera>=0) preguntar(r,primera); }
      if(!hola){ ir(); return; }
      escribe(r,function(){ msg(r,'aly',conNombre(esc(hola))); setTimeout(ir,SIN_MOVIMIENTO?0:Math.min(3500,Math.max(1400,hola.length*35))); },1500);
    },
    confirmar:function(r,i){ if(state.multi.length) responder(r,i,state.multi.slice()); },
    atras:function(r){
      if(!state.hist.length) return;
      var vuelve=state.hist.pop(), h=$id(r+'-hilo');
      for(var j=vuelve;j<steps().length;j++) delete state.answers[steps()[j].id];
      if(h) h.innerHTML='';
      introHistorial(r);
      state.hist.forEach(function(i){
        var s=steps()[i], vals=state.answers[s.id]||[];
        msg(r,'aly',pregunta(s)); msg(r,'yo',esc(unir(etiquetas(s,vals))));
        var rp=(s.replies||{})[vals[0]]; if(rp) msg(r,'aly',conNombre(esc(rp)));
      });
      preguntar(r,vuelve,true);
    },
    consentir:function(r){ var cb=$id(r+'-consent'), err=$id(r+'-consent-err'); if(cb&&cb.checked&&err) err.classList.remove('show'); },
    enviar:function(r){
      var nEl=$id(r+'-name'), eEl=$id(r+'-em'), cb=$id(r+'-consent'), err=$id(r+'-consent-err');
      var name=nEl?nEl.value.trim():NOMBRE, email=eEl?eEl.value.trim():'';
      if(!name){ if(nEl){ nEl.classList.add('error'); nEl.focus(); } return; } if(nEl) nEl.classList.remove('error');
      if(!emailValido(email)){ eEl.classList.add('error'); eEl.focus(); return; } eEl.classList.remove('error');
      if(!cb||!cb.checked){ if(err) err.classList.add('show'); if(cb) cb.focus(); return; } if(err) err.classList.remove('show');
      var rec=recomendacion(), btn=$id(r+'-submit'), self=this;
      if(btn){ btn.disabled=true; btn.textContent=T('guardando','Guardando...'); }
      guardarShopify(name,email,etiquetasCliente(rec))
        .then(function(ok){ return klaviyo(name,email,rec).then(function(k){ return [ok,k]; }).catch(function(){ return [ok,false]; }); })
        .then(function(x){ self.resultado(r,{ name:name, email:email, shopifyOk:!!x[0], klaviyoOk:!!x[1] }); })
        .catch(function(){ self.resultado(r,{ name:name, email:email, shopifyOk:false, klaviyoOk:false }); });
    },
    resultado:function(r,status){
      NOMBRE=(status&&status.name?limpiarNombre(status.name):'')||NOMBRE||'';
      var pf=$id(r+'-pf'), pl=$id(r+'-pl'); if(pf) pf.style.width='100%'; if(pl) pl.textContent='✓ Listo';
      var res=$id(r+'-res'); if(res) res.classList.add('slq-results--on');
      var el=$id(r); if(el) el.classList.add('slqc--fin');
      var sc=$id(r+'-success');
      if(sc){
        sc.innerHTML='';
        if(status){
          var m;
          if(status.klaviyoOk&&(DATA.capture||{}).email_flow_active) m='Tu plan fue registrado y te lo enviaremos a <b>'+esc(status.email)+'</b>. Revisa también promociones o spam.';
          else if(status.shopifyOk||status.klaviyoOk) m='Guardamos tu perfil con el email <b>'+esc(status.email)+'</b>. Tu plan aparece a continuación.';
          else m='Tu plan está listo, pero no pudimos confirmar el registro del email. Intenta nuevamente más tarde.';
          sc.innerHTML='<div class="slq-success-msg"><strong>✓ ¡Listo, '+esc(NOMBRE)+'!</strong>'+m+'</div>';
        }
      }
      var hd=document.querySelector('#'+r+'-res .slq-results-heading'), sb=document.querySelector('#'+r+'-res .slq-results-sub');
      if(hd) hd.innerHTML=conNombre(esc((DATA.results||{}).heading)); if(sb) sb.innerHTML=conNombre(esc((DATA.results||{}).sub));
      var rc=$id(r+'-rc'); if(rc) rc.innerHTML=htmlResultado();
      var cu=$id(r+'-cuerpo'); if(cu) cu.scrollTo({ top:0, left:0, behavior:'auto' });
    },
    reiniciar:function(r){
      var el=$id(r); if(el) el.classList.remove('slqc--fin');
      var sc=$id(r+'-success'), res=$id(r+'-res'); if(sc) sc.innerHTML=''; if(res) res.classList.remove('slq-results--on');
      empezar(r);
    }
  };

  function init(){
    try{ DATA=JSON.parse($id(QID+'-data').textContent); }catch(e){ DATA={ steps:[], products:[], complementos:[], precaucion:[], config:{}, ui:{}, capture:{}, results:{} }; }
    if(!window.SLQuiz2Motor) return;
    var cont=$id(QID+'-inline-content'); if(!cont) return;
    var r=QID+'-inline';
    cont.innerHTML=armar(r);
    if(ROOT.dataset.flotante==='1'){
      document.documentElement.classList.add('slqc-bloqueado'); window.scrollTo(0,0);
      medir(); window.addEventListener('resize',medir);
      if(window.visualViewport) window.visualViewport.addEventListener('resize',medir);
    }
    empezar(r);
  }
  escucharCarro();
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
  document.addEventListener('shopify:section:load',function(e){ if(e.detail&&e.detail.sectionId===ROOT.dataset.sectionId) init(); });
})();
