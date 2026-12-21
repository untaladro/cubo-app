// Daditos de punta a punta con el servidor simulado: Taladro (en pantalla) contra Raka y Chori (por consola).
// Uso: python3 -m http.server 8765 (en la raíz del repo) y luego: node tests/daditos-e2e.cjs [carpeta-capturas]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || '/tmp';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: +(process.env.DSF || 1) });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/at q \(|at async|Failed to load resource/.test(m.text())) errs.push('CON ' + m.text()); });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'), contentType: 'application/javascript' }));
  await ctx.route('**/js/config.js', r => r.fulfill({ body: "export const SUPABASE_URL='x';export const SUPABASE_KEY='y';", contentType: 'application/javascript' }));
  if (!process.env.FONTS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  if (process.env.LIGHT) await p.addInitScript(() => localStorage.setItem('cubo-mode', 'light'));
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const check = (ok, msg) => { if (!ok) errs.push('CHECK ' + msg); };
  // Otro jugador hace una jugada: se cambia la sesión del simulador un instante.
  const as = (nick, fn, args) => p.evaluate(async ([nick, fn, args]) => {
    const db = window.__fakeDb(), m = db.t.members.find(x => x.nick === nick);
    if (!m.user_id) { m.user_id = 'u-' + nick; m.status = 'active'; db.users.push({ id: m.user_id, email: nick, pin: '0000' }); }
    const c = window.supabase.createClient(), keep = db.session; db.session = { user: { id: m.user_id } };
    const mesa = (db.t.daditos || []).find(d => ['espera', 'jugando'].includes(d.estado));
    const r = await c.rpc(fn, { p_mesa: mesa?.id, ...args }); db.session = keep; localStorage.setItem(window.__fakeKey, JSON.stringify(db)); return r.error?.message || 'ok';
  }, [nick, fn, args]);
  const mesa = () => p.evaluate(() => (window.__fakeDb().t.daditos || []).slice(-1)[0]);

  try {
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(600);
    await p.click('.pl:has-text("Taladro")'); for (const d of '12341234') await p.click(`.pad button:text-is("${d}")`);
    await p.waitForSelector('.tabs');
    await p.goto('http://localhost:8765/#torneo'); await p.waitForSelector('.ddlink'); await shot('dd-01-partida');
    await p.click('.ddlink'); await p.waitForSelector('.dd'); await shot('dd-02-sala');
    await p.click('button:has-text("Armar mesa")'); await p.waitForSelector('.ddj'); await p.waitForTimeout(200);
    check(await p.isDisabled('button:has-text("Arrancar")'), 'arrancar solo, deshabilitado');
    check(await as('Raka', 'daditos_unirme') === 'ok', 'Raka se suma');
    check(await as('Chori', 'daditos_unirme') === 'ok', 'Chori se suma');
    await p.waitForTimeout(300); await shot('dd-03-espera');
    check((await p.$$('.ddj')).length === 3, '3 en la mesa');
    // Dados fijos: Taladro {1,4,4,2,6}, Raka {4,3,3,5,5}, Chori {1,6,6,6,2}; arranca Taladro.
    await p.evaluate(() => { window.__dadosFijos = [[1, 4, 4, 2, 6], [4, 3, 3, 5, 5], [1, 6, 6, 6, 2]]; window.__dadosEmpieza = 1; });
    await p.click('button:has-text("Arrancar")'); await p.waitForSelector('.ddsel'); await p.waitForTimeout(300); await shot('dd-04-mi-turno');
    check(!(await p.isVisible('.dddesc')), 'sin canto no hay desconfío');
    await p.click('.ddmios'); await p.waitForTimeout(150);
    const vistos = await p.$$eval('.ddmios .dado', xs => xs.map(x => x.getAttribute('aria-label')).join(','));
    check(vistos === 'Dado 1,Dado 4,Dado 4,Dado 2,Dado 6', 'mis dados: ' + vistos);
    // Canto 2 cuatros: subo la cantidad a 2 y elijo el cuatro.
    await p.click('.ddqsel button[aria-label=Más]'); await p.click('.ddcaras button[aria-label=cuatros]'); await shot('dd-05-elijo');
    await p.click('button:has-text("Cantar: hay 2 cuatros")'); await p.waitForTimeout(300);
    check((await mesa()).apuesta_q === 2 && (await mesa()).apuesta_v === 4, 'cantó 2 cuatros');
    check(await as('Raka', 'daditos_cantar', { p_q: 2, p_v: 3 }) === 'Tenés que cantar más que el anterior', 'Raka no puede bajar');
    check(await as('Raka', 'daditos_cantar', { p_q: 2, p_v: 5 }) === 'ok', 'Raka canta 2 cincos');
    check(await as('Chori', 'daditos_cantar', { p_q: 5, p_v: 6 }) === 'ok', 'Chori canta 5 seises');
    await p.waitForTimeout(300); await shot('dd-06-me-cantan');
    check(await p.isVisible('.dddesc'), 'aparece desconfío');
    await p.click('.dddesc'); await p.waitForSelector('.ddover'); await p.waitForTimeout(700); await shot('dd-07-cubiletes');
    const txt = await p.textContent('.ddover .ddrevc');
    check(/Había 4 seis/.test(txt) && /Chori pierde un dado/.test(txt), 'revelación: ' + txt);
    await p.click('.ddover button:has-text("Seguir")'); await p.waitForTimeout(200);
    const m = await mesa(); check(m.ronda === 2 && m.dados.join() === '5,5,4' && m.turno === 3, 'ronda 2 arranca Chori ' + JSON.stringify([m.ronda, m.dados, m.turno]));
    await shot('dd-08-ronda2');
    // Chori y Raka abandonan: gana Taladro.
    await as('Chori', 'daditos_salir'); await as('Raka', 'daditos_salir'); await p.waitForTimeout(400);
    await p.waitForSelector('.ddfin'); await shot('dd-09-gane');
    check(/Ganaste/.test(await p.textContent('.ddfin')), 'ganaste');
    await p.click('a:has-text("Volver")'); await p.waitForTimeout(300); await shot('dd-10-tabla');
    check(/Mentirosos del/.test(await p.textContent('.dd')), 'tabla de mentirosos');
  } catch (e) { errs.push('FALLA ' + e.message.split('\n')[0]); await shot('dd-falla'); }
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
})();
