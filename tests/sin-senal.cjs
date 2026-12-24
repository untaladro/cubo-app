// Sin señal: la app abre con la última copia guardada en el celu, avisa, no dispara nada sola y se recupera.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/sin-senal.cjs [carpeta de capturas]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };

(async () => {
  const b = await chromium.launch();
  // Un celu nuevo con el simulador, ya adentro como Taladro y con la copia guardada.
  const celu = async (real = false) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    if (!real) await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
    if (!real) await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
    await ctx.route(/fonts\.(googleapis|gstatic)|supabase\.co/, r => r.abort()); await ctx.routeWebSocket(/.*/, ws => ws.close()); // ni el canal en vivo: nunca se toca la app de verdad
    await p.addInitScript(() => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); });
    p.shot = n => OUT && p.screenshot({ path: path.join(OUT, n + '.png') });
    if (real) return p;
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (const d of '1234') await p.click(`.pad button:text-is("${d}")`);
    await p.waitForTimeout(150); for (const d of '1234') await p.click(`.pad button:text-is("${d}")`);
    await p.waitForSelector('.tabs'); await p.waitForFunction(() => localStorage.getItem('cubo-copia'), null, { timeout: 5000 });
    return p;
  };
  const corte = (p, v) => p.evaluate(v => v == null ? localStorage.removeItem('fake-corte') : localStorage.setItem('fake-corte', v), v);

  const casos = {
    async 'abre sin señal y se recupera sola'() {
      const p = await celu(); await corte(p, 'no'); await p.reload();
      await p.waitForSelector('.tabs', { timeout: 3000 }); await p.waitForSelector('.sincon', { timeout: 8000 });
      ok(/Sin conexión · ves lo de las \d+:\d\d/.test(await p.textContent('.sincon')), 'cartel: ' + await p.textContent('.sincon'));
      for (const r of ['torneo', 'pool', 'copa', 'gente', 'ajustes']) { await p.evaluate(h => { location.hash = h; }, r); await p.waitForTimeout(150); ok(await p.$('.tabs'), 'se cayó en ' + r); }
      await p.evaluate(() => { location.hash = 'cubo'; }); await p.waitForTimeout(150); await p.shot('s1-sin-senal');
      await corte(p, null); await p.click('.sincon button'); await p.waitForSelector('.sincon', { state: 'detached', timeout: 3000 });
      ok(!p.errs.length, p.errs.join());
    },
    async 'se corta con la app abierta: avisa en el momento'() {
      const p = await celu(); await p.waitForTimeout(600); await corte(p, 'no'); await p.context().setOffline(true);
      await p.waitForSelector('.sincon', { timeout: 1500 }); await p.waitForTimeout(1500); await p.shot('s2-app-abierta');
      await corte(p, null); await p.context().setOffline(false); await p.waitForSelector('.sincon', { state: 'detached', timeout: 2500 });
      ok(!p.errs.length, p.errs.join());
    },
    async 'wifi sin internet: avisa cuando se cae el canal'() {
      const p = await celu(); await p.waitForTimeout(600);
      await p.evaluate(() => window.__canal('CHANNEL_ERROR')); await p.waitForTimeout(700); ok(!await p.$('.sincon'), 'el servidor contesta: no tenía que avisar');
      await p.evaluate(() => window.__canal('SUBSCRIBED')); await corte(p, 'no'); await p.evaluate(() => window.__canal('TIMED_OUT')); await p.waitForSelector('.sincon', { timeout: 1500 });
      await corte(p, null); await p.evaluate(() => window.__canal('SUBSCRIBED')); await p.waitForSelector('.sincon', { state: 'detached', timeout: 2500 });
    },
    async 'con señal lenta muestra la copia al toque'() {
      const p = await celu(); await corte(p, '7000'); const t = Date.now(); await p.reload(); await p.waitForSelector('.tabs', { timeout: 3000 });
      ok(Date.now() - t < 3000, 'tardó ' + (Date.now() - t)); ok(!await p.$('.sincon'), 'avisa demasiado pronto');
      await p.waitForSelector('.sincon', { timeout: 6500 }); await p.waitForSelector('.sincon', { state: 'detached', timeout: 6000 });
    },
    async 'una copia vieja no arranca el torneo sola'() {
      const p = await celu();
      await p.evaluate(() => { const db = window.__fakeDb(), id = crypto.randomUUID(), hoy = new Date(), ms = db.t.members.slice(0, 4).concat(db.t.members.find(m => m.nick === 'Taladro'));
        db.t.cubos.push({ id, title: 'x', status: 'confirmed', format: 'elim', clock_mode: 'round', clock_minutes: 40, is_test: true, day: null, created_at: hoy.toISOString(), created_by: ms[4].id });
        for (const m of ms) db.t.signups.push({ cubo_id: id, member_id: m.id, created_at: hoy.toISOString(), ready_at: hoy.toISOString() });
        localStorage.setItem('fake-db', JSON.stringify(db)); const c = JSON.parse(localStorage.getItem('cubo-copia')); Object.assign(c.d, { cubos: db.t.cubos, signups: db.t.signups }); window.__c = JSON.stringify(c); });
      // La copia queda escrita justo antes de recargar, con la mesa completa y sin draft.
      await p.evaluate(() => { localStorage.setItem('fake-corte', 'no'); localStorage.setItem('cubo-copia', window.__c); }); await p.reload();
      await p.waitForSelector('.mesa8 .plgrid', { timeout: 4000 }); await p.waitForTimeout(8500);
      ok((await p.evaluate(() => window.__fakeDb().t.drafts.length)) === 0, 'arrancó un draft desde una copia vieja');
      await corte(p, null); await p.click('.sincon button'); await p.waitForFunction(() => window.__fakeDb().t.drafts.length === 1, null, { timeout: 9000 });
    },
    async 'un cambio que llega mientras se relee todo no se pierde'() {
      const p = await celu(); await p.waitForTimeout(600); await corte(p, '1200');
      await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(300);
      await p.evaluate(() => window.supabase.createClient().from('venues').insert({ name: 'Sede nueva' }).select()); await p.waitForTimeout(2600);
      ok(await p.evaluate(() => JSON.parse(localStorage.getItem('cubo-copia')).d.venues.some(v => v.name === 'Sede nueva')), 'la lectura vieja pisó el cambio');
    },
    // Desbloquear el celu: se ve la pantalla, se cae el canal, se reconecta y vuelve a mandar los cambios. Antes se leía todo 4 veces.
    async 'al volver a la app se leen los datos dos veces, no cuatro'() {
      const p = await celu(); await p.waitForTimeout(2600);
      const volver = (orden, listo = true) => p.evaluate(async ([orden, listo]) => { const n0 = window.__lecturas || 0, z = ms => new Promise(r => setTimeout(r, ms));
        const ver = () => document.dispatchEvent(new Event('visibilitychange')), cae = () => window.__canal('CHANNEL_ERROR');
        if (orden) { ver(); await z(20); cae(); } else { cae(); await z(20); ver(); }
        await z(700); window.__canal('SUBSCRIBED'); await z(900); if (listo) window.__canalListo(); await z(4600); return window.__lecturas - n0; }, [orden, listo]);
      await corte(p, '300'); const a = await volver(true), b = await volver(false), c = await volver(true, false);
      ok(a === 2, 'leyó ' + a + ' veces'); ok(b === 2, 'si primero se cae el canal, leyó ' + b); ok(c === 2, 'si el canal no avisa que está listo, leyó ' + c + ': tiene que releer igual');
      // Una lectura que quedó colgada mientras el celu dormía no frena la de la vuelta.
      await corte(p, '60000'); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(2300); await corte(p, null);
      const n = await p.evaluate(() => window.__lecturas); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(300); ok(await p.evaluate(() => window.__lecturas) === n + 1, 'una lectura colgada frenó la nueva'); ok(!p.errs.length, p.errs.join());
    },
    async 'al salir se borra la copia'() {
      const p = await celu(); await p.evaluate(() => window.supabase.createClient().auth.signOut()); await p.waitForSelector('.plgrid');
      ok((await p.evaluate(() => localStorage.getItem('cubo-copia'))) === null, 'quedó la copia guardada'); await p.reload(); await p.waitForSelector('.plgrid');
    },
    async 'Reintentar sin señal no borra la app guardada'() {
      const p = await celu(); await p.evaluate(async () => { localStorage.setItem('fake-corte', 'no'); localStorage.removeItem('cubo-copia'); await (await caches.open('cubo-v1')).put('prueba', new Response('x')); });
      await p.reload(); await p.waitForSelector('button:text-is("Reintentar")', { timeout: 15000 });
      await p.context().route('**/manifest.webmanifest', r => r.abort()); await Promise.all([p.waitForEvent('load'), p.click('button:text-is("Reintentar")')]);
      ok((await p.evaluate(() => caches.has('cubo-v1'))), 'borró la app guardada');
    },
    // Con la librería de Supabase de verdad: sesión vencida y el servidor inalcanzable.
    async 'sesión vencida sin señal (librería real)'() {
      const f = await celu(), dato = await f.evaluate(() => ({ copia: localStorage.getItem('cubo-copia'), uid: JSON.parse(localStorage.getItem('cubo-auth')).user.id }));
      const p = await celu(true); await p.goto('http://localhost:8765/icons/icon-192.png');
      await p.evaluate(({ copia, uid }) => { localStorage.setItem('cubo-copia', copia);
        const jwt = [{ alg: 'HS256', typ: 'JWT' }, { sub: uid, exp: 1700000000 }].map(x => btoa(JSON.stringify(x)).replace(/=+$/, '')).join('.') + '.x';
        localStorage.setItem('cubo-auth', JSON.stringify({ access_token: jwt, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 1700000000, user: { id: uid } })); }, dato);
      await p.goto('http://localhost:8765/'); await p.waitForSelector('.tabs', { timeout: 4000 }); await p.waitForSelector('.sincon', { timeout: 9000 });
      await p.waitForTimeout(32000); // la librería se rinde recién a los ~30 s: ahí antes aparecía el ingreso
      ok(await p.$('.tabs') && !await p.$('.newnick'), 'te mandó a poner el PIN por estar sin señal'); ok(!p.errs.length, p.errs.join());
    },
  };
  const res = await Promise.all(Object.entries(casos).map(async ([n, f]) => { try { await f(); return 'ok · ' + n; } catch (e) { return 'FALLA · ' + n + ': ' + e.message.split('\n')[0]; } }));
  console.log(res.join('\n')); await b.close(); if (res.some(r => r.startsWith('FALLA'))) process.exit(1);
})();
