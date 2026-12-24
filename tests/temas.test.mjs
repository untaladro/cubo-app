// Fichas de tema: validación, contraste y que nunca salga otra cosa que variables.
import assert from 'assert';
import * as T from '../js/temas.js';
import { EJEMPLOS, LISTOS } from '../js/temas-ejemplos.js';
for (const [k, f] of Object.entries(EJEMPLOS)) assert.ok(T.validar(f).ficha, 'ejemplo ' + k);
// Los temas que vienen con la app: fichas válidas y claves que no chocan con las bases ni con 'ia'
for (const [k, t] of Object.entries(LISTOS)) { assert.ok(T.validar(t.ficha).ficha, 'listo ' + k); assert.ok(!T.BASES.includes(k) && k !== 'ia' && t.nombre); }
// JSON pegado con ```json … ``` alrededor
assert.ok(T.validar('```json\n' + JSON.stringify(EJEMPLOS.arcade) + '\n```').ficha);
// Intentos de meter CSS o código: se rechazan
const mala = { ...EJEMPLOS.arcade, oscuro: { ...EJEMPLOS.arcade.oscuro, fondo: 'red;}body{display:none' } };
assert.equal(T.validar(mala).ficha, null);
assert.equal(T.validar({ ...EJEMPLOS.arcade, fuentes: { titulos: 'Comic"};x{' } }).ficha, null);
assert.equal(T.validar({ ...EJEMPLOS.arcade, textos: { ready: '<img onerror=x>' } }).ficha, null);
assert.equal(T.validar('no es json').ficha, null);
// Claves desconocidas: se ignoran con aviso
const r = T.validar({ ...EJEMPLOS.arcade, oscuro: { ...EJEMPLOS.arcade.oscuro, cualquiera: '#123456' } });
assert.ok(r.ficha && r.avisos.some(a => a.includes('cualquiera')) && !T.cssDe(r.ficha).includes('cualquiera'));
// Contraste: texto ilegible se detecta y la sugerencia sí se lee
const gris = T.validar({ nombre: 'x', oscuro: { fondo: '#101010', panel: '#181818', texto: '#303030' } }).ficha;
const q = gris.problemas.find(p => p.color === 'texto' && p.sobre === 'fondo');
assert.ok(q && T.contraste(q.sugerido, '#101010') >= 4.5);
assert.equal(T.corregir(gris).problemas.length, 0);
// Estilo libre: todo queda adentro de la app con el tema puesto
const css = T.cssDe(T.validar(EJEMPLOS.starcraft).ficha);
const sels = [];
(function rec(t) { for (const m of t.matchAll(/([^{}]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g)) { const pre = m[1].trim(); if (/^@(media|supports)/.test(pre)) rec(m[2]); else if (!/^@/.test(pre)) sels.push(...pre.split(',')); } })(css);
for (const x of sels) assert.ok(x.trim().startsWith('.app.app[data-tema="ia"]'), 'selector suelto: ' + x);
assert.ok(css.includes('.app.app[data-tema="ia"][data-sec=partida] .ctl'));
assert.ok(css.includes('.app.app[data-tema="ia"][data-sec=iasejuega]{--emblema'), '.app de la sección = la raíz');
// Lo que el filtro no deja pasar
const E = T.limpiarEstilo;
for (const malo of ['@import url(https://x.com/a.css);', '.a{background:url(http://x.com/a.png)}', '.a{background:url(javascript:alert(1))}',
  'input[value^="1"]{background:url(https://x.com/1)}', '.a{width:expression(alert(1))}', '.a{color:red', '@namespace x;', '.a{.b{color:red}}'])
  assert.ok(E(malo).error, 'debió rechazar: ' + malo);
// Lo que sí: https, data:image, img:nombre, @media, @keyframes, html/body = la app
assert.ok(!E('.a{background:url("https://x.com/a.png")}').error);
assert.equal(E('.a{background:url(img:logo)}', '.R', { logo: 'https://x.com/l.png' }).css, '.R .a{background:url("https://x.com/l.png")}');
assert.equal(E('body{color:red}', '.R').css, '.R{color:red}');
assert.equal(E('.app .bar{color:red}', '.R').css, '.R .bar{color:red}');
assert.equal(E('@media (max-width:400px){.a{color:red}}', '.R').css, '@media (max-width:400px){.R .a{color:red}}');
assert.ok(E('@keyframes x{0%{opacity:0}100%{opacity:1}}').css.startsWith('@keyframes x{'));
// Íconos, sonidos y pestañas
assert.equal(T.validar({ nombre: 'x', oscuro: { fondo: '#000000' }, iconos: { cal: 'M0 0L1 1"/><script>' } }).ficha, null);
assert.equal(T.validar({ nombre: 'x', oscuro: { fondo: '#000000' }, sonidos: { coin: [{ f: 99999, d: 1 }] } }).ficha, null);
assert.equal(T.validar({ nombre: 'x', oscuro: { fondo: '#000000' }, pestanas: { cubo: 'Un nombre larguísimo de pestaña' } }).ficha, null);
assert.ok(T.validar({ nombre: 'x', oscuro: { fondo: '#000000' }, imagenes: { logo: 'https://x.com/l.png' }, iconos: { cal: 'img:logo' } }).ficha);
// El pedido para la IA: corto, sin "undefined", y su ejemplo es una ficha válida
const P = await import('../js/temas-pedido.js');
const ped = P.pedido('Zelda');
assert.ok(ped.length < 20000, 'pedido largo: ' + ped.length);
assert.ok(!ped.includes('undefined'));
assert.ok(ped.includes('Zelda'));
assert.ok(T.validar(ped.match(/```json\n([\s\S]*?)\n```/)[1]).ficha, 'el ejemplo del pedido valida');
assert.equal(P.recortar('.a{x:1}@keyframes k{0%{o:0}}.b{y:2}', 2), '.a{x:1}\n@keyframes k{0%{o:0}}\n/* … más reglas */');
// Avatares de Street Fighter: los 17, cada cubero con uno que existe, y la paleta nueva respeta los brillos del dibujo
const SF = await import('../js/avatares-sf2.js'); assert.equal(new Set(SF.RASGOS.p.opts).size, 17);
for (const nick of ['Taladro', 'Raka', 'Gugu', 'Alguien nuevo', '']) { const t = SF.rasgos({ nick }); for (const [k, r] of Object.entries(SF.RASGOS)) assert.ok(t[k] >= 0 && t[k] < (r.opts || r.colors).length, `${nick} ${k}`); assert.ok(SF.claves(t).includes('f')); }
assert.deepEqual(SF.rasgos({ nick: 'Raka', avatar: { sf: { p: 99, f: 3 } } }).p, SF.rasgos({ nick: 'Raka' }).p, 'un personaje que no existe no rompe nada');
{ const t = SF.tabla([40, 95, 161, 233], ['#101010', '#404040', '#909090', '#f0f0f0']); assert.deepEqual([t[0], t[40 * 3], t[161 * 3]], [0, 16, 144]); for (let l = 1; l < 256; l++) assert.ok(t[l * 3] >= t[l * 3 - 3], 'más claro nunca queda más oscuro'); }
assert.equal(T.validar({ ...EJEMPLOS.arcade, avatares: '../x' }).ficha.avatares, undefined, 'solo avatares conocidos');
console.log('temas ok');
