// Prueba de punta a punta con el servidor simulado (tests/fake-supabase.js).
// Uso: python3 -m http.server 8765 (en la raíz del repo) y luego: node tests/e2e.cjs [carpeta-capturas]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || '/tmp';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGM4oaFBEmIY1TCqYfhqAAB8MxgQ+Pjr0gAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  if (process.env.NOLIVE) await p.addInitScript(() => { window.__noLive = true; });
  if (process.env.MODO) await p.addInitScript(m => localStorage.setItem('cubo-mode', m), process.env.MODO); // MODO=light: todo en modo claro
  // TEMA=starcraft corre todo con esa ficha de ejemplo puesta (para ver cada pantalla con el tema).
  if (process.env.TEMA) { const { EJEMPLOS } = await import(path.join(ROOT, 'js/temas-ejemplos.js')); await p.addInitScript(f => localStorage.setItem('cubo-tema-prueba', f), JSON.stringify(EJEMPLOS[process.env.TEMA])); await p.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>.probando{display:none!important}</style>'))); }
  // La hora es siempre la misma (hoy a las 17): el READY se abre 2 horas antes del cubo y a la mañana la prueba fallaba.
  // Con NOW=2026-12-30T12:00 se prueba otra fecha, p. ej. fin de año.
  { const d = new Date(); d.setHours(17, 0, 0, 0); await p.clock.setFixedTime(process.env.NOW ? new Date(process.env.NOW) : d); }
  const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/version\.json$|fonts\.(googleapis|gstatic)/.test(m.location().url) && !/PIN incorrecto|Escribí primero qué tema|nombre de la sede|contra quién|at q \(|at async/.test(m.text())) errs.push('CON ' + m.text()); });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'), contentType: 'application/javascript' }));
  await ctx.route('**/js/config.js', r => r.fulfill({ body: "export const SUPABASE_URL='x';export const SUPABASE_KEY='y';", contentType: 'application/javascript' }));
  if (!process.env.TEMA) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  // Cada captura controla que nada con texto haya quedado aplastado (como los accesos rápidos, que eran cinco rayitas).
  const shot = async n => {
    const mal = await p.evaluate(() => [...document.querySelectorAll('.body *')].filter(e => e.clientHeight < 10 && e.scrollHeight > e.clientHeight + 4 && e.getClientRects().length && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).overflowY !== 'visible' && e.textContent.trim()).map(e => e.className || e.tagName));
    if (mal.length) errs.push(`aplastado en ${n}: ${[...new Set(mal)].join(', ')}`);
    await p.screenshot({ path: path.join(OUT, n + '.png') });
  };
  // Desplegables propios (no <select>): abrir por su nombre y tocar la opción exacta.
  const elegir = async (label, txt) => { await p.click(`.desp-b[aria-label="${label}"]`); await p.click(`.desp-l button:has(b:text-is("${txt}"))`); };
  const closeOverlay = async () => { const o = await p.$('.overlay'); if (o) await o.click(); await p.waitForTimeout(150); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { errs.push('STEP ' + name + ': ' + e.message.split('\n').slice(0, process.env.TEMA ? 30 : 1).join(' | ')); await shot('fail-' + name); throw e; } };

  try {
    await step('login', async () => {
      await p.goto('http://localhost:8765/'); await p.waitForTimeout(800); await shot('01-login');
      // Apodo nuevo parecido a uno que ya está: pregunta "¿Sos Chori?" (no bloquea)
      await p.fill('#nn', 'Chory'); await p.click('button:text-is("Soy nuevo")');
      await p.waitForSelector('.parece:has-text("¿Sos Chori?")'); await p.waitForTimeout(600); await shot('01a-parece');
      await p.click('.parece button:text-is("Sí, soy Chori")'); await p.waitForSelector('.bar h2:text-is("Chori")'); await p.click('button.crown:text-is("Volver")');
      await p.fill('#nn', 'Chory'); await p.click('button:text-is("Soy nuevo")'); await p.click('.parece button:text-is("No, soy otra persona")');
      await p.waitForSelector('.bar h2:text-is("Chory")'); await p.click('button.crown:text-is("Volver")'); await p.fill('#nn', '');
      await p.evaluate(() => localStorage.setItem('cubo-device', 'Borrado')); // el celu se registró con un apodo que después se borró: no lo traba
      await p.click('.pl:has-text("Taladro")');
      for (const d of '1234') await p.click(`.pad button:text-is("${d}")`);
      // La segunda vez, con el teclado de la compu (y un error borrado con Retroceso).
      await p.keyboard.press('1'); await p.keyboard.press('9'); await p.keyboard.press('Backspace');
      if ((await p.$$('.pinbox span.on')).length !== 1) throw new Error('el teclado no escribe/borra el PIN');
      for (const k of ['Numpad2', 'Numpad3', '4']) await p.keyboard.press(k);
      // Primera vez: recorrido de 4 pantallas.
      await p.waitForSelector('.tour', { timeout: 5000 }); await shot('02a-tour');
      for (let i = 0; i < 3; i++) await p.click('.tour button:has-text("Siguiente")');
      await shot('02b-tour-fin'); await p.click('.tour button:has-text("¡A jugar!")'); await p.waitForSelector('.tour', { state: 'detached' });
      // El cartel de avisos se prueba aparte: acá lo callamos para que no tape nada.
      await p.evaluate(() => localStorage.setItem('cubo-avisos-apagados', '1'));
      await p.waitForSelector('.tabs'); await shot('02-home');
    });
    await step('cubo', async () => {
      await p.click('.start.attract'); await p.click('.opc summary'); await p.fill('#pz', 'Muñequito'); await shot('03-new');
      await p.click('button[type=submit]'); await p.waitForTimeout(400);
      await p.click('[aria-label="Cambiar mi nombre en este cubo"]'); await p.fill('#fan', 'voysinbilletera'); await p.click('button:text-is("Usar")'); await p.waitForSelector('.vent', { state: 'detached' }); await p.waitForTimeout(200);
      if (!/voysinbilletera/i.test(await p.textContent('.plgrid'))) throw new Error('no quedó el nombre de fantasía');
      await p.click('.org button:has-text("Sumar")'); if (await p.isEnabled('.vent .btn')) throw new Error('sin elegir a nadie no hay a quién anotar');
      for (const n of ['Raka', 'Ash', 'Chori', 'LR', 'Turro', 'Luggah', 'Manu', 'Bachi']) await p.click(`.vent .chips button:text-is("${n}")`);
      await p.click('.vent .chips button:text-is("Bachi")'); await shot('03b-sumar'); await p.click('button:text-is("Anotar a 7")'); await p.waitForSelector('.vent', { state: 'detached' }); await p.waitForTimeout(250);
      if (await p.evaluate(() => { const T = window.__fakeDb().t; return T.signups.filter(s => s.cubo_id === T.cubos.at(-1).id).length; }) !== 8) throw new Error('no quedaron los 8 anotados');
      // Fechas: proponer otra, quitar la elegida (vuelve a votación) y elegir la nueva.
      await p.click('.casillas button >> nth=0'); await p.click('.vent button:has-text("Volver a votar el día")'); await p.waitForSelector('.vent', { state: 'detached' }); await p.waitForSelector('.card.vote');
      await p.click('button:text-is("+ Proponer fecha")');
      // Hoy (el torneo solo arranca el día del cubo), en fecha local, no UTC.
      const later = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      const past = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 2); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
      await p.fill('input[aria-label="Nueva fecha"]', past); await p.click('.vent button[type=submit]'); await p.waitForTimeout(200);
      if ((await p.locator('.card.vote').count()) !== 1) throw new Error('dejó proponer una fecha pasada');
      await p.fill('input[aria-label="Nueva fecha"]', later); await p.click('.vent button[type=submit]'); await p.waitForTimeout(250);
      if ((await p.locator('.card.vote').count()) !== 2) throw new Error('no apareció la fecha nueva');
      const keep = later.slice(8).replace(/^0/, '') + '/' + later.slice(5, 7).replace(/^0/, '');
      const other = p.locator(`.card.vote:not(:has-text(" ${keep} "))`);
      await other.locator('button.rm').click(); await shot('04a-quitar-fecha'); await other.locator('.rmq button:text-is("Sí")').click(); await p.waitForTimeout(250);
      if ((await p.locator('.card.vote').count()) !== 1) throw new Error('no se quitó la fecha');
      await p.click('.card.vote button:has-text("Elegir esta fecha")'); await p.waitForSelector('.casillas .ok >> nth=1');
      if (!(await p.textContent('.casillas b >> nth=0')).endsWith(' ' + keep)) throw new Error('quedó elegida otra fecha: ' + await p.textContent('.casillas'));
      if (!/^Sede\s*Falta$/.test(await p.textContent('.casillas .falta'))) throw new Error('falta decir qué hace falta para confirmar');
      await p.click('.casillas .falta'); await p.click('.vent button:text-is("Proponer")'); await p.waitForSelector('.toast:has-text("nombre de la sede")', { timeout: 2000 });
      await elegir('Dueño', 'Chori'); if ((await p.inputValue('#vn')) !== 'Casa de Chori') throw new Error('elegir dueño no completó el nombre');
      await elegir('Dueño', 'Chori'); await p.click('.vent button:text-is("Proponer")'); await p.waitForTimeout(250);
      await p.click('.seg3 button:text-is("Disponible")'); await p.waitForTimeout(150);
      await p.click('button:has-text("Elegir esta sede")'); await p.waitForSelector('.vent', { state: 'detached' }); await p.waitForTimeout(250); await shot('04-cubo'); await p.locator('.plgrid').screenshot({ path: path.join(OUT, '04b-grilla.png') });
      // Con fecha, sede y 5 anotados se confirma solo: se le saca gente para mirar cómo es antes, y después vuelve.
      const guardados = await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('fake-db')), c = db.t.cubos.at(-1), s = db.t.signups; c.status = 'open'; db.t.signups = s.slice(0, 4); localStorage.setItem('fake-db', JSON.stringify(db)); return s; });
      await p.reload(); await p.waitForSelector('.mesa8 .plgrid');
      await p.click('.tabs a[href="#torneo"]'); await p.waitForTimeout(200);
      if (await p.locator('button:has-text("Sortear y arrancar")').count()) throw new Error('sin confirmar no debería poder arrancarse');
      if (!/todavía no está confirmado/.test(await p.textContent('.bar'))) throw new Error('Partida debería avisar que el cubo no está confirmado');
      await p.click('.tabs a[href="#cubo"]'); await p.waitForTimeout(200);
      await p.evaluate(s => { const db = JSON.parse(localStorage.getItem('fake-db')); db.t.signups = s; localStorage.setItem('fake-db', JSON.stringify(db)); }, guardados);
      await p.reload(); await p.waitForSelector('.crown:has-text("Confirmado")', { timeout: 6000 }); await p.waitForTimeout(250);
      // Confirmado: la grilla de 8 sigue, ahora con el READY del día del cubo.
      await p.waitForSelector('.mesa8 .plgrid'); if (await p.$('.daycard')) throw new Error('la tarjeta del día repetía lo de arriba');
      await p.locator('.mesa8').screenshot({ path: path.join(OUT, '04k-mesa-dia.png') });
      // Con 9 anotados, el noveno también tiene su panel (la grilla suma una fila).
      await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('fake-db')); const c = db.t.cubos.find(x => x.status === 'confirmed'); const m = db.t.members.find(x => x.nick === 'Bachi');
        db.t.signups.push({ cubo_id: c.id, member_id: m.id, created_at: new Date().toISOString(), alias: null, ready_at: null }); localStorage.setItem('fake-db', JSON.stringify(db)); });
      await p.reload(); await p.waitForSelector('.mesa8 .plgrid');
      if ((await p.locator('.mesa8 .pl:not(.empty)').count()) !== 9) throw new Error('con 9 anotados tiene que haber 9 paneles');
      await p.locator('.mesa8').screenshot({ path: path.join(OUT, '04l-mesa-9.png') });
      await p.evaluate(() => { const db = JSON.parse(localStorage.getItem('fake-db')); const m = db.t.members.find(x => x.nick === 'Bachi'); db.t.signups = db.t.signups.filter(x => x.member_id !== m.id); localStorage.setItem('fake-db', JSON.stringify(db)); });
      await p.reload(); await p.waitForSelector('.mesa8 .plgrid'); await p.evaluate(() => scrollTo(0, 0)); await shot('04k0-dia-arriba');
      await p.click('.org button:has-text("Asado")'); await p.click('button:has-text("Cargar lista típica")'); await p.waitForTimeout(200);
      await p.click('.shop li >> nth=0 >> button:has-text("Lo llevo")');
      await p.click('.org button:has-text("Gastos")'); if (await p.$('.shop')) throw new Error('al abrir los gastos se tiene que cerrar el asado');
      await p.fill('input[aria-label=Concepto]', 'Carne'); await p.fill('input[aria-label=Monto]', '24.000'); await p.click('button:text-is("Cargar gasto")'); await p.waitForTimeout(250);
      const bal = await p.textContent('.mybal'); if (!/Te deben \$21\.000/.test(bal)) throw new Error('saldo inesperado: ' + bal);
      await p.click('.xpay >> nth=0'); await p.waitForTimeout(150);
      if (!/Te deben \$21\.000/.test(await p.textContent('.mybal'))) throw new Error('un solo toque en ✓ no debería registrar el pago');
      await p.click('.payq button:has-text("Sí, pagado")'); await p.waitForTimeout(200);
      if (!/Te deben \$18\.000/.test(await p.textContent('.mybal'))) throw new Error('el pago no bajó el saldo');
      // Precio en la lista del asado: queda como gasto de quien lo lleva.
      if (!/Gastos\s*\+\$18\.000/.test(await p.textContent('.org button:has-text("Gastos")'))) throw new Error('el botón tiene que decir lo que me deben: ' + await p.textContent('.org.panel'));
      await p.click('.org button:has-text("Asado")'); await p.click('.shop li >> nth=0 >> button:has-text("Poner precio")'); await p.fill('.prow input', '6.000'); await p.click('.prow button[type=submit]'); await p.waitForTimeout(250);
      const exs = await p.evaluate(() => window.__fakeDb().t.expenses.map(e => e.amount));
      if (!exs.includes(6000)) throw new Error('el precio del asado no quedó en gastos: ' + exs);
      if (!/6\.000 · pagó yo/.test(await p.textContent('.shop'))) throw new Error('el ítem no muestra su precio');
      await p.click('.org button:has-text("Gastos")'); await p.click('summary:has-text("¿Cómo se divide?")'); await p.waitForSelector('ul.bd'); await p.locator('details.how').screenshot({ path: path.join(OUT, '04e-calculo.png') });
      await shot('04c-dia');
    });
    await step('pool', async () => {
      await p.click('.tabs a[href="#pool"]'); await p.waitForSelector('.mgrid', { timeout: 8000 });
      await p.click('button:has-text("Mi mazo")'); for (let i = 0; i < 3; i++) await p.click(`.mgrid .mcard >> nth=${i}`);
      await p.click('button[aria-label="Una Montaña más"]'); await p.waitForTimeout(900);
      const d = await p.evaluate(() => window.__fakeDb().t.decks[0]);
      if (!d || d.cards.length !== 3 || d.lands.R !== 1) throw new Error('mazo no guardado: ' + JSON.stringify(d));
      await shot('04d-mazo');
    });
    await step('ficha', async () => {
      await p.route('**/api.scryfall.com/cards/*/rulings', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: [{ source: 'wotc', published_at: '2024-02-02', comment: 'Ruling de prueba.' }] }) }));
      await p.click('button:has-text("Ver el cubo")').catch(() => {});
      await p.click('button[aria-label="Cubo"]'); await p.waitForSelector('.desp-l'); await shot('04f-cubos');
      await p.click('.desp-l button:has-text("wtwlf")'); await p.waitForFunction(() => location.hash === '#pool/wtwlf123');
      await p.fill('input[aria-label="Buscar carta"]', 'iniciativa'); await p.waitForTimeout(400);
      if ((await p.$$('.mgrid .mcard')).length < 3) throw new Error('buscar "iniciativa" no encontró cartas');
      await p.fill('input[aria-label="Buscar carta"]', 'white plume'); await p.waitForTimeout(300);
      await p.click('.mgrid .mcard >> nth=0'); await p.waitForSelector('.ficha .mazm', { timeout: 5000 });
      if ((await p.$$('.ficha .sala')).length !== 9) throw new Error('la Undercity debería tener 9 salas');
      await p.click('.sala:has-text("Secret Entrance")'); if ((await p.$$('.sala.sig')).length !== 2) throw new Error('después de la entrada siguen 2 salas');
      await p.route('**/api.scryfall.com/cards/search*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: [{ set_name: 'Prueba', printed_name: 'Aventurera Pluma Blanca', printed_type_line: 'Criatura — Orco Clérigo', printed_text: 'Texto impreso de prueba.' }] }) }));
      await p.evaluate(() => document.querySelector('.ficha-c').scrollTo(0, 0)); await shot('04g0-ficha-arriba');
      await p.click('.idioma button:has-text("Castellano")'); await p.waitForSelector('.fo-es:has-text("Texto impreso de prueba")', { timeout: 4000 }); await shot('04g1-castellano');
      await p.click('.idioma button:has-text("Oracle")');
      await p.waitForSelector('.rul li:has-text("Ruling de prueba")', { timeout: 4000 }); await shot('04g-ficha');
      await p.evaluate(() => document.querySelector('.ficha .mazm').scrollIntoView()); await shot('04h-mazmorra');
      await p.goBack(); await p.waitForSelector('.ficha', { state: 'detached', timeout: 3000 });
      if (!(await p.evaluate(() => location.hash)).startsWith('#pool')) throw new Error('atrás no debería salir del Cubo');
      await p.fill('input[aria-label="Buscar carta"]', 'fable of the mirror'); await p.waitForTimeout(300);
      const n = await p.$$('.mgrid .mcard'); if (n.length) { await n[0].click(); await p.click('.ficha button.girar'); await p.waitForFunction(() => { const i = document.querySelector('.ficha-img.atras'); return i && i.complete && i.src.includes('/back/'); }, null, { timeout: 8000 }); await shot('04i-dorso'); await p.click('.ficha-h .cerrar'); }
      await p.fill('input[aria-label="Buscar carta"]', ''); await p.click('.tabs a[href="#cubo"]');
    });
    let badPin = false;
    const signAll = async () => {
      let b;
      while ((b = await p.$('.sgb button:has-text("Firmo")'))) { await b.click(); await p.waitForTimeout(150); }
      while ((b = await p.$('.sgb button:has-text("con su PIN")'))) {
        await b.click(); await p.fill('.pinrow input', badPin ? '5555' : '9999'); await p.click('.pinrow button[type=submit]'); await p.waitForTimeout(250);
        if (!badPin) { if (!(await p.isVisible('.pinrow'))) throw new Error('un PIN incorrecto no debería firmar'); badPin = true; await shot('08b-firma'); await p.fill('.pinrow input', '5555'); await p.click('.pinrow button[type=submit]'); await p.waitForTimeout(250); }
      }
    };
    const scoreRound = async pick => { let btns; while ((btns = await p.$$('.scores button')).length) { await btns[pick(btns.length)].click(); await p.waitForTimeout(100); } await signAll(); };
    // READY: Taladro toca su panel; a Chori lo marca con su PIN y al resto sin PIN (Taladro es mod). El último arranca el torneo.
    const todosListos = async (pinDe = {}) => {
      await p.waitForSelector('.mesa8 .pl.invita'); await p.locator('.mesa8').screenshot({ path: path.join(OUT, '05b-imready.png') }).catch(() => {});
      await p.click('.mesa8 button.pl[aria-label="Marcar que estoy listo"]'); await p.waitForTimeout(250);
      if (await p.$('.mesa8 .pl.invita')) throw new Error('ya listo: la invitación debería irse');
      let b, i = 0;
      while ((b = await p.$('.mesa8 button.pl[aria-label^="Marcar listo a "]')) && i++ < 20) {
        const who = (await b.getAttribute('aria-label')).replace('Marcar listo a ', '').replace(' con su PIN', '');
        await b.click(); await p.waitForSelector('.mesa8 .pinrow');
        if (pinDe[who]) { await p.fill('#pin-listo', pinDe[who]); await p.click('.mesa8 .pinrow button[type=submit]'); }
        else await p.click('.mesa8 .pinrow button:has-text("Marcarlo sin PIN")');
        await p.waitForTimeout(250);
        if (i === 3) await p.locator('.mesa8').screenshot({ path: path.join(OUT, '05a-ready.png') }).catch(() => {});
      }
    };
    const playDraft = async pick => {
      await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(800); await closeOverlay();
      for (let r = 1; r <= 3; r++) {
        await scoreRound(pick);
        const nx = await p.$('button:has-text("Sortear ronda")'); if (nx) { await nx.click(); await p.waitForTimeout(500); await closeOverlay(); }
      }
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(400);
    };
    await step('cartel-avisos', async () => {
      if (process.env.TEMA) return; // con un tema en prueba, en su lugar va la franja "Probando"
      // Sin avisos en este celu: aparece el cartel; la ✕ lo calla hasta la próxima vez que se abra. El resto, en tests/avisos.cjs.
      // Se parte de una pantalla sin cartel, ya dibujada: si no, a veces el cartel se armaba antes de borrar la marca.
      await p.click('.tabs a[href="#pool"]'); await p.waitForFunction(() => document.querySelector('.app').dataset.sec === 'cubo'); await p.waitForTimeout(200);
      // El Chromium de prueba trae los avisos bloqueados: simulamos un celu que todavía no contestó.
      await p.evaluate(() => { Object.defineProperty(Notification, 'permission', { get: () => 'default', configurable: true }); localStorage.removeItem('cubo-avisos-apagados'); });
      await p.click('.tabs a[href="#torneo"]'); await p.click('.tabs a[href="#cubo"]');
      await p.waitForSelector('.pideav:has-text("Te faltan los avisos")', { timeout: 10000 }); await p.waitForTimeout(500); await shot('04j-cartel-avisos');
      await p.click('.pideav button[aria-label="Cerrar"]'); await p.waitForSelector('.pideav', { state: 'detached' });
      await p.click('.tabs a[href="#torneo"]'); await p.waitForTimeout(300);
      if (await p.$('.pideav')) throw new Error('la ✕ debería callarlo');
      await p.evaluate(() => localStorage.setItem('cubo-avisos-apagados', '1')); await p.click('.tabs a[href="#cubo"]');
    });
    await step('draft1', async () => {
      await p.evaluate(() => { const db = window.__fakeDb(); const m = db.t.members.find(x => x.nick === 'Chori'); const u = { id: crypto.randomUUID(), email: 'chori@miembros.cubo.example.com', pin: '5555' }; db.users.push(u); m.user_id = u.id; m.status = 'active'; localStorage.setItem(window.__fakeKey, JSON.stringify(db)); });
      await p.reload(); await p.waitForSelector('.tabs');
      await p.click('.tabs a[href="#torneo"]'); await p.waitForTimeout(250);
      if (await p.locator('button:has-text("Sortear y arrancar")').count()) throw new Error('el Draft 1 ahora arranca con todos READY, sin botón');
      await todosListos({ Chori: '5555' });
      await p.waitForFunction(() => window.__fakeDb().t.drafts.length === 1, null, { timeout: 5000 }); await p.waitForTimeout(1200); await shot('05-vs'); await closeOverlay(); await shot('06-torneo');
      if ((await p.locator('.tabs a').count()) !== 3) throw new Error('la barra debería tener 3 pestañas');
      await shot('06a-mi-partida'); await p.click('.mymatch'); await p.waitForTimeout(400);
      if (!(await p.getAttribute('.tabs a[href="#torneo"]', 'class')).includes('on')) throw new Error('en la partida debería quedar marcado Torneo');
      if (await p.locator('.pside.top').count()) throw new Error('por defecto no debería estar dado vuelta');
      for (let i = 0; i < 3; i++) await p.click('.pside:not(.opp) .lb >> nth=0');
      await p.click('.pside:not(.opp) .pb >> nth=1');
      await p.click('.pside.opp .lb >> nth=0');
      await p.waitForFunction(() => /Vos: .*-1/.test(document.querySelector('.syncrow .ev')?.textContent || ''), null, { timeout: 4000 });
      if (!/EN VIVO/.test(await p.textContent('.syncrow .dot'))) throw new Error('falta EN VIVO');
      await shot('06b-celu');
      // Sin señal: los toques se ven igual, quedan "por mandar" y se mandan solos al volver.
      const lifeOf = () => p.evaluate(() => { const db = JSON.parse(localStorage.getItem('fake-db')); const m = db.t.matches.find(x => x.live && (x.live.la ?? 20) + (x.live.lb ?? 20) < 40); return m ? m.live.la + m.live.lb : null; });
      await p.waitForFunction(() => (localStorage.getItem('cubo-outbox') || '{}') === '{}', null, { timeout: 5000 });
      const before = await lifeOf();
      await p.evaluate(() => { window.__offline = true; });
      for (let i = 0; i < 5; i++) await p.click('.pside:not(.opp) .lb >> nth=0');
      await p.waitForSelector('.syncrow .dot:has-text("POR MANDAR")', { timeout: 3000 });
      if ((await lifeOf()) !== before) throw new Error('sin señal no debería llegar al servidor');
      await p.evaluate(() => { window.__offline = false; dispatchEvent(new Event('online')); });
      await p.waitForFunction(b => { const db = JSON.parse(localStorage.getItem('fake-db')); const m = db.t.matches.find(x => x.live && (x.live.la ?? 20) + (x.live.lb ?? 20) < 40); return m && m.live.la + m.live.lb === b - 5; }, before, { timeout: 5000 });
      await p.click('.ctl button[aria-label^="Cambiar a un celu"]'); await p.waitForSelector('.pside.top'); await shot('06c-mesa');
      await p.click('.ctl button[aria-label^="Cambiar a cada uno"]'); await p.waitForSelector('.pside.opp');
      await p.click('.ctl button[aria-label="Tirar d20"]'); await p.waitForSelector('.roll3d.done', { timeout: 6000 }); await shot('07-dado');
      await p.click('.rbar button[aria-label="Cerrar"]'); await p.waitForTimeout(300); await shot('08-partida');
      await p.click('.syncrow button[aria-label="Buscar una carta y sus reglas"]'); await p.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Buscar carta', null, { timeout: 3000 });
      await p.goBack(); await p.waitForSelector('.ctl', { timeout: 3000 });
      await p.click('.tabs a[href="#torneo"]'); await p.waitForTimeout(250);
      for (let r = 1; r <= 3; r++) {
        await scoreRound(() => 0);
        const nx = await p.$('button:has-text("Sortear ronda")'); if (nx) { await nx.click(); await p.waitForTimeout(500); await closeOverlay(); }
      }
      await shot('09-standings');
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(400);
    });
    await step('draft2', async () => {
      // Eliminación directa con 8: tras la ronda 1 quedan 4; se baja uno => 3 en carrera, sobra uno y baja un voluntario.
      await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(800); await closeOverlay();
      await scoreRound(() => 0);
      await p.evaluate(() => { const db = window.__fakeDb(); const d = db.t.drafts.find(x => x.status === 'playing'); const me = db.t.members.find(x => x.nick === 'Taladro').id;
        const out = new Set(db.t.matches.filter(m => m.draft_id === d.id && m.p2 && m.g1 != null).map(m => m.g1 > m.g2 ? m.p2 : m.p1));
        const quit = d.seats.find(id => !out.has(id) && id !== me); d.dropped = [quit]; localStorage.setItem(window.__fakeKey, JSON.stringify(db)); });
      await p.reload(); await p.click('.tabs a[href="#torneo"]'); await p.waitForSelector('text=qué eliminado se ofrece', { timeout: 4000 });
      if (!/3\)/.test(await p.textContent('h3.sec:has-text("En carrera")'))) throw new Error('deberían quedar 3 en carrera');
      await shot('09b-voluntario');
      await p.click('.card .chips button >> nth=0'); await p.click('button:has-text("Sortear ronda 2")'); await p.waitForTimeout(500); await closeOverlay();
      if (!(await p.locator('.mtag:has-text("Bajar ganador")').count())) throw new Error('falta la partida de bajar ganador');
      if (await p.locator('.scores button:text-is("1-1")').count()) throw new Error('en eliminación directa no hay empate');
      for (let r = 2; r <= 3; r++) {
        await scoreRound(() => 0);
        const nx = await p.$('button:has-text("Sortear ronda")'); if (nx) { await nx.click(); await p.waitForTimeout(500); await closeOverlay(); }
      }
      await shot('09c-elim');
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(400);
    });
    await step('final', async () => {
      await shot('10-drafts');
      const fin = await p.$('button:has-text("Jugar la final")');
      if (fin) { await fin.click(); await p.waitForTimeout(500); await closeOverlay(); await p.click('.scores button >> nth=1'); await p.waitForTimeout(250); }
      await signAll();
      if (await p.isVisible('button:has-text("Cerrar cubo")')) throw new Error('sin foto del admin no debería poder cerrar');
      await p.setInputFiles('input[id^="ph-admin-"]', { name: 'admin.png', mimeType: 'image/png', buffer: PNG }); await p.waitForSelector('.adminok img', { timeout: 5000 });
      await p.click('button:has-text("Cerrar cubo")'); await p.waitForTimeout(1200); await shot('11-win');
      await closeOverlay(); await p.click('.barico a[aria-label="Copa anual"]'); await p.waitForTimeout(300); await shot('12-copa');
      if (!(await p.locator('.pgrid .ph.admin').count())) throw new Error('la Copa debería mostrar la foto del admin');
      // Diciembre: la Copa avisa que cierra sola y se vota el nombre de la edición siguiente.
      if (new Date(await p.evaluate(() => Date.now())).getMonth() === 11) {
        await p.waitForSelector('details.how:has-text("Cierra sola")', { timeout: 3000 });
        if (await p.locator('button:has-text("Cerrar Copa"), button:has-text("Tirar el dado")').count()) throw new Error('la Copa ya no se cierra a mano');
        await p.click('.desp-b[aria-label="Año"]'); await p.waitForSelector('.desp-l'); await shot('12x-anio'); await p.click('.desp-l button:has(b:text-is("2027"))');
        await p.fill('input[aria-label="Nombre propuesto"]', 'testcup'); await p.click('button:text-is("Proponer")');
        await p.waitForSelector('.vrow:has-text("TESTCUP")', { timeout: 3000 }); await p.click('.vrow button:has-text("Sí")');
        await p.waitForSelector('.vrow small:has-text("1/")', { timeout: 3000 }); await shot('12e-nombre');
        await elegir('Año', '2026');
      }
      // Al pasar a enero la Copa del año anterior queda cerrada sola, con su campeón.
      { const yy = new Date(await p.evaluate(() => Date.now())).getFullYear();
        if (yy >= 2027) { await elegir('Año', '2026'); await p.waitForSelector('.hero.champ', { timeout: 3000 }); await shot('12d-campeon'); await elegir('Año', String(yy)); } }
      // Liga eterna: antes de 2027 avisa cuándo arranca; desde 2027 muestra el ranking.
      await p.click('.cuptabs button:has-text("Histórico")'); await p.waitForSelector('.campeones .ca', { timeout: 3000 });
      if (!(await p.locator('.htab .hr').count() > 1)) throw new Error('histórico sin tabla');
      await shot('12g-historico');
      await p.click('.cuptabs button:has-text("Liga")'); await p.waitForTimeout(200);
      const y0 = new Date(await p.evaluate(() => Date.now())).getFullYear();
      if (y0 < 2027 ? !(await p.locator('text=Arranca el 1/1/2027').count()) : (await p.locator('.liga .st').count()) < 4) throw new Error('liga eterna mal');
      await shot('12f-liga'); await p.click('.cuptabs button:has-text("Copa")');
      await p.click('.pgrid .ph.admin'); await p.waitForSelector('.hero img.hph'); await shot('12b-registro');
      await p.click('a.crown:has-text("Registro")'); await p.waitForSelector('.hrow', { timeout: 3000 }); await shot('12c-lista');
      await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300); await shot('13-gente');
      await p.click('.barico a[aria-label="Ajustes"]'); await p.waitForTimeout(300);
      // Avisos: se elige qué avisa y el horario de silencio (activar el celu no se puede probar sin navegador real).
      await p.waitForSelector('.avisos'); await p.click('.avdet summary'); await p.click('.avisos label.sw:has-text("Nombre de la Copa") input');
      await p.click('.desp-b[aria-label="Silencio desde"]'); await p.waitForSelector('.desp-l'); await shot('13x-silencio'); await p.click('.desp-l button:has(b:text-is("23:00"))'); await p.waitForTimeout(300);
      { const pr = await p.evaluate(() => window.__fakeDb().t.aviso_prefs?.[0]); if (!pr || !pr.off.includes('copa') || pr.quiet_from !== 23) throw new Error('no se guardaron las preferencias de avisos: ' + JSON.stringify(pr)); }
      await p.locator('.avisos').scrollIntoViewIfNeeded(); await shot('13f-avisos');
      // Alias/CBU: una vez guardado queda fijo, con botón para cambiarlo.
      if (!(await p.locator('.aliasok').count())) { await p.fill('#al', 'un.taladro'); await p.click('form:has(#al) button:text-is("Guardar")'); }
      await p.waitForSelector('.aliasok:has-text("un.taladro")', { timeout: 3000 }); await shot('13e-alias');
      await p.click('.aliasok button:text-is("Cambiar")'); await p.fill('#al', 'otro.taladro'); await p.click('form:has(#al) button:text-is("Guardar")');
      await p.waitForSelector('.aliasok:has-text("otro.taladro")', { timeout: 3000 });
      await p.click('button:text-is("Cambiar avatar")'); await p.waitForTimeout(200);
      for (const l of process.env.TEMA === 'starcraft' ? ['Raza', 'Unidad', 'Color de equipo'] : process.env.TEMA === 'streetfighter' ? ['Personaje', 'Color', 'Fondo'] : process.env.TEMA === 'magic' ? ['Color', 'Criatura'] : ['diablo', 'chuku'].includes(process.env.TEMA) ? ['Bando', 'Personaje'] : process.env.TEMA === 'zodiaco' ? ['Bando', 'Caballero'] : process.env.TEMA === 'pokemon' ? ['Tipo', 'Pokémon', 'Color'] : process.env.TEMA ? ['Pelo', 'Anteojos', 'Vincha'] : ['Tortuga', 'Pose', 'Vincha']) await p.click(`button[aria-label="${l}: siguiente"]`);
      await p.locator('.avedit').screenshot({ path: path.join(OUT, '13b-editor.png') });
      await p.click('button:text-is("Guardar cubero")'); await p.waitForTimeout(300);
      await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300);
      await p.click('.gh >> nth=0'); await p.waitForTimeout(200); await shot('13c-fantasmas');
      const kicked = await p.evaluate(async () => { const db = window.__fakeDb(); const m = db.t.members.find(x => x.nick === 'Raka'); m.user_id = 'intruso'; m.status = 'active'; localStorage.setItem(window.__fakeKey, JSON.stringify(db)); return m.id; });
      await p.reload(); await p.waitForSelector('.tabs');
      await p.click('.tabs a[href="#cubo"]'); await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300);
      await p.click('.st:has-text("Raka") .kick'); await p.click('button:text-is("Sí, echarlo")'); await p.waitForTimeout(400); await shot('13d-echado');
      const after = await p.evaluate(id => window.__fakeDb().t.members.find(x => x.id === id), kicked);
      if (after.user_id || after.status !== 'ghost') throw new Error('kick no liberó el apodo');
      await p.click('.tabs a[href="#cubo"]'); await p.waitForTimeout(300); await shot('14-sin-cubo');
      // Cubo de prueba: arranca con 2, se deshace el arranque y se borra entero.
      await p.click('.start.attract'); await p.click('.opc summary'); await p.check('.chk input'); await p.click('button:has-text("Crear cubo de prueba")'); await p.waitForTimeout(400);
      if (!(await p.textContent('.bar')).includes('Prueba')) throw new Error('el cubo de prueba no se distingue');
      await p.click('.org button:has-text("Sumar")'); await p.click('.vent .chips button:text-is("Manu")'); await p.click('button:text-is("Anotar")'); await p.waitForTimeout(200);
      await p.click('.tabs a[href="#torneo"]'); await todosListos(); await p.waitForTimeout(700); await closeOverlay();
      await p.click('.bar a.estado:has-text("En juego")'); await p.waitForSelector('h3:text-is("La partida")'); await shot('14a-ajustes');
      await p.click('button:text-is("Deshacer el arranque")'); await p.click('button:has-text("Sí, deshacer el arranque")'); await p.waitForTimeout(500);
      const left = await p.evaluate(() => { const db = window.__fakeDb(); const c = db.t.cubos.find(x => x.is_test); return { st: c.status, d: db.t.drafts.filter(x => x.cubo_id === c.id).length }; });
      if (left.st !== 'open' || left.d) throw new Error('deshacer arranque no limpió: ' + JSON.stringify(left));
      if (!await p.evaluate(() => location.hash === '#cubo')) throw new Error('deshacer el arranque no vuelve al cubo');
      await p.click('.barico a[aria-label="Ajustes"]'); await p.click('.seg2 button:has-text("Este cubo")');
      await p.click('button:has-text("Borrar cubo de prueba")'); await p.click('button:has-text("Sí, borrar cubo de prueba")'); await p.waitForTimeout(500);
      if (await p.evaluate(() => window.__fakeDb().t.cubos.some(x => x.is_test))) throw new Error('no se borró el cubo de prueba');
      await shot('14b-prueba-borrada');
      // Inicio sin cubo: PUSH START y tabla de puntajes; la partida libre vive solo en la pestaña Partida.
      await p.click('.tabs a[href="#cubo"]'); await p.waitForSelector('.start.attract'); await p.waitForSelector('.hiscore');
      if (await p.locator('.body :text("partida libre")').count()) throw new Error('en el inicio no debería estar la partida libre');
      await shot('14c-attract');
      // Alguien espera aprobación: aviso en el inicio. Un cubo de prueba de hace 2 días no cuenta como cubo en curso.
      await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fake-db')); d.t.members.push({ id: crypto.randomUUID(), nick: 'Nuevito', status: 'pending', user_id: crypto.randomUUID() });
        d.t.cubos.push({ id: crypto.randomUUID(), title: 'olvidado', status: 'open', is_test: true, created_at: new Date(Date.now() - 2 * 864e5).toISOString() }); localStorage.setItem('fake-db', JSON.stringify(d)); });
      await p.reload(); await p.waitForSelector('.pendnote:has-text("Nuevito")', { timeout: 4000 }); await p.waitForSelector('.start.attract');
      await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fake-db')); d.t.members = d.t.members.filter(m => m.nick !== 'Nuevito'); d.t.cubos = d.t.cubos.filter(c => c.title !== 'olvidado'); localStorage.setItem('fake-db', JSON.stringify(d)); });
      await p.reload(); await p.waitForSelector('.start.attract');
      // Partida libre: elegís rival y jugás. Sin etiquetas ni registro; al terminar se borra.
      await p.click('.tabs a[href="#torneo"]'); await p.waitForSelector('.tools .dice, .tools button', { timeout: 3000 });
      if (await p.locator('text=Revancha').count() || await p.locator('text=Proponer cubo').count()) throw new Error('sobran Revancha o Proponer cubo en Partida');
      await shot('14d-partida');
      await p.click('.free button:text-is("▶ Jugar")'); await p.waitForSelector('.toast:has-text("contra quién")', { timeout: 2000 });
      const p2 = await ctx.newPage(); await p2.goto('http://localhost:8765/#torneo'); await p2.waitForSelector('.tabs'); await p2.waitForTimeout(300); // otro celu
      await p.click('button[aria-label="Jugador 2"]'); await shot('14z-contra'); await p.click('.desp-l button:has(b:text-is("Manu"))'); await p.click('.free button:text-is("▶ Jugar")');
      await p.waitForTimeout(700); await closeOverlay();
      await p.waitForSelector('.pside', { timeout: 4000 }); await p.click('.pside:not(.opp) .lb >> nth=0'); await p.waitForTimeout(300); await shot('15a-libre');
      // El otro celu la ve por el canal en vivo (sin pasar por la base) con la vida ya restada.
      await p2.waitForSelector('.frow a', { timeout: 3000 }); await p2.click('.frow a'); await p2.waitForSelector('.pside');
      if (!(await p2.locator('.pside .n:text-is("19")').count())) throw new Error('el otro celu no recibió el cambio de vida');
      await p2.click('.pside .lb >> nth=0'); await p.waitForTimeout(400);
      const tot = async q => (await q.locator('.pside .n').allTextContents()).reduce((t, x) => t + parseInt(x), 0);
      if (await tot(p) !== 38 || await tot(p2) !== 38) throw new Error('los dos celus deberían sumar 38 de vida');
      await p2.close();
      await p.click('.tabs a[href="#torneo"]'); await p.waitForSelector('.frow'); if (!(await p.locator('.mymatch').count())) throw new Error('la partida libre no aparece como tu partida');
      await p.click('.frow a'); await p.waitForSelector('.pside', { timeout: 4000 });
      p.once('dialog', d => d.accept()); await p.click('button[aria-label="Terminar partida"]');
      await p.waitForSelector('.toast:has-text("Partida terminada")', { timeout: 3000 }); await p.waitForTimeout(300);
      if (await p.locator('.frow').count() || await p.evaluate(() => window.__fakeDb().t.matches.some(m => m.is_free))) throw new Error('la libre terminada debería borrarse');
      // Deuda de un cubo viejo: queda en "Deudas de cubos anteriores" hasta marcarla pagada.
      await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('fake-db')); const t = d.t, id = n => t.members.find(m => m.nick === n).id, cid = crypto.randomUUID();
        t.cubos.push({ id: cid, title: 'viejo', status: 'closed', day: '2026-03-14', winner_id: id('Raka'), players: 3, category: 'cupanchito', is_test: false, created_at: '2026-03-01T00:00:00Z', closed_at: '2026-03-14T23:00:00Z' });
        ['Taladro', 'Raka', 'Manu'].forEach((n, i) => t.signups.push({ cubo_id: cid, member_id: id(n), created_at: '2026-03-0' + (i + 1) + 'T00:00:00Z' }));
        t.expenses.push({ id: crypto.randomUUID(), cubo_id: cid, concept: 'carne', amount: 30000, payer_id: id('Raka'), split: null, created_at: '2026-03-14T20:00:00Z' });
        localStorage.setItem('fake-db', JSON.stringify(d)); });
      await p.reload(); await p.click('.tabs a[href="#cubo"]'); await p.waitForSelector('.olddebts[open]', { timeout: 3000 });
      if ((await p.locator('.olddebts .xf:has-text("14/3")').count()) !== 2) throw new Error('deberían verse 2 deudas viejas');
      await shot('15b-deudas-viejas');
      await p.click('.olddebts .xf.me:has-text("14/3") .xpay'); await p.click('.olddebts button:text-is("Sí, pagado")'); await p.waitForTimeout(300);
      if ((await p.locator('.olddebts .xf:has-text("14/3")').count()) !== 1) throw new Error('la deuda vieja pagada no se fue');
      // Versión nueva: el cartel sale solo si el número publicado es más alto (ni con otra firma, ni con una más vieja, ni con un error).
      const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8')).version, [v1, v2, v3] = V.split('.').map(Number);
      const publicada = async r => { await p.unroute('**/version.json'); await p.route('**/version.json', x => x.fulfill({ contentType: 'application/json', ...r })); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(350); return p.$('.newver'); };
      const con = version => ({ body: JSON.stringify({ version, trae: 'cartelitos sin cortes' }) });
      if (await p.$('.newver')) throw new Error('cartel de versión nueva sin que haya una');
      for (const [caso, r] of [['otra firma', { ...con(V), headers: { etag: '"otra"' } }], ['una más vieja', con('0.8.99')], ['un error del servidor', { status: 404, body: 'x' }], ['una página que no es', { body: '<html>' }]])
        if (await publicada(r)) throw new Error('cartel de versión nueva con ' + caso);
      for (const n of [`${v1}.${v2}.${v3 + 1}`, `${v1}.${v2}.${v3 + 10}`, `${v1}.${v2 + 1}.0`, `${v1 + 1}.0.0`]) if (!await publicada(con(n))) throw new Error('faltó el cartel de la ' + n);
      if (!(await p.textContent('.newver')).includes(`Versión ${v1 + 1}.0.0: cartelitos sin cortes`)) throw new Error('cartel: ' + await p.textContent('.newver'));
      await p.waitForSelector('.toast', { state: 'detached', timeout: 5000 }); await shot('15c-version-nueva'); if (await publicada(con(V))) throw new Error('el cartel quedó pegado'); await p.unroute('**/version.json');
      await p.goto('http://localhost:8765/#ajustes'); await p.waitForSelector(`.vers:has-text("Versión ${V}")`); await p.locator('.vers').scrollIntoViewIfNeeded(); await shot('15d-ajustes-version');
      await p.setViewportSize({ width: 1280, height: 800 }); await p.goto('http://localhost:8765/#historial'); await p.waitForTimeout(500); await shot('15-desktop');
    });
    await step('tema-ia', async () => {
      if (process.env.TEMA) return;
      // Crear tema con tu IA: copiar el pedido, pegar la ficha, subir una imagen, probar, usar para el grupo y apagarlo con ?sintema.
      await p.setViewportSize({ width: 390, height: 844 });
      await p.goto('http://localhost:8765/#ajustes'); await p.waitForSelector('.seg3');
      if (await p.$('a[href="#ajustes/tema"]')) throw new Error('el link a Crear tema con tu IA tendría que estar escondido');
      await p.goto('http://localhost:8765/#ajustes/tema'); await p.waitForSelector('#tidea');
      await p.fill('#tidea', '');
      await p.click('button:text-is("Copiar el pedido")');
      await p.waitForSelector('.toast:has-text("Escribí primero qué tema querés")'); await shot('16a-tema-sin-idea');
      if (await p.evaluate(() => window.__copiado)) throw new Error('copió el pedido sin idea');
      await p.fill('#tidea', 'StarCraft, una raza por pestaña');
      await p.evaluate(() => { navigator.clipboard.writeText = async t => { window.__copiado = t; }; });
      await p.click('button:text-is("Copiar el pedido")');
      await p.waitForFunction(() => window.__copiado?.includes('una raza por pestaña') && window.__copiado.includes('Catálogo de piezas'), null, { timeout: 4000 });
      await p.fill('#tficha', '{"nombre":"x","oscuro":{"fondo":"rojo"}}'); await p.waitForSelector('.temaest .bad');
      const { EJEMPLOS } = await import(path.join(ROOT, 'js/temas-ejemplos.js'));
      await p.fill('#tficha', '```json\n' + JSON.stringify({ ...EJEMPLOS.starcraft, imagenes: { ...EJEMPLOS.starcraft.imagenes, extra: 'subir' } }) + '\n```');
      await p.waitForSelector('.temaest .ok'); await p.waitForSelector('.timg .falta'); await shot('16-tema-ia');
      await p.setInputFiles('#ti-extra', { name: 'x.png', mimeType: 'image/png', buffer: PNG });
      await p.waitForFunction(() => !document.querySelector('#tficha').value.includes('"subir"'), null, { timeout: 4000 });
      await p.click('button:text-is("Probar en este aparato")'); await p.waitForSelector('.app[data-tema="ia"] .probando');
      if (!(await p.textContent('.tabs')).includes('Zerg')) throw new Error('la prueba del tema no cambió las pestañas');
      if (await p.evaluate(() => window.__fakeDb().t.settings.some(x => x.key === 'tema_ia'))) throw new Error('probar no tiene que tocar la base');
      await shot('16b-probando');
      await p.click('.probando button:text-is("Quitar")'); await p.waitForSelector('.app:not([data-tema])');
      await p.goto('http://localhost:8765/#ajustes/tema'); await p.waitForSelector('.temaest .ok');
      await p.click('button:text-is("Usar para todo el grupo")'); await p.click('button:text-is("Sí, usar para todo el grupo")');
      await p.waitForSelector('.app[data-tema="ia"]', { timeout: 4000 });
      if (await p.evaluate(() => window.__fakeDb().t.settings.find(x => x.key === 'theme').value) !== 'ia') throw new Error('no quedó el tema del grupo');
      await p.goto('http://localhost:8765/#ajustes'); await p.waitForSelector('.seg3 button[aria-pressed=true]:has-text("StarCraft")'); await shot('16c-tema-grupo');
      await p.goto('http://localhost:8765/?sintema#cubo'); await p.waitForSelector('.tabs'); await p.waitForTimeout(300);
      if (await p.$('.app[data-tema]')) throw new Error('?sintema no apagó el tema');
      await p.goto('http://localhost:8765/#ajustes/tema'); await p.click('button:text-is("Volver el grupo a Arcade")'); await p.waitForSelector('.app:not([data-tema])', { timeout: 4000 });
    });
    await step('tema-listo', async () => {
      if (process.env.TEMA) return;
      // StarCraft viene con la app: se elige en Ajustes, sin pegar nada, y se vuelve a Arcade igual.
      await p.goto('http://localhost:8765/#ajustes'); await p.click('.temas button:has-text("StarCraft")');
      await p.waitForSelector('.app[data-tema="ia"][data-skin="torneo"]', { timeout: 4000 });
      if (await p.evaluate(() => window.__fakeDb().t.settings.find(x => x.key === 'theme').value) !== 'arcade') throw new Error('elegir el propio no tiene que cambiar el del grupo');
      await p.click('button:text-is("Poner StarCraft para todos")'); await p.waitForSelector('.temas button[aria-pressed=true]:has-text("el del grupo")');
      if (await p.evaluate(() => window.__fakeDb().t.settings.find(x => x.key === 'theme').value) !== 'starcraft') throw new Error('no quedó StarCraft para el grupo');
      await shot('16d-tema-listo');
      await p.click('.tabs a[href="#torneo"]'); await p.waitForSelector('.app[data-sec="partida"]'); await p.waitForTimeout(400); await shot('16e-starcraft-partida');
      await p.goto('http://localhost:8765/#ajustes'); await p.click('.temas button:has-text("Arcade")'); await p.waitForSelector('.app[data-skin="arcade"]:not([data-tema])', { timeout: 4000 }); await p.click('button:text-is("Poner Arcade para todos")'); await p.waitForSelector('.temas button[aria-pressed=true]:has-text("el del grupo")');
    });
  } catch {}
  console.log(errs.length ? errs.join('\n') : 'ok'); if (errs.length) process.exitCode = 1;
  await b.close();
})();
