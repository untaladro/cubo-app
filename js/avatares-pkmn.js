// Avatares del tema Pokémon: los 151 de Rojo y Azul, de frente y de espaldas, con las paletas del Super Game Boy.
// tools/pokemon.py arma las dos hojas en cuatro grises (temas/pokemon/frentes.png y espaldas.png); el color se pone acá, como lo hacía el Super Game Boy.
// Lo elegido se guarda en avatar.pk. De cada uno: nombre, tipo y paleta, y dónde está la cara en el dibujo de 56×56 [x, y, lado].
const DEX = `Bulbasaur p6 9,22,28|Ivysaur p6 10,20,26|Venusaur p6 2,24,32|Charmander f2 10,15,24|Charmeleon f2 19,10,24|Charizard f2 4,12,28|
Squirtle a3 9,20,22|Wartortle a3 14,10,24|Blastoise a3 13,0,24|Caterpie b6 15,27,22|Metapod b6 19,18,26|Butterfree b3 2,2,36|
Weedle b8 12,18,24|Kakuna b8 17,16,24|Beedrill b8 10,8,28|Pidgey n5 14,24,24|Pidgeotto n5 4,10,26|Pidgeot n5 1,22,26|
Rattata n9 10,20,28|Raticate n9 4,10,28|Spearow n5 13,21,24|Fearow n5 2,4,28|Ekans v4 14,19,24|Arbok v4 4,1,38|
Pikachu e8 10,16,26|Raichu e8 17,0,26|Sandshrew t5 10,18,26|Sandslash t5 4,18,28|Nidoran♀ v1 9,27,24|Nidorina v1 3,19,28|
Nidoqueen v1 1,0,30|Nidoran♂ v4 14,20,26|Nidorino v4 9,13,26|Nidoking v4 6,3,30|Clefairy n7 12,19,26|Clefable n7 9,10,28|
Vulpix f2 4,10,26|Ninetales f8 1,0,26|Jigglypuff n7 10,22,28|Wigglytuff n7 13,8,30|Zubat v1 13,15,26|Golbat v1 13,6,30|
Oddish p6 13,22,28|Gloom p2 12,14,30|Vileplume p2 6,6,36|Paras b2 16,24,28|Parasect b2 2,0,44|Venonat b4 11,20,32|
Venomoth b4 4,16,28|Diglett t5 13,25,26|Dugtrio t5 12,14,34|Meowth n8 14,21,26|Persian n8 1,0,27|Psyduck a8 8,15,26|
Golduck a3 12,2,28|Mankey l5 14,19,28|Primeape l5 13,10,30|Growlithe f5 19,15,26|Arcanine f2 5,0,27|Poliwag a1 16,20,30|
Poliwhirl a1 14,8,32|Poliwrath a1 8,0,40|Abra s8 15,17,28|Kadabra s8 14,9,28|Alakazam s8 13,6,30|Machop l9 17,15,28|
Machoke l9 15,4,28|Machamp l9 13,14,26|Bellsprout p6 16,14,24|Weepinbell p6 10,14,34|Victreebel p6 6,0,32|Tentacool a3 14,15,28|
Tentacruel a3 14,8,30|Geodude r9 17,22,28|Graveler r9 14,14,30|Golem r9 13,24,28|Ponyta f2 5,11,26|Rapidash f2 28,2,28|
Slowpoke a7 10,28,28|Slowbro a7 27,0,28|Magnemite e9 17,21,26|Magneton e9 14,7,28|Farfetch'd n5 9,12,28|Doduo n5 11,16,30|
Dodrio n5 9,1,34|Seel a1 5,17,28|Dewgong a1 6,14,26|Grimer v4 11,19,32|Muk v4 6,13,34|Shellder a9 12,24,30|
Cloyster a9 12,13,32|Gastly g4 4,10,36|Haunter g4 8,10,34|Gengar g4 10,11,30|Onix r9 9,1,28|Drowzee s8 16,8,28|
Hypno s8 14,1,30|Krabby a2 14,15,28|Kingler a2 14,22,28|Voltorb e8 15,22,27|Electrode e8 10,17,36|Exeggcute p7 30,26,26|
Exeggutor p6 11,13,28|Cubone t9 12,17,26|Marowak t9 11,10,26|Hitmonlee l5 28,1,28|Hitmonchan l5 15,7,27|Lickitung n7 6,10,28|
Koffing v4 12,16,32|Weezing v4 9,9,36|Rhyhorn t9 1,14,32|Rhydon t9 4,4,30|Chansey n7 20,7,28|Tangela p1 10,14,30|
Kangaskhan n5 3,0,30|Horsea a3 9,23,25|Seadra a3 13,17,28|Goldeen a2 9,12,30|Seaking a2 20,20,30|Staryu a2 12,16,32|
Starmie a9 8,14,34|Mr. Mime s7 13,11,28|Scyther b6 13,14,28|Jynx h0 13,8,28|Electabuzz e8 13,9,28|Magmar f2 14,9,28|
Pinsir b5 15,17,28|Tauros n9 27,0,28|Magikarp a2 3,18,34|Gyarados a1 0,6,40|Lapras a3 1,0,27|Ditto n9 17,19,28|
Eevee n9 11,19,27|Vaporeon a3 23,14,28|Jolteon e8 5,14,27|Flareon f2 12,10,30|Porygon n9 9,11,26|Omanyte r1 14,26,29|
Omastar r1 11,22,32|Kabuto r5 14,18,32|Kabutops r5 14,9,30|Aerodactyl r9 1,22,30|Snorlax n7 14,0,40|Articuno h1 14,4,28|
Zapdos e8 2,6,44|Moltres f2 18,8,28|Dratini d9 13,16,26|Dragonair d1 2,9,27|Dragonite d5 2,1,28|Mewtwo s0 0,1,28|
Mew s0 15,21,26`.split(/\|\n?/);
const TIPOS = { n: 'Normal', f: 'Fuego', a: 'Agua', p: 'Planta', e: 'Eléctrico', s: 'Psíquico', l: 'Lucha', v: 'Veneno', t: 'Tierra', b: 'Bicho', r: 'Roca', h: 'Hielo', g: 'Fantasma', d: 'Dragón' };
// [claro, medio, oscuro, línea]: MEWMON, BLUEMON, REDMON, CYANMON, PURPLEMON, BROWNMON, GREENMON, PINKMON, YELLOWMON y GRAYMON.
const PALETAS = [['#ffeeff', '#f6b48b', '#83739c'], ['#ffeeff', '#94a4de', '#5a7bbd'], ['#ffeeff', '#ffa452', '#d55231'], ['#ffeeff', '#accdee', '#739ccd'], ['#ffeeff', '#deb4c5', '#ac7bbd'],
  ['#ffeeff', '#e6a47b', '#ac734a'], ['#ffeeff', '#a4d583', '#4aa45a'], ['#ffeeff', '#f6b4c5', '#e67bac'], ['#ffeeff', '#ffe673', '#d5a400'], ['#ffeeff', '#d5acb4', '#7b7b94']].map(p => [...p, '#181010']);
const POKES = DEX.map((l, i) => { const [, nombre, t, p, cara] = /^(.+) ([a-z])(\d) ([\d,]+)$/.exec(l); return { i, nombre, t, p: +p, cara: cara.split(',').map(Number) }; });
const T = Object.keys(TIPOS), DE = Object.fromEntries(T.map(t => [t, POKES.filter(q => q.t === t)]));

export const CLAVE = 'pk';
export const RASGOS = { t: { label: 'Tipo', opts: T.map(t => TIPOS[t]) }, ...Object.fromEntries(T.map(t => [t + 'p', { label: 'Pokémon', opts: DE[t].map(q => q.nombre) }])), c: { label: 'Color', colors: [null, ...PALETAS.map(p => p[2])], nulo: 'original' } };
const K = Object.keys(RASGOS), largo = k => (RASGOS[k].opts || RASGOS[k].colors).length;
export const claves = t => ['t', T[t.t] + 'p', 'c'];

// Con cuál arranca cada uno: Taladro con los taladros de Beedrill, Ash con Pikachu, Goma con el que se estira, Portería con el que hace paredes…
const INICIAL = { Taladro: 'Beedrill', Raka: 'Dragonite', Ash: 'Pikachu', Goma: 'Ditto', LR: 'Lapras', Maxi: 'Machamp', Breas: 'Arcanine', Turro: 'Meowth', Gugu: 'Jigglypuff', Porter: 'Machoke', Teta: 'Snorlax', Chori: 'Charizard', Julito: 'Bulbasaur',
  Luggah: 'Slowbro', Shimmy: 'Hitmonlee', Porteria: 'Mr. Mime', Manu: 'Gengar', Bachi: 'Butterfree', Chino: 'Scyther', Mardia: 'Magmar', FKG: 'Mewtwo', Pedi: 'Psyduck', Javi: 'Blastoise', Roli: 'Poliwrath', Veiker: 'Venusaur' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
const con = q => ({ ...Object.fromEntries(K.map(k => [k, 0])), t: T.indexOf(q.t), [q.t + 'p']: DE[q.t].indexOf(q) });
const inicial = m => { const nick = m?.nick || '?'; return con(POKES.find(q => q.nombre === INICIAL[nick]) || POKES[azar(nick)(151)]); };
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.pk || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => ({ ...con(POKES[Math.floor(Math.random() * 151)]), c: Math.random() < .25 ? 1 + Math.floor(Math.random() * PALETAS.length) : 0 });

// ---------- dibujo ----------
const hoja = u => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = () => no(new Error('No bajó ' + u)); i.src = u; });
let frentes, espaldas;
export const listo = typeof Image === 'undefined' ? null : Promise.all([hoja('temas/pokemon/frentes.png'), hoja('temas/pokemon/espaldas.png')]).then(([f, e]) => { frentes = f; espaldas = e; });
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), claro = h => `rgb(${rgb(h).map(v => Math.round(v + (255 - v) * .5)).join()})`;
const cual = t => { const q = DE[T[t.t]][t[T[t.t] + 'p']]; return [q, PALETAS[t.c ? t.c - 1 : q.p]]; };
const listas = new Map();
function figura(q, pal, deEspaldas, fondo) {
  const k = [q.i, pal[2], deEspaldas, fondo].join(); if (listas.has(k)) return listas.get(k);
  const l = deEspaldas ? 28 : 56, c = document.createElement('canvas'); c.width = c.height = l; const x = c.getContext('2d', { willReadFrequently: true }), p = pal.map(rgb);
  x.drawImage(deEspaldas ? espaldas : frentes, q.i % 16 * l, Math.floor(q.i / 16) * l, l, l, 0, 0, l, l); const im = x.getImageData(0, 0, l, l), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const v = p[3 - Math.round(d[i] / 85)]; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; }
  x.putImageData(im, 0, 0); if (fondo) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = claro(pal[1]); x.fillRect(0, 0, l, l); }
  const u = c.toDataURL(); listas.set(k, u); if (listas.size > 260) listas.delete(listas.keys().next().value); return u;
}
// La cara es el mismo dibujo agrandado: donde hay lugar (el ganador, el VS) el estilo le saca el aumento y se ve entero.
export function cara(_, m) {
  const [q, pal] = cual(rasgos(m)), [x, y, s] = q.cara, o = v => (Math.min(v, 56 - s) / (56 - s) * 100).toFixed(1);
  return `<img class="avsf avmg" src="${figura(q, pal, false, true)}" style="--k:${(56 / s).toFixed(3)};--o:${o(x)}% ${o(y)}%" alt="" draggable="false">`;
}
export const busto = (_, m) => { const [q, pal] = cual(rasgos(m)); return `<img class="avtn" src="${figura(q, pal, false, false)}" alt="" draggable="false">`; };
export const color = m => cual(rasgos(m))[1][2];
// Para la batalla: de frente si es el rival, de espaldas si sos vos, como en el juego. Y los colores y el tipo para la ficha de cada uno.
export const estilo = m => { const [q, pal] = cual(rasgos(m)); if (!frentes) return ''; return `--pf:url(${figura(q, pal, false, false)});--pb:url(${figura(q, pal, true, false)});--p1:${claro(pal[1])};--p2:${pal[1]};--p3:${pal[2]};--tipo:"${TIPOS[q.t]}"`; };
