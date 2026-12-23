// Los avisos vienen activados: se piden a todos al abrir, se prenden solos si el permiso ya está, y se apagan solo desde Ajustes.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/avisos.cjs [carpeta de capturas]   (SKIN=streetfighter)
// El navegador de prueba no puede recibir avisos de verdad: el permiso y la suscripción del celu están simulados.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

(async () => {
  const b = await chromium.launch(), errs = []; let paso = '', p;
  const abrir = async (ua, permiso) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block', ...(ua ? { userAgent: ua } : {}) }); p = await ctx.newPage(); p.setDefaultTimeout(5000);
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
    await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
    if (!process.env.LETRAS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await ctx.addInitScript(({ permiso, skin }) => {
      localStorage.setItem('cubo-tour', 'visto'); if (!localStorage.getItem('t-perm')) localStorage.setItem('t-perm', permiso);
      const g = k => localStorage.getItem(k), sub = () => g('t-sub') ? { endpoint: g('t-sub'), toJSON: () => ({ endpoint: g('t-sub'), keys: { p256dh: 'a', auth: 'b' } }), unsubscribe: async () => { localStorage.removeItem('t-sub'); } } : null;
      Object.defineProperty(Notification, 'permission', { get: () => g('t-perm'), configurable: true });
      Notification.requestPermission = async () => { localStorage.setItem('t-pedidos', +g('t-pedidos') + 1); if (g('t-perm') === 'default' && g('t-contesta')) localStorage.setItem('t-perm', g('t-contesta')); return g('t-perm'); };
      const reg = { pushManager: { getSubscription: async () => sub(), subscribe: async () => { localStorage.setItem('t-sub', 'https://push/' + Math.random()); return sub(); } } };
      Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, getRegistrations: async () => [reg], addEventListener() {}, controller: null }, configurable: true });
      const db = JSON.parse(g('fake-db') || 'null'); if (skin && db && !g('t-skin')) { db.t.settings.find(x => x.key === 'theme').value = skin; localStorage.setItem('fake-db', JSON.stringify(db)); localStorage.setItem('t-skin', '1'); }
    }, { permiso, skin: process.env.SKIN || '' });
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs'); await p.waitForTimeout(400);
  };
  const reabrir = async () => { await p.reload(); await p.waitForSelector('.tabs'); await p.waitForTimeout(500); };
  const g = k => p.evaluate(k => localStorage.getItem(k), k), pon = (k, v) => p.evaluate(([k, v]) => localStorage.setItem(k, v), [k, v]), cartel = () => p.isVisible('.pideav');
  const shot = async n => { if (OUT) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
  try {
    paso = 'sin contestar: se pide a todos, aunque no haya cubo ni estén anotados';
    await abrir(null, 'default'); ok(await cartel(), 'el cartel tiene que estar al abrir'); ok(!await g('t-pedidos'), 'la pregunta del celu no puede saltar sola'); await reabrir(); await shot('1-cartel');
    await p.click('.pideav button[aria-label="Cerrar"]'); await p.click('.tabs a[href="#torneo"]'); await p.waitForTimeout(200); ok(!await cartel(), 'cerrado, no vuelve al cambiar de pestaña');
    await reabrir(); ok(await cartel(), 'al abrir de nuevo, vuelve');
    paso = 'cerró la pregunta del celu sin contestar'; await p.click('.pideav button:has-text("Activar")'); await p.waitForTimeout(300); ok(await cartel() && !await g('t-sub'), 'sin respuesta, el cartel sigue');
    paso = 'Permitir'; await pon('t-contesta', 'granted'); await p.click('.pideav button:has-text("Activar")'); await p.waitForSelector('.toast:has-text("Avisos activados")'); ok(await g('t-sub') && !await cartel(), 'tiene que quedar activado y sin cartel');
    await reabrir(); ok(!await cartel(), 'activado, no se pide más');

    paso = 'con el permiso ya dado se prenden solos';
    await p.evaluate(() => localStorage.removeItem('t-sub')); const n = await g('t-pedidos'); await reabrir(); await p.waitForFunction(() => localStorage.getItem('t-sub')); ok(!await cartel(), 'sin cartel'); ok(+await g('t-pedidos') >= +n, 'ok');

    paso = 'se apagan en Ajustes y no vuelven solos';
    await p.evaluate(() => { location.hash = 'ajustes'; }); await p.click('.avisos button:has-text("Apagar en este celu")'); await p.waitForSelector('.toast:has-text("apagados")'); await p.evaluate(() => { location.hash = 'cubo'; }); await reabrir(); await p.waitForTimeout(400);
    ok(!await g('t-sub') && !await cartel(), 'los apagó: ni se prenden ni se piden');
    await p.evaluate(() => { location.hash = 'ajustes'; }); await p.click('.avisos button:has-text("Activar avisos en este celu")'); await p.waitForFunction(() => localStorage.getItem('t-sub')); ok(await g('cubo-avisos-apagados') !== '1', 'al volver a activarlos se borra la marca');

    paso = 'no los quiere y nunca los activó'; await p.context().close();
    await abrir(null, 'default'); await p.evaluate(() => { location.hash = 'ajustes'; }); await p.click('.avisos button:has-text("No los quiero")'); await p.evaluate(() => { location.hash = 'cubo'; }); await reabrir(); ok(!await cartel(), 'dijo que no: no se piden más');
    paso = 'bloqueados en el celu'; await p.context().close(); await abrir(null, 'denied'); ok(!await cartel(), 'bloqueado, el cartel no sirve');
    paso = 'iPhone sin instalar'; await p.context().close(); await abrir(IPHONE, 'default'); ok(await cartel() && /iPhone/.test(await p.textContent('.pideav')), 'en iPhone explica cómo'); ok(!await p.$('.install.home'), 'no hay dos carteles pidiendo lo mismo');
    await p.click('.pideav button:has-text("Cómo se hace")'); ok(/Agregar a inicio/.test(await p.textContent('.pideav')), 'faltan los pasos'); await reabrir(); await p.click('.pideav button:has-text("Cómo se hace")'); await shot('2-iphone');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · avisos activados');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
