import { MAGIC } from './tema-magic.js';
import { POKEMON } from './tema-pokemon.js';
import { DIABLO } from './tema-diablo.js';
import { ZODIACO } from './tema-zodiaco.js';
import { CHUKU } from './tema-chuku.js';
// Fichas de ejemplo: Arcade, el de siempre, escrito como ficha (sirve de modelo para el
// prompt de "Crear tema con tu IA") y una ficha de prueba con una paleta por sección.
// Consolas de cada raza, con píxeles reales de las capturas oficiales de StarCraft: Remastered (kit de prensa
// de Blizzard), recortados por tools/consolas-reales.py en "9-slice". m = paneles (con el grosor que ocupa cada lado), b = botones, base = la consola entera (barra de abajo), borde = lo que cierra
// el banner: el lado de arriba de la base, o el tubo suelto en zerg. Cada pieza: cortes de la imagen (arriba,
// derecha, abajo, izquierda) y cuántos px de pantalla vale cada px. alto = el de la consola de abajo; pico =
// cuánto sobresale lo que no tapa (cajas, puntas de la trenza, cuerno); cuelga = cuánto baja el borde del banner.
const CONSOLA = {
  terran: { m: [[47, 40, 34, 40], .5, '20px 16px 14px'], b: [[23, 18, 20, 21], .42, '7px'], base: [[88, 220, 34, 303], .54], alto: 94, pico: 12, borde: ['base', [59, 220, 0, 303], .42], cuelga: 13 },
  protoss: { m: [[56, 30, 24, 30], .45, '25px 14px 11px'], b: [[23, 18, 20, 21], .42, '7px'], base: [[118, 174, 38, 174], .54], alto: 108, pico: 19, borde: ['base', [78, 174, 0, 174], .42], cuelga: 13 },
  zerg: { m: [[145, 311, 62, 311], .3, '27px 17px 15px'], b: [[23, 18, 20, 21], .42, '7px'], base: [[192, 311, 62, 105], .54], alto: 134, pico: 29, borde: ['borde', [98, 311, 0, 38], .42], cuelga: 20 },
};
const PIE = 61; // alto de los botones de la barra de abajo: adentro de la pantalla de la consola
const consola = r => {
  const c = CONSOLA[r], u = k => `url(temas/starcraft/consola/${r}-${k}.webp)`;
  const bi = (k, [s, f, grosor], como = 'round') => { const w = s.map(x => Math.round(x * f * 10) / 10 + 'px').join(' ');
    return `border-style:solid;border-width:${grosor || w};border-image:${u(k)} ${s.join(' ')} fill / ${w} / 0 ${como}`; };
  return `.card,.start.attract,.hiscore,.match,.deckbox,.p9{${bi('marco', c.m)};background:none;border-radius:0;box-shadow:none;clip-path:none;backdrop-filter:none}
.btn:not(.ghost),.scores button,.attract .cta{${bi('boton', c.b)};background:none;border-radius:0;clip-path:none;box-shadow:none}
.tabs{margin-top:-${c.alto - PIE}px;padding-top:${c.alto - PIE}px}
.tabs::before{${bi('base', c.base, 'round stretch')}}
.body{padding-bottom:${c.alto - PIE - c.pico + 14}px;scroll-padding-bottom:${c.alto - PIE}px}
.app:has(.probando) .body{padding-bottom:${c.alto - PIE + 50}px}
.life2{margin-bottom:${c.alto - PIE - c.pico}px}
.probando,.pideav{bottom:calc(${c.alto - c.pico + 6}px + var(--sab))}
.bar::after{bottom:-${c.cuelga}px;${bi(c.borde[0], c.borde.slice(1))}}`;
};

export const EJEMPLOS = {
  magic: MAGIC,
  pokemon: POKEMON,
  diablo: DIABLO,
  zodiaco: ZODIACO,
  chuku: CHUKU,
  arcade: { formato: 1, nombre: 'Arcade', base: 'arcade', fuentes: { titulos: 'Press Start 2P', texto: 'VT323' },
    oscuro: { fondo: '#120d1c', panel: '#231a33', texto: '#fff6e0', apagado: '#b3a6c9', acento: '#ff3b30', destacado: '#ffd23f', info: '#41e0ff' },
    claro: { fondo: '#f7e2b5', panel: '#fff8e6', texto: '#1a1020', apagado: '#6d5a7a', acento: '#e0261b', destacado: '#ffbf00', info: '#008fc2' } },
  // StarCraft: una raza por pestaña (iasejuega = Terran, Partida = Protoss, Cubo = Zerg). Emblemas (Liquipedia), retratos y naves de StarCraft II,
  // arte de StarCraft: Remastered de fondo, retratos, consolas por raza, voces del juego y la letra del logo; todo en temas/starcraft.
  starcraft: { formato: 1, nombre: 'StarCraft', base: 'torneo', tamano_texto: 18, avatares: 'sc2',
    fuentes: { titulos: 'Michroma', texto: 'Rajdhani' },
    pestanas: { iasejuega: 'Terran', partida: 'Protoss', cubo: 'Zerg' },
    textos: { ready: 'LISTO', listo: '¿LISTO?', pelea: 'GL HF',
      push_start: 'EN ESPERA', proponer: 'NUEVA MISIÓN', credit: 'MINERALES 50', free_play: 'GAS 0', hi_score: 'RANKING',
      press_start: 'RECLUTAR', insert_coin: 'VACANTE', nuevo_retador: 'NUEVO RECLUTA', jugador_listo: 'EN SERVICIO',
      elegi_cubero: 'ELEGÍ TU UNIDAD', ganador: 'VICTORIA', lleno: 'SUMINISTRO 8/8' },
    imagenes: {
      terran: 'temas/starcraft/terran.webp', protoss: 'temas/starcraft/protoss.webp', zerg: 'temas/starcraft/zerg.webp',
      'fondo-terran': 'temas/starcraft/fondo-terran.webp', 'fondo-protoss': 'temas/starcraft/fondo-protoss.webp', 'fondo-zerg': 'temas/starcraft/fondo-zerg.webp',
      'nave-terran': 'temas/starcraft/nave-terran.webp', 'nave-protoss': 'temas/starcraft/nave-protoss.webp', 'nave-zerg': 'temas/starcraft/nave-zerg.webp', 'nave-adjunta': 'temas/starcraft/nave-adjunta.webp',
      logo: 'temas/starcraft/logo.webp', adjunta: 'temas/starcraft/retratos/adjutant-c.webp',
      minerales: 'temas/starcraft/minerales.webp', gema: 'temas/starcraft/consola/protoss-gema.webp',
      'gas-terran': 'temas/starcraft/gas-terran.webp', 'gas-protoss': 'temas/starcraft/gas-protoss.webp', 'gas-zerg': 'temas/starcraft/gas-zerg.webp',
      raynor: 'temas/starcraft/raynor.webp', artanis: 'temas/starcraft/artanis.webp', kerrigan: 'temas/starcraft/kerrigan.webp',
      'sup-terran': 'temas/starcraft/suministro-terran.webp', 'sup-protoss': 'temas/starcraft/suministro-protoss.webp', 'sup-zerg': 'temas/starcraft/suministro-zerg.webp' },
    iconos: { cal: 'img:terran', sword: 'img:protoss', cube: 'img:zerg' },
    // Voces del juego: errores = "Not enough minerals" de cada raza, avisos, mesa completa, VS, victoria y derrota.
    sonidos: {
      coin: [{ f: 1800, d: .04, tipo: 'sine', vol: .05 }, { f: 2600, d: .09, en: .04, tipo: 'sine', vol: .05 }],
      up: [{ f: 1500, d: .04, tipo: 'sine', vol: .04 }], down: [{ f: 480, d: .05, tipo: 'sine', vol: .05 }],
      tick: [{ f: 3000, d: .015, tipo: 'square', vol: .02 }],
      ding: 'temas/starcraft/sonidos/t-reportando.mp3', error: 'temas/starcraft/sonidos/t-minerales.mp3', full: 'temas/starcraft/sonidos/scv-listo.mp3',
      vs: 'temas/starcraft/sonidos/nuclear.mp3', win: 'temas/starcraft/sonidos/p-poder.mp3', ko: 'temas/starcraft/sonidos/p-pilones.mp3' },
    oscuro: { fondo: '#05080d', panel: '#0e1620', texto: '#e2ecf5', apagado: '#93a6b8', acento: '#2f8fe0', destacado: '#9fd8ff', info: '#f2b233', linea: '#4d6a85',
      contorno: '#000000', texto_consola: '#e2ecf5', consola: '#0e1620', consola_borde: '#4d6a85', consola_arriba: '#1a2532', consola_abajo: '#06090d',
      consola_boton: '#1d3550', consola_boton2: '#122338', consola_luz: '#5f9fd8', consola_sombra: '#04070b', consola_apagado: '#93a6b8', tarjeta: '#0e1620', tarjeta2: '#17263a' },
    // Interfaz de StarCraft II para toda la app
    estilo: `
@font-face{font-family:"StarCraft";src:url(temas/starcraft/starcraft.ttf) format("truetype");font-display:swap}
.app{isolation:isolate;background:#000;--retrato:var(--img-adjunta);--nave:var(--img-nave-adjunta);--fondo:var(--img-nave-adjunta)}
.app::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.52),rgba(0,0,0,.64) 40%,rgba(0,0,0,.76)),var(--fondo,none) center top/cover no-repeat}
.app::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:40;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
.bar h2{font-family:"StarCraft",var(--disp);font-size:20px;line-height:1.15;letter-spacing:1px;color:var(--a2);text-shadow:0 0 12px color-mix(in srgb,var(--a2) 60%,transparent),0 2px 0 #000}
.app .bart h2{position:relative;font-size:16px;line-height:1.1;padding-left:64px;min-height:54px;max-height:none;display:flex;align-items:center;overflow:visible;background:linear-gradient(90deg,rgba(0,0,0,.7) 70%,transparent);text-shadow:0 0 3px #000,0 2px 0 #000,0 0 14px color-mix(in srgb,var(--a1) 70%,transparent)}
.app .bart h2::before{content:"";position:absolute;left:0;top:50%;margin-top:-27px;width:52px;height:52px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0 1px,transparent 1px 3px),var(--retrato,none) center/cover;border:1px solid var(--a2);box-shadow:0 0 0 2px #000,0 0 12px color-mix(in srgb,var(--a2) 45%,transparent),inset 0 0 14px rgba(0,0,0,.7);animation:transmision 6s infinite}
@keyframes transmision{0%,90%,100%{filter:none}91%{filter:brightness(1.7) contrast(1.5)}93%{filter:hue-rotate(50deg) brightness(.6)}95%{filter:brightness(1.3) saturate(.3)}}
@media (prefers-reduced-motion:reduce){.app .bart h2::before{animation:none}}
.bar small,.barsub{color:var(--mute)}
.sec,h3.sec,h4.sec,.lbl{font-family:var(--disp);text-transform:uppercase;letter-spacing:1.5px;font-size:11px;color:var(--a2)}
.btn{font-family:var(--disp);font-size:11px;letter-spacing:1.5px;text-transform:uppercase;border-radius:2px;clip-path:none;color:#fff;border:1px solid color-mix(in srgb,var(--a1) 55%,white);background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 60%,black),color-mix(in srgb,var(--a1) 22%,black));box-shadow:inset 0 0 14px color-mix(in srgb,var(--a1) 65%,transparent),0 0 10px color-mix(in srgb,var(--a1) 35%,transparent);text-shadow:0 0 6px var(--a1)}
.btn.ghost{color:var(--ink);background:rgba(0,0,0,.45);border:1px solid var(--line);box-shadow:inset 0 0 10px rgba(0,0,0,.6);text-shadow:none}
.seg2 button,.seg3 button,.chips button,.mana button{border-radius:2px;background:rgba(0,0,0,.5);border:1px solid var(--line)}
.seg2 button[aria-pressed=true],.seg3 button[aria-pressed=true],.chips button[aria-pressed=true],.mana button[aria-pressed=true],.rbar button[aria-pressed=true],.pside .sale[aria-pressed=true]{background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 62%,#000),color-mix(in srgb,var(--a1) 28%,#000))!important;color:#fff!important;border:1px solid var(--a2);box-shadow:inset 0 0 12px var(--a1),0 0 8px color-mix(in srgb,var(--a1) 60%,transparent)}
.seg2 button[aria-pressed=true] small,.seg3 button[aria-pressed=true] small,.rbar button[aria-pressed=true] small{color:#dbe9f5!important}
.barico a{border-radius:2px;clip-path:none;background:linear-gradient(180deg,#1b2633,#070b10);border:1px solid var(--line);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.barico a.on{background:color-mix(in srgb,var(--a1) 40%,black);box-shadow:inset 0 0 10px var(--a1);color:#fff}
input,textarea,.desp-b{border-radius:2px;background:rgba(0,0,0,.6);border:1px solid var(--line);color:var(--ink)}
.ticker{border-radius:0;background:rgba(0,0,0,.6);border:1px solid var(--line)}
.ticker small{display:none}
.tk-ad::before,.tk-cp::before{content:"";flex:none;width:18px;height:18px;margin-right:4px;background:var(--img-minerales) center/contain no-repeat}
.tk-cp::before{background-image:var(--gas,var(--img-gas-terran))}
.tk-cp .tk-cup{display:none}
.tk-sup{display:flex;align-items:center;gap:4px;flex:none}
.tk-sup::before{content:"";flex:none;width:18px;height:18px;background:var(--suministro,var(--img-sup-terran)) center/contain no-repeat}
.tk-sup b{font-family:var(--disp);color:#3ef03e;text-shadow:0 1px 0 #000}
.tk-sup b.full{color:#ff2e2e}
.tabs a{font-family:"StarCraft",var(--disp);font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--mute);text-shadow:0 1px 2px #000,0 0 6px #000,0 0 10px #000}
.tabs a svg{width:28px;height:28px;margin-bottom:1px;opacity:.8;filter:grayscale(.6) drop-shadow(0 0 2px #000) drop-shadow(0 0 5px #000)}
.tabs a.on{color:var(--a2);text-shadow:0 0 8px var(--a2);background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--a2) 28%,transparent),transparent 70%)}
.tabs a.on svg{opacity:1;filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 7px var(--a2))}
.plup{display:none}
.rk .bars i:not(.f){color:#05080d}
.vsn,.vsf,.wname,.wword,.vsmark span,.rres b,.sel-t{-webkit-text-stroke:0}
.vsmark span,.wword{font-family:"StarCraft",var(--disp)}
/* el VS se abre desde cualquier pestaña: el campo de batalla de esa raza */
.vsbg{background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.8)),var(--fondo) center/cover;opacity:1}
.vsmark span{color:var(--a2);text-shadow:0 0 18px var(--a2),0 0 44px var(--a1),0 4px 0 #000}
.vsav{border:1px solid #000;border-radius:0;box-shadow:0 0 22px color-mix(in srgb,var(--a2) 50%,transparent)}
.vsn{color:#fff;text-shadow:0 2px 0 #000,0 0 14px var(--a1)}
.vsf{color:#fff;text-shadow:0 0 18px var(--a2),0 0 6px var(--a1)}
.rays{opacity:.2}
.wword{color:var(--a2);transform:none;text-shadow:0 0 18px var(--a1),0 3px 0 #000}
.wname{color:#fff;text-shadow:0 0 12px var(--a1),0 3px 0 #000}
.wx .hint{color:var(--ink);text-shadow:0 1px 2px #000}
.vst,.vsseed{background:rgba(0,0,0,.85);color:var(--ink);border:1px solid var(--line);border-radius:0}
.vsn,.vsf,.wname{font-family:var(--disp)}
.vs{font-family:"StarCraft",var(--disp);color:var(--a2);-webkit-text-stroke:0;text-shadow:0 0 10px color-mix(in srgb,var(--a2) 60%,transparent)}
.vs .sc{font-family:var(--disp);font-size:11px;letter-spacing:1px;color:var(--a3);text-shadow:none}
.start.attract{border-radius:0;border:1px solid var(--line);background:rgba(0,0,0,.55)}
.attract .marq{font-family:var(--disp);background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--a2) 30%,transparent),transparent);color:var(--a2)}
.attract .ready{font-family:"StarCraft",var(--disp);color:var(--a2);text-shadow:0 0 14px var(--a2)}
.attract .cta{font-family:var(--disp);border-radius:2px;background:color-mix(in srgb,var(--a1) 40%,black);border:1px solid color-mix(in srgb,var(--a1) 60%,white);box-shadow:inset 0 0 12px var(--a1);color:#fff}
.attract .credit{font-family:var(--disp);color:var(--a3)}
.hiscore{border-radius:0;border:1px solid var(--line);background:rgba(0,0,0,.55);font-family:var(--disp)}
/* encabezado: la escena de cada raza, cerrada abajo por el borde de su consola */
.bar{position:relative;z-index:5;border-bottom:0;padding-bottom:18px}
.bar::after{content:"";position:absolute;left:0;right:0;z-index:-1;pointer-events:none;filter:drop-shadow(0 4px 5px rgba(0,0,0,.75))}
.body{padding-top:30px}
/* abajo, la consola entera: los emblemas van en la pantalla y lo que se desplaza pasa por detrás */
.tabs,.app .tabs{position:relative;z-index:6;background:none;border:0;border-radius:0;box-shadow:none;pointer-events:none}
.tabs::before{content:"";position:absolute;inset:0;z-index:-1;filter:drop-shadow(0 -3px 5px rgba(0,0,0,.7))}
.tabs a{pointer-events:auto;padding:3px 0 15px;height:61px;box-sizing:border-box}
.bar{background:linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.12) 55%,rgba(0,0,0,.3)),linear-gradient(180deg,rgba(0,0,0,.1) 35%,rgba(0,0,0,.72)),var(--nave) var(--lado,center)/cover}
.barsub,.bar small{color:#d5e2ee;text-shadow:0 1px 2px #000,0 0 6px #000}
.barsub>a,.barsub>button,.barsub>.chip{text-shadow:none}
.start.attract::before{content:"";display:block;width:min(78%,290px);aspect-ratio:584/242;margin:2px auto -6px;background:var(--img-logo) center/contain no-repeat}
.sel-t{font-family:"StarCraft",var(--disp);font-size:25px;color:var(--a2);-webkit-text-stroke:0;text-shadow:0 0 14px var(--a1),0 2px 0 #000}
.plgrid:not(:has(.plps:not(:empty))) .plps{display:none}
/* unidades: retrato con el color de equipo y placa de la consola */
.plhud{background:linear-gradient(90deg,color-mix(in srgb,var(--pc) 55%,#05080d),#0a1018 70%);border:1px solid color-mix(in srgb,var(--pc) 70%,#9fb4c6);border-left-width:4px;border-radius:0;box-shadow:0 0 0 1px #000,inset 0 1px 0 rgba(255,255,255,.18);clip-path:polygon(0 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%);min-height:26px;padding:3px 5px}
.plnm{font:400 9.5px/1.4 var(--disp);letter-spacing:0;text-shadow:0 1px 2px #000}
.plps{font:700 11px/1.1 var(--body);letter-spacing:.8px;word-spacing:0;text-transform:uppercase;color:var(--a2);text-shadow:0 1px 2px #000;animation:none}
.pl .plp{background:#05080d;border:2px solid var(--pc);outline:1px solid #000;box-shadow:0 0 10px color-mix(in srgb,var(--pc) 45%,transparent);overflow:hidden}
.pl .plp::after{z-index:2;background:repeating-linear-gradient(0deg,rgba(0,0,0,.2) 0 1px,transparent 1px 3px),linear-gradient(0deg,color-mix(in srgb,var(--pc) 55%,transparent),transparent 34%);box-shadow:inset 0 0 12px rgba(0,0,0,.8)}
.pl .plp:has(.plimg)::after{background:none;box-shadow:none}
.pl.empty .plp{background:#070b10}
.pl.sel .plp{border-color:#fff;box-shadow:0 0 0 1px var(--a2),0 0 18px var(--a2);animation:none}
.plbig .pl.sel .plp{border-color:var(--pc);box-shadow:0 0 14px var(--pc)}
.plbig .plps{display:none}
.plgrid .pl.listo .plp{border-color:#3ef03e;box-shadow:0 0 14px #3ef03e}
.pl.listo .plps{color:#3ef03e!important}
.plq b{font:700 10px/1.1 var(--body);color:var(--a2)}
.plok{top:auto;bottom:6px;transform:translateX(-50%);font:400 9px var(--disp);letter-spacing:1px;padding:4px 7px;background:#0c2a0c;color:#5dff5d;border:1px solid #3ef03e;box-shadow:0 0 10px rgba(62,240,62,.6)}
.trait button{background:linear-gradient(180deg,#24405c,#0b141f);color:var(--a2);border:1px solid var(--line);border-radius:2px}
.trait .tv i{width:44px;border:1px solid #000;box-shadow:0 0 8px rgba(255,255,255,.25)}
.wcrown svg{display:none}
.wcrown::before{content:"";display:block;width:74px;height:74px;margin:-30px auto 0;background:var(--emblema,var(--img-terran)) center/contain no-repeat;filter:drop-shadow(0 0 12px var(--a2))}
.prize svg{display:none}
.prize>span{flex:none;width:38px;height:38px;background:var(--img-minerales) center/contain no-repeat}
.wav{margin-top:74px;border:2px solid var(--a2);box-shadow:0 0 26px color-mix(in srgb,var(--a2) 60%,transparent)}
/* la partida y los dados: consola, sin restos del Arcade */
.hp,.pside .hp{position:relative;width:92%;height:17px;transform:none;background:#0b0f0b;border:1px solid #6b7a88;box-shadow:0 0 0 1px #000,0 0 8px rgba(0,0,0,.8);padding:2px}
.pside .hp{flex:none}
@media (max-height:700px){.pside .hp{height:9px;padding:1px}.life2.celu:has(.extra){grid-template-rows:minmax(0,.9fr) auto auto minmax(0,1.1fr)}.life2.celu:has(.clk){grid-template-rows:minmax(0,1fr) auto auto minmax(0,1fr)}.pside:has(.clk) .lrow .n{font-size:44px}}
.hp i{background:linear-gradient(180deg,#a5ff86,#35d41f 45%,#128a08);box-shadow:0 0 9px rgba(62,240,62,.55);transition:width .25s ease-out}
.hp.media i{background:linear-gradient(180deg,#fff0a0,#f2c21c 45%,#a87408);box-shadow:0 0 9px rgba(242,194,28,.55)}
.hp.poca i{background:linear-gradient(180deg,#ffb09a,#f0341c 45%,#8f0d04);box-shadow:0 0 11px rgba(240,52,28,.8)}
.hp::after{content:"";position:absolute;inset:2px;background:repeating-linear-gradient(90deg,transparent 0 calc(5% - 2px),#05080a calc(5% - 2px) 5%)}
.pside .n{color:#fff;text-shadow:0 0 16px color-mix(in srgb,var(--a3) 70%,transparent),0 3px 0 #000}
.delta{font:700 26px var(--body);-webkit-text-stroke:0;text-shadow:0 0 8px #000,0 2px 0 #000}
.delta.up{color:#5dff5d}.delta.dn{color:#ff5a4f}
.kot,.kogg,.rres b,.mmp b,.dcount b{font-family:"StarCraft",var(--disp);-webkit-text-stroke:0}
.kot{color:#ff4a34;text-shadow:0 0 16px #ff2a10,0 2px 0 #000}
.pside .tag,.pside .who .gm,.pside .sale,.tool small,.rbar button small,.led small,.syncrow .dot,.syncrow .libro,.rres small,.mmt,.mmgo,.curve small,.dli .cmc,.alsor button small,.ticker small{font:700 11px/1 var(--body);letter-spacing:.6px;text-transform:uppercase}
.campeones .ca .y,.dcount,.mana,.lst b,.plst{font-family:var(--disp);letter-spacing:0}
.campeones .ca .y{font-size:15px}
.mmgo{background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 62%,#000),color-mix(in srgb,var(--a1) 28%,#000));color:#fff;border:1px solid var(--a2);border-radius:2px;box-shadow:inset 0 0 12px var(--a1)}
.pside .tag{background:rgba(0,0,0,.6);color:var(--mute);border:1px solid var(--line)}
.pside .tag.yo{background:color-mix(in srgb,var(--a2) 25%,#000);color:var(--a2);border-color:var(--a2)}
.pside .who .gm{background:rgba(0,0,0,.6);color:var(--a2);border:1px solid var(--line)}
.pips i{border-radius:0;border-color:var(--line)}
.pside .pips i.on{background:#8dff2e;box-shadow:0 0 6px #6dff1e}
.tool,.rbar button{background:linear-gradient(180deg,#22364d,#0a121c);border:1px solid var(--line);border-radius:2px;box-shadow:inset 0 0 0 1px #000,inset 0 1px 8px rgba(255,255,255,.14);color:var(--a2)}
.tool:hover{background:linear-gradient(180deg,#2f4a69,#101c2a)}
.tool small,.rbar button small{font-size:10px;letter-spacing:0;color:var(--ink)}
.tool.ok small{font-size:10px;letter-spacing:0;color:inherit}
.tool.ok b{font:700 17px/1 var(--body)}
.tool svg,.rbar svg{display:none}
.tool>span,.rbar button>span:not(.x){display:block;width:25px;height:25px;background:var(--a2);-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}
.tool.big>span{width:36px;height:36px}
[aria-label="Tirar d6"]{--ic:url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%221.7%22 stroke-linejoin=%22round%22 stroke-linecap=%22round%22%3E%3Cpath d=%22M12 2.5 20.5 7v10L12 21.5 3.5 17V7zM3.5 7 12 11.5 20.5 7M12 11.5v10%22/%3E%3Cpath d=%22M12 7h.01M7 12h.01M8.6 16.4h.01M16.2 14.4h.01%22 stroke-width=%222.6%22/%3E%3C/svg%3E")}
[aria-label="Tirar d20"]{--ic:url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%221.7%22 stroke-linejoin=%22round%22 stroke-linecap=%22round%22%3E%3Cpath d=%22M12 2 21 7v10l-9 5-9-5V7zM12 6.6 17.6 16H6.4zM12 2v4.6M21 7l-3.4 9M3 7l3.4 9M6.4 16 3 17M17.6 16 21 17M6.4 16 12 22l5.6-6%22/%3E%3C/svg%3E")}
[aria-label="Tirar Moneda"]{--ic:url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%221.7%22 stroke-linejoin=%22round%22 stroke-linecap=%22round%22%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%229.5%22/%3E%3Ccircle cx=%2212%22 cy=%2212%22 r=%226.6%22 stroke-width=%221%22/%3E%3Cpath d=%22M12 7.6 13.4 10.6 16.4 12 13.4 13.4 12 16.4 10.6 13.4 7.6 12 10.6 10.6z%22 fill=%22%23fff%22/%3E%3C/svg%3E")}
[aria-label="Cambiar a un celu en la mesa"]{--ic:url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%221.7%22 stroke-linejoin=%22round%22 stroke-linecap=%22round%22%3E%3Crect x=%222.5%22 y=%224%22 width=%227.5%22 height=%2216%22 rx=%221.4%22/%3E%3Crect x=%2214%22 y=%224%22 width=%227.5%22 height=%2216%22 rx=%221.4%22/%3E%3Cpath d=%22M10 12h4M5 17h2.5M16.5 17H19%22/%3E%3C/svg%3E")}
[aria-label="Cambiar a cada uno con su celu"]{--ic:url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%221.7%22 stroke-linejoin=%22round%22 stroke-linecap=%22round%22%3E%3Crect x=%226%22 y=%222%22 width=%2212%22 height=%2220%22 rx=%221.6%22/%3E%3Cpath d=%22M6 12h12M9.6 7.8 12 5.4l2.4 2.4M9.6 16.2 12 18.6l2.4-2.4%22/%3E%3C/svg%3E")}
.rbar button:last-child{background:linear-gradient(180deg,#3a2020,#140808);border-color:#8a4a3a;color:#ffb9a8;box-shadow:inset 0 0 0 1px #000}
.rbar .x{font:700 20px/1 var(--body)}
.rres b{color:#fff;text-shadow:0 0 20px var(--a3),0 0 46px var(--a1),0 4px 0 #000}
.rhint{color:var(--mute)}
.led{background:linear-gradient(180deg,#02060a,#071018);border:1px solid var(--line);border-radius:2px;box-shadow:inset 0 0 0 1px #000,inset 0 0 12px color-mix(in srgb,var(--a3) 25%,transparent)}
.led small{color:var(--mute)}
.led b{font:400 17px/1 var(--disp);letter-spacing:0;color:var(--a3);text-shadow:0 0 9px var(--a3)}
.led.warn b{color:#ff4a34;text-shadow:0 0 10px #ff2a10}
.syncrow .libro{background:rgba(0,0,0,.6);border:1px solid var(--line);border-radius:2px;color:var(--ink);box-shadow:none}
.syncrow .dot{color:#3ef03e}
${consola('terran')}
.toast{font-family:var(--disp);font-size:12px;letter-spacing:.5px;border-radius:2px;background:rgba(0,0,0,.85);border:1px solid var(--a2);color:var(--a2);box-shadow:0 0 14px color-mix(in srgb,var(--a2) 40%,transparent)}
`,
    secciones: {
      // Terran: Korhal, metal azul acero, remaches y franjas de peligro
      iasejuega: { oscuro: { acento: '#2f8fe0', destacado: '#9fd8ff', info: '#f2b233', linea: '#5b7894' },
        sonidos: { ding: 'temas/starcraft/sonidos/t-reportando.mp3', error: 'temas/starcraft/sonidos/t-minerales.mp3', full: 'temas/starcraft/sonidos/scv-listo.mp3', coin: 'temas/starcraft/sonidos/t-listos.mp3' },
        estilo: `
.app{--emblema:var(--img-terran);--fondo:var(--img-fondo-terran);--nave:var(--img-nave-terran);--lado:center 40%;--retrato:var(--img-raynor);--suministro:var(--img-sup-terran)}
${consola('terran')}
` },
      // Protoss: Aiur, oro y energía celeste
      partida: { oscuro: { fondo: '#060a18', panel: '#101a36', acento: '#1e9fd6', destacado: '#f3c04a', info: '#62f0ff', linea: '#c9a43a',
        consola: '#101a36', consola_borde: '#c9a43a', consola_arriba: '#1a2650', consola_abajo: '#060a18', consola_boton: '#203070', consola_boton2: '#152150',
        consola_luz: '#62f0ff', consola_sombra: '#05081a', consola_apagado: '#9aa8cc', tarjeta: '#101a36', tarjeta2: '#1f2d5c', ok: '#62f0ff', dorado: '#f3c04a' },
        sonidos: { ding: 'temas/starcraft/sonidos/p-investigacion.mp3', error: 'temas/starcraft/sonidos/p-minerales.mp3', full: 'temas/starcraft/sonidos/p-purga.mp3',
          vs: 'temas/starcraft/sonidos/nuclear.mp3', win: 'temas/starcraft/sonidos/p-poder.mp3', ko: 'temas/starcraft/sonidos/p-pilones.mp3' },
        estilo: `
.app{--emblema:var(--img-protoss);--fondo:var(--img-fondo-protoss);--nave:var(--img-nave-protoss);--retrato:var(--img-artanis);--gas:var(--img-gas-protoss);--suministro:var(--img-sup-protoss)}
.app{--dado:#17408f;--dado-linea:#62f0ff;--dado-tinta:#effdff;--dado-letra:"StarCraft"}
.dd{--pano:#12305a;--madera:#b08a2e;--vaso:#1f3f7a}
@media (max-height:720px){.ddjuego .ddpano{flex-basis:142px;margin-bottom:0}.ddjuego .ddbandeja{height:62px}.ddjugar .btn{min-height:46px}}
${consola('protoss')}
.tabs::after{content:"";position:absolute;left:50%;top:10px;width:74px;height:30px;margin-left:-37px;background:var(--img-gema) center/contain no-repeat}
.bar::before{content:"";position:absolute;left:50%;bottom:-10px;width:57px;height:24px;margin-left:-28px;background:var(--img-gema) center/contain no-repeat;pointer-events:none}
.ctl{background:linear-gradient(#1a2650,#060a18);border-block:2px solid var(--line)}
.tool,.rbar button{border-radius:10px 2px;background:linear-gradient(#24357a,#0c1430)}
.lb,.pb{border:1px solid var(--line);border-radius:14px 3px;background:radial-gradient(ellipse at 50% 0,rgba(98,240,255,.35),transparent 65%),linear-gradient(#24357a,#0a1130);color:#dff8ff;box-shadow:inset 0 0 0 1px #000,0 0 10px rgba(98,240,255,.3);text-shadow:0 0 8px #62f0ff}
.pside,.pside.opp,.pside.top{background:linear-gradient(180deg,rgba(6,10,24,.5),rgba(6,10,24,.78))}
.tool.ok{background:linear-gradient(#ffe38a,#d9a21e);color:#120d02}
.syncrow{background:#05081a;border-color:var(--line)}
.mymatch{border-radius:0;border:1px solid var(--line);background:linear-gradient(120deg,rgba(31,45,92,.9),rgba(6,10,24,.9) 60%);box-shadow:0 0 16px rgba(98,240,255,.2)}
.vsbg{background:linear-gradient(180deg,rgba(6,10,24,.35),rgba(6,10,24,.8)),var(--img-fondo-protoss) center/cover;opacity:1}
.vsmark span{color:#62f0ff;text-shadow:0 0 18px #62f0ff,0 0 44px #1e9fd6,0 4px 0 #05081a}
.vsn{color:var(--a2);text-shadow:0 2px 0 #000,0 0 14px rgba(243,192,74,.5)}
.vsf{color:#fff;text-shadow:0 0 18px #62f0ff,0 0 6px #1e9fd6}
.roll3d{background:radial-gradient(ellipse at 50% 60%,rgba(29,45,102,.7) 0%,rgba(5,8,26,.95) 70%),var(--img-fondo-protoss) center/cover}
.rays{background:repeating-conic-gradient(#f3c04a 0 5deg,transparent 5deg 18deg);opacity:.2}
.wword{color:var(--a2);transform:none;text-shadow:0 0 18px #62f0ff,0 3px 0 #000}
.wname{color:#fff;text-shadow:0 0 12px #1e9fd6,0 3px 0 #000}
` },
      // Zerg: Char, carne violeta, bordes orgánicos que laten, naranja y verde ácido
      cubo: { oscuro: { fondo: '#0e0510', panel: '#22102a', texto: '#f3e6f2', apagado: '#b996b8', acento: '#9b2fae', destacado: '#ff9a3c', info: '#c6ff3d', linea: '#6a2462', tarjeta: '#22102a', tarjeta2: '#3a1640', ok: '#c6ff3d' },
        sonidos: { ding: 'temas/starcraft/sonidos/z-evolucion.mp3', error: 'temas/starcraft/sonidos/z-minerales.mp3', full: 'temas/starcraft/sonidos/z-overlords.mp3' },
        estilo: `
.app{--emblema:var(--img-zerg);--fondo:var(--img-fondo-zerg);--nave:var(--img-nave-zerg);--lado:center 55%;--retrato:var(--img-kerrigan);--gas:var(--img-gas-zerg);--suministro:var(--img-sup-zerg)}
${consola('zerg')}
.p9{border-radius:22px 8px 26px 6px/12px 20px 8px 24px}
.card,.p9{animation:latido 3.2s ease-in-out infinite}
@keyframes latido{0%,100%{filter:none}50%{filter:drop-shadow(0 0 7px rgba(155,47,174,.7))}}
@media (prefers-reduced-motion:reduce){.card,.p9{animation:none}}
` },
    } },
  // Street Fighter II, como la versión HD Remix: los brochazos azules y rojos y los marcos plateados de la pantalla de selección,
  // el marcador de la pelea y un escenario por pestaña (las piezas las recorta tools/streetfighter.py).
  // Los avatares son los 17 personajes, pintados con los rasgos de cada uno (avatares: 'sf2' -> js/avatares-sf2.js).
  streetfighter: { formato: 1, nombre: 'Street Fighter', base: 'arcade', tamano_texto: 18, avatares: 'sf2',
    fuentes: { titulos: 'Bangers', texto: 'Barlow Condensed' },
    textos: { pelea: 'FIGHT!', ganador: 'YOU WIN!', elegi_cubero: 'CHARACTER SELECT', push_start: 'PRESS START', nuevo_retador: 'HERE COMES A NEW…' },
    imagenes: Object.fromEntries(['logo', 'azul', 'rojo', 'base', 'templo', 'castillo', 'ko', 'mapa', 'hadoken', 'shadaloo'].map(n => [n, `temas/streetfighter/${n}.webp`])),
    iconos: { cal: 'img:mapa', sword: 'img:hadoken', cube: 'img:shadaloo' },
    oscuro: { fondo: '#101a3f', panel: '#0d1430', texto: '#f7f8ff', apagado: '#aebbe6', acento: '#e01f1f', destacado: '#ffc928', info: '#6cb0ff', linea: '#8f9ab8',
      dorado: '#ffc928', rojo: '#e01f1f', celeste: '#6cb0ff', consola: '#101a3f', consola_borde: '#8f9ab8', consola_arriba: '#1c2a5e', consola_abajo: '#090e24',
      consola_boton: '#26376f', consola_boton2: '#1a2a63', consola_luz: '#93a4d8', consola_sombra: '#0a1027', tarjeta: '#0d1430', tarjeta2: '#1a2a63' },
    claro: { fondo: '#dfe6f7', panel: '#ffffff', texto: '#0c1230', apagado: '#4a5678', acento: '#c81616', destacado: '#ffc21a', info: '#0f479f', linea: '#7c87a6',
      dorado: '#ffc928', rojo: '#c81616', celeste: '#0f479f', consola: '#101a3f', consola_borde: '#8f9ab8', consola_arriba: '#1c2a5e', consola_abajo: '#090e24',
      consola_boton: '#26376f', consola_boton2: '#1a2a63', consola_luz: '#93a4d8', consola_sombra: '#0a1027', tarjeta: '#0d1430', tarjeta2: '#1a2a63' },
    estilo: `
@font-face{font-family:"SF Numeros";src:url(temas/streetfighter/numeros.woff2) format("woff2");font-display:swap}
.app{--dsz:1;--r:0px;--bw:2px;--num:"SF Numeros","Barlow Condensed",sans-serif;--plata:linear-gradient(135deg,#fff,#a3acc0 28%,#eef1f8 52%,#828ca6 78%,#d3d9e8) 1;--noche:#090e24;--escena:var(--img-base);--lado:46% 30%;
  --fuego:linear-gradient(180deg,#fff 12%,#ffe25a 36%,#ffa01f 62%,#e8261c 92%);--nombre:linear-gradient(180deg,#fff 14%,#ffe25a 42%,#ff9f2a 66%,#e648c8 96%);
  background:#101a3f var(--img-azul) center/cover}
.app[data-mode=light]{background:linear-gradient(#e9eefbd9,#d5dff5e6),var(--img-azul) center/cover}
.app::after{background:none}

.bar{background:var(--noche);border-bottom:0;box-shadow:0 2px 0 #000,0 4px 0 #aab3c8,0 6px 0 #000}
.bar .sky.city{background-image:var(--escena)!important;background-size:cover;background-position:var(--lado)}
.bar .sky.city::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#090e2466,#090e2400 40%,#090e2499)}
.bar h2,.bar .bart h2.fit{font:italic 400 38px/1.05 var(--disp);color:#0000;background:var(--fuego);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;text-shadow:none;letter-spacing:.02em;padding:2px 10px 2px 2px;filter:drop-shadow(1.5px 0 0 #000) drop-shadow(-1.5px 0 0 #000) drop-shadow(0 1.5px 0 #000) drop-shadow(0 -1.5px 0 #000) drop-shadow(2px 3px 0 #000)}
.bar .bart h2.fit{font-size:clamp(18px,max(calc(var(--w) / (var(--n) * .5)),min(calc(var(--w) * 1.8 / (var(--n) * .5)),25px)),38px);line-height:1.04;background-size:100% calc(1.04em + 7px);padding:7px 10px 1px 2px;max-height:none}
.barsub small{background:#090e24e0;color:#fff;border:0;border-left:4px solid #e01f1f;padding:3px 9px;font-weight:500}
.barico a{background:#0d1430;color:#fff;border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000}
.barico a.on{background:#c81616;color:#fff;box-shadow:0 0 0 2px #000}
.ticker{background:#090e24;border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000;color:#fff}
.ticker :is(b,span){color:#fff}
.ticker small{font:italic 400 15px/1 var(--disp);letter-spacing:.03em;color:#ffc928}

:is(.card,.daycard,.deckbox,.match,.timer,.hero,.total,.hrow,.xf,.dlines,.mybal,.tr,.mymatch,.hiscore,.htab,.p9){background:var(--panel);border:2px solid;border-image:var(--plata);border-radius:0;box-shadow:0 0 0 2px #000}
:is(.hiscore,.htab,.mymatch,.p9){background:#0d1430}
.start.attract{border:2px solid;border-image:var(--plata);border-radius:0;box-shadow:0 0 0 2px #000}
.sec,.sel-t,.dwhen,.tour-c h3{font:italic 400 27px/1.1 var(--disp);letter-spacing:.03em;color:#0000;background:var(--fuego);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;text-shadow:none;filter:drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000) drop-shadow(0 -1px 0 #000) drop-shadow(1px 2px 0 #000)}
.sel-t{font-size:36px;margin-bottom:10px}
.sec .emo{color:#fff}
.sec :is(small,.mute,a){font:500 16px/1.1 var(--body);letter-spacing:0;color:#dfe6ff}
.lbl{font:700 16px/1.2 var(--body);letter-spacing:0;text-transform:none}
.bar .barsub .chip,.bar .barsub button,.bar .barsub select{font:italic 400 16px/1 var(--disp);letter-spacing:.03em}
.btn{font:italic 400 20px/1.1 var(--disp);letter-spacing:.04em;background:linear-gradient(180deg,#f23a2c,#b80f0f);color:#fff;border:2px solid;border-image:var(--plata);border-radius:0;box-shadow:0 0 0 2px #000,0 5px 0 #000;text-shadow:1px 1px 0 #000,-1px 0 0 #000,0 -1px 0 #000}
.btn:active{transform:translateY(3px);box-shadow:0 0 0 2px #000}
.btn.small{font-size:17px}
.btn.ghost{background:linear-gradient(180deg,#2b4494,#14235a);color:#fff}
.chips button,:is(.seg2,.seg3) button{border-radius:0}
:is(.seg2,.seg3) button{font:italic 400 19px/1.05 var(--disp);letter-spacing:.03em}
.org button{border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000}
:is(.seg2,.seg3) button small{font:500 15px/1.1 var(--body);letter-spacing:0}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff!important;opacity:1}
.crown{font:italic 400 16px/1 var(--disp);letter-spacing:.03em}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:#c81616!important;color:#fff!important}

.hud{background:#090e24;font:italic 400 17px/1 var(--disp);letter-spacing:.04em}
.hud .up{color:#ff6a58}
.trait button{background:#1a2a63;color:#fff;border:2px solid;border-image:var(--plata);outline:1px solid #000}
.trait :is(.tl,.tv){font-size:16px}
.plgrid{gap:16px 9px}
.plhud{position:relative;display:block;min-height:36px;padding:0;background:none;border:0;box-shadow:none}
.plup{position:absolute;right:0;top:0;font:400 16px/1 var(--disp);letter-spacing:.02em;color:#ff6a58;background:none;border:0;padding:0;-webkit-text-stroke:3px #000;paint-order:stroke fill}
.plup small{font:inherit}
.plst{position:absolute;left:1px;top:2px;font:700 13px/1 var(--body);color:#aebbe6}
.plnm{position:absolute;left:0;right:0;bottom:0;font:italic 400 20px/1 var(--disp);letter-spacing:.02em;padding:1px 4px 1px 1px;color:#0000;background:var(--nombre);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(1px 0 0 #10207a) drop-shadow(-1px 0 0 #10207a) drop-shadow(0 1px 0 #10207a) drop-shadow(0 -1px 0 #10207a) drop-shadow(1px 1px 0 #000)}
.plps{font:700 14px/1.1 var(--body);letter-spacing:0;word-spacing:0;color:#ffc928;text-shadow:1px 1px 0 #000}
.pl:nth-child(even) .plps{color:#ffc928}
.plgrid:not(:has(.plps:not(:empty))) .plps{display:none}
.plp{border:3px solid;border-image:var(--plata);outline:2px solid #000;margin:2px;background:#0d1430}
.plp::after{inset:-9px;z-index:3;background:none}
.pl:is(.sel,[aria-pressed=true],:active) .plp::after{--c:linear-gradient(#ff2a22,#ff2a22) no-repeat;filter:drop-shadow(0 0 0 #000) drop-shadow(1px 1px 0 #000);background:var(--c),var(--c),var(--c),var(--c),var(--c),var(--c),var(--c),var(--c);background-size:24px 6px,6px 24px,24px 6px,6px 24px,24px 6px,6px 24px,24px 6px,6px 24px;background-position:0 0,0 0,100% 0,100% 0,0 100%,0 100%,100% 100%,100% 100%;background-repeat:no-repeat}
.plok{top:auto;bottom:6%;font:italic 400 19px/1 var(--disp);letter-spacing:.03em}
.imready{font:italic 400 20px/1.2 var(--disp);letter-spacing:.03em}

.start.attract{background:linear-gradient(180deg,#0d143000 30%,#090e24d9 68%),var(--img-base) 42% 0/max(100%,650px) auto no-repeat #090e24}
.start.attract::before{content:"";display:block;width:min(66%,250px);aspect-ratio:520/344;margin:12px auto 0;background:var(--img-logo) center/contain no-repeat;filter:drop-shadow(0 2px 5px #0009)}
.attract .marq{font:italic 400 20px/1 var(--disp);letter-spacing:.08em;color:#fff;background:linear-gradient(90deg,#c8161600,#c81616 22% 78%,#c8161600);border:0;text-shadow:1px 1px 0 #000}
.attract .marq i{color:#ffc928}
.attract .ready,.ready{font:italic 400 40px/1 var(--disp);letter-spacing:.03em;transform:none;color:#0000;background:var(--fuego);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;text-shadow:none;padding-inline:8px;filter:drop-shadow(1.5px 0 0 #000) drop-shadow(-1.5px 0 0 #000) drop-shadow(0 1.5px 0 #000) drop-shadow(0 -1.5px 0 #000)}
.ready{font-size:30px}
.attract .cta{font:italic 400 21px/1 var(--disp);letter-spacing:.04em;background:linear-gradient(180deg,#f23a2c,#b80f0f);color:#fff;border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000,0 4px 0 #000;text-shadow:1px 1px 0 #000}
.attract .credit{font:italic 400 16px/1 var(--disp);letter-spacing:.05em;color:#cfdcff;opacity:1}
.hiscore p{font:500 18px/1.25 var(--body);color:#aebbe6}
.hiscore .hr b{font-weight:700;color:#fff}
:is(.hiscore,.htab) .hh{font:italic 400 20px/1 var(--disp);letter-spacing:.04em;color:#ffc928}
.hiscore .hh a{color:#6cb0ff}
:is(.hiscore .hr.top,.hiscore .hr.top b){color:#ffc928}

.pside{color:#fff;--ink:#fff;--mute:#c5cff0;--a1t:#ff8a7f;--bg:#0d1430;--panel:#0d1430;padding:12px 14px;gap:7px;background:linear-gradient(#0c1648a8,#0c1648e0),var(--img-base) 40% 40%/cover}
.pside:is(.opp,.top){background:linear-gradient(#3a0808e0,#3a0808a8),var(--img-templo) 60% 0/cover}
.pside .hp{order:-1;display:block;flex:none;position:relative;width:100%;height:22px;border:3px solid;border-image:linear-gradient(180deg,#fff,#8e97ad 45%,#d8deeb 60%,#6c7690) 1;outline:2px solid #000;transform:none;background:linear-gradient(180deg,#05070f,#1c2136);overflow:hidden}
.pside :is(.who,.poi){margin-bottom:auto}
.pside.opp .lrow{margin-top:auto}
.pside.opp .who{order:8;margin:0}
.pside.opp .hp{order:9}
.pside .hp i{position:absolute;inset:0 auto 0 0;height:auto;background:linear-gradient(180deg,#ffe25a,#f7c11a 46%,#f0a50f 54%,#ffcf33);transition:width .12s}
.pside .hp::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--v,0%);background:linear-gradient(180deg,#ff5a4a,#b80f0f);transition:width .7s .45s ease-in}
.pside .hp.poca i{animation:sfpoca .5s steps(2) infinite}
@keyframes sfpoca{50%{background:linear-gradient(180deg,#ff9a5a,#e0281a)}}
.pside .who{gap:8px;width:100%}
.pside .who .av{flex:none;width:58px;height:58px;border:3px solid;border-image:var(--plata);outline:2px solid #000;background:#0d1430;box-sizing:border-box}
.pside .who .av :is(svg,img){width:100%;height:100%;display:block;object-fit:cover}
.pside .who .nm{flex:1;text-align:left;font:italic 400 28px/1 var(--disp);letter-spacing:.02em;padding:2px 6px 2px 1px;color:#4aa3ff;-webkit-text-stroke:4px #000;paint-order:stroke fill}
.pside:is(.opp,.top) .who .nm{color:#ff6a5c}
.pside .tag{display:none}
.pside .who :is(.gm,.sale){font:italic 400 18px/1 var(--disp);letter-spacing:.03em;min-height:32px;min-width:36px;padding:3px 8px;background:#c81616;color:#fff;border:2px solid #000;box-shadow:inset 0 0 0 1px #ff9a8f}
.pside .who .sale{background:#090e24;color:#fff;box-shadow:inset 0 0 0 1px #8f9ab8}
.pside .who .sale[aria-pressed=true]{background:#ffc928;color:#000}
.pside .n{font:400 98px/.95 var(--num);letter-spacing:-.03em;color:#0000;-webkit-text-stroke:0;text-shadow:none;background:linear-gradient(180deg,#fff3a0 12%,#ffd23c 40%,#ff9a4a 66%,#ff5fa0 92%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(2px 0 0 #000) drop-shadow(-2px 0 0 #000) drop-shadow(0 2px 0 #000) drop-shadow(0 -2px 0 #000) drop-shadow(2px 3px 0 #000)}
.pside.opp .n{font-size:62px}
.pside .n .delta{font:italic 400 30px/1 var(--disp);color:#ff4a3d;-webkit-text-stroke:0;top:2px}
.pside .n .delta.up{color:#7ee07a}
.pside .vidas{font-weight:500}
.lb{width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 36% 28%,#ff7a6b,#d61c1c 46%,#8f0909);color:#fff;border:3px solid #c3cad9;outline:2px solid #000;box-shadow:0 5px 0 #000;font:400 30px/1 var(--num);text-shadow:1px 2px 0 #000}
.lrow .lb:last-child{background:radial-gradient(circle at 36% 28%,#8cc4ff,#2467d8 46%,#0c2f7e)}
.lrow{grid-template-columns:62px 1fr 62px}
.pb{border-radius:0;background:#0d1430;color:#fff;border:2px solid;border-image:var(--plata);outline:2px solid #000;font:400 20px/1 var(--num)}
.pside .pz .pl{font:700 16px/1.1 var(--body);color:#fff}
.pside .pips i{border-color:#c5cff0}
.pside .pips i.on{background:#b04cff;border-color:#e9c8ff}
.pside.ko .n{opacity:1;filter:grayscale(1) brightness(.6)}
.kobox{bottom:19%}
.kot{font:italic 400 84px/.95 var(--disp);letter-spacing:.03em;background:none;color:#ff2f22;-webkit-text-stroke:8px #000;paint-order:stroke fill;text-shadow:0 0 22px #ff2f22;transform:rotate(-5deg)}
.kogg{font:italic 400 22px/1 var(--disp);color:#fff;-webkit-text-stroke:4px #000;paint-order:stroke fill}
.ctl{background:var(--img-azul) center/cover #101a3f;border-block:2px solid #aab3c8;box-shadow:0 -2px 0 #000,0 2px 0 #000;position:relative;z-index:1}
.tool{background:linear-gradient(180deg,#26376f,#0d1430);border:2px solid;border-image:var(--plata);border-radius:0;box-shadow:0 0 0 1px #000}
.tool small{font:700 11px/1 var(--body);letter-spacing:0;color:#fff}
.tool.ok{background:linear-gradient(180deg,#f23a2c,#a80c0c);color:#fff;box-shadow:0 0 0 1px #000}
.tool.ok b{font:400 18px/1 var(--num);letter-spacing:-.02em}
.tool.ok small{color:#fff}
.led{background:none;border:0;box-shadow:none;gap:2px;padding:0;min-width:86px}
.led::before{content:"";width:84px;height:24px;background:var(--img-ko) center/100% 100%;outline:1px solid #000}
.led small{font:700 11px/1 var(--body);letter-spacing:.04em;color:#dfe6ff}
.led b{font:400 23px/1 var(--num);letter-spacing:-.03em;color:#0000;text-shadow:none;background:linear-gradient(180deg,#fff3a0,#ffd23c 45%,#ff9a4a 65%,#ff5fa0);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000) drop-shadow(0 -1px 0 #000)}
.syncrow{background:#090e24;color:#dfe6ff;border-bottom:2px solid #000;font-size:16px}
.syncrow .dot{font:700 13px/1 var(--body);letter-spacing:.02em}
.syncrow .libro{font:italic 400 16px/1 var(--disp);letter-spacing:.04em;border-radius:0;background:#1a2a63;border:1px solid #8f9ab8;box-shadow:none;color:#fff}

.vsbg{opacity:1;background:linear-gradient(162deg,#0000 49.2%,#000 49.2% 49.5%,#fff 49.5% 50.5%,#000 50.5% 50.8%,#0000 50.8%)}
.vsbg::before,.vsbg::after{content:"";position:absolute;inset:0;z-index:-1}
.vsbg::before{background:linear-gradient(#2b5cff33,#2b5cff33),var(--img-azul) center/cover}
.vsbg::after{background:linear-gradient(#ff2a2233,#ff2a2233),var(--img-rojo) center/cover;-webkit-mask:linear-gradient(162deg,#0000 50%,#000 50%);mask:linear-gradient(162deg,#0000 50%,#000 50%)}
.vst,.vsseed{font:italic 400 19px/1.1 var(--disp);letter-spacing:.05em}
.vsav{width:min(46vw,27vh);height:min(46vw,27vh);border:4px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000,8px 8px 0 #0008;background:#0d1430}
.vsn,.wname,.wword,.vsf,.vsmark span,.rres b,.dcount b,.mmp b{font-family:var(--disp);font-style:italic;letter-spacing:.02em}
.vsn{font-size:44px;color:#0000;background:var(--nombre);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;text-shadow:none;padding:0 10px 2px 4px;filter:drop-shadow(1.5px 0 0 #10207a) drop-shadow(-1.5px 0 0 #10207a) drop-shadow(0 1.5px 0 #10207a) drop-shadow(0 -1.5px 0 #10207a) drop-shadow(2px 3px 0 #000)}
.vsmark span{font-size:116px;color:#0000;background:var(--fuego);-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:0;text-shadow:none;transform:none;padding:0 18px;filter:drop-shadow(3px 0 0 #000) drop-shadow(-3px 0 0 #000) drop-shadow(0 3px 0 #000) drop-shadow(0 -3px 0 #000) drop-shadow(3px 5px 0 #000)}
.vsf{font-size:60px;color:#ffc928;-webkit-text-stroke:6px #000;text-shadow:3px 4px 0 #c81616}
.wword{font-size:66px;transform:none;color:#ffc928;-webkit-text-stroke:6px #000;text-shadow:3px 4px 0 #c81616}
.wname{font-size:44px;color:#fff;-webkit-text-stroke:5px #10207a;text-shadow:2px 3px 0 #000}
.wav{border:4px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000,8px 8px 0 #0008}
.roll3d:not(.crit){background:radial-gradient(ellipse at 50% 60%,#2b5cff40,#0000 70%),var(--img-azul) center/cover}
.rbar button{border-radius:0}
.rays{background:repeating-conic-gradient(#ffc928 0 5deg,transparent 5deg 18deg);opacity:.18}

.mmt{font:italic 400 17px/1 var(--disp);letter-spacing:.04em;color:#ffc928}
.mmgo{font:italic 400 18px/1.05 var(--disp);letter-spacing:.04em;background:linear-gradient(180deg,#f23a2c,#b80f0f);border:2px solid #000;box-shadow:inset 0 0 0 1px #ff9a8f}
.mmv i{font:italic 400 16px/1 var(--disp)}
.match .vs{font:italic 400 24px/1 var(--disp)}
.match .vs .sc{font:400 15px/1 var(--num);letter-spacing:-.02em}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:-.02em}
.mybal{font-size:15px}
.xa{font-size:14px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:700;font-size:13px;letter-spacing:0}
.rbar button{font:italic 400 18px/1 var(--disp);letter-spacing:.03em}
.campeones .ca .y{font:italic 400 18px/1 var(--disp)}
:is(.neg,.mybal.neg,.err,.timer strong,.rk .w){color:#ff8a7f}
.toast{background:#090e24;color:#fff;border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000;border-radius:0}
.toast.bad{background:#8f0909}
.pideav{border-radius:0;border:2px solid;border-image:var(--plata);box-shadow:0 0 0 2px #000}

.tabs{background:linear-gradient(#090e2480,#090e24d0),var(--img-azul) center 90%/cover;border-top:2px solid #aab3c8;box-shadow:0 -2px 0 #000}
.tabs a{font:italic 400 17px/1 var(--disp);letter-spacing:.05em;color:#b9c5ea;padding:5px 0 8px}
.tabs a :is(svg,img){width:48px;height:31px;object-fit:contain;margin:0 auto 3px;filter:grayscale(.6) brightness(.85)}
.tabs a.on{color:#ffc928}
.tabs a.on :is(svg,img){filter:drop-shadow(0 0 5px #7cc0ff)}

.app[data-mode=light]{--a1t:#b01010;--a2t:#33406b;--a3t:#0f479f;--okt:#1b661a}
.app[data-mode=light] :is(.bar,.tabs,.mymatch,.attract,.hiscore,.htab,.p9,.ctl,.syncrow){--ink:#f7f8ff;--mute:#aebbe6;--a1t:#ff8a7f;--a2t:#ffc928;--a3:#6cb0ff;--a3t:#6cb0ff;--okt:#7ee07a;color:var(--ink)}
.app[data-mode=light] .sec :is(small,.mute,a){color:var(--mute)}
.app[data-mode=light] .match .vs{color:var(--a1t);text-shadow:none}
.app[data-mode=light] .plgrid .pl .plps{color:var(--a3t);text-shadow:none}
.app[data-mode=light] .plst{color:var(--mute)}
.app[data-mode=light] .plup{-webkit-text-stroke:0;color:#a81010}
.app[data-mode=light] :is(.pl.listo,.pl.invita) .plps{color:var(--okt)!important}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a){color:var(--a3t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt);text-shadow:none}
@media (max-height:819px){
.life2:has(.extra) .pside{padding:7px 12px;gap:3px}
.life2:has(.extra) .pside.opp .n{font-size:46px}
.life2:has(.extra) .pside.opp .lb{width:46px;height:46px}
}
@media (max-height:760px){
.pside{padding:7px 12px;gap:3px}
.pside .hp{height:17px}
.pside .who .av{width:40px;height:40px}
.pside .who .nm{font-size:22px}
.pside .who :is(.gm,.sale){min-height:26px;font-size:15px}
.pside .n{font-size:58px}
.pside.opp .n{font-size:46px}
.lb{width:46px;height:46px}
.led::before{height:17px;width:70px}
.kot{font-size:62px}
}
@media (max-height:660px){
.pside.opp{padding:5px 12px;gap:2px}
.pside.opp .who .av{width:32px;height:32px}
.pside.opp .n{font-size:38px}
.pside.opp .lb{width:38px;height:38px;min-height:38px;font-size:22px;box-shadow:0 2px 0 #000}
.pside.opp .pb{height:32px;min-height:32px}
.pside.opp .pips{display:none}
}
@media (prefers-reduced-motion:reduce){.pside .hp.poca i{animation:none}.pside .hp::before{transition:none}}
`,
    secciones: {
      // El lado del 2P: rojo, con el templo de Sagat.
      partida: { oscuro: {}, estilo: '.app{--escena:var(--img-templo);--lado:62% 40%;background:#2a0b0b var(--img-rojo) center/cover}\n.app[data-mode=light]{background:linear-gradient(#fbeeeed9,#f3dcdce6),var(--img-rojo) center/cover}' },
      cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-castillo);--lado:20% 40%}' },
    } },
  // Dragon Ball Z: la casa del Maestro Roshi para organizar, el Torneo de las Artes Marciales para jugar y Shenlong para las cartas.
  // Los avatares son los de Supersonic Warriors 2 pintados con los rasgos de cada uno (avatares: 'dbz' -> js/avatares-dbz.js). Imágenes en temas/dbz.
  dbz: { formato: 1, nombre: 'Dragon Ball Z', base: 'arcade', tamano_texto: 18, avatares: 'dbz',
    fuentes: { titulos: 'Luckiest Guy', texto: 'Barlow Condensed' },
    textos: { pelea: '¡A PELEAR!', ganador: '¡VICTORIA!', hi_score: 'NIVEL DE PELEA', elegi_cubero: 'ELEGÍ TU GUERRERO', nuevo_retador: 'NUEVO GUERRERO' },
    imagenes: { logo: 'temas/dbz/logo.webp', kame: 'temas/dbz/kame.webp', torneo: 'temas/dbz/torneo.webp', shenlong: 'temas/dbz/shenlong.webp', esfera: 'temas/dbz/esfera.webp' },
    iconos: { cube: 'img:esfera' },
    oscuro: { fondo: '#0e1230', panel: '#1a2150', texto: '#fff9ec', apagado: '#b4bbdf', acento: '#ff6a0c', destacado: '#ffd21c', info: '#6cb8ff', linea: '#ff7f1a',
      dorado: '#ffd21c', rojo: '#e8291c', celeste: '#58c4ff', consola: '#1a2150', consola_borde: '#ff7f1a', consola_arriba: '#222b66', consola_abajo: '#0a0d24',
      consola_boton: '#ff6a0c', consola_boton2: '#24347f', consola_luz: '#ffb45e', consola_sombra: '#8a2c00', tarjeta: '#1a2150', tarjeta2: '#24347f' },
    claro: { fondo: '#fff1d2', panel: '#fffdf7', texto: '#1b1740', apagado: '#665a52', acento: '#e05200', destacado: '#ffc20e', info: '#1d4fb8', linea: '#e8690b',
      dorado: '#ffd21c', rojo: '#d3200f', celeste: '#1f74c9', consola: '#1a2150', consola_borde: '#ff7f1a', consola_arriba: '#222b66', consola_abajo: '#0a0d24',
      consola_boton: '#ff6a0c', consola_boton2: '#24347f', consola_luz: '#ffb45e', consola_sombra: '#8a2c00', tarjeta: '#1a2150', tarjeta2: '#24347f' },
    estilo: `
.app{--dsz:.92;--r:8px;--bw:2px;--gi:#ff6a0c;--oro:#ffd21c;--noche:#0a0d24;--azul:#24347f;--claro:#fff9ec;--escena:var(--img-kame);--lado:center 62%;background:radial-gradient(circle at 50% -5%,rgba(255,127,26,.30),transparent 55%),linear-gradient(180deg,#17205a,#0e1230 60%)}
.app::after{background:none}
.app[data-mode=light]{background:linear-gradient(180deg,#bfe6ff,#fff1d2 340px)}
.bar{border-bottom:4px solid var(--gi);box-shadow:0 2px 0 var(--oro),0 5px 0 #000}
.bar .sky.city{background-image:var(--escena)!important;background-size:cover;background-position:var(--lado)}
.bar .sky.city::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,13,36,.10),rgba(10,13,36,.50))}
.bar h2,.bar .bart h2.fit{color:var(--oro);background:none;padding:2px 6px 2px 2px;-webkit-text-stroke:5px #000;paint-order:stroke fill;text-shadow:0 3px 0 #d3200f,0 6px 0 #000;letter-spacing:.03em}
.barico a{background:var(--azul);border:2px solid var(--oro);border-radius:50%;color:var(--claro);box-shadow:0 3px 0 #000}
.barico a.on{background:var(--gi);color:#fff;border-color:#fff}
.ticker{background:var(--noche);border:2px solid var(--gi);color:var(--claro)}
.ticker :is(b,span){color:var(--claro)}
.ticker small{color:var(--oro)}
:is(.card,.deckbox,.match,.timer,.hero,.total,.hrow,.xf,.dlines){background:var(--panel);border:2px solid var(--line);box-shadow:0 3px 0 rgba(0,0,0,.55)}
.org button{border:2px solid var(--line);box-shadow:0 3px 0 rgba(0,0,0,.55)}
.sec,.sel-t{color:var(--oro);-webkit-text-stroke:4px #000;paint-order:stroke fill;text-shadow:0 2px 0 #d3200f,0 4px 0 #000;letter-spacing:.03em}
.sec :is(small,.mute){color:#cdd3f2}
.btn{background:linear-gradient(180deg,#ff9a2e,#ff6a0c 45%,#e04a00);color:#fff;border:2px solid #000;border-radius:10px;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #1f3f9e,0 6px 0 #000;font-size:17px;padding-top:calc(8px + .29em);-webkit-text-stroke:3px #1b1740;paint-order:stroke fill;text-shadow:none;letter-spacing:.05em}
.app .btn.small{padding-top:.29em}
.app .crown{padding-top:calc(4px + .29em)}
.lbl{font-size:15px;letter-spacing:.03em}
.pb{font-size:26px;line-height:1;padding:7px 0 0}
.app .attract .cta{font:400 17px/1.2 var(--disp);letter-spacing:.05em;padding:12px 18px 7px;background:linear-gradient(180deg,#ff9a2e,#ff6a0c 45%,#e04a00);color:#fff;border-radius:10px;-webkit-text-stroke:3px #1b1740;paint-order:stroke fill;text-shadow:none}
.rk .bars i:not(.f){color:#0a0d24}
.wx .hint{color:var(--ink)}
.led small{color:#b4bbdf}
.btn:active{transform:translateY(3px);box-shadow:inset 0 2px 0 rgba(255,255,255,.35),0 1px 0 #1f3f9e}
.btn.ghost{background:linear-gradient(180deg,#3d59c4,#24347f);color:var(--claro);box-shadow:inset 0 2px 0 rgba(255,255,255,.25),0 4px 0 #0f1740,0 6px 0 #000}
.plp{border:3px solid var(--gi);border-radius:8px;outline:2px solid #000;background:linear-gradient(180deg,#ff9a2e,#ffd21c);overflow:hidden}
.plhud{background:var(--noche);border:2px solid var(--gi);border-radius:8px}
.plup{background:#d3200f;color:#fff;border-color:var(--oro)}
.pl.sel .plp{border-color:var(--oro);box-shadow:0 0 0 2px #fff,0 0 18px 4px rgba(255,210,28,.85)}
.plok{top:auto;bottom:7%}
.start.attract::before{content:"";display:block;width:min(86%,330px);aspect-ratio:620/160;margin:14px auto 2px;background:var(--img-logo) center/contain no-repeat;filter:drop-shadow(0 3px 0 rgba(0,0,0,.6))}
.hp{display:block;width:88%;height:18px;background:#5a0f0a;border:2px solid #fff;border-radius:9px;box-shadow:0 0 0 2px #000;overflow:hidden}
.hp i{background:linear-gradient(180deg,#fff 0,#bff1ff 22%,#3fc0ff 55%,#1473e6);box-shadow:0 0 10px 2px rgba(120,215,255,.9);border-radius:8px;transition:width .22s ease-out}
.pside{background:var(--bg)}
.pside:is(.top,.opp){background:color-mix(in srgb,var(--bg) 84%,var(--gi))}
.pside .n{color:var(--oro);line-height:1.12;padding-top:.08em;-webkit-text-stroke:6px #000;paint-order:stroke fill;text-shadow:0 4px 0 #d3200f,0 7px 0 #000}
.lb{border-radius:50%;width:56px;height:56px;background:radial-gradient(circle at 32% 24%,#fffbe0 0 9%,transparent 11%),radial-gradient(circle at 40% 32%,#ffc93a,#ff9210 58%,#d95f00);color:#c21807;border:2px solid #000;font-size:38px;line-height:1;padding:9px 0 0;box-shadow:0 0 0 2px #ffe27a,0 5px 0 #000;-webkit-text-stroke:0;text-shadow:none}
.pside .pips i{border-color:var(--mute)}
.ctl{background:linear-gradient(180deg,#222b66,#0a0d24);border-block:3px solid var(--gi)}
.led{background:#070a1c;border:2px solid var(--oro);border-radius:6px;color:var(--oro)}
.led b{font-size:min(17px,3.7vw);letter-spacing:0;color:#7dff6b;text-shadow:0 0 8px rgba(90,255,80,.65)}
:is(.hiscore,.htab){background:var(--noche);border:2px solid var(--gi);box-shadow:0 3px 0 #000}
:is(.neg,.mybal.neg,.err,.timer strong,.rk .w){color:#ff8576}
:is(.hiscore,.htab) .hh{color:var(--oro)}
:is(.hiscore .hr.top,.hiscore .hr.top b){color:var(--oro)}
.vsbg{background:radial-gradient(circle at 50% 50%,#fff 0 7%,rgba(255,255,255,.55) 12%,transparent 30%),repeating-conic-gradient(from 3deg at 50% 50%,rgba(255,255,255,.22) 0 2deg,transparent 2deg 9deg),linear-gradient(155deg,#ff9a10 0,#ffd21c 49.4%,#fff 49.4% 50.6%,#7a1cff 50.6%,#c81cff)}
.vsmark span{font-family:var(--disp);color:var(--oro);-webkit-text-stroke:8px #000;paint-order:stroke fill;text-shadow:0 6px 0 #d3200f,0 10px 0 #000}
.tabs{background:var(--noche);border-top:4px solid var(--gi)}
.tabs a{color:#b4bbdf}
.tabs a.on{color:var(--oro);text-shadow:0 0 10px rgba(255,150,30,.8)}
.app[data-mode=light]{--a1t:#b53c00;--a2t:#6b4300;--a3t:#1d4fb8;--okt:#1b661a}
.app[data-mode=light]::after{background:none}
.app[data-mode=light] .rk .bars i.comillas:not(.f){color:#fff}
.app[data-mode=light] :is(.bar,.tabs,.mymatch,.attract,.hiscore,.htab,.p9){--ink:#fff9ec;--mute:#b4bbdf;--a1t:#ff9a6a;--a2t:#ffd21c;--a3:#6cb8ff;--a3t:#6cb8ff;--okt:#7ee07a;color:var(--ink)}
.app[data-mode=light] .match .vs{color:var(--a1t);text-shadow:none}
.app[data-mode=light] .plgrid .pl .plps{color:var(--a3t);text-shadow:none}
.app[data-mode=light] :is(.pl.listo,.pl.invita) .plps{color:var(--okt)!important}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a){color:var(--a3t)}
.app[data-mode=light] .tour-c h3{color:var(--a2t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt);text-shadow:none}
.app[data-mode=light] :is(.pz .pl,.sec :is(small,.mute)){color:var(--ink);-webkit-text-stroke:0;text-shadow:none}
.app[data-mode=light] :is(.sec,.sel-t,.ready:not(.attract *)){color:var(--a1t);-webkit-text-stroke:0;text-shadow:1px 2px 0 #ffd76a}
`,
    secciones: {
      partida: { oscuro: {}, estilo: '.app{--escena:var(--img-torneo);--lado:center 34%}\n.bar .sky.city{image-rendering:pixelated}' },
      cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-shenlong);--lado:center 30%}' },
    } },
};

// Temas que vienen con la app y se eligen en Ajustes → Tema (settings theme = la clave).
export const LISTOS = { starcraft: { nombre: 'StarCraft', ficha: EJEMPLOS.starcraft }, streetfighter: { nombre: 'Street Fighter', ficha: EJEMPLOS.streetfighter }, dbz: { nombre: 'Dragon Ball Z', ficha: EJEMPLOS.dbz }, magic: { nombre: 'Magic 93/94', ficha: EJEMPLOS.magic }, pokemon: { nombre: 'Pokémon Rojo/Azul', ficha: EJEMPLOS.pokemon }, diablo: { nombre: 'Diablo II', ficha: EJEMPLOS.diablo }, zodiaco: { nombre: 'Caballeros del Zodíaco', ficha: EJEMPLOS.zodiaco }, chuku: { nombre: 'Tierra Cúbica', ficha: EJEMPLOS.chuku } };
