// Suma a cada carta de data/cubos/*.json su costo de maná ("m", ej "{1}{U}{U}") y colores ("c", ej "UR"),
// usando la API pública de Scryfall (/cards/collection, 75 cartas por pedido, con pausa entre pedidos).
// Uso: node tools/mana.mjs
import fs from 'fs';
const DIR = new URL('../data/cubos/', import.meta.url);
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'cubo-app/1.0' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const files = JSON.parse(fs.readFileSync(new URL('index.json', DIR))).map(x => x.id);
const cache = new Map();
for (const id of files) {
  const f = new URL(id + '.json', DIR), cube = JSON.parse(fs.readFileSync(f));
  const need = [...new Set(cube.cards.map(c => c.i).filter(i => i && !cache.has(i)))];
  for (let k = 0; k < need.length; k += 75) {
    const r = await fetch('https://api.scryfall.com/cards/collection', { method: 'POST', headers: H, body: JSON.stringify({ identifiers: need.slice(k, k + 75).map(id => ({ id })) }) });
    if (!r.ok) throw new Error('Scryfall ' + r.status);
    const j = await r.json();
    for (const c of j.data) {
      const face = c.card_faces?.[0];
      cache.set(c.id, { m: c.mana_cost ?? face?.mana_cost ?? '', c: (c.colors ?? face?.colors ?? []).join('') });
    }
    await sleep(120);
  }
  let miss = 0;
  for (const c of cube.cards) { const x = cache.get(c.i); if (!x) { miss++; continue; } c.m = x.m; c.c = x.c; }
  fs.writeFileSync(f, JSON.stringify(cube));
  console.log(id, cube.cards.length, 'cartas, sin datos:', miss);
}
