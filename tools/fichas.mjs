// Arma la "ficha" de cada carta de data/cubos/*.json con datos oficiales de Scryfall (API pública):
// texto Oracle de cada cara, si tiene dorso, palabras clave, y las cartas relacionadas (fichas, emblemas,
// mazmorras y cartas de ayuda como The Monarch o Undercity // The Initiative).
// Escribe data/fichas/<cubo>.json (por carta) y data/fichas/ayudas.json (las relacionadas y las mazmorras).
// Nada se escribe a mano: todo sale de Scryfall. Los rulings no se guardan: la app los pide al abrir la carta.
// Uso: node tools/fichas.mjs
import fs from 'fs';
const DIR = new URL('../data/cubos/', import.meta.url), OUT = new URL('../data/fichas/', import.meta.url);
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'cubo-app/1.0' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

async function coleccion(ids) {
  const out = [];
  for (let k = 0; k < ids.length; k += 75) {
    let r;
    for (let t = 0; t < 5; t++) { // si Scryfall pide calma (429), se espera y se reintenta
      r = await fetch('https://api.scryfall.com/cards/collection', { method: 'POST', headers: H, body: JSON.stringify({ identifiers: ids.slice(k, k + 75).map(id => ({ id })) }) });
      if (r.status !== 429) break; await sleep(2000 * (t + 1));
    }
    if (!r.ok) throw new Error('Scryfall ' + r.status);
    out.push(...(await r.json()).data); await sleep(300);
  }
  return out;
}
const caras = c => (c.card_faces || [c]).map(f => ({ n: f.name, t: f.type_line || c.type_line || '', o: f.oracle_text || '', m: f.mana_cost || '' }));
// Tiene imagen de dorso propia (transformables, modales, etc.), no las partidas ni las aventuras.
const dorso = c => !!(c.card_faces?.length > 1 && c.card_faces[1].image_uris);
const esAyuda = p => /Token|Emblem|Dungeon|\bCard\b/.test(p.type_line) || ['token', 'meld_part', 'meld_result'].includes(p.component);

const ayudas = new Map();
const files = JSON.parse(fs.readFileSync(new URL('index.json', DIR))).map(x => x.id);
for (const id of files) {
  const cube = JSON.parse(fs.readFileSync(new URL(id + '.json', DIR)));
  const ids = [...new Set(cube.cards.map(c => c.i).filter(Boolean))];
  const fichas = {};
  for (const c of await coleccion(ids)) {
    const rel = (c.all_parts || []).filter(p => p.id !== c.id && p.name !== c.name && esAyuda(p)).map(p => p.id);
    rel.forEach(r => ayudas.set(r, null));
    fichas[c.id] = { f: caras(c), d: dorso(c), k: c.keywords || [], r: [...new Set(rel)], u: c.scryfall_uri.split('?')[0] };
  }
  fs.writeFileSync(new URL(id + '.json', OUT), JSON.stringify(fichas));
  console.log(id, Object.keys(fichas).length, 'cartas');
}
// Las mazmorras de "venture into the dungeon" (las de papel) siempre van, aunque ninguna carta las enlace.
const r = await fetch('https://api.scryfall.com/cards/search?q=' + encodeURIComponent('t:dungeon -is:digital'), { headers: H });
for (const c of (await r.json()).data) ayudas.set(c.id, null);
const out = {};
for (const c of await coleccion([...ayudas.keys()])) out[c.id] = { n: c.name, f: caras(c), d: dorso(c), u: c.scryfall_uri.split('?')[0] };
fs.writeFileSync(new URL('ayudas.json', OUT), JSON.stringify(out));
console.log('ayudas', Object.keys(out).length, Object.values(out).filter(x => /Dungeon/.test(x.f[0].t)).map(x => x.n).join(', '));
