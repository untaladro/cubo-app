// Fichas de tema: validación, contraste y que nunca salga otra cosa que variables.
import assert from 'assert';
import * as T from '../js/temas.js';
import { EJEMPLOS } from '../js/temas-ejemplos.js';
for (const [k, f] of Object.entries(EJEMPLOS)) assert.ok(T.validar(f).ficha, 'ejemplo ' + k);
// JSON pegado con ```json … ``` alrededor
assert.ok(T.validar('```json\n' + JSON.stringify(EJEMPLOS.mesa) + '\n```').ficha);
// Intentos de meter CSS o código: se rechazan
const mala = { ...EJEMPLOS.mesa, oscuro: { ...EJEMPLOS.mesa.oscuro, fondo: 'red;}body{display:none' } };
assert.equal(T.validar(mala).ficha, null);
assert.equal(T.validar({ ...EJEMPLOS.mesa, fuentes: { titulos: 'Comic"};x{' } }).ficha, null);
assert.equal(T.validar({ ...EJEMPLOS.mesa, textos: { ready: '<img onerror=x>' } }).ficha, null);
assert.equal(T.validar('no es json').ficha, null);
// Claves desconocidas: se ignoran con aviso
const r = T.validar({ ...EJEMPLOS.mesa, oscuro: { ...EJEMPLOS.mesa.oscuro, cualquiera: '#123456' } });
assert.ok(r.ficha && r.avisos.some(a => a.includes('cualquiera')) && !T.cssDe(r.ficha).includes('cualquiera'));
// Contraste: texto ilegible se detecta y la sugerencia sí se lee
const gris = T.validar({ nombre: 'x', oscuro: { fondo: '#101010', panel: '#181818', texto: '#303030' } }).ficha;
const q = gris.problemas.find(p => p.color === 'texto' && p.sobre === 'fondo');
assert.ok(q && T.contraste(q.sugerido, '#101010') >= 4.5);
assert.equal(T.corregir(gris).problemas.length, 0);
// El CSS generado solo tiene variables
const css = T.cssDe(T.validar(EJEMPLOS.starcraft).ficha);
for (const decl of css.match(/\{[^}]*\}/g).flatMap(b => b.slice(1, -1).split(';').filter(Boolean))) assert.match(decl, /^--[a-z0-9-]+:/);
assert.ok(css.includes('[data-sec=partida][data-mode=dark]'));
console.log('temas ok');
