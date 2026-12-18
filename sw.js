/* Service worker de Proyectos: permite abrir la app sin conexión.
   Si cambias los íconos o la versión de una librería CDN, sube VERSION. */
const PREFIJO = 'organizador-pwa-'; // el origen de GitHub Pages se comparte entre repos
const VERSION = 'v4';
const CACHE = PREFIJO + VERSION;

const PROPIOS = ['./', 'index.html', 'finanzas.html', 'negocios.html', 'style.css', 'ui.js', 'conexion.js', 'atajos.js', 'manifest.json'];
const ICONOS = ['icon-180.png', 'icon-192.png', 'icon-512.png'];
/* Deben ser las mismas URLs que usan las etiquetas <script> de las páginas */
const LIBRERIAS = [
  'https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.13.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore-compat.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];

const urlDe = ruta => new URL(ruta, self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(PROPIOS.map(r => new Request(urlDe(r), { cache: 'reload' })));
    // Un ícono o un CDN que falle no cancela la instalación: se guardará cuando se pida.
    await Promise.allSettled([
      ...ICONOS.map(r => cache.add(new Request(urlDe(r), { cache: 'reload' }))),
      ...LIBRERIAS.map(url => guardarLibreria(cache, url))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter(n => n.startsWith(PREFIJO) && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  url.hash = ''; // los datos de los atajos van en el fragmento: nunca se guardan en la caché
  if (LIBRERIAS.includes(url.href)) { event.respondWith(libreria(url.href, req)); return; }
  // Todo lo que no es de esta app (Firestore, Auth, etc.) va directo a la red, sin caché.
  if (!url.href.startsWith(self.registration.scope)) return;
  url.search = '';
  if (url.pathname.endsWith('.png')) event.respondWith(cachePrimero(url.href));
  else if (url.pathname.endsWith('/') || /\.(html|css|js|json)$/.test(url.pathname)) event.respondWith(copiaPrimero(event, url.href));
});

/* Se pide con CORS (gstatic y cdnjs lo permiten) para no guardar una respuesta de error a ciegas */
async function guardarLibreria(cache, url) {
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (res.ok) await cache.put(url, res.clone()).catch(() => {});
  return res;
}

/* Librerías con versión en la URL: no cambian, así que caché primero */
async function libreria(url, req) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(url, { ignoreVary: true });
  if (guardada) return guardada;
  try { return await guardarLibreria(cache, url); }
  catch (e) { return fetch(req); }
}

async function cachePrimero(url) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(url, { ignoreVary: true });
  if (guardada) return guardada;
  const res = await fetch(url);
  if (res.ok) await cache.put(url, res.clone()).catch(() => {});
  return res;
}

/* Archivos propios: la copia guardada se usa primero, así la app abre al instante aunque la señal sea mala
   o no haya (antes esperaba hasta 4 s por archivo). Por detrás se revisa si hay versión nueva: si la hay, se
   guarda para la próxima apertura y se avisa a la app para que ofrezca actualizar. */
async function copiaPrimero(event, url) {
  const cache = await caches.open(CACHE);
  const guardada = await cache.match(url, { ignoreVary: true });
  // 'no-cache' revalida con el servidor: GitHub Pages deja 10 minutos de caché HTTP.
  const red = fetch(url, { cache: 'no-cache' }).then(async res => {
    if (res.redirected) return Response.redirect(res.url);
    if (res.ok) {
      const antes = guardada && guardada.headers.get('etag');
      const ahora = res.headers.get('etag');
      await cache.put(url, res.clone()).catch(() => {});
      if (antes && ahora && antes !== ahora) await avisarVersionNueva();
    }
    return res;
  });
  if (!guardada) return red; // primera vez que se pide: no hay copia, se espera a la red
  event.waitUntil(red.catch(() => {})); // la caché se actualiza aunque la página ya esté abierta
  return guardada;
}

async function avisarVersionNueva() {
  const ventanas = await self.clients.matchAll({ type: 'window' });
  ventanas.forEach(v => v.postMessage({ tipo: 'version-nueva' }));
}
