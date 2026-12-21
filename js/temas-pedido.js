// El pedido que se copia para la IA del admin (Claude, Gemini, ChatGPT…): explica la app, el formato
// de la ficha, el catálogo de piezas y trae un ejemplo completo. La IA devuelve solo la ficha JSON.
import { COLORES, SECCIONES, TEXTOS, ICONOS, SONIDOS, BASES } from './temas.js';
import { catalogoTexto } from './temas-catalogo.js';
import { EJEMPLOS } from './temas-ejemplos.js';

const COLOR_DESC = {
  fondo: 'fondo de la pantalla', panel: 'fondo de tarjetas y barras', texto: 'texto principal', apagado: 'texto secundario', acento: 'botones principales',
  destacado: 'títulos y lo elegido', info: 'rótulos chicos y datos', linea: 'bordes y separadores', contorno: 'contornos y sombras duras',
  brillo: 'texto sobre botones (suele ser blanco)', ok: 'listo / bien / pagado', alerta: 'error / sin señal', dorado: 'oro, sellos y premios', rojo: 'rojo de impacto',
  celeste: 'detalles celestes', texto_consola: 'texto de la consola de la partida en vivo', consola: 'fondo de la consola', consola_borde: 'borde de la consola',
  consola_arriba: 'degradé de la consola (arriba)', consola_abajo: 'degradé de la consola (abajo)', consola_boton: 'botones de la consola', consola_boton2: 'botones de la consola (sombra)',
  consola_luz: 'luz de los botones de la consola', consola_sombra: 'sombra de los botones de la consola', consola_apagado: 'texto apagado de la consola',
  tarjeta: 'tarjeta destacada', tarjeta2: 'tarjeta destacada (degradé)', boton_arriba: 'botón dorado de confirmar (arriba)', boton_abajo: 'botón dorado de confirmar (abajo)',
};
const ICONO_DESC = { cal: 'pestaña iasejuega', sword: 'pestaña Partida', cube: 'pestaña Cubo', cup: 'botón Copa', people: 'botón Gente', gear: 'botón Ajustes',
  home: 'inicio', cards: 'cartas', money: 'gastos', grill: 'asado' };
const SONIDO_DESC = { coin: 'tocar / elegir', ding: 'aviso', up: 'sumar vida', down: 'restar vida', tick: 'ruleta y sorteos', vs: 'pantalla VS',
  win: 'ganador', ko: 'perder / eliminado', full: 'mesa completa', error: 'error / algo salió mal', cubilete: 'sacudir el cubilete (Daditos)' };
const BASE_DESC = { arcade: 'retro de fichines: bordes gruesos, sombras duras, letra pixelada', torneo: 'deportivo: bordes finos, esquinas apenas redondeadas', mesa: 'elegante: bordes suaves, esquinas redondeadas' };

// Las primeras n reglas de una hoja de estilo (respeta las llaves de @keyframes y @media). Saltea las
// reglas con imágenes data: enormes (los marcos SVG): ocupan mucho y no enseñan nada.
export function recortar(css, n) {
  const reglas = []; let d = 0, ini = 0;
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') d++;
    else if (css[i] === '}' && --d === 0) { reglas.push(css.slice(ini, i + 1).trim()); ini = i + 1; }
  }
  const cortas = reglas.filter(r => !(r.length > 400 && r.includes('data:')));
  return cortas.slice(0, n).join('\n') + (reglas.length > n || cortas.length < reglas.length ? '\n/* … más reglas */' : '');
}

// Ejemplo corto: la ficha StarCraft con todas sus claves, pero pocas reglas de estilo y pocos sonidos,
// para que el pedido entre entero en cualquier chat.
export function ejemploCorto() {
  const f = EJEMPLOS.starcraft;
  const sonidos = Object.fromEntries(Object.entries(f.sonidos || {}).slice(0, 3));
  const secciones = Object.fromEntries(Object.entries(f.secciones).map(([k, v]) => {
    const { sonidos: _s, ...resto } = v;
    return [k, { ...resto, estilo: recortar(v.estilo || '', k === 'iasejuega' ? 4 : 2) }];
  }));
  return { ...f, sonidos, estilo: recortar(f.estilo, 8), secciones };
}

export function pedido(idea) {
  const ej = JSON.stringify(ejemploCorto(), null, 1);
  return `Necesito que me armes un TEMA VISUAL para la "App del Cubo": una app web para celu (390 px de ancho, también se usa en la compu) de un grupo de amigos que juega cubo de Magic: The Gathering. La app ya existe; el tema solo cambia cómo se ve y suena.

## El tema que quiero
${idea.trim() || '[escribí acá cómo querés que sea]'}

## Qué tenés que devolver
Una sola "ficha" en JSON, dentro de un bloque \`\`\`json. Nada de JavaScript ni HTML. Si algo de lo que pido no se puede con este formato, decímelo en una línea antes de la ficha.

La app tiene 3 pestañas abajo, y cada una puede tener su propia paleta y estilo:
${Object.entries(SECCIONES).map(([k, d]) => `- "${k}": ${d}`).join('\n')}
Gente, Ajustes y Copa usan la paleta y el estilo generales.

## Formato de la ficha
- "formato": 1
- "nombre": nombre del tema (hasta 40 letras)
- "base": ${BASES.map(b => `"${b}" (${BASE_DESC[b]})`).join(', ')}. Es el punto de partida; tu estilo va encima.
- "fuentes": { "titulos": "...", "texto": "...", "otras": ["...", "..."] }. Nombres exactos de Google Fonts. "otras" son fuentes extra que uses en el estilo (hasta 6).
- "tamano_texto": tamaño de la letra del texto, de 14 a 24 (opcional)
- "oscuro": paleta del modo oscuro (obligatoria). "claro": paleta del modo claro (opcional; si falta se usa la oscura). Colores en formato "#rrggbb". Claves:
${Object.keys(COLORES).map(k => `  - "${k}": ${COLOR_DESC[k] || ''}`).join('\n')}
  Con fondo, panel, texto, apagado, acento, destacado, info y linea alcanza; el resto es opcional. El texto tiene que leerse bien: la app avisa si el contraste es bajo.
- "secciones": { "iasejuega": {...}, "partida": {...}, "cubo": {...} }. Cada una puede traer "oscuro", "claro" (solo los colores que cambian) y "estilo".
- "pestanas": nombres de las 3 pestañas, hasta 14 letras: { "iasejuega": "...", "partida": "...", "cubo": "..." }
- "textos": textos de la app que el tema puede cambiar (hasta 18 letras cada uno). Los de siempre son:
${Object.entries(TEXTOS).map(([k, v]) => `  - "${k}": "${v}"`).join('\n')}
- "imagenes": { "nombre": "link" }. Nombres en minúsculas sin espacios. El link tiene que ser https y llevar directo a la imagen (png, jpg, webp o svg). Si no tenés un link seguro, poné "subir": el admin la sube desde la app. En el estilo se usan como var(--img-nombre) o url(img:nombre).
- "iconos": cambiar íconos. Cada uno es el atributo d de un <path> SVG en una caja de 24×24, o "img:nombre" para usar una imagen. Íconos: ${ICONOS.map(k => `"${k}" (${ICONO_DESC[k]})`).join(', ')}.
- "sonidos": ${SONIDOS.map(k => `"${k}" (${SONIDO_DESC[k]})`).join(', ')}. Cada uno puede ser un link https a un audio, "nada" para silenciarlo, o una lista de tonos sintetizados: [{"f": frecuencia 20-8000, "d": duración en segundos (hasta 3), "en": cuándo empieza en segundos, "tipo": "square"|"sine"|"triangle"|"sawtooth", "vol": 0-0.3, "hasta": frecuencia final (opcional), "ruido": true para un golpe de ruido}].
- "estilo": hoja de estilo CSS del tema, para toda la app. Cada sección puede traer la suya, que se suma solo en esa pestaña.

## Reglas del estilo
- Usá las piezas del catálogo de abajo. html, body y .app son la app entera; el tema mete cada regla adentro de la app solo.
- Se puede cambiar todo el aspecto: formas, bordes, esquinas (border-radius, clip-path), sombras, brillos, degradés, texturas, fondos con imágenes, tamaños, posiciones, orden (flex/grid order), animaciones (@keyframes) y @media.
- No se puede: @import, reglas anidadas (cada regla suelta), url() que no sea https, data:image o img:nombre.
- Se usa en el celu con una mano: no tapes botones, no achiques lo que se toca a menos de 40 px, no escondas información.
- Usá las variables de color (var(--bg), var(--a1)…) en vez de colores fijos cuando se pueda, así funcionan los modos claro y oscuro y las secciones.

## Catálogo de piezas
${catalogoTexto()}

## Ejemplo (StarCraft, una raza por pestaña)
Está recortado: donde dice /* … más reglas */ el tema real sigue. Vos devolvé tu estilo completo, sin ese comentario. En el ejemplo las imágenes son archivos de la app (temas/...); vos usá links https o "subir".
\`\`\`json
${ej}
\`\`\`

Si después te paso capturas o los avisos que muestra la app, corregí y devolveme la ficha entera de nuevo.`;
}
