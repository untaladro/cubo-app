// Avatares del Arcade: las tortugas de 1989. Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/tortugas.cjs [carpeta de capturas]   (MODO=light)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };
const GENTE = ['Taladro', 'Raka', 'Chori', 'Manu', 'Teta', 'Ash', 'Goma', 'Julito', 'Turro', 'LR', 'Maxi', 'Breas', 'Porteria', 'Luggah', 'Pedi', 'Shimmy'];
const FOTO = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"%3E%3Crect width="9" height="9" fill="tomato"/%3E%3C/svg%3E';

(async () => {
  const b = await chromium.launch(), errs = []; let paso = '', p;
  const abrir = async (sinModulo) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' }); p = await ctx.newPage(); p.setDefaultTimeout(5000);
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
    await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
    if (sinModulo) await ctx.route('**/js/avatares-tortugas.js', r => r.abort());
    if (!process.env.LETRAS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
    await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.pl');
  };
  const db = f => p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('fake-db') || JSON.stringify(window.__fakeDb())); const r = new Function('d', 'a', f)(d, a); localStorage.setItem('fake-db', JSON.stringify(d)); return r; }, [f, { GENTE, FOTO }]);
  const reabrir = async () => { await p.reload(); await p.waitForSelector('.tabs, .plgrid'); await p.waitForTimeout(400); };
  const shot = async (n, sel) => { if (!OUT) return; await p.waitForTimeout(300); await (sel ? p.locator(sel).first() : p).screenshot({ path: path.join(OUT, n + '.png') }); };
  try {
    paso = 'la selección: tortugas distintas, y la foto de quien tiene'; await abrir();
    await db(`const g = d.t.members[0], v = d.t.members; d.t.members = a.GENTE.map((n, i) => ({ ...g, id: (v.find(x => x.nick === n) || { id: crypto.randomUUID() }).id, nick: n, avatar: n === 'Raka' ? { bg: 1, hc: 0, sc: 10, hair: 0, skin: 0, shirt: 1 } : null, avatar_url: n === 'Manu' || n === 'Taladro' ? a.FOTO : null }));`);
    await reabrir(); await p.waitForSelector('.plp .avtn');
    const u = await p.$$eval('.plp .avtn', L => L.map(x => x.src)); ok(u.length === 14 && new Set(u).size === 14, `son ${u.length} y distintas ${new Set(u).size}`);
    ok(await p.locator('.plimg').count() === 2 && !await p.$('.plspr svg'), 'los que tienen foto la conservan en la selección'); await p.setViewportSize({ width: 390, height: 1120 }); await shot('1-seleccion'); await p.setViewportSize({ width: 390, height: 844 });
    paso = 'entrar'; await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs');
    paso = 'listas: la cara, y la foto si tiene'; await p.evaluate(() => { location.hash = 'gente'; }); await p.waitForSelector('.av .avsf');
    ok(await p.$$eval('.body .av img', L => L.filter(x => x.src.startsWith('data:image/svg')).length) >= 2, 'los que tienen foto la conservan en las listas'); await shot('2-gente');
    paso = 'elegir la tortuga'; await p.evaluate(() => { location.hash = 'ajustes'; }); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    ok((await p.$$eval('.avedit .tl', L => L.map(x => x.textContent).join())) === 'Tortuga,Pose,Vincha,Verde,Fondo', 'solo lo que cambia en la tortuga');
    const antes = await p.getAttribute('.avedit .avtn', 'src'); for (const k of ['Tortuga', 'Pose', 'Vincha', 'Verde', 'Fondo']) { const a = await p.getAttribute('.avedit .avtn', 'src'); await p.click(`button[aria-label="${k}: siguiente"]`); await p.waitForTimeout(60); ok(await p.getAttribute('.avedit .avtn', 'src') !== a, k + ' no cambia el dibujo'); }
    await shot('3-editor', '.avedit'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForSelector('.toast:has-text("guardado")');
    const m = await db(`return d.t.members.find(x => x.nick === 'Taladro');`); ok(m.avatar.tn && m.avatar.tn.t === 1 && m.avatar.tn.p === 1 && !m.avatar_url, 'usa la tortuga: ' + JSON.stringify(m).slice(0, 200)); ok(antes, 'ok');
    paso = 'cambiar entre el avatar y las imágenes guardadas'; const yo = () => db(`return d.t.members.find(x => x.nick === 'Taladro');`), marcada = () => p.$eval('.avimgs .fo.on button', x => x.getAttribute('aria-label')), esta = t => p.waitForSelector(`.avimgs .fo.on button[aria-label="${t}"]`);
    const PNG = process.env.IMG1 ? fs.readFileSync(process.env.IMG1) : Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'), GIF = process.env.IMG2 ? fs.readFileSync(process.env.IMG2) : Buffer.from('R0lGODlhAQABAIAAAP8AAAAAACwAAAAAAQABAAACAkQBADs=', 'base64');
    await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avimgs'); ok(await marcada() === 'Usar el avatar', 'arranca marcado lo que se usa');
    await p.setInputFiles('.avimgs input[type=file]', { name: 'a.png', mimeType: 'image/png', buffer: PNG }); await esta('Usar la imagen 1'); const una = (await yo()).avatar_url; await p.waitForTimeout(30);
    await p.setInputFiles('.avimgs input[type=file]', { name: 'b.gif', mimeType: 'image/gif', buffer: GIF }); await p.waitForFunction(() => document.querySelectorAll('.avimgs .fo').length === 4); await esta('Usar la imagen 1'); const dos = (await yo()).avatar_url; ok(una && dos && una !== dos, 'dos imágenes distintas');
    await shot('4-imagenes', '.avedit');
    await p.click('.avimgs button[aria-label="Usar la imagen 2"]'); await esta('Usar la imagen 2'); ok((await yo()).avatar_url === una, 'vuelve a la primera'); await p.click('.avimgs button[aria-label="Usar el avatar"]'); await esta('Usar el avatar');
    { const x = await yo(); ok(!x.avatar_url && x.avatar.tn.t === 1, 'usa la tortuga elegida'); ok(await p.locator('.avimgs img[src^="data:image"]').count() >= 2, 'las imágenes siguen ahí'); }
    await p.click('.avedit button:text-is("Cerrar")'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForFunction(() => document.querySelectorAll('.avimgs .fo').length === 4); await p.click('.avimgs button[aria-label="Usar la imagen 1"]'); await esta('Usar la imagen 1'); ok((await yo()).avatar_url === dos, 'al volver a abrir, se eligen igual');
    await p.click('.avedit button:has-text("Guardar")'); await p.waitForTimeout(250); ok(!(await yo()).avatar_url, 'guardar el avatar lo pone');
    paso = 'los otros temas siguen con los suyos';
    for (const [tema, sel] of [['streetfighter', '.av .avsf'], ['starcraft', '.av .avsc']]) { await db(`const s = d.t.settings.find(x => x.key === 'theme'); s.value = '${tema}';`); await p.evaluate(() => { location.hash = 'gente'; }); await reabrir(); await p.waitForSelector(sel);
      ok(!await p.$('.avtn'), tema + ' no lleva tortugas'); await p.evaluate(() => { location.hash = 'ajustes'; }); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit'); ok((tema === 'starcraft' ? /Raza/ : /Pelo/).test(await p.textContent('.avedit')), tema + ': el editor es el suyo'); await p.locator('.avimgs').scrollIntoViewIfNeeded(); await shot('5-' + tema); await p.click('.avedit button:has-text("Al azar")'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForTimeout(300); }
    ok(await db(`const t = d.t.members.find(x => x.nick === 'Taladro').avatar; return t.tn.t === 1 && t.sf.p >= 0 && t.star.r >= 0;`), 'quedan la tortuga, el luchador y la unidad');
    paso = 'si el archivo no baja, los cuberos de siempre'; await p.context().close(); await abrir(true); await p.waitForSelector('.plspr svg');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · tortugas');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
