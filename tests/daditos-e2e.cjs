// Daditos de punta a punta con el servidor simulado: Taladro en pantalla contra Raka y Chori (bots en la misma
// página, cada uno con su canal, como si fueran otros celus). Sin base de datos: todo va por broadcast.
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
  p.on('pageerror', e => errs.push('PAGE ' + (e.stack || e.message).split('\n').slice(0, 3).join(' / ')));
  p.on('console', m => { if (m.type() === 'error' && !/at q \(|at async|Failed to load resource/.test(m.text())) errs.push('CON ' + m.text()); });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'), contentType: 'application/javascript' }));
  await ctx.route('**/js/config.js', r => r.fulfill({ body: "export const SUPABASE_URL='x';export const SUPABASE_KEY='y';", contentType: 'application/javascript' }));
  if (!process.env.FONTS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  if (process.env.LIGHT) await p.addInitScript(() => localStorage.setItem('cubo-mode', 'light'));
  if (process.env.TEMA) { const { EJEMPLOS } = await import(path.join(ROOT, 'js/temas-ejemplos.js')); await p.addInitScript(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(EJEMPLOS[process.env.TEMA])); await p.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>.probando{display:none!important}</style>'))); }
  await p.addInitScript(() => localStorage.setItem('cubo-tour', 'visto')); // el recorrido se prueba en e2e.cjs
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const check = (ok, msg) => { if (!ok) errs.push('CHECK ' + msg); };
  const espera = ms => p.waitForTimeout(ms);
  // Un bot hace algo en la mesa abierta.
  const bot = (nick, accion, ...args) => p.evaluate(([nick, accion, args]) => {
    const B = window.__bots[nick], ms = B.mesas().filter(x => x.jugadores.length), id = (ms.find(x => x.estado !== 'fin') || ms[0])?.id; return B[accion](id, ...args); }, [nick, accion, args]);
  const vistaBot = nick => p.evaluate(n => JSON.parse(JSON.stringify(window.__bots[n].mesas().find(x => x.jugadores.length) || null)), nick);
  const nickDe = id => p.evaluate(id => window.__fakeDb().t.members.find(m => m.id === id).nick, id);

  try {
    await p.goto('http://localhost:8765/'); await espera(600);
    await p.click('.pl:has-text("Taladro")'); for (const d of '12341234') await p.click(`.pad button:text-is("${d}")`);
    await p.waitForSelector('.tabs');
    await p.evaluate(() => { const db = window.__fakeDb(); for (const m of db.t.members) if (['Ash', 'Chino', 'LR', 'Manu'].includes(m.nick)) { m.user_id = 'u-' + m.nick; m.status = 'active'; } localStorage.setItem(window.__fakeKey, JSON.stringify(db)); });
    await p.reload(); await p.waitForSelector('.tabs');
    await p.evaluate(async () => {
      const { motor } = await import('/js/daditos.js');
      const db = window.__fakeDb(), id = n => db.t.members.find(m => m.nick === n).id;
      const fijos = { Raka: [[4, 3, 3, 5, 5], [2, 2, 2, 2, 2]], Chori: [[1, 6, 6, 6, 2], [5, 5, 5, 5, 5]] };
      window.__bots = {};
      for (const n of ['Raka', 'Chori']) {
        const bc = new BroadcastChannel('fake-rt-daditos');
        const m = motor(id(n), { send: (event, payload) => bc.postMessage({ event, payload: JSON.parse(JSON.stringify(payload)) }), tirar: (c, r) => (fijos[n][r - 1] || [1, 2, 3, 4, 5]).slice(0, c) });
        bc.onmessage = e => m.recibir(e.data.event, e.data.payload);
        setInterval(() => m.paso(), 300); window.__bots[n] = m;
      }
    });
    // Raka arma una mesa hace 5 minutos: aparece el 1 en Partida y la tarjeta de arriba lleva a esa mesa. Si se va, no queda nada.
    check(!await p.$('.tabs .dot'), 'sin mesas no hay número');
    await p.evaluate(() => { const D = Date.now; Date.now = () => D() - 3e5; window.__bots.Raka.crear(); Date.now = D; }); await p.waitForSelector('.tabs .dot'); await shot('dd-00-aviso');
    check(await p.textContent('.tabs a[href="#torneo"] .dot') === '1', 'número en Partida');
    await p.click('.tabs a[href="#torneo"]'); await p.waitForSelector('.ddlink'); check(/Mesa de Raka.*1\/6 · armada hace 5 min/.test(await p.textContent('.ddlink')), 'tarjeta: ' + await p.textContent('.ddlink')); await shot('dd-00b-partida');
    await p.click('.ddlink'); await p.waitForSelector('button:has-text("Sumarme")'); check(/Armada hace 5 min \(\d+:\d\d\)/.test(await p.textContent('.dd')), 'hora en la mesa'); check(!await p.$('.tabs .dot'), 'mirándola no hace falta el número');
    await bot('Raka', 'salir'); await espera(200);
    await p.goto('http://localhost:8765/#torneo'); await p.waitForSelector('.ddlink'); check(!await p.$('.tabs .dot') && (await p.$$('.ddlink')).length === 1, 'se fue Raka: sin número'); await shot('dd-01-partida');
    await p.click('.ddlink'); await p.waitForSelector('.dd'); await shot('dd-02-sala');
    await p.click('button:has-text("Armar mesa")'); await p.waitForSelector('.ddj'); await espera(300);
    check(await p.isDisabled('button:has-text("Arrancar")'), 'arrancar solo, deshabilitado');
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    await p.click('button:has-text("Invitar por link")'); await espera(300);
    const link = await p.evaluate(() => navigator.clipboard.readText());
    check(/Daditos.*: http:\/\/localhost:8765\/#daditos\/dd-[a-z0-9]+$/.test(link), 'link: ' + link);
    await p.click('button:has-text("Invitar por notificación")'); await p.waitForSelector('.ddinv'); check((await p.$$('.ddinv input:not(:checked)')).length === 0, 'vienen todos marcados'); await shot('dd-03a-invitar');
    await p.click('.ddinv button:has-text("Mandar")'); await espera(300);
    const inv = await p.evaluate(() => window.__fakeDb().invitados?.[0]);
    check(inv && /^dd-[a-z0-9]+$/.test(inv.p_mesa) && inv.p_to.length === 4, 'invitación: ' + JSON.stringify(inv)?.slice(0, 80));
    check(/Invitación mandada/.test(await p.textContent('.toast')), 'toast de invitación');
    await bot('Raka', 'unirme'); await espera(50); await bot('Chori', 'unirme'); await espera(400); await shot('dd-03-espera');
    check((await p.$$('.ddj')).length === 3, '3 en la mesa');
    await p.click('button:has-text("Arrancar")'); await espera(800);
    check(/Ronda 1 · 15 dados · armada \d+:\d\d/.test(await p.textContent('.barsub')), 'hora en la partida: ' + await p.textContent('.barsub'));
    const tapados = await p.$$eval('.ddmios .dado', xs => xs.length); check(tapados === 5, 'tengo 5 dados tapados: ' + tapados);
    await espera(1000); await shot('dd-03b-tapados'); await p.click('.ddmios'); await espera(600); await shot('dd-04-mis-dados');
    // Arranca uno al azar: si le toca a un bot, canta lo mínimo hasta que me toque (Taladro es el 0).
    for (let k = 0; k < 3; k++) { const v = await vistaBot('Raka'); if (v.turno === 0) break;
      const [q, c] = v.q == null ? [1, 1] : v.c < 6 ? [v.q, v.c + 1] : [v.q + 1, 1];
      await bot(await nickDe(v.jugadores[v.turno]), 'cantar', q, c); await espera(300); }
    await p.waitForSelector('.ddsel'); await shot('dd-05-mi-turno');
    const antes = await vistaBot('Raka'), q0 = antes.q == null ? 2 : antes.q + 1;
    while (+(await p.textContent('.ddqsel b')) < q0) await p.click('.ddqsel button[aria-label=Más]');
    await p.click('.ddcaras button[aria-label="6"]'); await shot('dd-06-elijo');
    await p.click('.ddjugar .ddgo'); await espera(400);
    let v = await vistaBot('Chori'); check(v.q === q0 && v.c === 6 && v.turno === 1, 'Chori ve mi canto: ' + JSON.stringify([v.q, v.c, v.turno]));
    await bot('Raka', 'cantar', q0, 6); await espera(200);
    v = await vistaBot('Chori'); check(v.turno === 1, 'Raka no pudo repetir lo mismo');
    await bot('Raka', 'cantar', q0 + 1, 6); await espera(250);
    await bot('Chori', 'cantar', 14, 6); await espera(400); await shot('dd-07-me-cantan');
    check((await p.textContent('.dddesc')) === '¡TODO CHUKU!', 'aparece ¡TODO CHUKU!');
    for (const [width, height] of [[412, 839], [390, 664], [360, 640], [1280, 800]]) { await p.setViewportSize({ width, height }); await p.evaluate(() => document.querySelector('.body').scrollTo(0, 0)); await espera(200);
      const m = await p.evaluate(() => { const b = document.querySelector('.body').getBoundingClientRect().bottom, j = [...document.querySelectorAll('.ddjugar .btn')].map(e => e.getBoundingClientRect()), g = document.querySelector('.ddglobo').getBoundingClientRect(); return { baja: Math.round(j[0].bottom - b), fila: Math.abs(j[0].top - j[1].top) < 12, alto: Math.max(...j.map(x => x.height)), globo: g.top >= document.querySelector('.body').getBoundingClientRect().top }; });
      check(m.baja <= 0 && m.fila && m.alto < 72 && m.globo, `botones a la vista en ${width}x${height}: ${JSON.stringify(m)}`); }
    await p.setViewportSize({ width: 412, height: 839 });
    await p.click('.dddesc'); await p.waitForSelector('.ddover', { timeout: 8000 }); check((await p.textContent('.ddover .ddrevt')) === 'Dijiste: ¡es todo chuku!', 'quién dijo chuku: ' + await p.textContent('.ddover .ddrevt')); await espera(1100); await shot('dd-08a-contando'); await p.waitForSelector('.ddsello', { timeout: 8000 }); await espera(500); await shot('dd-08-cubiletes');
    const txt = await p.textContent('.ddover .ddrevc');
    check(/Chori pierde un dado/.test(txt), 'revelación: ' + txt);
    await p.click('.ddover button:has-text("Seguir")'); await espera(300);
    v = await vistaBot('Raka'); check(v.ronda === 2 && v.dados.join() === '5,5,4' && v.turno === 2, 'ronda 2 arranca Chori ' + JSON.stringify([v.ronda, v.dados, v.turno]));
    await shot('dd-09-ronda2');
    await bot('Chori', 'salir'); await espera(200); await bot('Raka', 'salir'); await espera(600);
    await p.waitForSelector('.ddfin'); await espera(900); await shot('dd-10-gane');
    check(/Ganaste/.test(await p.textContent('.ddfin')), 'ganaste');
  } catch (e) { errs.push('FALLA ' + e.message.split('\n')[0]); await shot('dd-falla'); }
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
})();
