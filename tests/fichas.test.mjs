// Prueba de la ficha de carta con los datos reales de data/fichas (bajados de Scryfall por tools/fichas.mjs).
// Uso: node tests/fichas.test.mjs
import assert from 'node:assert/strict';
import fs from 'fs';
import { salas, textoBusqueda, coincide, mazmorrasDe } from '../js/fichas.js';
const ay = JSON.parse(fs.readFileSync('data/fichas/ayudas.json'));
const fi = { ...JSON.parse(fs.readFileSync('data/fichas/wtwlf123.json')), ...JSON.parse(fs.readFileSync('data/fichas/mtgo-vintage.json')) };
const porNombre = n => Object.values(fi).find(x => x.f[0].n === n);
const und = Object.values(ay).find(a => a.n === 'Undercity // The Initiative');
const s = salas(und.f[0].o);
assert.equal(s.length, 9, 'Undercity tiene 9 salas');
assert.deepEqual(s[0], { n: 'Secret Entrance', t: 'Search your library for a basic land card, reveal it, put it into your hand, then shuffle.', sig: ['Forge', 'Lost Well'], nivel: 0 });
assert.equal(s.find(x => x.n === 'Throne of the Dead Three').nivel, 4);
const mine = Object.values(ay).find(a => a.n === 'Lost Mine of Phandelver');
assert.equal(salas(mine.f[0].o).length, 7);
// Una carta de iniciativa: busca por "iniciativa" y muestra Undercity.
const ini = Object.values(fi).find(x => x.r.some(r => ay[r]?.n === 'Undercity // The Initiative'));
assert.ok(ini, 'hay una carta de iniciativa en wtwlf/mtgo');
assert.ok(coincide(textoBusqueda(ini, ay), 'iniciativa'));
assert.deepEqual(mazmorrasDe(ini, ay).map(a => a.n), ['Undercity // The Initiative']);
// Monarca con y sin tilde/mayúsculas.
const mon = Object.values(fi).find(x => x.r.some(r => ay[r]?.n === 'The Monarch'));
assert.ok(coincide(textoBusqueda(mon, ay), 'MONARCA'));
assert.ok(!coincide(textoBusqueda(mon, ay), 'iniciativa'));
// Fable: dorso y fichas.
const fable = porNombre('Fable of the Mirror-Breaker');
assert.ok(fable.d && coincide(textoBusqueda(fable, ay), 'dorso tesoro'));
console.log('fichas ok', ini.f[0].n, '/', mon.f[0].n);
