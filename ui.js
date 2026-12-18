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
    ojoOff: '<path d="M10.6 5.1A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-2.6 3.4M6.5 6.7C3.6 8.7 2 12 2 12s3.6 7 10 7a9.6 9.6 0 004.3-1M9.9 9.9a3 3 0 004.2 4.2M3 3l18 18"/>'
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

  /* ---------- ARRANQUE ---------- */
  aplicarMontos(); // antes de pintar, para que los montos ocultos no parpadeen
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
