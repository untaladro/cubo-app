// Daditos: reglas compartidas entre la pantalla y el simulador de pruebas (el servidor tiene las suyas en SQL).
// Se canta "hay N de X" sobre todos los dados de la mesa, sin comodines. El siguiente canta más cantidad,
// o la misma cantidad de un número más alto, o desconfía.

export const CARAS = [null, ['as', 'ases'], ['dos', 'dos'], ['tres', 'treses'], ['cuatro', 'cuatros'], ['cinco', 'cincos'], ['seis', 'seis']];
export const canto = (q, v) => `${q} ${CARAS[v][q === 1 ? 0 : 1]}`;

export const valida = (pq, pv, q, v, total) => Number.isInteger(q) && v >= 1 && v <= 6 && q >= 1 && q <= total
  && (pq == null || q > pq || (q === pq && v > pv));

// El canto más chico que sube al anterior, para arrancar el selector ahí.
export const minimo = (pq, pv) => pq == null ? [1, 2] : pv < 6 ? [pq, pv + 1] : [pq + 1, 1];

export const cuenta = (todos, v) => Object.values(todos || {}).flat().filter(x => x === v).length;

// Siguiente jugador con dados, después de la posición i (desde 1, como en la base).
export function sig(dados, i) {
  const n = dados.length;
  for (let k = 1; k <= n; k++) { const j = ((i - 1 + k) % n) + 1; if (dados[j - 1] > 0) return j; }
  return null;
}

export const total = dados => dados.reduce((a, b) => a + b, 0);
export const vivos = dados => dados.filter(n => n > 0).length;
