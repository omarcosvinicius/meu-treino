// Guarda o app no aparelho para funcionar sem internet.
// Abre sempre pela cópia guardada (rápido na academia) e busca a versão nova
// em segundo plano: uma atualização publicada aparece na próxima abertura.
const CACHE = 'meu-treino-v1';
const ARQUIVOS = ['./', './index.html', './estilo.css', './app.js', './logica.js',
  './manifest.webmanifest', './icone-180.png', './icone-192.png', './icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(chaves =>
    Promise.all(chaves.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const guardado = await cache.match(e.request, { ignoreSearch: true });
    const daRede = fetch(e.request).then(resp => {
      if (resp.ok) cache.put(e.request, resp.clone());
      return resp;
    }).catch(() => null);
    if (guardado) {
      e.waitUntil(daRede);
      return guardado;
    }
    return (await daRede) || (await cache.match('./index.html')) || Response.error();
  }));
});
