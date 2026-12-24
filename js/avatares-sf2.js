// Avatares del tema Street Fighter: los 17 de Super Street Fighter II Turbo HD Remix (dibujos de Udon), pintados con los rasgos de cada cubero.
// tools/avatares-sf2.py arma la hoja con las figuras (temas/streetfighter/figuras.webp) y la de zonas que se pintan (zonas.png: piel, pelo y color).
// Es lo mismo que hace el juego con los colores alternativos: cambia la paleta y el dibujo queda igual. Lo elegido se guarda en avatar.sf.
import { PRESETS } from './sprite.js';

const W = 300, H = 336, COLS = 6;
// Cada personaje: lugar en la hoja, nombre, recorte de la cara [x, y, lado], desde dónde se corta el retrato (x) y los cuatro brillos
// (sombra, medio, base, luz) con que está pintada cada zona: 1 piel, 2 pelo, 3 color.
const P = {
  ryu: { i: 0, nombre: 'Ryu', cara: [32, 22, 240], x: 40, piel: [40, 95, 161, 233], pelo: [12, 24, 58, 151], color: [60, 113, 191, 251] },
  honda: { i: 1, nombre: 'E. Honda', cara: [36, 4, 250], x: 40, piel: [37, 108, 161, 235], pelo: [8, 18, 44, 93], color: [36, 66, 100, 129] },
  blanka: { i: 2, nombre: 'Blanka', cara: [50, 20, 250], x: 56, pelo: [54, 87, 160, 230], color: [29, 75, 160, 225] },
  guile: { i: 3, nombre: 'Guile', cara: [14, 6, 250], x: 16, piel: [49, 106, 159, 227], pelo: [50, 90, 126, 225], color: [34, 75, 120, 170] },
  hawk: { i: 4, nombre: 'T. Hawk', cara: [26, 4, 240], x: 24, piel: [33, 86, 136, 210], pelo: [14, 30, 66, 125], color: [15, 62, 118, 175] },
  feilong: { i: 5, nombre: 'Fei Long', cara: [28, 6, 246], x: 30, piel: [39, 93, 158, 230], pelo: [8, 19, 53, 161] },
  balrog: { i: 6, nombre: 'Balrog', cara: [32, 0, 246], x: 34, piel: [25, 61, 110, 156], pelo: [10, 20, 55, 100], color: [41, 72, 116, 175] },
  sagat: { i: 7, nombre: 'Sagat', cara: [20, 2, 244], x: 20, piel: [20, 53, 90, 172] },
  ken: { i: 8, nombre: 'Ken', cara: [30, 6, 246], x: 34, piel: [39, 92, 166, 230], pelo: [60, 110, 205, 300], color: [32, 53, 104, 160] },
  chunli: { i: 9, nombre: 'Chun-Li', cara: [24, 4, 250], x: 34, piel: [55, 107, 181, 241], pelo: [17, 40, 90, 173], color: [28, 59, 129, 200] },
  zangief: { i: 10, nombre: 'Zangief', cara: [24, 0, 236], x: 22, piel: [39, 94, 156, 237], pelo: [14, 36, 80, 130] },
  dhalsim: { i: 11, nombre: 'Dhalsim', cara: [80, 6, 220], x: 62, piel: [33, 68, 120, 162], color: [49, 85, 130, 190] },
  cammy: { i: 12, nombre: 'Cammy', cara: [66, 20, 230], x: 50, piel: [48, 99, 161, 230], pelo: [50, 110, 215, 300], color: [20, 47, 109, 165] },
  deejay: { i: 13, nombre: 'Dee Jay', cara: [60, 0, 236], x: 56, piel: [26, 55, 103, 137], pelo: [10, 20, 50, 85] },
  vega: { i: 14, nombre: 'Vega', cara: [8, 4, 240], x: 12, piel: [47, 100, 165, 235], pelo: [54, 108, 190, 270] },
  bison: { i: 15, nombre: 'M. Bison', cara: [30, 8, 240], x: 34, piel: [17, 49, 98, 216], color: [15, 39, 101, 160] },
  akuma: { i: 16, nombre: 'Akuma', cara: [20, 0, 260], x: 18, color: [19, 42, 80, 130] },
};
const NOMBRES = Object.keys(P);
// Las paletas salen de los mismos dibujos: la piel de Hawk, el pelo de Ken, el traje de Chun-Li… Van de la sombra a la luz. El 0 deja la del personaje.
const PIEL = [null, ['#46160a', '#984a32', '#da8d5c', '#ffedb1'], ['#3a190d', '#7b4833', '#b07b5f', '#fdcd8d'], ['#220d05', '#472d1d', '#724b34', '#caa77d'], ['#1c0c04', '#502e14', '#8f5d3c', '#ba7c55']];
const PELO = [null, ['#0a080a', '#1a1616', '#3b312f', '#aa9691'], ['#23150a', '#3a2414', '#5c3a20', '#dc874f'], ['#64320a', '#8c501e', '#ad7334', '#f0d97c'], ['#a4560a', '#cc8a22', '#f6cc5c', '#fff4a4'], ['#721f01', '#b13a00', '#f07c08', '#febb2e'], ['#3a3c46', '#74767f', '#bcbec8', '#f8f9fc'],
  ['#0a1e5a', '#144096', '#3278d6', '#aad6ff'], ['#321054', '#5a248c', '#8c4cc8', '#dcb4fa']];
const COLOR = [null, ['#7b7158', '#cbc1a6', '#f3ecda', '#fffdf5'], ['#450f09', '#781a12', '#e22c1c', '#ff7a4c'], ['#012041', '#114070', '#468ed6', '#a4d2ff'], ['#22290a', '#48571c', '#7c9a42', '#c0d88a'], ['#08080c', '#1a1a22', '#363642', '#74768a'],
  ['#6e3c00', '#b4700a', '#f4bc26', '#fff08c'], ['#280e46', '#482078', '#7c42c4', '#bc94f0'], ['#5a0e34', '#9a2a5c', '#ec5c9c', '#ffb0d2'], ['#063c50', '#127090', '#3cbcdc', '#b0f0fc'], ['#5e2400', '#a44400', '#f0781a', '#ffc07a']];
// Fondo pintado a brochazos, como el de la pantalla de selección: [oscuro, medio, brochazo]. Los dos primeros son los del 1P y el 2P.
const FONDO = [['#0c1536', '#24408c', '#5a86e0'], ['#2c0608', '#8c1a1c', '#e8584c'], ['#1a0a34', '#54249a', '#a878f0'], ['#04241c', '#0e6a4c', '#58c890'], ['#3a1c00', '#b0660a', '#ffc850'], ['#04222e', '#0e6c86', '#62cce0'], ['#30061e', '#9a1e5c', '#f880b4'], ['#14161c', '#4c5464', '#a4b0c4']];

export const CLAVE = 'sf';
const DEL = 'original';
export const RASGOS = {
  p: { label: 'Personaje', opts: NOMBRES.map(n => P[n].nombre) }, r: { label: 'Color', colors: COLOR.map(c => c && c[2]), nulo: DEL }, h: { label: 'Pelo', colors: PELO.map(c => c && c[2]), nulo: DEL },
  s: { label: 'Piel', colors: PIEL.map(c => c && c[3]), nulo: DEL }, f: { label: 'Fondo', colors: FONDO.map(c => c[1]) },
};
const K = Object.keys(RASGOS), largo = k => (RASGOS[k].opts || RASGOS[k].colors).length;
const PIDE = { h: 'pelo', s: 'piel', r: 'color' }; // lo que cada rasgo necesita del personaje
export const claves = t => K.filter(k => !PIDE[k] || P[NOMBRES[t.p]][PIDE[k]]);

// Con quién arranca cada uno: el que más se le parece (Ash pelado, Goma con barba, Breas de pelo largo, Turro de gorra…). El pelo y la piel salen de
// los rasgos que ya eligió. Son 17: los que repiten van con los colores del 2P. [personaje, fondo, color, pelo]
const INICIAL = { Taladro: ['ryu', 0], Raka: ['ken', 1], Ash: ['sagat', 4], Goma: ['zangief', 1], LR: ['guile', 0], Maxi: ['feilong', 5], Breas: ['vega', 6], Turro: ['bison', 2], Gugu: ['deejay', 3], Porter: ['hawk', 4], Teta: ['blanka', 0],
  Chori: ['honda', 5], Julito: ['dhalsim', 2], Luggah: ['balrog', 0], Shimmy: ['chunli', 6], Porteria: ['cammy', 3], Manu: ['akuma', 1], Bachi: ['ryu', 1, 5, 6], Chino: ['ken', 4, 3], Mardia: ['guile', 3, 2, 1], FKG: ['akuma', 7, 7], Pedi: ['bison', 0, 3],
  Javi: ['blanka', 2, 9, 4], Roli: ['honda', 1, 3], Veiker: ['cammy', 0, 6, 2] };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
function inicial(m) {
  const nick = m?.nick || '?', r = azar(nick), [n, f, color = 0, pelo = 0] = INICIAL[nick] || [NOMBRES[r(NOMBRES.length)], r(FONDO.length), r(COLOR.length), 0], { tn, db, sc, sf, ...a } = m?.avatar || {}, e = { ...PRESETS[nick], ...a };
  return { p: NOMBRES.indexOf(n), r: color, h: e.hc >= 0 ? e.hc + 1 : pelo, s: e.skin > 0 ? e.skin + 1 : 0, f };
}
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.sf || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => { const r = n => Math.floor(Math.random() * n), pocas = (n, de) => Math.random() < de ? r(n) : 0; return { p: r(largo('p')), r: pocas(largo('r'), .7), h: pocas(largo('h'), .6), s: pocas(largo('s'), .3), f: r(largo('f')) }; };

// ---------- dibujo ----------
const hoja = u => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => no(new Error('No bajó ' + u)); i.src = u; });
let figuras, zonas;
export const listo = typeof Image === 'undefined' ? null : Promise.all([hoja('temas/streetfighter/figuras.webp'), hoja('temas/streetfighter/zonas.png')]).then(([f, z]) => { figuras = f; zonas = z; });

const lienzo = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function pedazo(hoja, i) { const c = lienzo(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(hoja, i % COLS * W, Math.floor(i / COLS) * H, W, H, 0, 0, W, H); return [c, x, x.getImageData(0, 0, W, H)]; }

// Cambio de paleta: cada brillo del original pasa al color que está en el mismo escalón de la paleta nueva.
export function tabla(brillos, paleta) {
  const e = [0, ...brillos, 400], c = [[0, 0, 0], ...paleta.map(rgb)], u = c[4]; c.push(u.map(v => v + (255 - v) * .8)); const t = new Uint8ClampedArray(256 * 3);
  for (let l = 0; l < 256; l++) { let k = 0; while (l > e[k + 1]) k++; const f = (l - e[k]) / (e[k + 1] - e[k]); for (let j = 0; j < 3; j++) t[l * 3 + j] = c[k][j] + (c[k + 1][j] - c[k][j]) * f; }
  return t;
}
function figura(q, t) {
  const [c, x, im] = pedazo(figuras, q.i), T = [null, q.piel && PIEL[t.s] && tabla(q.piel, PIEL[t.s]), q.pelo && PELO[t.h] && tabla(q.pelo, PELO[t.h]), q.color && COLOR[t.r] && tabla(q.color, COLOR[t.r])];
  if (!T.some(Boolean)) return c;
  const z = pedazo(zonas, q.i)[2].data, d = im.data;
  for (let k = 0; k < d.length; k += 4) { const p = d[k + 3] && T[Math.round(z[k] / 80)]; if (p) { const l = Math.round(d[k] * .299 + d[k + 1] * .587 + d[k + 2] * .114) * 3; d[k] = p[l]; d[k + 1] = p[l + 1]; d[k + 2] = p[l + 2]; } }
  x.putImageData(im, 0, 0); return c;
}

function fondo(x, t) {
  const [osc, med, luz] = FONDO[t.f], g = x.createRadialGradient(W * .3, H * .2, 20, W * .5, H * .5, W * .95); g.addColorStop(0, med); g.addColorStop(1, osc); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = azar('brocha'); x.save(); x.translate(W / 2, H / 2); x.rotate(-.42); x.lineCap = 'butt';
  for (let i = 0; i < 150; i++) { const y = r(520) - 260, a = r(560) - 330, l = 40 + r(240); x.globalAlpha = .03 + r(100) / 900; x.strokeStyle = r(3) ? luz : osc; x.lineWidth = 1 + r(9); x.beginPath(); x.moveTo(a, y); x.lineTo(a + l, y + r(9) - 4); x.stroke(); }
  x.restore();
}

const ANCHO = 232, listas = new Map(); // el retrato es más angosto que el dibujo: se corta a los costados
function imagen(t, cara) {
  const clave = K.map(k => t[k]).join() + cara; if (listas.has(clave)) return listas.get(clave);
  const q = P[NOMBRES[t.p]], e = lienzo(), x = e.getContext('2d'); fondo(x, t); x.drawImage(figura(q, t), 0, 0);
  const corta = (a, b, w, h) => { const c = lienzo(w, h), o = c.getContext('2d'); o.fillStyle = FONDO[t.f][0]; o.fillRect(0, 0, w, h); o.drawImage(e, -a, -b); return c.toDataURL('image/jpeg', .88); }, base = clave.slice(0, -String(cara).length);
  listas.set(base + true, corta(q.cara[0], q.cara[1], q.cara[2], q.cara[2])); listas.set(base + false, corta(q.x, 0, ANCHO, H)); const u = listas.get(clave);
  if (listas.size > 160) for (const k of listas.keys()) { listas.delete(k); if (listas.size <= 80) break; } // al probar colores se juntan muchas
  return u;
}
const img = (u, cls) => `<img class="${cls} avdb" src="${u}" alt="" draggable="false">`;
export const cara = (_, m) => img(imagen(rasgos(m), true), 'avsf');
export const busto = (_, m) => img(imagen(rasgos(m), false), 'avtn');
