// Avatares y aspecto del tema StarCraft. Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/starcraft.cjs [carpeta de capturas]   (ESCALA=2, SIN_FOTOS=1)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };
const GENTE = ['Taladro', 'Raka', 'Chori', 'Manu', 'Teta', 'Ash', 'Goma', 'Julito', 'Turro', 'LR', 'Maxi', 'Breas', 'Porteria', 'Luggah', 'Pedi', 'Shimmy', 'Bachi', 'Chino', 'Gugu', 'Mardia', 'Porter', 'FKG'];
const FOTO = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"%3E%3Crect width="9" height="9" fill="tomato"/%3E%3C/svg%3E';

(async () => {
  const b = await chromium.launch(), errs = []; let paso = '', p;
  const abrir = async (sinHoja) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' }); p = await ctx.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
    await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
    if (sinHoja) await ctx.route('**/temas/starcraft/retratos/**', r => r.abort());
    await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.pl');
  };
  const db = f => p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('fake-db') || JSON.stringify(window.__fakeDb())); const r = new Function('d', 'a', f)(d, a); localStorage.setItem('fake-db', JSON.stringify(d)); return r; }, [f, { GENTE, FOTO }]);
  const tema = t => db(`const s = d.t.settings.find(x => x.key === 'theme'); if (s) s.value = '${t}'; else d.t.settings.push({ key: 'theme', value: '${t}' });`);
  const reabrir = async () => { await p.reload(); await p.waitForSelector('.tabs, .plgrid'); await p.waitForTimeout(400); };
  const shot = async (n, sel) => { if (!OUT) return; await p.waitForTimeout(300); await (sel ? p.locator(sel).first() : p).screenshot({ path: path.join(OUT, n + '.png') }); };
  const ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(200); };
  // Lo que se ve en pantalla y sigue con una letra del Arcade
  const restos = () => p.evaluate(() => [...document.querySelectorAll('.app *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && /[\w¿¡]/.test(n.textContent)) && e.getClientRects().length && /^"?(Press Start|Luckiest|VT323|Bungee)/.test(getComputedStyle(e).fontFamily)).map(e => e.className + ':' + e.textContent.trim().slice(0, 18)));
  const limpia = async d => { const r = await restos(); ok(!r.length, `letra del Arcade en ${d}: ${[...new Set(r)].slice(0, 6).join(' | ')}`); };
  try {
    paso = 'la selección: una unidad distinta cada uno, y la foto de quien tiene'; await abrir();
    await db(`const g = d.t.members[0], v = d.t.members; d.t.members = a.GENTE.map(n => ({ ...g, id: (v.find(x => x.nick === n) || { id: crypto.randomUUID() }).id, nick: n, avatar: n === 'Taladro' ? { hc: 1, sc: 3, tn: { t: 3, p: 1, v: 4, g: 0, f: 7 } } : null, avatar_url: ${process.env.SIN_FOTOS ? 'null' : "n === 'Manu' ? a.FOTO : null"} }));`);
    await tema('starcraft'); const { EJEMPLOS } = await import(path.join(ROOT, 'js/temas-ejemplos.js')), ficha = JSON.stringify(EJEMPLOS.starcraft);
    await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), ficha); await reabrir(); await p.waitForSelector('.plp .avsc');
    const n = process.env.SIN_FOTOS ? 22 : 21, u = await p.$$eval('.plp .avsc', L => L.map(x => x.getAttribute('src'))); ok(u.length === n && new Set(u).size === n, `son ${u.length} y distintos ${new Set(u).size}`);
    ok(process.env.SIN_FOTOS || await p.locator('.plimg').count() === 1, 'la foto se conserva'); ok(process.env.SIN_FOTOS || await p.$eval('.plp:has(.plimg)', e => getComputedStyle(e, '::after').backgroundImage) === 'none', 'nada encima de la foto'); await limpia('la selección');
    await p.setViewportSize({ width: 390, height: 1480 }); await shot('1-seleccion'); await p.setViewportSize({ width: 390, height: 844 });
    paso = 'cada retrato existe, entero y de cara, y nada repetido entre razas';
    const mal = await p.evaluate(async () => { const m = await import('/js/avatares-sc2.js'), R = m.RASGOS, L = [], v = new Set(); for (const [r, k] of ['tu', 'pu', 'zu'].entries()) for (let i = 0; i < R[k].opts.length; i++) for (const f of ['cara', 'busto']) { const src = m[f](null, { nick: 'x', avatar: { star: { r, [k]: i } } }).match(/src="([^"]+)"/)[1], im = new Image(); im.src = src; try { await im.decode(); } catch { L.push(src); } if (v.has(src) || (f === 'cara' ? im.width !== 160 || im.height !== 160 : im.width !== 240 || im.height !== 364)) L.push(src + ' ' + im.width + 'x' + im.height); v.add(src); } return [L, v.size]; });
    ok(!mal[0].length && mal[1] === 102, `retratos: ${mal[1]} · ${mal[0].slice(0, 4)}`);
    paso = 'entrar'; await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs'); await p.evaluate(() => localStorage.removeItem('cubo-tema-prueba')); await reabrir(); await shot('2-inicio'); await limpia('el inicio');
    paso = 'las demás pantallas'; for (const [h, sel] of [['gente', '.av .avsc'], ['copa', '.bart'], ['copa/historico', '.campeones, .htab, .bart'], ['torneo', '.bart'], ['pool', '.bart']]) { await ir(h); await p.waitForSelector(sel); await shot('3-' + h.replace('/', '-')); await limpia(h); }
    paso = 'las consolas: piezas enteras, nada queda tapado y los botones se tocan';
    { const c = await p.evaluate(async () => { const m = await import('/js/temas-ejemplos.js'), u = [...new Set(JSON.stringify(m.EJEMPLOS.starcraft).match(/temas\/starcraft\/[\w/-]+\.(?:webp|ttf|mp3)/g))], mal = []; for (const x of u) if (!(await fetch(x)).ok) mal.push(x); return [mal, u.length]; }); ok(!c[0].length && c[1] > 30, 'archivos que faltan: ' + c[0]); }
    for (const [w, al] of [[390, 844], [320, 568], [1100, 800]]) { await p.setViewportSize({ width: w, height: al }); for (const h of ['cubo', 'torneo', 'pool', 'gente', 'copa', 'ajustes']) { await ir(h);
      const r = await p.evaluate(async () => { const B = document.querySelector('.body'), T = document.querySelector('.tabs'), caja = e => e.getBoundingClientRect(); B.scrollTop = 1e6; await new Promise(r => setTimeout(r, 60));
        const marco = getComputedStyle(T, '::before').borderImageSource, borde = getComputedStyle(document.querySelector('.bar'), '::after').borderImageSource, pico = { terran: 12, protoss: 19, zerg: 29 }[marco.match(/consola\/(\w+)-base/)?.[1]];
        const fin = Math.max(...[...B.children].filter(e => e.getClientRects().length && getComputedStyle(e).position !== 'fixed').map(e => caja(e).bottom)), t = caja(T), A = [...T.querySelectorAll('a')], toca = A.every(a => { const x = caja(a); return a.contains(document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2)); });
        B.scrollTop = 0; return { pico, borde: /consola\/\w+-(base|borde)/.test(borde), libre: Math.round(t.top + pico - fin), abajo: Math.round(innerHeight - t.bottom), toca, ancho: document.documentElement.scrollWidth <= innerWidth }; });
      ok(r.pico && r.borde && r.libre >= 0 && r.abajo === 0 && r.toca && r.ancho, `${h} a ${w}: ${JSON.stringify(r)}`); } } await p.setViewportSize({ width: 390, height: 844 });
    paso = 'la letra del logo tiene acentos'; ok(await p.evaluate(async () => { await document.fonts.load('20px StarCraft'); const x = document.createElement('canvas').getContext('2d'), w = (f, c) => { x.font = '40px ' + f; return x.measureText(c).width; }; return [...'ÁÉÍÓÚÑáéíóúñÜ¡¿·'].every(c => w('StarCraft, monospace', c) === w('StarCraft, serif', c)); }), 'faltan letras');
    paso = 'el editor'; await ir('ajustes'); await limpia('ajustes'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    const rasgos = () => p.$$eval('.avedit .tl', L => L.map(x => x.textContent)), valor = i => p.locator('.trait').nth(i).locator('.tv').textContent(), foto = () => p.getAttribute('.avedit .avtn', 'src'); ok((await rasgos()).join() === 'Raza,Unidad,Color de equipo', 'rasgos: ' + await rasgos());
    ok(await valor(0) === 'Terran' && await valor(1) === 'Jim Raynor', 'arranca con Raynor'); await shot('4-editor', '.avedit');
    for (const r of ['Protoss', 'Zerg', 'Terran', 'Protoss']) { const a = await foto(); await p.click('button[aria-label="Raza: siguiente"]'); ok(await valor(0) === r && await foto() !== a, 'raza ' + r); }
    { const a = await foto(); await p.click('button[aria-label="Unidad: siguiente"]'); ok(await foto() !== a, 'la unidad cambia'); }
    { const pc = () => p.$eval('.plbig .pl', e => e.style.getPropertyValue('--pc')), a = await pc(); await p.click('button[aria-label="Color de equipo: siguiente"]'); await p.waitForTimeout(60); ok(await pc() !== a, 'el marco toma el color de equipo'); }
    const elegida = await valor(1); await p.click('.avedit button:has-text("Guardar")'); await p.waitForSelector('.toast:has-text("guardado")');
    const m = await db(`return d.t.members.find(x => x.nick === 'Taladro');`); ok(m.avatar.star.r === 1 && m.avatar.tn.t === 3 && m.avatar.sc === 3 && !m.avatar_url, 'se guarda aparte: ' + JSON.stringify(m.avatar));
    await reabrir(); await ir('ajustes'); await p.click('button:has-text("Cambiar avatar")'); ok(await valor(1) === elegida, 'queda elegida ' + elegida);
    paso = 'si los retratos no bajan, los cuberos de siempre'; await p.context().close(); await abrir(true); await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), ficha); await reabrir(); await p.waitForSelector('.plspr svg');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · starcraft');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
