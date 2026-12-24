// Avatares del tema Caballeros del Zodíaco: 123 personajes de la serie, de las películas y los doce dorados de The Lost Canvas.
// tools/zodiaco.py arma los dibujos (temas/zodiaco: caras, bustos y gente, de cuerpo entero): cada celu baja solo los que ve.
// Lo elegido se guarda en avatar.cz. Cada bando tiene su color de cosmo, y cada uno pelea en su casa (temas/zodiaco/casas).
const GRUPOS = {
  d: { nombre: 'Oro', cosmo: '#ffc81e', de: { mu: 'Aries · Mu', aldebaran: 'Tauro · Aldebarán', saga: 'Géminis · Saga', mascara: 'Cáncer · Máscara de Muerte', aioria: 'Leo · Aioria', shaka: 'Virgo · Shaka', dohko: 'Libra · Dohko', milo: 'Escorpio · Milo', aioros: 'Sagitario · Aioros', shura: 'Capricornio · Shura', camus: 'Acuario · Camus', afrodita: 'Piscis · Afrodita' } },
  l: { nombre: 'Oro, siglo XVIII', cosmo: '#f0b429', de: { shionlc: 'Aries · Shion', hasgard: 'Tauro · Hasgard', aspros: 'Géminis · Aspros', manigoldo: 'Cáncer · Manigoldo', regulus: 'Leo · Regulus', asmita: 'Virgo · Asmita', dohkolc: 'Libra · Dohko', kardia: 'Escorpio · Kardia', sisifo: 'Sagitario · Sísifo', elcid: 'Capricornio · El Cid', degel: 'Acuario · Dégel', albafica: 'Piscis · Albafica' } },
  h: { nombre: 'Oro, herederos', cosmo: '#ffd75e', de: { kikiaries: 'Aries · Kiki', shion: 'Aries · Shion', kanon: 'Géminis · Kanon', ikkileo: 'Leo · Ikki', shunvirgo: 'Virgo · Shun', shiryulibra: 'Libra · Shiryu', seiyasagitario: 'Sagitario · Seiya', hyogaacuario: 'Acuario · Hyoga' } },
  b: { nombre: 'Bronce', cosmo: '#5cc8ff', de: { seiya: 'Seiya de Pegaso', shiryu: 'Shiryu del Dragón', hyoga: 'Hyoga del Cisne', shun: 'Shun de Andrómeda', ikki: 'Ikki del Fénix', jabu: 'Jabu del Unicornio', nachi: 'Nachi del Lobo', geki: 'Geki de la Osa', ban: 'Ban del León Menor', ichi: 'Ichi de la Hidra', june: 'June del Camaleón' } },
  p: { nombre: 'Plata', cosmo: '#c4d4f4', de: { marin: 'Marin del Águila', shaina: 'Shaina de Ofiuco', misty: 'Misty del Lagarto', moses: 'Moses de la Ballena', asterion: 'Asterion de los Lebreles', babel: 'Babel del Centauro', albiore: 'Albiore de Cefeo', algol: 'Algol de Perseo', dio: 'Dio de la Mosca', sirius: 'Sirius del Can Mayor', capella: 'Capella del Cochero', jamian: 'Jamian del Cuervo', dante: 'Dante del Cerbero', aracne: 'Aracne de la Tarántula', orfeo: 'Orfeo de Lira', tolomeo: 'Tolomeo de la Flecha', shiva: 'Shiva del Pavo Real', agora: 'Ágora del Loto', algheti: 'Algheti de Hércules', cristal: 'Maestro Cristal' } },
  s: { nombre: 'Isla de la Reina Muerte', cosmo: '#a78bff', de: { pegasonegro: 'Pegaso negro', dragonnegro: 'Dragón negro', andromedanegro: 'Andrómeda negro', fenixnegro: 'Fénix negro', jango: 'Jango' } },
  m: { nombre: 'Marinos', cosmo: '#37dcc0', de: { poseidon: 'Poseidón', dragonmarino: 'Dragón Marino', sorrento: 'Sorrento de Sirena', krishna: 'Krishna de Crisaor', isaac: 'Isaac de Kraken', kasa: 'Kasa de Lymnades', io: 'Io de Escila', baian: 'Baian de Caballo Marino', tetis: 'Tetis de Sirena' } },
  a: { nombre: 'Asgard', cosmo: '#a6e6ff', de: { hilda: 'Hilda de Polaris', siegfried: 'Siegfried de Dubhe', hagen: 'Hagen de Merak', thor: 'Thor de Phecda', alberich: 'Alberich de Megrez', fenrir: 'Fenrir de Alioth', mime: 'Mime de Benetnasch', syd: 'Syd de Mizar', bud: 'Bud de Alcor', durval: 'Durval' } },
  e: { nombre: 'Espectros', cosmo: '#c07aff', de: { hades: 'Hades', pandora: 'Pandora', radamanthys: 'Radamanthys', aiacos: 'Aiacos', minos: 'Minos', hypnos: 'Hypnos', thanatos: 'Thanatos', caronte: 'Caronte', myu: 'Myu', queen: 'Queen', sylphid: 'Sylphid', niobe: 'Niobe', raimi: 'Raimi', gigant: 'Gigant', phlegyas: 'Phlegyas', stand: 'Stand', zelos: 'Zelos', lune: 'Lune', valentine: 'Valentine', faraon: 'Faraón', iwan: 'Iwan', gordon: 'Gordon',
    shionespectro: 'Shion espectro', camusespectro: 'Camus espectro', shuraespectro: 'Shura espectro', afroditaespectro: 'Afrodita espectro' } },
  o: { nombre: 'Santuario', cosmo: '#ffe9b0', de: { atenea: 'Saori', ateneaarmada: 'Atenea', patriarca: 'El Patriarca', docrates: 'Docrates', cassios: 'Cassios', abel: 'Abel', jaga: 'Jaga de Orión', maya: 'Maya de Sagitta', orfeofantasma: 'Orfeo fantasma', christ: 'Christ de la Cruz del Sur' } },
};
const G = Object.keys(GRUPOS), U = Object.fromEntries(G.map(g => [g, Object.keys(GRUPOS[g].de)])), TODOS = G.flatMap(g => U[g].map(x => [g, x]));

export const CLAVE = 'cz';
export const RASGOS = { t: { label: 'Bando', opts: G.map(g => GRUPOS[g].nombre) }, ...Object.fromEntries(G.map(g => [g + 'p', { label: 'Caballero', opts: Object.values(GRUPOS[g].de) }])) };
const K = Object.keys(RASGOS), largo = k => RASGOS[k].opts.length;
export const claves = t => ['t', G[t.t] + 'p'];

// Con quién arranca cada uno. Raka, que es el Admin, con el que manda en el Santuario.
const INICIAL = { Taladro: 'milo', Teta: 'kardia', Manu: 'shura', FKG: 'camus', Luggah: 'afrodita', Roli: 'albafica', Julito: 'afroditaespectro', Breas: 'mu', Pedi: 'shion', Chori: 'kikiaries', Mardia: 'aldebaran', Turro: 'saga', Goma: 'kanon', Chino: 'aioria', Porteria: 'shaka', Gugu: 'shunvirgo', Shimmy: 'mascara',
  Raka: 'patriarca', Ash: 'seiya', LR: 'shiryu', Maxi: 'ikki', Porter: 'hyoga', Bachi: 'shun', Javi: 'poseidon', Veiker: 'radamanthys' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
const con = ([g, x]) => ({ ...Object.fromEntries(K.map(k => [k, 0])), t: G.indexOf(g), [g + 'p']: U[g].indexOf(x) });
const inicial = m => { const nick = m?.nick || '?'; return con(TODOS.find(q => q[1] === INICIAL[nick]) || TODOS[azar(nick)(TODOS.length)]); };
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.cz || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => con(TODOS[Math.floor(Math.random() * TODOS.length)]);

// La casa de cada uno: los de oro, la de su signo; los demás, el lugar de donde vienen.
const SIGNO = { Aries: 'aries', Tauro: 'tauro', 'Géminis': 'geminis', 'Cáncer': 'cancer', Leo: 'leo', Virgo: 'virgo', Libra: 'libra', Escorpio: 'escorpio', Sagitario: 'sagitario', Capricornio: 'capricornio', Acuario: 'acuario', Piscis: 'piscis' };
const DE_BANDO = { b: 'torneo', p: 'estrella', s: 'reinamuerte', m: 'mar', a: 'asgard', e: 'castillo', o: 'patriarca' };
const CASA = { shiryu: 'rozan', hyoga: 'siberia', shun: 'andromeda', june: 'andromeda', albiore: 'andromeda', ikki: 'reinamuerte', cristal: 'siberia', hilda: 'odin', hades: 'eliseos', hypnos: 'eliseos', thanatos: 'eliseos', shionespectro: 'aries', camusespectro: 'acuario', shuraespectro: 'capricornio', afroditaespectro: 'piscis',
  docrates: 'coliseo', cassios: 'coliseo', abel: 'coliseo', jaga: 'coliseo', maya: 'coliseo', orfeofantasma: 'coliseo', christ: 'coliseo' };
const COSMO = { shiryu: '#46e08c', hyoga: '#c8efff', shun: '#ff9ac8', june: '#ff9ac8', ikki: '#ff9a4a', saga: '#e8b8ff', hades: '#c07aff' };

const DE = new URL('../temas/zodiaco/', import.meta.url).href;
const cual = m => { const t = rasgos(m), g = G[t.t], x = U[g][t[g + 'p']]; return [x, g]; };
const casa = (x, g) => CASA[x] || DE_BANDO[g] || SIGNO[GRUPOS[g].de[x].split(' · ')[0]];
export const listo = typeof Image === 'undefined' ? null : new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron los personajes')); i.src = DE + 'caras/seiya.webp'; });
// La cara lleva también el cuerpo entero (--cz) para el que gana.
export const cara = (_, m) => { const [x] = cual(m); return `<img class="avsf avdb" src="${DE}caras/${x}.webp" style="--cz:url(${DE}gente/${x}.webp)" alt="" draggable="false">`; };
export const busto = (_, m) => `<img class="avtn avdb" src="${DE}bustos/${cual(m)[0]}.webp" alt="" draggable="false">`;
export const color = m => { const [x, g] = cual(m); return COSMO[x] || GRUPOS[g].cosmo; };
export const estilo = m => { const [x, g] = cual(m); return `--cz:url(${DE}gente/${x}.webp);--casa:url(${DE}casas/${casa(x, g)}.webp);--cosmo:${color(m)}`; };
