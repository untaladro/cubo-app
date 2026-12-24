// Cada uno elige su tema: dos personas a la vez, Taladro (mod) y Chori (no es mod).
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/tema-propio.cjs [carpeta de capturas]   (ESCALA=2, MODO=light)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2]; if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' }), ok = (x, m) => { if (!x) throw new Error(m); };
(async () => {
  const b = await chromium.launch(), errs = []; let paso = '';
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1, serviceWorkers: 'block' });
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); localStorage.setItem('fake-dos', '1'); if (m) localStorage.setItem('cubo-mode', m); }, process.env.MODO || '');
  // Cada celu tiene su propia memoria: acá comparten la base, pero no el tema elegido.
  const celu = async nick => { const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(nick + ': ' + e.message));
    if (nick) await p.addInitScript(n => { window.__yo = n; const P = Storage.prototype, k = x => x === 'cubo-tema-propio' ? n + ':' + x : x; for (const f of ['getItem', 'setItem', 'removeItem']) { const o = P[f]; P[f] = function (x, ...r) { return o.call(this, k(x), ...r); }; } }, nick);
    return p; };
  const abrir = async p => { await p.goto('http://localhost:8765/#ajustes'); await p.waitForSelector('.temas'); await p.waitForTimeout(250); };
  const NOM = { arcade: 'Arcade', starcraft: 'StarCraft', streetfighter: 'Street Fighter', dbz: 'Dragon Ball Z' };
  const elegir = (p, t) => p.click(`.temas button:has-text("${NOM[t]}")`);
  // Qué se ve de verdad (los colores del tema) y qué marca Ajustes.
  const COLOR = {}, ve = p => p.evaluate(() => { const e = document.querySelector('.app'); return (e.dataset.tema || '') + getComputedStyle(e).getPropertyValue('--bg') + getComputedStyle(e).getPropertyValue('--gold') + getComputedStyle(e).getPropertyValue('--accent'); });
  const puesto = async (p, t, m) => { await p.waitForFunction(n => document.querySelector('.temas button[aria-pressed=true]')?.textContent.startsWith(n), NOM[t]).catch(() => { throw new Error(m + ': no quedó ' + NOM[t]); }); await p.waitForTimeout(120); const c = await ve(p); COLOR[t] ||= c; ok(COLOR[t] === c, `${m}: Ajustes dice ${NOM[t]} pero se ve otro`); };
  const grupo = p => p.evaluate(() => JSON.parse(localStorage.getItem('fake-db')).t.settings.find(x => x.key === 'theme').value);
  const shot = async (p, n) => { if (!OUT) return; await p.locator('.temas').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  try {
    paso = 'entrar los dos'; const x = await celu(''); await x.goto('http://localhost:8765/'); await x.waitForSelector('.pl'); await x.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await x.click(`.pad button:text-is("${d}")`); await x.waitForTimeout(150); } await x.waitForSelector('.tabs');
    await x.evaluate(() => { const d = JSON.parse(localStorage.getItem('fake-db')), m = d.t.members.find(z => z.nick === 'Chori'); m.user_id = 'u-chori'; m.status = 'active'; d.t.settings.find(z => z.key === 'theme').value = 'starcraft'; localStorage.setItem('fake-db', JSON.stringify(d)); }); await x.close();
    const mod = await celu('Taladro'), otro = await celu('Chori'); await abrir(mod); await abrir(otro);
    ok((await otro.textContent('.bar')).includes('Chori') && (await mod.textContent('.bar')).includes('Taladro'), 'son dos personas'); await puesto(mod, 'starcraft', 'el mod'); await puesto(otro, 'starcraft', 'el otro');
    paso = 'el que no es mod cambia el suyo y nada más'; await elegir(otro, 'streetfighter'); await puesto(otro, 'streetfighter', 'el otro'); await mod.waitForTimeout(300); await puesto(mod, 'starcraft', 'el mod'); ok(await grupo(mod) === 'starcraft', 'el del grupo no cambió');
    ok(!await otro.locator('button:has-text("para todos")').count(), 'no puede ponerlo para todos'); await shot(otro, '1-cada-uno');
    await abrir(otro); await puesto(otro, 'streetfighter', 'al volver a abrir'); await otro.evaluate(() => { location.hash = 'cubo'; }); await otro.waitForTimeout(200); ok(await ve(otro) === COLOR.streetfighter, 'en todas las pantallas'); await abrir(otro);
    paso = 'volver al del grupo'; await elegir(otro, 'starcraft'); await puesto(otro, 'starcraft', 'el otro'); ok(!await otro.evaluate(() => localStorage.getItem('cubo-tema-propio')), 'sigue al grupo');
    paso = 'el mod prueba uno sin cambiárselo a nadie'; await elegir(otro, 'streetfighter'); await elegir(mod, 'dbz'); await puesto(mod, 'dbz', 'el mod'); ok(await grupo(mod) === 'starcraft', 'todavía no es de todos'); await shot(mod, '2-mod');
    paso = 'el mod lo pone para todos'; await mod.click('button:text-is("Poner Dragon Ball Z para todos")'); await puesto(otro, 'dbz', 'le cambia al que había elegido otro'); await puesto(mod, 'dbz', 'el mod'); ok(await grupo(mod) === 'dbz' && !await mod.locator('button:has-text("para todos")').count(), 'quedó para todos');
    paso = 'el celu apagado mientras el grupo cambia y vuelve'; await elegir(otro, 'arcade'); await puesto(otro, 'arcade', 'el otro'); await otro.goto('http://localhost:8765/version.json');
    await elegir(mod, 'starcraft'); await mod.click('button:text-is("Poner StarCraft para todos")'); await mod.waitForTimeout(200); await elegir(mod, 'dbz'); await mod.click('button:text-is("Poner Dragon Ball Z para todos")'); await mod.waitForTimeout(200);
    await abrir(otro); await puesto(otro, 'dbz', 'le toca el del grupo');
    paso = '?sintema'; await elegir(otro, 'streetfighter'); await otro.goto('http://localhost:8765/?sintema#ajustes'); await otro.waitForSelector('.temas'); ok(!await otro.locator('.app[data-tema]').count(), 'la salida de emergencia apaga también el propio');
    ok(!errs.length, errs.join(' | ')); console.log('ok · cada uno su tema');
  } catch (e) { console.log(`FALLA en "${paso}": ${e.message.split('\n')[0]} ${errs.join(' | ')}`); process.exitCode = 1; }
  await b.close();
})();
