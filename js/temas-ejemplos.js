// Fichas de ejemplo: los tres temas de siempre escritos como fichas (sirven de modelo para el
// prompt de "Crear tema con tu IA") y una ficha de prueba con una paleta por sección.
// Marcos de cada raza (SVG propio) para las tarjetas: se estiran como border-image.
const svg = x => `url("data:image/svg+xml,${encodeURIComponent(x).replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/'/g, '%27')}")`;
const MARCO = {
  // Terran: chapa de acero biselada con esquinas cortadas y cuatro tornillos
  terran: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#8a9aab'/><stop offset='.45' stop-color='#3e4b5a'/><stop offset='1' stop-color='#1c232c'/></linearGradient></defs><path d='M9 0H39L48 9V39L39 48H9L0 39V9Z' fill='url(#m)'/><path d='M10 5H38L43 10V38L38 43H10L5 38V10Z' fill='#0a1018' fill-opacity='.86' stroke='#a9c4dc' stroke-opacity='.35'/><g fill='#cfd8e0' stroke='#0b0f14' stroke-width='.6'><circle cx='11' cy='11' r='1.8'/><circle cx='37' cy='11' r='1.8'/><circle cx='11' cy='37' r='1.8'/><circle cx='37' cy='37' r='1.8'/></g></svg>`),
  // Protoss: marco de oro con esquinas redondeadas y cristales khaydarin
  protoss: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ffe7a0'/><stop offset='.5' stop-color='#c9962a'/><stop offset='1' stop-color='#6e4a10'/></linearGradient><radialGradient id='c'><stop offset='0' stop-color='#e6ffff'/><stop offset='.5' stop-color='#62f0ff'/><stop offset='1' stop-color='#1e7fd6'/></radialGradient></defs><rect x='1' y='1' width='46' height='46' rx='13' fill='url(#g)'/><rect x='4' y='4' width='40' height='40' rx='10' fill='#081028' fill-opacity='.88'/><path d='M9 2 14 9 9 16 4 9Z' fill='url(#c)'/><path d='M39 32 44 39 39 46 34 39Z' fill='url(#c)'/></svg>`),
  // Zerg: caparazón con garras de hueso en las esquinas y una vena encendida
  zerg: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><rect x='3' y='3' width='42' height='42' rx='15' fill='#3d1534' stroke='#8a3270' stroke-width='2'/><rect x='7' y='7' width='34' height='34' rx='11' fill='#12050f' fill-opacity='.86'/><path d='M7 9C9 5 12 3 17 2 12 5 10 8 9 13Z' fill='#d8c39a'/><path d='M41 39C39 43 36 45 31 46 36 43 38 40 39 35Z' fill='#d8c39a'/><path d='M4 30C6 26 5 22 4 18' stroke='#ff9a3c' stroke-width='1.2' fill='none' stroke-linecap='round'/><path d='M44 18C42 22 43 26 44 30' stroke='#ff9a3c' stroke-width='1.2' fill='none' stroke-linecap='round'/></svg>`),
};
const marco = r => `.card{border:5px solid transparent;border-image:${MARCO[r]} 16 fill / 15px / 0 stretch;background:none}`;

export const EJEMPLOS = {
  arcade: { formato: 1, nombre: 'Arcade', base: 'arcade', fuentes: { titulos: 'Press Start 2P', texto: 'VT323' },
    oscuro: { fondo: '#120d1c', panel: '#231a33', texto: '#fff6e0', apagado: '#b3a6c9', acento: '#ff3b30', destacado: '#ffd23f', info: '#41e0ff' },
    claro: { fondo: '#f7e2b5', panel: '#fff8e6', texto: '#1a1020', apagado: '#6d5a7a', acento: '#e0261b', destacado: '#ffbf00', info: '#008fc2' } },
  torneo: { formato: 1, nombre: 'Torneo', base: 'torneo', fuentes: { titulos: 'Bungee', texto: 'Barlow Condensed' },
    oscuro: { fondo: '#160b07', panel: '#2a1610', texto: '#fff3e6', apagado: '#c79a85', acento: '#ff6a13', destacado: '#ffcc33', info: '#e8e3dc', linea: '#ff6a13' },
    claro: { fondo: '#f6ece2', panel: '#ffffff', texto: '#1d0f09', apagado: '#80584a', acento: '#e0520a', destacado: '#c78e00', info: '#4a3a33', linea: '#1d0f09' } },
  mesa: { formato: 1, nombre: 'Mesa', base: 'mesa', fuentes: { titulos: 'Cinzel', texto: 'Alegreya Sans' },
    oscuro: { fondo: '#1e1610', panel: '#2c2118', texto: '#f1e6d0', apagado: '#b39f80', acento: '#c9a24a', destacado: '#e7c873', info: '#7fb0d8', linea: '#6b5638' },
    claro: { fondo: '#efe3c8', panel: '#f9f2e2', texto: '#2a1e12', apagado: '#7a6548', acento: '#8a6420', destacado: '#a8781e', info: '#2f6c9c', linea: '#bfa577' } },
  // StarCraft: una raza por pestaña (iasejuega = Terran, Partida = Protoss, Cubo = Zerg). Emblemas (Liquipedia),
  // fondos de Korhal, Aiur y Char (StarCraft Wiki), voces del juego y la letra del logo; todo guardado en temas/starcraft.
  starcraft: { formato: 1, nombre: 'StarCraft', base: 'torneo', tamano_texto: 18,
    fuentes: { titulos: 'Michroma', texto: 'Rajdhani' },
    pestanas: { iasejuega: 'Terran', partida: 'Protoss', cubo: 'Zerg' },
    textos: { ready: 'LISTO', listo: '¿LISTO?', esperando: 'EN CAMINO', pelea: 'GL HF',
      push_start: 'EN ESPERA', proponer: 'NUEVA MISIÓN', credit: 'MINERALES 50', free_play: 'GAS 0', hi_score: 'RANKING',
      press_start: 'RECLUTAR', insert_coin: 'VACANTE', nuevo_retador: 'NUEVO RECLUTA', jugador_listo: 'EN SERVICIO',
      elegi_cubero: 'ELEGÍ TU UNIDAD', ganador: 'VICTORIA', lleno: 'SUMINISTRO 8/8' },
    imagenes: {
      terran: 'temas/starcraft/terran.webp', protoss: 'temas/starcraft/protoss.webp', zerg: 'temas/starcraft/zerg.webp',
      'fondo-terran': 'temas/starcraft/fondo-terran.webp', 'fondo-protoss': 'temas/starcraft/fondo-protoss.webp', 'fondo-zerg': 'temas/starcraft/fondo-zerg.webp',
      minerales: 'temas/starcraft/minerales.webp', gas: 'temas/starcraft/gas.webp',
      raynor: 'temas/starcraft/raynor.webp', artanis: 'temas/starcraft/artanis.webp', kerrigan: 'temas/starcraft/kerrigan.webp' },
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
.app{isolation:isolate;background:#000}
.app::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,.72) 35%,rgba(0,0,0,.86)),var(--fondo,none) center top/cover no-repeat}
.app::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:40;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
.bar{background:linear-gradient(180deg,rgba(0,0,0,.85),rgba(0,0,0,.35));border-bottom:1px solid var(--line);box-shadow:0 1px 0 rgba(255,255,255,.06),0 6px 16px rgba(0,0,0,.6)}
.bar h2{font-family:"StarCraft",var(--disp);font-size:20px;line-height:1.15;letter-spacing:1px;color:var(--a2);text-shadow:0 0 12px color-mix(in srgb,var(--a2) 60%,transparent),0 2px 0 #000}
.app[data-sec] .bart h2{position:relative;font-size:16px;line-height:1.1;padding-left:64px;min-height:54px;max-height:none;display:flex;align-items:center;overflow:visible}
.app[data-sec] .bart h2::before{content:"";position:absolute;left:0;top:50%;margin-top:-27px;width:52px;height:52px;background:repeating-linear-gradient(0deg,rgba(0,0,0,.3) 0 1px,transparent 1px 3px),var(--retrato,none) center/cover;border:1px solid var(--a2);box-shadow:0 0 0 2px #000,0 0 12px color-mix(in srgb,var(--a2) 45%,transparent),inset 0 0 14px rgba(0,0,0,.7);animation:transmision 6s infinite}
@keyframes transmision{0%,90%,100%{filter:none}91%{filter:brightness(1.7) contrast(1.5)}93%{filter:hue-rotate(50deg) brightness(.6)}95%{filter:brightness(1.3) saturate(.3)}}
@media (prefers-reduced-motion:reduce){.app[data-sec] .bart h2::before{animation:none}}
.bar small,.barsub{color:var(--mute)}
.sec,h3.sec,h4.sec,.lbl{font-family:var(--disp);text-transform:uppercase;letter-spacing:1.5px;font-size:11px;color:var(--a2)}
.card{border-radius:0;clip-path:none;border:1px solid color-mix(in srgb,var(--line) 75%,transparent);backdrop-filter:blur(2px);background:
 linear-gradient(var(--a2),var(--a2)) left top/14px 2px no-repeat,linear-gradient(var(--a2),var(--a2)) left top/2px 14px no-repeat,
 linear-gradient(var(--a2),var(--a2)) right top/14px 2px no-repeat,linear-gradient(var(--a2),var(--a2)) right top/2px 14px no-repeat,
 linear-gradient(var(--a2),var(--a2)) left bottom/14px 2px no-repeat,linear-gradient(var(--a2),var(--a2)) left bottom/2px 14px no-repeat,
 linear-gradient(var(--a2),var(--a2)) right bottom/14px 2px no-repeat,linear-gradient(var(--a2),var(--a2)) right bottom/2px 14px no-repeat,
 linear-gradient(180deg,color-mix(in srgb,var(--panel) 88%,transparent),color-mix(in srgb,var(--bg) 92%,transparent))}
.btn{font-family:var(--disp);font-size:11px;letter-spacing:1.5px;text-transform:uppercase;border-radius:2px;clip-path:none;color:#fff;border:1px solid color-mix(in srgb,var(--a1) 55%,white);background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 60%,black),color-mix(in srgb,var(--a1) 22%,black));box-shadow:inset 0 0 14px color-mix(in srgb,var(--a1) 65%,transparent),0 0 10px color-mix(in srgb,var(--a1) 35%,transparent);text-shadow:0 0 6px var(--a1)}
.btn.ghost{color:var(--ink);background:rgba(0,0,0,.45);border:1px solid var(--line);box-shadow:inset 0 0 10px rgba(0,0,0,.6);text-shadow:none}
.seg2 button,.seg3 button,.chips button,.mana button{border-radius:2px;background:rgba(0,0,0,.5);border:1px solid var(--line)}
.seg2 button[aria-pressed=true],.seg3 button[aria-pressed=true],.chips button[aria-pressed=true],.mana button[aria-pressed=true]{background:color-mix(in srgb,var(--a1) 35%,black);border-color:color-mix(in srgb,var(--a1) 60%,white);box-shadow:inset 0 0 10px var(--a1);color:#fff}
.barico a{border-radius:2px;clip-path:none;background:linear-gradient(180deg,#1b2633,#070b10);border:1px solid var(--line);box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.barico a.on{background:color-mix(in srgb,var(--a1) 40%,black);box-shadow:inset 0 0 10px var(--a1);color:#fff}
input,textarea,.desp-b{border-radius:2px;background:rgba(0,0,0,.6);border:1px solid var(--line);color:var(--ink)}
.ticker{border-radius:0;background:rgba(0,0,0,.6);border:1px solid var(--line)}
.ticker small{display:none}
.tk-ad::before,.tk-cp::before{content:"";flex:none;width:18px;height:18px;margin-right:4px;background:var(--img-minerales) center/contain no-repeat}
.tk-cp::before{background-image:var(--img-gas)}
.tk-cp .tk-cup{display:none}
.tabs{border-top:0;background:linear-gradient(180deg,#2b3440 0,#141a22 6px,#07090d);box-shadow:0 -1px 0 var(--line),0 -8px 20px rgba(0,0,0,.85);padding-top:4px}
.tabs a{font-family:"StarCraft",var(--disp);font-size:12px;letter-spacing:1px;text-transform:uppercase;color:var(--mute)}
.tabs a svg{width:30px;height:30px;opacity:.5;filter:grayscale(.7)}
.tabs a.on{color:var(--a2);text-shadow:0 0 8px var(--a2);background:radial-gradient(ellipse at 50% 35%,color-mix(in srgb,var(--a2) 28%,transparent),transparent 70%)}
.tabs a.on svg{opacity:1;filter:drop-shadow(0 0 6px var(--a2))}
.pl .plp{border-radius:0;border:1px solid var(--line);box-shadow:inset 0 0 16px rgba(0,0,0,.7),0 0 0 1px #000}
.plup{display:none}
.plnm,.plps,.plst{font-family:var(--disp);letter-spacing:.5px}
.plok{font-family:var(--disp);font-size:9px;letter-spacing:1px;background:var(--c-ok);color:#000}
.vsn,.vsf,.wname,.wword,.vsmark span,.rres b,.sel-t{-webkit-text-stroke:0}
.vsmark span,.wword{font-family:"StarCraft",var(--disp)}
.vsn,.vsf,.wname{font-family:var(--disp)}
.vs{font-family:"StarCraft",var(--disp);color:var(--a2);-webkit-text-stroke:0;text-shadow:0 0 10px color-mix(in srgb,var(--a2) 60%,transparent)}
.vs .sc{font-family:var(--disp);font-size:11px;letter-spacing:1px;color:var(--a3);text-shadow:none}
.start.attract{border-radius:0;border:1px solid var(--line);background:rgba(0,0,0,.55)}
.attract .marq{font-family:var(--disp);background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--a2) 30%,transparent),transparent);color:var(--a2)}
.attract .ready{font-family:"StarCraft",var(--disp);color:var(--a2);text-shadow:0 0 14px var(--a2)}
.attract .cta{font-family:var(--disp);border-radius:2px;background:color-mix(in srgb,var(--a1) 40%,black);border:1px solid color-mix(in srgb,var(--a1) 60%,white);box-shadow:inset 0 0 12px var(--a1);color:#fff}
.attract .credit{font-family:var(--disp);color:var(--a3)}
.hiscore{border-radius:0;border:1px solid var(--line);background:rgba(0,0,0,.55);font-family:var(--disp)}
.toast{font-family:var(--disp);font-size:12px;letter-spacing:.5px;border-radius:2px;background:rgba(0,0,0,.85);border:1px solid var(--a2);color:var(--a2);box-shadow:0 0 14px color-mix(in srgb,var(--a2) 40%,transparent)}
`,
    secciones: {
      // Terran: Korhal, metal azul acero, remaches y franjas de peligro
      iasejuega: { oscuro: { acento: '#2f8fe0', destacado: '#9fd8ff', info: '#f2b233', linea: '#5b7894' },
        sonidos: { ding: 'temas/starcraft/sonidos/t-reportando.mp3', error: 'temas/starcraft/sonidos/t-minerales.mp3', full: 'temas/starcraft/sonidos/scv-listo.mp3', coin: 'temas/starcraft/sonidos/t-listos.mp3' },
        estilo: `
.app{--emblema:var(--img-terran);--fondo:var(--img-fondo-terran);--retrato:var(--img-raynor)}
${marco('terran')}
.tabs{background:radial-gradient(circle at 10px 10px,#8a96a3 1.6px,transparent 2.2px),radial-gradient(circle at calc(100% - 10px) 10px,#8a96a3 1.6px,transparent 2.2px),repeating-linear-gradient(-45deg,rgba(242,178,51,.9) 0 6px,#111 6px 12px) top/100% 4px no-repeat,linear-gradient(180deg,#3a4552 4px,#1c242d 10px,#0b1016)}
.bar::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:3px;background:repeating-linear-gradient(-45deg,var(--a3) 0 8px,#111 8px 16px);opacity:.85}
.bar{position:relative}
` },
      // Protoss: Aiur, oro y energía celeste
      partida: { oscuro: { fondo: '#060a18', panel: '#101a36', acento: '#1e9fd6', destacado: '#f3c04a', info: '#62f0ff', linea: '#c9a43a',
        consola: '#101a36', consola_borde: '#c9a43a', consola_arriba: '#1a2650', consola_abajo: '#060a18', consola_boton: '#203070', consola_boton2: '#152150',
        consola_luz: '#62f0ff', consola_sombra: '#05081a', consola_apagado: '#9aa8cc', tarjeta: '#101a36', tarjeta2: '#1f2d5c', ok: '#62f0ff', dorado: '#f3c04a' },
        sonidos: { ding: 'temas/starcraft/sonidos/p-investigacion.mp3', error: 'temas/starcraft/sonidos/p-minerales.mp3', full: 'temas/starcraft/sonidos/p-purga.mp3',
          vs: 'temas/starcraft/sonidos/nuclear.mp3', win: 'temas/starcraft/sonidos/p-poder.mp3', ko: 'temas/starcraft/sonidos/p-pilones.mp3' },
        estilo: `
.app{--emblema:var(--img-protoss);--fondo:var(--img-fondo-protoss);--retrato:var(--img-artanis)}
${marco('protoss')}
.tabs{border-radius:50% 50% 0 0/16px 16px 0 0;background:linear-gradient(180deg,#f3c04a 0 2px,#3a2c0c 2px 4px,#121a36 4px,#060a18);box-shadow:0 -6px 22px rgba(98,240,255,.25)}
.btn{border-radius:14px 2px 14px 2px}
.ctl{background:linear-gradient(#1a2650,#060a18);border-block:2px solid var(--line)}
.tool{border-radius:12px 2px 12px 2px;border:1px solid var(--line);background:linear-gradient(#24357a,#101a36);box-shadow:0 0 8px rgba(98,240,255,.3)}
.tool.ok{background:linear-gradient(#ffe38a,#d9a21e);color:#120d02}
.syncrow{background:#05081a;border-color:var(--line)}
.mymatch{border-radius:0;border:1px solid var(--line);background:linear-gradient(120deg,rgba(31,45,92,.9),rgba(6,10,24,.9) 60%);box-shadow:0 0 16px rgba(98,240,255,.2)}
.vsbg{background:linear-gradient(180deg,rgba(6,10,24,.35),rgba(6,10,24,.8)),var(--img-fondo-protoss) center/cover;opacity:1}
.vsmark span{color:#62f0ff;text-shadow:0 0 18px #62f0ff,0 0 44px #1e9fd6,0 4px 0 #05081a}
.vsav{border:2px solid var(--a2);border-radius:0;box-shadow:0 0 22px rgba(98,240,255,.5)}
.vsn{color:var(--a2);text-shadow:0 2px 0 #000,0 0 14px rgba(243,192,74,.5)}
.vsf{color:#fff;text-shadow:0 0 18px #62f0ff,0 0 6px #1e9fd6}
.vst,.vsseed{background:rgba(6,10,24,.85);color:var(--ink);border:1px solid var(--line);border-radius:0}
.roll3d{background:radial-gradient(ellipse at 50% 60%,rgba(29,45,102,.7) 0%,rgba(5,8,26,.95) 70%),var(--img-fondo-protoss) center/cover}
.rays{background:repeating-conic-gradient(#f3c04a 0 5deg,transparent 5deg 18deg);opacity:.2}
.wword{color:var(--a2);text-shadow:0 0 18px #62f0ff,0 3px 0 #000}
.wname{color:#fff;text-shadow:0 0 12px #1e9fd6,0 3px 0 #000}
` },
      // Zerg: Char, carne violeta, bordes orgánicos que laten, naranja y verde ácido
      cubo: { oscuro: { fondo: '#0e0510', panel: '#22102a', texto: '#f3e6f2', apagado: '#b996b8', acento: '#9b2fae', destacado: '#ff9a3c', info: '#c6ff3d', linea: '#6a2462', tarjeta: '#22102a', tarjeta2: '#3a1640', ok: '#c6ff3d' },
        sonidos: { ding: 'temas/starcraft/sonidos/z-evolucion.mp3', error: 'temas/starcraft/sonidos/z-minerales.mp3', full: 'temas/starcraft/sonidos/z-overlords.mp3' },
        estilo: `
.app{--emblema:var(--img-zerg);--fondo:var(--img-fondo-zerg);--retrato:var(--img-kerrigan)}
${marco('zerg')}
.tabs{border-radius:40% 60% 0 0/20px 14px 0 0;background:radial-gradient(ellipse at 20% 0%,#6a2462,transparent 45%),radial-gradient(ellipse at 80% 0%,#4a1844,transparent 40%),linear-gradient(180deg,#3a1236,#14061a);box-shadow:0 -2px 0 #6a2462,0 -8px 22px rgba(155,47,174,.35)}
.cubeinfo,.p9{border-radius:22px 8px 26px 6px/12px 20px 8px 24px}
.card,.cubeinfo,.p9{animation:latido 3.2s ease-in-out infinite}
.btn{border-radius:30px 10px 26px 8px}
@keyframes latido{0%,100%{filter:none}50%{filter:drop-shadow(0 0 7px rgba(155,47,174,.7))}}
@media (prefers-reduced-motion:reduce){.card,.cubeinfo,.p9{animation:none}}
` },
    } },
};

// Temas que vienen con la app y se eligen en Ajustes → Tema (settings theme = la clave).
export const LISTOS = { starcraft: { nombre: 'StarCraft', ficha: EJEMPLOS.starcraft } };
