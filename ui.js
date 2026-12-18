/* Utilidades de interfaz compartidas, sin dependencias. Cargar en <head>, antes de que se pinte la página.
   - Hoja de acciones (menú "⋯"):  UI.hoja({ titulo, subtitulo, acciones: [{ texto, detalle, tipo, icono, alElegir }] })
   - Ocultar/mostrar montos:       UI.botonOjo(), UI.ocultarMontos(), y <span class="amt">$0.00</span>
   - Iconos SVG:                   UI.icono('mas')
   Guía de uso: DISENO.md */
window.UI = (function () {
  'use strict';

  const CLAVE = 'ui_montos_ocultos';
  const CLASE = 'ui-hide-amounts';

  const ICONOS = {
    mas: '<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>',
    agregar: '<path d="M12 5v14M5 12h14"/>',
    editar: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    eliminar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    pausar: '<path d="M9 5v14M15 5v14"/>',
    activar: '<path d="M7 5l12 7-12 7z"/>',
    pago: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    pendiente: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    recalcular: '<path d="M21 12a9 9 0 11-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
    descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    subir: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
    copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/>',
    calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    aviso: '<path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>',
    chevron: '<path d="M9 18l6-6-6-6"/>',
    izquierda: '<path d="M15 18l-6-6 6-6"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    ojoOff: '<path d="M10.6 5.1A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-2.6 3.4M6.5 6.7C3.6 8.7 2 12 2 12s3.6 7 10 7a9.6 9.6 0 004.3-1M9.9 9.9a3 3 0 004.2 4.2M3 3l18 18"/>',
    /* Genéricos (sin logotipos de marcas): para las suscripciones y las tarjetas */
    video: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
    musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    nube: '<path d="M17.5 19H9a7 7 0 116.71-9h1.79a4.5 4.5 0 010 9z"/>',
    juegos: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 00-4 3.6C2.6 9.4 2 14.5 2 16a3 3 0 003 3c1 0 1.5-.5 2-1l1.4-1.4a2 2 0 011.4-.6h4.4a2 2 0 011.4.6L17 18c.5.5 1 1 2 1a3 3 0 003-3c0-1.5-.6-6.6-.7-7.4A4 4 0 0017.3 5z"/>',
    gym: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
    telefono: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
    internet: '<path d="M5 12.5a10 10 0 0114 0M1.5 9a15 15 0 0121 0M8.5 16a5 5 0 017 0M12 20h.01"/>',
    luz: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    agua: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>',
    gas: '<path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 002.5 2.5z"/>',
    seguro: '<path d="M12 3L4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    libro: '<path d="M12 7v14"/><path d="M3 18a1 1 0 01-1-1V4a1 1 0 011-1h5a4 4 0 014 4 4 4 0 014-4h5a1 1 0 011 1v13a1 1 0 01-1 1h-6a3 3 0 00-3 3 3 3 0 00-3-3z"/>',
    bolsa: '<path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 01-8 0"/>',
    comida: '<path d="M6 3v7a2 2 0 002 2 2 2 0 002-2V3M8 3v18"/><path d="M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>',
    auto: '<path d="M5 17H4a1 1 0 01-1-1v-4l2-5a2 2 0 012-1.5h8a2 2 0 012 1.5l2 5v4a1 1 0 01-1 1h-1"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M3 12h18"/>',
    salud: '<path d="M12 21s-8-4.8-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 6.2-8 11-8 11z"/>',
    trabajo: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 13h18"/>',
    apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    noticias: '<path d="M5 4h12a2 2 0 012 2v13a1 1 0 01-1 1H6a2 2 0 01-2-2V5a1 1 0 011-1z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    mascota: '<circle cx="6" cy="10" r="1.8"/><circle cx="10" cy="6" r="1.8"/><circle cx="14" cy="6" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12 12c-3 0-5.5 3-5.5 5.2 0 1.7 1.3 2.3 2.5 2.3 1 0 1.8-.5 3-.5s2 .5 3 .5c1.2 0 2.5-.6 2.5-2.3C17.5 15 15 12 12 12z"/>',
    repetir: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/>',
    casa: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>',
    contactless: '<path d="M8.5 8.5a5 5 0 010 7M12 6a9 9 0 010 12M15.5 3.5a13 13 0 010 17"/>'
  };

  const TIPOS = { agregar: 'add', editar: 'edit', pago: 'money', peligro: 'danger', confirmar: 'confirm' };

  /* Devuelve el SVG como texto. Solo sale del diccionario de arriba: es seguro meterlo en innerHTML. */
  function icono(nombre) {
    if (!Object.prototype.hasOwnProperty.call(ICONOS, nombre)) return '';
    return '<svg class="ico ico-' + nombre + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONOS[nombre] + '</svg>';
  }

  function crear(etiqueta, clase, texto) {
    const el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto != null) el.textContent = texto;
    return el;
  }

  /* ---------- MONTOS ---------- */
  function leerPreferencia() {
    try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; }
  }
  let ocultos = leerPreferencia();

  function etiquetaOjo() { return ocultos ? 'Mostrar montos' : 'Ocultar montos'; }

  function aplicarMontos() {
    document.documentElement.classList.toggle(CLASE, ocultos);
    document.querySelectorAll('[data-ui-montos]').forEach(b => {
      if (!b.querySelector('svg')) b.innerHTML = icono('ojo') + icono('ojoOff');
      b.setAttribute('aria-label', etiquetaOjo());
    });
  }

  /* Sin argumento alterna. Devuelve el estado nuevo. */
  function ocultarMontos(valor) {
    ocultos = valor === undefined ? !ocultos : !!valor;
    try { localStorage.setItem(CLAVE, ocultos ? '1' : '0'); } catch (e) { /* solo dura esta visita */ }
    aplicarMontos();
    return ocultos;
  }

  /* Botón del ojo para meterlo en una plantilla de innerHTML */
  function botonOjo() {
    return '<button type="button" class="btn-eye" data-ui-montos aria-label="' + etiquetaOjo() + '">'
      + icono('ojo') + icono('ojoOff') + '</button>';
  }

  /* ---------- HOJA DE ACCIONES ---------- */
  let abierta = null; // { capa, anterior, teclado }

  function cerrarHoja() {
    if (!abierta) return;
    const { capa, anterior, teclado } = abierta;
    abierta = null;
    document.removeEventListener('keydown', teclado, true);
    capa.remove();
    if (anterior && anterior !== document.body && anterior.isConnected && anterior.focus) anterior.focus({ preventScroll: true });
  }

  /* acciones: [{ texto, detalle?, tipo?, icono?, desactivada?, alElegir }]  (false/null se ignoran)
     tipo: 'agregar' | 'editar' | 'pago' | 'peligro' | 'confirmar' (rojo sólido); sin tipo = neutra.
     Los textos se ponen con textContent: se pueden pasar nombres escritos por el usuario sin escapar. */
  function hoja(opciones) {
    cerrarHoja();
    const o = opciones || {};
    const anterior = document.activeElement;
    const capa = crear('div', 'sheet-overlay');
    const caja = crear('div', 'sheet');
    const panel = crear('div', 'sheet-panel');
    const cancelar = crear('button', 'sheet-cancel', o.textoCancelar || 'Cancelar');
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'true');
    caja.setAttribute('aria-label', o.titulo || 'Opciones');
    caja.tabIndex = -1;
    cancelar.type = 'button';
    cancelar.addEventListener('click', cerrarHoja);

    if (o.titulo || o.subtitulo) {
      const cabeza = crear('div', 'sheet-head');
      if (o.titulo) cabeza.appendChild(crear('h2', 'sheet-title', o.titulo));
      if (o.subtitulo) cabeza.appendChild(crear('p', 'sheet-sub', o.subtitulo));
      panel.appendChild(cabeza);
    }

    (o.acciones || []).filter(Boolean).forEach(a => {
      const clase = TIPOS[a.tipo] ? 'sheet-action sheet-action--' + TIPOS[a.tipo] : 'sheet-action';
      const boton = crear('button', clase);
      boton.type = 'button';
      boton.disabled = !!a.desactivada;
      const dibujo = icono(a.icono);
      if (dibujo) {
        const marco = crear('span', 'sheet-ico');
        marco.innerHTML = dibujo;
        boton.appendChild(marco);
      }
      const texto = crear('span', 'sheet-text', a.texto);
      if (a.detalle) texto.appendChild(crear('small', '', a.detalle));
      boton.appendChild(texto);
      // Se llama en el mismo toque: así funcionan en iOS el foco de un campo y los selectores de archivo.
      boton.addEventListener('click', () => {
        cerrarHoja();
        if (typeof a.alElegir === 'function') a.alElegir();
      });
      panel.appendChild(boton);
    });

    caja.append(panel, cancelar);
    capa.appendChild(caja);
    capa.addEventListener('click', e => { if (e.target === capa) cerrarHoja(); });

    function teclado(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarHoja(); return; }
      if (e.key !== 'Tab') return;
      const botones = Array.from(caja.querySelectorAll('button:not(:disabled)'));
      const primero = botones[0], ultimo = botones[botones.length - 1];
      const actual = document.activeElement;
      if (!botones.includes(actual)) { e.preventDefault(); (e.shiftKey ? ultimo : primero).focus(); }
      else if (e.shiftKey && actual === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && actual === ultimo) { e.preventDefault(); primero.focus(); }
    }
    document.addEventListener('keydown', teclado, true);

    document.body.appendChild(capa);
    abierta = { capa, anterior, teclado };
    caja.focus({ preventScroll: true });
    return cerrarHoja;
  }

  /* ---------- REPINTADO EN IPHONE ---------- */
  // Safari de iOS a veces deja sin pintar los campos que un formulario muestra u oculta al momento
  // (aparecen al hacer una captura o al deslizar). Cuando algo cambia dentro del formulario abierto,
  // se le pide un repintado con una opacidad imperceptible durante un cuadro.
  function vigilarFormularios() {
    if (!window.MutationObserver) return;
    document.querySelectorAll('.modal-overlay').forEach(capa => {
      let pendiente = false;
      new MutationObserver(registros => {
        const caja = capa.querySelector('.modal');
        // Lo que cambia el propio repintado (el estilo de la caja) no cuenta: evita un bucle.
        if (!caja || pendiente || !registros.some(r => r.target !== caja)) return;
        pendiente = true;
        requestAnimationFrame(() => {
          caja.style.opacity = '0.999';
          requestAnimationFrame(() => { caja.style.opacity = ''; pendiente = false; });
        });
      }).observe(capa, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
    });
  }

  /* ---------- CAMPOS CONDICIONALES ---------- */
  // Las páginas ocultan un control suelto de un .field (un select, un input) con style.display = 'none' y deben
  // llevarse su etiqueta. Antes lo hacía una regla de CSS con :has([style*="display: none"]), pero Safari de iOS
  // no la recalcula cuando el estilo cambia por JavaScript: el campo (por ejemplo la lista de tarjetas al elegir
  // la categoría) no aparecía hasta una captura de pantalla o un deslizamiento. Aquí el estado del control se
  // copia al .field con estilo directo, que sí se aplica al momento.
  const CONTROLES = 'input, select, textarea';
  function sincronizarCampo(el) {
    const campo = el.parentElement;
    if (!campo || !campo.classList.contains('field')) return;
    if (el.style.display === 'none') {
      if (campo.style.display !== 'none') { campo.style.display = 'none'; campo.setAttribute('data-ui-auto', ''); }
    } else if (campo.hasAttribute('data-ui-auto')) { // solo se muestra lo que este código ocultó
      campo.style.display = '';
      campo.removeAttribute('data-ui-auto');
    }
  }
  function vigilarCampos() {
    if (!window.MutationObserver || !document.body) return;
    document.querySelectorAll(CONTROLES).forEach(sincronizarCampo);
    new MutationObserver(registros => {
      registros.forEach(r => {
        if (r.type === 'attributes') {
          if (r.target.matches && r.target.matches(CONTROLES)) sincronizarCampo(r.target);
          return;
        }
        r.addedNodes.forEach(n => {
          if (n.nodeType !== 1) return;
          if (n.matches(CONTROLES)) sincronizarCampo(n);
          n.querySelectorAll(CONTROLES).forEach(sincronizarCampo);
        });
      });
    }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] });
  }

  /* ---------- ARRANQUE ---------- */
  aplicarMontos(); // antes de pintar, para que los montos ocultos no parpadeen
  document.addEventListener('DOMContentLoaded', vigilarCampos);
  document.addEventListener('DOMContentLoaded', vigilarFormularios);
  document.addEventListener('DOMContentLoaded', aplicarMontos);
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('[data-ui-montos]')) { e.preventDefault(); ocultarMontos(); }
  });
  // La preferencia puede haber cambiado en otra pantalla (volver atrás) o en otra pestaña
  function releer() { ocultos = leerPreferencia(); aplicarMontos(); }
  window.addEventListener('pageshow', releer);
  window.addEventListener('storage', e => { if (e.key === CLAVE) releer(); });
  window.addEventListener('hashchange', cerrarHoja); // un atajo de iOS abre un formulario: la hoja no debe taparlo
  document.addEventListener('touchstart', () => {}, { passive: true }); // iOS solo aplica :active si hay un oyente táctil

  return { hoja, cerrarHoja, icono, botonOjo, ocultarMontos, montosOcultos: () => ocultos };
})();
