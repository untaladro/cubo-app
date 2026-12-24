// La foto del mazo. Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/mazos.cjs [carpeta de capturas]   (SKIN=dbz, MODO=light, ESCALA=2, FOTO=archivo.jpg)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };

(async () => {
  const b = await chromium.launch(), errs = []; let paso = '', p;
  const ctx = await b.newContext({ viewport: { width: +process.env.ANCHO || 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' }); p = await ctx.newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  const db = (f, a) => p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('fake-db') || JSON.stringify(window.__fakeDb())), T = d.t, id = n => T.members.find(m => m.nick === n).id; const r = new Function('T', 'id', 'a', f)(T, id, a); localStorage.setItem('fake-db', JSON.stringify(d)); return r; }, [f, a]);
  const reabrir = async () => { await p.reload(); await p.waitForSelector('.tabs'); await p.waitForTimeout(300); };
  const ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(250); };
  const shot = async (n, sel) => { if (!OUT) return; await p.waitForTimeout(350); await (sel ? p.locator(sel).first() : p).screenshot({ path: path.join(OUT, n + '.png') }); };
  // Una foto "de cámara" grande (4000×3000), o la que se pase en FOTO.
  const foto = async color => process.env.FOTO ? { name: 'm.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(process.env.FOTO) } : { name: 'm.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await p.evaluate(c => { const k = document.createElement('canvas'); k.width = 4000; k.height = 3000; const x = k.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 4000, 3000); x.fillStyle = '#fff'; for (let i = 0; i < 23; i++) x.fillRect(200 + (i % 5) * 740, 200 + Math.floor(i / 5) * 180, 680, 150); return k.toDataURL('image/jpeg', .9).split(',')[1]; }, color), 'base64') };
  const medida = u => p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, u);
  const mazos = () => db('return T.mazos || [];');
  try {
    paso = 'entrar'; await p.goto('http://localhost:8765/'); await p.waitForSelector('.pl'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); } await p.waitForSelector('.tabs');
    await db(`T.cubos = [{ id: 'c1', status: 'playing', format: 'elim', day: new Date().toISOString().slice(0, 10), start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, created_by: id('Raka'), is_test: false, created_at: new Date().toISOString() }];
      const N = ['Taladro', 'Raka', 'Chori', 'Manu']; T.signups = N.map((n, i) => ({ cubo_id: 'c1', member_id: id(n), alias: null, created_at: '2026-01-01T00:00:0' + i + 'Z' })); T.settings.find(x => x.key === 'mods').value = [];
      T.drafts = [{ id: 'd1', cubo_id: 'c1', n: 1, rounds: 2, status: 'playing', current_round: 1, seats: N.map(id), dropped: [], round_started_at: new Date().toISOString(), created_at: new Date().toISOString() }];
      T.matches = [[0, 1], [2, 3]].map(([a, b], i) => ({ id: 'm' + i, cubo_id: 'c1', draft_id: 'd1', round: 1, p1: id(N[a]), p2: id(N[b]), seed: 'AB' + i, live: { la: 20, lb: 20, pa: 0, pb: 0, ga: 0, gb: 0 }, created_at: new Date().toISOString() }));
      if (a) T.settings.find(x => x.key === 'theme').value = a;`, process.env.SKIN || '');
    await reabrir(); await ir('torneo'); await p.click('text=Tocá para seguir', { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(300);
    paso = 'en Partida se pide la foto y se ve a quién le falta'; await p.waitForSelector('button:has-text("Foto de tu mazo")'); ok(await p.locator('.mzs .ph.falta').count() === 4, 'faltan los cuatro'); await shot('1-partida');
    paso = 'sacar la mía'; await p.click('button:has-text("Foto de tu mazo")'); await p.waitForSelector('.mazo'); ok(await p.getAttribute('.mazo input >> nth=0', 'capture') === 'environment' && await p.getAttribute('.mazo input >> nth=1', 'capture') === null, 'uno abre la cámara y el otro la galería'); ok(await p.$eval('.mazo .sec', e => getComputedStyle(e).color) === 'rgb(255, 210, 63)', 'el título se lee sobre el fondo oscuro'); await shot('2-sacar');
    await p.setInputFiles('.mazo input >> nth=0', await foto('#234')); await p.waitForSelector('.toast:has-text("Mazo guardado")'); await p.waitForSelector('.mazo img'); await shot('3-mi-mazo');
    let L = await mazos(); ok(L.length === 1 && L[0].cubo_id === 'c1' && L[0].n === 1 && L[0].member_id === L[0].uploaded_by, 'guardado a mi nombre: ' + JSON.stringify(L).slice(0, 200));
    if (!process.env.FOTO) { ok((await medida(L[0].url)).join() === '2400,1800' && (await medida(L[0].mini)).join() === '480,360', 'una grande para leer y una chica para la grilla: ' + await medida(L[0].url)); }
    await p.click('.mazo button:has-text("Cerrar")'); ok(!await p.$('.mazo') && !await p.$('button:has-text("Foto de tu mazo")') && await p.locator('.mzs .ph.falta').count() === 3, 'ya no la pide');
    paso = 'sacársela a otro, sin señal: no se pierde y se reintenta'; await p.click('.mzs .ph:has-text("Raka")'); await p.waitForSelector('.mazo:has-text("Mazo de Raka")');
    await p.evaluate(async () => { const { api } = await import('/js/db.js'); window.__up = api.uploadPhoto; api.uploadPhoto = async () => { throw new Error('Sin conexión: probá de nuevo en un rato'); }; });
    await p.setInputFiles('.mazo input >> nth=0', await foto('#532')); await p.waitForSelector('.mazo button:has-text("reintentar")'); ok((await mazos()).length === 1, 'no guardó nada a medias');
    await p.click('.mazo button:has-text("Cerrar")'); await ir('cubo'); await ir('torneo'); await p.click('.mzs .ph:has-text("Raka")'); await p.waitForSelector('.mazo button:has-text("reintentar")'); await shot('4-reintentar');
    await p.evaluate(async () => { const { api } = await import('/js/db.js'); api.uploadPhoto = window.__up; }); await p.click('.mazo button:has-text("reintentar")'); await p.waitForSelector('.toast:has-text("Mazo guardado")'); L = await mazos(); ok(L.length === 2 && L[1].member_id === await db("return id('Raka');") && L[1].uploaded_by === await db("return id('Taladro');"), 'quedó a nombre de Raka');
    paso = 'cambiarla: una sola por persona y draft'; const antes = L[1].url; await p.waitForSelector('.mazo label:has-text("Otra foto")'); await p.setInputFiles('.mazo input >> nth=1', await foto('#163')); await p.waitForFunction(([u, misma]) => misma || JSON.parse(localStorage.getItem('fake-db')).t.mazos[1].url !== u, [antes, !!process.env.FOTO]); await p.waitForSelector('.mazo label:has-text("Otra foto")'); ok((await mazos()).length === 2, 'no se duplica'); await p.click('.mazo button:has-text("Cerrar")');
    paso = 'la de otro, si no la saqué yo ni soy jefe, solo se mira'; await db("T.mazos[1].uploaded_by = id('Raka');"); await reabrir(); await ir('torneo'); await p.click('.mzs .ph:has-text("Raka")'); await p.waitForSelector('.mazo img'); ok(!await p.$('.mazo input'), 'no se puede cambiar'); await p.click('.mazo button:has-text("Cerrar")'); await shot('5-grilla', '.dsec:has(.mzs)');
    paso = 'en el Registro quedan los mazos de cada draft'; await db(`T.drafts[0].status = 'done'; T.drafts[0].winner_id = id('Raka'); T.drafts.push({ ...T.drafts[0], id: 'd2', n: 2 }); Object.assign(T.cubos[0], { status: 'closed', winner_id: id('Raka'), players: 4, category: 'comillas', closed_at: new Date().toISOString() });`);
    await reabrir(); await ir('historial/c1'); await p.click('text=Tocá para seguir', { timeout: 2500 }).catch(() => {}); await p.waitForSelector('.mzs'); ok(await p.locator('.mzs').count() === 2 && await p.locator('.mzs >> nth=0 >> .ph:not(.falta)').count() === 2 && await p.locator('.mzs >> nth=1 >> .ph.falta').count() === 4, 'cada draft con los suyos'); await shot('6-registro');
    paso = 'sin la tabla en la base, la app anda como antes'; await ctx.route('**/js/db.js', async r => { const x = await r.fetch(); await r.fulfill({ response: x, body: (await x.text()).replace("sb.from(t).select('*')));", "t === 'mazos' ? { error: { message: 'no existe' } } : sb.from(t).select('*')));") }); });
    await db("T.cubos[0].status = 'playing'; T.drafts = T.drafts.slice(0, 1); T.drafts[0].status = 'playing';"); await reabrir(); await ir('torneo'); await p.waitForSelector('.match, .mymatch'); ok(!await p.$('.mzs') && !await p.$('button:has-text("Foto de tu mazo")'), 'no aparece nada de mazos');
    const D = fs.readFileSync(path.join(ROOT, 'js/db.js'), 'utf8'); ok(/'aviso_prefs', 'mazos', 'anuncios'[^\]]*\]\.includes\(t\)\)\)/.test(D) && /sb\.channel\('mazos'\)/.test(D), 'los mazos van en su propio canal');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · foto del mazo');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
