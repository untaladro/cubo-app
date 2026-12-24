// Service worker: la app abre rápido con mala señal y también sin señal.
// Cada versión se guarda entera en su propia caja (cubo-app-0.15.0) y las páginas usan una sola: nunca se mezclan archivos
// viejos y nuevos. Al abrir se mira version.json: si no cambió, o si la red no contesta en 2 segundos, se abre con lo guardado.
// Por eso todo lo que se publica sube el número de versión y se firma con tools/firmar.mjs (lo controla tests/version.test.mjs).
// Los datos (Supabase) no pasan por acá.
const CAJA = 'cubo-app-', VIEJA = 'cubo-v1', PAGINAS = 'paginas-cubo'; // cubo-v1: la de antes de la 0.15.0
const url = p => new URL(p, self.registration.scope).href, INDICE = url('./'), VERSION = url('version.json');
const tope = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms, null))]);
const num = n => n.slice(CAJA.length).split('.').reduce((a, x) => a * 1e4 + +x, 0);

// Qué caja usa cada página abierta. Va guardado porque el celu apaga y prende este archivo cuando quiere.
const paginas = {
  mem: new Map(),
  async poner(id, caja) { if (!id) return; this.mem.set(id, caja); await (await caches.open(PAGINAS)).put(url('pagina/' + id), new Response(caja)); },
  async de(id) { if (!id) return null; if (!this.mem.has(id)) this.mem.set(id, await (await (await caches.open(PAGINAS)).match(url('pagina/' + id)))?.text() || null); return this.mem.get(id); },
  async enUso() {
    const c = await caches.open(PAGINAS), vivas = new Set((await self.clients.matchAll({ includeUncontrolled: true })).map(x => url('pagina/' + x.id))), r = new Set();
    for (const k of await c.keys()) if (vivas.has(k.url)) r.add(await (await c.match(k)).text()); else await c.delete(k);
    return r;
  },
};

const publicada = () => fetch(VERSION, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(x => x?.version ? x : null).catch(() => null);
// Una caja está completa si tiene version.json: se guarda al final.
const completa = async n => await caches.has(n) && await (await caches.open(n)).match(VERSION);
async function actual() {
  const r = [];
  for (const n of await caches.keys()) if (n.startsWith(CAJA) && await completa(n)) r.push(n);
  return r.sort((a, b) => num(a) - num(b)).pop() || null;
}

// Lo que pide cada archivo: así se guarda todo lo necesario sin mantener una lista a mano.
const relativos = (t, re) => [...t.matchAll(re)].map(m => m[1]).filter(x => !/^(data:|https?:|#|\/\/)/.test(x));
const pide = (u, t) => (u === INDICE ? relativos(t, /(?:src|href)="([^"]+)"/g) : /\.css$/.test(u) ? relativos(t, /url\(["']?([^"')]+)["']?\)/g)
  : /\.js$/.test(u) ? relativos(t, /(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g) : []).map(x => new URL(x, u).href);
const firma = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12);

// Baja una versión a su caja. Si se corta, la próxima vez sigue por donde iba.
let bajando = null;
const bajar = pub => bajando ||= (async () => {
  const nombre = CAJA + pub.version, antes = await actual() || VIEJA, corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 60e3);
  const caja = await caches.open(nombre), previa = antes !== nombre && await caches.has(antes) ? await caches.open(antes) : null, vistos = new Set([VERSION]);
  const traer = async u => {
    if (vistos.has(u)) return; vistos.add(u);
    const f = pub.archivos?.[u === INDICE ? 'index.html' : u.slice(INDICE.length)], sirve = async r => r && (!f || await firma(r.clone()) === f);
    // Lo que ya está y no cambió no se vuelve a bajar.
    let r = await caja.match(u), nuevo = false;
    if (!await sirve(r)) { r = f && await previa?.match(u); nuevo = true; if (!await sirve(r)) {
      r = await fetch(u, { cache: 'no-cache', signal: corte.signal });
      if (r.status === 404) return;
      if (r.status !== 200) throw new Error(u + ' ' + r.status);
      // Mientras se publica puede llegar el número nuevo con algún archivo viejo: se deja para la próxima.
      if (!await sirve(r)) throw new Error('publicación a medias: ' + u);
    } }
    const copia = r.clone();
    if (u === INDICE || /\.(js|css)$/.test(u)) await Promise.all(pide(u, await r.text()).map(traer));
    if (nuevo) await caja.put(u, copia);
  };
  try {
    await traer(INDICE);
    if (!await caja.match(INDICE) || !await caja.match(url('js/app.js'))) throw new Error('falta la app');
    // Lo demás que ya se había usado en este celu (temas, sonidos, cartas): si no baja, sirve lo que había.
    const otros = previa ? (await previa.keys()).filter(k => !k.url.startsWith(VERSION) && !vistos.has(k.url)) : [];
    await Promise.all(otros.map(async k => { const habia = await previa.match(k); await traer(k.url).catch(() => caja.put(k.url, habia)); }));
    await caja.put(VERSION, new Response(JSON.stringify(pub), { headers: { 'Content-Type': 'application/json' } }));
    const enUso = await paginas.enUso();
    for (const n of await caches.keys()) if (n.startsWith('cubo-') && n !== nombre && !enUso.has(n)) await caches.delete(n);
  } finally { clearTimeout(reloj); }
})().finally(() => { bajando = null; });

self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(publicada().then(v => v && bajar(v)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.bajar) e.waitUntil(publicada().then(async v => v && !await completa(CAJA + v.version) && bajar(v)).catch(() => {}));
  // Lo que usó la página y todavía no está guardado (el dibujo de los avatares, las fuentes, las imágenes del tema).
  if (d.usados) e.waitUntil((async () => {
    const n = await paginas.de(e.source?.id) || await actual(); if (!n) return;
    const c = await caches.open(n);
    for (const u of new Set(d.usados)) if (mio(u) && !await c.match(u)) { const r = await fetch(u, { cache: 'no-cache' }); if (r.status === 200) await c.put(u, r); }
  })().catch(() => {}));
});
const mio = u => u.startsWith(INDICE) && !u.startsWith(VERSION) && u !== INDICE && !u.startsWith(url('sw.js')) && !u.startsWith(url('index.html'));

async function abrir(e) {
  let caja = await actual();
  const v = await tope(publicada(), 2000);
  if (v && caja !== CAJA + v.version) {
    const listo = bajar(v).catch(() => {}); e.waitUntil(listo);
    if (caja) { await tope(listo, 2500); caja = await actual(); } // si no llega a bajar, abre la que está y queda para la próxima
  }
  const guardado = caja && await (await caches.open(caja)).match(INDICE);
  if (guardado) { await paginas.poner(e.resultingClientId, caja); return guardado; }
  return deRed(e.request);
}
async function archivo(e) {
  const nombre = await paginas.de(e.clientId) || await actual();
  if (!nombre) return deRed(e.request);
  const caja = await caches.open(nombre), r = await caja.match(e.request, { ignoreVary: true });
  if (r) return r;
  const n = await fetch(e.request, { cache: 'no-cache' });
  if (n.status === 200) { const copia = n.clone(); e.waitUntil(caja.put(e.request, copia).catch(() => {})); }
  return n;
}
// Todavía sin una versión completa guardada: primero la red, y si no contesta, lo que haya.
async function deRed(req) {
  const hay = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match(INDICE).then(x => x || caches.match(url('index.html'))) : undefined));
  const red = fetch(req, req.mode === 'navigate' ? {} : { cache: 'no-cache' });
  return await tope(red.catch(() => null), 4000) || await hay() || red;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), sola = u.origin + u.pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(INDICE) || sola === VERSION || e.request.headers.has('range')) return;
  if (e.request.mode === 'navigate') { if (sola === INDICE || sola === url('index.html')) e.respondWith(abrir(e)); return; }
  e.respondWith(archivo(e));
});

// Avisos (Web Push): se muestran aunque la app esté cerrada; al tocarlos abren la pantalla que corresponde.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Cubo', body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Cubo', {
    body: d.body || '', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '' },
    icon: 'icons/icon-192.png?v=caja', badge: 'icons/badge-96.png',
  }).then(() => globito().catch(() => {})));
});
// El globito del ícono: cuántos avisos hay sin ver (iPhone y compu; en Android el puntito lo pone el sistema). Con la app a la vista no va.
// Lo borra la app al abrirse (avisosVistos, en js/app.js).
async function globito() {
  if (!navigator.setAppBadge || (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).some(w => w.visibilityState === 'visible')) return;
  await navigator.setAppBadge((await self.registration.getNotifications()).length || 1);
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL('./' + (e.notification.data && e.notification.data.url || ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(x => x.url.startsWith(self.registration.scope));
    if (w) { w.navigate(target).catch(() => {}); return w.focus(); }
    return self.clients.openWindow(target);
  }));
});
