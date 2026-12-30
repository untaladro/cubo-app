// Avatares del tema Tierra Cúbica (temas/chuku/gente): recortes del mapa de 1893, retratos de dominio público y personajes modelados con el mismo
// rayado de grabado (tools/chuku.py y tools/chuku-gente.py). Cada celu baja solo los que ve. Lo elegido se guarda en avatar.ck.
const GRUPOS = {
  d: { nombre: 'Los que despertaron', de: { profesor: 'Prof. Ferguson, 1893', angel: 'Guardián del muro', nessie: 'Nessie', marciano: 'El que nos visita' } },
  e: { nombre: 'La élite', de: { ojo: 'El que todo lo ve', reptiliano: 'Reptiliano de traje', hombre: 'El que nunca estuvo', encapuchado: 'El de la logia' } },
  k: { nombre: 'Todo chuku', de: { globalista: 'El globalista', globo: 'La bola', satelite: 'Satélite de cartón', astronauta: 'Astronauta de estudio', paloma: 'Paloma-dron' } },
  c: { nombre: 'Defensores de la ciencia', de: { galileo: 'Galileo', newton: 'Newton', copernico: 'Copérnico', kepler: 'Kepler', einstein: 'Einstein', johnson: 'Katherine Johnson', aristoteles: 'Aristóteles', arquimedes: 'Arquímedes', leonardo: 'Leonardo', descartes: 'Descartes', halley: 'Halley', lovelace: 'Ada Lovelace', nightingale: 'Florence Nightingale' } },
};
const G = Object.keys(GRUPOS), U = Object.fromEntries(G.map(g => [g, Object.keys(GRUPOS[g].de)])), TODOS = G.flatMap(g => U[g].map(x => [g, x]));

export const CLAVE = 'ck';
export const RASGOS = { t: { label: 'Bando', opts: G.map(g => GRUPOS[g].nombre) }, ...Object.fromEntries(G.map(g => [g + 'p', { label: 'Personaje', opts: Object.values(GRUPOS[g].de) }])) };
const K = Object.keys(RASGOS), largo = k => RASGOS[k].opts.length;
export const claves = t => ['t', G[t.t] + 'p'];

// Con quién arranca cada uno: Breas con el autor del mapa y Raka, que es el Admin, con el que todo lo ve.
const INICIAL = { Breas: 'profesor', Raka: 'ojo', Taladro: 'globalista', Chori: 'astronauta', Ash: 'galileo', Goma: 'arquimedes', LR: 'newton', Maxi: 'einstein', Turro: 'aristoteles', Gugu: 'leonardo', Porter: 'hombre', Teta: 'nessie', Julito: 'marciano', Luggah: 'halley',
  Shimmy: 'encapuchado', Porteria: 'paloma', Manu: 'copernico', Bachi: 'kepler', Chino: 'satelite', Mardia: 'descartes', FKG: 'reptiliano', Pedi: 'angel', Javi: 'globo', Roli: 'johnson', Veiker: 'lovelace', Vaquero: 'lovelace' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
const con = ([g, x]) => ({ ...Object.fromEntries(K.map(k => [k, 0])), t: G.indexOf(g), [g + 'p']: U[g].indexOf(x) });
const inicial = m => { const nick = m?.nick || '?'; return con(TODOS.find(q => q[1] === INICIAL[nick]) || TODOS[azar(nick)(TODOS.length)]); };
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.ck || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => con(TODOS[Math.floor(Math.random() * TODOS.length)]);

const DE = new URL('../temas/chuku/gente/', import.meta.url).href, cual = m => { const t = rasgos(m), g = G[t.t]; return U[g][t[g + 'p']]; };
export const listo = typeof Image === 'undefined' ? null : new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron los personajes')); i.src = DE + 'profesor.webp'; });
export const cara = (_, m) => `<img class="avsf avdb" src="${DE}${cual(m)}.webp" alt="" draggable="false">`;
export const busto = (_, m) => `<img class="avtn avdb" src="${DE}${cual(m)}.webp" alt="" draggable="false">`;
export const color = () => '#ce1814';
export const estilo = () => '';
