// Ficha de carta: lo que no es pantalla (se prueba en tests/fichas.test.mjs).
// Todo el contenido de reglas sale de Scryfall (texto Oracle, rulings oficiales, cartas de ayuda):
// acá no se escribe ninguna regla a mano. Solo se arman búsquedas y el mapa de las mazmorras.

// Mazmorra: cada renglón del texto Oracle es "Sala — efecto. (Leads to: Sala A, Sala B)".
export function salas(oracle) {
  const out = [];
  for (const l of String(oracle || '').split('\n')) {
    const m = l.match(/^(.+?) — (.+?)(?: \(Leads to: (.+)\))?$/);
    if (m) out.push({ n: m[1].trim(), t: m[2].trim(), sig: m[3] ? m[3].split(',').map(x => x.trim()) : [] });
  }
  // Nivel de cada sala: distancia desde la entrada (la primera).
  const by = new Map(out.map(s => [s.n, s])), cola = out.length ? [out[0]] : [];
  if (out.length) out[0].nivel = 0;
  while (cola.length) { const s = cola.shift(); for (const n of s.sig) { const x = by.get(n); if (x && x.nivel == null) { x.nivel = s.nivel + 1; cola.push(x); } } }
  return out.filter(s => s.nivel != null);
}

// Palabras para buscar por mecánica en castellano (solo nombres, para encontrar las cartas).
const ALIAS = [
  [/^The Monarch$/, 'monarca'], [/Undercity|The Initiative/, 'iniciativa mazmorra'], [/^The Ring/, 'anillo'],
  [/^Day \/\/ Night$/, 'día dia noche'], [/^City's Blessing$/, 'bendición bendicion ciudad'], [/^On an Adventure$/, 'aventura'],
  [/^Treasure$/, 'tesoro'], [/^Clue$/, 'pista'], [/^Food$/, 'comida'], [/^Blood$/, 'sangre'], [/Emblem/, 'emblema'],
];
export const VENTURE = /venture into the dungeon/i;
export function textoBusqueda(ficha, ayudas = {}) {
  if (!ficha) return '';
  const rel = ficha.r.map(id => ayudas[id]).filter(Boolean);
  const alias = rel.flatMap(a => ALIAS.filter(([re]) => re.test(a.n) || re.test(a.f[0].t)).map(([, w]) => w));
  const txt = ficha.f.map(f => f.n + ' ' + f.t + ' ' + f.o).join(' ');
  if (VENTURE.test(txt)) alias.push('mazmorra venture');
  if (ficha.d) alias.push('dorso transforma doble cara');
  if (rel.some(a => /Token/.test(a.f[0].t))) alias.push('ficha token');
  return (txt + ' ' + ficha.k.join(' ') + ' ' + rel.map(a => a.n).join(' ') + ' ' + alias.join(' ')).toLowerCase();
}
const sinTildes = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const coincide = (texto, q) => sinTildes(q.trim().toLowerCase()).split(/\s+/).filter(Boolean).every(w => sinTildes(texto).includes(w));

// Mazmorras que se muestran para una carta: Undercity si da la iniciativa; las de papel si dice "venture into the dungeon".
export function mazmorrasDe(ficha, ayudas) {
  const ds = Object.values(ayudas || {}).filter(a => /Dungeon/.test(a.f[0].t));
  const rel = new Set(ficha?.r || []);
  const propias = Object.entries(ayudas || {}).filter(([id, a]) => rel.has(id) && /Dungeon/.test(a.f[0].t)).map(([, a]) => a);
  const venture = ficha && VENTURE.test(ficha.f.map(f => f.o).join(' '))
    ? ds.filter(a => !/Undercity/.test(a.n) && salas(a.f[0].o).some(s => s.sig.length)) : [];
  return [...new Set([...propias, ...venture])];
}

// Rulings oficiales (Scryfall), guardados en el celu 30 días.
const RK = 'cubo-rulings', MES = 30 * 864e5;
export async function rulings(id, f = fetch) {
  let box = {}; try { box = JSON.parse(localStorage.getItem(RK) || '{}'); } catch {}
  if (box[id] && Date.now() - box[id].t < MES) return box[id].r;
  const r = await f(`https://api.scryfall.com/cards/${id}/rulings`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('Scryfall no contestó');
  const out = (await r.json()).data.map(x => ({ d: x.published_at, s: x.source, c: x.comment }));
  box[id] = { t: Date.now(), r: out };
  try { localStorage.setItem(RK, JSON.stringify(box)); } catch {}
  return out;
}
// Texto impreso en castellano (de alguna impresión en español), si existe.
export async function textoEs(nombre, f = fetch) {
  const q = encodeURIComponent(`!"${nombre}" lang:es`);
  const r = await f(`https://api.scryfall.com/cards/search?q=${q}&unique=prints`, { headers: { Accept: 'application/json' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('Scryfall no contestó');
  const c = (await r.json()).data.find(x => x.printed_text || x.card_faces?.some(y => y.printed_text));
  if (!c) return null;
  return { set: c.set_name, caras: (c.card_faces || [c]).map(y => ({ n: y.printed_name || y.name, t: y.printed_type_line || y.type_line, o: y.printed_text || '' })) };
}
