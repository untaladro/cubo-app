// Anuncios: el Admin y los mods le escriben a todo el grupo; a cada uno le queda en pantalla hasta que lo cierra.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/anuncios.cjs [carpeta de capturas]   (ESCALA=2, MODO=light, SKIN=starcraft)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2], SKIN = process.env.SKIN || 'arcade'; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' }), ok = (x, m) => { if (!x) throw new Error(m); };
(async () => {
  const b = await chromium.launch(), errs = []; let paso = '';
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); localStorage.setItem('fake-dos', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  // Cada celu recuerda por su lado qué anuncio ya vio.
  const celu = async nick => { const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(nick + ': ' + e.message)); p.on('dialog', d => d.accept());
    if (nick) await p.addInitScript(n => { window.__yo = n; const P = Storage.prototype, k = x => x === 'cubo-anuncio-visto' ? n + ':' + x : x; for (const f of ['getItem', 'setItem', 'removeItem']) { const o = P[f]; P[f] = function (x, ...r) { return o.call(this, k(x), ...r); }; } }, nick);
    return p; };
  const ir = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(200); };
  const abrir = async (p, h) => { await p.goto('http://localhost:8765/#' + h); await p.waitForSelector('.tabs'); await p.waitForTimeout(250); };
  const db = (p, f) => p.evaluate(f => { const d = JSON.parse(localStorage.getItem('fake-db')); const r = new Function('d', f)(d); localStorage.setItem('fake-db', JSON.stringify(d)); return r; }, f);
  const shot = async (p, n) => { if (OUT) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
  const mandar = async (p, t) => { await p.fill('textarea[aria-label="Anuncio para todos"]', t); await p.click('button:text-is("Mandar a todos")'); await p.waitForFunction(() => !document.querySelector('textarea[aria-label="Anuncio para todos"]').value); };
  const cartel = p => p.locator('.anuncio');
  try {
    paso = 'entrar los tres'; const x = await celu(''); await x.goto('http://localhost:8765/'); await x.waitForSelector('.pl'); await x.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await x.click(`.pad button:text-is("${d}")`); await x.waitForTimeout(150); } await x.waitForSelector('.tabs');
    await db(x, `for (const n of ['Chori', 'Raka']) Object.assign(d.t.members.find(z => z.nick === n), { user_id: 'u-' + n, status: 'active' }); d.t.settings.find(z => z.key === 'theme').value = '${SKIN}';`); await x.close();
    const mod = await celu('Taladro'), otro = await celu('Chori'), admin = await celu('Raka'); await abrir(mod, 'gente'); await abrir(otro, 'gente'); await abrir(admin, 'gente');
    ok(!await otro.locator('textarea, h3:text-is("Anuncios")').count(), 'el que no es Admin ni mod no ve nada para mandar'); ok(await admin.locator('textarea').count() === 1, 'el Admin también puede');
    ok(await mod.locator('button:text-is("Mandar a todos")').isDisabled(), 'vacío no se manda');
    paso = 'mandar: les aparece a todos menos a quien lo mandó'; await ir(otro, 'pool'); await mandar(mod, 'Mañana arrancamos 13 en punto.\nTraigan efectivo para el asado: https://maps.app.goo.gl/abc?x=1');
    await cartel(otro).waitFor(); await cartel(admin).waitFor(); ok(!await cartel(mod).count(), 'a quien lo mandó no'); const t = await cartel(otro).textContent(); ok(/Taladro/.test(t) && /13 en punto/.test(t), 'dice quién y qué: ' + t);
    ok(await cartel(otro).locator('a').getAttribute('href') === 'https://maps.app.goo.gl/abc?x=1', 'el link se puede tocar'); await shot(otro, '1-llega'); await shot(mod, '2-mandar');
    paso = 'queda hasta que lo cierra, y no vuelve'; await abrir(otro, 'cubo'); await cartel(otro).waitFor(); await otro.click('.anuncio button:text-is("Entendido")'); await cartel(otro).waitFor({ state: 'detached' }); await abrir(otro, 'cubo'); ok(!await cartel(otro).count(), 'volvió a aparecer');
    ok(await cartel(admin).count() === 1, 'a los demás les sigue'); await ir(otro, 'gente'); ok(/13 en punto/.test(await otro.textContent('.anun')) && !await otro.locator('.anun .del').count(), 'se puede releer en Gente, sin poder borrarlo');
    paso = 'en plena partida no tapa nada'; await ir(otro, 'daditos'); await mandar(mod, 'Se corre a las 14'); await otro.waitForFunction(() => /Se corre a las 14/.test(document.querySelector('.toast')?.textContent || '')); ok(!await cartel(otro).count(), 'no tiene que tapar la partida'); await ir(otro, 'torneo'); await cartel(otro).waitFor();
    paso = 'varios sin ver, de a uno y en orden'; ok(/13 en punto/.test(await cartel(admin).textContent()) && /1 de 2/.test(await cartel(admin).textContent()), 'primero el más viejo'); await admin.click('.anuncio button:text-is("Siguiente")'); await admin.waitForFunction(() => /a las 14/.test(document.querySelector('.anuncio')?.textContent || '')); await admin.click('.anuncio button:text-is("Entendido")'); await cartel(admin).waitFor({ state: 'detached' });
    paso = 'borrar'; await admin.click('.anun:has-text("a las 14") .del'); await cartel(otro).waitFor({ state: 'detached' }); ok(await admin.locator('.anun').count() === 1, 'queda el otro');
    paso = 'los viejos no saltan'; await db(mod, "d.t.anuncios.push({ id: 'viejo', texto: 'de hace una semana', member_id: d.t.members.find(z => z.nick === 'Taladro').id, created_at: new Date(Date.now() - 7 * 864e5).toISOString() });"); await otro.evaluate(() => localStorage.removeItem('cubo-anuncio-visto')); await abrir(otro, 'cubo'); ok(/13 en punto/.test(await cartel(otro).textContent()) && !/ de /.test(await cartel(otro).locator('.pideav-b').textContent()), 'el de hace una semana no cuenta');
    paso = 'un anuncio largo entra en la pantalla'; await ir(admin, 'gente'); await mandar(admin, ('Larguísimo '.repeat(30)).slice(0, 279)); await otro.click('.anuncio button'); await otro.waitForFunction(() => /Largu/.test(document.querySelector('.anuncio')?.textContent || '')); for (const [w, h] of [[390, 844], [320, 568]]) { await otro.setViewportSize({ width: w, height: h }); await otro.waitForTimeout(150); const r = await cartel(otro).evaluate(e => { const x = e.getBoundingClientRect(), t = document.querySelector('.tabs').getBoundingClientRect(), z = e.querySelector('button').getBoundingClientRect(); return { arriba: x.top, der: innerWidth - x.right, boton: t.bottom - z.bottom, toca: e.contains(document.elementFromPoint(z.left + z.width / 2, z.top + z.height / 2)) }; }); ok(r.arriba > 0 && r.der >= 0 && r.boton > 40 && r.toca, w + ' de ancho: ' + JSON.stringify(r)); }
    await otro.setViewportSize({ width: 390, height: 844 }); await shot(otro, '3-largo');
    ok(!errs.length, errs.join(' | ')); console.log('ok · anuncios');
  } catch (e) { console.log(`FALLA en "${paso}": ${e.message.split('\n')[0]} ${errs.join(' | ')}`); process.exitCode = 1; }
  await b.close();
})();
