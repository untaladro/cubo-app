// Prueba del motor de Daditos sin navegador: tres jugadores por un canal en memoria, con dados y reloj fijos.
// Uso: node tests/daditos.test.mjs
import assert from 'node:assert/strict';
import { motor, ver, valida, minimo, armada } from '../js/daditos.js';

let reloj = 1_000_000; Date.now = () => reloj;
const espera = () => new Promise(r => setTimeout(r, 30));
const pasos = async () => { for (let k = 0; k < 6; k++) { await Promise.all(J.map(j => j.paso())); await espera(); } };

// Canal en memoria: lo que manda uno les llega a los demás (con copia, como por la red).
const J = [], caido = new Set(); let trucho = null;
const fijos = { Taladro: [[1, 4, 4, 2, 6], [3, 3, 3, 3]], Raka: [[4, 3, 3, 5, 5], [2, 2, 2, 2, 2]], Chori: [[1, 6, 6, 6, 2], [5, 5, 5, 5, 5]] };
for (const n of ['Taladro', 'Raka', 'Chori']) {
  const m = motor(n, { send: (ev, x) => { if (caido.has(n)) return; const c = JSON.parse(JSON.stringify(x)); if (n === trucho && c.revs?.[n]) for (const x of Object.values(c.revs[n])) x.d = x.d.map(() => 6); for (const o of J) if (o.me !== n && !caido.has(o.me)) o.recibir(ev, c); },
    tirar: (cant, r) => (fijos[n][r - 1] || [1, 2, 3, 4, 5]).slice(0, cant) });
  J.push(m);
}
const [T, R, C] = J;
const vista = (m, id) => m.mesa(id);

// Reglas sueltas
assert.ok(valida(3, 4, 3, 5, 15) && valida(3, 4, 4, 1, 15) && !valida(3, 4, 3, 3, 15) && !valida(3, 4, 2, 6, 15) && !valida(null, null, 16, 2, 15));
assert.deepEqual(minimo(5, 6), [6, 1]);

// Mesa: Taladro arma, Raka y Chori se suman, arranca Taladro (empieza él).
const id = T.crear(); await espera(); reloj += 10;
R.unirme(id); reloj += 10; C.unirme(id); await espera();
assert.deepEqual(vista(T, id).jugadores, ['Taladro', 'Raka', 'Chori'], 'todos ven a los 3');
R.arrancar(id); await espera(); assert.equal(vista(R, id).estado, 'espera', 'arranca solo el que armó');
T.arrancar(id, 0); await pasos();
for (const m of J) assert.equal(vista(m, id).estado, 'jugando');
assert.deepEqual(T.misDados(id, 1), [1, 4, 4, 2, 6]); assert.equal(T.misDados(id, 1).length, 5);
assert.equal(R.misDados(id, 1).join(), '4,3,3,5,5');

// Cantos: fuera de turno no pasa; bajar no pasa.
R.cantar(id, 2, 4); await espera(); assert.equal(vista(T, id).q, null, 'Raka fuera de turno');
T.cantar(id, 2, 4); await espera(); reloj += 1000;
R.cantar(id, 2, 3); await espera(); assert.equal(vista(C, id).q, 2); assert.equal(vista(C, id).c, 4, 'Raka no puede bajar');
R.cantar(id, 2, 5); await espera(); reloj += 1000;
C.cantar(id, 5, 6); await espera(); reloj += 1000;
assert.equal(vista(T, id).turno, 0);

// Desconfío: hay 4 seises, cantaron 5 → pierde Chori; ronda 2 la arranca Chori.
T.desconfio(id); await pasos();
for (const m of J) { const b = vista(m, id);
  assert.equal(b.estado, 'jugando', m.me + ' ve la ronda 2'); assert.equal(b.ronda, 2); assert.deepEqual(b.dados, [5, 5, 4]); assert.equal(b.turno, 2);
  assert.equal(b.ultima.cuenta, 4); assert.equal(b.ultima.perdio, 'Chori'); }
assert.equal(C.misDados(id, 2).length, 4, 'Chori tira 4');

// Chori canta; Taladro (con el celu caído) no muestra a tiempo al desconfiar Raka: pierde Taladro.
C.cantar(id, 3, 5); await espera(); reloj += 1000;
T.cantar(id, 4, 5); await espera(); reloj += 1000;
caido.add('Taladro');
R.desconfio(id); await pasos();
assert.equal(vista(R, id).estado, 'revelando', 'esperando que muestren');
reloj += 16_000; await pasos();
let b = vista(R, id); assert.equal(b.ronda, 3); assert.deepEqual(b.ultima.faltaron, ['Taladro']); assert.deepEqual(b.dados, [4, 5, 4]);
assert.deepEqual(vista(C, id).dados, [4, 5, 4], 'Chori ve lo mismo');

// Taladro vuelve: pide la mesa y llega a lo mismo.
caido.delete('Taladro'); T.hola(); await pasos();
assert.deepEqual(vista(T, id).dados, [4, 5, 4]); assert.equal(vista(T, id).ronda, 3);

// Tramposo: Raka muestra otros dados que los que selló → para los demás, pierde él.
assert.equal(vista(R, id).turno, 0, 'arranca Taladro (perdió)');
T.cantar(id, 2, 3); await pasos(); reloj += 1000;
trucho = 'Raka'; R.desconfio(id); await pasos(); reloj += 16_000; await pasos(); trucho = null;
for (const m of [T, C]) { b = vista(m, id); assert.equal(b.ronda, 4, m.me); assert.deepEqual(b.ultima.faltaron, ['Raka']); assert.deepEqual(b.dados, [4, 4, 4]); }

// Turno vencido: nadie hace nada 45 s → la app canta por el del turno, y después desconfía el siguiente.
const r4 = vista(T, id); reloj += 46_000; await pasos();
b = vista(C, id); assert.equal(b.q, 1); assert.equal(b.c, 1, 'se cantó 1 as solo');
reloj += 46_000; await pasos(); reloj += 1000; await pasos();
b = vista(R, id); assert.ok(b.ronda === r4.ronda + 1, 'se desconfió solo y se resolvió: ' + b.ronda);
assert.equal(JSON.stringify(vista(T, id)), JSON.stringify(vista(C, id)), 'Taladro y Chori ven exactamente lo mismo');

// Abandonos: quedan Taladro y sale Chori y después Raka → gana Taladro.
C.salir(id); await pasos(); R.salir(id); await pasos();
for (const m of J) { b = vista(m, id); assert.equal(b.estado, 'fin', m.me); assert.equal(b.ganador, 'Taladro'); }
// Una mesa vencida que manda otro celu no entra (se guardaba y se borraba en el mismo paso, y dejaba un error).
let roto = null; process.on('unhandledRejection', e => { roto = e; });
T.recibir('dd', { id: 'dd-vieja', base: { estado: 'espera', creador: 'Raka', v: 1, t: Date.now() - 864e5 * 30, by: 'Raka' }, sum: {}, sellos: {}, revs: {} }); await espera();
assert.ok(!roto && !vista(T, 'dd-vieja'), 'mesa vencida: ' + roto?.message);

// Cuándo se armó sale del id. Con alguien de la mesa conectado está 'viva'; a la hora sin que se sume nadie, se cierra sola.
reloj = 1_798_600_000_000;
const id2 = T.crear(); await espera(); assert.equal(armada(id2), reloj, 'hora en que se armó');
const mesaR = () => R.mesas().find(x => x.id === id2);
assert.ok(mesaR().viva, 'Raka la ve viva'); caido.add('Taladro'); R.hola(); await espera(); assert.ok(mesaR() && !mesaR().viva, 'Taladro cerró la app: la mesa está pero no se avisa');
caido.delete('Taladro'); R.hola(); await espera(); assert.ok(mesaR().viva, 'volvió Taladro');
reloj += 50 * 6e4; C.unirme(id2); await espera(); reloj += 50 * 6e4; assert.equal(mesaR()?.jugadores.length, 2, 'se sumó Chori: sigue abierta');
reloj += 11 * 6e4; assert.ok(!mesaR() && !R.mesa(id2) && !T.mesa(id2), 'una hora sin que se sume nadie: cerrada');
assert.notEqual(T.crear(), id2, 'puede armar otra');
console.log('daditos ok');
