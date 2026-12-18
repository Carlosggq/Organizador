/* Accesos directos para la app Atajos de iOS (finanzas.html y negocios.html).
   Los datos llegan en el fragmento de la URL (#accion=...), que no se envía al servidor.
   Aquí solo se leen y validan; guardar lo decide siempre la persona desde el formulario. */
window.Atajos = (function () {
  'use strict';

  const sinAcentos = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const clave = v => sinAcentos(v).toLowerCase().replace(/\s+/g, ' ').trim();

  function limpiar(v, max) {
    return String(v || '').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
  }

  function opcion(v, validas) {
    const c = clave(v);
    return validas.includes(c) ? c : '';
  }

  /* "120", "1,250.50", "$ 99.9", "120,50" -> número; cualquier otra cosa -> '' */
  function monto(v) {
    let s = String(v || '').replace(/\s|\$|mxn/gi, '');
    if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replace(/,/g, '');
    else if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return '';
    const n = Number(s);
    return n > 0 && n < 10000000 ? n : '';
  }

  /* ---------- Texto de un aviso del banco. Regla conservadora: ante la duda, vacío ---------- */
  // (se comparan sin acentos y en minúsculas)
  // Nada de esto es un movimiento consumado.
  const NO_ES_MOVIMIENTO = /rechaz|declinad|denegad|cancelad|\bno (fue |se |ha sido )?(aprob|autoriz|realiz|proces|pudo|exitos)|fondos insuficientes|sin fondos|intento|responde (si|no|1|2)\b|devolu|devolvi|reembols|reverso|contracargo|bonificac|codigo de (verificacion|seguridad|confirmacion)|tu codigo|token|clave dinamica|contrasena|para (autorizar|confirmar)|promocion|\bpromo\b|descuento|aprovecha|participa|\bgana\b|estado de cuenta|fecha (limite|de corte)|pago minimo|no generar intereses|\bvence\b/;
  const GASTO = /\b(compra|compraste|cargo|pagaste|consumo|retiro|retiraste|enviaste|transferiste)\b/;
  const PAGO = /\bpago\b|transferencia enviada/;
  const INGRESO = /\b(abono|deposito|depositaron|recibiste|recibida|recibido|recibimos|nomina)\b|a tu favor|\bte (envio|enviaron|transfirio|transfirieron|deposito|pago)\b/;
  const NO_COMERCIO = /^(tu|su|cuenta|tarjeta|tdc|tdd|linea|comercio|internet|cajero|efectivo|meses|pesos|mxn|caso|app)\b/;

  /* El único importe marcado como pesos ($, MXN, pesos) que no sea saldo, límite, etc. */
  function importeDe(t) {
    const hallados = new Set();
    const re = /\d+(?:[.,]\d+)*/g;
    let m;
    while ((m = re.exec(t)) !== null) {
      const antes = sinAcentos(t.slice(0, m.index)).toLowerCase();
      const despues = sinAcentos(t.slice(m.index + m[0].length)).toLowerCase();
      if (!/(\$|mxn)\s*$/.test(antes) && !/^\s*(mxn\b|m\.n\.|pesos\b)/.test(despues)) continue;
      if (/(saldo|disponible|limite|linea de credito|deuda|adeudo|cashback|puntos|comision)[^\d$]{0,20}(\$|mxn)?\s*$/.test(antes)) continue;
      if (/^\s*(mxn|m\.n\.|pesos)?\s*(disponibles?|de saldo)\b/.test(despues)) continue;
      // Moneda extranjera o formato raro: no se adivina.
      if (/\b(us|usd|eur)\s*\$?\s*$/.test(antes) || /^\s*(usd|eur|dls|dlls|dolares)/.test(despues)) return '';
      if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(m[0])) return '';
      hallados.add(monto(m[0]));
    }
    return hallados.size === 1 ? [...hallados][0] : '';
  }

  /* "en OXXO ..." o "Comercio: OXXO". El nombre debe empezar con mayúscula o número y ser el único */
  function comercioDe(t) {
    const re = /(?:\b(?:en|En|EN)\s+|\b(?:[Cc]omercio|COMERCIO)\s*:?\s*)([A-ZÁÉÍÓÚÑ0-9][^,;:$|]*?)(?=\s*(?:$|[,;:$|]|\.(?:\s|$))|\s+(?:con|CON|el|por|POR|a las|A LAS|[Tt]arjeta|TARJETA|[Tt]erminaci[oó]n|TERMINACI[OÓ]N|TDC|TDD|[Ff]echa|FECHA|[Ss]aldo|SALDO)\b|\s+\d{1,2}[\/-](?:\d|[A-Za-z]{3}))/g;
    const hallados = new Set();
    let m;
    while ((m = re.exec(t)) !== null) {
      const nombre = m[1].replace(/[\s.*-]+$/, '').trim();
      if (nombre.length < 2 || nombre.length > 40) continue;
      if (/^[\d\s./-]+(meses|msi|pagos)?$/i.test(nombre) || NO_COMERCIO.test(clave(nombre))) continue;
      hallados.add(nombre);
    }
    return hallados.size === 1 ? [...hallados][0] : '';
  }

  function datosDeBanco(texto, esVenta) {
    const vacio = { monto: '', comercio: '' };
    const t = String(texto || '').replace(/[\r\n]+/g, ' | ').replace(/\s+/g, ' ').trim();
    const plano = clave(t);
    if (!t || NO_ES_MOVIMIENTO.test(plano)) return vacio;
    // Una venta es dinero que entra; una compra o gasto, dinero que sale.
    const sirve = esVenta
      ? INGRESO.test(plano) && !GASTO.test(plano)
      : (GASTO.test(plano) || PAGO.test(plano)) && !INGRESO.test(plano);
    if (!sirve) return vacio;
    return { monto: importeDe(t), comercio: esVenta ? '' : comercioDe(t) };
  }

  /* ---------- URL ---------- */
  function leer(hash) {
    let s = String(hash || '').replace(/^#/, '');
    // "texto" va al final: todo lo que le sigue es parte del aviso, aunque traiga "&" sin codificar.
    let aviso = '';
    const i = ('&' + s).indexOf('&texto=');
    if (i !== -1) {
      aviso = new URLSearchParams('t=' + s.slice(i + 6).replace(/&/g, '%26')).get('t').slice(0, 1000);
      s = s.slice(0, Math.max(0, i - 1));
    }
    const p = new URLSearchParams(s);
    const accion = clave(p.get('accion'));
    if (!accion) return null;
    const d = {
      accion,
      tipo: opcion(p.get('tipo'), ['compra', 'venta', 'ganancia']),
      negocio: opcion(p.get('negocio'), ['boneless', 'postres']),
      forma: opcion(p.get('forma'), ['efectivo', 'cargo', 'pago']),
      pagado: opcion(p.get('pagado'), ['si']) === 'si',
      monto: monto(p.get('monto')),
      concepto: limpiar(p.get('concepto'), 60),
      tarjeta: limpiar(p.get('tarjeta'), 30),
      meta: limpiar(p.get('meta'), 40),
      persona: limpiar(p.get('persona'), 40),
      texto: limpiar(aviso, 600)
    };
    if (aviso) {
      const banco = datosDeBanco(aviso, d.tipo === 'venta');
      if (!p.get('monto')) d.monto = banco.monto; // lo que venga explícito manda
      if (!d.concepto) d.concepto = banco.comercio;
    }
    return d;
  }

  /* Atiende el atajo al cargar y cuando cambia el fragmento. Espera a listo() antes de abrir.
     Una acción: iniciar({ accion, listo, abrir }). Varias en la misma página: iniciar({ acciones: { nombre: abrir, ... }, listo }):
     el fragmento se lee una sola vez, así que no se debe llamar a iniciar() dos veces. */
  function iniciar({ accion, acciones, listo, abrir }) {
    const manejadores = acciones || { [accion]: abrir };
    let pendiente = null, abrirPendiente = null, reloj = null, vueltas = 0;

    function intentar() {
      if (!pendiente) return;
      if (!listo()) {
        if (++vueltas === 50) alert('Todavía no cargan tus datos. El formulario del atajo se abrirá en cuanto lleguen; revisa tu conexión.');
        return;
      }
      clearInterval(reloj);
      reloj = null;
      const datos = pendiente, fn = abrirPendiente;
      pendiente = null;
      abrirPendiente = null;
      const abiertas = document.querySelectorAll('.modal-overlay.open');
      if (abiertas.length) {
        if (!confirm('Hay una ventana abierta. ¿Cerrarla para usar los datos del atajo?')) return;
        abiertas.forEach(v => v.classList.remove('open'));
      }
      fn(datos);
    }

    function revisar() {
      const datos = leer(location.hash);
      if (!datos) return;
      // Se quita de la barra de direcciones para que recargar no repita el atajo.
      history.replaceState(history.state, '', location.pathname + location.search);
      const fn = Object.prototype.hasOwnProperty.call(manejadores, datos.accion) ? manejadores[datos.accion] : null;
      if (!fn) return;
      pendiente = datos;
      abrirPendiente = fn;
      vueltas = 0;
      if (!reloj) reloj = setInterval(intentar, 200);
      intentar();
    }

    window.addEventListener('hashchange', revisar);
    revisar();
  }

  /* Aviso dentro del formulario (solo texto, nunca HTML); se quita al cerrarlo */
  function nota(overlayId, clase, lineas) {
    const overlay = document.getElementById(overlayId);
    overlay.querySelectorAll('.atajo-nota').forEach(e => e.remove());
    const p = document.createElement('p');
    p.className = clase + ' atajo-nota';
    p.style.whiteSpace = 'pre-line';
    p.style.overflowWrap = 'anywhere';
    p.textContent = lineas.join('\n');
    overlay.querySelector('h3').insertAdjacentElement('afterend', p);
    const obs = new MutationObserver(() => {
      if (!overlay.classList.contains('open')) { p.remove(); obs.disconnect(); }
    });
    obs.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  }

  return { iniciar, nota, leer, clave, datosDeBanco };
})();
