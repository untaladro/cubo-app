// Llegar tarde: con el draft empezado, dos se suman a la vez desde dos celus, entran en la próxima ronda con sealed, y las cuentas los marcan.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/tarde.cjs [carpeta de capturas]   (MODO=light, SKIN=streetfighter, SUIZO=1)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };

(async () => {
  const b = await chromium.launch(), errs = []; let paso = 'entrar';
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1 }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(6000);
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  if (!process.env.LETRAS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-ahorano', String(Date.now())); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  const shot = async n => { if (OUT) { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
  const base = (f, a) => p.evaluate(([f, a]) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, nick = i => T.members.find(m => m.id === i)?.nick, c = T.cubos.at(-1), d = T.drafts.at(-1);
    const r = new Function('T', 'id', 'nick', 'c', 'd', 'a', f)(T, id, nick, c, d, a); localStorage.setItem('fake-db', JSON.stringify(db)); return r; }, [f, a]);
  const ir = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.reload(); await p.waitForSelector('.tabs'); await p.waitForTimeout(400); const o = await p.$('.overlay'); if (o) await o.click(); await p.waitForTimeout(150); };
  // Da por jugada y firmada la ronda en curso (gana siempre p1).
  const jugar = () => base("for (const m of T.matches) if (m.draft_id === d.id && m.round === d.current_round && m.p2) Object.assign(m, { g1: 2, g2: 0, winner_id: m.p1, p1_ok: true, p2_ok: true });");
  const cruces = () => base("return T.matches.filter(m => m.draft_id === d.id && m.round === d.current_round).map(m => [nick(m.p1), nick(m.p2)])");
  const hoy = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
  try {
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs');
    // Cinco jugando la ronda 1 (uno libre). Taladro (moderador) llegó tarde y todavía no está anotado.
    await p.evaluate(({ hoy, skin, suizo }) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, cid = crypto.randomUUID(), sede = crypto.randomUUID(), did = crypto.randomUUID(), t = i => new Date(Date.now() + i).toISOString();
      if (skin) { T.settings = T.settings.filter(x => x.key !== 'theme'); T.settings.push({ key: 'theme', value: skin }); }
      const van = ['Raka', 'Chori', 'Manu', 'Bachi', 'LR']; for (const n of [...van, 'Ash', 'Turro']) { const m = T.members.find(x => x.nick === n); m.status = 'active'; m.user_id = crypto.randomUUID(); }
      T.venues.push({ id: sede, name: 'Casa de prueba', owner_id: null }); T.cubo_venues.push({ cubo_id: cid, venue_id: sede, state: 'available', proposed_by: id('Chori') });
      T.cubos.push({ id: cid, status: 'playing', day: hoy, start_time: '13:00', venue_id: sede, collection: 'Cuoriginal', format: suizo ? 'suizo' : 'elim', rounds: 3, clock_mode: 'round', clock_minutes: 40, is_test: false, created_by: id('Chori'), created_at: t(0) });
      van.forEach((n, i) => T.signups.push({ cubo_id: cid, member_id: id(n), alias: null, ready_at: t(i), created_at: t(i) }));
      T.drafts.push({ id: did, cubo_id: cid, n: 1, rounds: 3, pairing_mode: 'random', seats: van.map(id), dropped: [], status: 'playing', current_round: 1, round_started_at: t(0), created_at: t(0) });
      const M = (p1, p2) => T.matches.push({ id: crypto.randomUUID(), cubo_id: cid, draft_id: did, round: 1, is_final: false, is_free: false, p1: id(p1), p2: p2 && id(p2), g1: p2 ? null : 2, g2: p2 ? null : 0, winner_id: p2 ? null : id(p1), p1_ok: !p2, p2_ok: !p2, kind: p2 ? null : 'bye', live: {}, created_at: t(9), updated_at: t(9) });
      M('Raka', 'Chori'); M('Manu', 'Bachi'); M('LR', null); localStorage.setItem('fake-db', JSON.stringify(db)); }, { hoy, skin: process.env.SKIN, suizo: !!process.env.SUIZO });

    paso = 'con el cubo en juego, sumarse está a la vista';
    await ir('cubo'); ok(await p.isVisible('.row2 button:has-text("Me sumo")'), 'Me sumo tiene que verse sin abrir nada'); await shot('1-cubo-en-juego');
    await p.click('.row2 button:has-text("Me sumo")'); await p.waitForSelector('.tarde .tr2:has-text("Taladro")'); ok(p.url().endsWith('#torneo'), 'lleva a Partida para elegir');
    ok((await base('return d.seats.length')) === 5, 'anotarse no lo mete solo en el draft');

    paso = 'un jefe también suma a otro';
    await base("T.signups.push({ cubo_id: c.id, member_id: id('Ash'), alias: null, ready_at: null, created_at: new Date(Date.now() + 99).toISOString() })"); await ir('torneo');
    ok(await p.locator('.tarde button:has-text("Entra ya")').count() === 2, 'el jefe puede sumar a los dos'); await shot('2-llegaron-tarde');

    paso = 'los dos a la vez: no se pisan';
    await p.evaluate(async () => { const { api } = await import('/js/db.js'), db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, d = T.drafts.at(-1), id = n => T.members.find(m => m.nick === n).id;
      await Promise.all([api.sumarAlDraft(d.id, id('Taladro'), 1), api.sumarAlDraft(d.id, id('Ash'), 1)]); });
    ok((await base('return d.seats.map(nick)')).slice(5).sort().join() === 'Ash,Taladro', 'uno pisó al otro: ' + await base('return d.seats.map(nick)'));
    ok(/otra ronda/.test(await p.evaluate(async () => { const { api } = await import('/js/db.js'), T = JSON.parse(localStorage.getItem('fake-db')).t, d = T.drafts.at(-1); return api.sumarAlDraft(d.id, T.members.find(m => m.nick === 'Turro').id, 7).catch(e => e.message); })), 'con la ronda ya sorteada no se puede entrar');

    paso = 'entran en la ronda 2, marcados';
    await jugar(); await ir('torneo'); await p.click('button:has-text("Sortear ronda 2")'); await p.waitForTimeout(500); const o = await p.$('.overlay'); if (o) await o.click();
    const r2 = (await cruces()).flat(); ok(r2.includes('Taladro') && r2.includes('Ash') && new Set(r2).size === r2.length, 'mal sorteada: ' + r2);
    const libre = (await cruces()).find(x => !x[1])?.[0]; ok(!['Taladro', 'Ash', 'LR'].includes(libre), 'el libre no es para quien llegó tarde ni para quien ya lo tuvo: ' + libre);
    ok((t => /Taladro/.test(t) && /Ash/.test(t))((await p.locator('.mtag:has-text("con sealed")').allTextContents()).join()), 'la partida tiene que decir quién va con sealed'); ok(await p.locator('.sld').count() === 2, 'y la lista también'); await shot('3-ronda-2');

    if (!process.env.SUIZO) {
      paso = 'hasta que se sortea la final';
      for (let i = 0; i < 4 && (await cruces()).length > 1; i++) { await jugar(); await ir('torneo'); const v = await p.$('.card .chips button'); if (v) await v.click(); await p.click('button:has-text("Sortear ronda")'); await p.waitForTimeout(400); }
      ok((await cruces()).length === 1, 'no se llegó a la final'); await base("T.signups.push({ cubo_id: c.id, member_id: id('Turro'), alias: null, ready_at: null, created_at: new Date(Date.now() + 199).toISOString() })"); await ir('torneo');
      ok(!await p.$('button:has-text("Entra ya")') && /Turro\s*juega el próximo/.test(await p.textContent('.tarde')), 'con la final sorteada espera el próximo draft');
      await jugar(); await ir('torneo'); await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(300);

      paso = 'al segundo draft entran todos';
      ok(/Entran 8: .*Turro/.test(await p.textContent('.body')), 'tiene que decir quiénes entran'); await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(600);
      ok((await base('return d.n + "-" + d.seats.length')) === '2-8', 'el segundo draft es de 8'); ok(!(await p.$('.sld')), 'en el segundo nadie va con sealed');

      paso = 'las cuentas: 8 personas, pero no vale doble';
      await base("d.status = 'done'; d.winner_id = id('Turro'); T.drafts[0].winner_id = id('Raka'); Object.assign(c, { status: 'closed', winner_id: id('Turro'), finalist_id: id('Raka'), players: 8, category: 'cubo', closed_at: new Date().toISOString() });"); { const o = await p.$('.overlay'); if (o) await o.click(); } await ir('historial/' + await base('return c.id'));
      const reg = await p.textContent('.dplayers'); ok(/Turrodraft 2/.test(reg) && /Ashdraft 1 con sealed y draft 2/.test(reg) && !/Rakadraft/.test(reg), 'el registro no marca quién jugó una parte: ' + reg); await shot('4-registro');
      const pesos = await p.evaluate(async () => { const L = await import('/js/logic.js'), T = JSON.parse(localStorage.getItem('fake-db')).t, x = L.participacion(T.drafts, T.matches), n = i => T.members.find(m => m.id === i).nick; return { ...Object.fromEntries([...x.parte].map(([i, v]) => [n(i), v])), peso: x.peso, gente: x.gente }; });
      ok(pesos.gente === 8 && pesos.peso === 7 && pesos.Turro === 0.5 && pesos.Ash === 0.75 && pesos.Raka === 1, 'mal las partes: ' + JSON.stringify(pesos));
    }
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log(`ok · llegar tarde${process.env.SUIZO ? ' (suizo)' : ''}`);
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
