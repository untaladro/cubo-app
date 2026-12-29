// "¿Qué día podés?": con un día elegido se tantean otros sin tocarlo y, si uno junta 5, se pasa. El cubo se confirma solo y nunca cierra la inscripción.
// Uso: python3 -m http.server 8765 (en la raíz) y luego: node tests/que-dia.cjs [carpeta de capturas]   (MODO=light, SKIN=starcraft)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2];
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const js = body => ({ body, contentType: 'application/javascript' });
const ok = (x, m) => { if (!x) throw new Error(m); };

(async () => {
  const b = await chromium.launch(); let paso = 'entrar';
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +process.env.ESCALA || 1 }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/vendor/supabase.js', r => r.fulfill(js(fs.readFileSync(path.join(ROOT, 'tests/fake-supabase.js'), 'utf8'))));
  await ctx.route('**/js/config.js', r => r.fulfill(js("export const SUPABASE_URL='x';export const SUPABASE_KEY='y';")));
  if (!process.env.LETRAS) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await ctx.addInitScript(m => { localStorage.setItem('cubo-tour', 'visto'); localStorage.setItem('cubo-avisos-apagados', '1'); if (m) localStorage.setItem('cubo-mode', m);
    navigator.share = async d => { window.__compartido = d.text; }; }, process.env.MODO || '');
  // La pantalla entera, estirando la ventana al alto del contenido.
  const shot = async (n, sel) => { if (!OUT) return; await p.waitForTimeout(250);
    if (sel) return p.locator(sel).screenshot({ path: path.join(OUT, n + '.png') });
    const h = await p.evaluate(() => { const c = document.querySelector('.body'); return innerHeight - c.clientHeight + c.scrollHeight; }); await p.setViewportSize({ width: 390, height: Math.min(h, 3000) }); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(OUT, n + '.png') }); await p.setViewportSize({ width: 390, height: 844 }); };
  const base = (f, a) => p.evaluate(([f, a]) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, nick = i => T.members.find(m => m.id === i)?.nick, c = T.cubos.find(x => x.title === 'finde');
    const r = new Function('T', 'id', 'nick', 'c', 'a', 'db', f)(T, id, nick, c, a, db); localStorage.setItem('fake-db', JSON.stringify(db)); return r; }, [f, a]);
  const releer = async () => { await p.reload(); await p.waitForSelector('.tabs'); await p.waitForSelector('.mesa8'); await p.waitForTimeout(200); };
  const dia = n => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const corto = s => { const d = new Date(s + 'T12:00'); return `${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
  const vie = dia(2), sab = dia(3), dom = dia(4), tarjeta = d => `.quedia .card.vote:has(.vh b:has-text("${corto(d)}"))`;
  const anotados = () => base("return { st: c.status, day: c.day, n: T.signups.filter(s => s.cubo_id === c.id).map(s => nick(s.member_id)).sort() }");
  const votan = (d, si, resto = {}) => base(`const f = T.cubo_dates.find(x => x.day === a.d); T.date_votes = T.date_votes.filter(v => v.date_id !== f.id);
    for (const n of a.si) T.date_votes.push({ date_id: f.id, member_id: id(n), answer: 'si' }); for (const [n, r] of Object.entries(a.resto)) T.date_votes.push({ date_id: f.id, member_id: id(n), answer: r });`, { d, si, resto });
  const confirmado = async d => { for (let i = 0; i < 25; i++) { const e = await anotados(); if (e.st === 'confirmed' && e.day === d) { await p.waitForTimeout(300); return; } await p.waitForTimeout(200); } throw new Error('no se confirmó solo: ' + JSON.stringify(await anotados())); };
  try {
    await p.goto('http://localhost:8765/'); await p.click('.pl:has-text("Taladro")');
    for (let i = 0; i < 2; i++) { for (const d of '1234') await p.click(`.pad button:text-is("${d}")`); await p.waitForTimeout(150); }
    await p.waitForSelector('.tabs');
    await p.evaluate(({ sab, skin }) => { const db = JSON.parse(localStorage.getItem('fake-db')), T = db.t, id = n => T.members.find(m => m.nick === n).id, cid = crypto.randomUUID(), sede = crypto.randomUUID(), t = new Date().toISOString();
      if (skin) { T.settings = T.settings.filter(x => x.key !== 'theme'); T.settings.push({ key: 'theme', value: skin }); }
      for (const n of ['Raka', 'Chori', 'Manu', 'Bachi', 'LR', 'Turro', 'Luggah', 'Ash']) { const m = T.members.find(x => x.nick === n); m.status = 'active'; m.user_id = crypto.randomUUID(); }
      T.venues.push({ id: sede, name: 'Casa de prueba', owner_id: null }); T.cubo_venues.push({ cubo_id: cid, venue_id: sede, state: 'available', proposed_by: id('Chori') });
      T.cubos.push({ id: cid, title: 'finde', status: 'confirmed', day: sab, start_time: '13:00', venue_id: sede, collection: 'Cuoriginal', format: 'elim', clock_mode: 'round', clock_minutes: 40, is_test: false, created_by: id('Chori'), created_at: t });
      T.cubo_dates.push({ id: crypto.randomUUID(), cubo_id: cid, day: sab, start_time: '13:00', proposed_by: id('Chori') });
      ['Chori', 'Taladro', 'Manu', 'Raka', 'Turro', 'LR'].forEach((n, i) => T.signups.push({ cubo_id: cid, member_id: id(n), alias: n === 'Manu' ? 'ELMANU' : null, ready_at: null, created_at: new Date(Date.now() + i).toISOString() }));
      localStorage.setItem('fake-db', JSON.stringify(db)); }, { sab, skin: process.env.SKIN });
    await releer();

    paso = 'sin otros días: desde el botón "Proponer", en una ventana que se cierra de las cuatro formas';
    ok(!await p.$('.quedia'), 'sin otros días no tiene que estar la encuesta'); const abreFecha = async () => { await p.click('.org button:has-text("Proponer")'); await p.waitForSelector('.vent input[aria-label="Nueva fecha"]'); }, cerrada = async m => { await p.waitForSelector('.vent', { state: 'detached', timeout: 2000 }).catch(() => { throw new Error('no se cerró con ' + m); }); await p.waitForTimeout(80); ok(await p.isVisible('.mesa8') && await p.evaluate(() => !history.state?.ventana), 'se fue de la pantalla con ' + m); };
    await abreFecha(); await p.click('.vent .cerrar'); await cerrada('la ✕'); await abreFecha(); await p.keyboard.press('Escape'); await cerrada('Escape'); await abreFecha(); await p.mouse.click(195, 12); await cerrada('un toque afuera'); await abreFecha(); await p.goBack(); await cerrada('el atrás');
    ok(await p.evaluate(() => document.activeElement?.textContent.includes('Proponer')), 'el foco no volvió al botón'); await abreFecha(); await p.fill('input[aria-label="Nueva fecha"]', vie); await p.waitForSelector(`.vent .hint:has-text("mismo finde que el cubo del ${corto(sab)}")`, { timeout: 2000 });
    await p.fill('input[aria-label="Nueva fecha"]', sab); await p.waitForSelector(`.vent .hint:has-text("Ya hay un cubo el ${corto(sab)}")`, { timeout: 2000 }); await p.click('.vent button[type=submit]:has-text("Verlo")'); await cerrada('Verlo');
    for (const d of [vie, dom]) { if (!await p.isVisible('.vent')) await abreFecha(); await p.fill('input[aria-label="Nueva fecha"]', d); await p.click('.vent button[type=submit]'); await p.waitForSelector(tarjeta(d), { timeout: 3000 }); await cerrada('proponer'); }
    let e = await anotados(); ok(e.st === 'confirmed' && e.day === sab && e.n.length === 6, 'proponer otro día tocó el cubo: ' + JSON.stringify(e));

    paso = 'contestar';
    const orden = await p.$$eval('.quedia .vh b', x => x.map(y => y.textContent.trim().split(' ').slice(0, 2).join(' '))); ok(orden.join() === [vie, dom].map(corto).join() || orden.join() === [dom, vie].map(corto).join(), 'solo los otros días, sin repetir el del cubo: ' + orden);
    await p.click(tarjeta(vie) + ' button:text-is("Puedo")'); await p.waitForSelector(tarjeta(vie) + ' .vh:has-text("1 puede")', { timeout: 2000 });
    ok(!/Taladro/.test(await p.textContent('.quedia .hint')), 'ya contesté: no me falta contestar'); ok(/Chori/.test(await p.textContent('.quedia .hint')), 'Chori falta contestar');

    paso = 'con 4 no se puede pasar, con 5 sí';
    await votan(vie, ['Taladro', 'Chori', 'Raka', 'Ash']); await releer(); ok(!await p.$('button:has-text("Pasar el cubo")'), 'con 4 no alcanza');
    await votan(vie, ['Taladro', 'Chori', 'Raka', 'Ash', 'Bachi', 'Luggah', 'Turro'], { Manu: 'no' }); await votan(dom, ['Ash', 'Bachi'], { Manu: 'quizas' }); await releer(); await shot('1-encuesta');
    ok(await p.locator('button:has-text("Pasar el cubo")').count() === 1, 'solo el viernes junta 5');
    ok((await p.textContent('.quedia .vh b >> nth=0')).startsWith(corto(vie)), 'con 7 el viernes pasa arriba');

    paso = 'quitar un día dice cuántas respuestas borra, sumando los que no pueden, y no toca a los anotados';
    const lun = dia(5); await base(`T.cubo_dates.push({ id: crypto.randomUUID(), cubo_id: c.id, day: a, start_time: '14:30', proposed_by: id('Chori') });`, lun);
    const pie = tarjeta(lun) + ' .rmq', arriba = tarjeta(lun) + ' .vh', dice = async (re, m) => { const t = await p.textContent(pie); ok(re.test(t), m + ': ' + t); };
    await releer(); await p.click(tarjeta(lun) + ' button.rm'); await dice(/^¿Quitar el [^?]+\? *Sí *No$/, 'sin respuestas no hay nada que contar');
    await votan(lun, [], { LR: 'no' }); await releer(); ok(/0 pueden · 1 no$/.test(await p.textContent(arriba)), 'el que no puede no se ve'); await p.click(tarjeta(lun) + ' button.rm'); await dice(/\? Se borra su respuesta/, 'con una sola');
    await votan(lun, ['Chori', 'Raka', 'Ash', 'Bachi', 'Turro'], { Taladro: 'quizas', Manu: 'no', LR: 'no', Luggah: 'no' }); await releer();
    ok(/5 pueden · 1 quizás · 3 no$/.test(await p.textContent(arriba)), 'arriba se tienen que ver las 9: ' + await p.textContent(arriba));
    await p.click(tarjeta(lun) + ' button.rm'); await dice(new RegExp(`Quitar el ${corto(lun)}\\? Se borran sus 9 respuestas`), 'no cuenta las 9'); await shot('1b-quitar', tarjeta(lun));
    await p.click(pie + ' button:text-is("No")'); ok(await p.$(tarjeta(lun)), 'decir que No no tiene que quitar el día');
    e = await anotados(); const lista0 = JSON.stringify(e); await p.click(tarjeta(lun) + ' button.rm'); await p.click(pie + ' button:text-is("Sí")'); await p.waitForSelector(tarjeta(lun), { state: 'detached', timeout: 2000 });
    ok(JSON.stringify(await anotados()) === lista0, 'quitar un día tocó a los anotados');

    paso = 'la sede: sin dirección es texto, con dirección abre el mapa y va en el mensaje';
    const msj = async () => { await p.click('.body button:text-is("Compartir")'); return p.evaluate(() => window.__compartido); };
    ok(/13:00 h · Casa de prueba$/.test(await p.textContent('.bar .barsub small')) && !await p.$('a.mapa'), 'sin dirección no tiene que haber link'); ok(/ h · Casa de prueba\n/.test(await msj()), 'el mensaje sin dirección');
    await base("T.venues.find(v => v.id === c.venue_id).address = 'Calle Falsa 123 & Ñandú'"); await releer(); ok(/13:00 h · Casa de prueba$/.test(await p.textContent('.bar .barsub small')), 'el encabezado cambió');
    const link = async sel => { const u = new URL(await p.getAttribute(sel, 'href')); return u.origin + u.pathname + '|' + u.searchParams.get('api') + '|' + u.searchParams.get('query'); }, MAPA = 'https://www.google.com/maps/search/|1|Calle Falsa 123 & Ñandú';
    ok(await link('.bar .barsub a.mapa') === MAPA, 'el mapa no busca la dirección: ' + await link('.bar .barsub a.mapa')); ok(/ h · Casa de prueba \(Calle Falsa 123 & Ñandú\)\n/.test(await msj()), 'falta la dirección en el mensaje: ' + await msj()); await shot('1c-sede', '.bar');
    const cabe = () => p.evaluate(() => ['.cuando', '.mapa span'].map(q => { const x = document.querySelector('.bar ' + q); return x.scrollWidth <= x.clientWidth; }).join());
    ok(await cabe() === 'true,true', 'hay lugar y algo se corta: ' + await cabe()); await base("T.venues.find(v => v.id === c.venue_id).name = 'Una casa con un nombre larguísimo que no entra';"); await releer(); ok(await cabe() === 'true,false', 'si no entra se acorta la sede, no la hora: ' + await cabe());
    ok(await p.evaluate(() => document.querySelector('.bar .mapa').getBoundingClientRect().right <= document.querySelector('.bar a.estado').getBoundingClientRect().left), 'la sede pisa el botón'); await base("T.venues.find(v => v.id === c.venue_id).name = 'Casa de prueba';"); await releer();
    await p.click('.bar a.estado'); await p.waitForSelector('p.sede a.mapa'); ok(await p.textContent('p.sede') === '📍 Casa de prueba · Calle Falsa 123 & Ñandú' && await link('p.sede a.mapa') === MAPA, 'la sede en Ajustes: ' + await p.textContent('p.sede')); await p.click('.tabs a[href="#cubo"]'); await p.waitForSelector('.quedia');

    paso = 'compartir';
    const t = await msj(); if (OUT) fs.writeFileSync(path.join(OUT, 'compartir.txt'), t);
    ok(t.includes(`${corto(vie)} 13:00 h: 7 pueden (`) && t.includes(`Cubo ${corto(sab)} · 13:00 h`) && t.includes('6 anotados: ') && t.includes('¿Mejor otro día?') && t.includes('quizás Manu') && t.includes('http'), 'el mensaje no está completo: ' + t);

    paso = 'avisa quién queda afuera; No no toca nada';
    await p.click('button:has-text("Pasar el cubo")'); const av = await p.textContent('.pasar'); await shot('2-pasar', '.quedia');
    ok(/con los 7 que pueden/.test(av) && /Manu \(no puede\)/.test(av) && /LR \(no contestó\)/.test(av) && !/Chori/.test(av) && /sigue siendo Casa de prueba/.test(av), 'el aviso no dice quién queda afuera: ' + av);
    await p.click('.pasar button:text-is("No")'); e = await anotados(); ok(e.st === 'confirmed' && e.day === sab, 'decir que No no tiene que tocar nada');

    paso = 'pasar';
    await p.click('button:has-text("Pasar el cubo")'); await p.click('.pasar button:has-text("Sí, pasarlo")'); await confirmado(vie); await shot('3-pasado');
    e = await anotados(); ok( e.day === vie && e.n.join() === 'Ash,Bachi,Chori,Luggah,Raka,Taladro,Turro', 'quedó mal el cambio: ' + JSON.stringify(e));
    const antes = await base("const f = T.cubo_dates.find(x => x.day === a); return T.date_votes.filter(v => v.date_id === f.id && v.answer === 'si').map(v => nick(v.member_id)).sort()", sab);
    ok(antes.join() === 'Chori,LR,Manu,Raka,Taladro,Turro', 'la lista del sábado se perdió: ' + antes);

    paso = 'volver atrás';
    await p.waitForSelector(tarjeta(sab), { timeout: 3000 }); ok((await p.textContent(tarjeta(sab))).includes('6 pueden'), 'el sábado conserva sus 6'); await shot('4-confirmado');
    await p.click(tarjeta(sab) + ' button:has-text("Pasar el cubo")'); await p.click('.pasar button:has-text("Sí, pasarlo")'); await confirmado(sab);
    e = await anotados(); ok(e.day === sab && e.n.join() === 'Chori,LR,Manu,Raka,Taladro,Turro', 'volver al sábado no recuperó la lista: ' + JSON.stringify(e));

    paso = 'quien no maneja el cubo no lo puede pasar, y se puede sumar';
    await base("T.settings.find(x => x.key === 'mods').value = []; T.signups = T.signups.filter(s => s.member_id !== id('Taladro'));"); await releer();
    ok(!await p.$('button:has-text("Pasar el cubo")'), 'no es jefe: no tiene que ver el botón'); ok(await p.locator('.quedia button.rm').count() === 2, 'puede quitar los días que propuso él');
    await p.click('.row2 button:has-text("Me sumo")'); await p.waitForSelector('.row2 button:has-text("Me bajo")', { timeout: 2000 }); ok((await anotados()).n.length === 6, 'no se sumó');

    ok(!await p.$('button:has-text("Confirmar cubo")') && await p.isVisible('.row2 button:has-text("Me bajo")'), 'confirmado, anotarse o bajarse sigue a la vista');
    paso = 'cambiar el día vuelve a votar, conserva la lista y al elegir otra vez se confirma solo';
    await base("T.settings.find(x => x.key === 'mods').value = ['Taladro']; for (const n of ['Chori', 'LR', 'Manu', 'Raka', 'Turro', 'Taladro']) if (!T.signups.some(s => s.member_id === id(n))) T.signups.push({ cubo_id: c.id, member_id: id(n), created_at: new Date().toISOString() });"); await releer();
    await p.click('.bar a.estado:has-text("Confirmado")'); await p.click('button:has-text("Cambiar el día")'); await p.click('button:has-text("Sí, cambiar el día")'); await p.waitForSelector('.card.vote button:has-text("Elegir esta fecha")', { timeout: 3000 });
    e = await anotados(); ok(e.st === 'open' && !e.day && e.n.length === 6, 'cambiar el día tocó a los anotados: ' + JSON.stringify(e)); ok(/^Día\s*Votando$/.test(await p.textContent('.casillas button >> nth=0')), 'falta decir qué falta: ' + await p.textContent('.casillas'));
    await p.click('.card.vote >> nth=0 >> button:has-text("Elegir esta fecha")'); await confirmado(vie); e = await anotados(); ok(['Ash', 'Bachi', 'Luggah'].every(n => e.n.includes(n)), 'los que podían ese día quedan anotados: ' + e.n);

    paso = 'en armado, la fecha elegida también se puede cambiar'; await base("c.status = 'open'; c.venue_id = null;"); await releer();
    await p.click('.casillas button >> nth=0'); await p.click('.vent button:has-text("Volver a votar el día")'); await p.waitForSelector('.card.vote button:has-text("Elegir esta fecha")'); ok(!(await anotados()).day, 'no soltó la fecha');
    paso = 'Ajustes: lo del cubo está aparte, se guarda y sin ser jefe no se cancela'; await base("c.status = 'confirmed'; c.day = a; T.settings.find(x => x.key === 'mods').value = [];", sab); await releer();
    await p.click('.barico a[aria-label="Ajustes"]'); await p.waitForSelector('h3:text-is("Mi cubero")'); await p.click('.seg2 button:has-text("Este cubo")'); await p.waitForSelector('h3:text-is("Cuándo y dónde")');
    ok(!await p.$('button:has-text("Cancelar cubo")') && !await p.$('button:has-text("Cambiar el día")'), 'no es jefe: no puede cancelar ni cambiar el día'); await p.fill('#pz2', 'Un Fernet'); await p.press('#pz2', 'Tab'); await p.click('.seg2 button:has-text("Ajedrez")'); await p.waitForTimeout(250);
    ok(await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('fake-db')).t.cubos.find(x => x.prize === 'Un Fernet'); return c?.clock_mode === 'chess' && c.clock_minutes === 20; }), 'no guardó el premio o el reloj');
    await p.click('.tabs a[href="#cubo"]'); await p.waitForSelector('a.estado');

    paso = 'el día del cubo la encuesta va abajo de todo lo del día';
    await base("c.day = a", dia(1)); await base("c.day = a", dia(0)); await releer(); ok(await p.evaluate(() => { const q = document.querySelector('.quedia'), g = document.querySelector('.org.panel'); return !!(q && g && (g.compareDocumentPosition(q) & 4)); }), 'el día del cubo la encuesta va abajo');
    ok(!errs.length, 'errores en la página: ' + errs.join(' | ')); console.log('ok · ¿qué día podés?');
  } catch (e) { console.log(`FALLA · ${paso}: ${e.message.split('\n')[0]}${errs.length ? ' | ' + errs.join(' | ') : ''}`); if (OUT) await p.screenshot({ path: path.join(OUT, 'falla.png') }); process.exitCode = 1; }
  await b.close();
})();
