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
.probando,.pideav{bottom:calc(${c.alto - c.pico + 6}px + env(safe-area-inset-bottom))}
.bar::after{bottom:-${c.cuelga}px;${bi(c.borde[0], c.borde.slice(1))}}`;
};

export const EJEMPLOS = {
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
.app::before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,.56) 40%,rgba(0,0,0,.74)),var(--fondo,none) center top/cover no-repeat}
.app::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:40;background:repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
.bar h2{font-family:"StarCraft",var(--disp);font-size:20px;line-height:1.15;letter-spacing:1px;color:var(--a2);text-shadow:0 0 12px color-mix(in srgb,var(--a2) 60%,transparent),0 2px 0 #000}
.app .bart h2{position:relative;font-size:16px;line-height:1.1;padding-left:64px;min-height:54px;max-height:none;display:flex;align-items:center;overflow:visible}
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
@media (max-height:700px){.pside .hp{height:9px;padding:1px}.life2.celu:has(.extra){grid-template-rows:minmax(0,.9fr) auto auto minmax(0,1.1fr)}}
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
.vsav{border:1px solid #000;border-radius:0;box-shadow:0 0 22px rgba(98,240,255,.5)}
.vsn{color:var(--a2);text-shadow:0 2px 0 #000,0 0 14px rgba(243,192,74,.5)}
.vsf{color:#fff;text-shadow:0 0 18px #62f0ff,0 0 6px #1e9fd6}
.vst,.vsseed{background:rgba(6,10,24,.85);color:var(--ink);border:1px solid var(--line);border-radius:0}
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
  // Street Fighter II: paleta y estilo armados por el grupo; un escenario por pestaña, el logo y los avatares
  // con el modelo del juego (avatares: 'sf2' -> js/avatares-sf2.js). Imágenes: streetfighter.fandom.com, en temas/streetfighter.
  streetfighter: { formato: 1, nombre: 'Street Fighter', base: 'arcade', tamano_texto: 18, avatares: 'sf2',
    fuentes: { titulos: 'Bungee', texto: 'Barlow Condensed' },
    textos: { pelea: 'FIGHT!', ganador: 'YOU WIN!' },
    imagenes: { logo: 'temas/streetfighter/logo.webp', muelle: 'temas/streetfighter/muelle.webp', taberna: 'temas/streetfighter/taberna.webp', castillo: 'temas/streetfighter/castillo.webp' },
    oscuro: { fondo: '#0a1026', panel: '#111c44', texto: '#f5f7ff', apagado: '#9ab0e8', acento: '#e61919', destacado: '#ffd700', info: '#7da2ff', linea: '#3b6ef5',
      dorado: '#ffd700', rojo: '#e61919', celeste: '#58b4ff', consola: '#111c44', consola_borde: '#3b6ef5', consola_arriba: '#111c44', consola_abajo: '#070b1a',
      consola_boton: '#d91c1c', consola_boton2: '#182963', consola_luz: '#ff6b5e', consola_sombra: '#6e0000', tarjeta: '#111c44', tarjeta2: '#182963' },
    claro: { fondo: '#eaf0ff', panel: '#ffffff', texto: '#0a1026', apagado: '#475985', acento: '#cc1414', destacado: '#ffc400', info: '#1f4fd1', linea: '#1f4fd1',
      dorado: '#ffd700', rojo: '#cc1414', celeste: '#1f6fc4', consola: '#111c44', consola_borde: '#3b6ef5', consola_arriba: '#111c44', consola_abajo: '#070b1a',
      consola_boton: '#d91c1c', consola_boton2: '#182963', consola_luz: '#ff6b5e', consola_sombra: '#6e0000', tarjeta: '#111c44', tarjeta2: '#182963' },
    estilo: `
.app{--dsz:.78;--r:2px;--bw:2px;--azul:#3b6ef5;--oro:#ffd700;--noche:#060a1a;--claro:#f5f7ff;--escena:var(--img-muelle);--lado:right;background:radial-gradient(circle at 50% 0%,rgba(59,110,245,.28),transparent 65%),linear-gradient(180deg,#0d1638,#0a1026)}
.app[data-mode=light]{background:linear-gradient(180deg,#dce6ff,#eaf0ff)}
.bar{border-bottom:3px solid var(--azul);box-shadow:0 3px 0 #000}
.bar .sky.city{background-image:var(--escena)!important;background-size:cover;background-position:var(--lado) bottom;image-rendering:pixelated}
.bar .sky.city::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,10,26,.05),rgba(6,10,26,.45))}
.bar h2,.bar .bart h2.fit{font-style:italic;color:var(--oro);background:none;padding:0 6px 3px 2px;-webkit-text-stroke:4px #000;paint-order:stroke fill;text-shadow:2px 2px 0 #e61919,4px 4px 0 #000;letter-spacing:.04em}
.barico a{background:#0d1638;border:2px solid var(--azul);color:var(--claro);box-shadow:2px 2px 0 #000}
.barico a.on{background:var(--oro);color:#000;border-color:#fff}
.ticker{background:var(--noche);border:2px solid var(--azul);color:var(--claro)}
.ticker :is(b,span){color:var(--claro)}
.ticker small{color:var(--oro)}
:is(.card,.deckbox,.match,.timer,.hero,.total,.hrow,.xf,.dlines){background:var(--panel);border:2px solid var(--line);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),3px 3px 0 #050814}
.sec,.sel-t{font-style:italic;color:var(--oro);-webkit-text-stroke:3px #000;paint-order:stroke fill;text-shadow:2px 2px 0 #e61919,3px 3px 0 #000}
.sec :is(small,.mute){color:#c8d6ff}
.btn{font-style:italic;background:linear-gradient(180deg,#ff3329,#c41010);color:#fff;border:2px solid var(--oro);box-shadow:0 3px 0 #6e0000,0 5px 0 #000;text-shadow:1px 1px 0 #000;letter-spacing:.04em}
.btn:active{transform:translateY(2px);box-shadow:0 1px 0 #6e0000}
.btn.ghost{background:#182963;color:var(--claro);border-color:var(--azul);box-shadow:0 3px 0 #070d24}
.plp{border:3px solid var(--azul);outline:2px solid #000;background:linear-gradient(180deg,#1b2f73,#0d1638)}
.plhud{background:var(--noche);border:2px solid var(--azul);border-radius:2px}
.plup{background:#a80c0c;color:var(--oro);border-color:var(--oro)}
.pl.sel .plp{border-color:var(--oro);box-shadow:0 0 12px rgba(255,215,0,.55),inset 0 0 0 1px var(--oro)}
.plok{top:auto;bottom:7%}
.start.attract::before{content:"";display:block;width:min(62%,230px);aspect-ratio:246/141;margin:14px auto 0;background:var(--img-logo) center/contain no-repeat}
.hp{display:block;width:88%;height:18px;background:#e61919;border:2px solid #fff;box-shadow:0 0 0 2px #000;transform:skew(-10deg);overflow:hidden}
.hp i{background:linear-gradient(180deg,#fff275,#ffd700 60%,#e6a800);transition:width .22s ease-out}
.pside{background:var(--bg)}
.pside:is(.top,.opp){background:color-mix(in srgb,var(--bg) 88%,var(--azul))}
.pside .n{font-style:italic;color:var(--oro);-webkit-text-stroke:4px #000;paint-order:stroke fill;text-shadow:3px 3px 0 #e61919,5px 5px 0 #000}
.lb{border-radius:50%;width:56px;height:56px;background:radial-gradient(circle at 35% 30%,#ff4d42,#b80c0c 70%);color:#fff;border:3px solid var(--oro);box-shadow:0 3px 0 #590000,0 5px 0 #000;text-shadow:1px 1px 0 #000}
.ctl{background:linear-gradient(180deg,#16265c,#070c1f);border-block:3px solid var(--azul)}
.led{background:#050814;border:2px solid var(--oro);color:var(--oro)}
.led b{color:#ff4a3d;text-shadow:0 0 8px rgba(230,25,25,.75)}
:is(.hiscore,.htab){background:#070d24;border:2px solid var(--azul);box-shadow:3px 3px 0 #000}
:is(.neg,.mybal.neg,.err,.timer strong,.rk .w){color:#ff7a6e}
:is(.hiscore,.htab) .hh{color:var(--oro);font-style:italic}
:is(.hiscore .hr.top,.hiscore .hr.top b){color:var(--oro)}
.vsbg{background:linear-gradient(155deg,#1f4fd1 0 49.4%,#000 49.4% 50.6%,#c41010 50.6%)}
.vsmark span{font-family:var(--disp);font-style:italic;color:var(--oro);text-shadow:5px 5px 0 #e61919,8px 8px 0 #000}
.tabs{background:var(--noche);border-top:3px solid var(--azul)}
.tabs a{color:#9ab0e8}
.tabs a.on{color:var(--oro);text-shadow:0 0 8px rgba(255,215,0,.45)}
.app[data-mode=light]{--a1t:#b5170e;--a2t:#6b4300;--a3t:#1f4fd1;--okt:#1b661a}
.app[data-mode=light]::after{background:none}
.app[data-mode=light] :is(.bar,.tabs,.mymatch,.attract,.hiscore,.htab,.p9){--ink:#f5f7ff;--mute:#9ab0e8;--a1t:#ff8a7f;--a2t:#ffd700;--a3:#7da2ff;--a3t:#7da2ff;--okt:#7ee07a;color:var(--ink)}
.app[data-mode=light] .match .vs{color:var(--a1t);text-shadow:none}
.app[data-mode=light] .plps{color:var(--a3t);text-shadow:none}
.app[data-mode=light] :is(.pl.listo,.pl.invita) .plps{color:var(--okt)!important}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a){color:var(--a3t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt);text-shadow:none}
.app[data-mode=light] :is(.pz .pl,.sec :is(small,.mute)){color:var(--ink);-webkit-text-stroke:0;text-shadow:none}
.app[data-mode=light] :is(.sec,.sel-t,.ready:not(.attract *)){color:var(--ink);-webkit-text-stroke:0;text-shadow:2px 2px 0 #ffc933}
`,
    secciones: {
      partida: { oscuro: {}, estilo: '.app{--escena:var(--img-taberna);--lado:center}' },
      cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-castillo);--lado:left}' },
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
.sec,.sel-t{color:var(--oro);-webkit-text-stroke:4px #000;paint-order:stroke fill;text-shadow:0 2px 0 #d3200f,0 4px 0 #000;letter-spacing:.03em}
.sec :is(small,.mute){color:#cdd3f2}
.btn{background:linear-gradient(180deg,#ff9a2e,#ff6a0c 45%,#e04a00);color:#fff;border:2px solid #000;border-radius:10px;box-shadow:inset 0 2px 0 rgba(255,255,255,.45),0 4px 0 #1f3f9e,0 6px 0 #000;font-size:17px;padding-top:calc(8px + .29em);-webkit-text-stroke:3px #1b1740;paint-order:stroke fill;text-shadow:none;letter-spacing:.05em}
.app .btn.small{padding-top:.29em}
.app .crown{padding-top:calc(4px + .29em)}
.lbl{font-size:15px;letter-spacing:.03em}
.pb{font-size:26px;line-height:1;padding:7px 0 0}
.app .attract .cta{font-size:12px;background:linear-gradient(180deg,#ff9a2e,#ff6a0c 45%,#e04a00);color:#fff;border-radius:10px;text-shadow:1px 1px 0 #000}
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
.led b{color:#7dff6b;text-shadow:0 0 8px rgba(90,255,80,.65)}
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
.app[data-mode=light] :is(.bar,.tabs,.mymatch,.attract,.hiscore,.htab,.p9){--ink:#fff9ec;--mute:#b4bbdf;--a1t:#ff9a6a;--a2t:#ffd21c;--a3:#6cb8ff;--a3t:#6cb8ff;--okt:#7ee07a;color:var(--ink)}
.app[data-mode=light] .match .vs{color:var(--a1t);text-shadow:none}
.app[data-mode=light] .plps{color:var(--a3t);text-shadow:none}
.app[data-mode=light] :is(.pl.listo,.pl.invita) .plps{color:var(--okt)!important}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a){color:var(--a3t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt);text-shadow:none}
.app[data-mode=light] :is(.pz .pl,.sec :is(small,.mute)){color:var(--ink);-webkit-text-stroke:0;text-shadow:none}
.app[data-mode=light] :is(.sec,.sel-t,.ready:not(.attract *)){color:#d94a00;-webkit-text-stroke:0;text-shadow:1px 2px 0 #ffd76a}
`,
    secciones: {
      partida: { oscuro: {}, estilo: '.app{--escena:var(--img-torneo);--lado:center 34%}\n.bar .sky.city{image-rendering:pixelated}' },
      cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-shenlong);--lado:center 30%}' },
    } },
};

// Temas que vienen con la app y se eligen en Ajustes → Tema (settings theme = la clave).
export const LISTOS = { starcraft: { nombre: 'StarCraft', ficha: EJEMPLOS.starcraft }, streetfighter: { nombre: 'Street Fighter', ficha: EJEMPLOS.streetfighter }, dbz: { nombre: 'Dragon Ball Z', ficha: EJEMPLOS.dbz } };
