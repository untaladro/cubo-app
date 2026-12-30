// Temas como "fichas": colores, fuentes, imágenes, íconos, sonidos, textos y una hoja de estilo libre.
// El filtro solo cuida la seguridad (nada de código, nada que salga de la app); el aspecto es libre.

// Fuentes recomendadas (se acepta cualquier otra de Google Fonts por su nombre). nombre -> [respaldo, parámetro de carga]
export const FUENTES = {
  'Press Start 2P': ['monospace', 'Press+Start+2P'], 'VT323': ['monospace', 'VT323'], 'Luckiest Guy': ['cursive', 'Luckiest+Guy'],
  'Bungee': ['sans-serif', 'Bungee'], 'Barlow Condensed': ['sans-serif', 'Barlow+Condensed:wght@500;700'],
  'Cinzel': ['serif', 'Cinzel:wght@600;800'], 'Alegreya Sans': ['sans-serif', 'Alegreya+Sans:wght@400;700'],
  'Orbitron': ['sans-serif', 'Orbitron:wght@500;800'], 'Rajdhani': ['sans-serif', 'Rajdhani:wght@500;700'],
  'Oxanium': ['sans-serif', 'Oxanium:wght@500;700'], 'Exo 2': ['sans-serif', 'Exo+2:wght@400;700'],
  'Audiowide': ['sans-serif', 'Audiowide'], 'Russo One': ['sans-serif', 'Russo+One'], 'Share Tech Mono': ['monospace', 'Share+Tech+Mono'],
  'Silkscreen': ['monospace', 'Silkscreen'], 'Teko': ['sans-serif', 'Teko:wght@500;700'], 'Oswald': ['sans-serif', 'Oswald:wght@500;700'],
  'Bangers': ['cursive', 'Bangers'], 'Creepster': ['cursive', 'Creepster'], 'Pirata One': ['serif', 'Pirata+One'],
  'Righteous': ['sans-serif', 'Righteous'], 'Playfair Display': ['serif', 'Playfair+Display:wght@500;800'],
  'Merriweather': ['serif', 'Merriweather:wght@400;700'], 'Space Grotesk': ['sans-serif', 'Space+Grotesk:wght@400;700'],
};

// Las que ya vienen con la app (carpeta fuentes, declaradas en css/app.css, o las del tema, declaradas en su estilo): no se piden a Google.
const PROPIAS = ['Press Start 2P', 'VT323', 'Luckiest Guy', 'Bungee', 'Bangers', 'Barlow Condensed', 'Michroma', 'Rajdhani', 'Goudy Medieval', 'Newsreader', 'Pokemon Rojo', 'Pokemon Texto', 'Diablo Dos', 'Diablo Texto', 'Santuario', 'Santuario Texto', 'Chuku Titulo', 'Chuku Texto'];

// Claves de color de la ficha -> variable CSS. Las que falten salen del estilo base.
export const COLORES = {
  fondo: '--bg', panel: '--panel', texto: '--ink', apagado: '--mute', acento: '--a1', destacado: '--a2', info: '--a3', linea: '--line',
  contorno: '--c-ol', brillo: '--c-hi', ok: '--c-ok', alerta: '--c-alert', dorado: '--c-gold', rojo: '--c-red', celeste: '--c-cyan',
  texto_consola: '--c-cream', consola: '--c-live-panel', consola_borde: '--c-live-edge', consola_arriba: '--c-live-top',
  consola_abajo: '--c-live-bot', consola_boton: '--c-live-btn', consola_boton2: '--c-live-btn2', consola_luz: '--c-live-hi',
  consola_sombra: '--c-live-lo', consola_apagado: '--c-live-mute', tarjeta: '--c-live-card', tarjeta2: '--c-live-card2',
  boton_arriba: '--c-gbtn-top', boton_abajo: '--c-gbtn-bot',
};
export const BASES = ['arcade', 'torneo']; // 'torneo' ya no se elige solo: es la base de StarCraft
export const AVATARES = ['sf2', 'dbz', 'sc2', 'mtg', 'pkmn', 'd2', 'cz', 'ck']; // dibujos propios de los avatares: js/avatares-NOMBRE.js
export const SECCIONES = { iasejuega: 'organización (anotarse, fechas, sede, asado, gastos)', partida: 'el torneo y la partida en vivo', cubo: 'las cartas del cubo' };
export const TEXTOS = { ready: 'READY!', listo: "I'M READY?", pelea: '¡FIGHT!',
  push_start: 'PUSH START', proponer: 'PROPONER CUBO', credit: 'CREDIT 01', free_play: 'FREE PLAY', hi_score: 'HI-SCORE',
  press_start: 'PRESS START', insert_coin: 'INSERT COIN', nuevo_retador: 'NEW CHALLENGER', jugador_listo: 'PLAYER READY',
  elegi_cubero: 'SELECT YOUR CUBERO', ganador: 'WINNER!', ko: 'K.O.', lleno: 'Cubo lleno', desconfio: '¡TODO CHUKU!', veneno: 'Veneno' };

// ---------- contraste (WCAG) ----------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const hex = c => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
// El color más parecido a `c` que se lee bien sobre `f`: lo aclara u oscurece de a poco.
export function sugerir(c, f, min) {
  const dir = lum(f) < .5 ? 1 : -1, base = rgb(c);
  for (let t = 0; t <= 1.0001; t += .02) { const n = hex(base.map(v => v + (dir > 0 ? 255 - v : -v) * t)); if (contraste(n, f) >= min) return n; }
  return dir > 0 ? '#ffffff' : '#000000';
}
// Pares que tienen que leerse: [texto, fondo, mínimo]
const PARES = [['texto', 'fondo', 4.5], ['texto', 'panel', 4.5], ['apagado', 'panel', 3], ['destacado', 'fondo', 3], ['info', 'fondo', 3]];

const HEX = /^#[0-9a-f]{6}$/i;
const FUENTE = /^[A-Za-z0-9][A-Za-z0-9 ]{1,39}$/, NOMBRE = /^[a-z0-9_-]{1,30}$/, URL_OK = /^(https:\/\/|data:image\/|temas\/(?!.*\.\.)[a-z0-9_\/.-]+\.(png|webp|jpg|svg)$)/;
const TRAZO = /^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]{1,2000}$/;
export const ICONOS = ['cal', 'sword', 'cube', 'cup', 'people', 'gear', 'home', 'cards', 'money', 'grill'];
export const SONIDOS = ['coin', 'ding', 'up', 'down', 'tick', 'vs', 'win', 'ko', 'full', 'error', 'cubilete'];
const AUDIO_OK = /^(https:\/\/|data:audio\/|temas\/(?!.*\.\.)[a-z0-9_\/.-]+\.(mp3|m4a|ogg|wav)$)/;
const FUENTE_OK = /^temas\/(?!.*\.\.)[a-z0-9_\/.-]+\.(ttf|otf|woff2?)$/;
const TONOS = ['square', 'sine', 'triangle', 'sawtooth'];

// ---------- la hoja de estilo libre ----------
// Se acepta cualquier CSS de aspecto; el filtro solo cuida la seguridad: que no salga de la app,
// que no importe otras hojas ni ejecute nada, y que no lea lo que se escribe en los campos.
const PROHIBIDO = [[/@import|@charset|@namespace/i, 'no se puede importar otras hojas'], [/expression\s*\(|javascript:|vbscript:|-moz-binding|behavior\s*:/i, 'no se puede ejecutar código'],
  [/\[\s*value/i, 'no se puede leer lo que se escribe en los campos'], [/url\(\s*["']?\s*http:/i, 'las imágenes van por https']];
const sinComentarios = c => c.replace(/\/\*[\s\S]*?\*\//g, '');
// Separa en bloques de primer nivel: [prelude, cuerpo]
function bloques(c) {
  const out = []; let i = 0;
  while (i < c.length) {
    const a = c.indexOf('{', i); if (a < 0) { if (c.slice(i).trim()) throw new Error('falta una llave {'); break; }
    let d = 1, j = a + 1;
    for (; j < c.length && d; j++) { if (c[j] === '{') d++; else if (c[j] === '}') d--; }
    if (d) throw new Error('falta cerrar una llave }');
    out.push([c.slice(i, a).trim(), c.slice(a + 1, j - 1)]); i = j;
  }
  return out;
}
const comas = s => { const r = []; let d = 0, cur = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (ch === ',' && !d) { r.push(cur); cur = ''; } else cur += ch; } r.push(cur); return r.map(x => x.trim()).filter(Boolean); };
// Lleva cada selector adentro de la app con el tema puesto (y la sección, si corresponde).
const alcance = (sel, raiz) => comas(sel).map(x => {
  if (/^(:root|html|body)$/.test(x)) return raiz;
  if (/^(:root|html|body)\s+/.test(x)) x = x.replace(/^(:root|html|body)\s+/, '');
  if (/^\.app(?![\w-])/.test(x)) return raiz + x.slice(4);
  return raiz + ' ' + x;
}).join(',');
export function limpiarEstilo(css, raiz = '.app.app[data-tema="ia"]', imagenes = {}) {
  if (typeof css !== 'string') return { error: 'tiene que ser texto' };
  if (css.length > 80000) return { error: 'es muy largo (máximo 80.000 letras)' };
  const c = sinComentarios(css);
  for (const [re, m] of PROHIBIDO) if (re.test(c)) return { error: m };
  const fuera = [];
  const res = (c.match(/url\(([^)]*)\)/gi) || []).every(u => { const v = u.slice(4, -1).trim().replace(/^["']|["']$/g, ''); if (/^img:/.test(v)) return true; if (/^(https:\/\/|data:(image|font)\/)/.test(v) || URL_OK.test(v) || FUENTE_OK.test(v)) return true; fuera.push(v.slice(0, 40)); return false; });
  if (!res) return { error: 'url() solo acepta https, data:image o img:nombre (' + fuera[0] + ')' };
  const conImg = s => s.replace(/url\(\s*["']?img:([a-z0-9_-]+)["']?\s*\)/g, (_, k) => imagenes[k] ? `url("${imagenes[k]}")` : 'none');
  try {
    const anda = (txt, nivel) => bloques(txt).map(([pre, cuerpo]) => {
      if (/^@(media|supports|container|layer)\b/i.test(pre)) { if (nivel > 2) throw new Error('demasiado anidado'); return `${pre}{${anda(cuerpo, nivel + 1)}}`; }
      if (/^@(-webkit-)?keyframes\s+[\w-]+$/i.test(pre)) return `${pre}{${cuerpo}}`;
      if (/^@font-face$/i.test(pre)) return `@font-face{${cuerpo}}`;
      if (/^@/.test(pre)) throw new Error(`no se acepta ${pre.split(/\s/)[0]}`);
      if (/[{}<]/.test(pre) || !pre) throw new Error('selector raro: ' + pre.slice(0, 40));
      if (/\{/.test(cuerpo)) throw new Error('reglas anidadas: sacalas afuera (' + pre.slice(0, 30) + ')');
      return `${alcance(pre, raiz)}{${cuerpo}}`;
    }).join('\n');
    return { css: conImg(anda(c, 0)) };
  } catch (e) { return { error: e.message }; }
}
const limpiaTxt = s => typeof s === 'string' && s.length <= 20 && !/[<>{}\\]/.test(s);

// Valida una ficha (objeto o texto JSON). Devuelve { ficha, errores, avisos }; ficha es null si no sirve.
export function validar(entrada) {
  const errores = [], avisos = [];
  let f = entrada;
  if (typeof f === 'string') {
    const t = f.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { f = JSON.parse(t); } catch { return { ficha: null, errores: ['No es una ficha: copiá solo el bloque que empieza con { y termina con }'], avisos }; }
  }
  if (!f || typeof f !== 'object' || Array.isArray(f)) return { ficha: null, errores: ['La ficha tiene que ser un objeto { … }'], avisos };
  const out = { formato: 1, nombre: '', base: 'arcade', fuentes: {}, oscuro: {}, claro: null, secciones: {}, textos: {}, imagenes: {}, iconos: {}, pestanas: {}, sonidos: {}, estilo: '', pendientes: [] };
  if (f.avatares !== undefined) { if (AVATARES.includes(f.avatares)) out.avatares = f.avatares; else avisos.push(`Avatares "${f.avatares}" no existe, lo ignoro`); }
  if (typeof f.nombre !== 'string' || !f.nombre.trim() || f.nombre.length > 40 || /[<>{}]/.test(f.nombre)) errores.push('Falta "nombre" (hasta 40 letras)'); else out.nombre = f.nombre.trim();
  if (f.base !== undefined) { if (BASES.includes(f.base)) out.base = f.base; else errores.push(`"base" tiene que ser ${BASES.join(', ')}`); }
  for (const k of ['titulos', 'texto']) { const v = f.fuentes?.[k]; if (v === undefined) continue; if (typeof v === 'string' && FUENTE.test(v)) out.fuentes[k] = v; else errores.push(`Fuente "${v}": tiene que ser el nombre de una fuente de Google Fonts`); }
  if (f.fuentes?.otras !== undefined) { const o = f.fuentes.otras; if (Array.isArray(o) && o.length <= 6 && o.every(v => typeof v === 'string' && FUENTE.test(v))) out.fuentes.otras = o; else errores.push('"fuentes.otras": lista de hasta 6 nombres de Google Fonts'); }
  // Imágenes (logos, fondos, retratos): links https o subidas a la app. En el estilo se usan como img:nombre o var(--img-nombre).
  if (f.imagenes !== undefined) for (const [k, v] of Object.entries(f.imagenes || {})) {
    if (!NOMBRE.test(k)) { errores.push(`Imagen "${k}": el nombre va en minúsculas, sin espacios`); continue; }
    if (v === 'subir') { out.pendientes.push(k); avisos.push(`Falta subir la imagen "${k}"`); }
    else if (typeof v === 'string' && URL_OK.test(v) && !/["'()\\\s]/.test(v)) out.imagenes[k] = v; else errores.push(`Imagen "${k}": tiene que ser un link https (o data:image)`);
  }
  // Íconos de la barra y botones: un trazo SVG (24×24) o una imagen (img:nombre).
  if (f.iconos !== undefined) for (const [k, v] of Object.entries(f.iconos || {})) {
    if (!ICONOS.includes(k)) { avisos.push(`Ícono "${k}" no existe (son: ${ICONOS.join(', ')}), lo ignoro`); continue; }
    if (typeof v === 'string' && (TRAZO.test(v) || (/^img:[a-z0-9_-]+$/.test(v) && (out.imagenes[v.slice(4)] || out.pendientes.includes(v.slice(4)))))) out.iconos[k] = v; else errores.push(`Ícono "${k}": tiene que ser un trazo SVG (atributo d) o img:nombre de una imagen de la ficha`);
  }
  if (f.pestanas !== undefined) for (const [k, v] of Object.entries(f.pestanas || {})) {
    if (!SECCIONES[k]) { avisos.push(`Pestaña "${k}" no existe, la ignoro`); continue; }
    if (limpiaTxt(v) && v.length <= 14) out.pestanas[k] = v; else errores.push(`Pestaña "${k}": hasta 14 letras`);
  }
  // Sonidos: un link a un audio, una melodía de tonos, o "nada" para silenciarlo. Generales y por sección.
  const sonidos = (m, donde) => { const o = {};
    for (const [k, v] of Object.entries(m || {})) {
      if (!SONIDOS.includes(k)) { avisos.push(`${donde}: sonido "${k}" no existe (son: ${SONIDOS.join(', ')}), lo ignoro`); continue; }
      if (v === 'nada' || (typeof v === 'string' && AUDIO_OK.test(v))) o[k] = v;
      else if (Array.isArray(v) && v.length <= 24 && v.every(t => t && TONOS.includes(t.tipo || 'square') && +t.f >= 20 && +t.f <= 8000 && +t.d > 0 && +t.d <= 3 && (t.en || 0) >= 0 && (t.en || 0) <= 5 && (t.vol ?? .06) <= .3)) o[k] = v.map(t => ({ f: +t.f, d: +t.d, en: +(t.en || 0), tipo: t.tipo || 'square', vol: +(t.vol ?? .06), hasta: t.hasta ? +t.hasta : undefined, ruido: !!t.ruido }));
      else errores.push(`${donde}: sonido "${k}": link https, "nada", o lista de tonos {f, d, en, tipo, vol, hasta}`);
    }
    return o; };
  out.sonidos = sonidos(f.sonidos, 'sonidos');
  if (f.estilo !== undefined) { const e = limpiarEstilo(f.estilo); if (e.error) errores.push('estilo: ' + e.error); else out.estilo = f.estilo; }
  const tam = f.tamano_texto ?? f.tamano;
  if (tam !== undefined) { const n = +tam; if (n >= 14 && n <= 24) out.tamano = n; else errores.push('"tamano_texto" va de 14 a 24'); }
  const paleta = (p, donde) => {
    const o = {};
    if (p === undefined || p === null) return o;
    if (typeof p !== 'object') { errores.push(`${donde}: tiene que ser un objeto de colores`); return o; }
    for (const [k, v] of Object.entries(p)) {
      if (!COLORES[k]) { avisos.push(`${donde}: "${k}" no es un color conocido, lo ignoro`); continue; }
      if (typeof v !== 'string' || !HEX.test(v)) { errores.push(`${donde}.${k}: "${v}" no es un color #rrggbb`); continue; }
      o[k] = v.toLowerCase();
    }
    return o;
  };
  out.oscuro = paleta(f.oscuro, 'oscuro');
  if (!Object.keys(out.oscuro).length) errores.push('Falta la paleta "oscuro"');
  if (f.claro) out.claro = paleta(f.claro, 'claro'); else avisos.push('Sin paleta "claro": en modo claro se usa la oscura');
  if (f.secciones !== undefined) {
    if (typeof f.secciones !== 'object' || !f.secciones) errores.push('"secciones" tiene que ser un objeto');
    else for (const [s, v] of Object.entries(f.secciones)) {
      if (!SECCIONES[s]) { avisos.push(`Sección "${s}" no existe (son: ${Object.keys(SECCIONES).join(', ')}), la ignoro`); continue; }
      out.secciones[s] = { oscuro: paleta(v?.oscuro, `${s}.oscuro`), claro: v?.claro ? paleta(v.claro, `${s}.claro`) : null, estilo: '' };
      if (v?.sonidos) out.secciones[s].sonidos = sonidos(v.sonidos, s + '.sonidos');
      if (v?.estilo !== undefined) { const e = limpiarEstilo(v.estilo); if (e.error) errores.push(`${s}.estilo: ` + e.error); else out.secciones[s].estilo = v.estilo; }
    }
  }
  if (f.textos !== undefined) for (const [k, v] of Object.entries(f.textos || {})) {
    if (!(k in TEXTOS)) { avisos.push(`Texto "${k}" no se usa, lo ignoro`); continue; }
    if (limpiaTxt(v)) out.textos[k] = v; else errores.push(`Texto "${k}": hasta 20 letras, sin símbolos raros`);
  }
  // Contraste: en cada combinación real (base y cada sección, oscuro y claro).
  const combos = [['general', 'oscuro', out.oscuro], ...(out.claro ? [['general', 'claro', out.claro]] : [])];
  for (const [s, v] of Object.entries(out.secciones)) {
    combos.push([s, 'oscuro', { ...out.oscuro, ...v.oscuro }]);
    if (out.claro || v.claro) combos.push([s, 'claro', { ...(out.claro || out.oscuro), ...(v.claro || v.oscuro) }]);
  }
  out.problemas = [];
  for (const [s, m, p] of combos) for (const [a, b, min] of PARES) {
    if (!p[a] || !p[b]) continue;
    const r = contraste(p[a], p[b]);
    if (r < min) out.problemas.push({ seccion: s, modo: m, color: a, sobre: b, valor: p[a], ratio: +r.toFixed(2), min, sugerido: sugerir(p[a], p[b], min) });
  }
  for (const q of out.problemas) avisos.push(`${q.seccion} (${q.modo}): "${q.color}" ${q.valor} se lee mal sobre "${q.sobre}" (${q.ratio}:1, mínimo ${q.min}). Sugerido: ${q.sugerido}`);
  return { ficha: errores.length ? null : out, errores, avisos };
}

// Aplica las sugerencias de contraste sobre una ficha validada.
export function corregir(f) {
  const g = structuredClone(f);
  for (const q of f.problemas || []) {
    const p = q.seccion === 'general' ? (q.modo === 'claro' ? g.claro : g.oscuro) : (g.secciones[q.seccion][q.modo] || (g.secciones[q.seccion][q.modo] = {}));
    if (p) p[q.color] = q.sugerido;
  }
  return validar(g).ficha || f;
}

const vars = p => Object.entries(p || {}).map(([k, v]) => `${COLORES[k]}:${v}`).join(';');
const fam = n => `"${n}",${FUENTES[n]?.[0] || 'sans-serif'}`;
// CSS de la ficha (solo variables). `sel` es el atributo data-tema que la activa.
export function cssDe(f, sel = 'ia') {
  const A = `.app.app[data-tema="${sel}"]`;
  let css = `${A}{${[f.fuentes.titulos && `--disp:${fam(f.fuentes.titulos)}`, f.fuentes.texto && `--body:${fam(f.fuentes.texto)}`, f.tamano && `--bsz:${f.tamano}px`].filter(Boolean).join(';')}}\n`;
  css += `${A}[data-mode=dark]{${vars(f.oscuro)}}\n${A}[data-mode=light]{${vars(f.claro || f.oscuro)}}\n`;
  const imgs = Object.entries(f.imagenes || {}).map(([k, u]) => `--img-${k}:url("${u}")`).join(';');
  if (imgs) css += `${A}{${imgs}}\n`;
  for (const [s, v] of Object.entries(f.secciones || {})) {
    css += `${A}[data-sec=${s}][data-mode=dark]{${vars(v.oscuro)}}\n`;
    css += `${A}[data-sec=${s}][data-mode=light]{${vars(f.claro ? v.claro || {} : v.oscuro)}}\n`;
  }
  if (f.estilo) css += limpiarEstilo(f.estilo, A, f.imagenes).css + '\n';
  for (const [s, v] of Object.entries(f.secciones || {})) if (v.estilo) css += limpiarEstilo(v.estilo, `${A}[data-sec=${s}]`, f.imagenes).css + '\n';
  return css;
}

// En el iPhone, con la app instalada, la hora y la rayita de abajo tapan unos 80 px: lo que achica las cosas en celus bajos vale desde más arriba.
const tapado = () => CSS.supports('-webkit-touch-callout', 'none') && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches) && screen.height > 780 ? 82 : 0;

// Pone la ficha en la página (o la saca con null). Carga sus fuentes si hacen falta.
export function aplicar(f, sel = 'ia') {
  let st = document.getElementById('tema-' + sel);
  if (!f) { st?.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'tema-' + sel; document.head.append(st); }
  st.textContent = cssDe(f, sel).replace(/max-height:(\d{3})px/g, (_, n) => `max-height:${+n + tapado()}px`);
  const faltan = [f.fuentes.titulos, f.fuentes.texto, ...(f.fuentes.otras || [])].filter(n => n && !document.querySelector(`link[data-fuente="${n}"]`) && !PROPIAS.includes(n));
  for (const n of faltan) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.fuente = n; l.href = `https://fonts.googleapis.com/css2?family=${FUENTES[n]?.[1] || n.replace(/ /g, '+') + ':wght@400;700'}&display=swap`; document.head.append(l); }
}
export const textoDe = (f, k) => f?.textos?.[k] || TEXTOS[k];

// Ícono del tema (o null para usar el de siempre), por sección si la sección trae los suyos.
export const iconoDe = (f, k) => { const v = f?.iconos?.[k]; if (!v) return null; if (!v.startsWith('img:')) return { d: v }; const u = f.imagenes[v.slice(4)]; return u ? { img: u } : null; };
// La ficha lista para guardar o volver a editar (sin los datos que agrega la validación).
export const paraGuardar = f => { const { problemas, pendientes, ...g } = f; if (g.tamano) { g.tamano_texto = g.tamano; delete g.tamano; } for (const k of pendientes || []) g.imagenes = { ...g.imagenes, [k]: 'subir' }; return g; };
export const pestanaDe = (f, k, d) => f?.pestanas?.[k] || d;
export const sonidoDe = (f, k) => f?.sonidos?.[k];
export const sonidosDe = (f, sec) => f ? { ...f.sonidos, ...(f.secciones?.[sec]?.sonidos || {}) } : null;
