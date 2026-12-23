// Avatares del tema Street Fighter: el modelo del juego pintado con los rasgos de cada uno (piel, pelo, barba, ropa…).
// Las capas las arma tools/avatares-sf2.py; acá solo se eligen, se pintan y se guardan como imagen.
import { TRAITS, COLORS, BGS } from './sprite.js';
import { W, H, ALFA, SIM, FIJOS, CAPAS } from './avatares-sf2-capas.js';

// De oscuro a claro. La segunda piel y el segundo pelo son los de Ryu.
const PIEL = [['#684838', '#986858', '#c88868', '#e8a888', '#f4c4a0', '#f8dcc0'], ['#604030', '#906050', '#c08060', '#e09070', '#f0b080', '#f0d090'],
  ['#482818', '#704030', '#986040', '#b87c50', '#d09860', '#e0b078'], ['#301810', '#4c2a1c', '#683c28', '#804c30', '#986038', '#b07848']];
const PELO = [['#08080c', '#1c1c26', '#343444', '#50506a', '#8890b0'], ['#140c08', '#3c2418', '#604030', '#906048', '#c89068'], ['#2c160c', '#5a3420', '#84502f', '#ac7446', '#d8a878'],
  ['#8a5000', '#c88410', '#e0a830', '#f0c050', '#f8e8a0'], ['#48140c', '#842c18', '#b84828', '#d87040', '#f0a070'], ['#303034', '#606066', '#8c8c92', '#b4b4ba', '#e0e0e4']];

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const luz = (h, f) => hex(rgb(h).map(v => f > 1 ? v + (255 - v) * (f - 1) : v * f)), mezcla = (a, b, f) => hex(rgb(a).map((v, i) => v * (1 - f) + rgb(b)[i] * f));
const rampa = (c, n) => Array.from({ length: n }, (_, i) => { const f = i / (n - 1); return luz(c, f < .75 ? .36 + f * .85 : 1 + (f - .75) * .9); });

const abiertas = new Map();
const capa = (k, t) => { if (!t) return null; if (abiertas.has(k)) return abiertas.get(k);
  const g = new Array(W * H).fill(null); let i = 0; for (const [, s, n] of t.matchAll(/([^0-9])(\d*)/g)) { const c = +n || 1; if (s !== '.') g.fill(SIM[ALFA.indexOf(s)], i, i + c); i += c; }
  abiertas.set(k, g); return g; };

// La figura entera: una lista de W×H colores (null = fondo).
export function figura(t) {
  const pelo = TRAITS.hair.opts[t.hair] || 'corto', largo = pelo === 'largo', k = largo ? 'k' : '', ropa = TRAITS.shirt.opts[t.shirt], barba = TRAITS.beard.opts[t.beard], ojos = TRAITS.eyes.opts[t.eyes];
  const piel = PIEL[t.skin] || PIEL[1], hc = PELO[t.hc] || PELO[1], col = COLORS[t.sc] ?? COLORS[0], cap = rampa(COLORS[t.cap] ?? COLORS[0], 5), band = TRAITS.band.colors[t.band];
  const gorra = pelo.startsWith('gorra'), afuera = rampa(ropa === 'campera' ? '#3a3a42' : ropa === 'traje' && t.sc === 10 ? '#34343c' : col, 5), adentro = rampa(ropa === 'traje' ? '#e8e6e0' : ropa === 'campera' ? '#21a1d8' : col, 6);
  const vin = band && [luz(band, .5), luz(band, .75), band];
  const tela = (s, x, y) => { // dibujo de la ropa, siguiendo el pliegue
    const n = +s[1], pecho = s[0] === 'c'; let c = pecho ? adentro[n] : afuera[n];
    if (ropa === 'rayada' && (y + (pecho ? Math.round(((x - 72) / 16) ** 2) : (x >> 3))) % 10 < 5) c = rampa(t.sc === 8 ? '#3a4a78' : '#f4f1e8', pecho ? 6 : 5)[n];
    if (ropa === 'floreada') { const u = (x + (y >> 4) * 7) % 15, v = y % 16, d = (u - 7) ** 2 + (v - 7) ** 2; if (d < 3) c = '#ffd23f'; else if (d < 20 && (Math.abs(u - 7) < 2 || Math.abs(v - 7) < 2)) c = (y >> 4) % 2 ? '#ff5fae' : '#fff6e0'; }
    if (ropa === 'traje' && pecho) { const w = 3 + (y - 100) * .16; if (Math.abs(x - 72 - (y - 100) * .06) < w) c = x < 72 ? '#7a1620' : '#b0242e'; }
    if (ropa === 'buzo' && pecho) { if ((x === 65 || x === 66 || x === 78 || x === 79) && y < 122) c = (y % 4) ? '#f4f1e8' : '#b8b4a8'; }
    if (ropa === 'campera' && pecho && x < 57) c = afuera[Math.min(4, n)];
    return c; };
  const out = new Array(W * H).fill(null);
  const poner = g => { if (g) for (let i = 0; i < g.length; i++) { const s = g[i]; if (!s) continue; const n = +s.slice(1);
    out[i] = s[0] === 's' ? piel[n] : s[0] === 'h' ? hc[n] : s[0] === 'b' ? vin?.[n] : s[0] === 'a' ? cap[n] : s[0] === 'F' ? FIJOS[n] : tela(s, i % W, i / W | 0); } };
  const cuerpo = capa('cuerpo' + k, largo ? CAPAS.ken : CAPAS.cuerpo); poner(cuerpo);
  // La barba respeta la luz de la cara: cada tono de piel pasa a un tono de pelo.
  const b = capa(barba + k, CAPAS.barba[(barba === 'de 3 días' ? 'tupida' : barba) + k]);
  if (b) for (let i = 0; i < b.length; i++) if (b[i] && cuerpo[i]?.[0] === 's') { const x = i % W, y = i / W | 0, n = +cuerpo[i][1];
    out[i] = barba === 'de 3 días' ? mezcla(piel[n], hc[1], (x + y) % 2 ? .42 : .2) : hc[Math.max(0, Math.min(3, (n >> 1) + ((x * 7 + y * 3) % 5 === 0 ? 1 : 0)))]; }
  if (!largo) poner(capa('pelo' + pelo, CAPAS.pelo[pelo]));
  if (vin && !gorra) poner(capa('vincha' + k, CAPAS['vincha' + k]));
  if (ojos !== 'nada') poner(capa('ojos' + ojos + k, CAPAS.ojos[ojos + k] || CAPAS.ojos[ojos]));
  poner(capa('prop' + t.prop, CAPAS.prop[TRAITS.prop.opts[t.prop ?? 0]]));
  return out;
}

// Recortes: la cara (avatares chicos) y el busto entero (paneles y pantalla VS).
const CARA = [18, 6, 78, 78], ENTERO = [0, 0, W, H];
const listas = new Map();
function imagen(t, [x0, y0, w, h], fondo) {
  const clave = JSON.stringify([t, x0, w, fondo]); if (listas.has(clave)) return listas.get(clave);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (fondo) { const f = BGS[t.bg] ?? BGS[0], d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, luz(f, .55)); d.addColorStop(1, f); g.fillStyle = d; g.fillRect(0, 0, w, h); }
  const o = figura(t); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = o[(y + y0) * W + x + x0]; if (p) { g.fillStyle = p; g.fillRect(x, y, 1, 1); } }
  const u = c.toDataURL(); listas.set(clave, u); return u;
}
const img = (u, cls) => `<img class="${cls}" src="${u}" alt="" draggable="false">`;
export const cara = t => img(imagen(t, CARA, true), 'avsf');
export const busto = t => img(imagen(t, ENTERO, false), 'avsf-b');
