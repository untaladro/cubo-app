// Tema Caballeros del Zodíaco: los 123 personajes, la casa de cada uno y la vida en el reloj de fuego. Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/zodiaco.cjs [carpeta de capturas]   (MODO=light, ESCALA=2)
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
    if (sinHoja) await ctx.route('**/temas/zodiaco/caras/seiya.webp', r => r.abort());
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
    await tema('zodiaco'); // antes de entrar no se sabe el tema del grupo: acá se prueba con la ficha puesta en este celular
    const { ZODIACO } = await import(path.join(ROOT, 'js/tema-zodiaco.js')); await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(ZODIACO)); await reabrir(); await p.waitForSelector('.plp .avtn');
    const n = process.env.SIN_FOTOS ? 16 : 15, u = await p.$$eval('.plp .avtn', L => L.map(x => x.src)); ok(u.length === n && new Set(u).size === n, `son ${u.length} y distintos ${new Set(u).size}`);
    ok(process.env.SIN_FOTOS || await p.locator('.plimg').count() === 1, 'la foto se conserva'); await p.setViewportSize({ width: 390, height: 1120 }); await shot('1-seleccion'); await p.setViewportSize({ width: 390, height: 844 });
    paso = 'los 123, todos con cara, busto, cuerpo entero de fondo transparente y su casa'; const mal = await p.evaluate(async () => { const m = await import('/js/avatares-cz.js'), mal = [], vistos = new Set(), casas = new Map();
      const ver = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let n = 0, luz = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 128) { n++; luz += Math.max(d[k], d[k + 1], d[k + 2]); } return [n / (i.width * i.height), luz / Math.max(1, n)]; };
      for (let t = 0; t < m.RASGOS.t.opts.length; t++) { const k = m.claves({ t })[1]; await Promise.all(m.RASGOS[k].opts.map(async (n, i) => { const x = { nick: 'Taladro', avatar: { cz: { t, [k]: i } } }, u = h => /src="([^"]+)/.exec(h)[1], c = u(m.cara(null, x)), b = u(m.busto(null, x)), [, g, h] = /--cz:url\(([^)]+)\);--casa:url\(([^)]+)\)/.exec(m.estilo(x)); vistos.add(c + b + g); if (!casas.has(h)) casas.set(h, ver(h)); ok2(n, await ver(c), await ver(b), await ver(g), await casas.get(h)); })); }
      function ok2(n, [fc, lc], [fb, lb], [fg, lg], [fh, lh]) { if (fc < .3 || fb < .25 || fb > .985 || fg < .12 || fg > .9 || fh < .999 || Math.min(lc, lb, lg) < 40 || lh < 12) mal.push([n, fc, lc, fb, lb, fg, lg, fh, lh].map(v => v.toFixed ? +v.toFixed(2) : v).join(' ')); }
      return { n: vistos.size, casas: casas.size, mal }; }); ok(mal.n === 123 && mal.casas >= 24 && !mal.mal.length, JSON.stringify(mal));
    paso = 'entrar'; await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs'); await p.evaluate(() => localStorage.removeItem('cubo-tema-prueba')); await reabrir(); await p.waitForSelector('.avsf'); await shot('2-inicio');
    paso = 'listas'; await ir('gente'); await p.waitForSelector('.av .avsf'); await shot('3-gente');
    paso = 'el editor'; await ir('ajustes'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    const rasgos = () => p.$$eval('.avedit .tl', L => L.map(x => x.textContent)), valor = i => p.locator('.trait').nth(i).locator('.tv').textContent(); ok((await rasgos()).join() === 'Bando,Caballero', 'rasgos: ' + await rasgos()); ok(await valor(0) === 'Oro' && await valor(1) === 'Escorpio · Milo', 'arranca con: ' + await valor(1));
    { const a = await p.getAttribute('.avedit .avtn', 'src'); await p.click('button[aria-label="Caballero: siguiente"]'); await p.waitForTimeout(60); ok(await p.getAttribute('.avedit .avtn', 'src') !== a, 'cambiar el personaje cambia el dibujo'); } await p.waitForTimeout(300); await shot('4-editor', '.avedit');
    paso = 'cambiar el bando cambia la lista'; const bandos = new Set(); for (let i = 0; i < 10; i++) { await p.click('button[aria-label="Bando: siguiente"]'); await p.waitForTimeout(40); bandos.add(await valor(0) + await valor(1)); } ok(bandos.size === 10, 'bandos: ' + bandos.size);
    await p.click('.avedit button:has-text("Al azar")'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForSelector('.toast:has-text("guardado")');
    const yo = () => db(`return d.t.members.find(x => x.nick === 'Taladro');`), m = await yo(); ok(m.avatar.cz.t >= 0 && m.avatar.tn.t === 3 && m.avatar.hc === 1 && !m.avatar_url, 'se guarda aparte: ' + JSON.stringify(m.avatar));
    paso = 'la vida es el reloj: doce llamas con 20, seis con 10, ninguna con 0, y rojas con veneno'; await db(`const M = d.t.members, id = n => M.find(m => m.nick === n).id, ya = new Date().toISOString(); d.t.cubos = d.t.cubos.filter(c => c.status === 'closed'); d.t.cubos.push({ id: 'c9', status: 'live', day: ya.slice(0, 10), start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, created_by: id('Taladro'), is_test: false, created_at: ya }); for (const n of ['Taladro', 'Chori']) d.t.signups.push({ id: 's' + n, cubo_id: 'c9', member_id: id(n), state: 'in', created_at: ya }); d.t.drafts.push({ id: 'd9', cubo_id: 'c9', n: 1, status: 'live', current_round: 1, rounds: 3, round_started_at: ya, created_at: ya }); d.t.matches.push({ id: 'm9', cubo_id: 'c9', draft_id: 'd9', round: 1, table_no: 1, p1: id('Taladro'), p2: id('Chori'), is_free: false, created_at: ya });`); await reabrir(); await p.waitForSelector('.vsx'); await p.waitForTimeout(700); await shot('5-vs'); await p.click('.vsx'); await ir('partida/m9'); await p.waitForSelector('.pside .hp');
    const llamas = async v => { await p.evaluate(v => document.querySelectorAll('.pside:not(.opp) .hp').forEach(x => x.style.setProperty('--v', v + '%')), v); await p.waitForTimeout(80); const k = await p.locator('.pside:not(.opp) .hp').boundingBox(), foto = (await p.screenshot({ clip: k })).toString('base64');
      return p.evaluate(async f => { const i = new Image(); i.src = 'data:image/png;base64,' + f; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); let n = 0; for (let a = 0; a < 12; a++) { const g = (a * 30 - 75) * Math.PI / 180, d = x.getImageData(Math.round(i.width / 2 * (1 + Math.cos(g) * .8)) - 2, Math.round(i.height / 2 * (1 + Math.sin(g) * .8)), 5, 5).data; if (d[50] > 190 && d[50] > d[48] + 5) n++; } return n; }, foto); };
    { const r = []; for (const v of [100, 50, 5, 0]) r.push(await llamas(v)); ok(r.join() === '12,6,1,0', 'llamas: ' + r); } await shot('6-partida');
    paso = 'al volver al Arcade está la tortuga que tenía'; await tema('arcade'); await reabrir(); await ir('ajustes'); await p.click('button:has-text("Cambiar avatar")'); await p.waitForSelector('.avedit .avtn');
    ok((await rasgos())[0] === 'Tortuga' && await p.locator('.trait').first().locator('.tv').textContent() === 'Mike', 'la tortuga sigue'); await p.click('.avedit button:has-text("Guardar")'); await p.waitForTimeout(250); { const x = await yo(); ok(x.avatar.cz.t === m.avatar.cz.t && x.avatar.tn.t === 3, 'guardar la tortuga no borra el personaje'); }
    paso = 'si los dibujos no bajan, los cuberos de siempre'; await p.context().close(); await abrir(true); await p.evaluate(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(ZODIACO)); await reabrir(); await p.waitForSelector('.plspr svg');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · caballeros del zodíaco');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
