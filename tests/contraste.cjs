// Que todo se lea: mide cada letra contra el fondo real de la pantalla (la foto, con imágenes y degradados incluidos).
// Mínimo 4,5 a 1, o 3 a 1 si la letra es grande (24 px, o 19 en negrita). Uso: node tests/contraste.cjs   (TEMA=dbz MODO=light VER=cubo,copa; PARTE=2: VS, victoria, Liga, Histórico y daditos; FOTOS=carpeta)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), TEMA = process.env.TEMA || 'arcade', MODO = process.env.MODO || 'dark', PARTE = process.env.PARTE || '1';
const js = body => ({ body, contentType: 'application/javascript' });
const QUIETO = '*,*::before,*::after{animation:none!important;transition:none!important}';
const SIN_LETRAS = '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke:0!important;text-shadow:none!important;text-decoration-color:transparent!important}';

(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 1400 }, serviceWorkers: 'block' }), p = await ctx.newPage(), q = await ctx.newPage(), malas = new Map(); let total = 0;
  p.setDefaultTimeout(6000);
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); localStorage.setItem('cubo-mode', m); }, MODO);
  const medir = async donde => {
    if (process.env.FOTOS) { await p.waitForTimeout(900); await p.screenshot({ path: path.join(process.env.FOTOS, donde.replace(/[^\p{L}\d]+/gu, '-') + '.png') }); }
    await p.waitForTimeout(350); const e1 = await p.addStyleTag({ content: QUIETO });
    const L = await p.evaluate(() => { const r = [], c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const rgba = v => { c.clearRect(0, 0, 1, 1); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data]; };
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) { const t = w.currentNode, x = t.parentElement; if (!t.data.trim() || !/[\p{L}\p{N}]/u.test(t.data) || !x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || x.closest('[disabled],[aria-hidden=true],svg,script,style')) continue;
        const g = document.createRange(); g.selectNodeContents(t); const k = g.getBoundingClientRect(), s = getComputedStyle(x); if (k.width < 3 || k.top < 0 || k.bottom > innerHeight || k.left < 0 || k.right > innerWidth) continue; const z = x.closest('.body')?.getBoundingClientRect(); if (z && (k.top < z.top || k.bottom > z.bottom)) continue; // cortada por el desplazamiento
        const m = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2); if (!m || !(x.contains(m) || m.contains(x))) continue; // tapada por otra cosa
        let o = 1; for (let y = x; y; y = y.parentElement) o *= +getComputedStyle(y).opacity;
        const f = parseFloat(s.fontSize), borde = parseFloat(s.webkitTextStrokeWidth) >= 1.5; const col = rgba(s.color); if (col[3] < 20) continue;
        r.push({ txt: t.data.trim().slice(0, 30), cls: (x.tagName + '.' + x.className).slice(0, 40), pa: (x.parentElement?.className || '').toString().slice(0, 30), col, o, k: [k.x, k.y, k.width, k.height], min: f >= 24 || (f >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5, borde }); }
      return r; });
    const e2 = await p.addStyleTag({ content: SIN_LETRAS }); const foto = (await p.screenshot()).toString('base64'); await e2.evaluate(x => x.remove()); await e1.evaluate(x => x.remove());
    const R = await q.evaluate(async ([foto, L]) => { const i = new Image(); i.src = 'data:image/png;base64,' + foto; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
      const lum = p => { const [r, g, b] = p.map(n => (n /= 255) <= .03928 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, con = (a, b) => { const [h, l] = [a, b].sort((u, v) => v - u); return (h + .05) / (l + .05); };
      return L.map(t => { const [a, b, w, h] = t.k.map(Math.round), d = x.getImageData(a, b, Math.max(1, w), Math.max(1, h)).data, v = []; const al = t.col[3] / 255 * t.o;
        for (let n = 0; n < d.length; n += 4 * 7) { const f = [d[n], d[n + 1], d[n + 2]]; v.push(con(lum(t.col.slice(0, 3).map((z, j) => z * al + f[j] * (1 - al))), lum(f))); }
        v.sort((m, n) => m - n); return { ...t, r: v[Math.floor(v.length * .2)] }; }); }, [foto, L]); // el peor quinto del fondo: una mancha chica no decide
    total += R.length; for (const t of R) if (t.r < t.min && !t.borde) { const k = `${t.cls} «${t.txt}»`; if (!malas.has(k)) malas.set(k, `${donde.padEnd(9)} ${t.r.toFixed(1)} (mín ${t.min})  ${t.cls} ‹ ${t.pa}  «${t.txt}»`); }
  };
  const ir = async h => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(350); };
  try {
    if (TEMA !== 'arcade') { await p.goto('http://localhost:8765/version.json'); await p.evaluate(t => localStorage.setItem('cubo-tema-grupo', t), TEMA); }
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.pl'); await medir('entrar'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); } await p.waitForSelector('.tabs');
    const base = async (f, a) => { await p.evaluate(([f, a]) => { const d = JSON.parse(localStorage.getItem('fake-db') || JSON.stringify(window.__fakeDb())); new Function('d', 'a', f)(d, a); localStorage.setItem('fake-db', JSON.stringify(d)); }, [f, a]); await p.reload(); await p.waitForSelector('.tabs'); };
    await base("d.t.settings.find(x => x.key === 'theme').value = a; d.t.cubos = d.t.cubos.filter(c => c.status === 'closed'); const h = new Date(); d.t.members.slice(0, 5).forEach((m, i) => { const f = new Date(+h + i * 2 * 864e5); d.t.cumples.push({ member_id: m.id, dia: f.getDate(), mes: f.getMonth() + 1 }); });", TEMA);
    if (PARTE === '2') { // lo que aparece una vez cada tanto: el VS y la victoria desde cada pestaña, la Liga, el Histórico, los daditos
      await base(`const M = d.t.members, id = n => M.find(m => m.nick === n).id, ya = new Date().toISOString(), viejo = '2027-01-02T20:00:00Z', c = (id, day, x) => ({ id, status: 'closed', honor: [], day, start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, is_test: false, created_at: viejo, closed_at: '2026-06-01T00:00:00Z', players: 6, ...x });
        for (const k of ['cubo', 'comillas', 'cupanchito']) for (const [i, g, f] of [[1, 'Raka', 'Chori'], [2, 'Ash', 'Raka']]) d.t.cubos.push(c('h' + k + i, '2026-03-0' + i, { category: k, winner_id: id(g), finalist_id: id(f) }));
        d.t.cubos.push(c('L1', '2027-01-02', { category: 'cubo', winner_id: id('Raka'), finalist_id: id('Ash') })); d.t.drafts.push({ id: 'dL', cubo_id: 'L1', n: 1, status: 'closed', current_round: 3, rounds: 3, created_at: viejo });
        [['Taladro', 'Raka', 2, 1], ['Taladro', 'Ash', 1, 2], ['Raka', 'Ash', 2, 0], ['Chori', 'Taladro', 2, 0], ['Chori', 'Raka', 0, 2]].forEach(([x, y, g1, g2], i) => d.t.matches.push({ id: 'mL' + i, cubo_id: 'L1', draft_id: 'dL', round: 1, table_no: i, p1: id(x), p2: id(y), g1, g2, p1_ok: true, p2_ok: true, is_free: false, created_at: viejo, live: {} }));`);
      for (const [h, t] of [['copa', 'Copa'], ['copa', 'Histórico'], ['copa', 'Liga']]) { await ir(h); await p.click(`.cuptabs button:has-text("${t}")`); await medir(t); if (t === 'Liga') { await p.click('.how summary'); await medir('Liga: cómo'); } }
      await ir('daditos'); await medir('daditos'); await ir('historial'); await medir('registro'); await ir('historial/L1'); await medir('un cubo');
      for (const h of ['cubo', 'torneo', 'pool']) {
        await base(`const id = n => d.t.members.find(m => m.nick === n).id, ya = new Date().toISOString(); d.t.matches = d.t.matches.filter(m => !/^v/.test(m.id)); d.t.matches.push({ id: 'v' + a, cubo_id: 'L1', draft_id: 'dL', round: 3, table_no: 9, p1: id('Taladro'), p2: id('Raka'), is_free: false, created_at: ya, live: {} });`, h);
        await ir(h); await p.waitForSelector('.vsx'); await medir('VS ' + h); await p.click('.vsx');
        await base("const c = d.t.cubos.find(c => c.id === 'L1'); d.t.cubos = d.t.cubos.filter(c => !/^w/.test(c.id)); d.t.cubos.push({ ...c, id: 'w' + a, closed_at: new Date().toISOString(), prize: 'Un llavero' });", h);
        await ir(h); await p.waitForSelector('.wx'); await medir('victoria ' + h); await p.click('.wx');
      }
    } else {
    for (const h of (process.env.VER || 'cubo,torneo,pool,gente,copa,ajustes').split(',')) { await ir(h); await medir(h === 'cubo' ? 'portada' : h); }
    await ir('cubo'); await p.click('.start.attract'); await medir('proponer');
    await base(`const M = d.t.members, me = M.find(m => m.nick === 'Taladro').id, ya = new Date().toISOString(), dia = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); d.t.cubos.push({ id: 'k9', cucampo: true, status: 'cucampo', honor: [], created_by: me, created_at: ya });
      d.t.cubo_dates.push({ id: 'f9', cubo_id: 'k9', day: dia(20), hasta: dia(22) }); for (const m of [...M.slice(0, 2), M.find(m => m.id === me)]) d.t.signups.push({ cubo_id: 'k9', member_id: m.id, created_at: ya, dias: m.id === me ? null : [dia(21)] }); d.t.date_votes.push({ date_id: 'f9', member_id: me, answer: 'si' });`);
    await ir('cucampo'); await medir('cucampo'); await base("const k = d.t.cubos.find(c => c.id === 'k9'), f = d.t.cubo_dates.find(x => x.id === 'f9'); k.day = f.day; k.hasta = f.hasta;"); await ir('cucampo'); await medir('campodías'); await p.fill('[aria-label="Monto"]', '9000'); await p.click('.gform .desp-b[aria-label="Cómo se divide"]'); await medir('formas'); await p.click('.desp-l button:has(b:text-is("Por partes"))'); await p.locator('.reps').scrollIntoViewIfNeeded(); await medir('repartir'); await ir('cubo'); await medir('portada2'); await base("d.t.cubos = d.t.cubos.filter(c => c.id !== 'k9');");
    await base("const M = d.t.members, me = M.find(m => m.nick === 'Taladro').id, ya = new Date().toISOString(); d.t.cubos.push({ id: 'k8', status: 'confirmed', honor: [], day: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10), start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, created_by: me, is_test: false, created_at: ya }); for (const id of new Set([...M.slice(0, 2).map(m => m.id), me])) d.t.signups.push({ cubo_id: 'k8', member_id: id, created_at: ya });");
    await ir('cubo'); await medir('organizar'); await p.click('.org button:has-text("Gastos")'); await medir('panel'); for (const v of ['.org button:has-text("Proponer")', '.org button:has-text("Sumar")', '.pl.sel']) { await p.click(v); await p.waitForSelector('.vent'); if (/Sumar/.test(v)) await p.click('.vent .chips button >> nth=0'); await medir(v); await p.click('.vent .cerrar'); await p.waitForSelector('.vent', { state: 'detached' }); } await base("d.t.cubos = d.t.cubos.filter(c => c.id !== 'k8'); d.t.signups = d.t.signups.filter(x => x.cubo_id !== 'k8');");
    // Dos fechas a la vez: una propuesta sin contestar y un cubo en armado, con sus casillas y sus ventanas.
    await base(`const M = d.t.members.filter(m => m.nick !== 'Taladro'), ya = new Date().toISOString(), dia = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); d.t.venues.push({ id: 'v7', name: 'Casa de prueba', owner_id: null });
      for (const [id, status, n, k] of [['k6', 'propuesto', 5, 2], ['k7', 'open', 12, 6]]) { d.t.cubos.push({ id, status, honor: status === 'open' ? [M[0].id] : [], day: dia(n), start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, created_by: M[0].id, is_test: false, created_at: ya }); d.t.cubo_dates.push({ id: 'f' + id, cubo_id: id, day: dia(n) }); for (const m of M.slice(0, k)) { d.t.signups.push({ cubo_id: id, member_id: m.id, created_at: ya }); m.status = 'active'; } }
      d.t.cubo_dates.push({ id: 'f7b', cubo_id: 'k7', day: dia(13) }); d.t.date_votes.push({ date_id: 'fk6', member_id: M[4].id, answer: 'quizas' }, { date_id: 'fk6', member_id: M[5].id, answer: 'no' });`);
    await ir('cubo'); await medir('dos fechas'); for (const i of [0, 1]) { await p.click(`.casillas button >> nth=${i}`); await p.waitForSelector('.vent'); await medir('casilla ' + i); await p.click('.vent .cerrar'); await p.waitForSelector('.vent', { state: 'detached' }); } await ir('cubo/k6'); await medir('propuesta'); await ir('ajustes/cubo/k6'); await medir('ajprop');
    await base("for (const t of ['cubos', 'cubo_dates', 'signups']) d.t[t] = d.t[t].filter(x => !['k6', 'k7'].includes(x.cubo_id || x.id)); d.t.venues = [];");
    await base(`const M = d.t.members, me = M.find(m => m.nick === 'Taladro').id, o = M.find(m => m.nick === 'Raka').id, ya = new Date().toISOString(); d.t.cubos.push({ id: 'c9', status: 'live', honor: [M[1].id], day: '2026-12-26', start_time: '13:00', collection: 'Cuoriginal', clock_mode: 'round', clock_minutes: 40, created_by: me, is_test: false, created_at: ya });
      for (const m of M.slice(0, 8)) d.t.signups.push({ id: 's' + m.id, cubo_id: 'c9', member_id: m.id, state: 'in', created_at: ya }); d.t.anuncios.push({ id: 'a9', texto: 'Mañana arrancamos 13 en punto.', member_id: o, created_at: ya });
      d.t.drafts.push({ id: 'd9', cubo_id: 'c9', n: 1, status: 'live', current_round: 1, rounds: 3, round_started_at: ya, created_at: ya }); d.t.matches.push({ id: 'm9', cubo_id: 'c9', draft_id: 'd9', round: 1, table_no: 1, p1: me, p2: o, is_free: false, created_at: ya, live: { la: 4 } });`);
    await ir('cubo'); await medir('el día'); await ir('torneo'); await medir('ronda'); await ir('partida/m9'); await p.click('text=Tocá para seguir'); await medir('partida');
    }
    for (const m of malas.values()) console.log(m); console.log(malas.size ? `FALLA · contraste ${TEMA} ${MODO}: ${malas.size} de ${total}` : `ok · contraste ${TEMA} ${MODO}: ${total} textos`); process.exitCode = malas.size ? 1 : 0;
  } catch (e) { console.log('FALLA · contraste: ' + e.message.split('\n')[0]); process.exitCode = 1; }
  await b.close();
})();
