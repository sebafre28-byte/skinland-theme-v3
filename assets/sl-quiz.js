/* Test de piel · motor v14 portado del tema anterior. Lee su configuración de [data-sl-quiz] y del JSON de la sección. */
(function(){
  var ROOT = document.querySelector('[data-sl-quiz]');
  if(!ROOT) return;
  var QID  = ROOT.dataset.qid;
  var NS   = ROOT.dataset.ns;
  var DATA = {};
  var NOMBRE = '';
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
  var SIN_MOVIMIENTO = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var VERSION = 'v14';
  function T(k,def){ var u=(DATA&&DATA.ui)||{}; return (u[k]!==undefined&&u[k]!=='')?u[k]:def; }

  /* ── Pesos del motor ── */
  var W = {
    PRINCIPAL_PRIMARIO   : 100,
    SECUNDARIO_PRIMARIO  : 40,
    PRINCIPAL_SECUNDARIO : 25,
    SECUNDARIO_SECUNDARIO: 10,
    SUAVE_REACTIVA       : 15,
    ALTA_REACTIVA        : -20
  };
  var UMBRAL_FUERTE  = 100;
  var UMBRAL_PARCIAL = 40;

  var state = {
    inline: { cur:0, answers:{} }
  };

  function instOf(){ return 'inline'; }
  function $id(id){ return document.getElementById(id); }
  function unique(arr){ return arr.filter(function(x,i){ return arr.indexOf(x)===i; }); }

  function scrollTop(rootId){ var cu=$id(rootId+'-cuerpo'); if(cu) cu.scrollTo({ top:0, left:0, behavior:'auto' }); }

  function normalizeTag(tag){
    tag=String(tag||'').toLowerCase().trim();
    var aliases={
      'objetivo-hidratacion':'objetivo-hidratar',
      'objetivo-irritacion':'objetivo-calmar',
      'objetivo-control-sebo':'objetivo-poros',
      'grasa':'tipo-piel-grasa',
      'seca':'tipo-piel-seca',
      'mixta':'tipo-piel-mixta',
      'normal':'tipo-piel-normal',
      'sensible':'tipo-piel-sensible',
      'acne':'objetivo-antiacne',
      'poros':'objetivo-poros',
      'manchas':'objetivo-manchas',
      'arrugas':'objetivo-antiedad',
      'hidratacion':'objetivo-hidratar',
      'reactiva':'sensibilidad-reactiva'
    };
    return aliases[tag]||tag;
  }

  /* ── Lectura de respuestas por ROL de pregunta ── */
  function answersByRole(answers){
    var steps=DATA.steps||[];
    var out={ tipo_piel:'', objetivo_principal:'', objetivo_secundario:'', sensibilidad:'', nivel_rutina:'', otros:[] };
    steps.forEach(function(step){
      var vals=answers[step.id];
      if(!vals||!vals.length) return;
      var tag=normalizeTag(vals[0]);
      switch(step.role){
        case 'tipo_piel':           out.tipo_piel=tag; break;
        case 'objetivo_principal':  out.objetivo_principal=tag; break;
        case 'objetivo_secundario': out.objetivo_secundario=tag; break;
        case 'sensibilidad':        out.sensibilidad=tag; break;
        case 'nivel_rutina':        out.nivel_rutina=tag; break;
        default: vals.forEach(function(v){ out.otros.push(normalizeTag(v)); });
      }
    });
    return out;
  }

  function allAnswerTags(answers){
    var tags=[];
    Object.keys(answers||{}).forEach(function(k){
      var v=answers[k];
      if(Array.isArray(v)) v.forEach(function(t){ if(t) tags.push(normalizeTag(t)); });
      else if(typeof v==='string'&&v) tags.push(normalizeTag(v));
    });
    return unique(tags.filter(Boolean));
  }

  function humanTag(tag){
    var labels={
      'tipo-piel-grasa':'piel grasa',
      'tipo-piel-seca':'piel seca',
      'tipo-piel-mixta':'piel mixta',
      'tipo-piel-normal':'piel equilibrada',
      'tipo-piel-acneica':'tendencia acneica',
      'tipo-piel-sensible':'piel sensible',
      'tipo-piel-deshidratada':'piel deshidratada',
      'tipo-piel-madura':'piel madura',
      'objetivo-antiacne':'brotes y acné',
      'objetivo-poros':'poros y brillo',
      'objetivo-manchas':'manchas y tono desigual',
      'objetivo-antiedad':'líneas y firmeza',
      'objetivo-hidratar':'hidratación',
      'objetivo-calmar':'rojeces e irritación',
      'objetivo-luminosidad':'luminosidad',
      'objetivo-reparar-barrera':'barrera cutánea',
      'objetivo-textura':'textura',
      'sensibilidad-ninguna':'piel tolerante',
      'sensibilidad-reactiva':'piel reactiva',
      'sensibilidad-muy-reactiva':'piel muy reactiva',
      'preferencia-rutina-3':'una rutina de 3 pasos',
      'preferencia-rutina-4':'una rutina de 4 pasos',
      'preferencia-kit':'un kit enfocado'
    };
    return labels[tag]||tag.replace(/^(tipo-piel|objetivo|preferencia|sensibilidad)-/,'').replace(/-/g,' ');
  }

  function productTags(p){
    return String(p.match_tags||'').split(',').map(normalizeTag).filter(Boolean);
  }

  /* ── CAPA 2: preferencia de formato ── */
  function formatoPreferido(profile){
    if(profile.sensibilidad==='sensibilidad-muy-reactiva') return 'rutina';
    if(profile.nivel_rutina==='preferencia-kit') return 'kit';
    if(profile.nivel_rutina==='preferencia-rutina-3'||profile.nivel_rutina==='preferencia-rutina-4') return 'rutina';
    var sec=profile.objetivo_secundario;
    if(!sec||sec==='objetivo-ninguno') return 'rutina';
    return 'kit';
  }

  /* ── CAPA 3: cantidad de pasos dentro de las rutinas ── */
  function pasosPreferidos(profile){
    if(profile.nivel_rutina==='preferencia-rutina-3') return 3;
    if(profile.nivel_rutina==='preferencia-rutina-4') return 4;
    return 0;
  }

  /* ── CAPA 4: score ── */
  function scoreProduct(p, profile){
    var tags=productTags(p);
    var score=0, why=[];

    var prim=profile.objetivo_principal;
    if(prim&&prim!=='objetivo-ninguno'){
      var principalPrim='objetivo-principal-'+prim.replace('objetivo-','');
      if(tags.indexOf(principalPrim)!==-1){
        score+=W.PRINCIPAL_PRIMARIO; why.push({tag:prim,pts:W.PRINCIPAL_PRIMARIO,core:true});
      } else if(tags.indexOf(prim)!==-1){
        score+=W.SECUNDARIO_PRIMARIO; why.push({tag:prim,pts:W.SECUNDARIO_PRIMARIO,core:false});
      }
    }

    var sec=profile.objetivo_secundario;
    if(sec&&sec!=='objetivo-ninguno'){
      var principalSec='objetivo-principal-'+sec.replace('objetivo-','');
      if(tags.indexOf(principalSec)!==-1){
        score+=W.PRINCIPAL_SECUNDARIO; why.push({tag:sec,pts:W.PRINCIPAL_SECUNDARIO,core:false});
      } else if(tags.indexOf(sec)!==-1){
        score+=W.SECUNDARIO_SECUNDARIO; why.push({tag:sec,pts:W.SECUNDARIO_SECUNDARIO,core:false});
      }
    }

    var reactiva=(profile.sensibilidad==='sensibilidad-reactiva'||profile.sensibilidad==='sensibilidad-muy-reactiva');
    if(reactiva){
      if(tags.indexOf('intensidad-suave')!==-1) score+=W.SUAVE_REACTIVA;
      if(tags.indexOf('intensidad-alta')!==-1)  score+=W.ALTA_REACTIVA;
    }

    var especificidad=tags.filter(function(t){ return t.indexOf('tipo-piel-')===0; }).length;

    return Object.assign({},p,{
      _score:score,
      _why:why,
      _tags:tags,
      _especificidad:especificidad
    });
  }

  /* CAPA 5: desempate — más específico primero, luego orden de colección */
  function ranking(a,b){
    if(b._score!==a._score) return b._score-a._score;
    if(a._especificidad!==b._especificidad) return a._especificidad-b._especificidad;
    return (a.collection_order||0)-(b.collection_order||0);
  }

  function calculateRecommendation(it){
    var answers=state[it].answers;
    var profile=answersByRole(answers);
    var prods=DATA.products||[];

    /* CAPA 0 */
    var pool=prods.filter(function(p){ return p.quiz_tipo==='rutina'||p.quiz_tipo==='kit'; });

    /* CAPA 1 — filtro duro por tipo de piel */
    var filtrados=pool;
    if(profile.tipo_piel){
      filtrados=pool.filter(function(p){ return productTags(p).indexOf(profile.tipo_piel)!==-1; });
    }

    /* CAPA 2 — formato */
    var preferido=formatoPreferido(profile);
    var otro=preferido==='rutina'?'kit':'rutina';
    var pasosDeseados=pasosPreferidos(profile);
    var fallbackPasos=false;

    function rankFormato(fmt){
      var candidatos=filtrados.filter(function(p){ return p.quiz_tipo===fmt; });

      if(fmt==='rutina'&&pasosDeseados){
        var exactos=candidatos.filter(function(p){ return Number(p.routine_steps||0)===pasosDeseados; });
        if(exactos.length) candidatos=exactos;
        else if(candidatos.length) fallbackPasos=true;
      }

      return candidatos
        .map(function(p){ return scoreProduct(p,profile); })
        .sort(ranking);
    }

    var listaA=rankFormato(preferido);
    var listaB=[];
    var usado=preferido;
    var fallback=false;

    var formatoExplicito=!!profile.nivel_rutina;
    if(!listaA.length || (!formatoExplicito && listaA[0]._score < UMBRAL_PARCIAL)){
      listaB=rankFormato(otro);
      if(listaB.length && (!listaA.length || listaB[0]._score > (listaA[0]?listaA[0]._score:-999))){
        listaA=listaB; usado=otro; fallback=true;
      }
    }

    var top=listaA[0]||null;
    var best=null, confianza='ninguna';
    if(top && top._score>=UMBRAL_FUERTE){ best=top; confianza='fuerte'; }
    else if(top && top._score>=UMBRAL_PARCIAL){ best=top; confianza='parcial'; }
    else if(top){ best=top; confianza='base'; }

    /* Si recomendamos una rutina, preparamos la alternativa del otro tamaño. */
    var alternativaRutina=null;
    if(best&&best.quiz_tipo==='rutina'&&Number(best.routine_steps||0)){
      var pasosAlternativos=Number(best.routine_steps)===3?4:3;
      var alternativas=filtrados
        .filter(function(p){ return p.quiz_tipo==='rutina'&&Number(p.routine_steps||0)===pasosAlternativos; })
        .map(function(p){ return scoreProduct(p,profile); })
        .sort(ranking);
      alternativaRutina=alternativas[0]||null;
    }

    /* Complementos — sin filtro de formato, mismo score */
    var complementos=prods
      .filter(function(p){ return p.quiz_tipo==='complemento'; })
      .filter(function(p){ return !profile.tipo_piel || productTags(p).indexOf(profile.tipo_piel)!==-1; })
      .map(function(p){ return scoreProduct(p,profile); })
      .filter(function(p){ return p._score>0; })
      .sort(ranking)
      .slice(0,4);

    return {
      profile:profile,
      allTags:allAnswerTags(answers),
      best:best,
      confianza:confianza,
      formato:usado,
      formatoPreferido:preferido,
      fallback:fallback,
      pasosDeseados:pasosDeseados,
      pasosRecomendados:best&&best.quiz_tipo==='rutina'?Number(best.routine_steps||0):0,
      fallbackPasos:fallbackPasos,
      alternativaRutina:alternativaRutina,
      candidatos:listaA,
      poolFiltrado:filtrados.length,
      complementos:complementos
    };
  }

  function customerTags(rec){
    var tags=['quiz-skinland','quiz-completado','quiz-version-'+VERSION].concat(rec.allTags||[]);
    if(rec.best&&rec.best.handle) tags.push('quiz-resultado-'+rec.best.handle);
    tags.push('quiz-formato-'+(rec.formato||'ninguno'));
    if(rec.pasosDeseados) tags.push('quiz-preferencia-'+rec.pasosDeseados+'-pasos');
    if(rec.pasosRecomendados) tags.push('quiz-resultado-'+rec.pasosRecomendados+'-pasos');
    tags.push('quiz-confianza-'+(rec.confianza||'ninguna'));
    if(!rec.best) tags.push('quiz-sin-match');
    return unique(tags.filter(Boolean));
  }

  function validEmail(email){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }

  function withShopifyCaptcha(form,callback){
    if(window.Shopify&&window.Shopify.captcha&&typeof window.Shopify.captcha.protect==='function'){
      try{ window.Shopify.captcha.protect(form,function(){ callback(); }); return; }catch(e){}
    }
    callback();
  }

  function saveShopifySubscriber(name,email,tags){
    return new Promise(function(resolve){
      var wrapper=$id(QID+'-customer-form');
      var form=wrapper?wrapper.querySelector('form'):null;
      var frame=$id(QID+'-shopify-target');
      if(!form||!frame){ resolve(false); return; }

      var fn=form.querySelector('[name="contact[first_name]"]');
      var em=form.querySelector('[name="contact[email]"]');
      var tg=form.querySelector('[name="contact[tags]"]');
      if(fn) fn.value=(name||'').split(' ')[0];
      if(em) em.value=email;
      if(tg) tg.value=tags.join(',');

      var finished=false, timer=null;
      function done(ok){
        if(finished) return;
        finished=true;
        if(timer) clearTimeout(timer);
        frame.onload=null;
        resolve(ok);
      }
      frame.onload=function(){
        try{
          var path=frame.contentWindow.location.pathname||'';
          done(path.indexOf('/challenge')===-1);
        }catch(e){ done(true); }
      };
      form.setAttribute('target',frame.name);
      withShopifyCaptcha(form,function(){
        try{ form.submit(); timer=setTimeout(function(){ done(true); },5000); }
        catch(e){ done(false); }
      });
    });
  }

  function klaviyoConfigured(){
    var cap=DATA.capture||{};
    return !!(cap.klaviyo_public_key&&cap.klaviyo_list_id);
  }

  function klaviyoRequest(path,payload){
    var cap=DATA.capture||{};
    return fetch('https://a.klaviyo.com'+path+'?company_id='+encodeURIComponent(cap.klaviyo_public_key),{
      method:'POST',
      headers:{ 'content-type':'application/vnd.api+json', 'revision':'2026-04-15' },
      body:JSON.stringify(payload)
    }).then(function(r){
      if(!r.ok) return r.text().then(function(txt){ throw new Error(txt||('HTTP '+r.status)); });
      return true;
    });
  }

  function subscribeKlaviyo(name,email,rec){
    if(!klaviyoConfigured()) return Promise.resolve(false);
    var cap=DATA.capture||{};
    var pr=rec.profile||{};
    var best=rec.best||{};
    /* Valores simples para Klaviyo: tipo de piel (grasa, seca, mixta, sensible), objetivos y sensibilidad (alta o ninguna) */
    var skinTypeSimple=(pr.tipo_piel||'').replace('tipo-piel-','');
    if(['grasa','seca','mixta','sensible'].indexOf(skinTypeSimple)===-1) skinTypeSimple='';
    var objetivos=[pr.objetivo_principal,pr.objetivo_secundario].filter(function(t){ return t&&t!=='objetivo-ninguno'; }).map(function(t){ return t.replace('objetivo-',''); });
    var sensibilidadSimple=(pr.sensibilidad==='sensibilidad-ninguna')?'ninguna':(pr.sensibilidad?'alta':'');
    var imagenAbs=String(best.image||''); if(imagenAbs.indexOf('//')===0) imagenAbs='https:'+imagenAbs;
    var properties={
      quiz_skin_type:(pr.tipo_piel||'').replace('tipo-piel-',''),
      quiz_primary_concern:(pr.objetivo_principal||'').replace('objetivo-',''),
      quiz_secondary_concern:(pr.objetivo_secundario||'').replace('objetivo-',''),
      quiz_sensitivity:(pr.sensibilidad||'').replace('sensibilidad-',''),
      quiz_routine_preference:pr.nivel_rutina||'',
      quiz_requested_steps:rec.pasosDeseados||0,
      quiz_recommended_steps:rec.pasosRecomendados||0,
      quiz_steps_fallback:!!rec.fallbackPasos,
      quiz_extra:pr.otros||[],
      quiz_format:rec.formato||'',
      quiz_confidence:rec.confianza||'',
      quiz_result_title:best.title||'',
      quiz_result_handle:best.handle||'',
      quiz_result_type:best.quiz_tipo||'',
      quiz_version:VERSION,
      /* Datos para los flujos de Klaviyo V3 */
      sl_tipo_piel:skinTypeSimple,
      sl_rec_handle:best.handle||'',
      sl_objetivos:objetivos,
      sl_sensibilidad:sensibilidadSimple
    };

    var subscriptionPayload={
      data:{
        type:'subscription',
        attributes:{
          custom_source:'Skinland Quiz',
          profile:{ data:{ type:'profile', attributes:{
            email:email, first_name:name, properties:properties,
            subscriptions:{ email:{ marketing:{ consent:'SUBSCRIBED' } } }
          }}}
        },
        relationships:{ list:{ data:{ type:'list', id:cap.klaviyo_list_id } } }
      }
    };

    var eventPayload={
      data:{
        type:'event',
        attributes:{
          unique_id:'skin-quiz-'+Date.now()+'-'+Math.random().toString(36).slice(2,9),
          properties:{
            QuizVersion:VERSION,
            AnswerTags:rec.allTags||[],
            Format:rec.formato||'',
            FormatPreferred:rec.formatoPreferido||'',
            FormatFallback:!!rec.fallback,
            RoutinePreference:(pr.nivel_rutina||''),
            RequestedRoutineSteps:rec.pasosDeseados||0,
            RecommendedRoutineSteps:rec.pasosRecomendados||0,
            RoutineStepsFallback:!!rec.fallbackPasos,
            Confidence:rec.confianza||'',
            PoolSize:rec.poolFiltrado||0,
            RecommendedProductID:best.id||'',
            RecommendedProductHandle:best.handle||'',
            RecommendedProductTitle:best.title||'',
            RecommendedProductURL:best.absolute_url||best.url||'',
            RecommendedProductImage:imagenAbs,
            RecommendedProductPrice:best.price||'',
            RecommendedProductPriceValue:best.price_value||0,
            RecommendedProductAvailable:best.available!==false,
            RecommendedVersion:best.version||'',
            SkinType:skinTypeSimple,
            MainGoal:(pr.objetivo_principal||'').replace('objetivo-',''),
            Sensitivity:sensibilidadSimple,
            RecommendedProductComparePrice:best.compare_price||'',
            RecommendedProductType:best.quiz_tipo||'',
            RecommendationScore:best._score||0
          },
          metric:{ data:{ type:'metric', attributes:{ name:cap.klaviyo_event_name||'Skin Quiz Completed' } } },
          profile:{ data:{ type:'profile', attributes:{ email:email, first_name:name, properties:properties } } }
        }
      }
    };

    return klaviyoRequest('/client/subscriptions',subscriptionPayload)
      .then(function(){ return klaviyoRequest('/client/events',eventPayload); })
      .then(function(){ return true; })
      .catch(function(err){ console.error('[Skinland Quiz] Klaviyo:',err); return false; });
  }


  /* ── Estilo conversación (chat) ── */
  /* Compra desde el resultado con el product-form nativo de Dawn (carro lateral y Section Rendering API).
     Botón principal: agregar el plan; la ficha queda como enlace secundario. La línea lleva _quiz (oculta) para medir. */
  function spinnerHTML(){ var t=document.getElementById(QID+'-spinner'); return t?t.innerHTML:'<div class="loading__spinner hidden"></div>'; }
  function comprarHTML(p){
    var esKit=p.quiz_tipo==='kit';
    var txt=T(esKit?'btn_kit':'btn_rutina', esKit?'Agregar el kit · [precio]':'Agregar la rutina · [precio]').replace('[precio]',p.price);
    var detalle='<a href="'+esc(p.url)+'" class="'+(p.variant_id?'slq-kit-detalle':'slq-kit-btn')+'" data-quiz-result="'+esc(p.handle)+'">'+esc(T('ver_recomendacion','Ver recomendación →'))+'</a>';
    if(!p.variant_id) return detalle;
    var accion=(window.routes&&window.routes.cart_add_url)||'/cart/add';
    var H='<div class="slq-comprar"><product-form class="slq-pf" data-hide-errors="false">';
    H+='<form method="post" action="'+esc(accion)+'" id="'+QID+'-comprar-'+Number(p.id)+'" accept-charset="UTF-8" class="form" enctype="multipart/form-data" novalidate="novalidate" data-type="add-to-cart-form">';
    H+='<input type="hidden" name="form_type" value="product"><input type="hidden" name="utf8" value="✓">';
    H+='<input type="hidden" name="id" value="'+Number(p.variant_id)+'"><input type="hidden" name="quantity" value="1"><input type="hidden" name="properties[_quiz]" value="'+VERSION+'">';
    H+='<div class="product-form__error-message-wrapper slq-pf-error" role="alert" hidden><span class="product-form__error-message"></span></div>';
    H+='<button type="submit" name="add" class="slq-kit-btn slq-pf-btn"><span>'+esc(txt)+'</span>'+spinnerHTML()+'</button>';
    H+='</form></product-form>'+detalle+'</div>';
    return H;
  }
  /* Después de agregar: el botón usado confirma; si Shopify devuelve error, el product-form lo muestra */
  function escucharCarro(){
    if(typeof subscribe==='undefined'||typeof PUB_SUB_EVENTS==='undefined') return;
    document.addEventListener('submit',function(e){ var f=e.target&&e.target.closest?e.target.closest('.slq-pf'):null; if(f) f.setAttribute('data-pendiente',''); },true);
    subscribe(PUB_SUB_EVENTS.cartUpdate,function(d){
      if(!d||d.source!=='product-form') return;
      document.querySelectorAll('.slq-pf[data-pendiente]').forEach(function(pf){
        pf.removeAttribute('data-pendiente');
        var s=pf.querySelector('button[type="submit"] span'); if(s) s.textContent=T('agregado','Listo, está en tu carro ✓');
        pf.classList.add('slq-pf--ok');
      });
    });
    subscribe(PUB_SUB_EVENTS.cartError,function(){ document.querySelectorAll('.slq-pf[data-pendiente]').forEach(function(pf){ pf.removeAttribute('data-pendiente'); }); });
  }
  function esc(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function chatNombre(){ return ROOT.dataset.chatNombre || 'Aly'; }
  function avatarTipo(){
    var t=ROOT.dataset.chatAvatar||'1';
    if(t==='letra') return 'letra';
    return '1';
  }
  /* Avatares dibujados (no son fotos): la Aly de Skinland. Parpadean, se balancean y mueven la boca mientras "escribe" */
  var AV_CARA='<ellipse class="av-cara" cx="50" cy="52" rx="23.5" ry="26"/>';
  var AV_RASGOS='<g class="av-ojos"><ellipse cx="40" cy="54" rx="3.3" ry="4.2"/><ellipse cx="60" cy="54" rx="3.3" ry="4.2"/><circle class="av-brilloojo" cx="41.3" cy="52.6" r="1.2"/><circle class="av-brilloojo" cx="61.3" cy="52.6" r="1.2"/></g><path class="av-pestana" d="M36.4 52.4l-2.2-1.6M63.6 52.4l2.2-1.6"/><path class="av-ceja" d="M34.5 46.5q5.5-3.2 11-1M54.5 45.5q5.5-2.2 11 1"/><ellipse class="av-rubor" cx="33.5" cy="61" rx="4.6" ry="2.6"/><ellipse class="av-rubor" cx="66.5" cy="61" rx="4.6" ry="2.6"/><path class="av-boca" d="M43.5 65q6.5 5.5 13 0"/>';
  var AV_CUERPO='<path class="av-ropa" d="M12 112c0-26 14-40 38-40s38 14 38 40z"/><path class="av-cuello" d="M42 64h16v13c-3 5-13 5-16 0z"/>';
  var AV_DESTELLOS='<g class="av-destellos"><path d="M10 16l1.5 3.4 3.4 1.5-3.4 1.5L10 26l-1.5-3.6L5 20.9l3.5-1.5z"/><path d="M91 54l1.2 2.7 2.7 1.2-2.7 1.2L91 62l-1.2-2.9-2.7-1.2 2.7-1.2z"/></g>';
  var AV={
    '1':{ atras:'<circle class="av-pelo" cx="26" cy="22" r="11"/><circle class="av-pelo" cx="74" cy="22" r="11"/><circle class="av-lazo" cx="26" cy="22" r="3.4"/><circle class="av-lazo" cx="74" cy="22" r="3.4"/><ellipse class="av-pelo" cx="50" cy="46" rx="31" ry="33"/><path class="av-pelo" d="M27 40c-3.5 13 .5 28 7 38c-2.5-12-3-26-1-38z"/><path class="av-pelo" d="M73 40c3.5 13-.5 28-7 38c2.5-12 3-26 1-38z"/>',
      frente:'<path class="av-pelo" d="M24.5 50C23.5 31 35 19.5 50 19.5S76.5 31 75.5 50C73 41 67 36.5 59 36C55 40.5 45 40.5 41 36C33 36.5 27 41 24.5 50z"/><path class="av-mecha" d="M46 24c-.5 4-2.5 7-5.5 9.5M54 24c.5 4 2.5 7 5.5 9.5"/>',
      extra:'<path class="av-estrella" d="M71 35l1.7 3.5 3.9.5-2.8 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.8-2.7 3.9-.5z"/>' },
  };
  /* Mano que saluda: aparece y se mueve solo cuando llega el saludo (y nunca con movimiento reducido) */
  var AV_MANO='<g class="av-mano"><path class="av-ropa" d="M73 106l5-26c2-4 9-4 11 0l3 26z"/><rect class="av-cara" x="74.6" y="53" width="4.2" height="13" rx="2.1"/><rect class="av-cara" x="78.6" y="51" width="4.2" height="14" rx="2.1"/><rect class="av-cara" x="82.6" y="51.5" width="4.2" height="14" rx="2.1"/><rect class="av-cara" x="86.4" y="54" width="4" height="12" rx="2"/><ellipse class="av-cara" cx="73.5" cy="69" rx="2.4" ry="4.2" transform="rotate(-30 73.5 69)"/><ellipse class="av-cara" cx="82.5" cy="68" rx="8.2" ry="8"/></g>';
  function avatarHTML(tamano){
    var foto=ROOT.dataset.chatFoto, t=avatarTipo();
    if(foto) return '<span class="slqc-av slqc-av--'+tamano+' slqc-av--foto" aria-hidden="true"><img src="'+esc(foto)+'" alt=""></span>';
    if(t==='letra') return '<span class="slqc-av slqc-av--'+tamano+' slqc-av--letra" aria-hidden="true">'+esc(chatNombre().charAt(0))+'</span>';
    var v=AV[t];
    var S='<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g class="av-cuerpo">'+AV_CUERPO+'<g class="av-cabeza">'+v.atras+AV_CARA+v.frente+AV_RASGOS+v.extra+'</g>'+AV_MANO+'</g>'+AV_DESTELLOS+'</svg>';
    return '<span class="slqc-av slqc-av--'+tamano+' slqc-av--v'+t+'" aria-hidden="true">'+S+'</span>';
  }
  function chatSaluda(rootId){
    var r=$id(rootId); if(!r||SIN_MOVIMIENTO) return;
    r.classList.remove('slqc--saluda'); void r.offsetWidth; r.classList.add('slqc--saluda');
    setTimeout(function(){ r.classList.remove('slqc--saluda'); },2800);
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
  function chatHora(){ var d=new Date(); return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); }
  /* La ventana ocupa lo que queda de pantalla bajo el encabezado del sitio (y se ajusta con el teclado) */
  function chatMedir(){
    var w=$id(QID+'-wrap'), inl=$id(QID+'-inline-content'); if(!w||!inl) return;
    var alto=(window.visualViewport?window.visualViewport.height:window.innerHeight)-w.getBoundingClientRect().top;
    w.style.setProperty('--slqc-alto',Math.max(380,Math.floor(alto))+'px');
  }
  function chatKeep(rootId){
    var c=$id(rootId+'-cuerpo'); if(!c) return;
    c.scrollTo({ top:c.scrollHeight, behavior: SIN_MOVIMIENTO?'auto':'smooth' });
  }
  function chatHabla(rootId,on){
    var r=$id(rootId); if(r) r.classList.toggle('slqc--habla',!!on);
    var e=r&&r.querySelector('.slqc-estado'); if(!e) return;
    if(!e.dataset.base) e.dataset.base=e.textContent;
    e.textContent=on?T('chat_escribiendo','escribiendo…'):e.dataset.base;
  }
  function chatMsg(rootId,who,html){
    var h=$id(rootId+'-hilo'); if(!h) return null;
    var prev=h.lastElementChild;
    var d=document.createElement('div');
    d.className='slqc-msg slqc-msg--'+who+((prev&&prev.classList.contains('slqc-msg--'+who))?' slqc-msg--seguido':'');
    var hora=html.indexOf('slqc-escribiendo')===-1?'<span class="slqc-hora">'+chatHora()+(who==='yo'?' <b class="slqc-visto">✓✓</b>':'')+'</span>':'';
    d.innerHTML='<div class="slqc-burbuja">'+html+hora+'</div>';
    h.appendChild(d); chatKeep(rootId); return d;
  }
  function chatTyping(rootId,cb,ms){
    if(SIN_MOVIMIENTO){ cb(); return; }
    var d=chatMsg(rootId,'aly','<span class="slqc-escribiendo" aria-label="'+esc(chatNombre())+' está escribiendo"><i></i><i></i><i></i></span>');
    chatHabla(rootId,true);
    setTimeout(function(){ if(d&&d.parentNode) d.parentNode.removeChild(d); chatHabla(rootId,false); cb(); },ms||2200);
  }
  function chatProgress(rootId,done){
    var total=(DATA.steps||[]).length+1;
    var pf=$id(rootId+'-pf'), pl=$id(rootId+'-pl');
    if(pf) pf.style.width=Math.round((done/total)*100)+'%';
    if(pl) pl.textContent=Math.min(done+1,total)+' / '+total;
  }
  function chatBackBtn(rootId){ return '<button type="button" class="slqc-volver" onclick="'+NS+'Q.chatBack(\''+rootId+'\')">'+T('atras','← Atrás')+'</button>'; }
  function chatAsk(rootId,i,instant){
    var steps=DATA.steps||[], step=steps[i], it=instOf(rootId), tray=$id(rootId+'-bandeja');
    if(!step||!tray) return;
    state[it].cur=i; chatProgress(rootId,i); tray.innerHTML='';
    function show(){
      chatMsg(rootId,'aly','<strong>'+step.heading+'</strong>'+(step.sub?'<span class="slqc-sub">'+step.sub+'</span>':''));
      var H='<div class="slqc-resp-cab"><span>'+T('chat_responde','Tu respuesta')+'</span><span>'+T('chat_toca','Toca una opción')+' ↓</span></div><div class="slqc-ops'+(step.options.length>=4?' slqc-ops--muchas':'')+'" role="group" aria-label="'+esc(step.heading.replace(/<[^>]+>/g,''))+'">';
      step.options.forEach(function(opt,k){
        H+='<button type="button" class="slqc-op" onclick="'+NS+'Q.chatPick(\''+rootId+'\','+i+','+k+')"><span class="slqc-op__t">'+opt.label+'</span>'+(opt.desc?'<span class="slqc-op__d">'+opt.desc+'</span>':'')+'</button>';
      });
      H+='</div>';
      if(i>0) H+=chatBackBtn(rootId);
      tray.innerHTML=H; tray.scrollTop=0;
      chatKeep(rootId);
    }
    if(instant) show(); else chatTyping(rootId,show);
  }
  function chatCargarForm(){
    /* El formulario protegido con hCaptcha se carga recién al llegar al paso del correo, para que su insignia no aparezca antes */
    if($id(QID+'-customer-form')) return;
    var tpl=$id(QID+'-form-tpl'); if(!tpl||!tpl.content) return;
    document.body.appendChild(tpl.content.cloneNode(true));
  }
  function chatCapture(rootId,instant){
    chatCargarForm();
    var steps=DATA.steps||[], cap=DATA.capture||{}, it=instOf(rootId), tray=$id(rootId+'-bandeja');
    if(!tray) return;
    state[it].cur=steps.length; chatProgress(rootId,steps.length); tray.innerHTML='';
    function show(){
      chatMsg(rootId,'aly','<strong>'+conNombre(cap.heading||'Recibe tu rutina en tu correo')+'</strong><span class="slqc-sub">'+conNombre(cap.sub||'Escribe tus datos y te enviamos tu recomendación, más consejos de skincare.')+'</span>');
      var H='<div class="slqc-resp-cab"><span>'+T('chat_responde','Tu respuesta')+'</span><span>'+(NOMBRE?esc(T('chat_escribe_correo','Escribe tu correo')):T('chat_escribe','Escribe tus datos'))+' ↓</span></div><div class="slqc-form">';
      if(!NOMBRE) H+='<input class="slq-input" type="text" id="'+rootId+'-name" aria-label="'+T('nombre','Nombre')+'" placeholder="'+T('nombre_ph','Tu nombre')+'" autocomplete="given-name">';
      H+='<input class="slq-input" type="email" id="'+rootId+'-em" aria-label="'+T('email','Email')+'" placeholder="'+T('email_ph','tu@email.com')+'" autocomplete="email" inputmode="email">';
      H+='<label class="slq-consent"><input type="checkbox" id="'+rootId+'-consent-em" onchange="'+NS+'Q.onConsent(\''+rootId+'\',\'em\')"><span>'+(cap.consent_text||'Acepto recibir comunicaciones de Skinland. Me puedo dar de baja cuando quiera.')+'</span></label>';
      H+='<p class="slq-consent-error" id="'+rootId+'-consent-err-em">'+T('consent_error','Debes aceptar para continuar.')+'</p>';
      H+='<button class="slq-btn slq-btn--primary slqc-enviar" id="'+rootId+'-submit" onclick="'+NS+'Q.submitCapture(\''+rootId+'\')">'+T('ver_rutina','Recibir mi rutina →')+'</button>';
      H+='<div class="slqc-form__pie">'+chatBackBtn(rootId)+'<button class="slq-skip" onclick="'+NS+'Q.showResults(\''+rootId+'\',null)">'+T('sin_datos','Ver resultados sin dejar datos')+'</button></div></div>';
      tray.innerHTML=H; tray.scrollTop=0;
      chatKeep(rootId);
    }
    if(instant) show(); else chatTyping(rootId,show);
  }
  function chatStart(rootId){
    var it=instOf(rootId), h=$id(rootId+'-hilo'), tray=$id(rootId+'-bandeja');
    /* Si vuelve a empezar y ya dio su nombre, no se lo pedimos otra vez */
    var pedir=!!T('pide_nombre','')&&!NOMBRE;
    state[it]={cur:0,answers:{},pidio:pedir};
    if(h) h.innerHTML=''; if(tray) tray.innerHTML='';
    chatProgress(rootId,0);
    var pl=$id(rootId+'-pl'); if(pedir&&pl) pl.textContent='';
    var saludo=ROOT.dataset.chatSaludo;
    function primera(){ if((DATA.steps||[]).length) chatAsk(rootId,0,SIN_MOVIMIENTO&&!pedir); }
    function luego(){ if(pedir) chatTyping(rootId,function(){ chatMsg(rootId,'aly',esc(T('pide_nombre',''))); chatPideNombre(rootId); },1500); else primera(); }
    if(!saludo){ luego(); return; }
    chatTyping(rootId,function(){ chatMsg(rootId,'aly',esc(saludo)); chatSaluda(rootId); setTimeout(luego,SIN_MOVIMIENTO?0:900); },1400);
  }
  function chatPideNombre(rootId){
    var tray=$id(rootId+'-bandeja'); if(!tray) return;
    var H='<div class="slqc-resp-cab"><span>'+T('chat_responde','Tu respuesta')+'</span><span>'+esc(T('chat_escribe_nombre','Escribe tu nombre'))+' ↓</span></div>';
    H+='<form class="slqc-form slqc-nombre" novalidate onsubmit="'+NS+'Q.nombre(\''+rootId+'\');return false;">';
    H+='<input class="slq-input" type="text" id="'+rootId+'-nom" aria-label="'+esc(T('nombre','Nombre'))+'" placeholder="'+esc(T('nombre_ph','Tu nombre'))+'" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" maxlength="40">';
    H+='<button type="submit" class="slq-btn slq-btn--primary slqc-enviar">'+esc(T('nombre_seguir','Seguir →'))+'</button>';
    H+='<button type="button" class="slq-skip" onclick="'+NS+'Q.nombre(\''+rootId+'\',true)">'+esc(T('nombre_saltar','Prefiero no decirlo'))+'</button>';
    H+='</form>';
    tray.innerHTML=H; tray.scrollTop=0; chatKeep(rootId);
    /* En computador queda listo para escribir; en celular el teclado se abre recién cuando la persona toca */
    if(window.matchMedia&&window.matchMedia('(pointer: fine)').matches){ var i=$id(rootId+'-nom'); if(i) i.focus({ preventScroll:true }); }
  }
  /* Al volver atrás se rehace el hilo: saludo, nombre y respuesta de Aly, sin animación */
  function chatIntroHistorial(rootId){
    var saludo=ROOT.dataset.chatSaludo, hola=T('hola_nombre','');
    if(saludo) chatMsg(rootId,'aly',esc(saludo));
    if(!state[instOf(rootId)].pidio) return;
    chatMsg(rootId,'aly',esc(T('pide_nombre','')));
    chatMsg(rootId,'yo',esc(NOMBRE||T('nombre_saltar','Prefiero no decirlo')));
    if(hola) chatMsg(rootId,'aly',conNombre(esc(hola)));
  }
  function buildChatHTML(rootId){
    var total=(DATA.steps||[]).length+1;
    var salir=ROOT.dataset.chatSalir||'/';
    var H='<div class="slq-root slqc" id="'+rootId+'">';
    H+='<div class="slqc-top"><a class="slqc-salir" href="'+esc(salir)+'" aria-label="Salir del test"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>'+avatarHTML('grande')+'<div class="slqc-quien"><strong>'+esc(chatNombre())+'</strong><span class="slqc-estado">'+T('chat_rol','Asistente de Skinland')+'</span></div><span class="slq-prog-label" id="'+rootId+'-pl">1 / '+total+'</span></div>';
    H+='<div class="slq-prog-bar slqc-barra"><div class="slq-prog-fill" id="'+rootId+'-pf" style="width:0%"></div></div>';
    H+='<div class="slqc-cuerpo" id="'+rootId+'-cuerpo">';
    H+='<div class="slqc-hilo" id="'+rootId+'-hilo" role="log" aria-live="polite"></div>';
    H+='<div class="slq-results" id="'+rootId+'-res"><div class="slq-results-hdr">';
    H+='<h2 class="slq-results-heading">'+DATA.results.heading+'</h2><p class="slq-results-sub">'+DATA.results.sub+'</p></div>';
    H+='<div id="'+rootId+'-success"></div><div id="'+rootId+'-rc"></div>';
    H+='<button class="slq-restart" onclick="'+NS+'Q.restart(\''+rootId+'\')">'+T('reiniciar','Empezar de nuevo')+'</button>';
    H+='</div></div>';
    H+='<div class="slqc-bandeja" id="'+rootId+'-bandeja"></div></div>';
    return H;
  }

  window[NS+'Q'] = {
    nombre: function(rootId,saltar){
      var inp=$id(rootId+'-nom'), tray=$id(rootId+'-bandeja');
      var n=saltar?'':limpiarNombre(inp&&inp.value);
      if(!saltar&&!n){ if(inp){ inp.classList.add('error'); inp.focus(); } return; }
      if(inp) inp.blur();
      NOMBRE=n; if(tray) tray.innerHTML='';
      chatMsg(rootId,'yo',esc(n||T('nombre_saltar','Prefiero no decirlo')));
      var hola=T('hola_nombre','');
      function primera(){ if((DATA.steps||[]).length) chatAsk(rootId,0); }
      if(!hola){ primera(); return; }
      chatTyping(rootId,function(){ chatMsg(rootId,'aly',conNombre(esc(hola))); setTimeout(primera,SIN_MOVIMIENTO?0:Math.min(3500,Math.max(1400,hola.length*35))); },1500);
    },
    chatPick: function(rootId,i,k){
      var steps=DATA.steps||[], step=steps[i], it=instOf(rootId), tray=$id(rootId+'-bandeja');
      if(!step||!step.options[k]) return;
      var opt=step.options[k];
      if(tray) tray.innerHTML='';
      chatMsg(rootId,'yo',opt.label);
      state[it].answers[step.id]=[opt.tag];
      var reply=(step.replies||{})[opt.tag];
      function seguir(){ if(i<steps.length-1) chatAsk(rootId,i+1); else chatCapture(rootId); }
      if(reply) chatTyping(rootId,function(){ chatMsg(rootId,'aly',conNombre(esc(reply))); setTimeout(seguir,SIN_MOVIMIENTO?0:Math.min(5000,Math.max(2200,reply.length*45))); },2200);
      else seguir();
    },
    chatBack: function(rootId){
      var steps=DATA.steps||[], it=instOf(rootId), h=$id(rootId+'-hilo');
      var target=Math.max(0,Math.min(state[it].cur,steps.length)-1);
      for(var j=target;j<steps.length;j++) delete state[it].answers[steps[j].id];
      if(h) h.innerHTML='';
      chatIntroHistorial(rootId);
      for(var n=0;n<target;n++){
        var st=steps[n], tag=(state[it].answers[st.id]||[])[0], lab='';
        st.options.forEach(function(o){ if(o.tag===tag) lab=o.label; });
        chatMsg(rootId,'aly','<strong>'+st.heading+'</strong>'+(st.sub?'<span class="slqc-sub">'+st.sub+'</span>':''));
        chatMsg(rootId,'yo',lab);
        var rp=(st.replies||{})[tag]; if(rp) chatMsg(rootId,'aly',conNombre(esc(rp)));
      }
      chatAsk(rootId,target,true);
    },
    onConsent: function(rootId,panel){
      var cb=$id(rootId+'-consent-'+panel), err=$id(rootId+'-consent-err-'+panel);
      if(cb&&cb.checked&&err) err.classList.remove('show');
    },
    submitCapture: function(rootId){
      var it=instOf(rootId);
      var nameEl=$id(rootId+'-name'), emEl=$id(rootId+'-em');
      var name=nameEl?nameEl.value.trim():NOMBRE;
      var email=emEl?emEl.value.trim():'';
      var cb=$id(rootId+'-consent-em'), err=$id(rootId+'-consent-err-em');

      if(!name){ if(nameEl){ nameEl.classList.add('error'); nameEl.focus(); } return; }
      if(nameEl) nameEl.classList.remove('error');
      if(!validEmail(email)){ if(emEl){ emEl.classList.add('error'); emEl.focus(); } return; }
      if(emEl) emEl.classList.remove('error');
      if(!cb||!cb.checked){ if(err) err.classList.add('show'); if(cb) cb.focus(); return; }
      if(err) err.classList.remove('show');

      var rec=calculateRecommendation(it);
      var tags=customerTags(rec);
      var btn=$id(rootId+'-submit');
      if(btn){ btn.disabled=true; btn.textContent=T('guardando','Guardando...'); }

      var self=this;
      saveShopifySubscriber(name,email,tags)
      .then(function(shopifyOk){
        return subscribeKlaviyo(name,email,rec)
          .then(function(klaviyoOk){ return [shopifyOk,klaviyoOk]; })
          .catch(function(){ return [shopifyOk,false]; });
      })
      .then(function(results){
        if(btn){ btn.disabled=false; btn.textContent=T('ver_rutina','Recibir mi rutina →'); }
        self.showResults(rootId,{ name:name, email:email, shopifyOk:!!results[0], klaviyoOk:!!results[1] });
      })
      .catch(function(){
        if(btn){ btn.disabled=false; btn.textContent=T('ver_rutina','Recibir mi rutina →'); }
        self.showResults(rootId,{ name:name, email:email, shopifyOk:false, klaviyoOk:false });
      });
    },
    showResults: function(rootId,status){
      NOMBRE=(status&&status.name?limpiarNombre(status.name):'')||NOMBRE||'';
      var it=instOf(rootId), steps=DATA.steps||[], total=steps.length+1;
      var pf=$id(rootId+'-pf'), pl=$id(rootId+'-pl');
      if(pf) pf.style.width='100%';
      if(pl) pl.textContent='✓ Listo';

      var res=$id(rootId+'-res');
      if(res) res.classList.add('slq-results--on');
      var rootEl=$id(rootId); if(rootEl) rootEl.classList.add('slqc--fin');

      var sc=$id(rootId+'-success');
      if(sc) sc.innerHTML='';

      if(sc&&status){
        var who=status.name?', '+esc(status.name.split(' ')[0]):'';
        var msg='';
        if(status.klaviyoOk&&(DATA.capture||{}).email_flow_active){
          msg='Tu recomendación fue registrada y la enviaremos a <b>'+esc(status.email)+'</b>. Revisa también promociones o spam.';
        }else if(status.shopifyOk||status.klaviyoOk){
          msg='Guardamos tu perfil correctamente con el email <b>'+esc(status.email)+'</b>. Tu recomendación aparece a continuación.';
        }else{
          msg='Tu recomendación está lista, pero no pudimos confirmar el registro del email. Intenta nuevamente más tarde.';
        }
        if((DATA.capture||{}).debug_mode){
          msg+='<small style="display:block;margin-top:8px;opacity:.65">Prueba técnica — Shopify: '+(status.shopifyOk?'OK':'ERROR')+' · Klaviyo: '+(status.klaviyoOk?'OK':'NO CONFIGURADO / ERROR')+'</small>';
        }
        sc.innerHTML='<div class="slq-success-msg"><strong>✓ ¡Listo'+who+'!</strong>'+msg+'</div>';
      }

      var hd=document.querySelector('#'+rootId+'-res .slq-results-heading'), sb=document.querySelector('#'+rootId+'-res .slq-results-sub');
      if(hd) hd.innerHTML=conNombre(DATA.results.heading); if(sb) sb.innerHTML=conNombre(DATA.results.sub);
      var rc=$id(rootId+'-rc');
      if(rc) rc.innerHTML=this._calcResults(it);
      scrollTop(rootId);
    },
    _calcResults: function(it){
      var rec=calculateRecommendation(it);
      var best=rec.best;
      var R=DATA.results||{};
      var H='';

      if(best){
        H+='<div class="slq-kit" data-sl-color="'+(best.color||'menta')+'">';
        if(best.image) H+='<img src="'+best.image+'" alt="'+best.alt+'" loading="lazy">';
        H+='<div class="slq-kit-body">';
        var resultTag = 'Rutina recomendada';

if(best.quiz_tipo === 'kit'){
  resultTag = 'Kit recomendado';
}
else if(best.quiz_tipo === 'rutina' && Number(best.routine_steps) === 3){
  resultTag = 'Rutina recomendada';
}
else if(best.quiz_tipo === 'rutina' && Number(best.routine_steps) === 4){
  resultTag = 'Rutina recomendada';
}
        H+='<p class="slq-kit-tag">'+resultTag+'</p>';
        H+='<h3 class="slq-kit-title">'+best.title+'</h3>';

        var razones=(best._why||[]).map(function(w){ return humanTag(w.tag); });
        var whyTxt;
        if(rec.confianza==='fuerte')       whyTxt=(R.copy_fuerte||'La elegimos porque está formulada exactamente para tu perfil.');
        else if(rec.confianza==='parcial') whyTxt=(R.copy_parcial||'Es lo más cercano a tu perfil dentro de lo que tenemos hoy.');
        else                               whyTxt=(R.copy_base||'No tenemos una rutina formulada para ese objetivo, pero esta es la base correcta para tu tipo de piel. Escríbenos y vemos qué sumarle.');
        if(rec.confianza!=='base'){
          if(razones.length===1) whyTxt+=' Se enfoca en '+razones[0]+'.';
          else if(razones.length>1) whyTxt+=' Se enfoca en '+razones[0]+', y de paso en '+razones.slice(1).join(', ')+'.';
        }
        H+='<p class="slq-kit-why">'+conNombre(whyTxt)+'</p>';

        if(best.description) H+='<p class="slq-kit-desc">'+best.description+'</p>';

        H+='<div class="slq-kit-foot"><div class="slq-kit-prices">';
        H+='<span class="slq-kit-price">'+best.price+'</span>';
        if(best.suma&&best.ahorro) H+='<span class="sl-sticker">'+T('ahorras','Ahorras [ahorro]').replace('[ahorro]','\u2212'+best.ahorro)+'</span>';
        H+='</div>';
        if(best.suma&&best.ahorro) H+='<p class="slq-kit-ahorro"><span class="slq-kit-compare">'+T('por_separado','Si compras los productos por separado pagarías')+' <s>'+best.suma+'</s></span></p>';
        H+=comprarHTML(best);
        H+='</div></div></div>';

        if(rec.alternativaRutina){
          var alt=rec.alternativaRutina, mas=Number(alt.routine_steps)>Number(best.routine_steps);
          var tit=T(mas?'alt_titulo_completa':'alt_titulo_simple',mas?'Rutina Esencial · [pasos] pasos':'Rutina Express · [pasos] pasos').replace(/\[pasos\]/g,alt.routine_steps);
          H+='<div class="slq-routine-alt" data-sl-color="'+(best.color||'menta')+'">';
          H+='<div class="slq-routine-alt-copy"><span class="slq-routine-alt-label">'+T(mas?'alt_label_completa':'alt_label_simple',mas?'Si quieres una rutina más completa, también puedes elegir':'Si prefieres algo más corto y simple, también puedes elegir')+'</span>';
          H+='<strong class="slq-routine-alt-title">'+tit+'</strong>';
          H+='<span class="slq-routine-alt-price">'+alt.price+'</span></div>';
          H+='<a class="slq-routine-alt-btn" href="'+alt.url+'">'+T('alt_boton','Ver rutina →')+'</a></div>';
        }
      } else {
        H+='<div class="slq-no-results">';
        H+='<h3>'+(R.no_match_heading||'Tu perfil necesita algo más específico')+'</h3>';
        H+='<p>'+(R.no_match_text||'Con tus respuestas no encontramos una rutina o kit que calce del todo.')+'</p>';
        H+='<a href="'+(R.no_match_url||'/collections/all')+'">'+(R.no_match_cta||'Explorar productos →')+'</a>';
        H+='</div>';
      }

      if(rec.complementos.length){
        H+='<p class="slq-prods-label">Complementos opcionales para tu perfil</p>';
        H+='<div class="slq-prods-grid">';
        rec.complementos.forEach(function(p,idx){
          H+='<a href="'+p.url+'" class="slq-prod">';
          if(p.image) H+='<img class="slq-prod-media" src="'+p.image+'" alt="'+p.alt+'" loading="lazy">';
          H+='<div class="slq-prod-info">';
          if(idx===0) H+='<span class="slq-prod-badge">Mejor match</span>';
          H+='<p class="slq-prod-vendor">'+(p.vendor||'Skinland')+'</p>';
          H+='<p class="slq-prod-name">'+p.title+'</p>';
          H+='<div class="slq-prod-prices">';
          H+='<span class="slq-prod-price">'+p.price+'</span>';
          H+='</div></div></a>';
        });
        H+='</div>';
      }

      if(R.wa_url){
        H+='<div class="slq-wa"><strong class="slq-wa__t">'+conNombre(R.wa_titulo||'')+'</strong><p class="slq-wa__p">'+conNombre(R.wa_texto||'')+'</p><a class="slq-btn slq-btn--primary slq-wa__b" href="'+esc(waConResultado(R.wa_url,best&&best.title))+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/></svg>'+esc(R.wa_boton||'WhatsApp')+'</a></div>';
      }

      if((DATA.capture||{}).debug_mode){
        var pr=rec.profile||{};
        var dbg='MOTOR v14 — diagnóstico\n';
        dbg+='tipo de piel      : '+(pr.tipo_piel||'—')+'\n';
        dbg+='objetivo principal: '+(pr.objetivo_principal||'—')+'\n';
        dbg+='objetivo secund.  : '+(pr.objetivo_secundario||'—')+'\n';
        dbg+='sensibilidad      : '+(pr.sensibilidad||'—')+'\n';
        dbg+='preferencia       : '+(pr.nivel_rutina||'—')+'\n';
        dbg+='formato preferido : '+rec.formatoPreferido+(rec.fallback?' → fallback a '+rec.formato:'')+'\n';
        dbg+='pasos solicitados : '+(rec.pasosDeseados||'—')+(rec.fallbackPasos?' → no disponibles, se usó fallback':'')+'\n';
        dbg+='pasos resultado   : '+(rec.pasosRecomendados||'—')+'\n';
        dbg+='pool tras filtro  : '+rec.poolFiltrado+' producto(s)\n';
        dbg+='confianza         : '+rec.confianza+'\n\n';
        dbg+='ranking:\n';
        (rec.candidatos||[]).forEach(function(c,i){
          dbg+='  '+(i+1)+'. '+c.title+'  ['+c.quiz_tipo+']  score '+c._score+'  esp '+c._especificidad+'\n';
          (c._why||[]).forEach(function(w){ dbg+='       +'+w.pts+'  '+w.tag+(w.core?'  (principal)':'')+'\n'; });
        });
        if(!(rec.candidatos||[]).length) dbg+='  (ninguno sobrevivió al filtro de tipo de piel + formato)\n';
        H+='<div class="slq-debug">'+dbg.replace(/</g,'&lt;')+'</div>';
      }

      return H;
    },
    restart: function(rootId){
      var rEl=$id(rootId); if(rEl) rEl.classList.remove('slqc--fin');
      var sc0=$id(rootId+'-success'), res0=$id(rootId+'-res');
      if(sc0) sc0.innerHTML=''; if(res0) res0.classList.remove('slq-results--on');
      chatStart(rootId);
    }
  };

  function init(){
    try { DATA=JSON.parse($id(QID+'-data').textContent); }
    catch(e){ DATA={steps:[],products:[],capture:{},results:{heading:'Resultados',sub:''}}; }
    var inlineEl=$id(QID+'-inline-content');
    if(inlineEl){
      state.inline={cur:0,answers:{}}; inlineEl.innerHTML=buildChatHTML(QID+'-inline');
      if(ROOT.dataset.flotante==='1'){
        document.documentElement.classList.add('slqc-bloqueado'); window.scrollTo(0,0);
        chatMedir(); window.addEventListener('resize',chatMedir);
        if(window.visualViewport) window.visualViewport.addEventListener('resize',chatMedir);
      }
      chatStart(QID+'-inline');
    }
  }

  document.addEventListener('DOMContentLoaded',escucharCarro);
  document.addEventListener('DOMContentLoaded',init);
  document.addEventListener('shopify:section:load',function(e){
    if(e.detail&&e.detail.sectionId===ROOT.dataset.sectionId) init();
  });
})();
