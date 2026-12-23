// Avatares del tema Arcade: las Tortugas Ninja del arcade de 1989, pintadas con los colores de cada uno.
// Es el dibujo del juego tal cual, sin nada agregado: solo cambian las paletas (vincha, verde y fondo).
// Los dibujos los arma tools/avatares-tortugas.py. Lo elegido se guarda en avatar.tn, aparte de los rasgos de los otros temas.
import { W, H, ALFA, SIM, DIBUJOS } from './avatares-tortugas-capas.js';

const TORTUGA = ['leo', 'raph', 'don', 'mike'];
// Los tres verdes salen del juego: la pantalla de selección, los muñecos y la presentación.
const VERDE = [['#006b39', '#008442', '#52b552'], ['#006b00', '#6ba500', '#a5de00'], ['#008c00', '#00a563', '#00bd63']];
// Sombra, medio y luz. Las cuatro primeras son las originales de Leo, Raph, Don y Mike.
const VINCHA = [['#0052a0', '#0073ce', '#6b9ce7'], ['#6b0000', '#940000', '#ce0000'], ['#6e006e', '#a500a5', '#de73c6'], ['#946b00', '#bd7b00', '#d6b500'],
  ['#8a3000', '#c85200', '#ff8c18'], ['#0a6a80', '#18a0b8', '#7be7ef'], ['#7d7d85', '#b4b4ba', '#ffffff'], ['#101018', '#2c2c38', '#5c5c6c'],
  ['#a02860', '#e05090', '#ffa5c6'], ['#38208c', '#5a38c0', '#9c84f0'], ['#4a2c10', '#7a4c20', '#b5803c'], ['#480818', '#7a1430', '#b03058']];
const FONDO = ['#008cbd', '#bda500', '#bd8494', '#d68c6b', '#0084d6', '#e700ad', '#9c00ad', '#de9400', '#b53a29', '#3a3184', '#73849c', '#e7c694'];
const FIJOS = { K: '#000000', p0: '#946b00', p1: '#c69400', p2: '#e7bd00', c: '#947b4a', m0: '#737373', m1: '#ada5a5', m2: '#cecece', m3: '#ffffff' };

export const RASGOS = {
  t: { label: 'Tortuga', opts: ['Leo', 'Raph', 'Don', 'Mike'] }, p: { label: 'Pose', opts: ['de frente', 'al ataque'] },
  v: { label: 'Vincha', colors: VINCHA.map(c => c[2]) }, g: { label: 'Verde', colors: VERDE.map(c => c[2]) }, f: { label: 'Fondo', colors: FONDO },
};

// Con qué arranca cada uno: [tortuga, pose, vincha, verde, fondo], repartidas parejo y sin repetir.
const INICIAL = { Taladro: [0, 0, 0, 0, 0], Raka: [1, 0, 1, 0, 1], Chori: [2, 0, 2, 0, 2], Manu: [3, 0, 3, 0, 3], Teta: [0, 1, 4, 1, 4], Ash: [1, 1, 5, 2, 5], Goma: [2, 0, 6, 0, 6], Julito: [3, 1, 1, 1, 7],
  Turro: [0, 0, 10, 2, 11], LR: [1, 0, 6, 1, 8], Maxi: [2, 0, 4, 2, 9], Breas: [3, 0, 8, 0, 10], Porteria: [0, 1, 1, 0, 11], Luggah: [1, 1, 3, 1, 9], Pedi: [2, 0, 5, 1, 7], Shimmy: [3, 1, 9, 2, 3] };
const K = Object.keys(RASGOS), largo = k => (RASGOS[k].opts || RASGOS[k].colors).length;
function porApodo(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return K.map(k => { h = Math.imul(h ^ (h >>> 15), 2246822519); return (h >>> 0) % largo(k); }); }
export const rasgos = m => { const b = INICIAL[m?.nick] || porApodo(m?.nick || '?'), e = m?.avatar?.tn || {}; return Object.fromEntries(K.map((k, i) => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[i]])); };
export const alAzar = () => rasgos({ nick: String(Math.random()) });

const abiertos = new Map(), listas = new Map();
const abrir = n => { if (!abiertos.has(n)) abiertos.set(n, [...DIBUJOS[n].matchAll(/([^0-9])(\d*)/g)].flatMap(([, s, c]) => Array(+c || 1).fill(SIM[ALFA.indexOf(s)]))); return abiertos.get(n); };
const sombra = h => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * .72).toString(16).padStart(2, '0')).join('');

// Recorte de la cara en cada dibujo: [x, y, lado]. Al atacar, Don se la tapa con el brazo: va la de frente.
const CARA = { leo0: [2, 16, 46], raph0: [18, 6, 46], don0: [16, 24, 46], mike0: [1, 18, 47], leo1: [10, 14, 38], raph1: [1, 26, 36], mike1: [0, 14, 38] };
function imagen(t, cara) {
  const n = TORTUGA[t.t] + (cara && t.t === 2 ? 0 : t.p), clave = [n, t.v, t.g, t.f, cara].join(); if (listas.has(clave)) return listas.get(clave);
  const [x0, y0, w, h] = cara ? [...CARA[n], CARA[n][2]] : [0, 0, W, H], g = abrir(n), f = FONDO[t.f], col = { ...FIJOS, '.': f, s: sombra(f) };
  VERDE[t.g].forEach((c, i) => { col['g' + i] = c; }); VINCHA[t.v].forEach((c, i) => { col['v' + i] = c; });
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { x.fillStyle = col[g[(j + y0) * W + i + x0]]; x.fillRect(i, j, 1, 1); }
  const u = c.toDataURL(); listas.set(clave, u); return u;
}
const img = (u, cls) => `<img class="${cls}" src="${u}" alt="" draggable="false">`;
export const cara = (_, m) => img(imagen(rasgos(m), true), 'avsf');
export const busto = (_, m) => img(imagen(rasgos(m), false), 'avtn');
