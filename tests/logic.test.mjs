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
