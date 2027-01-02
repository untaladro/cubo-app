// Jugaron un cruce que no salió del sorteo: el Admin o un mod lo carga (corrige la ronda, abre la que sigue, o deja un cruce sin jugar).
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/cruce.cjs [carpeta de capturas]   (MODO=light, SKIN=magic, ESCALA=2)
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
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  const shot = async n => { if (OUT) { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
  const base = (f, a) => p.evaluate(([f, a]) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, nick = i => T.members.find(m => m.id === i)?.nick, d = T.drafts.at(-1);
    const r = new Function('T', 'id', 'nick', 'd', 'a', f)(T, id, nick, d, a); localStorage.setItem('fake-db', JSON.stringify(db)); return r; }, [f, a]);
  const ronda = r => base("return T.matches.filter(m => m.draft_id === d.id && m.round === a).map(m => nick(m.p1) + ' ' + (m.p2 ? (m.g1 == null ? 'vs' : m.g1 + '-' + m.g2) + ' ' + nick(m.p2) : 'libre') + (m.kind === 'bajar' ? ' (baja)' : '')).sort().join(', ')", r);
  const es = async (r, x) => { const y = await ronda(r); ok(y === x, `ronda ${r}: quedó "${y}" en vez de "${x}"`); };
  const ir = async () => { await p.goto('http://localhost:8765/#torneo'); await p.reload(); await p.waitForSelector('.tabs'); await p.waitForTimeout(300); };
  const abre = async (...n) => { await p.click('button:has-text("Jugaron otro cruce")'); await p.waitForSelector('.vent'); for (const x of n) await p.click(`.vent .chips button:text-is("${x}")`); };
  const carga = async g => { await p.click(`.vent .chips button:text-is("${g}")`); await p.click('.vent button:text-is("Cargar")'); await p.waitForSelector('.vent', { state: 'detached' }); await p.waitForTimeout(150); const o = await p.$('.overlay'); if (o) await o.click(); };
  const dice = async t => { const x = await p.textContent('.vent'); ok(x.includes(t), `la ventana tiene que decir "${t}": ${x}`); };
  const hoy = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
  try {
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs');
    // Seis en la ronda 1. Taladro (mod) no juega: lo carga desde su casa.
    await p.evaluate(({ hoy, skin }) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, cid = crypto.randomUUID(), did = crypto.randomUUID(), t = i => new Date(Date.now() + i).toISOString();
      if (skin) { T.settings = T.settings.filter(x => x.key !== 'theme'); T.settings.push({ key: 'theme', value: skin }); }
      const van = ['Raka', 'Chori', 'Manu', 'Bachi', 'LR', 'Ash']; for (const n of van) { const m = T.members.find(x => x.nick === n); m.status = 'active'; m.user_id = crypto.randomUUID(); }
      T.cubos.push({ id: cid, status: 'playing', day: hoy, start_time: '13:00', collection: 'Cuoriginal', format: 'elim', rounds: 3, clock_mode: 'round', clock_minutes: 40, is_test: false, created_by: id('Chori'), created_at: t(0) });
      van.forEach((n, i) => T.signups.push({ cubo_id: cid, member_id: id(n), alias: null, ready_at: t(i), created_at: t(i) }));
      T.drafts.push({ id: did, cubo_id: cid, n: 1, rounds: 3, pairing_mode: 'random', seats: van.map(id), dropped: [], status: 'playing', current_round: 1, round_started_at: t(0), created_at: t(0) });
      const M = (p1, p2) => T.matches.push({ id: crypto.randomUUID(), cubo_id: cid, draft_id: did, round: 1, is_final: false, is_free: false, p1: id(p1), p2: id(p2), g1: null, g2: null, winner_id: null, p1_ok: false, p2_ok: false, kind: null, live: {}, created_at: t(9), updated_at: t(9) });
      M('Raka', 'Chori'); M('Manu', 'Bachi'); M('LR', 'Ash'); localStorage.setItem('fake-db', JSON.stringify(db)); }, { hoy, skin: process.env.SKIN });

    paso = 'jugaron Raka y Manu: los sueltos quedan cruzados'; await ir(); await abre('Raka', 'Manu');
    ok(await p.isDisabled('.vent button:text-is("Cargar")'), 'sin resultado no se carga'); ok(await p.isDisabled('.vent .chips button:text-is("LR")'), 'son dos');
    await dice('Se saca Raka vs Chori y Manu vs Bachi'); await dice('Queda Chori vs Bachi'); ok(!await p.$('.vent .seg2'), 'nadie jugó todavía: no hay qué preguntar'); await shot('1-ventana');
    await carga('2-0'); await es(1, 'Chori vs Bachi, LR vs Ash, Raka 2-0 Manu'); await shot('2-ronda-1');

    paso = 'un cruce que todavía no se jugó'; await abre('Chori', 'LR'); await carga('Todavía no jugaron'); await es(1, 'Ash vs Bachi, Chori vs LR, Raka 2-0 Manu');

    paso = 'la ronda 2 espera a la 1'; await p.click('.match:has-text("Chori") + .scores button:text-is("2-0")'); await p.waitForTimeout(150); await abre('Raka', 'Chori');
    await dice('Para pasar a la ronda 2, primero cargá Ash vs Bachi'); ok(await p.isDisabled('.vent button:text-is("Cargar")'), 'falta un resultado'); await p.click('.vent .cerrar');
    await p.click('.match:has-text("Bachi") + .scores button:text-is("0-2")'); await p.waitForTimeout(150); await es(1, 'Ash 0-2 Bachi, Chori 2-0 LR, Raka 2-0 Manu');

    paso = 'la ronda 2 se armó sola en la mesa'; await abre('Bachi', 'Raka'); ok((await p.textContent('.vent .seg2 [aria-pressed=true]')) === 'Ronda 2', 'va a la ronda que sigue'); await dice('Chori pasa directo, salvo que cargues otro cruce'); await shot('3-ronda-2'); await carga('1-2');
    await es(2, 'Bachi 1-2 Raka, Chori libre');
    paso = 'y Chori jugó contra Ash, que bajó'; await abre('Ash', 'Chori'); await dice('Se saca Chori pasa directo'); await carga('0-2'); await es(2, 'Bachi 1-2 Raka, Chori 2-0 Ash (baja)'); await es(1, 'Ash 0-2 Bachi, Chori 2-0 LR, Raka 2-0 Manu');
    ok((await p.textContent('.body')).includes('En carrera (2)'), 'siguen dos'); await shot('4-bajó');

    paso = 'corregir la ronda en vez de abrir otra'; await abre('Bachi', 'Chori'); await p.click('.vent .seg2 button:has-text("Corregir la 2")'); await dice('Se saca Bachi 1-2 Raka y Chori 2-0 Ash'); await dice('Queda Raka vs Ash'); await shot('5-corrige'); await p.click('.vent .cerrar');
    paso = 'dos que ya quedaron afuera'; await abre('LR', 'Manu'); await p.click('.vent .seg2 button >> nth=0').catch(() => {}); await dice('ya quedaron afuera'); await p.click('.vent .cerrar');
    paso = 'la final la sortea la app'; await p.click('button:has-text("Sortear ronda 3")'); await p.waitForTimeout(400); ok(/^(Raka vs Chori|Chori vs Raka)$/.test(await ronda(3)), 'final: ' + await ronda(3));

    paso = 'quien no es Admin ni mod no lo ve'; await base("T.settings = T.settings.filter(x => x.key !== 'mods')"); await ir(); ok(await p.isVisible('.match') && !await p.$('button:has-text("Jugaron otro cruce")'), 'solo Admin y mods');
    ok(!errs.length, 'errores: ' + errs.join(' | ')); console.log('ok · cruce a mano');
  } catch (e) { console.log(`FALLA en "${paso}": ${e.message}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
