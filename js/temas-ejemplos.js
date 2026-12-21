// Fichas de ejemplo: los tres temas de siempre escritos como fichas (sirven de modelo para el
// prompt de "Crear tema con tu IA") y una ficha de prueba con una paleta por sección.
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
  // Prueba: StarCraft, una facción por pestaña (iasejuega = Terran, Partida = Protoss, Cubo = Zerg).
  // Los emblemas de cada raza van en la pestaña, junto al título y como marca de agua.
  starcraft: { formato: 1, nombre: 'StarCraft', base: 'torneo', tamano_texto: 18,
    fuentes: { titulos: 'Orbitron', texto: 'Rajdhani', otras: ['Black Ops One', 'Cinzel', 'Creepster'] },
    pestanas: { iasejuega: 'Comando', partida: 'Nexo', cubo: 'Colmena' },
    textos: { ready: 'LISTO', elegi_cubero: 'ELEGÍ TU UNIDAD', ganador: '¡VICTORIA!', listo: '¿LISTO?', esperando: 'EN CAMINO', pelea: '¡A LA CARGA!',
      push_start: 'SIN MISIÓN', proponer: 'NUEVA MISIÓN', credit: 'MINERALES 50', free_play: 'GAS 0', hi_score: 'RANKING',
      press_start: 'RECLUTAR', insert_coin: 'VACANTE', nuevo_retador: 'NUEVO RECLUTA', jugador_listo: 'EN SERVICIO' },
    // Emblemas oficiales de cada raza (de Liquipedia), guardados en la app: íconos de las pestañas, insignia y marca de agua.
    imagenes: { terran: 'temas/starcraft/terran.webp', protoss: 'temas/starcraft/protoss.webp', zerg: 'temas/starcraft/zerg.webp' },
    iconos: { cal: 'img:terran', sword: 'img:protoss', cube: 'img:zerg' },
    sonidos: {
      coin: [{ f: 1800, d: .05, tipo: 'sine', vol: .05 }, { f: 2600, d: .12, en: .05, tipo: 'sine', vol: .05 }],
      ding: [{ f: 1200, d: .06, tipo: 'sine' }, { f: 1200, d: .06, en: .1, tipo: 'sine' }, { f: 1600, d: .12, en: .2, tipo: 'sine' }],
      up: [{ f: 1500, d: .04, tipo: 'sine', vol: .04 }], down: [{ f: 480, d: .05, tipo: 'sine', vol: .05 }],
      tick: [{ f: 3000, d: .015, tipo: 'square', vol: .02 }],
      vs: [{ f: 440, d: .4, tipo: 'sawtooth', vol: .05, hasta: 880 }, { f: 880, d: .4, en: .4, tipo: 'sawtooth', vol: .05, hasta: 440 },
        { f: 60, d: .8, en: .8, tipo: 'square', vol: .07, hasta: 30 }, { f: 100, d: .5, en: .8, vol: .12, ruido: true }],
      win: [{ f: 392, d: .25, tipo: 'sawtooth', vol: .05 }, { f: 523, d: .25, en: .25, tipo: 'sawtooth', vol: .05 }, { f: 659, d: .25, en: .5, tipo: 'sawtooth', vol: .05 }, { f: 784, d: .9, en: .75, tipo: 'triangle', vol: .08 }],
      ko: [{ f: 200, d: .4, tipo: 'sawtooth', vol: .06, hasta: 40 }, { f: 100, d: .5, en: .1, vol: .15, ruido: true }],
      full: [{ f: 600, d: .1, tipo: 'sine' }, { f: 800, d: .1, en: .1, tipo: 'sine' }, { f: 1000, d: .1, en: .2, tipo: 'sine' }, { f: 1400, d: .4, en: .3, tipo: 'sine' }],
    },
    oscuro: { fondo: '#05080d', panel: '#0f1822', texto: '#dce8f2', apagado: '#8597a8', acento: '#2f7fd1', destacado: '#8fd3ff', info: '#5fe0c0', linea: '#2b4a66',
      contorno: '#000000', texto_consola: '#dce8f2', consola: '#0f1822', consola_borde: '#2b4a66', consola_arriba: '#132233', consola_abajo: '#060b12',
      consola_boton: '#1d3550', consola_boton2: '#122338', consola_luz: '#4f7fae', consola_sombra: '#050a10', consola_apagado: '#8597a8', tarjeta: '#0f1822', tarjeta2: '#17263a' },
    // Interfaz de nave para toda la app: esquinas cortadas, brillo, líneas de monitor.
    estilo: `
.app{background:radial-gradient(ellipse at 50% -10%,color-mix(in srgb,var(--a1) 30%,transparent),transparent 60%),var(--bg)}
.app::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:40;background:repeating-linear-gradient(0deg,rgba(255,255,255,.03) 0 1px,transparent 1px 3px)}
.bar{position:relative;background:linear-gradient(180deg,color-mix(in srgb,var(--panel) 85%,black),transparent);border-bottom:2px solid var(--line);box-shadow:0 2px 14px color-mix(in srgb,var(--a2) 22%,transparent)}
.bar h2{text-transform:uppercase;letter-spacing:2px;text-shadow:0 0 10px color-mix(in srgb,var(--a2) 60%,transparent)}
.card{border-radius:0;border:1px solid var(--line);background:linear-gradient(160deg,color-mix(in srgb,var(--panel) 92%,white),var(--panel));clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)}
.btn{border:0;border-radius:0;text-transform:uppercase;letter-spacing:1.5px;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 75%,white),var(--a1) 45%,color-mix(in srgb,var(--a1) 70%,black));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--a1) 50%,white)}
.btn.ghost{background:color-mix(in srgb,var(--panel) 70%,transparent);box-shadow:inset 0 0 0 1px var(--line);color:var(--ink)}
.barico a{border-radius:0;clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);box-shadow:inset 0 0 0 1px var(--line);border:0}
.tabs{background:linear-gradient(0deg,var(--bg),var(--panel));border-top:2px solid var(--line);box-shadow:0 -4px 16px color-mix(in srgb,var(--a2) 18%,transparent)}
.tabs a{font-family:var(--disp);font-size:10px;letter-spacing:1px;text-transform:uppercase}
.tabs a.on{color:var(--a2);text-shadow:0 0 8px var(--a2);background:linear-gradient(0deg,color-mix(in srgb,var(--a2) 20%,transparent),transparent)}
.tabs a svg{width:26px;height:26px;opacity:.55;filter:grayscale(.6)}
.tabs a.on svg{opacity:1;filter:drop-shadow(0 0 6px var(--a2))}
.app{isolation:isolate}
.app::before{content:"";position:absolute;right:-40px;bottom:70px;width:280px;height:280px;background:var(--emblema,none) center/contain no-repeat;opacity:.09;pointer-events:none;z-index:-1}
.app[data-sec] .bar h2::before{content:"";display:inline-block;width:1em;height:1em;margin-right:8px;vertical-align:-.1em;background:var(--emblema,none) center/contain no-repeat}
.ticker{border-radius:0;border:1px solid var(--line);background:color-mix(in srgb,var(--panel) 80%,black)}
input,textarea,.desp-b{border-radius:0;background:color-mix(in srgb,var(--bg) 70%,black);border:1px solid var(--line)}
.pl .plp{border-radius:0}
.vsn,.vsf,.wname,.wword,.vsmark span,.rres b,.sel-t{font-family:var(--disp);-webkit-text-stroke:0}
.plok{font-family:var(--disp);font-size:9px;letter-spacing:1px}
`,
    secciones: {
      // Terran: chapa de acero con remaches, franjas de peligro, letra de estarcido
      iasejuega: { oscuro: { fondo: '#0b0f14', panel: '#1a222b', texto: '#e6eaee', apagado: '#8e9aa6', acento: '#c8501e', destacado: '#f2b233', info: '#7fb2e0', linea: '#56626e', tarjeta: '#1a222b', tarjeta2: '#2a3440' },
        estilo: `
.app{--emblema:var(--img-terran)}
.app{background:linear-gradient(rgba(11,15,20,.7),rgba(11,15,20,.92)),repeating-linear-gradient(90deg,#0b0f14 0 46px,#0f151c 46px 48px),#0b0f14}
.bar::after{content:"";position:absolute;left:0;right:0;bottom:-2px;height:6px;background:repeating-linear-gradient(-45deg,var(--a2) 0 9px,#111 9px 18px)}
.bar h2,.sec,.attract .ready{font-family:"Black Ops One",var(--disp);letter-spacing:1px}
.card{clip-path:none;border-radius:2px;border:2px solid #56626e;box-shadow:inset 0 1px 0 #3a4550,0 3px 0 #05080b;background:radial-gradient(circle at 8px 8px,#7d8996 2px,transparent 2.6px),radial-gradient(circle at calc(100% - 8px) 8px,#7d8996 2px,transparent 2.6px),radial-gradient(circle at 8px calc(100% - 8px),#7d8996 2px,transparent 2.6px),radial-gradient(circle at calc(100% - 8px) calc(100% - 8px),#7d8996 2px,transparent 2.6px),linear-gradient(180deg,#232c36,#161d25)}
.btn{background:linear-gradient(#e0703a,#a8401a);clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,14px 100%,0 calc(100% - 14px));text-shadow:0 1px 0 #000;box-shadow:inset 0 2px 0 #f39a6a,inset 0 -3px 0 #6e2a10}
.start.attract{background:repeating-linear-gradient(-45deg,rgba(242,178,51,.07) 0 14px,transparent 14px 28px),linear-gradient(#1d262f,#0d1218);border:2px solid #56626e;border-radius:2px}
.attract .marq{background:linear-gradient(#111,#111) center/58% 76% no-repeat,repeating-linear-gradient(-45deg,var(--a2) 0 10px,#111 10px 20px);color:var(--a2)}
.attract .ready{color:var(--a2);text-shadow:0 0 12px color-mix(in srgb,var(--a2) 70%,transparent)}
.attract .cta{background:var(--a1);color:#fff;border:0;border-radius:0}
.hiscore{border:2px solid #56626e;background:#121920;border-radius:2px}
.plgrid .pl.listo .plp{border-color:var(--a2);box-shadow:0 0 0 2px #000,0 0 14px var(--a2)}
.plok{background:var(--a2);color:#111;font-family:"Black Ops One",var(--disp)}
.sel-t{font-family:"Black Ops One",var(--disp);color:var(--a2);text-shadow:0 2px 0 #000,0 0 14px color-mix(in srgb,var(--a2) 50%,transparent)}
` },
      // Protoss: oro, cristal y energía celeste; curvas elegantes
      partida: { oscuro: { fondo: '#070b18', panel: '#121a33', texto: '#eef3ff', apagado: '#9aa8cc', acento: '#2a9df4', destacado: '#f5c542', info: '#5ff3ff', linea: '#c9a43a',
        consola: '#121a33', consola_borde: '#c9a43a', consola_arriba: '#1a2650', consola_abajo: '#070b18', consola_boton: '#203070', consola_boton2: '#152150',
        consola_luz: '#5ff3ff', consola_sombra: '#05081a', consola_apagado: '#9aa8cc', texto_consola: '#eef3ff', tarjeta: '#121a33', tarjeta2: '#1f2d5c', ok: '#5ff3ff', dorado: '#f5c542' },
        estilo: `
.app{--emblema:var(--img-protoss)}
.app{background:radial-gradient(ellipse at 50% 0%,rgba(95,243,255,.16),transparent 55%),radial-gradient(ellipse at 50% 120%,rgba(245,197,66,.14),transparent 60%),#070b18}
.bar{border-bottom:2px solid var(--line);box-shadow:0 3px 0 -1px rgba(95,243,255,.35),0 6px 18px rgba(245,197,66,.15)}
.bar h2,.sec{font-family:"Cinzel",var(--disp);font-weight:800;letter-spacing:3px;color:var(--a2)}
.card{clip-path:none;border-radius:20px 4px 20px 4px;border:1px solid var(--line);background:linear-gradient(160deg,rgba(26,38,80,.85),rgba(10,15,34,.95));box-shadow:0 0 14px rgba(95,243,255,.16),inset 0 0 20px rgba(95,243,255,.06)}
.btn{clip-path:none;border-radius:22px 4px 22px 4px;border:1px solid var(--a2);background:linear-gradient(180deg,#45bcff,#1a6fd0);box-shadow:0 0 14px rgba(95,243,255,.45),inset 0 1px 0 rgba(255,255,255,.4)}
.btn.ghost{background:rgba(18,26,51,.7);border:1px solid var(--line);box-shadow:none}
.mymatch{border-radius:22px 4px 22px 4px;border:1px solid var(--line);background:linear-gradient(120deg,#1f2d5c,#0c1228 60%);box-shadow:0 0 16px rgba(95,243,255,.2)}
.ctl{background:linear-gradient(#1a2650,#070b18);border-block:2px solid var(--line)}
.tool{border-radius:14px 3px 14px 3px;border:1px solid var(--line);background:linear-gradient(#24357a,#121a33);box-shadow:0 0 8px rgba(95,243,255,.3)}
.tool.ok{background:linear-gradient(#ffe38a,#d9a21e);color:#120d02}
.syncrow{background:#05081a;border-color:var(--line)}
.vsf{font-family:"Cinzel",var(--disp);color:var(--a2);text-shadow:0 0 18px rgba(95,243,255,.8)}
.dicerow button{border-radius:18px 4px 18px 4px;border:1px solid var(--line);box-shadow:0 0 10px rgba(95,243,255,.25)}
.vsbg{background:radial-gradient(circle at 50% 50%,rgba(95,243,255,.35),transparent 30%),linear-gradient(160deg,#101a44 0 49.5%,#f5c542 49.5% 50.5%,#1c0f3d 50.5%);opacity:1}
.vsmark span{color:#5ff3ff;text-shadow:0 0 18px #5ff3ff,0 0 44px #2a9df4,0 4px 0 #05081a}
.vsav{border:2px solid var(--a2);border-radius:20px 4px 20px 4px;box-shadow:0 0 22px rgba(95,243,255,.5);overflow:hidden}
.vsn{font-family:"Cinzel",var(--disp);color:var(--a2);text-shadow:0 2px 0 #000,0 0 14px rgba(245,197,66,.5)}
.vsf{font-family:"Cinzel",var(--disp);color:#fff;text-shadow:0 0 18px #5ff3ff,0 0 6px #2a9df4}
.vst,.vsseed{background:#0c1430;color:var(--ink);border:1px solid var(--line);border-radius:10px 2px}
.roll3d{background:radial-gradient(ellipse at 50% 60%,#1d2d66 0%,#05081a 70%)}
.rays{background:repeating-conic-gradient(#f5c542 0 5deg,transparent 5deg 18deg);opacity:.22}
.wword{font-family:"Cinzel",var(--disp);color:var(--a2);text-shadow:0 0 18px #5ff3ff,0 3px 0 #000}
.wname{color:#fff;text-shadow:0 0 12px #2a9df4,0 3px 0 #000}
` },
      // Zerg: carne violeta, bordes orgánicos que laten, verde ácido
      cubo: { oscuro: { fondo: '#0e0510', panel: '#22102a', texto: '#f3e6f2', apagado: '#b593b4', acento: '#a0207a', destacado: '#c6ff3d', info: '#ff6fae', linea: '#5a1e55', tarjeta: '#22102a', tarjeta2: '#3a1640', ok: '#c6ff3d' },
        estilo: `
.app{--emblema:var(--img-zerg)}
.app{background:radial-gradient(circle at 15% 25%,rgba(160,32,122,.28),transparent 38%),radial-gradient(circle at 85% 70%,rgba(198,255,61,.08),transparent 35%),radial-gradient(ellipse at 50% 50%,#1a0a1e,#0a030c)}
.bar h2,.sec,.p9t{font-family:"Creepster",var(--disp);letter-spacing:3px;color:var(--a2);text-shadow:0 0 12px rgba(198,255,61,.5)}
.bar{border-bottom:3px solid var(--line);border-radius:0 0 60% 40% / 0 0 14px 10px}
.card,.cubeinfo{clip-path:none;border:2px solid var(--line);border-radius:26px 10px 30px 8px / 14px 24px 10px 28px;background:radial-gradient(ellipse at 30% 0%,#3a1640,#1c0b22 70%);animation:latido 3.2s ease-in-out infinite}
.btn{clip-path:none;border-radius:40px 14px 36px 12px;background:radial-gradient(ellipse at 50% 30%,#dcff7a,#8fc21a 70%);color:#14060f;border:2px solid #3a5a0a;box-shadow:0 0 14px rgba(198,255,61,.4)}
.btn.ghost{background:rgba(34,16,42,.8);color:var(--ink);border:2px solid var(--line);box-shadow:none}
.p9{border-radius:30px 12px 34px 10px;border:2px solid var(--line);background:radial-gradient(ellipse at 50% 0%,#4a1a50,#1a0820);box-shadow:inset 0 0 26px rgba(160,32,122,.5)}
.desp-b{border-radius:20px 8px 22px 6px;border:2px solid var(--line)}
.mana button,.seg2 button,.seg3 button{border-radius:14px 6px 16px 5px}
@keyframes latido{0%,100%{box-shadow:inset 0 0 20px rgba(160,32,122,.32),0 0 0 1px #000}50%{box-shadow:inset 0 0 30px rgba(160,32,122,.55),0 0 10px rgba(160,32,122,.45)}}
@media (prefers-reduced-motion:reduce){.card,.cubeinfo{animation:none}}
` },
    } },
};
