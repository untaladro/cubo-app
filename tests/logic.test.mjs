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
