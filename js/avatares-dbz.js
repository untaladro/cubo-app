// Avatares del tema Dragon Ball Z: los personajes de Supersonic Warriors 2 (Nintendo DS), pintados con los rasgos de cada cubero.
// tools/avatares-dbz.py arma la hoja con las figuras (temas/dbz/figuras.webp) y la de zonas que se pintan (temas/dbz/zonas.png: piel, pelo y ropa).
// Barba, anteojos, vincha y rastreador se dibujan acá, con la misma línea negra y color plano. Lo elegido se guarda en avatar.db.
import { PRESETS } from './sprite.js';

const W = 208, H = 300, COLS = 10;
// Cada personaje: lugar en la hoja, nombre, recorte de la cara [x, y, lado], tono de la piel, tonos del pelo [línea, base, luz] y de la ropa.
// boca [x, arriba, abajo, medio ancho], nariz [x, y], quijada de oreja a oreja, ojos [x, y, x, y, ancho, alto] y vincha.
const P = {
  goku: { i: 0, nombre: 'Goku', cara: [36, 60, 136], piel: [243, 213, 201], pelo: [-9, 24, 95], ropa: 255, boca: [108, 177, 182, 6], nariz: [105.5, 169], quijada: [[76, 160], [84, 172], [96, 185], [109, 191], [122, 186], [132, 172], [140, 160]], ojos: [87, 146, 124, 146, 15, 9], vincha: [[60, 116], [84, 123], [106, 126], [132, 123], [154, 116], [154, 126], [132, 133], [106, 136], [84, 133], [60, 126]] },
  vegeta: { i: 1, nombre: 'Vegeta', cara: [36, 62, 140], piel: [237, 147, 99], pelo: [-9, 41, 118], ropa: 215, boca: [105, 171, 192, 11], nariz: [106, 167], quijada: [[68, 162], [75, 179], [94, 195], [105, 200], [116, 193], [131, 176], [138, 160]], ojos: [84, 151, 125, 151, 15, 9], vincha: [[56, 108], [104, 119], [150, 108], [150, 120], [104, 132], [56, 120]] },
  gohan: { i: 2, nombre: 'Gohan', cara: [56, 72, 130], piel: [243, 219, 207], pelo: [-9, 8, 56], ropa: 125, ojos: [83, 149, 111, 150, 15, 10], perfil: true },
  gohan2: { i: 3, nombre: 'Gohan grande', cara: [30, 44, 134], piel: [237, 213, 207], pelo: [-9, 10, 88], ropa: 170, boca: [97, 156.5, 160, 6], nariz: [96, 149], quijada: [[61, 142], [69, 158], [84, 168.5], [97, 172], [109, 168.5], [122, 158], [129, 142]], ojos: [73, 124, 118, 124, 16, 9], vincha: [[44, 92], [94, 101], [146, 92], [146, 102], [94, 112], [44, 102]] },
  trunks: { i: 4, nombre: 'Trunks', cara: [36, 86, 134], piel: [255, 195, 165], pelo: [60, 170, 240], ropa: 174, boca: [102.5, 196, 200, 6], nariz: [101, 189], quijada: [[66, 176], [72, 187], [88, 201], [102, 208], [120, 200], [131, 185], [136, 174]], ojos: [83, 170, 123, 171, 15, 8] },
  krilin: { i: 5, nombre: 'Krilin', cara: [36, 4, 142], piel: [243, 213, 201], pelo: [-9, 30, 95], ropa: 255, boca: [107, 104, 130, 29], nariz: [106, 95], quijada: [[56, 104], [66, 126], [84, 138], [106, 143], [127, 138], [143, 126], [152, 104]], ojos: [80, 76, 131, 76, 20, 14] },
  gotenks: { i: 6, nombre: 'Gotenks', cara: [34, 62, 138], piel: [237, 213, 207], pelo: [-9, 24, 100], ropa: 167, boca: [106, 160, 185, 14], nariz: [104, 158], quijada: [[64, 154], [72, 170], [86, 184], [103, 190], [120, 184], [135, 166], [147, 148]], ojos: [79, 139, 128, 139, 17, 10], vincha: [[46, 96], [102, 111], [160, 96], [160, 108], [102, 124], [46, 108]] },
  broly: { i: 7, nombre: 'Broly', cara: [32, 12, 130], piel: [237, 213, 207], pelo: [60, 150, 238], ropa: 241, boca: [101, 106, 112, 8], nariz: [100, 102], quijada: [[75, 100], [82, 113], [92, 122], [103, 126], [112, 120], [118, 110], [121, 98]], ojos: [87, 94, 111, 93, 12, 6] },
  gero: { i: 8, nombre: 'Dr. Gero', cara: [28, 40, 134], pelo: [70, 180, 224], ropa: 226, ojos: [69, 121, 111, 120, 14, 8] },
  piccolo: { i: 9, nombre: 'Piccolo', cara: [38, 0, 132], ropa: 123 },
  c18: { i: 10, nombre: 'Androide 18', cara: [26, 26, 130], piel: [237, 219, 195], pelo: [60, 165, 235], ropa: 225, ojos: [60, 98, 109, 97, 16, 9] },
  gokuss: { i: 11, nombre: 'Goku Super Saiyan', cara: [18, 22, 138], piel: [237, 201, 177], ropa: 222 },
  majin: { i: 12, nombre: 'Majin Vegeta', cara: [32, 46, 138], piel: [237, 213, 207], ropa: 164 },
  gotenks3: { i: 13, nombre: 'Gotenks SS3', cara: [2, 38, 132], piel: [237, 213, 207], ropa: 236 },
  ginyu: { i: 14, nombre: 'Ginyu', cara: [44, 4, 130], ropa: 168 },
  boo: { i: 15, nombre: 'Majin Buu', cara: [32, 28, 142], ropa: 173 },
  boo2: { i: 16, nombre: 'Super Buu', cara: [10, 38, 136] },
  cell: { i: 17, nombre: 'Cell', cara: [36, 8, 130], ropa: 157 },
  freezer: { i: 18, nombre: 'Freezer', cara: [24, 16, 116], ropa: 200 },
  cooler: { i: 19, nombre: 'Cooler', cara: [48, 4, 130], ropa: 157 },
};
const NOMBRES = Object.keys(P);
// Pelo: [base, luz]. El 0 es el del personaje; los siguientes siguen el orden de los colores de pelo de los otros temas.
const PELO = [null, ['#1b1a20', '#5d5c68'], ['#3d2718', '#7d5638'], ['#6e4526', '#b57f4e'], ['#c98f2e', '#f2d282'], ['#a03c1c', '#e8824a'], ['#8b8d96', '#dcdde4'], ['#f2bd12', '#fff6a8'], ['#a58fd8', '#e6dcfa'], ['#c9d2dc', '#ffffff']];
const PIEL = [null, '#f6d2b0', '#e8b48c', '#c98e62', '#8d5a3b'];
const ROPA = [null, '#ff6a0c', '#2f56d0', '#6a36a8', '#d62a22', '#2f9a48', '#3a3a44', '#eceaf0', '#35b2e0', '#f06cb0', '#f4c51c', '#7c5130'];
// Fondo de rayos: [izquierda, derecha, rayo]. Los dos primeros son los del juego.
const FONDO = [['#ff8a10', '#ffd90a', '#fff2a0'], ['#5a10ff', '#c400ff', '#ff9cff'], ['#0a4fd6', '#22b8ff', '#c8f4ff'], ['#0a7a34', '#6fd628', '#e4ffa8'], ['#a80a10', '#ff5a1c', '#ffd0a0'], ['#0a1030', '#2c3f8c', '#9cb4ff'], ['#0a7c88', '#38e0c8', '#d8fff4'], ['#b8106a', '#ff6cb4', '#ffe0f0']];
const AURA = [null, '#fff27a', '#ffffff', '#ff3a1c', '#58c8ff', '#c46cff'];

export const CLAVE = 'db';
const DEL = 'original';
export const RASGOS = {
  p: { label: 'Personaje', opts: NOMBRES.map(n => P[n].nombre) }, h: { label: 'Pelo', colors: PELO.map(c => c && c[0]), nulo: DEL }, s: { label: 'Piel', colors: PIEL, nulo: DEL },
  b: { label: 'Barba', opts: ['nada', 'de 3 días', 'tupida', 'candado', 'bigote'] }, l: { label: 'Anteojos', opts: ['nada', 'anteojos', 'lentes negros', 'rastreador', 'rastreador rojo'] },
  v: { label: 'Vincha', colors: ROPA }, r: { label: 'Ropa', colors: ROPA, nulo: DEL }, a: { label: 'Aura', colors: AURA }, f: { label: 'Fondo', colors: FONDO.map(c => c[1]) },
};
const K = Object.keys(RASGOS), largo = k => (RASGOS[k].opts || RASGOS[k].colors).length;
const PIDE = { h: 'pelo', s: 'piel', b: 'quijada', l: 'ojos', v: 'vincha', r: 'ropa' }; // lo que cada rasgo necesita del personaje
export const claves = t => K.filter(k => !PIDE[k] || P[NOMBRES[t.p]][PIDE[k]]);

// Con quién arranca cada uno: el personaje que más se le parece. Pelo, piel, barba, anteojos y vincha salen de los rasgos que ya eligió.
const INICIAL = { Taladro: ['gohan2', 5], Raka: ['vegeta', 0], Chori: ['gokuss', 2], Manu: ['piccolo', 0], Teta: ['trunks', 6], Ash: ['krilin', 0], Goma: ['broly', 1], Julito: ['majin', 1], Turro: ['gero', 3],
  LR: ['goku', 0], Maxi: ['gohan', 6], Breas: ['gotenks', 4], Porteria: ['cell', 1], Luggah: ['ginyu', 5], Pedi: ['freezer', 7], Shimmy: ['boo2', 2] };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
function inicial(m) {
  const nick = m?.nick || '?', r = azar(nick), [n, f] = INICIAL[nick] || [NOMBRES[r(NOMBRES.length)], r(FONDO.length)], { tn, db, ...a } = m?.avatar || {}, e = { ...PRESETS[nick], ...a };
  const oscuro = P[n].pelo?.[0] < 0; // si ya es de pelo negro, el negro es el suyo
  return { p: NOMBRES.indexOf(n), h: e.hc >= 0 && !(e.hc === 0 && oscuro) ? e.hc + 1 : 0, s: e.skin > 0 ? e.skin + 1 : 0, b: e.beard || 0, l: [0, 1, 2, 0][e.eyes] || 0, v: e.band ? [4, 1, 10, 5, 8, 2, 3, 9, 7, 6, 6, 11][e.band - 1] || 0 : 0, r: 0, a: 0, f };
}
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.db || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => { const r = n => Math.floor(Math.random() * n), pocas = (n, de) => Math.random() < de ? r(n) : 0;
  return { p: r(largo('p')), h: pocas(largo('h'), .6), s: r(largo('s')), b: pocas(largo('b'), .5), l: pocas(largo('l'), .4), v: pocas(largo('v'), .2), r: pocas(largo('r'), .6), a: pocas(largo('a'), .5), f: r(largo('f')) }; };

// ---------- dibujo ----------
const hoja = u => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => no(new Error('No bajó ' + u)); i.src = u; });
let figuras, zonas;
export const listo = Promise.all([hoja('temas/dbz/figuras.webp'), hoja('temas/dbz/zonas.png')]).then(([f, z]) => { figuras = f; zonas = z; });

const lienzo = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mez = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), css = c => `rgb(${c.map(Math.round)})`;
const NEGRO = [18, 12, 14];
function pedazo(hoja, i) { const c = lienzo(), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(hoja, i % COLS * W, Math.floor(i / COLS) * H, W, H, 0, 0, W, H); return [c, x, x.getImageData(0, 0, W, H)]; }

function figura(q, t) {
  const [c, x, im] = pedazo(figuras, q.i), z = pedazo(zonas, q.i)[2].data, d = im.data, zona = i => Math.round(z[i * 4] / 80);
  const pelo = q.pelo && PELO[t.h]?.map(rgb), piel = q.piel && PIEL[t.s] && rgb(PIEL[t.s]).map((v, i) => v / q.piel[i]), ropa = q.ropa && ROPA[t.r] && rgb(ROPA[t.r]);
  const borde = new Uint8Array(W * H); if (pelo && q.pelo[0] < 0) for (let i = 0; i < W * H; i++) borde[i] = zona(i) !== 2;
  for (let i = 0, k = 0; i < W * H; i++, k += 4) {
    const n = zona(i); if (!n || !d[k + 3]) continue;
    const v = Math.max(d[k], d[k + 1], d[k + 2]); let o;
    if (n === 1 && piel) o = [d[k] * piel[0], d[k + 1] * piel[1], d[k + 2] * piel[2]];
    if (n === 3 && ropa) o = ropa.map(u => u * Math.min(1.12, v / q.ropa));
    if (n === 2 && pelo) {
      const [a, b, l] = q.pelo; o = v < b ? mez(NEGRO, pelo[0], Math.max(0, a < 0 ? .75 + .25 * v / b : (v - a) / (b - a))) : mez(pelo[0], pelo[1], Math.min(1, (v - b) / (l - b)));
      // el pelo negro no tiene contorno: al aclararlo se le dibuja la línea contra el fondo y contra la cara
      if (a < 0) { const y = Math.floor(i / W), h = i % W, otro = p => [[-p, 0], [p, 0], [0, -p], [0, p]].some(([m, s]) => { const X = h + m, Y = y + s; return X >= 0 && X < W && Y >= 0 && Y < H && borde[Y * W + X]; }); if (otro(1)) o = mez(NEGRO, o, .14); else if (otro(2)) o = mez(NEGRO, o, .6); }
    }
    if (o) for (let j = 0; j < 3; j++) d[k + j] = Math.min(255, o[j]);
  }
  x.putImageData(im, 0, 0);
  if (q.quijada && t.b) barba(x, q, t);
  if (q.vincha && t.v) vincha(x, q, ROPA[t.v], zona);
  if (q.ojos && t.l) (t.l > 2 ? rastreador : anteojos)(x, q, t.l);
  return c;
}

const camino = (x, ps, cerrar = true) => { x.beginPath(); ps.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); if (cerrar) x.closePath(); };
const pinta = (x, ps, relleno, linea = css(NEGRO), ancho = 1.8) => { camino(x, ps); if (relleno) { x.fillStyle = relleno; x.fill(); } if (linea) { x.lineJoin = 'round'; x.lineWidth = ancho; x.strokeStyle = linea; x.stroke(); } };
const entre = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

function barba(x, q, t) {
  const [bx, b0, b1, bw] = q.boca, J = q.quijada, [nx, ny] = q.nariz, cm = [bx, (b0 + b1) / 2], e = (J[6][0] - J[0][0]) / 66; // e: tamaño de la cara
  const propio = P[NOMBRES[t.p]].pelo[0] < 0 ? PELO[1] : t.p === NOMBRES.indexOf('trunks') ? PELO[8] : ['#a8963c', '#efe8a4'], [base, luz] = (PELO[t.h] || propio).map(rgb), col = css(base);
  const alto = b0 - ny, sube = ny + alto * .28, piso = J[3];
  // bigote: dos alas que salen de abajo de la nariz y caen a los costados de la boca
  const ala = (s, w, baja) => [[nx + s * .5 * e, sube], [bx + s * w * .55, sube - .3 * e], [bx + s * w, sube + alto * .5], [bx + s * (w + 3 * e), sube + alto * .7 + baja], [bx + s * (w - 1.5 * e), sube + alto * .75 + baja * .55], [bx + s * w * .5, b0 - .4 * e], [nx + s * .5 * e, b0 - 1.2 * e]];
  const brillo = ps => { x.strokeStyle = css(mez(base, luz, .7)); x.lineWidth = 1.5 * e; x.lineCap = 'round'; for (const [a, b] of ps) { camino(x, [a, b], false); x.stroke(); } };
  if (t.b === 1) { // sombra plana en la quijada y sobre el labio
    const adentro = J.map((p, i) => entre(p, cm, [.06, .24, .36, .3, .36, .24, .06][i])); adentro[3] = [bx, Math.min(b1 + 3.5 * e, piso[1] - 3)];
    x.save(); x.globalCompositeOperation = 'multiply'; const som = css(mez(base, [255, 235, 225], .62)); for (const f of [[...J, ...adentro.reverse()], ala(-1, bw + 3 * e, 2 * e), ala(1, bw + 3 * e, 2 * e)]) pinta(x, f, som, null);
    x.globalAlpha = .55; x.strokeStyle = col; x.lineWidth = .9; for (let i = 0; i < 6; i++) for (const k of [.25, .65]) { const a = entre(entre(J[i], J[i + 1], k), cm, .12); camino(x, [a, [a[0] + .8, a[1] + 2.4]], false); x.stroke(); }
    x.restore(); return;
  }
  if (t.b === 2) { // de patilla a patilla, con la punta abajo del mentón
    const af = J.map((p, i) => entre(cm, p, [1.02, 1.04, 1.05, 1, 1.05, 1.04, 1.02][i])), pie = (a, b, k, y) => { const m = entre(a, b, k); return [m[0], m[1] + y * e]; };
    const abajo = [af[0], af[1], af[2], pie(J[2], J[3], .35, 6), pie(J[2], J[3], .6, 3.5), [piso[0], piso[1] + 8 * e], pie(J[3], J[4], .4, 3.5), pie(J[3], J[4], .65, 6), af[4], af[5], af[6]];
    const m = bw + 4 * e, labio = b1 + 2.4 * e, arriba = [entre(J[6], cm, .05), entre(J[5], cm, .2), [bx + m + 2 * e, b0 + 1 * e], [bx + m * .75, labio - .6 * e], [bx, labio + 1 * e], [bx - m * .75, labio - .6 * e], [bx - m - 2 * e, b0 + 1 * e], entre(J[1], cm, .2), entre(J[0], cm, .05)];
    pinta(x, [...abajo, ...arriba], col); for (const s of [-1, 1]) pinta(x, ala(s, m, 3.5 * e), col);
    brillo([[entre(J[1], cm, .1), entre(J[2], cm, .16)], [entre(J[5], cm, .1), entre(J[4], cm, .16)], [[bx, labio + 4 * e], [bx, piso[1] + 1 * e]]]); return;
  }
  for (const s of [-1, 1]) pinta(x, ala(s, bw + (t.b === 4 ? 5 : 3) * e, (t.b === 4 ? 9 : 5) * e), col);
  if (t.b === 3) { const y = b1 + 2.6 * e, w = Math.min(bw + 1 * e, 13 * e); pinta(x, [[bx - w * .75, y], [bx, y + 1.6 * e], [bx + w * .75, y], [bx + w * .8, piso[1] - 3 * e], [bx + w * .3, piso[1] + 1 * e], [bx, piso[1] + 6 * e], [bx - w * .3, piso[1] + 1 * e], [bx - w * .8, piso[1] - 3 * e]], col); brillo([[[bx - w * .3, y + 3 * e], [bx - w * .2, piso[1] - 1 * e]]]); }
}

// Solo sobre la piel: el pelo queda por delante.
function vincha(x, q, color, zona) {
  const c = lienzo(), v = c.getContext('2d', { willReadFrequently: true }), ps = q.vincha, n = ps.length / 2, base = rgb(color);
  pinta(v, ps, color, null); v.save(); camino(v, ps); v.clip(); camino(v, [...ps.slice(n).map(([a, b]) => [a, b - 3.4]), ...ps.slice(n).reverse()]); v.fillStyle = css(base.map(u => u * .66)); v.fill(); v.restore();
  v.strokeStyle = css(NEGRO); v.lineWidth = 2; camino(v, ps.slice(0, n), false); v.stroke(); camino(v, ps.slice(n), false); v.stroke();
  const im = v.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] && zona(i) !== 1) d[i * 4 + 3] = 0;
  v.putImageData(im, 0, 0); x.drawImage(c, 0, 0);
}

function anteojos(x, q, cual) {
  const [ax, ay, bx, by, w, h] = q.ojos, vidrio = (cx, cy, s, w) => [[cx - w, cy - h * (s > 0 ? .62 : .95)], [cx + w, cy - h * (s > 0 ? .95 : .62)], [cx + w * (s > 0 ? .92 : .78), cy + h * .55], [cx + w * .45, cy + h], [cx - w * .45, cy + h], [cx - w * (s > 0 ? .78 : .92), cy + h * .55]];
  const izq = q.perfil ? w * .5 : w; x.lineCap = 'round'; x.strokeStyle = css(NEGRO); x.lineWidth = 3;
  camino(x, [[ax + izq, ay - h * .4], [bx - w, by - h * .4]], false); x.stroke();
  if (q.perfil) { camino(x, [[bx + w, by - h * .6], [150, by - h * .9]], false); x.stroke(); } else for (const [cx, cy, s] of [[ax, ay, -1], [bx, by, 1]]) { camino(x, [[cx + s * w, cy - h * .6], [cx + s * (w + 5), cy - h * .8]], false); x.stroke(); }
  for (const [cx, cy, s, u] of [[ax, ay, -1, izq], [bx, by, 1, w]]) {
    const v = vidrio(cx, cy, s, u); pinta(x, v, cual === 2 ? '#15161f' : 'rgba(205,238,255,.3)', css(NEGRO), 2.4);
    x.save(); camino(x, v); x.clip(); x.fillStyle = cual === 2 ? '#5b6488' : 'rgba(255,255,255,.75)'; for (const [k, g] of [[-.45, .2], [-.05, .09]]) { camino(x, [[cx + u * (k + .35), cy - h], [cx + u * (k + g + .35), cy - h], [cx + u * (k + g - .25), cy + h * .5], [cx + u * (k - .25), cy + h * .5]]); x.fill(); } x.restore();
    camino(x, v); x.lineWidth = 2.4; x.strokeStyle = css(NEGRO); x.stroke();
  }
}

// El rastreador de los saiyajin: el vidrio sobre un ojo y el aparato blanco en la oreja.
function rastreador(x, q, cual) {
  const [, , cx, cy, w, h] = q.ojos, [osc, med, luz] = cual === 3 ? ['#168a2a', '#3fd13a', '#c8ff9c'] : ['#8f0f1c', '#e8283a', '#ffb0a8'], ox = cx + w * 1.55, oy = cy + h * .1, g = Math.max(h, 9);
  pinta(x, [[ox - 5, cy - h * .55], [cx + w * .7, cy - h * .5], [cx + w * .7, cy + h * .35], [ox - 5, cy + h * .4]], '#c9ccd6');
  const v = [[cx - w, cy - h * .7], [cx + w * .9, cy - h * 1.05], [cx + w * 1.05, cy + h * .75], [cx + w * .3, cy + h * 1.15], [cx - w * .8, cy + h * .85]];
  x.save(); x.globalAlpha = .9; pinta(x, v, med, null); x.restore(); x.save(); camino(x, v); x.clip();
  x.fillStyle = osc; camino(x, [[cx - w, cy + h * .45], [cx + w * 1.1, cy + h * .1], [cx + w * 1.1, cy + h * 1.3], [cx - w, cy + h * 1.3]]); x.fill(); x.fillStyle = luz; camino(x, [[cx - w * .7, cy - h * .55], [cx - w * .1, cy - h * .7], [cx - w * .45, cy + h * .1], [cx - w * .8, cy + h * .15]]); x.fill(); x.restore(); pinta(x, v, null);
  pinta(x, [[ox - 5, oy - g * 1.25], [ox + 3, oy - g * 1.45], [ox + 9, oy - g * .7], [ox + 9, oy + g * .8], [ox + 3, oy + g * 1.4], [ox - 5, oy + g * 1.1]], '#eef0f5');
  x.fillStyle = '#a9aebd'; camino(x, [[ox + 4, oy - g * 1.1], [ox + 7.8, oy - g * .6], [ox + 7.8, oy + g * .7], [ox + 4, oy + g * 1.1]]); x.fill(); pinta(x, [[ox - 2, oy - g * .35], [ox + 3, oy - g * .35], [ox + 3, oy + g * .35], [ox - 2, oy + g * .35]], med, css(NEGRO), 1.4);
}

function fondo(x, t) {
  const [a, b, rayo] = FONDO[t.f], g = x.createLinearGradient(0, 0, W, H * .4), cx = W * .5, cy = H * .56; g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = azar('rayos'); x.fillStyle = rayo;
  for (let i = 0; i < 64; i++) { const an = (i + r(100) / 130) / 64 * Math.PI * 2, d = 46 + r(70), an2 = .006 + r(100) / 100 * .016; x.globalAlpha = .28 + r(50) / 100; camino(x, [[cx + Math.cos(an) * d, cy + Math.sin(an) * d], [cx + Math.cos(an - an2) * 300, cy + Math.sin(an - an2) * 300], [cx + Math.cos(an + an2) * 300, cy + Math.sin(an + an2) * 300]]); x.fill(); }
  x.globalAlpha = 1;
}

const listas = new Map();
function entero(t) {
  const q = P[NOMBRES[t.p]], c = lienzo(), x = c.getContext('2d'), f = figura(q, t); fondo(x, t);
  if (AURA[t.a]) { x.save(); x.shadowColor = AURA[t.a]; for (const b of [34, 20, 9]) { x.shadowBlur = b; x.drawImage(f, 0, 0); } x.restore(); }
  x.drawImage(f, 0, 0); return c;
}
function imagen(t, cara) {
  const clave = K.map(k => t[k]).join() + cara; if (listas.has(clave)) return listas.get(clave);
  const e = entero(t), [x, y, l] = P[NOMBRES[t.p]].cara, c = lienzo(l, l); c.getContext('2d').drawImage(e, -x, -y);
  const de = o => o.toDataURL('image/jpeg', .88), base = clave.slice(0, -String(cara).length); listas.set(base + true, de(c)); listas.set(base + false, de(e));
  if (listas.size > 160) for (const k of listas.keys()) { listas.delete(k); if (listas.size <= 80) break; } // al probar colores se juntan muchas
  return listas.get(clave) || de(cara ? c : e);
}
const img = (u, cls) => `<img class="${cls} avdb" src="${u}" alt="" draggable="false">`;
export const cara = (_, m) => img(imagen(rasgos(m), true), 'avsf');
export const busto = (_, m) => img(imagen(rasgos(m), false), 'avtn');
