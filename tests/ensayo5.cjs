// Ensayo del cubo con pocos jugadores (5 por defecto): READY, sorteo con uno libre, rondas, voluntario, final y cierre.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: NOW=2026-12-26T12:00 node tests/ensayo5.cjs [capturas] [jugadores]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2], N = +(process.argv[3] || 5);
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGM4oaFBEmIY1TCqYfhqAAB8MxgQ+Pjr0gAAAABJRU5ErkJggg==', 'base64');
const ok = (x, m) => { if (!x) throw new Error(m); };
const js = body => ({ body, contentType: 'application/javascript' });
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// El cubo del sábado: confirmado, arranca una hora después de "ahora", todos con cuenta y PIN.
function armar({ n, dia, hora }) {
  const db = window.__fakeDb(), T = db.t, id = crypto.randomUUID(), sede = crypto.randomUUID();
  const yo = T.members.find(m => m.nick === 'Taladro'), gente = [yo, ...T.members.filter(m => m !== yo).slice(0, n - 1)];
  for (const m of gente) {
    if (m === yo) continue;
    const u = { id: crypto.randomUUID(), email: m.nick.toLowerCase() + '@miembros.cubo.example.com', pin: '5555' };
    db.users.push(u); m.user_id = u.id; m.status = 'active';
  }
  T.venues.push({ id: sede, name: 'Casa de prueba', owner_id: gente[1].id });
  T.cubo_venues.push({ cubo_id: id, venue_id: sede, state: 'available', proposed_by: yo.id });
  T.cubos.push({ id, title: null, status: 'confirmed', day: dia, start_time: hora, venue_id: sede, collection: 'Cuoriginal', format: 'elim', clock_mode: 'round',
    clock_minutes: 40, pairing_mode: 'random', is_test: false, created_by: yo.id, created_at: new Date().toISOString() });
  gente.forEach((m, i) => T.signups.push({ cubo_id: id, member_id: m.id, alias: null, ready_at: null, created_at: new Date(Date.now() + i).toISOString() }));
  localStorage.setItem('fake-db', JSON.stringify(db));
}
// Los cruces de la ronda en curso: cuántos hay, si alguien está dos veces y cuántos quedaron libres.
function estado() {
  const T = window.__fakeDb().t, d = T.drafts.at(-1), ms = T.matches.filter(m => m.draft_id === d.id && m.round === d.current_round);
  const ids = ms.flatMap(m => [m.p1, m.p2]).filter(Boolean);
  return { n: ms.length, repetido: ids.length !== new Set(ids).size, libres: ms.filter(m => !m.p2).length };
}

async function main() {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), errs = [];
  const ahora = process.env.NOW ? new Date(process.env.NOW) : new Date(new Date().setHours(12, 0, 0, 0));
  await p.clock.setFixedTime(ahora);
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.addInitScript(() => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-ahorano', String(Date.now())); });
  const shot = n => OUT && p.screenshot({ path: path.join(OUT, n + '.png') });
  const cerrar = async () => { const o = await p.$('.overlay'); if (o) await o.click(); await p.waitForTimeout(150); };
  const pin = async (campo, boton) => { await p.fill(campo, '5555'); await p.click(boton); await p.waitForTimeout(200); };
  const firmar = async () => {
    let x;
    while ((x = await p.$('.sgb button:has-text("Firmo")'))) { await x.click(); await p.waitForTimeout(120); }
    while ((x = await p.$('.sgb button:has-text("con su PIN")'))) { await x.click(); await pin('.pinrow input', '.pinrow button[type=submit]'); }
  };
  const ronda = async () => {
    let x;
    while ((x = await p.$$('.scores button')).length) { await x[Math.floor(Math.random() * x.length)].click(); await p.waitForTimeout(120); }
    await firmar();
  };
  p.setDefaultTimeout(8000);
  let paso = 'entrar';
  try {
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(200); }
    await p.waitForSelector('.tabs');
    await p.evaluate(armar, { n: N, dia: iso(ahora), hora: String(ahora.getHours() + 1).padStart(2, '0') + ':00' });
    await p.reload(); await p.waitForSelector('.mesa8 .pl.invita'); await shot('e1-dia');

    paso = 'READY';
    await p.click('.mesa8 button.pl[aria-label="Marcar que estoy listo"]'); await p.waitForTimeout(200);
    for (let i = 1; i < N; i++) { await p.click('.mesa8 button.pl[aria-label^="Marcar listo a "] >> nth=0'); await pin('#pin-listo', '.mesa8 .pinrow button[type=submit]'); }
    await p.waitForFunction(() => window.__fakeDb().t.matches.length > 0, null, { timeout: 9000 }); await p.waitForTimeout(500);
    await cerrar(); await p.click('.tabs a[href="#torneo"]');

    for (let dr = 1; dr <= 2; dr++) {
      if (dr > 1) { await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(600); await cerrar(); }
      for (let r = 1; r <= 6; r++) {
        paso = `draft ${dr} ronda ${r}`; await shot(`e2-d${dr}-r${r}`);
        const est = await p.evaluate(estado);
        ok(est.n > 0 && !est.repetido, 'cruces mal armados ' + JSON.stringify(est));
        if (r === 1) ok(est.libres === N % 2, 'libres en la primera ronda: ' + est.libres);
        await ronda();
        if (await p.$('button:has-text("Cerrar draft")')) break;
        if (await p.$('text=qué eliminado se ofrece')) { await shot(`e3-d${dr}-voluntario`); await p.click('.card .chips button >> nth=0'); }
        await p.click('button:has-text("Sortear ronda")'); await p.waitForTimeout(450); await cerrar();
      }
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(350);
    }

    paso = 'final'; await shot('e4-drafts');
    const f = await p.$('button:has-text("Jugar la final")');
    if (f) { await f.click(); await p.waitForTimeout(450); await cerrar(); await ronda(); }
    paso = 'cierre';
    await p.setInputFiles('input[id^="ph-admin-"]', { name: 'admin.png', mimeType: 'image/png', buffer: PNG }); await p.waitForSelector('.adminok img', { timeout: 5000 });
    await p.click('button:has-text("Cerrar cubo")'); await p.waitForTimeout(900); await shot('e5-ganador');
    const c = await p.evaluate(() => window.__fakeDb().t.cubos.at(-1));
    ok(c.status === 'closed' && c.winner_id, 'el cubo no cerró: ' + c.status); ok(!errs.length, 'errores en la página');
    // En el cubo siguiente, el cartelito muestra el puntaje de la Liga (cuenta desde 2027; antes va vacío).
    paso = 'cartelitos';
    await cerrar();
    await p.evaluate(armar, { n: N + 1, dia: iso(new Date(+ahora + 7 * 864e5)), hora: '13:00' }); await p.reload(); await p.waitForSelector('.mesa8 .plgrid'); await p.waitForTimeout(500); await cerrar(); await p.locator('.mesa8 .plgrid').scrollIntoViewIfNeeded(); await shot('e6-proximo');
    const carteles = await p.$$eval('.mesa8 .pl:not(.empty)', x => x.map(e => [e.querySelector('.plnm').textContent, e.querySelector('.plst').textContent, e.querySelector('.plst').scrollWidth <= e.querySelector('.plst').clientWidth]));
    ok(carteles.length === N + 1 && carteles.every(c => c[2]), 'un cartelito se pasa del borde: ' + JSON.stringify(carteles));
    if (ahora.getFullYear() < 2027) ok(carteles.every(c => c[1] === ''), 'antes de 2027 no hay puntajes: ' + JSON.stringify(carteles));
    else {
      await p.evaluate(() => { location.hash = 'copa'; }); await p.click('.cuptabs button:has-text("Liga")'); await p.waitForSelector('.liga .st'); await shot('e7-liga');
      const liga = Object.fromEntries(await p.$$eval('.liga .st', x => x.map(e => [e.querySelector('.nm').firstChild.textContent, e.querySelector('b').textContent])));
      ok(Object.keys(liga).length === N && carteles.every(c => c[1] === (liga[c[0]] || '')), 'no coincide con la Liga: ' + JSON.stringify({ carteles, liga }));
    }
    ok(!errs.length, 'errores en la página');
    console.log(`ok · cubo completo con ${N} jugadores (2 drafts${f ? ' y final' : ', los dos del mismo ganador'})`);
  } catch (e) {
    await shot('e-falla'); process.exitCode = 1;
    console.log(`FALLA · ${N} jugadores · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`);
  }
  await b.close();
}
main();
