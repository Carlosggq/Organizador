/* Modo sin conexión: hace visible lo que Firestore ya hace por debajo.
   - Firestore guarda en el teléfono (enablePersistence) lo que escribes sin internet y lo envía solo cuando
     hay conexión y la app está abierta. iOS no deja enviar con la app cerrada.
   - Este módulo dice en qué estado estás (Sincronizado / Enviando / Sin red · por enviar), avisa al guardar
     sin conexión y evita que un resultado vacío de la caché (sin internet) borre la copia que ya tienes.
   Cada página llama a Conexion.empezar() al enganchar sus escuchas y a Conexion.revisar() en cada onSnapshot.
   Los escuchas se piden con { includeMetadataChanges: true }: así llega el aviso de que el servidor ya recibió el envío. */
window.Conexion = (function () {
  const pend = {};      // por escucha: ¿hay escrituras del teléfono que el servidor aún no confirma?
  const servidor = {};  // por escucha: ¿ya llegó al menos una vez algo confirmado por el servidor?
  const visto = {};     // por escucha: ¿ya hubo un primer resultado?
  let enLinea = navigator.onLine !== false;
  let errorRed = false, esperaAgotada = false, persistencia = null, pintar = function () {};
  let reloj = null, aviso = null, avisoReloj = null, ultimo = 0, versionAvisada = false;

  const alguno = m => Object.keys(m).some(k => m[k]);
  const sinRed = () => !enLinea || errorRed || (!alguno(servidor) && esperaAgotada);

  function chip() {
    const pendiente = alguno(pend);
    if (persistencia === false && (sinRed() || pendiente)) return { clase: 'amber', texto: 'No cierres la app' };
    if (sinRed()) return pendiente ? { clase: 'amber', texto: 'Sin red · por enviar' } : { clase: 'red', texto: 'Sin conexión' };
    if (!alguno(servidor)) return { clase: '', texto: 'Conectando…' };
    if (pendiente) return { clase: 'amber', texto: 'Enviando…' };
    return { clase: 'green', texto: 'Sincronizado' };
  }

  function avisar() { try { pintar(); } catch (e) { console.error(e); } }

  /* Mensaje flotante de texto plano. Dura unos segundos; con alTocar, al tocarlo hace eso. */
  function toast(texto, alTocar, ms) {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.className = 'aviso-flotante';
      aviso.setAttribute('role', 'status');
      aviso.setAttribute('aria-live', 'polite');
      aviso.addEventListener('click', function () {
        const fn = aviso._alTocar;
        aviso.classList.remove('visible');
        if (fn) fn();
      });
      document.body.appendChild(aviso);
    }
    aviso._alTocar = alTocar || null;
    aviso.classList.toggle('tocable', !!alTocar);
    aviso.textContent = texto;
    aviso.classList.add('visible');
    clearTimeout(avisoReloj);
    avisoReloj = setTimeout(function () { aviso.classList.remove('visible'); }, ms || 5200);
  }

  window.addEventListener('online', function () {
    enLinea = true; errorRed = false; avisar();
    if (alguno(pend)) toast('Volvió la conexión. Enviando lo que guardaste…');
  });
  window.addEventListener('offline', function () {
    enLinea = false; avisar();
    toast('Sin conexión. Lo que registres se guarda en este teléfono y se envía al volver internet.');
  });

  /* El service worker avisa cuando bajó una versión nueva de la app (la copia guardada se usa primero para abrir rápido) */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (e) {
      if (!e.data || e.data.tipo !== 'version-nueva' || versionAvisada) return;
      versionAvisada = true;
      setTimeout(function () { toast('Hay una versión nueva. Toca aquí para actualizar.', function () { location.reload(); }, 12000); }, 2500);
    });
  }

  return {
    /* Al enganchar los escuchas: reinicia el estado y empieza a contar la espera del servidor. */
    empezar: function (alPintar) {
      pintar = alPintar || pintar;
      [pend, servidor, visto].forEach(function (m) { Object.keys(m).forEach(function (k) { delete m[k]; }); });
      errorRed = false; esperaAgotada = false;
      clearTimeout(reloj);
      reloj = setTimeout(function () { esperaAgotada = true; avisar(); }, 8000);
      if (!enLinea) toast('Sin conexión: puedes seguir registrando. Se enviará cuando vuelva internet.');
      avisar();
    },
    /* Llamar al inicio de cada onSnapshot. Devuelve:
       0 = no usar este resultado (caché vacía sin internet: no es "no hay datos", es "no sé"),
       1 = usarlo, 2 = solo cambió el estado de envío (los datos son los mismos: no hace falta repintar).
       hayLocal: ¿ya hay datos guardados en el teléfono para esto? */
    revisar: function (nombre, snap, hayLocal) {
      const m = snap.metadata || {};
      pend[nombre] = !!m.hasPendingWrites;
      if (!m.fromCache) { servidor[nombre] = true; errorRed = false; }
      const primera = !visto[nombre];
      visto[nombre] = true;
      avisar();
      const vacio = snap.empty === true || snap.exists === false;
      if (m.fromCache && vacio && hayLocal && !m.hasPendingWrites) return 0;
      if (!primera && typeof snap.docChanges === 'function' && snap.docChanges().length === 0) return 2;
      return 1;
    },
    /* Un escucha falló (por ejemplo, sin red): la página lo muestra como "Sin conexión". */
    fallo: function () { errorRed = true; avisar(); },
    /* enablePersistence falló: lo que escribas sin internet solo vive mientras la app siga abierta. */
    sinPersistencia: function (err) {
      persistencia = false;
      console.warn('Sin caché local de Firestore:', err && err.code);
      avisar();
      if (!enLinea) toast('Este navegador no puede guardar sin internet: no cierres la app hasta que vuelva la conexión.');
    },
    /* Llamar después de guardar un registro. textoSinCodigo: lo que se avisa si todavía no hay código de sincronía. */
    guardado: function (textoSinCodigo) {
      if (textoSinCodigo) { toast(textoSinCodigo, null, 7000); return; }
      if (!sinRed()) return;
      const ahora = Date.now();
      if (ahora - ultimo < 4000) return;
      ultimo = ahora;
      toast(persistencia === false
        ? 'Sin conexión: no cierres la app hasta que se envíe.'
        : 'Sin conexión: guardado en este teléfono. Se enviará al volver internet, con la app abierta.');
    },
    chip: chip,
    sinRed: sinRed
  };
})();
