// Temas como "fichas": solo datos (colores, fuentes de una lista cerrada, textos cortos).
// Nunca se acepta CSS ni código: de la ficha validada se generan únicamente variables.

// Fuentes permitidas (Google Fonts). nombre -> [familia CSS de respaldo, parámetro de carga]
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

// Claves de color de la ficha -> variable CSS. Las que falten salen del estilo base.
export const COLORES = {
  fondo: '--bg', panel: '--panel', texto: '--ink', apagado: '--mute', acento: '--a1', destacado: '--a2', info: '--a3', linea: '--line',
  contorno: '--c-ol', brillo: '--c-hi', ok: '--c-ok', alerta: '--c-alert', dorado: '--c-gold', rojo: '--c-red', celeste: '--c-cyan',
  texto_consola: '--c-cream', consola: '--c-live-panel', consola_borde: '--c-live-edge', consola_arriba: '--c-live-top',
  consola_abajo: '--c-live-bot', consola_boton: '--c-live-btn', consola_boton2: '--c-live-btn2', consola_luz: '--c-live-hi',
  consola_sombra: '--c-live-lo', consola_apagado: '--c-live-mute', tarjeta: '--c-live-card', tarjeta2: '--c-live-card2',
  boton_arriba: '--c-gbtn-top', boton_abajo: '--c-gbtn-bot',
};
export const BASES = ['arcade', 'torneo', 'mesa'];
export const SECCIONES = { iasejuega: 'organización (anotarse, fechas, sede, asado, gastos)', partida: 'el torneo y la partida en vivo', cubo: 'las cartas del cubo' };
export const TEXTOS = { ready: 'READY!', listo: "I'M READY?", esperando: 'ESPERANDO', pelea: '¡FIGHT!' };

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
const limpiaTxt = s => typeof s === 'string' && s.length <= 18 && !/[<>{}\\]/.test(s);

// Valida una ficha (objeto o texto JSON). Devuelve { ficha, errores, avisos }; ficha es null si no sirve.
export function validar(entrada) {
  const errores = [], avisos = [];
  let f = entrada;
  if (typeof f === 'string') {
    const t = f.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { f = JSON.parse(t); } catch { return { ficha: null, errores: ['No es una ficha: copiá solo el bloque que empieza con { y termina con }'], avisos }; }
  }
  if (!f || typeof f !== 'object' || Array.isArray(f)) return { ficha: null, errores: ['La ficha tiene que ser un objeto { … }'], avisos };
  const out = { formato: 1, nombre: '', base: 'arcade', fuentes: {}, oscuro: {}, claro: null, secciones: {}, textos: {} };
  if (typeof f.nombre !== 'string' || !f.nombre.trim() || f.nombre.length > 40 || /[<>{}]/.test(f.nombre)) errores.push('Falta "nombre" (hasta 40 letras)'); else out.nombre = f.nombre.trim();
  if (f.base !== undefined) { if (BASES.includes(f.base)) out.base = f.base; else errores.push(`"base" tiene que ser ${BASES.join(', ')}`); }
  for (const k of ['titulos', 'texto']) { const v = f.fuentes?.[k]; if (v === undefined) continue; if (FUENTES[v]) out.fuentes[k] = v; else errores.push(`Fuente "${v}" no está en la lista permitida`); }
  if (f.tamano_texto !== undefined) { const n = +f.tamano_texto; if (n >= 14 && n <= 24) out.tamano = n; else errores.push('"tamano_texto" va de 14 a 24'); }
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
      out.secciones[s] = { oscuro: paleta(v?.oscuro, `${s}.oscuro`), claro: v?.claro ? paleta(v.claro, `${s}.claro`) : null };
    }
  }
  if (f.textos !== undefined) for (const [k, v] of Object.entries(f.textos || {})) {
    if (!(k in TEXTOS)) { avisos.push(`Texto "${k}" no se usa, lo ignoro`); continue; }
    if (limpiaTxt(v)) out.textos[k] = v; else errores.push(`Texto "${k}": hasta 18 letras, sin símbolos raros`);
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
const fam = n => `"${n}",${FUENTES[n][0]}`;
// CSS de la ficha (solo variables). `sel` es el atributo data-tema que la activa.
export function cssDe(f, sel = 'ia') {
  const A = `.app.app[data-tema="${sel}"]`;
  let css = `${A}{${[f.fuentes.titulos && `--disp:${fam(f.fuentes.titulos)}`, f.fuentes.texto && `--body:${fam(f.fuentes.texto)}`, f.tamano && `--bsz:${f.tamano}px`].filter(Boolean).join(';')}}\n`;
  css += `${A}[data-mode=dark]{${vars(f.oscuro)}}\n${A}[data-mode=light]{${vars(f.claro || f.oscuro)}}\n`;
  for (const [s, v] of Object.entries(f.secciones || {})) {
    css += `${A}[data-sec=${s}][data-mode=dark]{${vars(v.oscuro)}}\n`;
    css += `${A}[data-sec=${s}][data-mode=light]{${vars(f.claro ? v.claro || {} : v.oscuro)}}\n`;
  }
  return css;
}

// Pone la ficha en la página (o la saca con null). Carga sus fuentes si hacen falta.
export function aplicar(f, sel = 'ia') {
  let st = document.getElementById('tema-' + sel);
  if (!f) { st?.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'tema-' + sel; document.head.append(st); }
  st.textContent = cssDe(f, sel);
  const faltan = [f.fuentes.titulos, f.fuentes.texto].filter(n => n && !document.querySelector(`link[data-fuente="${n}"]`) && !/Press Start|VT323|Luckiest|Bungee|Barlow|Cinzel|Alegreya/.test(n));
  for (const n of faltan) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.fuente = n; l.href = `https://fonts.googleapis.com/css2?family=${FUENTES[n][1]}&display=swap`; document.head.append(l); }
}
export const textoDe = (f, k) => f?.textos?.[k] || TEXTOS[k];
