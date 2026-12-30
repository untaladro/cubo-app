// Avatares del tema Tierra Cúbica, recortados de grabados de dominio público (tools/chuku.py los arma en temas/chuku/gente).
// Lo elegido se guarda en avatar.ck. Por ahora es la muestra: los que ya están en los grabados.
const DE_QUIEN = { profesor: 'El Profesor', globalista: 'El globalista', angel: 'Guardián del muro', ojo: 'La élite' };
const X = Object.keys(DE_QUIEN);

export const CLAVE = 'ck';
export const RASGOS = { t: { label: 'Personaje', opts: Object.values(DE_QUIEN) } };
export const claves = () => ['t'];

const INICIAL = { Breas: 'profesor', Taladro: 'globalista', Raka: 'ojo', Chori: 'angel', Maxi: 'angel' };
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 7) % X.length; };
export const rasgos = m => { const e = m?.avatar?.ck?.t, n = m?.nick || '?'; return { t: e >= 0 && e < X.length ? e : INICIAL[n] ? X.indexOf(INICIAL[n]) : azar(n) }; };
export const alAzar = () => ({ t: Math.floor(Math.random() * X.length) });

const DE = new URL('../temas/chuku/gente/', import.meta.url).href, cual = m => X[rasgos(m).t];
export const listo = typeof Image === 'undefined' ? null : new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = () => no(new Error('No bajaron los personajes')); i.src = DE + 'profesor.webp'; });
export const cara = (_, m) => `<img class="avsf avdb" src="${DE}${cual(m)}.webp" style="--ck:url(${DE}${cual(m)}.webp)" alt="" draggable="false">`;
export const busto = (_, m) => `<img class="avtn avdb" src="${DE}${cual(m)}.webp" alt="" draggable="false">`;
export const color = () => '#ce1814';
export const estilo = m => `--ck:url(${DE}${cual(m)}.webp)`;
