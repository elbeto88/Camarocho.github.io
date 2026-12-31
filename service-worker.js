/* Mundo Camarocho — Service Worker v3
   Renombrado desde Math Live. Caché actualizado con las últimas
   actividades: Porcentajes, Dinero (MXN) y Medidas, y con la nueva
   identidad de la app (título, hero, manifest).

   IMPORTANTE: cada vez que actualices index.html o script.js,
   sube la versión del caché (p. ej. de 'camarocho-v1' a 'camarocho-v2')
   para que los dispositivos con la app instalada reciban los cambios. */

const CACHE_NAME = 'camarocho-v1';

/* Núcleo indispensable: si alguno falta, la instalación falla. */
const REQUIRED_FILES = [
  './',
  './index.html',
  './script.js'
];

/* Complementos opcionales: si alguno no existe todavía en tu servidor,
   se omite con un aviso y la instalación sigue funcionando. */
const OPTIONAL_FILES = [
  './styles.css',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        // El núcleo se cachea en bloque: si falta, la instalación falla
        await cache.addAll(REQUIRED_FILES);
        // Los opcionales se cachean uno por uno para que un archivo
        // ausente no rompa la instalación completa
        await Promise.all(OPTIONAL_FILES.map(url =>
          cache.add(url).catch(() => console.log('Recurso no disponible (se omite):', url))
        ));
      })
      .catch(err => console.log('Cache error:', err))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            /* Borra cachés antiguos (p. ej. 'math-live-v2') para que la
               versión renombrada a Mundo Camarocho sea la que se use. */
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

/* Permite que la app active la versión nueva al instante si se lo pide. */
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  /* Solo GET del propio sitio; las peticiones de las APIs
     (Profe IA / Supabase) van directas a la red. */
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkUpdate = fetch(event.request).then(response => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
        }
        return response;
      }).catch(() => null);

      /* Responde al instante con la caché si existe; si no, usa la red.
         En segundo plano refresca la copia guardada, así los cambios
         (actividades nuevas, correcciones) llegan automáticamente. */
      if (cached) return cached;
      return networkUpdate.then(response => response || caches.match('./index.html'));
    })
  );
});
