// Diablo II: la app con la interfaz del juego. En la partida la vida es la esfera roja, entre el ángel y el demonio de la barra: se vacía con el daño
// y se pone verde si te envenenan. Los marcos son los paneles de piedra, los botones los del menú y las casillas las del inventario.
// Piezas en temas/diablo (las arma tools/diablo.py) y avatares en js/avatares-d2.js, que además da a cada uno --d2 (su figura animada) y --rareza (el color del nombre).
// El juego es de noche: no tiene modo claro.
const consola = { consola: '#141210', consola_borde: '#8a7440', consola_arriba: '#24211d', consola_abajo: '#0a0908', consola_boton: '#24211d', consola_boton2: '#171513', consola_luz: '#e6d29a', consola_sombra: '#000000', tarjeta: '#171513', tarjeta2: '#24211d' };

export const DIABLO = { formato: 1, nombre: 'Diablo II', base: 'arcade', tamano_texto: 18, avatares: 'd2',
  fuentes: { titulos: 'Diablo Dos', texto: 'Diablo Texto' },
  textos: { ready: '¡Listo!', listo: '¿Listo?', pelea: '¡A la batalla!', ganador: 'Señor del Cubo', elegi_cubero: 'Elegí tu personaje', press_start: 'Entrar', insert_coin: 'Falta', jugador_listo: 'En el campamento', nuevo_retador: 'Se sumó al juego', hi_score: 'Escalera', proponer: 'Crear juego', ko: '¡Has muerto!', lleno: 'Juego lleno' },
  imagenes: { estatuas: 'temas/diablo/estatuas.webp', esfera: 'temas/diablo/esfera.webp', 'esfera-veneno': 'temas/diablo/esfera-veneno.webp', casilla: 'temas/diablo/casilla.png', placa: 'temas/diablo/placa.png', boton: 'temas/diablo/boton.png', 'boton-no': 'temas/diablo/boton-no.png', marco: 'temas/diablo/marco.png',
    piedra: 'temas/diablo/piedra.webp', 'piedra-clara': 'temas/diablo/piedra-clara.webp', campamento: 'temas/diablo/campamento.webp', puerta: 'temas/diablo/puerta.webp', fogon: 'temas/diablo/fogon.webp', logo: 'temas/diablo/logo.webp', veneno: 'temas/diablo/veneno.png', antidoto: 'temas/diablo/antidoto.png',
    tomo: 'temas/diablo/tomo.png', espada: 'temas/diablo/espada.png', cubo: 'temas/diablo/cubo.png' },
  iconos: { cal: 'img:tomo', sword: 'img:espada', cube: 'img:cubo' },
  oscuro: { fondo: '#0b0a09', panel: '#171513', texto: '#ece4d4', apagado: '#b8ab90', acento: '#9c1610', destacado: '#d8c07c', info: '#9a9aff', linea: '#6e5c34', ok: '#22e022', dorado: '#d8c07c', rojo: '#9c1610', celeste: '#9a9aff', ...consola },
  claro: null,
  estilo: `
@font-face{font-family:"Diablo Dos";src:url(temas/diablo/diablo.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Diablo Texto";font-weight:400;src:url(temas/diablo/alegreya-sans-400.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Diablo Texto";font-weight:700;src:url(temas/diablo/alegreya-sans-700.woff2) format("woff2");font-display:swap}
.app{--dsz:1;--r:0;--bw:1px;--num:"Diablo Dos",serif;--oro:#d8c07c;--hueco:#0c0b0a;--e:1.2;--a1t:#ff7a66;--a2t:#d8c07c;--a3t:#9a9aff;--okt:#22e022;--escena:var(--img-campamento);--lado:16%;
  --casilla:var(--img-casilla) 5 4 8 8 fill/5px 4px 8px 8px;--casilla2:var(--img-casilla) 5 4 8 8/5px 4px 8px 8px;--placa:var(--img-placa) 3 3 6 5 fill/3px 3px 6px 5px;--boton:var(--img-boton) 0 26 fill/0 30px;
  background:linear-gradient(#0b0a09b3,#0b0a09b3),var(--img-piedra)}
.app[data-mode=light]{--a1t:#ff7a66;--a2t:#d8c07c;--a3t:#9a9aff;--okt:#22e022}
.app::after{background:none}

.bar{background:#0b0a09;border-bottom:0;box-shadow:0 1px 0 #000,0 2px 0 #8a7440,0 3px 0 #000,0 6px 14px #000a}
.bar .sky.city{background-image:linear-gradient(#0b0a0966,#0b0a0926 45%,#0b0a09b3),var(--escena)!important;background-size:auto,cover;background-position:0 0,var(--lado) 40%}
.bar h2,.bar .bart h2.fit{font:400 26px/1.15 var(--disp);letter-spacing:.01em;text-transform:none;color:var(--oro);background:none;box-shadow:none;border:0;padding:0;-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 10px #000,0 0 4px #000}
.bar .bart h2.fit{font-size:clamp(15px,calc((var(--w) - 8px) / (var(--n) * .66)),30px);max-height:none}
.barsub small{background:none;border:0;color:#ece4d4;text-shadow:0 1px 0 #000,0 0 6px #000;font:700 16px/1.2 var(--body);letter-spacing:0;text-transform:none}
.barico a{border:solid #0000;border-width:5px 4px 6px 6px;border-image:var(--casilla);border-radius:0;background:none;color:var(--oro);box-shadow:none;padding:0}
.barico a.on{color:#fff}
.ticker{background:#0b0a09d9;border:1px solid #6e5c34;border-radius:0;box-shadow:inset 0 0 0 1px #000;color:var(--ink)}
.ticker :is(b,span){color:var(--ink);text-shadow:none}
@media (max-width:480px){.tk-ad em{display:none}}
.ticker small{font:400 13px/1 var(--disp);letter-spacing:0;color:var(--oro);background:none}
:is(.wcrown,.prize svg){display:none}

:is(.card,.daycard,.deckbox,.hero,.total,.hiscore,.htab,.p9,.prize,.pideav,.mymatch){background:var(--img-piedra);border:14px solid #0000;border-image:var(--img-marco) 18/20px;border-radius:0;box-shadow:0 0 0 1px #000,0 3px 10px #000b;padding:4px 5px;image-rendering:pixelated}
:is(.match,.timer,.hrow,.xf,.dlines,.mybal,.tr){background:#0f0e0dcc;border:1px solid #6e5c34;border-radius:0;box-shadow:0 0 0 1px #000,inset 2px 0 0 #3d3a36,inset 0 -2px 0 #2d2b28}
.sec,.sel-t,.dwhen,.tour-c h3{font:400 21px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--oro);-webkit-text-stroke:0;text-shadow:0 1px 0 #000}
.sel-t{font-size:24px;margin-bottom:12px}
.sec :is(small,.mute,a){font:400 17px/1.15 var(--body);letter-spacing:0;color:var(--mute);text-shadow:none}
.lbl{font:700 17px/1.2 var(--body);letter-spacing:0;text-transform:none;color:var(--a3t)}
.bar .barsub :is(.chip,button,select){font:400 15px/1 var(--disp);letter-spacing:0;text-transform:none}
.bar .barsub button,.crown{background:#0f0e0d;color:var(--oro);border:1px solid #8a7440;border-radius:0;box-shadow:0 0 0 1px #000}
.crown{font:400 14px/1 var(--disp);letter-spacing:0;text-transform:none}
.btn{font:400 19px/1.1 var(--disp);letter-spacing:0;text-transform:none;min-height:48px;color:#0b0805;background:#8f8b84;border:solid #0000;border-width:0 30px;border-image:var(--boton);border-radius:0;box-shadow:0 0 0 1px #000,0 2px 6px #000a;text-shadow:0 1px 0 #ffffff40;padding:4px 2px;image-rendering:pixelated}
.ddjugar .btn{font-size:min(4.7vw,19px)}
.btn:active{transform:translateY(1px);filter:brightness(.8)}
.btn:disabled{opacity:1}
.btn:disabled:not(.small,.ghost){border-image-source:var(--img-boton-no);color:#c9bea6;text-shadow:0 1px 0 #000}
.btn:is(.small,.ghost):disabled{color:#9c9078}
.btn:is(.small,.ghost){color:var(--oro);background:#0f0e0d;border-width:3px 3px 6px 5px;border-image:var(--placa);text-shadow:0 1px 0 #000;padding:5px 11px 3px}
.btn.small{font-size:16px;min-height:40px}
:is(.seg2,.seg3) button,.chips button{border:solid #0000;border-width:3px 3px 6px 5px;border-image:var(--placa);border-radius:0;background:#0f0e0d;color:var(--ink);box-shadow:none;image-rendering:pixelated}
:is(.seg2,.seg3){gap:6px}
:is(.seg2,.seg3) button{font:400 17px/1.15 var(--disp);letter-spacing:0;text-transform:none}
.seg3 button{padding-inline:2px;font-size:15px!important}
:is(.seg2,.seg3) button small{font:400 16px/1.1 var(--body);letter-spacing:0;color:var(--mute)}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:#6d0f0a!important;color:#fff!important;border:1px solid #d8c07c;border-image:none;box-shadow:0 0 0 1px #000,inset 0 0 12px #000a}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff!important;opacity:1}
.hud{background:#0f0e0d;color:var(--oro);font:400 15px/1 var(--disp);letter-spacing:0;text-transform:none}
.trait button{border:solid #0000;border-width:5px 4px 6px 6px;border-image:var(--casilla);border-radius:0;background:none;color:var(--oro);box-shadow:none;image-rendering:pixelated}
.trait :is(.tl,.tv){font-size:18px}

.plgrid,html:not(.zoomfit) .plgrid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:9px}
.pl{position:relative;gap:0;padding:0 0 6px;border:1px solid #6e5c34;border-radius:0;background:var(--img-piedra);box-shadow:0 0 0 1px #000,0 2px 6px #000b;overflow:visible}
.plhud{display:block;height:auto;min-height:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;order:2}
.plnm,html:not(.zoomfit) .plnm{display:block;min-width:0;padding:5px 3px 0;font:400 17px/1.15 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:var(--rareza,var(--oro));text-shadow:0 1px 0 #000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.plup,html:not(.zoomfit) .plup{position:absolute;left:9px;top:6px;z-index:2;padding:0;border:0;background:none;color:#d8c07c;font:400 13px/1 var(--num);letter-spacing:0;box-shadow:none;text-shadow:0 1px 0 #000,0 0 3px #000}
.plup small{display:none}
.plst,html:not(.zoomfit) .plst{position:absolute;right:7px;top:5px;z-index:2;font:700 15px/1 var(--body);color:#ece4d4;text-shadow:0 1px 0 #000,0 0 3px #000}
.plp{order:1;flex:none;aspect-ratio:.88;margin:0;border:solid #0000;border-width:5px 4px 7px 7px;border-image:var(--casilla2);outline:0;border-radius:0;overflow:hidden;background:#0b0a09;box-shadow:none;image-rendering:pixelated}
.plp::after{background:none}
.plspr,.pl .plspr{inset:0;width:auto;height:auto;background:radial-gradient(ellipse 70% 34% at 50% 100%,#6d240a,#2a0d0580 60%,#0000)}
.pl .plspr .avtn{object-fit:contain;object-position:50% 100%;filter:brightness(1.3)}
.pl .plspr .plimg{inset:0;width:100%;height:100%;object-position:50% 25%}
.plps,html:not(.zoomfit) .plps{order:3;min-height:0;padding:0 3px;font:400 16px/1.05 var(--body);letter-spacing:0;word-spacing:0;text-align:center;color:var(--mute)!important;text-shadow:none;animation:none}
.plgrid .plps:empty{display:none}
.pl.empty .plp{filter:none;background:#0b0a09}
.pl.empty .plp::before{content:"";position:absolute;inset:18% 26%;background:var(--img-tomo) 50%/contain no-repeat;opacity:.45;image-rendering:pixelated}
.pl.empty :is(.plnm,.plq){visibility:hidden}
.pl.empty .plps{position:absolute;left:0;right:0;bottom:6px;font:400 16px/1.2 var(--disp);color:var(--oro)!important}
.pl:is(.sel,[aria-pressed=true]){border-color:#fff2c0;box-shadow:0 0 0 1px #000,0 0 0 3px #b3870f,0 0 18px #ff7a1a99}
.pl.sel .plp,.plgrid .pl.listo .plp{border:solid #0000;border-width:5px 4px 7px 7px;border-image:var(--casilla2);box-shadow:none;animation:none}
.plgrid .pl.invita .plp{animation:none}
.plok{top:auto;left:0;right:0;bottom:0;font:400 15px/1 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:#22e022;background:#000c;border:0;padding:4px 0 3px;transform:none;box-shadow:none;animation:none}
.imready{font:400 20px/1.3 var(--disp);letter-spacing:0;text-transform:none}
.plbig{width:176px}
.plbig .plnm{font-size:23px}
.plbig .plup{display:none}
.plbig .plps{font-size:18px}
.avprev .plps{visibility:hidden}
.avprev .pl{padding-bottom:0}
:is(.av.big,.avimgs .fo button,.avimgs .fadd){border:1px solid #8a7440;border-radius:0;box-shadow:0 0 0 1px #000}
.avimgs .fadd{background:#0f0e0d;color:var(--oro)}
.avimgs .on button{border-color:#fff2c0;box-shadow:0 0 0 3px #b3870f}
.av:has(>.avsf){border:1px solid #8a7440;background:#000;border-radius:0}

.start.attract{display:flex;flex-direction:column;align-items:center;gap:0;flex:none;padding:0 0 12px;border:14px solid #0000;border-image:var(--img-marco) 18/20px;border-radius:0;background:linear-gradient(#0000 55%,#000000b3),var(--img-fogon) 50% 100%/cover no-repeat border-box #050303;box-shadow:0 0 0 1px #000,0 3px 10px #000b}
.start.attract::before{content:"";order:0;width:min(330px,100%);aspect-ratio:2.35;margin:0 0 4px;background:var(--img-logo) 50%/contain no-repeat}
.attract .marq{order:1;font:400 19px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--oro);background:none;border:0;padding:0;text-shadow:0 1px 0 #000,0 0 8px #000}
.attract .marq i,.start.attract .ready,.attract .credit{display:none}
.attract .cta{order:3;width:auto;min-width:230px;margin:74px 0 0;white-space:nowrap;font:400 20px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:#0b0805;background:#8f8b84;border:solid #0000;border-width:0 30px;border-image:var(--boton);border-radius:0;box-shadow:0 0 0 1px #000,0 2px 10px #000;text-shadow:0 1px 0 #ffffff40}
.ready{font:400 24px/1.2 var(--disp);letter-spacing:0;text-transform:none;transform:none;color:var(--oro);-webkit-text-stroke:0;text-shadow:0 1px 0 #000}
.hiscore p{font:400 18px/1.3 var(--body)}
.hiscore .hr:not(.top),.hiscore .hr:not(.top) *{color:var(--ink)}
:is(.hiscore,.htab) .hh{font:400 18px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--oro)}
.hiscore .hh a{font:400 17px/1 var(--body)}

.pside,.pside.opp,.pside.top{color:var(--ink);--mute:#c9bea6;padding:8px 12px;gap:4px;justify-content:center;background:radial-gradient(ellipse 58% 60% at 50% 62%,#4a0f05b3,#0000 72%),linear-gradient(#0006,#0000 30% 70%,#0008),var(--img-piedra)}
.pside:has(.pips i.on){background:radial-gradient(ellipse 58% 60% at 50% 62%,#0c3d08b3,#0000 72%),linear-gradient(#0006,#0000 30% 70%,#0008),var(--img-piedra)}
.pside.opp{--e:.94;padding-block:4px;gap:2px}
.pside.opp .hp{margin-bottom:calc(-139*var(--k) - 2px)}
.pside:has(.clk){--e:.9}
.pside.opp:has(.clk){--e:.72}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:50px;height:50px}
.pside .tag{display:none}
.pside:not(:has(.clk)) .who{margin-bottom:-8px}
.pside.opp:not(:has(.clk)) .who{margin-bottom:-14px}
.pside .who{position:relative;z-index:2;width:100%;max-width:none;gap:8px;color:var(--ink);flex:none}
.pside .who .av,.pside .who .av:has(>.avsf){flex:none;width:58px;height:58px;box-sizing:border-box;padding:0;border:solid #0000;border-width:5px 4px 7px 7px;border-image:var(--casilla);background:none;box-shadow:none;image-rendering:pixelated;overflow:hidden}
.pside .who .av>*{width:100%;height:100%;object-fit:cover}
.pside .who .nm{flex:1 1 0;text-align:left;font:400 25px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:var(--rareza,var(--oro));-webkit-text-stroke:0;text-shadow:0 1px 0 #000,0 0 6px #000}
.pside .who :is(.gm,.sale){min-height:36px;padding:3px 8px 1px;border:solid #0000;border-width:3px 3px 6px 5px;border-image:var(--placa);border-radius:0;background:#0f0e0d;color:var(--oro);font:400 16px/1 var(--num);letter-spacing:0;image-rendering:pixelated}
.pside .who .sale{font-size:14px;color:var(--ink)}
.pside .who .sale[aria-pressed=true]{background:#6d0f0a;border:1px solid #d8c07c;border-image:none;color:#fff}
.pside .hp{--k:calc(1px*var(--e));display:block;position:relative;left:calc(13.5*var(--k));align-self:center;flex:none;box-sizing:border-box;width:calc(319*var(--k));height:calc(139*var(--k));margin:0 0 calc(-139*var(--k) - 4px);padding:0;border:0;background:var(--img-estatuas) 0 0/100% 100% no-repeat;transform:none;overflow:visible}
.pside .hp::before,.pside .hp i{content:"";position:absolute;left:calc(94*var(--k));top:calc(20*var(--k));width:calc(104*var(--k))!important;height:calc(104*var(--k));border-radius:50%}
.pside .hp::before{background:radial-gradient(circle at 60% 40%,#3b3430,#14100e 55%,#050404);box-shadow:0 0 0 1px #000}
.pside .hp i{background:var(--img-esfera) 50%/100% 100%;clip-path:inset(calc(100% - var(--v)) -9px -9px);transition:clip-path .55s cubic-bezier(.3,0,.2,1)}
.pside .hp.poca i{animation:d2late .7s ease-in-out infinite alternate}
@keyframes d2late{to{filter:brightness(1.7)}}
.pside:has(.pips i.on) .hp i{background-image:var(--img-esfera-veneno)}
.lrow{position:relative;z-index:1;flex:none;height:calc(139px*var(--e));grid-template-columns:60px 1fr 60px;align-items:end}
.pside .n,.pside.opp .n{align-self:start;margin-top:calc(72px*var(--e) - .46em);font:400 max(34px,calc(56px*var(--e)))/1 var(--num);letter-spacing:-.02em;color:#fff;-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 10px #000,0 0 3px #000}
.pside .n .delta{font:400 24px/1 var(--num);color:#ff8a70;-webkit-text-stroke:0;text-shadow:0 1px 0 #000,0 0 5px #000}
.pside .n .delta.up{color:#22e022}
.lb,.lrow .lb:last-child,.pside.opp .lb{width:60px;height:60px;padding:0;border:solid #0000;border-width:6px 5px 9px 9px;border-image:var(--img-casilla) 5 4 8 8 fill/6px 5px 9px 9px;border-radius:0;background:none;color:var(--oro);font:700 40px/.8 var(--body);box-shadow:0 0 0 1px #000,0 2px 6px #000;text-shadow:0 1px 0 #000;image-rendering:pixelated}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:52px;height:52px}
.lb:active{transform:none;filter:brightness(1.7)}
.pside .vidas{align-self:center;font:400 17px/1.1 var(--body);color:var(--mute)}
.pside .vidas b{color:#fff}
.pb{border:solid #0000;border-width:5px 4px 7px 7px;border-image:var(--casilla);border-radius:0;background:none;color:var(--oro);font:700 27px/.8 var(--body);image-rendering:pixelated}
.pside .pz .pl{display:block;padding:0;border:0;background:none;box-shadow:none;font:700 17px/1.1 var(--body);color:var(--mute)}
.pside:has(.pips i.on) .pz .pl{color:#22e022}
.pside .pips{gap:2px}
.pside .pips i{width:18px;height:22px;box-sizing:border-box;border:1px solid #4b4028;border-radius:0;background:#0b0a09;image-rendering:pixelated}
.pside .pips i.on{background:var(--img-veneno) 50%/auto 18px no-repeat #0b0a09;border-color:#22a022}
.pside .clk,.pside.top .clk{position:relative;z-index:1;flex-direction:row;justify-content:space-between;gap:8px;width:100%;min-width:0;padding:3px 10px 1px;border:solid #0000;border-width:3px 3px 6px 5px;border-image:var(--placa);background:#0f0e0d;color:var(--ink)}
.pside .clk span{font:400 21px/1.1 var(--num)}
.pside .clk small{font:400 16px/1 var(--body);text-align:right;color:var(--mute)}
.pside .clk.act{background:#6d0f0a;border:1px solid #d8c07c;border-image:none;color:#fff}
.pside .clk.act small{color:#fff}
.pside .clk.out{background:#9c1610;border:1px solid #000;border-image:none;color:#fff}
.pside.ko .hp{filter:grayscale(.6) brightness(.55)}
.pside.ko .n{opacity:1;color:#ff8a70}
.kobox{bottom:12%;background:#000000d9;border:14px solid #0000;border-image:var(--img-marco) 18/20px;padding:4px 8px}
.kobox .kot{font:400 31px/1.1 var(--disp);letter-spacing:0;text-transform:none;background:none;color:#ff5a45;-webkit-text-stroke:0;text-shadow:0 2px 0 #000;transform:none;padding:0}
.kogg{font:400 18px/1 var(--body);color:var(--mute);-webkit-text-stroke:0}
.ctl{background:var(--img-piedra-clara);border-block:1px solid #000;box-shadow:inset 0 1px 0 #b39a56,inset 0 -1px 0 #b39a56,0 0 12px #000;padding-block:9px;gap:7px;position:relative;z-index:2}
.tool{border:solid #0000;border-width:5px 4px 7px 7px;border-image:var(--casilla);border-radius:0;background:none;color:var(--oro);box-shadow:0 0 0 1px #000;image-rendering:pixelated}
.tool small{font:700 11px/1 var(--body);letter-spacing:-.03em;color:var(--ink)}
.tool.ok{background:#6d0f0a;border:1px solid #d8c07c;border-image:none;color:#fff;box-shadow:0 0 0 1px #000,inset 0 0 14px #0009}
.tool.ok b{font:400 20px/1 var(--num)}
.tool.ok small{color:#fff}
.led{background:#0b0a09;border:1px solid #6e5c34;box-shadow:0 0 0 1px #000,inset 0 0 8px #000;min-width:84px;padding:5px 6px}
.led small{font:700 13px/1 var(--body);letter-spacing:0;color:var(--mute)}
.led b{font:400 21px/1 var(--num);letter-spacing:0;color:var(--oro);text-shadow:none}
.syncrow{background:#0b0a09;color:var(--ink);border-bottom:1px solid #6e5c34;font-size:16px}
.syncrow .dot{font:700 14px/1 var(--body);letter-spacing:0;color:var(--okt)}
.syncrow .dot.off{color:var(--a1t)}
.syncrow .ev{color:var(--ink)}
.syncrow .libro{font:700 14px/1 var(--body);letter-spacing:0;border:1px solid #6e5c34;border-radius:0;background:#171513;color:var(--oro)}

.vsx{padding:14px 12px 20px;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto auto auto;row-gap:8px;background:#050303}
.vsbg{opacity:1;background:linear-gradient(#0000 40%,#0008),var(--img-fogon) 50% 100%/auto 100% #050303}
.vst,.vsseed{grid-column:1/3;font:400 18px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:none;color:var(--oro);text-shadow:0 1px 0 #000,0 0 8px #000}
.vsd{grid-row:2;align-self:end;justify-self:stretch!important;width:100%;gap:6px}
.vsd.l{grid-column:1}
.vsd.r{grid-column:2}
.vsav{width:136%;margin-inline:-18%;height:min(46vh,350px);border:0;box-shadow:none;background:var(--d2) 50% 100%/contain no-repeat;filter:brightness(1.25);image-rendering:pixelated}
.vsd.r .vsav{transform:scaleX(-1)}
.vsav .av:has(.avsf){visibility:hidden}
.vsav .av:not(:has(.avsf)){width:140px;height:140px;margin:0 auto;position:relative;top:calc(100% - 150px);border:1px solid #d8c07c}
.vsd.r .vsav .av:not(:has(.avsf)){transform:scaleX(-1)}
.vsd:has(.av>img:not(.avsf)) .vsav{background:none}
.vsn{margin:0;font:400 27px/1.1 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:var(--rareza,var(--oro));-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 8px #000}
.vsmark{grid-row:3;grid-column:1/3}
.vsmark span{font:400 34px/1 var(--disp);color:#ece4d4;-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 12px #ff5a1a;transform:none}
.vsf{grid-row:4;grid-column:1/3;font:400 42px/1.1 var(--disp);letter-spacing:0;color:#ff5a45;-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 16px #ff3a00a0;transform:none}
.vsseed{grid-row:5}
.wx{background:#050303}
.rays{inset:0;width:auto;height:auto;margin:0;opacity:1;animation:none;background:linear-gradient(#0000 40%,#000a),var(--img-fogon) 50% 100%/auto 100%}
.wt,.wadmin{font:400 18px/1.3 var(--body);letter-spacing:0;text-transform:none;border:1px solid #6e5c34;border-radius:0;background:#0b0a09;color:var(--ink);box-shadow:0 0 0 1px #000}
.wav{width:210px;height:230px;margin-top:18px;box-sizing:border-box;border:solid #0000;border-width:7px 6px 11px 11px;border-image:var(--img-casilla) 5 4 8 8/7px 6px 11px 11px;box-shadow:0 0 0 1px #000,0 0 40px #ff7a1a80;background:radial-gradient(ellipse 70% 34% at 50% 100%,#6d240a,#2a0d0580 60%,#0000) #0b0a09;image-rendering:pixelated}
.wav .av,.wav .av:has(>.avsf){border:0;background:none}
.wav .avsf{content:var(--d2);width:100%;height:100%;object-fit:contain;object-position:50% 100%;image-rendering:pixelated;filter:brightness(1.3)}
.wname,.wword{font-family:var(--disp);letter-spacing:0;text-transform:none;transform:none;-webkit-text-stroke:0;text-shadow:0 2px 0 #000,0 0 10px #000}
.wname{font-size:42px;margin-top:12px;color:#d8c07c}
.wword{font-size:30px;color:#ece4d4}
.wx .hint{color:var(--mute)}
.roll3d:not(.crit){background:var(--img-piedra)}
.roll3d:not(.crit)::before{opacity:.35}
.rbar button,.rbar button:last-child{border:solid #0000;border-width:3px 3px 6px 5px;border-image:var(--placa);border-radius:0;background:#0f0e0d;color:var(--oro)}
.rbar button[aria-pressed=true]{background:#6d0f0a!important;color:#fff!important;border:1px solid #d8c07c;border-image:none}
.rbar button[aria-pressed=true] small{color:#fff!important}
.rhint,.roll3d .rres small{color:#c9bea6}
.rres b,.dcount b,.mmp b{font-family:var(--num);letter-spacing:0}
.roll3d:not(.crit):not(.fail) .rres b{font-size:72px;color:#d8c07c;-webkit-text-stroke:0;text-shadow:0 3px 0 #000,0 0 18px #ff5a1a80}

.mmt{font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none}
.mmgo{font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:#0b0805;background:#8f8b84;border:solid #0000;border-width:0 30px;border-image:var(--boton);border-radius:0;box-shadow:0 0 0 1px #000;text-shadow:0 1px 0 #ffffff40}
.mmv i{font:400 17px/1 var(--disp)}
.match .vs{font:400 19px/1.1 var(--disp);color:var(--oro);-webkit-text-stroke:0;text-shadow:none}
.match .vs .sc{font:700 16px/1.1 var(--body)}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:0}
.xa{font-size:16px}
.timer strong{font-size:25px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:700;font-size:15px;letter-spacing:0}
.p9t{text-shadow:none;font:400 18px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--oro)}
.prize{color:var(--ink)}
.prize .lbl{color:var(--oro)}
.rk .w{font:400 20px/1 var(--num);color:var(--oro)}
.campeones .ca .y{font:400 16px/1 var(--num)}
.toast{background:#0b0a09f2;color:var(--ink);border:1px solid #8a7440;border-radius:0;box-shadow:0 0 0 1px #000,0 4px 16px #000}
.toast.bad{background:#6d0f0a;color:#fff}

.tabs{background:var(--img-piedra-clara);border-top:1px solid #000;box-shadow:inset 0 1px 0 #b39a56,0 -4px 14px #000a}
.tabs a{font:400 14px/1 var(--disp);letter-spacing:0;text-transform:none;color:#d6cbb4;text-shadow:0 1px 0 #000,0 0 4px #000;padding:9px 0 7px}
.tabs a :is(svg,img){width:34px;height:34px;object-fit:contain;margin:0 auto 4px;filter:saturate(.7)}
.tabs a.on{color:var(--oro);background:radial-gradient(ellipse 60% 70% at 50% 45%,#8a2a0899,#0000 75%)}
.tabs a.on :is(svg,img){filter:brightness(1.5)}

@media (max-height:820px){
.app{--e:1}
.pside.opp{--e:.76}
.pside:has(.clk){--e:.74}
.pside.opp:has(.clk){--e:.52}
.life2:has(.extra) .pside{--e:.8}
.life2:has(.extra) .pside.opp{--e:.6}
.pside,.pside.top{padding:5px 10px;gap:2px}
.pside.opp{padding:3px 10px;gap:1px}
.pside .hp{margin-bottom:calc(-139*var(--k) - 2px)}
.pside.opp .hp{margin-bottom:calc(-139*var(--k) - 1px)}
.pside .who .av,.pside .who .av:has(>.avsf){width:46px;height:46px}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:42px;height:42px}
.pside .who .nm{font-size:21px}
.pside .who :is(.gm,.sale){min-height:32px}
.pside.opp:not(:has(.clk)) .who{margin-bottom:-16px}
.lb,.lrow .lb:last-child,.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:50px;height:50px;font-size:34px}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:46px;height:46px}
.ctl{padding-block:6px}
.pside .vidas{font-size:16px}
.pside .pips i{width:16px;height:18px}
.pside .pips i.on{background-size:auto 15px}
}
@media (max-height:700px){.app{--e:.84}.pside.opp{--e:.68}.pside:has(.clk){--e:.6}.pside.opp:has(.clk){--e:.5}.life2:has(.extra) .pside{--e:.66}.life2:has(.extra) .pside.opp{--e:.5}.pside.opp:has(.clk) .who .av.av{width:36px;height:36px}.pside.opp:has(.clk) .lrow .lb.lb{width:44px;height:44px}.pside .clk.clk span{font-size:18px}.pside .pb{min-height:36px;height:36px}.pside .vidas{font-size:15px;line-height:1}.attract .cta{margin-top:40px}}
@media (max-height:655px){.pside:has(.clk){--e:.56}.pside.opp:has(.clk){--e:.44;padding-block:1px;gap:0}.pside.opp:has(.clk) .hp{margin-bottom:calc(-139*var(--k))}.pside.opp:has(.clk) .n{font-size:30px}}
@media (max-width:380px){.ctl{gap:5px;padding-inline:7px}.led{min-width:66px}.led b{font-size:17px}}
@media (min-width:700px){.pside,.pside.opp,.pside.top{padding-inline:calc(50% - 250px)}.vsx{padding-inline:calc(50% - 330px)}}
@media (max-width:640px){.mesa8 .plnm,html:not(.zoomfit) .mesa8 .plnm{font-size:15.5px;padding-inline:0}}
.plq b{visibility:visible;background:none;padding:0;font:400 15px/1.05 var(--disp);color:var(--oro);text-shadow:0 0 3px #000,0 0 3px #000,0 0 6px #000;animation:none}
`,
  secciones: {
    partida: { oscuro: {}, estilo: '.app{--escena:var(--img-puerta);--lado:26%}' },
    cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-campamento);--lado:96%}' },
  } };
