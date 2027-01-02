import assert from 'node:assert/strict';
import { firstRound, swissRound, standings, cupRanking, category, chessLeft } from '../js/logic.js';
const P = ['a','b','c','d','e','f','g','h'];
// 8 jugadores, 3 rondas suizas: sin revanchas y queda exactamente un 3-0
for (let t = 0; t < 200; t++) {
  let ms = []; let r1 = firstRound(P); ms.push(...r1.map(([p1,p2]) => res(p1,p2)));
  for (let r = 2; r <= 3; r++) ms.push(...swissRound(P, ms).map(([p1,p2]) => res(p1,p2)));
  const seen = new Set(); for (const m of ms) { const k=[m.p1,m.p2].sort().join(); assert(!seen.has(k),'revancha'); seen.add(k); }
  assert.equal(standings(P, ms).filter(x => x.w === 3).length, 1);
}
// 5 jugadores: byes rotan, nadie repite bye en 3 rondas
const Q = ['a','b','c','d','e'];
for (let t = 0; t < 200; t++) {
  let ms = firstRound(Q).map(([p1,p2]) => res(p1,p2));
  for (let r = 2; r <= 3; r++) ms.push(...swissRound(Q, ms).map(([p1,p2]) => res(p1,p2)));
  const byes = ms.filter(m => !m.p2).map(m => m.p1); assert.equal(new Set(byes).size, byes.length, 'bye repetido');
}
// asiento: enfrentado en la mesa
assert.deepEqual(firstRound(P,'seat',P), [['a','e'],['b','f'],['c','g'],['d','h']]);
// copa 2026: Raka 5 primero
const R = [{member_id:'raka',result:'ganador',participants:13},{member_id:'raka',result:'ganador',participants:7,kind:'comillas'},{member_id:'gashe',result:'ganador',participants:7}];
assert.equal(cupRanking(R)[0].id, 'raka');
assert.equal(category(5,2),'cupanchito'); assert.equal(category(8,1),'comillas'); assert.equal(category(6,2),'cubo');
assert.equal(Math.round(chessLeft({a:600,b:600,run:true,turn:'a',since:1000},'a',61000)), 540);
console.log('ok');
function res(p1,p2){ if(!p2) return {p1,p2:null}; const w = Math.random()<.5; return {p1,p2,g1:w?2:1,g2:w?1:2}; }

// Imitaciones de apodo
{
  const { normNick, nickClash } = await import('../js/logic.js');
  const seeds = ['Ash','Bachi','Breas','Chori','Gashe','Goma','Gugu','Julito','LR','Luggah','Manu','Maxi','Mora','Pedi','Porter','Raka','Taladro','Teta','Turro'];
  const ns = seeds.map(normNick); if (new Set(ns).size !== seeds.length) throw new Error('los apodos del grupo chocan entre sí: ' + ns);
  for (const fake of ['Taladr0', 'TALADROOO', 'Ta-la.dro', 'Tálädro', 'T4l4dr0', 'R@ka', 'raka ', 'Lugah', 'Ch0ri!'])
    if (!nickClash(fake, seeds)) throw new Error('no detectó imitación: ' + fake);
  for (const ok of ['Taladrito', 'Rakita', 'voysinbilletera', 'Nacho']) if (nickClash(ok, seeds)) throw new Error('falso positivo: ' + ok);
  if (nickClash('Taladro', seeds, 'Taladro')) throw new Error('el propio apodo no debería chocar');
  // Parecidos por una letra: se pregunta, no se bloquea
  const { nickParecido } = await import('../js/logic.js');
  for (const [n, a] of [['Chory', 'Chori'], ['Chri', 'Chori'], ['Choris', 'Chori'], ['Taladr', 'Taladro'], ['Julyto', 'Julito'], ['Lugga', 'Luggah'], ['Porta', 'Porter'], ['Ashe', 'Gashe'], ['Mati', 'Maxi']])
    if (n === 'Porta' ? nickParecido(n, seeds) : nickParecido(n, seeds) !== a) throw new Error('parecido mal: ' + n + ' → ' + nickParecido(n, seeds));
  for (const ok of ['Taladrito', 'Rakita', 'Nacho', 'voysinbilletera', 'Fede', 'Lr2', 'Chori', 'Pedro']) if (nickParecido(ok, seeds)) throw new Error('falso parecido: ' + ok + ' → ' + nickParecido(ok, seeds));
  for (const a of seeds) { const otro = nickParecido(a, seeds.filter(x => x !== a)); if (otro) throw new Error(`los apodos del grupo se parecen: ${a} ~ ${otro}`); }
  console.log('apodos ok');
}

// Dados 3D: geometría y orientación final
{
  const { _test: { CUBE, D20, targetQ, qRot } } = await import('../js/dice3d.js');
  const labs = d => d.faces.map(f => f.label).sort((a, b) => a - b).join();
  if (D20.faces.length !== 20 || labs(D20) !== Array.from({ length: 20 }, (_, i) => i + 1).join()) throw new Error('d20 mal numerado');
  if (labs(CUBE) !== '1,2,3,4,5,6') throw new Error('d6 mal numerado');
  for (const [d, sum] of [[D20, 21], [CUBE, 7]]) for (const f of d.faces) {
    const o = d.faces.find(g => g.n.every((x, i) => Math.abs(x + f.n[i]) < 1e-6));
    if (f.label + o.label !== sum) throw new Error('caras opuestas no suman ' + sum);
  }
  for (const [d, n] of [[D20, 20], [CUBE, 6]]) for (let v = 1; v <= n; v++) {
    const q = targetQ(d, v), f = d.faces.find(x => x.label === v), z = qRot(q, f.n)[2];
    const best = d.faces.map(g => qRot(q, g.n)[2]).sort((a, b) => b - a)[0];
    if (Math.abs(z - best) > 1e-9 || z < 0.8) throw new Error(`d${n}: la cara ${v} no queda de frente (${z})`);
    const up = qRot(q, f.up); if (up[1] < 0.6) throw new Error(`d${n}: la cara ${v} queda torcida`);
  }
  console.log('dados ok');
}

// Gastos y mazo
{
  const L = await import('../js/logic.js');
  const { balance, transfers } = L.settle([{ payer_id: 'a', amount: 9000 }, { payer_id: 'b', amount: 3000, split: ['a', 'b'] }], [], ['a', 'b', 'c']);
  // a pagó 9000 entre 3 (3000 c/u) y debe 1500 de lo de b → a: +6000-1500=4500, b: -3000+1500=-1500, c: -3000
  if (balance.get('a') !== 4500 || balance.get('b') !== -1500 || balance.get('c') !== -3000) throw new Error('saldos mal ' + [...balance]);
  const sum = transfers.reduce((s, t) => s + t.amount, 0);
  if (sum !== 4500 || transfers.some(t => t.to !== 'a')) throw new Error('transferencias mal ' + JSON.stringify(transfers));
  const after = L.settle([{ payer_id: 'a', amount: 9000 }, { payer_id: 'b', amount: 3000, split: ['a', 'b'] }], transfers.map(t => ({ from_id: t.from, to_id: t.to, amount: t.amount })), ['a', 'b', 'c']);
  if (after.transfers.length || [...after.balance.values()].some(v => v !== 0)) throw new Error('no salda');
  const odd = L.settle([{ payer_id: 'a', amount: 100 }], [], ['a', 'b', 'c']);
  if (Math.abs([...odd.balance.values()].reduce((s, v) => s + v, 0)) > 1e-9) throw new Error('centavos perdidos');
  const lands = L.suggestLands([...Array(15).fill({ k: 'Red', v: 2 }), ...Array(8).fill({ k: 'Blue', v: 3 })]);
  if (lands.R + lands.U !== 17 || lands.R <= lands.U) throw new Error('tierras mal ' + JSON.stringify(lands));
  if (L.curve([{ k: 'Red', v: 1 }, { k: 'Lands', v: 0 }, { k: 'Blue', v: 9 }]).join() !== '0,1,0,0,0,0,1') throw new Error('curva mal');
  const R = L.settle([{ payer_id: 'a', amount: 25000 }], [], ['a', 'b', 'c'], 10);
  if (R.transfers.some(t => t.amount !== 8330) || R.balance.get('a') !== 16660) throw new Error('redondeo mal ' + JSON.stringify(R.transfers));
  const R2 = L.settle([{ payer_id: 'a', amount: 25000 }], R.transfers.map(t => ({ from_id: t.from, to_id: t.to, amount: t.amount })), ['a', 'b', 'c'], 10);
  if (R2.transfers.length || [...R2.balance.values()].some(v => v)) throw new Error('quedan restos de centavos tras pagar redondeado');
  const pp = L.pips('{1}{W}{W/U}{B/P}');
  if (pp.W !== 1.5 || pp.U !== .5 || pp.B !== 1) throw new Error('pips mal ' + JSON.stringify(pp));
  const mix = L.suggestLands([...Array(20).fill({ k: 'Multicolored', v: 2, m: '{U}{R}', t: 'Instant' }), { k: 'Lands', t: 'Land', v: 0 }, { k: 'Lands', t: 'Land', v: 0 }]);
  if (mix.U + mix.R !== 15 || Math.abs(mix.U - mix.R) > 1) throw new Error('multicolor mal ' + JSON.stringify(mix));
  console.log('gastos y mazo ok');
}
{
  // El caso del cubo de prueba: Raka (no anotado) pagó 75.000, Manu 140.000, entre 4 anotados; dos pagos a Raka de 25.000.
  const L2 = await import('../js/logic.js');
  const ex = [{ amount: 75000, payer_id: 'raka' }, { amount: 140000, payer_id: 'manu' }];
  const st = [{ from_id: 'manu', to_id: 'raka', amount: 25000 }, { from_id: 'maxi', to_id: 'raka', amount: 25000 }];
  const b = L2.breakdown(ex, st, ['maxi', 'manu', 'ash', 'tala']);
  const g = id => b.rows.find(r => r.id === id);
  if (g('tala').share !== 53750 || g('tala').net !== -53750) throw new Error('reparto');
  if (g('manu').net !== 111250 || g('raka').net !== 25000 || g('maxi').net !== -28750) throw new Error('saldos ' + JSON.stringify(b.rows));
  if (b.outsiders.join() !== 'raka') throw new Error('outsiders');
  const s = L2.settle(ex, st, ['maxi', 'manu', 'ash', 'tala'], 10);
  for (const r of b.rows) if (Math.abs((s.balance.get(r.id) || 0) - r.net) > 10) throw new Error('settle y breakdown no coinciden en ' + r.id);
  console.log('detalle de gastos ok');
}
{
  const L3 = await import('../js/logic.js');
  const R = [{ member_id: 'a', result: 'ganador', participants: 15, kind: 'cubo' }, { member_id: 'a', result: 'ganador', participants: 5, kind: 'cupanchito' },
    { member_id: 'b', result: 'ganador', participants: 11, kind: 'comillas' }, { member_id: 'b', result: 'finalista', participants: 15, kind: 'cubo' }];
  const s = L3.cupSummary(R);
  if (s.total !== 3 || s.cubo !== 1 || s.comillas !== 1 || s.cupanchito !== 1 || s.max !== 15 || s.avg !== 10) throw new Error('resumen ' + JSON.stringify(s));
  const r = L3.cupRanking(R).find(x => x.id === 'a');
  if (r.panchos !== 1 || r.quotes !== 0 || r.won.map(x => x.n).join() !== '15,5') throw new Error('cupanchito separado de comillas');
  console.log('copa por tipo ok');
}
{
  const L4 = await import('../js/logic.js');
  const M = (round, p1, p2, g1, g2) => ({ round, p1, p2, g1, g2 });
  // 7 jugadores: bye en la 1ra; en la 2da sobra uno y baja un voluntario.
  const seats = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  let st = L4.elimState(seats, []); if (st.alive.length !== 7) throw new Error('elim inicio');
  const r1 = L4.elimRound(st.alive, 1); if (r1.filter(p => p[1] === null).length !== 1 || r1.length !== 4) throw new Error('bye ronda 1');
  const ms = [M(1, 'a', 'b', 2, 0), M(1, 'c', 'd', 2, 1), M(1, 'e', 'f', 0, 2), { round: 1, p1: 'g', p2: null }];
  st = L4.elimState(seats, ms); if (st.alive.join() !== 'a,c,f,g') throw new Error('vivos ' + st.alive);
  const ms2 = [...ms, M(2, 'a', 'c', 2, 0), M(2, 'f', 'g', 2, 1)];
  st = L4.elimState(seats, ms2); if (st.alive.join() !== 'a,f') throw new Error('vivos2');
  // Con 3 vivos en ronda 2+: sobra uno y juega contra el voluntario; si el voluntario gana, el vivo queda afuera.
  const r = L4.elimRound(['a', 'c', 'f'], 2, 'b'); const baj = r.find(p => p[2] === 'bajar');
  if (!baj || baj[1] !== 'b' || r.some(p => p[1] === null)) throw new Error('bajar ganador');
  const s6 = ['a', 'b', 'c', 'd', 'e', 'f'];
  const ms3 = [M(1, 'a', 'b', 2, 0), M(1, 'c', 'd', 2, 0), M(1, 'e', 'f', 2, 0), M(2, 'a', 'c', 2, 0), M(2, 'e', 'b', 0, 2)];
  st = L4.elimState(s6, ms3); if (st.alive.join() !== 'a' || st.winner !== 'a' || st.alive.includes('b')) throw new Error('el que baja no vuelve');
  // Se baja del draft = eliminado.
  if (L4.elimState(['x', 'y'], [], ['y']).winner !== 'x') throw new Error('dropped');
  // Triangular: empate total -> dado.
  const T = L4.triangular(['a', 'b', 'c'], [{ p1: 'a', p2: 'b', g1: 2, g2: 1 }, { p1: 'b', p2: 'c', g1: 2, g2: 1 }, { p1: 'c', p2: 'a', g1: 2, g2: 1 }]);
  if (T.tie.length !== 3) throw new Error('triangular empate');
  const T2 = L4.triangular(['a', 'b', 'c'], [{ p1: 'a', p2: 'b', g1: 2, g2: 0 }, { p1: 'b', p2: 'c', g1: 2, g2: 1 }, { p1: 'c', p2: 'a', g1: 2, g2: 1 }]);
  if (T2.tie.length || T2.rows[0].id !== 'a') throw new Error('triangular games');
  // Suizo: cruce directo desempata (el caso del revisor).
  const sw = [M(1, 'A', 'B', 2, 0), M(1, 'C', 'D', 2, 0), M(2, 'A', 'C', 1, 1), M(2, 'B', 'D', 1, 1)];
  const t1 = L4.standings(['A', 'B', 'C', 'D'], sw), t2 = L4.standings(['C', 'D', 'A', 'B'], sw);
  if (L4.topTie(t1, sw).length !== 2 || L4.topTie(t2, sw).length !== 2) throw new Error('empate en la punta sin aviso');
  console.log('eliminación directa ok');
}
{
  const L5 = await import('../js/logic.js');
  // Ejemplo numérico del paper de Glickman: 1500/200 gana a 1400/30, pierde con 1550/100 y 1700/300 -> 1464.06 / 151.52 / 0.05999.
  const P = new Map([['me', { r: 1500, rd: 200, vol: 0.06 }], ['a', { r: 1400, rd: 30, vol: 0.06 }], ['b', { r: 1550, rd: 100, vol: 0.06 }], ['c', { r: 1700, rd: 300, vol: 0.06 }]]);
  const solo = new Map([...P].map(([k, v]) => [k, v]));
  const out = L5.glickoPeriod(solo, [{ a: 'me', b: 'a', s: 1 }, { a: 'me', b: 'b', s: 0 }, { a: 'me', b: 'c', s: 0 }]).get('me');
  if (Math.abs(out.r - 1464.06) > 0.05 || Math.abs(out.rd - 151.52) > 0.05 || Math.abs(out.vol - 0.05999) > 0.0001) throw new Error('glicko2 ' + JSON.stringify(out));
  const lg = L5.league([{ day: '2027-01-10', p1: 'x', p2: 'y', g1: 2, g2: 0 }, { day: '2027-01-10', p1: 'x', p2: 'z', g1: 2, g2: 1 }, { day: '2027-02-01', p1: 'y', p2: 'x', g1: 2, g2: 1 }]);
  if (lg.rows[2].id !== 'z' || lg.vs('x', 'y').join() !== '1,1') throw new Error('liga ' + JSON.stringify(lg.rows));
  console.log('glicko-2 ok');
}

// Copa: desempate sin dado. Igual en cubos y finales: gana quien ganó el cubo más pesado.
{ const { cupRanking, cupChampions, cubeValue } = await import('../js/logic.js');
  assert.ok(cubeValue(17, 'cubo') > cubeValue(8, 'cubo') && cubeValue(8, 'comillas') > cubeValue(7, 'cubo') && cubeValue(7, 'cubo') > cubeValue(7, 'comillas') && cubeValue(7, 'comillas') > cubeValue(5, 'cupanchito'));
  const R = [{ member_id: 'a', result: 'ganador', participants: 9, kind: 'comillas' }, { member_id: 'b', result: 'ganador', participants: 9, kind: 'cubo' }];
  assert.deepEqual(cupChampions(cupRanking(R)), ['b']);
  const T = [{ member_id: 'a', result: 'ganador', participants: 6, kind: 'cubo' }, { member_id: 'b', result: 'ganador', participants: 6, kind: 'cubo' }];
  assert.equal(cupChampions(cupRanking(T)).length, 2);
  console.log('copa sin dado ok'); }

// Quién jugó cuánto: llegar tarde (con sealed) o jugar un solo draft suma la parte que se jugó.
{ const { conSealed, sealedDe, participacion, cupRanking, cubeValue, glickoPeriod, league } = await import('../js/logic.js');
  const M = (draft_id, round, p1, p2, x = {}) => ({ draft_id, cubo_id: 'c', round, p1, p2, g1: 2, g2: 0, ...x });
  const d1 = { id: 'd1', cubo_id: 'c', seats: ['a', 'b', 'x', 'y', 't'], winner_id: 't' }, d2 = { id: 'd2', cubo_id: 'c', seats: ['a', 'b', 'x', 'y', 't', 'z'], winner_id: 'a' };
  const ms = [M('d1', 1, 'a', 'b'), M('d1', 1, 'x', 'y'), M('d1', 2, 'a', 't'), M('d1', 2, 'x', null), M('d2', 1, 'a', 'b'), M('d2', 1, 'x', 'y'), M('d2', 1, 't', 'z')];
  assert.deepEqual([...conSealed(d1, ms)], ['t'], 'el que no está en la primera ronda llegó tarde'); assert.equal(conSealed(d2, ms).size, 0);
  assert.equal(conSealed({ id: 'd9', seats: ['a', 'b'] }, ms).size, 0, 'recién sorteado y sin cruces: nadie llegó tarde');
  const de = sealedDe([d1, d2], ms);
  assert.deepEqual(de(ms[2]), ['t']); assert.deepEqual(de(ms[4]), []); assert.deepEqual(de(M(null, 0, 't', 'a', { is_final: true })), ['t'], 'ganó su draft con sealed: a la final va con sealed');
  const p = participacion([d1, d2], ms); // a,b,x,y enteros; t = medio + uno; z = solo el segundo
  assert.equal(p.gente, 6); assert.equal(p.parte.get('a'), 1); assert.equal(p.parte.get('t'), 0.75); assert.equal(p.parte.get('z'), 0.5); assert.equal(p.peso, 5.25);
  const ocho = [...'abcdefgh'], r8 = (d, s) => s.flatMap((q, i) => i % 2 ? [] : [M(d, 1, q, s[i + 1])]);
  for (const n of [1, 2, 3]) { const ds = Array.from({ length: n }, (_, i) => ({ id: 'q' + i, seats: ocho })); assert.equal(participacion(ds, ds.flatMap(d => r8(d.id, ocho))).peso, 8, '8 que juegan todo son 8 justos'); }
  const siete = [{ id: 'q0', seats: ocho.slice(0, 7) }, { id: 'q1', seats: ocho }], w = participacion(siete, [...r8('q0', [...ocho.slice(0, 6), 'g', null]), ...r8('q1', ocho)]);
  assert.equal(w.gente, 8); assert.equal(w.peso, 7.5); assert.ok(cubeValue(w.peso, 'cubo') < cubeValue(8, 'cubo') / 2, 'uno que viene a un solo draft no duplica el cubo');
  const G = (id, x) => ({ member_id: id, result: 'ganador', participants: 8, kind: 'cubo', ...x });
  assert.deepEqual(cupRanking([G('medio', { peso: 8, parte: 0.5 }), G('todo', { peso: 8, parte: 1 })]).map(r => [r.id, r.wins]), [['todo', 1], ['medio', 1]], 'el cubo ganado vale 1 igual; el peso desempata');
  assert.equal(cupRanking([G('viejo')])[0].wv, cubeValue(8, 'cubo'), 'el historial viejo suma entero');
  // Glicko con peso: 1 es el del paper, 2 es repetir la partida, 0.5 mueve menos que 1 y para el mismo lado.
  const P = new Map([['a', { r: 1500, rd: 200, vol: 0.06 }], ['b', { r: 1400, rd: 30, vol: 0.06 }]]), g = x => glickoPeriod(P, x).get('a');
  const uno = g([{ a: 'a', b: 'b', s: 1 }]), dos = g([{ a: 'a', b: 'b', s: 1 }, { a: 'a', b: 'b', s: 1 }]), medio = g([{ a: 'a', b: 'b', s: 1, w: 0.5 }]);
  assert.ok(Math.abs(g([{ a: 'a', b: 'b', s: 1, w: 1 }]).r - uno.r) < 1e-9); assert.ok(Math.abs(g([{ a: 'a', b: 'b', s: 1, w: 2 }]).r - dos.r) < 1e-9);
  assert.ok(medio.r > 1500 && medio.r < uno.r && medio.rd > uno.rd, 'media partida mueve menos y da menos confianza');
  const lg = x => league([{ day: '2027-01-10', p1: 'a', p2: 'b', g1: 2, g2: 0, ...x }]).rows.find(r => r.id === 'a'); assert.ok(lg({ w: 0.5 }).r < lg({}).r); assert.equal(lg({ w: 0.5 }).w, 1);
  // El libre no es para quien llegó tarde ni para quien ya lo tuvo, si hay otro.
  const { elimRound, swissRound } = await import('../js/logic.js');
  for (let i = 0; i < 200; i++) { assert.equal(elimRound(['a', 'b', 'c'], 2, null, new Set(['a', 'c'])).find(x => !x[1])[0], 'b'); assert.equal(elimRound(['a', 'b', 'c'], 2, null, new Set(['a', 'b', 'c'])).flat().filter(Boolean).length, 3);
    const s = swissRound(['a', 'b', 'x', 'y', 't'], [M('d', 1, 'a', 'b'), M('d', 1, 'x', 'y')]); assert.notEqual(s.find(x => !x[1])[0], 't'); }
  console.log('quién jugó cuánto ok'); }

// Fin de la ronda por tiempo (MTR 2.4) y recorrido de la vida.
{
  const { finRonda, recorrido } = await import('../js/logic.js'), f = (t, elim, games, vidas) => JSON.stringify(finRonda({ t, elim, games, vidas }));
  assert.equal(f(0, true, [0, 0], [20, 3]), '{"turno":0}'); assert.equal(f(5, false, [1, 0], [20, 3]), '{"turno":5}');
  assert.equal(f(6, true, [1, 0], [2, 20]), '{"gana":"a"}', 'el game en curso no cuenta si hay uno arriba'); assert.equal(f(6, false, [0, 1], [20, 2]), '{"gana":"b"}');
  assert.equal(f(6, false, [1, 1], [20, 2]), '{"empate":true}'); assert.equal(f(6, true, [1, 1], [20, 2]), '{"vida":"a"}'); assert.equal(f(6, true, [0, 0], [1, 2]), '{"vida":"b"}');
  assert.equal(f(6, true, [0, 0], [7, 7]), '{"siguen":true}');
  assert.deepEqual(recorrido([18, 15], 15), [20, 18, 15]); assert.deepEqual(recorrido([18], 14), [20, 18, 14]); assert.deepEqual(recorrido(null, 20), [20]);
  console.log('fin de ronda ok');
}

// Cumpleaños y cucumple
{
  const L = await import('../js/logic.js'), c = (member_id, dia, mes) => ({ member_id, dia, mes });
  assert.equal(L.cumpleEn(c('x', 29, 2), 2027), '2027-02-28'); assert.equal(L.cumpleEn(c('x', 29, 2), 2028), '2028-02-29'); assert.equal(L.cumpleEn(c('x', 31, 12), 2026), '2026-12-31');
  assert.deepEqual(L.proximosCumples([c('a', 3, 1), c('b', 30, 12), c('c', 29, 12)], '2026-12-30').map(x => [x.id, x.dia, x.falta]), [['b', '2026-12-30', 0], ['a', '2027-01-03', 4], ['c', '2027-12-29', 364]]);
  assert.equal(L.cumpleCerca(c('a', 3, 1), '2026-12-28'), '2027-01-03'); assert.equal(L.cumpleCerca(c('b', 30, 12), '2027-01-02'), '2026-12-30');
  assert.equal(L.sabadoDesde('2027-01-03'), '2027-01-09'); assert.equal(L.sabadoDesde('2027-01-09'), '2027-01-09');
  const gente = [c('a', 3, 1), c('b', 30, 12), c('d', 10, 6)], cubo = x => ({ honor: ['a'], status: 'closed', day: '2027-01-09', ...x });
  assert.deepEqual(L.paraFestejar(gente, [], ['2027-01-09']), ['a', 'b']); assert.deepEqual(L.paraFestejar(gente, [], ['2027-01-20', '2027-06-12']), ['d']);
  assert.deepEqual(L.paraFestejar(gente, [cubo()], ['2027-01-09']), ['b'], 'el que ya tuvo su cucumple no se repite');
  for (const x of [{ status: 'cancelled' }, { is_test: true }, { day: '2026-01-10' }]) assert.deepEqual(L.paraFestejar(gente, [cubo(x)], ['2027-01-09']), ['a', 'b'], 'cancelado, de prueba o del año pasado no cuenta');
  assert.equal(L.enLista(['A']), 'A'); assert.equal(L.enLista(['A', 'B', 'C']), 'A, B y C');
  // Quien cumple no paga; si puso plata, se le devuelve entera. Un gasto "entre algunos" manda.
  const t = ['a', 'b', 'd'], p = L.quienesPagan(t, ['a']); assert.deepEqual(p, ['b', 'd']); assert.deepEqual(L.quienesPagan(t, t), t); assert.deepEqual(L.quienesPagan(t), t);
  const s = L.settle([{ payer_id: 'a', amount: 1000 }, { payer_id: 'b', amount: 3000 }], [], p, 10).balance; assert.deepEqual([s.get('a'), s.get('b'), s.get('d')], [1000, 1000, -2000]);
  assert.equal(L.settle([{ payer_id: 'b', amount: 600, split: ['a', 'b'] }], [], p, 10).balance.get('a'), -300);
  console.log('cumpleaños ok');
}

// Cucampo: los días, quién va cuál y cuándo hay que abrir el cubo del día
{
  const { diasCampo, diasQueVa, campoAlDia, masDias } = await import('../js/logic.js');
  const k = { id: 'k', cucampo: true, status: 'cucampo', day: '2027-01-30', hasta: '2027-02-01' };
  assert.deepEqual(diasCampo(k), ['2027-01-30', '2027-01-31', '2027-02-01']); assert.deepEqual(diasCampo({ day: null }), []); assert.equal(masDias('2027-12-31', 1), '2028-01-01');
  assert.deepEqual(diasQueVa({ dias: null }, k), diasCampo(k)); assert.deepEqual(diasQueVa({ dias: ['2027-01-31'] }, k), ['2027-01-31']); assert.deepEqual(diasQueVa({ dias: ['2027-01-23'] }, k), diasCampo(k), 'cambió la fecha: todos');
  const h = (day, status) => ({ id: day, cucampo_id: 'k', day, status }), otro = { id: 'o', status: 'open', day: '2027-02-06' }, pide = (hoy, ...c) => campoAlDia([otro, k, ...c], hoy);
  assert.equal(pide('2027-01-29'), null, 'antes no'); assert.equal(pide('2027-01-30'), 'k'); assert.equal(pide('2027-01-30', h('2027-01-30', 'confirmed')), null);
  assert.equal(pide('2027-01-30', h('2027-01-30', 'closed')), 'k', 'cerró el primero: se abre el segundo'); assert.equal(pide('2027-01-31', h('2027-01-30', 'confirmed')), 'k', 'el que no se jugó'); assert.equal(pide('2027-01-31', h('2027-01-30', 'playing')), null, 'sigue en juego pasada la medianoche');
  assert.equal(pide('2027-02-02', h('2027-02-01', 'confirmed')), 'k', 'terminó y quedó uno abierto'); assert.equal(pide('2027-02-02', h('2027-02-01', 'closed')), null); assert.equal(pide('2027-02-01', h('2027-02-01', 'closed')), null); assert.equal(campoAlDia([{ ...k, status: 'cancelled' }], '2027-01-30'), null);
}

// Todas las formas de dividir un gasto
{
  const { repartir, cierre, mismaRegla, settle, breakdown, nochesDe } = await import('../js/logic.js');
  const T = ['a', 'b', 'c'], van = { a: 3, b: 2, c: 1 }, duerme = { a: 2, b: 1, c: 0 }, cta = { dias: id => van[id], noches: id => duerme[id] };
  const r = (reparto, amount = 6000, x = {}, c = cta) => [...repartir({ amount, reparto, payer_id: 'a', ...x }, T, c)].map(([id, v]) => id + v / 100).join(' ');
  assert.equal(r(null), 'a2000 b2000 c2000'); assert.equal(r({ m: 'dias' }), 'a3000 b2000 c1000'); assert.equal(r({ m: 'noches' }), 'a4000 b2000 c0'); assert.equal(r({ m: 'dias' }, 6000, {}, {}), 'a2000 b2000 c2000', 'sin fecha todavía');
  assert.equal(r({ m: 'dias' }, 6000, { split: ['b', 'c'] }), 'b4000 c2000'); assert.equal(r({ m: 'noches' }, 600, { split: ['c'] }), 'c600', 'nadie durmió: partes iguales');
  assert.equal(r({ m: 'partes', v: { a: 2, c: .5 } }, 7000), 'a4000 b2000 c1000'); assert.equal(r({ m: 'partes', v: { a: 0 } }), 'a0 b3000 c3000');
  assert.equal(r({ m: 'porcentaje', v: { a: 50 } }), 'a3000 b1500 c1500'); assert.equal(r({ m: 'porcentaje', v: { a: 33.33, b: 33.33, c: 33.33 } }), 'a2000 b2000 c2000');
  assert.equal(r({ m: 'montos', v: { a: 1000, b: 0 } }), 'a1000 b0 c5000'); assert.equal(r({ m: 'montos', v: { a: 1000, b: 1000, c: 1000 } }), 'a2000 b2000 c2000', 'le cambiaron el precio: en proporción'); assert.equal(r({ m: 'montos', v: { a: 1234.56, b: 0.44, c: 4765 } }), 'a1234.56 b0.44 c4765');
  assert.equal(r({ m: 'montos', v: { z: 6000 } }), 'a0 b0 c0 z6000', 'se bajó, pero lo suyo es suyo'); assert.equal(r(null, 6000, {}, { ...cta, reparto: { m: 'partes', v: { z: 5, a: 4 } } }), 'a4000 b1000 c1000', 'en la cuenta, el que se bajó no paga');
  assert.equal(r(null, 6000, {}, { ...cta, reparto: { m: 'dias' } }), 'a3000 b2000 c1000', 'sigue a la cuenta'); assert.equal(r({ m: 'iguales' }, 6000, {}, { ...cta, reparto: { m: 'dias' } }), 'a2000 b2000 c2000', 'manda el gasto');
  assert.deepEqual(cierre({ m: 'porcentaje', v: { a: 60 } }, T, 0), { cada: 20, falta: 0 }); assert.equal(cierre({ m: 'porcentaje', v: { a: 60, b: 20, c: 10 } }, T, 0).falta, 10); assert.equal(cierre({ m: 'montos', v: { a: 700 } }, T, 600).falta, -100); assert.equal(cierre({ m: 'montos', v: { a: 600 } }, T, 600).falta, 0);
  assert(mismaRegla(null, { m: 'iguales', v: {} }) && mismaRegla({ m: 'partes', v: { b: 2, a: 1 } }, { m: 'partes', v: { b: 2 } }) && !mismaRegla({ m: 'partes' }, null) && !mismaRegla({ m: 'porcentaje', v: { a: 1 } }, { m: 'porcentaje' }));
  assert.equal(nochesDe(['2027-01-31', '2027-02-01', '2027-02-02']), 2); assert.equal(nochesDe(['2027-01-29', '2027-01-31']), 0);
  // Con montos al azar siempre cierra al centavo, y el saldo y el detalle dicen lo mismo.
  let k = 7; const az = n => (k = k * 16807 % 2147483647) % n;
  for (let i = 0; i < 3000; i++) { const m = ['iguales', 'dias', 'noches', 'partes', 'porcentaje', 'montos'][az(6)], v = {}; for (const id of T) if (az(3)) v[id] = az(40000) / 100;
    const e = { amount: (az(9999999) + 1) / 100, payer_id: 'b', reparto: { m, v } }, x = [...repartir(e, T, cta).values()]; assert.equal(x.reduce((a, b) => a + b, 0), Math.round(e.amount * 100), JSON.stringify(e)); assert(x.every(c => c >= 0 && Number.isInteger(c)));
    const s = settle([e], [], T, 0, cta).balance; for (const f of breakdown([e], [], T, cta).rows) assert(Math.abs(s.get(f.id) - f.net) < 1e-6); }
  console.log('formas de dividir ok');
}

// Varios cubos a la vez: cuál va en la portada y a dónde va una fecha nueva
{
  const { cubosEnPie, aDondeVa, sabadosLibres } = await import('../js/logic.js');
  const hoy = '2026-12-29', gente = { a: 7, b: 2, v: 6 }, C = (id, status, day, x = {}) => ({ id, status, day, created_at: '2026-12-28T10:00:00Z', ...x }), ahora = Date.parse('2026-12-29T12:00:00Z');
  const orden = (l, x = {}) => cubosEnPie(l, { hoy, ahora, van: id => gente[id] || 0, yo: 'yo', ...x }).map(c => c.id).join(' ');
  const manu = C('a', 'open', '2027-01-09'), chori = st => C('b', st, '2027-01-02');
  assert.equal(orden([chori('propuesto'), manu]), 'a b', 'la propuesta no pisa al armado');
  gente.b = 5; assert.equal(orden([manu, chori('open')]), 'b a', 'con 5, el de antes pasa adelante'); assert.equal(orden([manu, chori('confirmed')]), 'b a');
  gente.b = 4; assert.equal(orden([manu, chori('open')]), 'a b', 'se bajó uno: vuelve el que tiene gente'); assert.equal(orden([manu, chori('confirmed')]), 'b a', 'confirmado, sale igual');
  assert.equal(orden([manu, C('b', 'closed', '2027-01-02')]), 'a', 'se cerró: queda el otro'); assert.equal(orden([manu, chori('open')], { hoy: '2027-01-03' }), 'a b', 'pasó sin jugarse'); assert.equal(orden([manu, chori('propuesto')], { hoy: '2027-01-03' }), 'a', 'la propuesta vencida no molesta');
  assert.equal(orden([manu, chori('playing')], { hoy: '2027-01-02' }), 'b a'); assert.equal(orden([manu, chori('playing')], { hoy: '2027-01-03' }), 'b a', 'siguió de madrugada'); assert.equal(orden([manu, chori('playing')], { hoy: '2027-01-08' }), 'a b', 'quedó sin cerrar');
  assert.equal(orden([C('v', 'open', null), chori('propuesto')]), 'v b', 'votando el día'); assert.equal(orden([chori('propuesto')]), 'b', 'si solo hay una propuesta, va esa'); assert.equal(orden([C('x', 'cancelled', '2027-01-02'), C('k', 'cucampo', '2027-01-15')]), '');
  const prueba = C('t', 'open', null, { is_test: true, created_by: 'otro', created_at: '2026-12-29T08:00:00Z' }); assert.equal(orden([prueba, manu]), 'a', 'la prueba de otro no se ve'); assert.equal(orden([prueba]), 't'); assert.equal(orden([{ ...prueba, created_by: 'yo' }, manu]), 'a t'); assert.equal(orden([prueba, manu], { voy: id => id === 't' }), 'a t'); assert.equal(orden([{ ...prueba, created_at: '2026-12-27T10:00:00Z' }]), '');
  const dia = C('d', 'confirmed', hoy, { cucampo_id: 'k' }); assert.equal(orden([dia, manu], { voy: id => id === 'k' }), 'd a'); assert.equal(orden([dia, manu]), 'a d');
  const va = (day, l) => { const r = aDondeVa(l, day, hoy); return r.que + (r.c ? ' ' + r.c.id : ''); };
  assert.equal(va('2027-01-02', [manu]), 'nuevo'); assert.equal(va('2027-01-10', [manu]), 'finde a'); assert.equal(va('2027-01-08', [manu]), 'finde a'); assert.equal(va('2027-01-09', [manu]), 'ya a'); assert.equal(va('2027-01-13', [manu]), 'nuevo');
  assert.equal(va('2027-01-03', [chori('propuesto'), manu]), 'nuevo', 'dos propuestas pueden caer el mismo finde'); assert.equal(va('2027-01-02', [chori('propuesto')]), 'ya b'); assert.equal(va('2027-01-16', [C('v', 'open', null)]), 'voto v'); assert.equal(va('2027-01-10', [C('v', 'open', null), manu]), 'finde a');
  assert.equal(va('2027-01-02', [C('d', 'confirmed', '2027-01-02', { cucampo_id: 'k' }), C('t', 'open', '2027-01-02', { is_test: true })]), 'nuevo');
  assert.deepEqual(sabadosLibres([manu], hoy), ['2027-01-02', '2027-01-16', '2027-01-23', '2027-01-30']); assert.equal(sabadosLibres([], '2027-01-02', 1)[0], '2027-01-02', 'hoy es sábado');
  console.log('varios cubos ok');
}

{
  // Cruce a mano: seis, R1 a-b, c-d, e-f.
  const L5 = await import('../js/logic.js'), M = (id, round, p1, p2, g1 = null, g2 = null, kind = null) => ({ id, round, p1, p2, g1, g2, kind });
  const seats = ['a', 'b', 'c', 'd', 'e', 'f'], es = (x, y, m) => { x = JSON.stringify(x); y = JSON.stringify(y); if (x !== y) throw new Error(`cruce a mano, ${m}: ${x} en vez de ${y}`); };
  const C = (matches, ronda, a, b, games, elim = true) => { const r = L5.cruceAMano({ seats, matches, ronda, elim, a, b, games }); return [r.sacar.map(m => m.id), r.poner]; };
  const r1 = [M(1, 1, 'a', 'b'), M(2, 1, 'c', 'd'), M(3, 1, 'e', 'f')], ya = [M(1, 1, 'a', 'b', 2, 0), M(2, 1, 'c', 'd', 2, 1), M(3, 1, 'e', 'f', 0, 2)]; // siguen a, c, f
  es(C(r1, 1, 'a', 'c', [2, 0]), [[1, 2], [['a', 'c', null, [2, 0]], ['b', 'd', null, null]]], 'los sueltos juegan entre ellos');
  es(C(r1, 1, 'a', 'b', [2, 0]), [[1], [['a', 'b', null, [2, 0]]]], 'el mismo cruce');
  es(C([...r1.slice(0, 2), M(4, 1, 'e', null, 2, 0, 'bye')], 1, 'e', 'a', null), [[1, 4], [['e', 'a', null, null], ['b', null, 'bye', null]]], 'el que estaba libre juega y queda libre el otro');
  es(C(ya, 2, 'a', 'c', [1, 2]), [[], [['a', 'c', null, [1, 2]], ['f', null, 'bye', null]]], 'abre la ronda 2 y al que sobra le toca pasar');
  const r2 = [...ya, M(5, 2, 'a', 'c', 1, 2), M(6, 2, 'f', null, 2, 0, 'bye')];
  es(C(r2, 2, 'b', 'f', [0, 2]), [[6], [['f', 'b', 'bajar', [2, 0]]]], 'un eliminado que baja va segundo, con el resultado dado vuelta');
  es(C([...ya, M(5, 2, 'a', 'c'), M(6, 2, 'f', 'b', null, null, 'bajar')], 2, 'f', 'c', [2, 0]), [[5, 6], [['f', 'c', null, [2, 0]], ['a', 'b', 'bajar', null]]], 'el que bajaba sigue bajando');
  let mal = 0; try { C(ya, 2, 'b', 'd', [2, 0]); } catch { mal = 1; } if (!mal) throw new Error('dos eliminados no juegan el draft');
  es(C(ya, 2, 'b', 'd', [1, 1], false).map((x, i) => i ? [x[0], x.slice(1).flat().filter(Boolean).sort().join('')] : x), [[], [['b', 'd', null, [1, 1]], 'acef']], 'en suizo juegan todos');
  // Cargado el cruce, la cuenta de quién sigue da bien.
  if (L5.elimState(seats, [...ya, M(7, 2, 'a', 'c', 1, 2), M(8, 2, 'f', 'b', 0, 2, 'bajar')]).winner !== 'c') throw new Error('cruce a mano: ganador');
  console.log('cruce a mano ok');
}
