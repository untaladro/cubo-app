// Tema Diablo II: los 83 personajes, animados, y la vida en la esfera. Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/diablo.cjs [carpeta de capturas]   (MODO=light, ESCALA=2)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };
const GENTE = ['Taladro', 'Raka', 'Chori', 'Manu', 'Teta', 'Ash', 'Goma', 'Julito', 'Turro', 'LR', 'Maxi', 'Breas', 'Porteria', 'Luggah', 'Pedi', 'Shimmy'];
const FOTO = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"%3E%3Crect width="9" height="9" fill="tomato"/%3E%3C/svg%3E';
// Rasgos ya elegidos en los otros temas: de ahí salen el pelo y la piel.
const RASGOS = { Taladro: { hc: 1, skin: 0, beard: 1, eyes: 0, band: 0, hair: 0, tn: { t: 3, p: 1, v: 4, g: 0, f: 7 } }, Raka: { hc: 0, skin: 0, beard: 1, eyes: 0, band: 0 }, Teta: { hc: 4, skin: 3, beard: 1, eyes: 0, band: 0, hair: 4 }, Ash: { hc: 1, skin: 0, beard: 1, eyes: 0, band: 0, hair: 3 },
  Goma: { hc: 0, skin: 2, beard: 2, eyes: 2, band: 0 }, Turro: { hc: 1, skin: 1, beard: 2, eyes: 2, band: 0, hair: 4 }, LR: { hc: 2, skin: 0, beard: 1, eyes: 0, band: 0, hair: 1 }, Maxi: { hc: 0, skin: 0, beard: 0, eyes: 1, band: 0 }, Breas: { hc: 3, skin: 1, beard: 1, eyes: 2, band: 1, hair: 6 } };

(async () => {
  const b = await chromium.launch(), errs = []; let paso = '', p;
  const abrir = async (sinHoja) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' }); p = await ctx.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
    await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
    if (sinHoja) await ctx.route('**/temas/diablo/caras/barbaro.webp', r => r.abort());
    await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.pl');
  };
  const db = f => p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('fake-db') || JSON.stringify(window.__fakeDb())); const r = new Function('d', 'a', f)(d, a); localStorage.setItem('fake-db', JSON.stringify(d)); return r; }, [f, { GENTE, FOTO, RASGOS }]);
  const tema = t => db(`const s = d.t.settings.find(x => x.key === 'theme'); if (s) s.value = '${t}'; else d.t.settings.push({ key: 'theme', value: '${t}' });`);
  const reabrir = async () => { await p.reload(); await p.waitForSelector('.tabs, .plgrid'); await p.waitForTimeout(400); };
  const shot = async (n, sel) => { if (!OUT) return; await p.waitForTimeout(300); await (sel ? p.locator(sel).first() : p).screenshot({ path: path.join(OUT, n + '.png') }); };
  const ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(200); };
  try {
    paso = 'la selección: un personaje distinto cada uno, y la foto de quien tiene'; await abrir();
    await db(`const g = d.t.members[0], v = d.t.members; d.t.members = a.GENTE.map(n => ({ ...g, id: (v.find(x => x.nick === n) || { id: crypto.randomUUID() }).id, nick: n, avatar: a.RASGOS[n] || null, avatar_url: ${process.env.SIN_FOTOS ? 'null' : "n === 'Manu' ? a.FOTO : null"} }));`);
    await tema('diablo'); // antes de entrar no se sabe el tema del grupo: acá se prueba con la ficha puesta en este celular
    const { DIABLO } = await import(path.join(ROOT, 'js/tema-diablo.js')); await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(DIABLO)); await reabrir(); await p.waitForSelector('.plp .avtn');
    const n = process.env.SIN_FOTOS ? 16 : 15, u = await p.$$eval('.plp .avtn', L => L.map(x => x.src)); ok(u.length === n && new Set(u).size === n, `son ${u.length} y distintos ${new Set(u).size}`);
    ok(process.env.SIN_FOTOS || await p.locator('.plimg').count() === 1, 'la foto se conserva'); await p.setViewportSize({ width: 390, height: 1120 }); await shot('1-seleccion'); await p.setViewportSize({ width: 390, height: 844 });
    paso = 'los 83, todos con cara, cuerpo animado y fondo transparente'; const mal = await p.evaluate(async () => { const m = await import('/js/avatares-d2.js'), mal = [], vistos = new Set();
      const ver = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let n = 0, luz = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { n++; luz += Math.max(d[k], d[k + 1], d[k + 2]); } return [n / (i.width * i.height), luz / Math.max(1, n)]; };
      for (let t = 0; t < m.RASGOS.t.opts.length; t++) { const k = m.claves({ t })[1]; await Promise.all(m.RASGOS[k].opts.map(async (n, i) => { const x = { nick: 'Taladro', avatar: { d2: { t, [k]: i } } }, u = h => /src="([^"]+)/.exec(h)[1], c = u(m.cara(null, x)), b = u(m.busto(null, x)); vistos.add(c + b); ok2(n, await ver(c), await ver(b), (new TextDecoder('latin1').decode(await (await fetch(b)).arrayBuffer()).match(/ANMF/g) || []).length); })); }
      function ok2(n, [, lc], [fb, lb], cuadros) { if (lc < 25 || lb < 18 || fb < .05 || fb > .95 || cuadros < 5) mal.push([n, lc.toFixed(), lb.toFixed(), fb.toFixed(2), cuadros].join(' ')); }
      return { n: vistos.size, mal }; }); ok(mal.n === 83 && !mal.mal.length, JSON.stringify(mal));
    paso = 'entrar'; await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs'); await p.evaluate(() => localStorage.removeItem('cubo-tema-prueba')); await reabrir(); await p.waitForSelector('.avsf'); await shot('2-inicio');
    paso = 'listas'; await ir('gente'); await p.waitForSelector('.av .avsf'); await shot('3-gente');
    paso = 'el editor'; await ir('ajustes'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    const rasgos = () => p.$$eval('.avedit .tl', L => L.map(x => x.textContent)), valor = i => p.locator('.trait').nth(i).locator('.tv').textContent(); ok((await rasgos()).join() === 'Bando,Personaje', 'rasgos: ' + await rasgos()); ok(await valor(0) === 'Clase' && await valor(1) === 'Bárbaro', 'arranca con: ' + await valor(1));
    { const a = await p.getAttribute('.avedit .avtn', 'src'); await p.click('button[aria-label="Personaje: siguiente"]'); await p.waitForTimeout(60); ok(await p.getAttribute('.avedit .avtn', 'src') !== a, 'cambiar el personaje cambia el dibujo'); } await p.waitForTimeout(300); await shot('4-editor', '.avedit');
    paso = 'cambiar el bando cambia la lista'; const bandos = new Set(); for (let i = 0; i < 4; i++) { await p.click('button[aria-label="Bando: siguiente"]'); await p.waitForTimeout(40); bandos.add(await valor(0) + await valor(1)); } ok(bandos.size === 4, 'bandos: ' + bandos.size);
    await p.click('.avedit button:has-text("Al azar")'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForSelector('.toast:has-text("guardado")');
    const yo = () => db(`return d.t.members.find(x => x.nick === 'Taladro');`), m = await yo(); ok(m.avatar.d2.t >= 0 && m.avatar.tn.t === 3 && m.avatar.hc === 1 && !m.avatar_url, 'se guarda aparte: ' + JSON.stringify(m.avatar));
    paso = 'al volver al Arcade está la tortuga que tenía'; await tema('arcade'); await reabrir(); await ir('ajustes'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    ok((await rasgos())[0] === 'Tortuga' && await p.locator('.trait').first().locator('.tv').textContent() === 'Mike', 'la tortuga sigue'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForTimeout(250); { const x = await yo(); ok(x.avatar.d2.t === m.avatar.d2.t && x.avatar.tn.t === 3, 'guardar la tortuga no borra el personaje'); }
    paso = 'si los dibujos no bajan, los cuberos de siempre'; await p.context().close(); await abrir(true); await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(DIABLO)); await reabrir(); await p.waitForSelector('.plspr svg');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · diablo ii');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
