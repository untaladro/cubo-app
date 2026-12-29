// Magic 93/94: las cartas de las primeras colecciones. Cada cubero es una carta con el marco de su color, los lugares libres son dorsos,
// y en la partida cada lado lleva el marco de quien juega. En modo oscuro los paneles son de carta negra; en claro, de carta blanca.
// Piezas en temas/magic (las arma tools/magic.py) y avatares en js/avatares-mtg.js, que además da a cada uno --mt (textura), --mj (recuadro) y --mx (tinta).
const COLORES = ['w', 'u', 'b', 'r', 'g', 'a', 'm'];
const consola = { consola: '#2a1c12', consola_borde: '#6b5136', consola_arriba: '#3a281a', consola_abajo: '#17100a', consola_boton: '#4a3323', consola_boton2: '#38271a', consola_luz: '#c9a877', consola_sombra: '#120b06', tarjeta: '#1b2422', tarjeta2: '#2a3633' };

export const MAGIC = { formato: 1, nombre: 'Magic 93/94', base: 'arcade', tamano_texto: 18, avatares: 'mtg',
  fuentes: { titulos: 'Goudy Medieval', texto: 'Newsreader' },
  textos: { ready: 'Listo!', listo: '¿Listo?', pelea: 'A duelo', ganador: 'Ganó el cubo', elegi_cubero: 'Summon Cubero', push_start: 'Deckmaster', press_start: 'Invocar', insert_coin: 'Sin invocar', jugador_listo: 'En juego', nuevo_retador: 'Nueva criatura', hi_score: 'Leyendas', proponer: 'Proponer cubo', ko: 'Al cementerio', lleno: 'Cubo lleno' },
  imagenes: { ...Object.fromEntries(COLORES.flatMap(c => [['tela-' + c, `temas/magic/tela-${c}.webp`], ['caja-' + c, `temas/magic/caja-${c}.webp`]])),
    ...Object.fromEntries(['dorso', 'mesa', 'isla', 'montana', 'loto'].map(n => [n, `temas/magic/${n}.webp`])), agua: 'temas/magic/mana-u.svg', fuego: 'temas/magic/mana-r.svg', bosque: 'temas/magic/mana-g.svg' },
  iconos: { cal: 'img:agua', sword: 'img:fuego', cube: 'img:bosque' },
  oscuro: { fondo: '#1c140c', panel: '#1e2826', texto: '#f7f1e1', apagado: '#d6ccb1', acento: '#a32a34', destacado: '#ecc860', info: '#8fcdec', linea: '#71817b', dorado: '#ecc860', rojo: '#c23a35', celeste: '#8fcdec', ...consola },
  claro: { fondo: '#d8cbb8', panel: '#f1ebe1', texto: '#17110b', apagado: '#3d3323', acento: '#96212b', destacado: '#e2b93f', info: '#0c4262', linea: '#8d7f68', dorado: '#ecc860', rojo: '#96212b', celeste: '#0c4262', ...consola },
  estilo: `
.app{--dsz:1;--r:3px;--bw:1px;--num:"Newsreader",serif;--escena:var(--img-isla);--lado:50% 45%;--som:1px 1px 0 #000,0 0 3px #000c;
  --placa:linear-gradient(#0000,#0000),var(--img-tela-b) 50%/460px;--canto:inset 0 0 0 1px #ffffff2e,inset 0 0 0 2px #00000059,0 0 0 2px #0c0906;
  background:linear-gradient(#ffb0581a,#0003),var(--img-mesa) 50% 0/620px;font-weight:450}
.app[data-mode=light]{--placa:linear-gradient(#fff6,#fff6),var(--img-tela-w) 50%/460px;--canto:inset 0 0 0 1px #fffc,inset 0 0 0 2px #0000001f,0 0 0 2px #1a130c;background:var(--img-tela-w) 50% 0/520px}
.app::after{background:none}

.bar{background:#17100a;border-bottom:0;box-shadow:0 1px 0 #000,0 7px 0 #5a4030,0 8px 0 #000}
.bar::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:7px;z-index:2;background:linear-gradient(#ffffff38,#0000 30% 70%,#0006),var(--img-tela-a) 50%/300px;border-block:1px solid #000}
.bar .sky.city{background-image:var(--escena)!important;background-size:cover;background-position:var(--lado)}
.bar .sky.city::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0000008c,#00000059 42%,#00000080)}
.bar h2,.bar .bart h2.fit{font:400 38px/1.1 var(--disp);color:#fff;-webkit-text-stroke:0;text-transform:none;letter-spacing:0;text-shadow:1px 1px 0 #000,2px 2px 0 #000,0 0 6px #000c;background:none;padding:2px 6px 2px 2px}
.bar .bart h2.fit{font-size:clamp(20px,max(calc(var(--w) / (var(--n) * .5)),min(calc(var(--w) * 1.8 / (var(--n) * .5)),25px)),40px);line-height:1.06;max-height:none}
.barsub small{background:#17100ad9;color:#fff;border:0;border-radius:3px;padding:3px 9px}
.barico a{background:linear-gradient(#0000,#0000),var(--img-tela-a) 50%/160px;color:#fff;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1px #000}
.barico a.on{background:var(--img-tela-r) 50%/160px;color:#fff}
.ticker{background:linear-gradient(#0003,#0003),var(--img-tela-a) 50%/360px;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1px #000;color:#fff}
.ticker :is(b,span){color:#fff;text-shadow:var(--som)}
@media (max-width:480px){.tk-ad em{display:none}}
.ticker small{font:600 13px/1 var(--body);letter-spacing:0;color:#ffdf85;background:none;text-shadow:var(--som)}

:is(.card,.daycard,.deckbox,.match,.timer,.hero,.total,.hrow,.xf,.dlines,.mybal,.tr,.mymatch,.hiscore,.htab,.p9){background:var(--placa);border:0;border-radius:3px;box-shadow:var(--canto)}
.sec,.sel-t,.dwhen,.tour-c h3{font:400 28px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:#fff;-webkit-text-stroke:0;text-shadow:1px 1px 0 #000,0 0 4px #000c}
.sel-t{font-size:34px;margin-bottom:10px}
.sec :is(small,.mute,a){font:450 16px/1.15 var(--body);letter-spacing:0;color:#e6dcc4;text-shadow:none}
.lbl{font:600 16px/1.2 var(--body);letter-spacing:0;text-transform:none}
.bar .barsub .chip,.bar .barsub button,.bar .barsub select{font:400 18px/1 var(--disp);letter-spacing:0;text-transform:none}
.btn{font:400 21px/1.1 var(--disp);letter-spacing:0;text-transform:none;background:linear-gradient(#0000,#0002),var(--img-tela-r) 50%/300px;color:#fff;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff80,inset 2px 2px 0 #ffffff2e,inset -1px -1px 0 #000a,inset -2px -2px 0 #0004,0 0 0 1.5px #0c0906,0 3px 5px #0007;text-shadow:var(--som)}
.btn:active{transform:translateY(1px);box-shadow:inset 1px 1px 0 #000a,inset -1px -1px 0 #ffffff59,0 0 0 1.5px #0c0906}
.btn.small{font-size:18px}
.btn.ghost{background:linear-gradient(#0000,#0002),var(--img-tela-a) 50%/300px;color:#fff}
.chips button,:is(.seg2,.seg3) button{border-radius:3px}
:is(.seg2,.seg3) button,.chips button{border:0;box-shadow:inset 1px 1px 0 #ffffff4d,inset -1px -1px 0 #0009,0 0 0 1.5px #0c0906}
:is(.seg2,.seg3) button{font:400 19px/1.05 var(--disp);letter-spacing:0;text-transform:none;background:linear-gradient(#0000,#0002),var(--img-tela-b) 50%/300px;color:#fff}
:is(.seg2,.seg3) button b,.desp-v b,.desp-v{font-weight:400}
:is(.seg2,.seg3) button small{font:450 15px/1.1 var(--body);letter-spacing:0;color:#e6dcc4}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff!important;opacity:1}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:linear-gradient(#0000,#0002),var(--img-tela-r) 50%/300px!important;color:#fff!important;text-shadow:var(--som)}
.crown,.bar .barsub button{background:linear-gradient(#fff3,#fff3),var(--img-tela-m) 50%/240px;color:#17110b;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffffb3,inset -1px -1px 0 #0008,0 0 0 1.5px #0c0906}
.crown{font:400 17px/1 var(--disp);letter-spacing:0;text-transform:none}
.hud{background:#17100a;padding-top:13px;font:400 18px/1 var(--disp);letter-spacing:0;text-transform:none}
.trait button{background:var(--img-tela-a) 50%/160px;color:#fff;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1px #000}
.trait :is(.tl,.tv){font-size:16px}

.plgrid,html:not(.zoomfit) .plgrid{grid-template-columns:repeat(auto-fill,minmax(106px,1fr));gap:12px 10px;padding:2px}
.pl{position:relative;aspect-ratio:63/88;gap:0;padding:1px 6px 6px;border:4px solid #0d0a08;border-radius:7px;background:linear-gradient(#0000,#0000),var(--mt,var(--img-tela-a)) 50%/280px;box-shadow:inset 0 0 0 1px #ffffff59,0 2px 6px #0009;overflow:hidden}
.plhud{display:flex;align-items:center;justify-content:space-between;gap:3px;height:21px;flex:none;min-height:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none}
.plnm,html:not(.zoomfit) .plnm{order:-1;min-width:0;font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--mn,#fff);text-shadow:var(--ms,var(--som))}
.plup,html:not(.zoomfit) .plup{flex:none;display:grid;place-items:center;width:15px;height:15px;border:0;border-radius:50%;background:#cfc6bb;color:#17110b;font:700 11px/1 var(--body);letter-spacing:-.04em;padding:0;box-shadow:-1px 1px 0 #000}
.plup small{display:none}
.plst,html:not(.zoomfit) .plst{position:absolute;right:9px;bottom:7px;z-index:2;font:700 13px/1 var(--body);color:#fff;text-shadow:var(--som)}
.plp{order:1;flex:none;aspect-ratio:340/274;margin:0;border:2px solid;border-color:#0008 #0005 #ffffff80 #ffffff6b;outline:0;border-radius:0;background:#0d0a08;background-clip:padding-box;overflow:hidden}
.plp::after{background:none}
.pl::after{content:"Summon Cubero";order:2;flex:none;font:450 11px/14px var(--body);color:var(--mn,#fff);text-shadow:var(--ms,var(--som));white-space:nowrap}
.plps,html:not(.zoomfit) .plps{order:3;flex:1;min-height:0;display:grid;place-items:center;overflow:hidden;border:4px solid #0000;border-image:var(--mj,var(--img-caja-a)) 24 fill/5px;padding:0 1px;font:italic 500 13px/1.05 var(--body);letter-spacing:0;word-spacing:0;white-space:normal;text-align:center;color:var(--mx,#17110b)!important;text-shadow:none;animation:none}
.pl .plspr .plimg{left:0;right:0;width:100%;height:100%;object-position:50% 25%}
.plspr{left:0;right:0;height:100%}
.pl.empty{border-color:#0d0a08;background:var(--img-dorso) 50%/104.5% 103.5%;box-shadow:0 2px 6px #0009}
.pl.empty :is(.plhud,.plp){visibility:hidden}
.pl.empty::after{display:none}
.pl.empty .plps{position:absolute;left:4%;right:4%;top:44%;min-height:32px;border:0;border-image:none;border-radius:3px;font:400 19px/1 var(--disp);color:#fff!important;background:var(--img-tela-r) 50%/300px;box-shadow:inset 1px 1px 0 #ffffff80,inset -1px -1px 0 #000a,0 0 0 1.5px #0c0906;text-shadow:var(--som)}
.pl.empty .plps:empty{display:none}
.pl:is(.sel,[aria-pressed=true]){box-shadow:inset 0 0 0 1px #ffffff59,0 0 0 2px #ecc860,0 0 12px #ecc860b3}
.pl.sel .plp{border-color:#0008 #0005 #ffffff80 #ffffff6b;animation:none}
.plgrid .pl.listo .plp{border-color:#0008 #0005 #ffffff80 #ffffff6b;box-shadow:none}
.plgrid .pl.invita .plp{animation:none}
.pl.invita .plps{font:400 19px/1 var(--disp);animation:none}
.plok{top:auto;left:50%;bottom:5px;font:400 17px/1 var(--disp);letter-spacing:0;text-transform:none;color:#10201f;background:#7fb0aa;border:1px solid #10201f;box-shadow:inset 0 0 0 1px #b9dbd5,1px 2px 3px #000a;padding:3px 9px;transform:translateX(-50%)}
.imready{font:400 21px/1.2 var(--disp);letter-spacing:0;text-transform:none}
.plbig{width:178px}
.plbig .plp{aspect-ratio:340/274}
.plbig .plhud{height:28px}
.plbig .plnm{font-size:23px}
.plbig .plup{display:none}
.plbig .plps{font-size:16px}
.avprev .plps{color:#0000!important}
:is(.av.big,.avimgs .fo button,.avimgs .fadd){border:2px solid;border-color:#0008 #0005 #ffffff80 #ffffff6b;border-radius:0;box-shadow:0 0 0 2px #0c0906}
.avimgs .fadd{background:var(--img-tela-a) 50%/200px;color:#fff}
.avimgs .on button{box-shadow:0 0 0 2px #0c0906,0 0 0 4px #ecc860}
.plbig .pl::after{font-size:15px;line-height:20px}

.start.attract{display:flex;flex-direction:column;align-items:center;flex:none;width:min(100%,318px,40vh);aspect-ratio:672/938;margin-inline:auto;padding:0;border:0;border-radius:15px;background:var(--img-dorso) center/100% 100%;box-shadow:0 4px 12px #000c}
.attract .marq{order:0;margin-top:55%;font:400 27px/1 var(--disp);letter-spacing:0;color:#fff;background:none;border:0;text-shadow:1px 1px 0 #000,0 0 5px #000}
.attract .marq i{display:none}
.start.attract .ready{display:none}
.start.attract{position:relative}
.attract .cta{position:absolute;inset:67% 0 auto;width:max-content;margin:0 auto;white-space:nowrap;font:400 23px/1 var(--disp);letter-spacing:0;text-transform:none;background:linear-gradient(#0000,#0002),var(--img-tela-r) 50%/300px;color:#fff;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff80,inset -1px -1px 0 #000a,0 0 0 1.5px #0c0906,0 3px 6px #000a;text-shadow:var(--som)}
.attract .credit{display:none}
.ready{font:400 28px/1.1 var(--disp);letter-spacing:0;text-transform:none;transform:none;color:#fff;-webkit-text-stroke:0;text-shadow:1px 1px 0 #000,0 0 4px #000c}
.hiscore p{font:450 18px/1.25 var(--body)}
.hiscore .hr:not(.top),.hiscore .hr:not(.top) *{color:var(--ink)}
.hiscore .hr b{font-weight:600}
:is(.hiscore,.htab) .hh{font:400 22px/1 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t,#ecc860)}
.attract .marq,.hiscore .hh a,.led small,.tool small,.pside .who .sale,.p9t{text-transform:lowercase}
:is(.attract .marq,.hiscore .hh a,.led small,.tool small,.pside .who .sale,.p9t)::first-letter{text-transform:uppercase}

.pside{--ink:#fff;--mute:#fff;color:#fff;padding:9px 14px 16px;gap:5px;background:linear-gradient(#0000,#0000),var(--mt,var(--img-tela-a)) 50%/cover;border:5px solid #0d0a08;box-shadow:inset 0 0 0 1px #ffffff59}
.pside::before{content:"";position:absolute;inset:67px 10px 10px;border:10px solid #0000;border-image:var(--mj,var(--img-caja-a)) 26 fill/11px;pointer-events:none}
.pside>*{position:relative}
.pside .hp{display:none}
.pside .who{gap:9px;width:100%;height:52px;flex:none;margin-bottom:auto}
.pside .lrow{margin-top:8px}
.pside .poi{margin-bottom:auto}
.pside .who .av{flex:none;width:64px;height:52px;border:2px solid;border-color:#0008 #0005 #ffffff80 #ffffff6b;box-sizing:border-box;background:#0d0a08;background-clip:padding-box}
.pside .who .av :is(svg,img){width:100%;height:100%;display:block;object-fit:cover}
:is(.pside .who,.vsav,.wav) .avmg{transform:none;object-position:50% 50%}
.pside .who .nm{flex:1;text-align:left;font:400 31px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:var(--mn,#fff);-webkit-text-stroke:0;text-shadow:var(--ms,1px 1px 0 #000,2px 2px 0 #000,0 0 4px #000a)}
.pside .tag{display:none}
.pside .who .gm{display:grid;place-items:center;width:38px;height:38px;min-height:38px;padding:0;border:0;border-radius:50%;background:#cfc6bb;color:#17110b;font:700 18px/1 var(--body);letter-spacing:-.03em;box-shadow:-1px 2px 0 #000}
.pside .who .sale{font:400 17px/1 var(--disp);letter-spacing:0;min-height:36px;padding:3px 9px;border:0;border-radius:3px;background:#17100ae6;color:#fff;box-shadow:inset 0 0 0 1px #ffffff59}
.pside .who .sale[aria-pressed=true]{background:#ecc860;color:#17110b}
.pside .n{font:700 104px/.86 var(--num);letter-spacing:-.03em;color:#fff;-webkit-text-stroke:7px #000;paint-order:stroke fill;text-shadow:3px 4px 0 #0006}
.pside.opp .n{font-size:68px}
.pside .n .delta{font:700 30px/1 var(--num);color:#fff;-webkit-text-stroke:5px #96212b;top:2px}
.pside .n .delta.up{-webkit-text-stroke-color:#1f6b35}
.pside .vidas{font:500 16px/1.1 var(--body);color:var(--mx,#17110b)}
.pside .vidas b{color:inherit}
.lb,.lrow .lb:last-child{width:58px;height:58px;border-radius:50%;border:0;color:#fff;font:700 36px/1 var(--num);text-shadow:0 1px 2px #000;background:radial-gradient(ellipse 36% 24% at 36% 24%,#ffffffd9,#fff0),radial-gradient(circle at 42% 34%,#f0653c,#c3341b 52%,#6e1408);box-shadow:0 0 0 2.5px #0c0906,2px 4px 5px #0008}
.lrow .lb:last-child{color:#17110b;text-shadow:none;background:radial-gradient(ellipse 36% 24% at 36% 24%,#fff,#fff0),radial-gradient(circle at 42% 34%,#fdf0c4,#e8cf8a 52%,#94743a)}
.lrow{grid-template-columns:62px 1fr 62px}
.pb{border:0;border-radius:3px;background:linear-gradient(#0000,#0002),var(--img-tela-a) 50%/200px;color:#fff;font:700 22px/1 var(--num);box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1.5px #0c0906}
.pside .pz .pl{display:block;aspect-ratio:auto;padding:0;border:0;border-radius:0;background:none;box-shadow:none;overflow:visible;font:600 16px/1.1 var(--body);color:var(--mx,#17110b)}
.pside .pz .pl::after{content:none}
.pside .pips i{border:0;background:radial-gradient(circle at 36% 30%,#8a817a,#3a3430 60%,#17120f);box-shadow:0 0 0 1px #0c0906}
.pside .pips i.on{background:radial-gradient(circle at 36% 30%,#d9f29a,#6fa82a 55%,#2f5410)}
.pside.ko .n{opacity:1;filter:grayscale(1) brightness(.7)}
.pside.ko .who .av{transform:rotate(90deg) scale(.8);filter:grayscale(1)}
.kobox{bottom:17%}
.kot{font:400 50px/1 var(--disp);letter-spacing:0;text-transform:none;background:none;color:#fff;-webkit-text-stroke:7px #0c0906;paint-order:stroke fill;text-shadow:0 0 18px #000;transform:none;white-space:nowrap}
.kogg{font:italic 500 21px/1 var(--body);color:#fff;-webkit-text-stroke:4px #0c0906;paint-order:stroke fill}
.ctl{background:linear-gradient(#ffffff1f,#0000 20% 80%,#0005),var(--img-mesa) 50%/cover;border-block:2px solid #0c0906;position:relative;z-index:1}
.tool{background:linear-gradient(#0000,#0002),var(--img-tela-a) 50%/200px;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1.5px #0c0906}
.tool small{font:600 11px/1 var(--body);letter-spacing:-.01em;color:#fff}
.tool.ok{background:linear-gradient(#0000,#0002),var(--img-tela-r) 50%/200px;color:#fff}
.tool.ok b{font:700 19px/1 var(--num);letter-spacing:-.02em}
.tool.ok small{color:#fff}
.led{background:none;border:0;box-shadow:none;min-width:86px;padding:0}
.led small{font:400 17px/1 var(--disp);letter-spacing:0;color:#f0dfb8}
.led b{font:700 27px/1 var(--num);letter-spacing:-.02em;color:#fff;text-shadow:1px 2px 0 #000}
.syncrow{background:#17100a;color:#f0e6cf;border-bottom:2px solid #000;font-size:15px}
.syncrow .dot{font:600 13px/1 var(--body);letter-spacing:0}
.syncrow .libro{font:600 13px/1 var(--body);letter-spacing:0;border:0;border-radius:3px;background:var(--img-tela-a) 50%/200px;color:#fff;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #0009,0 0 0 1px #000}

.vsbg{opacity:1;background:radial-gradient(circle at 50% 50%,#0000 20%,#000a),var(--img-mesa) center/cover}
.vst,.vsseed{font:400 20px/1.1 var(--disp);letter-spacing:0;text-transform:none;background:#17100ad9;border-radius:3px}
.vsd{box-sizing:border-box;width:min(54vw,24.5vh);aspect-ratio:63/88;align-items:stretch;gap:0;padding:3px 9px 9px;border:6px solid #0d0a08;border-radius:10px;background:linear-gradient(var(--mv,#0006),#0000 32%),var(--mt,var(--img-tela-a)) 50%/cover;box-shadow:inset 0 0 0 1px #ffffff59,3px 6px 14px #000b}
.vsd.l{rotate:-4deg}
.vsd.r{rotate:3deg}
.vsd::after{content:"";order:3;flex:1;border:8px solid #0000;border-image:var(--mj,var(--img-caja-a)) 24 fill/8px}
.vsd::before{content:"Summon Cubero";order:2;font:450 14px/20px var(--body);color:var(--mn,#fff);text-shadow:var(--ms,var(--som))}
.vsav{order:1;flex:none;width:auto;height:auto;aspect-ratio:340/274;border:2px solid;border-color:#0008 #0005 #ffffff80 #ffffff6b;box-shadow:none;background:#0d0a08;background-clip:padding-box;overflow:hidden}
.vsn{order:0;margin:0;font:400 30px/1.25 var(--disp);letter-spacing:0;text-transform:none;color:var(--mn,#fff);-webkit-text-stroke:0;text-shadow:var(--ms,1px 1px 0 #000,0 0 4px #000a);white-space:nowrap;overflow:hidden}
.vsmark span,.vsf,.wword,.wname{font-family:var(--disp);letter-spacing:0;text-transform:none;transform:none;color:#fff;-webkit-text-stroke:0}
.vsmark span{font-size:104px;line-height:.8;text-shadow:2px 2px 0 #000,4px 5px 0 #000,0 0 16px #000}
.vsf{font-size:46px;color:#ecc860;text-shadow:2px 2px 0 #000,0 0 10px #000}
.wx{background:var(--img-mesa) center/cover}
.wword{font-size:46px;color:#ecc860;text-shadow:2px 2px 0 #000,0 0 10px #000}
.wname{font-size:42px;text-shadow:2px 2px 0 #000,0 0 6px #000}
.wav{width:212px;height:auto;aspect-ratio:340/274;margin-top:26px;border:12px solid;border-image:var(--img-tela-m) 40/12px;box-shadow:0 0 0 2px #0c0906,inset 0 0 0 2px #0c0906,3px 8px 16px #000b;background:#0d0a08}
:is(.wcrown,.ticker svg,.prize svg){display:none}
.rays{background:repeating-conic-gradient(#ecc860 0 5deg,transparent 5deg 18deg);opacity:.16}
.wadmin,.wt{font:500 17px/1.3 var(--body);letter-spacing:0;text-transform:none;border-radius:3px}
.roll3d:not(.crit){background:radial-gradient(ellipse at 50% 60%,#0000 20%,#0009),var(--img-mesa) center/cover}
.rbar button,.rbar button:last-child{border:0;border-radius:3px;font:400 19px/1 var(--disp);letter-spacing:0;text-transform:none;background:var(--img-tela-a) 50%/300px;color:#fff;box-shadow:inset 1px 1px 0 #ffffff59,inset -1px -1px 0 #000a,0 0 0 1.5px #0c0906,0 3px 6px #000a}
.rbar button[aria-pressed=true],.rbar button[aria-pressed=true] small{background:var(--img-tela-r) 50%/300px!important;color:#fff!important}
.rbar button[aria-pressed=true] small{background:none!important}
.rhint,.roll3d .rres small{color:#d9cdb0}
.roll3d:not(.crit):not(.fail) .rres b{color:#fff;-webkit-text-stroke:0;text-shadow:2px 2px 0 #000,3px 3px 0 #000,0 0 8px #000}
.rres b,.dcount b,.mmp b{font-family:var(--disp);letter-spacing:0}

.mmt{font:400 19px/1 var(--disp);letter-spacing:0;text-transform:none}
.mmgo{font:400 19px/1.05 var(--disp);letter-spacing:0;text-transform:none;background:linear-gradient(#0000,#0002),var(--img-tela-r) 50%/300px;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffff80,inset -1px -1px 0 #000a,0 0 0 1.5px #0c0906;color:#fff;text-shadow:var(--som)}
.mmv i{font:400 18px/1 var(--disp)}
.match .vs{font:400 25px/1 var(--disp);-webkit-text-stroke:0;text-shadow:none}
.match .vs .sc{font:600 15px/1.1 var(--body)}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:-.01em}
.xa{font-size:16px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:600;font-size:13px;letter-spacing:0}
.p9t{font:400 21px/1 var(--disp);letter-spacing:0;color:var(--a2t,#ecc860)}
.prize{background:linear-gradient(#fff5,#fff5),var(--img-tela-m) 50%/cover;color:#17110b;border:0;border-radius:3px;box-shadow:inset 1px 1px 0 #ffffffb3,inset -1px -1px 0 #0008,0 0 0 2px #0c0906}
.prize .lbl{color:#17110b}
.rk .w{font:600 18px/1 var(--num)}
.campeones .ca .y{font:400 19px/1 var(--disp)}
:is(.neg,.mybal.neg,.err,.timer strong,.rk .w){color:#ff9c8f}
.toast{background:#17100a;color:#fff;border:0;border-radius:3px;box-shadow:inset 0 0 0 1px #ecc860,0 0 0 2px #000}
.toast.bad{background:#6e1420}
.pideav{border:0;border-radius:3px;box-shadow:var(--canto)}

.tabs{background:linear-gradient(#ffffff2e,#0000 12%,#0005),var(--img-tela-a) 50%/420px;border-top:2px solid #000}
.tabs a{font:400 18px/1 var(--disp);letter-spacing:0;text-transform:none;color:#eadfcb;text-shadow:var(--som);padding:5px 0 8px}
.tabs a :is(svg,img){width:32px;height:32px;margin:0 auto 3px;border-radius:50%;filter:grayscale(1) brightness(.72);box-shadow:-1px 2px 0 #000}
.tabs a.on{color:#fff}
.tabs a.on :is(svg,img){filter:none}

.app[data-mode=light]{--a1t:#7a131d;--a2t:#523708;--a3t:#0c4262;--okt:#1f5c22}
.app[data-mode=light] :is(.sec,.sel-t,.dwhen,.tour-c h3,.ready){color:#17110b;text-shadow:none}
.app[data-mode=light] .hint{color:var(--mute)}
.app .wx .hint,.app[data-mode=light] .wx .hint{color:#fff;text-shadow:1px 1px 0 #000}
.app[data-mode=light] .sec :is(small,.mute,a){color:#3d3323}
.app[data-mode=light] :is(.p9t,.hiscore .hr.top,.hiscore .hr.top *){color:var(--a2t);text-shadow:none}
.app[data-mode=light] .prize .lbl{color:#17110b}
.app[data-mode=light] .match .vs{color:var(--a1t)}
.app[data-mode=light] .org svg{fill:var(--a2)}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a,.mmt){color:var(--a3t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt);text-shadow:none}
.app[data-mode=light] .attract .marq{color:#fff;text-shadow:1px 1px 0 #000,0 0 5px #000}
@media (max-height:700px){
.pside{padding:6px 12px 13px;gap:2px}
.pside::before{inset:49px 8px 8px}
.pside .who{height:38px}
.pside .who .av{width:47px;height:38px}
.pside .who .nm{font-size:25px}
.pside .who .gm{width:32px;height:32px;min-height:32px;font-size:15px}
.pside .who .sale{min-height:30px;font-size:15px}
.pside .n{font-size:66px}
.pside.opp .n{font-size:50px}
.lb,.lrow .lb:last-child{width:46px;height:46px;font-size:28px}
.kot{font-size:40px}
}
@media (max-height:660px){
.pside.opp{padding:4px 12px 10px;gap:1px}
.pside.opp::before{inset:39px 8px 6px}
.pside.opp .who{height:30px}
.pside.opp .who .av{width:37px;height:30px}
.pside.opp .n{font-size:40px}
.pside.opp .lb{width:36px;height:36px;min-height:36px;font-size:22px}
.pside.opp .pb{height:30px;min-height:30px}
.pside.opp .pips{display:none}
}
@media (max-width:640px){.mesa8 .pl{padding:0 4px 4px;border-width:3px}.mesa8 .pl::after{display:none}.mesa8 .plhud{height:18px}.mesa8 .plnm,html:not(.zoomfit) .mesa8 .plnm{font-size:15px;text-align:center;width:100%}.mesa8 .plup{display:none}.mesa8 .pl[style*=tela-m] .plnm,html:not(.zoomfit) .mesa8 .pl[style*=tela-m] .plnm{color:#17110b;text-shadow:none}.mesa8 .plps{border-width:3px;font-size:13px}.mesa8 .pl.invita .plps{font-size:17px}.mesa8 .plok{font-size:14px;padding:2px 6px}}
.plq b{visibility:visible;font:400 15px/1.05 var(--disp);color:#fff;text-shadow:var(--som);animation:none}.pl.empty .plq{font-size:0}.pl.empty .plq b{padding:3px 6px;border-radius:3px;background:var(--img-tela-r) 50%/300px;box-shadow:inset 1px 1px 0 #ffffff80,inset -1px -1px 0 #000a,0 0 0 1.5px #0c0906}
`,
  secciones: {
    partida: { oscuro: {}, estilo: '.app{--escena:var(--img-montana);--lado:80% 20%}' },
    cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-loto);--lado:70% 60%}' },
  } };
