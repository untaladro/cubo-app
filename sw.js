// Service worker: la app abre aunque no haya señal (usa la última versión guardada).
// Primero intenta la red (así siempre llega lo último publicado) y si no hay, usa lo guardado.
// Los datos (Supabase) no pasan por acá.
const CACHE = 'cubo-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Siempre pregunta si hay versión nueva (no-cache: si no cambió, es una respuesta cortita) para no mezclar
  // archivos viejos y nuevos; si la red no contesta en 6 segundos, usa lo guardado para que la app no quede colgada.
  const guardado = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
  const red = fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  const espera = new Promise(ok => setTimeout(ok, 6000)).then(guardado).then(r => r || red);
  e.respondWith(Promise.race([red.catch(guardado), espera]));
});

// Avisos (Web Push): se muestran aunque la app esté cerrada; al tocarlos abren la pantalla que corresponde.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Cubo', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Cubo', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '' },
    icon: 'icons/icon-192.png?v=caja', badge: 'icons/badge-96.png',
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL('./' + (e.notification.data && e.notification.data.url || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) { w.navigate(target).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(target);
  }));
});
