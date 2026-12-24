// Avatares del tema Diablo II: las siete clases, los jefes, los monstruos y la gente de los pueblos, con la animación que tienen en el juego.
// tools/diablo.py arma los dibujos (temas/diablo/gente, animados, y temas/diablo/caras): cada celu baja solo los que ve.
// Lo elegido se guarda en avatar.d2. El color del nombre es el de los objetos del juego: único, creado, raro y de conjunto.
const GRUPOS = {
  c: { nombre: 'Clase', color: '#c7b377', de: { amazona: 'Amazona', asesina: 'Asesina', barbaro: 'Bárbaro', druida: 'Druida', nigromante: 'Nigromante', paladin: 'Paladín', hechicera: 'Hechicera' } },
  j: { nombre: 'Jefe', color: '#ffa800', de: { diablo: 'Diablo', baal: 'Baal', mefisto: 'Mefisto', duriel: 'Duriel', izual: 'Izual', hephasto: 'Hephasto', griswold: 'Griswold', invocador: 'El Invocador', nihlathak: 'Nihlathak', talic: 'Talic', korlic: 'Korlic', madawc: 'Madawc' } },
  m: { nombre: 'Monstruo', color: '#ffff64', de: { vaca: 'Vaca infernal', caido: 'Caído', chaman: 'Chamán caído', esqueleto: 'Esqueleto', arquero: 'Esqueleto arquero', zombi: 'Zombi', balrog: 'Balrog', esbirro: 'Esbirro de Baal', sangre: 'Señor de la sangre', hielo: 'Horror helado',
    asedio: 'Bestia de asedio', yeti: 'Yeti', capataz: 'Capataz', puas: 'Mutilador', momia: 'Momia mayor', saqueador: 'Saqueador', vibora: 'Víbora con garras', arania: 'Araña', gusano: 'Gusano de arena', escarabajo: 'Escarabajo', mago: 'Mago de dedos', vampiro: 'Vampiro',
    olvido: 'Caballero del Olvido', perdicion: 'Caballero maldito', regurgitador: 'Regurgitador', gato: 'Felino', sacerdote: 'Sacerdote Zakarum', zelote: 'Zelote Zakarum', fuego: 'Fuego fatuo', espectro: 'Espectro', cabra: 'Clan de la Luna', rana: 'Demonio rana',
    magoardiente: 'Mago ardiente', consejero: 'Consejero', tauro: 'Corrupto' } },
  p: { nombre: 'Pueblo', color: '#22e022', de: { cain: 'Deckard Cain', tyrael: 'Tyrael', akara: 'Akara', charsi: 'Charsi', gheed: 'Gheed', warriv: 'Warriv', flavie: 'Flavie', atma: 'Atma', drognan: 'Drognan', elzix: 'Elzix', fara: 'Fara', geglash: 'Geglash', greiz: 'Greiz', jerhyn: 'Jerhyn',
    lysander: 'Lysander', meshif: 'Meshif', kaelan: 'Kaelan', alkor: 'Alkor', hratli: 'Hratli', ormus: 'Ormus', natalya: 'Natalya', lobo: 'Lobo de Hierro', halbu: 'Halbu', jamella: 'Jamella', hadriel: 'Hadriel', anya: 'Anya', larzuk: 'Larzuk', malah: 'Malah', qualkehk: 'Qual-Kehk' } },
};
const G = Object.keys(GRUPOS), U = Object.fromEntries(G.map(g => [g, Object.keys(GRUPOS[g].de)])), TODOS = G.flatMap(g => U[g].map(x => [g, x]));

export const CLAVE = 'd2';
export const RASGOS = { t: { label: 'Bando', opts: G.map(g => GRUPOS[g].nombre) }, ...Object.fromEntries(G.map(g => [g + 'p', { label: 'Personaje', opts: Object.values(GRUPOS[g].de) }])) };
const K = Object.keys(RASGOS), largo = k => RASGOS[k].opts.length;
export const claves = t => ['t', G[t.t] + 'p'];

// Con quién arranca cada uno: Taladro con el del torbellino, Chori con la vaca del nivel secreto, Porteria con la que carga la torre…
const INICIAL = { Taladro: 'barbaro', Raka: 'diablo', Ash: 'tyrael', Goma: 'cain', LR: 'paladin', Maxi: 'duriel', Breas: 'druida', Turro: 'drognan', Gugu: 'jerhyn', Porter: 'larzuk', Teta: 'izual', Chori: 'vaca', Julito: 'caido', Luggah: 'invocador', Shimmy: 'balrog',
  Porteria: 'asedio', Manu: 'nigromante', Bachi: 'zelote', Chino: 'esqueleto', Mardia: 'hephasto', FKG: 'mefisto', Pedi: 'yeti', Javi: 'baal', Roli: 'sangre', Veiker: 'korlic' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return n => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ 0x9e3779b9; return (h >>> 0) % n; }; };
const con = ([g, x]) => ({ ...Object.fromEntries(K.map(k => [k, 0])), t: G.indexOf(g), [g + 'p']: U[g].indexOf(x) });
const inicial = m => { const nick = m?.nick || '?'; return con(TODOS.find(q => q[1] === INICIAL[nick]) || TODOS[azar(nick)(TODOS.length)]); };
export const rasgos = m => { const b = inicial(m), e = m?.avatar?.d2 || {}; return Object.fromEntries(K.map(k => [k, e[k] >= 0 && e[k] < largo(k) ? e[k] : b[k]])); };
export const alAzar = () => con(TODOS[Math.floor(Math.random() * TODOS.length)]);

const DE = new URL('../temas/diablo/', import.meta.url).href, cual = m => { const t = rasgos(m), g = G[t.t]; return U[g][t[g + 'p']]; };
export const listo = typeof Image === 'undefined' ? null : new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron los personajes')); i.src = DE + 'caras/barbaro.webp'; });
// La cara lleva también el cuerpo (--d2): el ganador lo muestra entero, moviéndose.
export const cara = (_, m) => { const n = cual(m); return `<img class="avsf avdb" src="${DE}caras/${n}.webp" style="--d2:url(${DE}gente/${n}.webp)" alt="" draggable="false">`; };
export const busto = (_, m) => `<img class="avtn" src="${DE}gente/${cual(m)}.webp" alt="" draggable="false">`;
export const color = m => GRUPOS[G[rasgos(m).t]].color;
export const estilo = m => `--d2:url(${DE}gente/${cual(m)}.webp);--rareza:${color(m)}`;
