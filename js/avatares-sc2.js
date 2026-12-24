// Avatares del tema StarCraft: los retratos que StarCraft II muestra en la consola, uno por cubero, con su color de equipo.
// tools/avatares-sc2.py arma los archivos de temas/starcraft/retratos (clave.webp = retrato entero, clave-c.webp = la cara).
// Cada celu baja solo los que ve. Lo elegido se guarda en avatar.star.
const RAZAS = {
  t: { nombre: 'Terran', de: { raynor: 'Jim Raynor', tychus: 'Tychus', nova: 'Nova', mengsk: 'Mengsk', swann: 'Swann', stetmann: 'Stetmann', horner: 'Matt Horner', tosh: 'Tosh', mira: 'Mira Han', hanson: 'Ariel Hanson', warfield: 'Warfield',
    marine: 'Marine', ghost: 'Ghost', reaper: 'Reaper', firebat: 'Firebat', medic: 'Medic', thor: 'Piloto de Thor', scv: 'SCV' } },
  p: { nombre: 'Protoss', de: { zeratul: 'Zeratul', artanis: 'Artanis', tassadar: 'Tassadar', alarak: 'Alarak', karax: 'Karax', vorazun: 'Vorazun', selendis: 'Selendis', talandar: 'Talandar',
    zealot: 'Zealot', stalker: 'Stalker', dt: 'Dark Templar', ht: 'High Templar', archon: 'Archon', adept: 'Adept', sentry: 'Sentry', probe: 'Probe' } },
  z: { nombre: 'Zerg', de: { kerrigan: 'Kerrigan', primal: 'Kerrigan primal', stukov: 'Stukov', abathur: 'Abathur', dehaka: 'Dehaka', zagara: 'Zagara', overmind: 'Overmind', hydralisk: 'Hydralisk', zergling: 'Zergling', baneling: 'Baneling',
    roach: 'Roach', mutalisk: 'Mutalisk', queen: 'Queen', overlord: 'Overlord', ultralisk: 'Ultralisk', drone: 'Drone', marinez: 'Marine infestado' } },
};
const R = Object.keys(RAZAS), U = Object.fromEntries(R.map(r => [r, Object.keys(RAZAS[r].de)]));
// Colores de equipo de StarCraft II: rojo, azul, celeste, violeta, amarillo, naranja, verde, rosa…
const EQUIPO = ['#e0242e', '#1f5cff', '#1ca7ea', '#8a2be2', '#ebe129', '#fe8a0e', '#1f9d10', '#cca6fc', '#e55bb0', '#8088c8', '#2a8c60', '#a5682a', '#96ff91', '#8a96a3'];

export const CLAVE = 'star';
export const RASGOS = {
  r: { label: 'Raza', opts: R.map(r => RAZAS[r].nombre) },
  ...Object.fromEntries(R.map(r => [r + 'u', { label: 'Unidad', opts: Object.values(RAZAS[r].de) }])),
  c: { label: 'Color de equipo', colors: EQUIPO },
};
const K = Object.keys(RASGOS), largo = k => (RASGOS[k].opts || RASGOS[k].colors).length;
export const claves = t => ['r', R[t.r] + 'u', 'c'];

// Con quién arranca cada uno: el que más se le parece, sin repetir y con las tres razas parejas.
const INICIAL = { Taladro: ['raynor', 1], Ash: ['tychus', 0], Goma: ['tosh', 6], Turro: ['swann', 5], Breas: ['thor', 4], Maxi: ['stetmann', 12],
  Manu: ['zeratul', 10], LR: ['artanis', 2], Teta: ['tassadar', 9], Shimmy: ['alarak', 0], Porteria: ['archon', 1],
  Raka: ['stukov', 5], Chori: ['hydralisk', 11], Julito: ['zergling', 13], Luggah: ['abathur', 3], Pedi: ['dehaka', 7],
  Bachi: ['firebat', 0], Chino: ['ghost', 13], Gugu: ['ht', 8], Mardia: ['stalker', 6], Porter: ['ultralisk', 1], FKG: ['roach', 4] };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
function inicial(m) {
  const nick = m?.nick || '?', n = azar(nick), t = { r: n(R.length), ...Object.fromEntries(R.map(r => [r + 'u', n(U[r].length)])), c: n(EQUIPO.length) }, mio = INICIAL[nick];
  if (mio) { t.r = R.findIndex(r => U[r].includes(mio[0])); t[R[t.r] + 'u'] = U[R[t.r]].indexOf(mio[0]); t.c = mio[1]; }
  return t;
}
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.star || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => Object.fromEntries(K.map(k => [k, Math.floor(Math.random() * largo(k))]));
export const color = m => EQUIPO[rasgos(m).c];

const DE = 'temas/starcraft/retratos/', cual = t => U[R[t.r]][t[R[t.r] + 'u']];
// Si los retratos no se pueden bajar, quedan los cuberos de siempre.
export const listo = new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron los retratos')); i.src = DE + 'raynor-c.webp'; });
const img = (t, cls, fin = '') => `<img class="${cls} avsc" src="${DE}${cual(t)}${fin}.webp" style="--eq:${EQUIPO[t.c]}" alt="" draggable="false">`;
export const cara = (_, m) => img(rasgos(m), 'avsf', '-c');
export const busto = (_, m) => img(rasgos(m), 'avtn');
