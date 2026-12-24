// La partida en la mesa: historial de vidas igual en los dos celus, quién sale, conceder un game y los turnos extra al terminar el tiempo.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/mesa.cjs [carpeta de capturas]   (MODO=light, SKIN=streetfighter, ANCHO=360, ALTO=640, FOTOS=1, RELOJ=chess)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2], W = +process.env.ANCHO || 390, H = +process.env.ALTO || 844;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };

(async () => {
  const b = await chromium.launch(), errs = []; let paso = 'entrar';
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +process.env.ESCALA || 1 }), p = await ctx.newPage();
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('fake-dos', '1'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  const nuevo = q => { q.on('pageerror', e => errs.push(e.message)); q.on('dialog', d => d.accept()); q.setDefaultTimeout(5000); return q; }; nuevo(p);
  const shot = async (n, q = p) => { if (OUT) { await q.waitForTimeout(250); await q.screenshot({ path: path.join(OUT, n + '.png') }); } };
  const live = () => p.evaluate(() => window.__fakeDb().t.matches[0].live);
  // Arma la partida Taladro (abajo) contra Raka. min: minutos que faltan de ronda.
  const armar = async ({ min = 30, elim = true, live = {} } = {}) => {
    await p.evaluate(({ min, elim, live, skin, fotos, reloj }) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, cid = crypto.randomUUID(), did = crypto.randomUUID(), t = i => new Date(Date.now() + i).toISOString();
      if (skin) { T.settings = T.settings.filter(x => x.key !== 'theme'); T.settings.push({ key: 'theme', value: skin }); }
      T.matches = []; T.drafts = []; T.signups = []; T.cubos = []; const van = ['Taladro', 'Raka', 'Chori', 'Manu']; for (const n of van) { const m = T.members.find(x => x.nick === n); m.status = 'active'; m.user_id = m.user_id || crypto.randomUUID(); if (fotos) m.avatar_url = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"%3E%3Crect width="9" height="9" fill="tomato"/%3E%3C/svg%3E'; }
      T.cubos.push({ id: cid, status: 'playing', day: t(0).slice(0, 10), format: elim ? 'elim' : 'suizo', rounds: 3, clock_mode: reloj, clock_minutes: 40, is_test: true, created_by: id('Chori'), created_at: t(0) });
      van.forEach((n, i) => T.signups.push({ cubo_id: cid, member_id: id(n), alias: null, ready_at: t(i), created_at: t(i) }));
      T.drafts.push({ id: did, cubo_id: cid, n: 1, rounds: 3, pairing_mode: 'random', seats: van.map(id), dropped: [], status: 'playing', current_round: 1, round_started_at: t((min - 40) * 6e4), created_at: t(0) });
      const M = (p1, p2, lv) => T.matches.push({ id: crypto.randomUUID(), cubo_id: cid, draft_id: did, round: 1, is_final: false, is_free: false, p1: id(p1), p2: id(p2), g1: null, g2: null, winner_id: null, p1_ok: false, p2_ok: false, kind: null, live: { la: 20, lb: 20, pa: 0, pb: 0, ga: 0, gb: 0, ...lv }, created_at: t(9), updated_at: t(9) });
      M('Taladro', 'Raka', live); M('Chori', 'Manu', {}); localStorage.setItem('fake-db', JSON.stringify(db)); }, { min, elim, live, skin: process.env.SKIN, fotos: !!process.env.FOTOS, reloj: process.env.RELOJ || 'round' });
    await p.evaluate(() => { location.hash = 'partida'; }); await p.reload(); await p.waitForSelector('.pside'); await p.waitForTimeout(350); const o = await p.$('.overlay'); if (o) await o.click(); await p.waitForTimeout(150);
  };
  const yo = '.pside:not(.opp) ', rival = '.pside.opp ', menos = async (q, l, n) => { for (let i = 0; i < n; i++) await q.click(l + '.lb >> nth=0'); await q.waitForTimeout(1350); };
  const vidas = async (q, l) => (await q.textContent(l + '.vidas')).trim(), extra = async () => (await p.textContent('.extra b')).trim();
  // Nada se sale de la pantalla ni se tapa: cada mitad entra en su lugar.
  const entra = async n => { const x = await p.evaluate(() => { const r = []; for (const e of document.querySelectorAll('.pside .hp')) { const h = e.getBoundingClientRect().height; if (h && h < 6) r.push('barra aplastada ' + h); } for (const s of document.querySelectorAll('.pside')) { const a = s.getBoundingClientRect(); for (const e of s.querySelectorAll('.who,.lrow,.vidas,.poi')) { const z = e.getBoundingClientRect(); if (z.top < a.top - 1 || z.bottom > a.bottom + 1 || z.left < -1 || z.right > innerWidth + 1) r.push(e.className); } }
    for (const e of document.querySelectorAll('.pside .vidas b')) { const z = e.getBoundingClientRect(), f = e.parentElement.getBoundingClientRect(); if (z.width < 4 || z.right > f.right + 1 || z.left < f.left - 1) r.push('la vida actual del historial'); }
    for (const e of document.querySelectorAll('.tool small')) { const a = document.createRange(); a.selectNodeContents(e); const z = a.getBoundingClientRect(), f = e.parentElement.getBoundingClientRect(); if (z.left < f.left || z.right > f.right) r.push('botón ' + e.textContent); } return r; }); ok(!x.length, n + ': se sale ' + x.join(', ')); };
  try {
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs');

    paso = 'historial de vidas, igual en los dos celus'; await armar();
    ok(await vidas(p, yo) === '', 'al empezar no muestra nada'); ok(!await p.$('.extra'), 'con tiempo no hay turnos extra'); await entra('al empezar');
    const y0 = await p.evaluate(() => document.querySelector('.pside:not(.opp) .lb').getBoundingClientRect().top);
    await menos(p, yo, 2); await menos(p, yo, 3); ok(await vidas(p, yo) === '20 → 18 → 15', 'dice ' + await vidas(p, yo));
    ok(Math.abs(await p.evaluate(() => document.querySelector('.pside:not(.opp) .lb').getBoundingClientRect().top) - y0) < 1, 'los botones no se tienen que mover cuando aparece');
    const p2 = nuevo(await ctx.newPage()); await p2.goto('http://localhost:8765/#partida'); await p2.waitForSelector('.pside'); await p2.waitForTimeout(300); const o2 = await p2.$('.overlay'); if (o2) await o2.click();
    ok(await vidas(p2, yo) === '20 → 18 → 15', 'el que entra después ve todo: ' + await vidas(p2, yo));
    await menos(p2, yo, 1); await p.waitForFunction(() => document.querySelector('.pside:not(.opp) .vidas').textContent.trim() === '20 → 18 → 15 → 14'); await menos(p, rival, 4); ok(await vidas(p2, rival) === '20 → 16', 'el otro celu: ' + await vidas(p2, rival));
    await p.click(yo + '.lb >> nth=1'); await p.click(yo + '.lb >> nth=0'); await p.waitForTimeout(1350); ok(await vidas(p, yo) === '20 → 18 → 15 → 14', 'tocar y corregir no deja rastro');

    paso = 'quién sale: un toque, se puede corregir'; ok(await p.locator('.sale').count() === 2, 'se puede marcar cualquiera de los dos');
    await p.click(rival + '.sale'); await p2.waitForFunction(() => document.querySelectorAll('.sale').length === 1); ok(await p2.textContent('.pside.opp .sale') === 'SALE', 'lo ve el otro'); await entra('con todo'); await shot('1-historial');
    { const t = await p.evaluate(() => [...document.querySelectorAll('.pside button, .ctl button')].filter(e => { const x = e.getBoundingClientRect(), q = document.elementFromPoint(x.left + x.width / 2, x.bottom - 4); return x.width && !(q && (e.contains(q) || q.contains(e))) || x.bottom > document.querySelector('.tabs').getBoundingClientRect().bottom; }).map(e => e.className + ':' + e.textContent)); ok(!t.length, 'botones tapados: ' + t); const f = await p.evaluate(() => { const c = document.querySelector('.tabs'), b = document.querySelector('.life2').getBoundingClientRect().bottom; return b - c.getBoundingClientRect().top; }); ok(f <= 30, `la partida se mete ${f} px debajo de la barra`); }
    if (process.env.SKIN === 'starcraft') { const r = await p.evaluate(() => [...document.querySelectorAll('.life2 *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && /\w/.test(n.textContent)) && /^"?(Press Start|Luckiest|VT323|Bungee)/.test(getComputedStyle(e).fontFamily)).map(e => e.className)); ok(!r.length, 'letra del Arcade en la partida: ' + r);
      ok((await p.$$eval('.tool > span', L => L.map(e => getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage))).every(x => /svg/.test(x)), 'los botones llevan su dibujo'); }
    await p.click(rival + '.sale'); await p.waitForFunction(() => document.querySelectorAll('.sale').length === 2); await p.click(yo + '.sale'); await p.waitForFunction(() => document.querySelectorAll('.sale').length === 1); await p2.close();

    paso = 'conceder: el game se da tocando G'; await p.click(rival + '.gm'); await p.waitForFunction(() => /G1/.test(document.querySelector('.pside.opp .gm').textContent)); await p.waitForTimeout(300);
    let l = await live(); ok(JSON.stringify(l.juegos) === '[{"s":"a","g":"b"}]', 'guarda quién salió y quién ganó: ' + JSON.stringify(l.juegos)); ok(l.la === 20 && l.lb === 20 && await vidas(p, yo) === '', 'el game nuevo arranca limpio'); ok(await p.locator('.sale').count() === 2, 'pregunta de nuevo quién sale');
    ok(await p.isEnabled('.tool.ok'), '0-1 se puede cargar'); await p.click(yo + '.gm'); await p.waitForFunction(() => /G1/.test(document.querySelector('.pside:not(.opp) .gm').textContent)); await p.waitForTimeout(300); ok(await p.isDisabled('.tool.ok'), 'en eliminación no hay 1-1: ' + await p.textContent('.tool.ok') + JSON.stringify(await live()));

    paso = 'un cambio pendiente no ensucia el game nuevo'; await armar(); await p.click(yo + '.lb >> nth=0'); await p.click(rival + '.gm'); await p.waitForTimeout(1700); ok(await vidas(p, yo) === '' && (await live()).la === 20 && (await live()).gb === 1, 'quedó ' + await vidas(p, yo) + ' ' + (await live()).la);

    if (process.env.RELOJ !== 'chess') { // con reloj de ajedrez no hay turnos extra
    paso = 'turnos extra en eliminación'; await armar({ min: 0.03 }); ok(!await p.$('.extra'), 'todavía no'); await p.waitForSelector('.extra', { timeout: 4000 }); ok(await extra() === 'Tiempo: termina este turno', await extra());
    await menos(p, yo, 3); for (let i = 1; i <= 5; i++) { await p.click('.extra .btn'); await p.waitForFunction(i => document.querySelector('.extra b').textContent.trim() === `Turno extra ${i}/5`, i); if (i === 2) { await entra('en turnos extra'); await shot('2-turnos'); } }
    await p.click('.extra .atras'); await p.waitForFunction(() => /4\/5/.test(document.querySelector('.extra b').textContent)); await p.click('.extra .btn'); await p.waitForTimeout(150); await p.click('.extra .btn'); await p.waitForTimeout(200);
    ok(await extra() === 'Raka tiene más vida', await extra()); await entra('al final'); await shot('3-mas-vida'); await p.click('.extra .btn'); await p.waitForFunction(() => /Gana Raka 1-0/.test(document.querySelector('.extra b').textContent)); ok(await p.isEnabled('.tool.ok'), 'se puede cargar');
    await p.click('.tool.ok'); await p.waitForSelector('.pside', { state: 'detached' }); const m = await p.evaluate(() => { const x = window.__fakeDb().t.matches[0]; return [x.g1, x.g2, x.winner_id === x.p2].join(); }); ok(m === '0,1,true', 'cargó ' + m);

    paso = 'eliminación, igual de vida: siguen hasta que uno quede abajo'; await armar({ min: -5, live: { tx: 6, ga: 1, gb: 1 } }); ok(/^Igualados: siguen/.test(await extra()), await extra()); await entra('igualados'); await shot('4-igualados'); await p.click(yo + '.lb >> nth=0'); await p.waitForFunction(() => /Raka tiene más vida/.test(document.querySelector('.extra b').textContent));
    paso = 'si un game termina en los turnos extra, no arranca otro'; await armar({ min: -5, live: { tx: 2 } }); await p.click(yo + '.gm'); await p.waitForFunction(() => /Gana Taladro 1-0: cargá el resultado/.test(document.querySelector('.extra b').textContent));
    paso = 'suizo: empate'; await armar({ min: -5, elim: false, live: { tx: 6, la: 3 } }); ok(await extra() === 'Empate 0-0: el game en curso no cuenta', await extra()); ok(await p.isEnabled('.tool.ok'), 'el 0-0 por tiempo se puede cargar');
    paso = 'suizo con tiempo: 0-0 no se carga'; await armar({ elim: false }); ok(await p.isDisabled('.tool.ok'), '0-0 sin jugar');
    paso = 'la ronda muestra por qué turno va cada mesa'; await armar({ min: -5, live: { tx: 3 } }); await p.evaluate(() => { location.hash = 'torneo'; }); await p.waitForSelector('.match .sc:has-text("turno 3/5")'); }
    paso = 'en un celu en el medio de la mesa'; await armar({ live: { la: 9, ha: { n: 0, v: [18, 15, 12, 14, 11, 13, 10, 12, 9] }, lb: 7, hb: { n: 0, v: [17, 7] }, pa: 3, juegos: [{ s: 'b' }] } }); await p.click('.ctl button[aria-label^="Cambiar a un celu"]'); await p.waitForSelector('.pside.top'); ok(/^… /.test(await vidas(p, yo.replace('.opp', '.top'))), 'recorta lo viejo'); await entra('en la mesa'); await shot('5-mesa');
    ok(!errs.length, errs.join(' | ')); console.log('ok · la partida en la mesa');
  } catch (e) { console.log(`FALLA en "${paso}": ${e.message.split('\n')[0]} ${errs.join(' | ')}`); await shot('falla'); process.exitCode = 1; }
  await b.close();
})();
