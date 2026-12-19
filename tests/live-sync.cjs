// Prueba contra el Supabase real: dos jugadores nuevos en dos navegadores, aprobación y partida sincronizada.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/live-sync.cjs <carpeta> <setup-cmd>
// <setup-cmd> es un comando que recibe los ids de los dos miembros y arma un cubo con un match entre ellos.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const path = require('path');
const OUT = process.argv[2] || '/tmp';
const SETUP = process.argv[3];
const A = 'ZzPruebaA', B = 'ZzPruebaB';

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const mk = async tag => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(tag + ' PAGE ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errs.push(tag + ' CON ' + m.text()); });
    return p;
  };
  const pa = await mk('A'), pb = await mk('B');
  const shot = (p, n) => p.screenshot({ path: path.join(OUT, n + '.png') });
  const signup = async (p, nick) => {
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.plgrid');
    await p.fill('#nn', nick); await p.click('button:text-is("Soy nuevo")');
    for (const d of '43214321') await p.click(`.pad button[aria-label="${d}"]`);
  };
  try {
    await signup(pa, A); await pa.waitForSelector('.tabs', { timeout: 15000 }); await shot(pa, 'r1-A-home');
    await signup(pb, B); await pb.waitForSelector('text=Esperando aprobación', { timeout: 15000 }); await shot(pb, 'r2-B-pending');
    await pa.click('.tabs a:has-text("Gente")'); await pa.click('button:text-is("Aprobar")');
    await pb.waitForSelector('.tabs', { timeout: 15000 }); await shot(pb, 'r3-B-aprobado');
    execSync(SETUP, { stdio: 'inherit' });
    await pa.waitForTimeout(2500);
    for (const p of [pa, pb]) { await p.waitForSelector('.overlay', { timeout: 8000 }).catch(() => {}); await shot(p, 'vs-' + (p === pa ? 'A' : 'B')); const o = await p.$('.overlay'); if (o) await o.click(); }
    await pa.click('.tabs a:has-text("Partida")'); await pb.click('.tabs a:has-text("Partida")');
    await pa.waitForSelector('.pside', { timeout: 15000 }); await pb.waitForSelector('.pside', { timeout: 15000 });
    for (let i = 0; i < 3; i++) await pa.click('.pside:not(.top) .lb >> nth=0');
    await pa.click('.pside:not(.top) .pb >> nth=1');
    const t0 = Date.now(); let seen = '';
    while (Date.now() - t0 < 10000) { seen = await pb.textContent('.pside.top'); if (seen.includes('17')) break; await pb.waitForTimeout(250); }
    console.log('B ve la vida de A:', seen.includes('17') ? '17 en ' + (Date.now() - t0) + ' ms' : 'NO (' + seen.replace(/\s+/g, ' ').slice(0, 80) + ')');
    await shot(pa, 'r4-A-partida'); await shot(pb, 'r5-B-partida');
  } catch (e) { errs.push('FALLO ' + e.message.split('\n')[0]); await shot(pa, 'rf-A'); await shot(pb, 'rf-B'); }
  console.log(errs.length ? errs.join('\n') : 'ok');
  await b.close();
})();
