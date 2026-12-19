// Prueba de punta a punta con el servidor simulado (tests/fake-supabase.js).
// Uso: python3 -m http.server 8765 (en la raíz del repo) y luego: node tests/e2e.cjs [carpeta-capturas]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || '/tmp';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGE ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CON ' + m.text()); });
  await p.route('**/vendor/supabase.js', r => r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'), contentType: 'application/javascript' }));
  await p.route('**/js/config.js', r => r.fulfill({ body: "export const SUPABASE_URL='x';export const SUPABASE_KEY='y';", contentType: 'application/javascript' }));
  await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') });
  const closeOverlay = async () => { const o = await p.$('.overlay'); if (o) await o.click(); await p.waitForTimeout(150); };
  const step = async (name, fn) => { try { await fn(); } catch (e) { errs.push('STEP ' + name + ': ' + e.message.split('\n')[0]); await shot('fail-' + name); throw e; } };

  try {
    await step('login', async () => {
      await p.goto('http://localhost:8765/'); await p.waitForTimeout(800); await shot('01-login');
      await p.click('.pl:has-text("Taladro")');
      for (const d of '12341234') await p.click(`.pad button:text-is("${d}")`);
      await p.waitForSelector('.tabs'); await shot('02-home');
    });
    await step('cubo', async () => {
      await p.click('button:has-text("Proponer cubo")'); await p.fill('#pz', 'Muñequito'); await shot('03-new');
      await p.click('button[type=submit]'); await p.waitForTimeout(400);
      await p.fill('#fan', 'voysinbilletera'); await p.click('button:text-is("Usar")'); await p.waitForTimeout(300);
      for (const n of ['Raka', 'Gashe', 'Chori', 'LR', 'Turro', 'Luggah', 'Manu']) {
        if (!(await p.isVisible('select[aria-label=Jugador]'))) await p.click('summary:has-text("Anotar a alguien")');
        await p.selectOption('select[aria-label=Jugador]', { label: n }); await p.click('button:text-is("Anotar")'); await p.waitForTimeout(120);
      }
      await p.click('button:has-text("+ Proponer sede")'); await p.fill('#vn', 'Casa de Chori');
      await p.selectOption('select[aria-label="Dueño"]', { label: 'Chori' }); await p.click('button:text-is("Proponer")'); await p.waitForTimeout(250);
      await p.click('.seg3 button:text-is("Disponible")'); await p.waitForTimeout(150);
      await p.click('button:has-text("Elegir esta sede")'); await p.waitForTimeout(250); await shot('04-cubo'); await p.locator('.plgrid').screenshot({ path: path.join(OUT, '04b-grilla.png') });
      await p.click('button:has-text("Confirmar cubo")'); await p.waitForTimeout(250);
      if (await p.locator('.plgrid').count()) throw new Error('confirmado: la grilla de inscripción no debería estar');
      await p.click('button:has-text("Cargar lista típica")'); await p.waitForTimeout(200);
      await p.click('.shop li >> nth=0 >> button:has-text("Lo llevo")');
      await p.fill('input[aria-label=Concepto]', 'Carne'); await p.fill('input[aria-label=Monto]', '24.000'); await p.click('button:text-is("Cargar gasto")'); await p.waitForTimeout(250);
      const bal = await p.textContent('.mybal'); if (!/Te deben \$21\.000/.test(bal)) throw new Error('saldo inesperado: ' + bal);
      await p.click('.xpay >> nth=0'); await p.waitForTimeout(200);
      if (!/Te deben \$18\.000/.test(await p.textContent('.mybal'))) throw new Error('el pago no bajó el saldo');
      await shot('04c-dia');
    });
    await step('pool', async () => {
      await p.click('.tabs a:has-text("Pool")'); await p.waitForSelector('.mgrid', { timeout: 8000 });
      await p.click('button:has-text("Mi mazo")'); for (let i = 0; i < 3; i++) await p.click(`.mgrid .mcard >> nth=${i}`);
      await p.click('button[aria-label="Una Montaña más"]'); await p.waitForTimeout(900);
      const d = await p.evaluate(() => window.__fakeDb().t.decks[0]);
      if (!d || d.cards.length !== 3 || d.lands.R !== 1) throw new Error('mazo no guardado: ' + JSON.stringify(d));
      await shot('04d-mazo'); await p.click('.tabs a:has-text("Cubo")');
    });
    const playDraft = async pick => {
      await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(800); await closeOverlay();
      for (let r = 1; r <= 3; r++) {
        let btns; while ((btns = await p.$$('.scores button')).length) { await btns[pick(btns.length)].click(); await p.waitForTimeout(100); }
        const nx = await p.$('button:has-text("Sortear ronda")'); if (nx) { await nx.click(); await p.waitForTimeout(500); await closeOverlay(); }
      }
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(400);
    };
    await step('draft1', async () => {
      await p.click('.tabs a:has-text("Torneo")'); await p.waitForTimeout(250);
      await p.click('button:has-text("Sortear y arrancar")'); await p.waitForTimeout(1200); await shot('05-vs'); await closeOverlay(); await shot('06-torneo');
      if ((await p.locator('.tabs a').count()) !== 3) throw new Error('la barra debería tener 3 pestañas');
      await shot('06a-mi-partida'); await p.click('.mymatch'); await p.waitForTimeout(400);
      if (!(await p.getAttribute('.tabs a:has-text("Torneo")', 'class')).includes('on')) throw new Error('en la partida debería quedar marcado Torneo');
      if (await p.locator('.pside.top').count()) throw new Error('por defecto no debería estar dado vuelta');
      for (let i = 0; i < 3; i++) await p.click('.pside:not(.opp) .lb >> nth=0');
      await p.click('.pside:not(.opp) .pb >> nth=1');
      await p.click('.pside.opp .lb >> nth=0');
      await p.waitForFunction(() => /Vos: .*-1/.test(document.querySelector('.syncrow .ev')?.textContent || ''), null, { timeout: 4000 });
      if (!/EN VIVO/.test(await p.textContent('.syncrow .dot'))) throw new Error('falta EN VIVO');
      await shot('06b-celu');
      await p.click('.ctl button[aria-label^="Cambiar a un celu"]'); await p.waitForSelector('.pside.top'); await shot('06c-mesa');
      await p.click('.ctl button[aria-label^="Cambiar a cada uno"]'); await p.waitForSelector('.pside.opp');
      await p.click('.ctl button[aria-label="Tirar d20"]'); await p.waitForSelector('.roll3d.done', { timeout: 6000 }); await shot('07-dado');
      await p.click('.rbar button[aria-label="Cerrar"]'); await p.waitForTimeout(300); await shot('08-partida');
      await p.click('.tabs a:has-text("Torneo")'); await p.waitForTimeout(250);
      for (let r = 1; r <= 3; r++) {
        let btns; while ((btns = await p.$$('.scores button')).length) { await btns[0].click(); await p.waitForTimeout(100); }
        const nx = await p.$('button:has-text("Sortear ronda")'); if (nx) { await nx.click(); await p.waitForTimeout(500); await closeOverlay(); }
      }
      await shot('09-standings');
      await p.click('button:has-text("Cerrar draft")'); await p.waitForTimeout(400);
    });
    await step('draft2', () => playDraft(n => (n > 5 ? 4 : 0)));
    await step('final', async () => {
      await shot('10-drafts');
      const fin = await p.$('button:has-text("Jugar la final")');
      if (fin) { await fin.click(); await p.waitForTimeout(500); await closeOverlay(); await p.click('.scores button >> nth=1'); await p.waitForTimeout(250); }
      await p.click('button:has-text("Cerrar cubo")'); await p.waitForTimeout(1200); await shot('11-win');
      await closeOverlay(); await p.click('.barico a[aria-label="Copa anual"]'); await p.waitForTimeout(300); await shot('12-copa');
      await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300); await shot('13-gente');
      await p.click('.barico a[aria-label="Ajustes"]'); await p.waitForTimeout(300);
      await p.click('button:text-is("Cambiar avatar")'); await p.waitForTimeout(200);
      for (const l of ['Pelo', 'Anteojos', 'Vincha']) await p.click(`button[aria-label="${l}: siguiente"]`);
      await p.locator('.avedit').screenshot({ path: path.join(OUT, '13b-editor.png') });
      await p.click('button:text-is("Guardar cubero")'); await p.waitForTimeout(300);
      await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300);
      await p.click('.gh >> nth=0'); await p.waitForTimeout(200); await shot('13c-fantasmas');
      const kicked = await p.evaluate(async () => { const db = window.__fakeDb(); const m = db.t.members.find(x => x.nick === 'Raka'); m.user_id = 'intruso'; m.status = 'active'; localStorage.setItem(window.__fakeKey, JSON.stringify(db)); return m.id; });
      await p.reload(); await p.waitForSelector('.tabs');
      await p.click('.tabs a:has-text("Cubo")'); await p.click('.barico a[aria-label^="Gente"]'); await p.waitForTimeout(300);
      await p.click('.st:has-text("Raka") .kick'); await p.click('button:text-is("Sí, echarlo")'); await p.waitForTimeout(400); await shot('13d-echado');
      const after = await p.evaluate(id => window.__fakeDb().t.members.find(x => x.id === id), kicked);
      if (after.user_id || after.status !== 'ghost') throw new Error('kick no liberó el apodo');
      await p.click('.tabs a:has-text("Cubo")'); await p.waitForTimeout(300); await shot('14-sin-cubo');
    });
  } catch {}
  console.log(errs.length ? errs.join('\n') : 'ok');
  await b.close();
})();
