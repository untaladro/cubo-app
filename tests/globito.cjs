// El globito del ícono con los avisos sin ver, con el service worker de verdad y avisos entregados por el navegador.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/globito.cjs
// El navegador de prueba no tiene ícono: se anota qué número le piden. No se conecta a la base.
const { chromium } = require('playwright');
const URL_ = 'http://localhost:8765/', ok = (x, m) => { if (!x) throw new Error(m); };
(async () => {
  const b = await chromium.launch({ channel: 'chromium' }), ctx = await b.newContext(), errs = []; let paso = 'arranque', reg;
  await ctx.grantPermissions(['notifications'], { origin: URL_.slice(0, -1) });
  await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  await ctx.addInitScript(() => { if (location.protocol === 'about:') return; window.borrados = 0; navigator.clearAppBadge = async () => { window.borrados++; if (window.sinGlobo) throw new Error('no'); }; });
  const fijo = await ctx.newPage(), cdp = await ctx.newCDPSession(fijo); // queda en blanco: no cuenta como la app abierta
  cdp.on('ServiceWorker.workerRegistrationUpdated', e => { for (const x of e.registrations) if (!x.isDeleted) reg = x.registrationId; });
  await cdp.send('ServiceWorker.enable');
  const abrir = async () => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL_); await p.waitForFunction(() => window.borrados > 0, null, { timeout: 8000 }); await p.waitForTimeout(200); return p; };
  try {
    let p = await abrir(); await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; });
    const w = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
    await w.evaluate(() => { self.globos = []; navigator.setAppBadge = async n => { self.globos.push(n); }; });
    const globos = () => w.evaluate(() => self.globos.join()), hay = () => w.evaluate(async () => (await registration.getNotifications()).map(n => n.title).sort().join());
    const llega = async (title, tag) => { const n = await hay(); await cdp.send('ServiceWorker.deliverPushMessage', { origin: URL_.slice(0, -1), registrationId: reg, data: JSON.stringify({ title, tag, body: 'prueba', url: '#cubo' }) });
      for (let i = 0; i < 30 && await hay() === n; i++) await fijo.waitForTimeout(50); await fijo.waitForTimeout(150); };

    paso = 'con la app a la vista'; await llega('Uno', 'a'); ok(await hay() === 'Uno', 'el aviso se muestra igual: ' + await hay()); ok(await globos() === '', 'a la vista no va globito: ' + await globos());
    paso = 'vuelve a la app'; const antes = await p.evaluate(() => window.borrados);
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(150); ok(await hay() === 'Uno' && await p.evaluate(() => window.borrados) === antes, 'al irse no se borra nada');
    await p.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); }); await p.waitForTimeout(300); ok(await hay() === '' && await p.evaluate(() => window.borrados) === antes + 1, 'al volver se borran: ' + await hay());
    paso = 'con la app cerrada'; await p.close(); await llega('Uno', 'a'); await llega('Dos', 'b'); ok(await globos() === '1,2', 'cuenta los que hay: ' + await globos()); await llega('Dos bis', 'b'); ok(await hay() === 'Dos bis,Uno' && await globos() === '1,2,2', 'uno que reemplaza a otro no suma: ' + await globos());
    paso = 'al abrirla'; p = await abrir(); ok(await hay() === '', 'se van los avisos: ' + await hay()); await p.close();
    paso = 'si el celu no deja poner el globito'; await w.evaluate(() => { navigator.setAppBadge = async () => { throw new Error('no'); }; }); await llega('Tres', 'c'); ok(await hay() === 'Tres', 'el aviso llega igual');
    paso = 'si el celu no lo tiene (Android)'; await w.evaluate(() => { navigator.setAppBadge = undefined; }); await llega('Cuatro', 'd'); ok(await hay() === 'Cuatro,Tres', 'el aviso llega igual');
    await ctx.addInitScript(() => { window.sinGlobo = true; }); p = await abrir(); ok(await hay() === '', 'y al abrir se borran aunque falle el globito');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · globito del ícono');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); process.exitCode = 1; }
  await b.close();
})();
