// Avatares del tema Magic 93/94: cada cubero es una criatura de Alpha, Arabian Nights, Antiquities o Legends, con el marco de su color.
// tools/magic.py arma los dibujos (temas/magic/criaturas, uno por criatura: cada celu baja solo los que ve) y las piezas de los marcos.
// Lo elegido se guarda en avatar.mg. De cada criatura: nombre y dónde está la cara en el dibujo [x, y, lado], sobre un ancho de 216.
const COLORES = {
  w: { nombre: 'Blanco', de: { 'serra-angel': ['Serra Angel', 112, 64, 66], 'savannah-lions': ['Savannah Lions', 135, 45, 90], 'white-knight': ['White Knight', 148, 38, 76], 'benalish-hero': ['Benalish Hero', 125, 48, 84],
    'northern-paladin': ['Northern Paladin', 110, 45, 88], 'samite-healer': ['Samite Healer', 115, 62, 76], 'mesa-pegasus': ['Mesa Pegasus', 105, 75, 110], 'pearled-unicorn': ['Pearled Unicorn', 170, 40, 80], 'veteran-bodyguard': ['Veteran Bodyguard', 160, 46, 90],
    'king-suleiman': ['King Suleiman', 105, 46, 84], camel: ['Camel', 62, 96, 84], 'war-elephant': ['War Elephant', 90, 51, 100], 'akron-legionnaire': ['Akron Legionnaire', 102, 32, 68], 'osai-vultures': ['Osai Vultures', 60, 52, 92] } },
  u: { nombre: 'Azul', de: { 'prodigal-sorcerer': ['Prodigal Sorcerer', 95, 70, 110], 'mahamoti-djinn': ['Mahamoti Djinn', 165, 38, 76], 'lord-of-atlantis': ['Lord of Atlantis', 55, 50, 80], 'merfolk-of-the-pearl-trident': ['Merfolk of the Pearl Trident', 85, 90, 100],
    clone: ['Clone', 60, 38, 76], 'vesuvan-doppelganger': ['Vesuvan Doppelganger', 75, 46, 76], 'pirate-ship': ['Pirate Ship', 110, 71, 130], 'serendib-efreet': ['Serendib Efreet', 110, 38, 76], 'serendib-djinn': ['Serendib Djinn', 85, 61, 90],
    'sage-of-latnam': ['Sage of Lat-Nam', 135, 36, 72], 'azure-drake': ['Azure Drake', 125, 95, 130], 'giant-tortoise': ['Giant Tortoise', 55, 37, 74], 'psionic-entity': ['Psionic Entity', 125, 80, 130], 'time-elemental': ['Time Elemental', 95, 72, 130] } },
  b: { nombre: 'Negro', de: { 'juzam-djinn': ['Juzám Djinn', 140, 70, 100], 'sengir-vampire': ['Sengir Vampire', 110, 70, 120], 'hypnotic-specter': ['Hypnotic Specter', 105, 45, 80], 'lord-of-the-pit': ['Lord of the Pit', 105, 70, 120], nightmare: ['Nightmare', 85, 50, 84],
    'royal-assassin': ['Royal Assassin', 68, 42, 64], 'black-knight': ['Black Knight', 145, 35, 70], 'plague-rats': ['Plague Rats', 48, 134, 76], 'zombie-master': ['Zombie Master', 143, 66, 80], 'drudge-skeletons': ['Drudge Skeletons', 112, 34, 68],
    'khabal-ghoul': ['Khabál Ghoul', 122, 52, 84], elhajjaj: ['El-Hajjâj', 105, 75, 130], 'junun-efreet': ['Junún Efreet', 157, 57, 90], 'priest-of-yawgmoth': ['Priest of Yawgmoth', 80, 50, 90] } },
  r: { nombre: 'Rojo', de: { 'shivan-dragon': ['Shivan Dragon', 170, 50, 92], 'goblin-king': ['Goblin King', 118, 75, 110], 'dragon-whelp': ['Dragon Whelp', 105, 60, 96], 'kird-ape': ['Kird Ape', 93, 75, 100], 'keldon-warlord': ['Keldon Warlord', 128, 50, 90],
    'uthden-troll': ['Uthden Troll', 110, 51, 90], 'hurloon-minotaur': ['Hurloon Minotaur', 85, 85, 120], 'gray-ogre': ['Gray Ogre', 108, 50, 84], 'stone-giant': ['Stone Giant', 100, 40, 80], 'twoheaded-giant-of-foriys': ['Two-Headed Giant of Foriys', 133, 65, 100],
    'ironclaw-orcs': ['Ironclaw Orcs', 115, 80, 130], 'ali-from-cairo': ['Ali from Cairo', 140, 70, 110], atog: ['Atog', 110, 80, 120], 'dwarven-warriors': ['Dwarven Warriors', 145, 65, 110] } },
  g: { nombre: 'Verde', de: { 'force-of-nature': ['Force of Nature', 143, 63, 80], 'craw-wurm': ['Craw Wurm', 135, 90, 120], 'birds-of-paradise': ['Birds of Paradise', 85, 95, 110], 'llanowar-elves': ['Llanowar Elves', 85, 85, 140], 'erhnam-djinn': ['Erhnam Djinn', 158, 50, 76],
    'grizzly-bears': ['Grizzly Bears', 78, 50, 84], fungusaur: ['Fungusaur', 125, 70, 110], 'elvish-archers': ['Elvish Archers', 80, 40, 76], 'verduran-enchantress': ['Verduran Enchantress', 88, 85, 90], 'gaeas-liege': ["Gaea's Liege", 145, 72, 110],
    'ironroot-treefolk': ['Ironroot Treefolk', 105, 40, 80], 'ley-druid': ['Ley Druid', 140, 75, 110], 'rabid-wombat': ['Rabid Wombat', 95, 60, 120], 'durkwood-boars': ['Durkwood Boars', 60, 85, 120] } },
  a: { nombre: 'Artefacto', de: { juggernaut: ['Juggernaut', 135, 55, 110], 'obsianus-golem': ['Obsianus Golem', 100, 75, 110], 'living-wall': ['Living Wall', 110, 80, 150], triskelion: ['Triskelion', 103, 38, 76], suchi: ['Su-Chi', 103, 60, 116], tetravus: ['Tetravus', 80, 85, 130],
    'dragon-engine': ['Dragon Engine', 105, 52, 100], 'yotian-soldier': ['Yotian Soldier', 145, 70, 110], 'brass-man': ['Brass Man', 130, 60, 116], shapeshifter: ['Shapeshifter', 138, 118, 90], 'grapeshot-catapult': ['Grapeshot Catapult', 58, 126, 90],
    'clay-statue': ['Clay Statue', 107, 55, 90], 'bronze-horse': ['Bronze Horse', 55, 55, 100], 'mishras-war-machine': ["Mishra's War Machine", 100, 85, 160] } },
  m: { nombre: 'Leyenda', de: { 'nicol-bolas': ['Nicol Bolas', 70, 45, 84], 'dakkon-blackblade': ['Dakkon Blackblade', 115, 60, 100], 'arcades-sabboth': ['Arcades Sabboth', 105, 60, 110], 'solkanar-the-swamp-king': ["Sol'kanar the Swamp King", 138, 50, 96], 'xira-arien': ['Xira Arien', 95, 45, 90],
    stangg: ['Stangg', 55, 60, 110], 'angus-mackenzie': ['Angus Mackenzie', 105, 48, 84], 'tetsuo-umezawa': ['Tetsuo Umezawa', 98, 35, 70], 'tor-wauki': ['Tor Wauki', 68, 75, 84], 'boris-devilboon': ['Boris Devilboon', 98, 72, 96], 'jacques-le-vert': ['Jacques le Vert', 60, 50, 96],
    'rasputin-dreamweaver': ['Rasputin Dreamweaver', 125, 55, 100], 'barktooth-warbeard': ['Barktooth Warbeard', 60, 50, 96], 'jedit-ojanen': ['Jedit Ojanen', 130, 35, 70], johan: ['Johan', 110, 65, 110], ragnar: ['Ragnar', 75, 52, 96], 'sunastian-falconer': ['Sunastian Falconer', 127, 42, 80], urdrago: ['Ur-Drago', 115, 75, 130] } },
};
const C = Object.keys(COLORES), U = Object.fromEntries(C.map(c => [c, Object.keys(COLORES[c].de)]));

export const CLAVE = 'mg';
export const RASGOS = { c: { label: 'Color', opts: C.map(c => COLORES[c].nombre) }, ...Object.fromEntries(C.map(c => [c + 'c', { label: 'Criatura', opts: Object.values(COLORES[c].de).map(x => x[0]) }])) };
const K = Object.keys(RASGOS), largo = k => RASGOS[k].opts.length;
export const claves = t => ['c', C[t.c] + 'c'];

// Con quién arranca cada uno: el que más se le parece, o el que hace juego con el apodo (Taladro el robot, Chori los jabalíes, Porteria el guardaespaldas).
const INICIAL = { Taladro: 'triskelion', Raka: 'nicol-bolas', Ash: 'twoheaded-giant-of-foriys', Goma: 'dwarven-warriors', LR: 'northern-paladin', Maxi: 'akron-legionnaire', Breas: 'ragnar', Turro: 'prodigal-sorcerer', Gugu: 'ali-from-cairo', Porter: 'stone-giant',
  Teta: 'king-suleiman', Chori: 'durkwood-boars', Julito: 'atog', Luggah: 'solkanar-the-swamp-king', Shimmy: 'azure-drake', Porteria: 'veteran-bodyguard', Manu: 'juzam-djinn', Bachi: 'ley-druid', Chino: 'hypnotic-specter', Mardia: 'black-knight',
  FKG: 'force-of-nature', Pedi: 'jedit-ojanen', Javi: 'shivan-dragon', Roli: 'hurloon-minotaur', Veiker: 'lord-of-atlantis' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
function inicial(m) {
  const nick = m?.nick || '?', n = azar(nick), t = Object.fromEntries(K.map(k => [k, n(largo(k))])), mio = INICIAL[nick];
  if (mio) { t.c = C.findIndex(c => U[c].includes(mio)); t[C[t.c] + 'c'] = U[C[t.c]].indexOf(mio); }
  return t;
}
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.mg || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => Object.fromEntries(K.map(k => [k, Math.floor(Math.random() * largo(k))]));

const DE = 'temas/magic/criaturas/', cual = t => U[C[t.c]][t[C[t.c] + 'c']];
// El marco del color de cada uno: textura, recuadro del texto y la tinta que se lee encima (en las blancas el nombre va en negro, como en las de verdad). Lo usan la carta y el lado de la partida.
export const estilo = m => { const c = C[rasgos(m).c]; return `--mt:var(--img-tela-${c});--mj:var(--img-caja-${c});--mx:${c === 'r' || c === 'g' ? '#fff' : '#17110b'}${c === 'w' ? ';--mn:#17110b;--ms:0 1px 0 #ffffffa6;--mv:#0000' : ''}`; };
export const listo = new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron las criaturas')); i.src = DE + 'triskelion.webp'; });
// La cara es el mismo dibujo, agrandado: el ancho entra en 216 y el alto en 174.
export function cara(_, m) {
  const t = rasgos(m), n = cual(t), [, x, y, s] = COLORES[C[t.c]].de[n], k = 174 / s, ox = Math.max(0, Math.min(42, x - 87)), o = (c, max) => { const v = Math.max(0, Math.min(max - s, c - s / 2)); return v; };
  const px = (o(x, 216) - ox) / (174 - s) * 100, py = o(y, 174) / (174 - s) * 100;
  return `<img class="avsf avdb avmg" src="${DE}${n}.webp" style="--p:${(ox / 42 * 100).toFixed(1)}%;--k:${k.toFixed(3)};--o:${px.toFixed(1)}% ${py.toFixed(1)}%" alt="" draggable="false">`;
}
export const busto = (_, m) => `<img class="avtn avdb" src="${DE}${cual(rasgos(m))}.webp" alt="" draggable="false">`;
