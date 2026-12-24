// El arranque: rápido con la red trabada, sin señal, con versión nueva, y qué se ve cuando algo falla.
// Uso: node tests/arranque.cjs [carpeta de capturas]   (levanta su propio servidor, con red lenta y versiones de mentira)
const { chromium } = require('playwright');
const { createHash } = require('crypto'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const ok = (x, m) => { if (!x) throw new Error(m); };
const TIPO = { html: 'text/html', js: 'application/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/json', png: 'image/png', woff2: 'font/woff2', webp: 'image/webp', mp3: 'audio/mpeg', ttf: 'font/ttf' };
const { version: YA, archivos } = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')), FIRMADOS = Object.keys(archivos);

// Un servidor por caso: s.demora(ruta) -> ms (Infinity = no contesta), s.version = la publicada, s.app = la que trae js/app.js, s.cambia(ruta, texto).
const servidor = () => new Promise(listo => {
  const s = { demora: () => 0, version: YA, app: YA, cambia: (r, t) => t, pedidos: [] };
  const da = (ruta, v) => { let b; try { b = fs.readFileSync(path.join(ROOT, ruta === '/vendor/supabase.js' ? 'tests/fake-supabase.js' : ruta)); } catch { return null; }
    if (!/\.(js|css|html|json)$/.test(ruta)) return b; b = b.toString(); if (ruta === '/js/config.js') b = "export const SUPABASE_URL='x';export const SUPABASE_KEY='y';";
    if (ruta === '/js/app.js') b = b.replace(`VERSION = '${YA}'`, `VERSION = '${v}'`); if (ruta === '/js/ui.js') b += `\nwindow.__ui = '${v}';`; return s.cambia(ruta, b); };
  const h = http.createServer((q, r) => { const ruta = decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'); s.pedidos.push(ruta);
    const d = s.demora(ruta); if (d === Infinity) return;
    setTimeout(() => {
      const ext = ruta.split('.').pop(), b = ruta === '/version.json' ? JSON.stringify({ version: s.version, trae: 'x', archivos: Object.fromEntries(FIRMADOS.map(f => [f, createHash('sha256').update(da('/' + f, s.version)).digest('hex').slice(0, 12)])) }) : da(ruta, s.app);
      if (b === null) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TIPO[ext] || 'text/plain', 'Cache-Control': 'max-age=0' }); r.end(q.method === 'HEAD' ? undefined : b); }, d); });
  h.listen(0, '127.0.0.1', () => { s.u = `http://localhost:${h.address().port}/`; s.cerrar = () => { h.closeAllConnections(); h.close(); }; listo(s); });
});

(async () => {
  const b = await chromium.launch();
  const celu = async (s, sw = 'sw.js') => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1 }), p = await c.newPage(); p.setDefaultTimeout(8000); p.google = []; p.on('request', r => /googleapis|gstatic/.test(r.url()) && p.google.push(r.url()));
    await c.route(/fonts\.(googleapis|gstatic)/, () => {}); // Google Fonts colgado, siempre
    await c.addInitScript(() => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); });
    if (sw) { await p.goto(s.u); await p.waitForSelector('.pl'); await instalar(p, sw); }
    return p;
  };
  const instalar = (p, sw) => p.evaluate(async sw => { const r = await navigator.serviceWorker.register(sw); const w = r.installing || r.waiting; if (w) await new Promise(k => { const f = () => w.state === 'activated' && k(); w.addEventListener('statechange', f); f(); }); }, sw);
  const abre = async p => { const t = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('.pl', { timeout: 15000 }); return Date.now() - t; };
  const cajas = p => p.evaluate(async () => (await caches.keys()).filter(n => n !== 'paginas-cubo'));
  const mezcla = async p => p.evaluate(async () => [window.__ui, (await (await fetch('js/app.js')).text()).match(/VERSION = '([^']+)'/)[1]]);
  const espera = async (p, v) => { for (let i = 0; i < 100; i++) { if (await p.evaluate(async v => { const n = 'cubo-app-' + v; return await caches.has(n) && !!await (await caches.open(n)).match('version.json'); }, v)) return; await p.waitForTimeout(150); } throw new Error('no terminó de bajar la ' + v); };
  const guardado = async (p, f, v = YA) => { for (let i = 0; i < 50; i++) { if (await p.evaluate(async ([f, v]) => !!await (await caches.open('cubo-app-' + v)).match(f), [f, v])) return true; await p.waitForTimeout(150); } return false; };

  const casos = {
    async 'no le pide nada a Google, y la primera vez abre aunque Google no conteste'(s) {
      const p = await celu(s, null), t = Date.now(); await p.goto(s.u); await p.waitForSelector('.pl', { timeout: 3000 }); ok(Date.now() - t < 3000, 'tardó');
      ok(await p.evaluate(async () => { await document.fonts.ready; return ['VT323', 'Press Start 2P', 'Luckiest Guy'].every(f => [...document.fonts].some(x => x.family.replace(/"/g, '') === f && x.status === 'loaded')); }), 'las fuentes tienen que salir de la app'); ok(!p.google.length, p.google[0]);
    },
    async 'los temas que trae la app tampoco usan Google'(s) {
      const p = await celu(s, null); await p.goto(s.u);
      await p.evaluate(async () => { const T = await import('/js/temas.js'), { EJEMPLOS } = await import('/js/temas-ejemplos.js'); for (const k in EJEMPLOS) T.aplicar(T.validar(EJEMPLOS[k]).ficha, k); T.aplicar(T.validar({ ...EJEMPLOS.arcade, fuentes: { titulos: 'Cinzel', texto: 'VT323' } }).ficha, 'x'); });
      await p.waitForTimeout(200); ok(p.google.length === 1 && /Cinzel/.test(p.google[0]), 'solo la fuente que no viene con la app: ' + p.google.join(' '));
    },
    async 'instalada, abre con la red trabada'(s) {
      const p = await celu(s); ok((await cajas(p)).join() === 'cubo-app-' + YA, await cajas(p)); s.demora = () => Infinity; const t = await abre(p); ok(t < 3500, 'tardó ' + t); console.log(`   con la red trabada: ${(t / 1000).toFixed(1)} s`);
      ok(await p.evaluate(() => document.fonts.load('20px VT323').then(x => x.length > 0)), 'con sus fuentes');
    },
    async 'instalada, abre sin señal y sin cambios no vuelve a bajar nada'(s) {
      const p = await celu(s); ok(await guardado(p, 'js/avatares-tortugas.js'), 'tiene que guardar también lo que la página ya usó'); ok(await guardado(p, 'fuentes/vt323.woff2'), 'y las fuentes'); s.pedidos.length = 0; const t = await abre(p); ok(t < 2000, 'tardó ' + t); const q = s.pedidos.filter(x => !/version\.json|sw\.js/.test(x)); ok(!q.length, 'volvió a pedir ' + q.slice(0, 3));
      s.cerrar(); const t2 = await abre(p); ok(t2 < 2500, 'sin señal tardó ' + t2);
    },
    async 'versión nueva con buena señal: entra al abrir, entera'(s) {
      const p = await celu(s); s.version = s.app = '9.0.0'; await abre(p); ok((await mezcla(p)).join() === '9.0.0,9.0.0', await mezcla(p)); await p.waitForTimeout(300); ok((await cajas(p)).join() === 'cubo-app-9.0.0', 'cajas: ' + await cajas(p));
    },
    async 'versión nueva con señal lenta: abre la que tiene, entera, y la nueva la próxima'(s) {
      const p = await celu(s); const n0 = s.pedidos.length; s.version = s.app = '9.0.0'; s.demora = r => /version|sw\.js/.test(r) ? 100 : 3000; const t = await abre(p); ok(t < 5000, 'tardó ' + t); ok((await mezcla(p)).join() === `${YA},${YA}`, 'mezcla: ' + await mezcla(p));
      ok(!await p.$('.newver'), 'el cartel espera a que esté bajada'); await espera(p, '9.0.0'); await p.waitForSelector('.newver:has-text("9.0.0")'); { const otra = s.pedidos.slice(n0).filter(r => r === '/js/logic.js' || /^\/(fuentes|temas)\//.test(r)); ok(!otra.length, 'bajó de nuevo lo que no cambió: ' + otra); } ok((await mezcla(p)).join() === `${YA},${YA}`, 'la página abierta sigue con la suya: ' + await mezcla(p));
      s.demora = r => /version/.test(r) ? 100 : Infinity; await Promise.all([p.waitForNavigation({ waitUntil: 'commit' }), p.click('.newver')]); await p.waitForSelector('.pl'); ok((await mezcla(p)).join() === '9.0.0,9.0.0', 'ya bajada: ' + await mezcla(p));
    },
    async 'si el celu apaga el service worker, la pantalla abierta sigue con su versión'(s) {
      const p = await celu(s); await abre(p); s.version = s.app = '9.0.0'; await p.evaluate(() => navigator.serviceWorker.controller.postMessage({ bajar: true })); await espera(p, '9.0.0'); await p.waitForTimeout(300);
      const cdp = await p.context().newCDPSession(p); await cdp.send('ServiceWorker.enable'); await cdp.send('ServiceWorker.stopAllWorkers'); await p.waitForTimeout(300);
      ok((await mezcla(p)).join() === `${YA},${YA}`, 'mezcla: ' + await mezcla(p)); await abre(p); ok((await mezcla(p)).join() === '9.0.0,9.0.0', 'al abrir de nuevo: ' + await mezcla(p));
    },
    async 'una partida libre se pone al día al desbloquear el celu'(s) {
      const p = await celu(s, null); await p.goto(s.u); const r = await p.evaluate(async () => { const { libre } = await import('/js/libre.js'), env = []; let f; const ch = { on: () => ch, subscribe: g => { f = g; }, send: m => { env.push(m.event); return Promise.resolve(); } };
        libre.start({ channel: () => ch, removeChannel() {} }, 'yo'); libre.create('yo', 'otro'); env.length = 0; document.dispatchEvent(new Event('visibilitychange')); return env.join(); }); ok(r === 'who,m', 'mandó: ' + r);
    },
    async 'publicación a medias: no la toma hasta que esté completa'(s) {
      const p = await celu(s); s.version = '9.0.0'; await abre(p); ok((await mezcla(p)).join() === `${YA},${YA}`, await mezcla(p)); s.app = '9.0.0'; await abre(p); ok((await mezcla(p)).join() === '9.0.0,9.0.0', await mezcla(p));
    },
    async 'se corta a mitad de bajar la nueva: sigue la que estaba'(s) {
      const p = await celu(s); s.version = s.app = '9.0.0'; s.demora = r => /ui\.js/.test(r) ? Infinity : 0; const t = await abre(p); ok(t < 5000, 'tardó ' + t); ok((await mezcla(p)).join() === `${YA},${YA}`, await mezcla(p)); s.demora = () => Infinity; const t2 = await abre(p); ok(t2 < 5500 && (await mezcla(p))[0] === YA, 'segunda vez ' + t2);
    },
    async 'desde lo que tienen instalado hoy'(s) {
      const viejo = path.join(ROOT, 'sw-viejo-prueba.js'); fs.writeFileSync(viejo, execFileSync('git', ['show', '764142f:sw.js'], { cwd: ROOT }));
      try { const p = await celu(s, 'sw-viejo-prueba.js'); await abre(p); ok((await cajas(p)).join() === 'cubo-v1', 'arranca con la caja vieja'); await p.evaluate(() => fetch('temas/starcraft/zerg.webp')); await instalar(p, 'sw.js'); ok((await cajas(p)).join() === 'cubo-app-' + YA, 'cajas: ' + await cajas(p));
        ok(await p.evaluate(async v => !!await (await caches.open('cubo-app-' + v)).match('temas/starcraft/zerg.webp'), YA), 'conserva lo que ya había bajado'); s.demora = () => Infinity; const t = await abre(p); ok(t < 3500, 'tardó ' + t); } finally { fs.unlinkSync(viejo); }
    },
    async 'si la app no arranca, dice qué falló'(s) {
      s.cambia = (r, t) => r === '/js/logic.js' ? 'export const = 1;' : t; const p = await celu(s, null); await p.clock.install(); await p.goto(s.u); await p.waitForTimeout(300); await p.clock.fastForward(12500); await p.waitForSelector('button:has-text("Reintentar")'); const x = await p.textContent('#app'); ok(/La app no arrancó/.test(x) && /SyntaxError|Unexpected/.test(x) && /logic\.js/.test(x), x); if (OUT) await p.screenshot({ path: path.join(OUT, '1-no-arranca.png') });
      s.cambia = (r, t) => t; await p.click('button:has-text("Reintentar")'); await p.waitForSelector('.pl');
    },
    async 'si se cuelga el estilo, la emergencia se ve igual'(s) {
      s.demora = r => /app\.css/.test(r) ? Infinity : 0; const p = await celu(s, null); await p.goto(s.u, { waitUntil: 'commit' }); await p.waitForSelector('button:has-text("Reintentar")', { timeout: 15000 }); await p.waitForTimeout(1500); ok(await p.$('button:has-text("Reintentar")'), 'la app sin estilo no la tiene que tapar');
    },
    async 'si se rompe una pantalla, lo muestra y vuelve al inicio'(s) {
      s.cambia = (r, t) => r === '/js/app.js' ? t.replace('function Login(', "function Login(...x) { if (location.hash === '#rota') throw new Error('prueba rota'); return Login0(...x); }\nfunction Login0(") : t; const p = await celu(s, null); await p.goto(s.u + '#rota'); await p.waitForSelector('button:has-text("Reintentar")'); ok(/Se rompió esta pantalla/.test(await p.textContent('#app')) && /prueba rota/.test(await p.textContent('#app')), await p.textContent('#app')); if (OUT) await p.screenshot({ path: path.join(OUT, '2-pantalla-rota.png') });
      await p.click('button:has-text("Reintentar")'); await p.waitForSelector('.pl');
    },
  };
  // De a tres a la vez, para que no tarde ni se estorben.
  const cola = Object.entries(casos).filter(([n]) => !process.env.SOLO || n.includes(process.env.SOLO)); let mal = 0;
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = cola.shift());) { const s = await servidor(); try { await x[1](s); console.log('ok · ' + x[0]); } catch (e) { mal++; console.log(`FALLA · ${x[0]}: ${e.message.split('\n')[0]}`); } s.cerrar(); } }));
  await b.close(); if (mal) process.exit(1);
})();
