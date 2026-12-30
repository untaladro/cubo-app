// Caballeros del Zodíaco: en la partida la vida es el reloj de fuego del Santuario. Tiene doce llamas, una por casa: con el daño se van apagando desde Aries,
// y se ponen rojas si te envenenan. El veneno son las rosas de Afrodita: blancas que se tiñen. Cada uno pelea delante de su casa, con el color de su cosmo.
// Piezas en temas/zodiaco (las arma tools/zodiaco.py) y avatares en js/avatares-cz.js, que además da a cada uno --cz (de cuerpo entero), --casa y --cosmo.
const consola = { consola: '#0a1030', consola_borde: '#d79a1c', consola_arriba: '#1b2766', consola_abajo: '#060a22', consola_boton: '#1b2766', consola_boton2: '#111a4a', consola_luz: '#ffe27a', consola_sombra: '#04061a', tarjeta: '#111a4a', tarjeta2: '#1b2766' };
const P = 'temas/zodiaco/', img = (...n) => Object.fromEntries(n.map(x => [x.split('.')[0], P + x]));

export const ZODIACO = { formato: 1, nombre: 'Caballeros del Zodíaco', base: 'arcade', tamano_texto: 18, avatares: 'cz',
  fuentes: { titulos: 'Santuario', texto: 'Santuario Texto' },
  textos: { ready: '¡Listo!', listo: '¿Listo?', pelea: '¡Arde, cosmo!', ganador: 'Elegido de Atenea', elegi_cubero: 'Elegí tu caballero', press_start: 'Entrar', insert_coin: 'Falta', jugador_listo: 'Cosmo encendido', nuevo_retador: 'Nuevo caballero', hi_score: 'Torneo Galáctico', proponer: 'Convocar cubo', ko: 'Cosmo apagado', lleno: 'Santuario lleno' },
  imagenes: img('reloj.webp', 'llamas.webp', 'llamas-veneno.webp', 'rosa.webp', 'rosa-roja.webp', 'marco.png', 'greca.png', 'noche.png', 'marmol.webp', 'portada.webp', 'santuario.webp', 'estatua.webp', 'cajas.webp', 'caja.webp', 'icono-reloj.webp', 'icono-baculo.webp', 'icono-caja.webp'),
  iconos: { cal: 'img:icono-reloj', sword: 'img:icono-baculo', cube: 'img:icono-caja' },
  oscuro: { fondo: '#080c28', panel: '#121b4e', texto: '#f6f2ff', apagado: '#b6c1ea', acento: '#c4161c', destacado: '#ffd23f', info: '#74d4ff', linea: '#46589e', ok: '#5ae68e', dorado: '#ffd23f', rojo: '#c4161c', celeste: '#74d4ff', ...consola },
  claro: { fondo: '#ece2d8', panel: '#fbf5ec', texto: '#17143a', apagado: '#4d4668', acento: '#b01218', destacado: '#ffcb2e', info: '#114a96', linea: '#a8894a', dorado: '#ffcb2e', rojo: '#b01218', celeste: '#114a96', ...consola },
  estilo: `
@font-face{font-family:"Santuario";font-weight:400 900;src:url(temas/zodiaco/santuario.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Santuario Texto";font-weight:400;src:url(temas/zodiaco/santuario-texto-400.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Santuario Texto";font-weight:700;src:url(temas/zodiaco/santuario-texto-700.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Santuario Texto";font-weight:400;src:url(temas/zodiaco/santuario-texto-700.woff2) format("woff2");unicode-range:U+B0;font-display:swap} /* el ° de la fina es muy ancho */
.app{--dsz:1;--r:0;--bw:1px;--num:"Santuario",serif;--oro:#ffd23f;--noche:#0a1030;--filo:#d79a1c;--e:1.2;--a1t:#ff8f86;--a2t:#ffd23f;--a3t:#74d4ff;--okt:#5ae68e;--escena:var(--img-santuario);--lado:50%;
  --tarjeta:linear-gradient(#18235f,#0e1540);--fila:#0a1030d9;--brillo:linear-gradient(#fff2a6,#ffd62e 44%,#ffb51a 48%,#f38a12);--azul:linear-gradient(#0c3f8c,#1660b4);
  background:var(--img-noche) 0 0/256px}
.app[data-mode=light]{--tarjeta:linear-gradient(#fffdf8,#f6ecdf);--fila:#fffaf2;--a1t:#a10f16;--a2t:#7a4d00;--a3t:#114a96;--okt:#1c6030;background:var(--img-marmol) 0 0/256px}
.app::after{background:none}
/* lo que va siempre de noche, también en el modo claro */
.app[data-mode=light] :is(.bar,.tabs,.start,.pside,.ctl,.syncrow,.vsx,.wx,.pl,.kobox,.toast,.hud,.crown,.roll3d,.rbar){--ink:#f6f2ff;--mute:#b6c1ea;--a1t:#ff8f86;--a2t:#ffd23f;--a3:#74d4ff;--a3t:#74d4ff;--okt:#5ae68e;--panel:#121b4e;--line:#46589e}

.bar{background:#0a1030;border-bottom:0;box-shadow:0 0 0 1px #04061a,0 5px 14px #0009;padding-bottom:14px}
.bar::after{content:"";position:absolute!important;left:0;right:0;bottom:0;height:12px;background:var(--img-greca) 0 0/24px 12px repeat-x #0a1030}
.bar .sky.city{background-image:linear-gradient(#060a2480,#060a2459 30%,#060a24a8 58%,#060a24c2),var(--escena)!important;background-size:auto,cover;background-position:0 0,var(--lado) 34%}
.bar h2,.bar .bart h2.fit{font:900 25px/1.15 var(--disp);letter-spacing:.01em;text-transform:none;color:var(--oro);background:none;box-shadow:none;border:0;padding:0;-webkit-text-stroke:0;text-shadow:-1px -1px 0 #1a0d00,1px -1px 0 #1a0d00,-1px 1px 0 #1a0d00,1px 1px 0 #1a0d00,0 3px 0 #1a0d00,0 0 12px #000}
.bar .bart h2.fit{font-size:clamp(14px,calc((var(--w) - 8px) / (var(--n) * .74)),29px);max-height:none}
.barsub small{background:none;border:0;color:#fff;text-shadow:0 1px 0 #000,0 0 6px #000,0 0 3px #000;font:700 17px/1.2 var(--body);letter-spacing:0;text-transform:none}
.barico a{border:2px solid var(--filo);border-radius:50%;background:#0a1030e6;color:var(--oro);box-shadow:0 0 0 1px #04061a,inset 0 0 0 1px #04061a;padding:0}
.barico a.on{color:#1a0d00;background:var(--brillo)}
.ticker{background:#0a1030e0;border:1px solid var(--filo);border-radius:0;box-shadow:0 0 0 1px #04061a;color:#f6f2ff}
.ticker :is(b,span){color:#f6f2ff;text-shadow:none}
@media (max-width:480px){.tk-ad em{display:none}}
.ticker b{word-spacing:-.14em}
.ticker small{font:700 13px/1 var(--disp);letter-spacing:0;color:var(--oro);background:none}
:is(.wcrown,.prize svg){display:none}

:is(.card,.daycard,.deckbox,.hero,.total,.hiscore,.htab,.p9,.prize,.pideav,.mymatch){background:var(--tarjeta);border:14px solid #0000;border-image:var(--img-marco) 48/17px;border-radius:0;box-shadow:0 3px 10px #0007;padding:4px 5px}
:is(.match,.timer,.hrow,.xf,.dlines,.mybal,.tr){background:var(--fila);border:1px solid var(--line);border-left:4px solid var(--filo);border-radius:0;box-shadow:none}
.sec,.sel-t,.dwhen,.tour-c h3{font:900 19px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t);-webkit-text-stroke:0;text-shadow:none}
.sel-t{font-size:23px;margin-bottom:12px}
.sec :is(small,.mute,a){font:400 18px/1.15 var(--body);letter-spacing:0;color:var(--mute);text-shadow:none}
.lbl{font:700 18px/1.2 var(--body);letter-spacing:0;text-transform:none;color:var(--a3t)}
.bar .barsub :is(.chip,button,select){font:700 14px/1 var(--disp);letter-spacing:0;text-transform:none}
.bar .barsub button,.crown{background:#0a1030;color:var(--oro);border:1px solid var(--filo);border-radius:0;box-shadow:0 0 0 1px #04061a}
.crown{font:700 13px/1 var(--disp);letter-spacing:0;text-transform:none}
.btn{font:900 17px/1.1 var(--disp);letter-spacing:0;text-transform:none;min-height:48px;color:#1a0d00;background:var(--brillo);border:2px solid #1a0d00;border-radius:3px;box-shadow:0 0 0 2px #fff,0 0 0 3px #1a0d00,0 5px 8px #0008;text-shadow:0 1px 0 #fff8;padding:4px 14px}
.ddjugar .btn{font-size:min(4.3vw,17px)}
.btn:active{transform:translateY(2px);filter:brightness(.9)}
.btn:disabled{opacity:1}
.btn:disabled:not(.small,.ghost){background:#59618a;color:#fff;box-shadow:0 0 0 2px #aeb7dc,0 0 0 3px #1a0d00;text-shadow:none}
.btn:is(.small,.ghost){color:#ffd23f;background:#0a1030;border:2px solid var(--filo);box-shadow:0 0 0 1px #04061a;text-shadow:none;padding:4px 12px}
.btn:is(.small,.ghost):disabled{color:#a5acd0;border-color:#59618a}
.btn.small{font-size:14px;min-height:40px}
:is(.seg2,.seg3) button,.chips button{border:1px solid var(--filo);border-radius:0;background:#0a1030;color:#f6f2ff;box-shadow:none}
:is(.seg2,.seg3){gap:6px}
:is(.seg2,.seg3) button{font:700 15px/1.15 var(--disp);letter-spacing:0;text-transform:none}
.seg3 button{padding-inline:2px;font-size:13px!important}
:is(.seg2,.seg3) button small{font:400 17px/1.1 var(--body);letter-spacing:0;color:#b6c1ea}
.app[data-mode=light] .org svg{fill:var(--a2)}
.app[data-mode=light] .how a{color:var(--a3t)}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:var(--azul)!important;color:#fff!important;border:1px solid #9be4ff;box-shadow:0 0 0 1px #04061a,0 0 10px #46c8ff99}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff!important;opacity:1}
.hud{background:#0a1030;color:var(--oro);font:700 14px/1 var(--disp);letter-spacing:0;text-transform:none}
.hud .up{color:var(--a1t)}
.trait button{border:2px solid var(--filo);border-radius:0;background:#0a1030;color:#ffd23f;box-shadow:none}
.trait :is(.tl,.tv){font-size:18px}

.plgrid,html:not(.zoomfit) .plgrid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px}
.pl{position:relative;gap:0;padding:0 0 5px;border:2px solid #1a0d00;border-radius:0;background:#0a1030;box-shadow:0 0 0 2px var(--filo),0 0 0 3px #1a0d00,0 4px 8px #0008;overflow:visible}
.plhud{display:block;height:auto;min-height:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;order:2}
.plnm,html:not(.zoomfit) .plnm{display:block;min-width:0;padding:5px 3px 0;font:900 15px/1.15 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:#fff;text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-top:2px solid var(--cosmo,var(--filo))}
.plup,html:not(.zoomfit) .plup{position:absolute;left:0;top:0;z-index:2;padding:4px 5px 3px;border:0;background:#0a1030d9;color:var(--oro);font:900 12px/1 var(--num);letter-spacing:0;box-shadow:none;text-shadow:none}
.plup small{display:none}
.plst,html:not(.zoomfit) .plst{position:absolute;right:0;top:0;z-index:2;padding:3px 5px;background:#0a1030d9;font:700 15px/1 var(--body);color:#fff;text-shadow:none}
.plp{order:1;flex:none;aspect-ratio:.88;margin:0;border:0;outline:0;border-radius:0;overflow:hidden;background:#0a1030;box-shadow:none}
.plp::after{background:none}
.plspr,.pl .plspr{inset:0;width:auto;height:auto;background:linear-gradient(#0a103040,#0a103099),repeating-conic-gradient(from 3deg at 50% 62%,#fff3 0 5deg,#fff0 6deg 14deg,#fff3 15deg),radial-gradient(circle at 50% 62%,#fff 0,var(--cosmo,#5cc8ff) 24%,#0a1030 82%)}
.pl .plspr .avtn{object-fit:cover;object-position:50% 0}
.pl .plspr .plimg{inset:0;width:100%;height:100%;object-position:50% 25%}
.plps,html:not(.zoomfit) .plps{order:3;min-height:0;padding:0 3px;font:400 17px/1.05 var(--body);letter-spacing:0;word-spacing:0;text-align:center;color:#b6c1ea!important;text-shadow:none;animation:none}
.plgrid .plps:empty{display:none}
.pl.empty{box-shadow:0 0 0 2px #59618a,0 0 0 3px #1a0d00}
.pl.empty .plp{filter:none;background:radial-gradient(circle at 50% 50%,#24357f,#0a1030 75%)}
.pl.empty .plp::before{content:"";position:absolute;inset:14% 20%;background:var(--img-caja) 50%/contain no-repeat;opacity:.6}
.pl.empty :is(.plnm,.plq){visibility:hidden}
.pl.empty .plps{position:absolute;left:0;right:0;bottom:5px;font:700 14px/1.2 var(--disp);color:var(--oro)!important}
.pl:is(.sel,[aria-pressed=true]){box-shadow:0 0 0 3px #fff2a6,0 0 0 4px #1a0d00,0 0 22px var(--cosmo,#ffd23f)}
.pl.sel .plp,.plgrid .pl.listo .plp{border:0;box-shadow:none;animation:none}
.plgrid .pl.invita .plp{animation:none}
.plok{top:auto;left:0;right:0;bottom:0;font:900 13px/1 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:#1a0d00;background:var(--brillo);border:0;padding:4px 0 3px;transform:none;box-shadow:none;animation:none}
.imready{font:900 18px/1.3 var(--disp);letter-spacing:0;text-transform:none}
.plbig{width:176px}
.plbig .plnm{font-size:21px}
.plbig .plup{display:none}
.plbig .plps{font-size:18px}
.avprev .plps{visibility:hidden}
.avprev .pl{padding-bottom:0}
:is(.av.big,.avimgs .fo button,.avimgs .fadd){border:2px solid var(--filo);border-radius:0;box-shadow:0 0 0 1px #1a0d00}
.avimgs .fadd{background:#0a1030;color:#ffd23f}
.avimgs .on button{border-color:#fff2a6;box-shadow:0 0 0 3px #1660b4}
.av:has(>.avsf){border:2px solid var(--filo);background:radial-gradient(circle at 50% 60%,#4f79e0,#0a1030 80%);border-radius:0}

.start.attract{display:flex;flex-direction:column;align-items:center;gap:0;flex:none;padding:0 0 12px;border:14px solid #0000;border-image:var(--img-marco) 48/17px;border-radius:0;background:linear-gradient(#0000 55%,#04061ae0 88%),var(--img-portada) 50% 0/100% auto no-repeat #0a0f16;box-shadow:0 3px 10px #0007}
.start.attract::before{content:"";order:0;width:100%;aspect-ratio:1.42;margin:0}
.attract .marq{order:1;font:900 18px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--oro);background:none;border:0;padding:0;text-shadow:0 1px 0 #000,0 0 8px #000}
.attract .marq i,.start.attract .ready,.attract .credit{display:none}
.attract .cta{order:3;width:auto;min-width:230px;margin:12px 0 0;white-space:nowrap;font:900 19px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:#1a0d00;background:var(--brillo);border:2px solid #1a0d00;border-radius:3px;box-shadow:0 0 0 2px #fff,0 0 0 3px #1a0d00,0 4px 12px #000;text-shadow:0 1px 0 #fff8}
.ready{font:900 22px/1.2 var(--disp);letter-spacing:0;text-transform:none;transform:none;color:var(--a2t);-webkit-text-stroke:0;text-shadow:none}
.hiscore p{font:400 19px/1.3 var(--body)}
.hiscore .hr:not(.top),.hiscore .hr:not(.top) *{color:var(--ink)}
.hiscore .hr.top,.hiscore .hr.top *{color:var(--a2t)}
:is(.hiscore,.htab) .hh{font:900 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t)}
.hiscore .hh a{font:400 18px/1 var(--body);color:var(--a3t)}

.pside,.pside.opp,.pside.top{color:#f6f2ff;--mute:#dbe2ff;padding:8px 12px;gap:4px;justify-content:center;background:radial-gradient(ellipse 46% 52% at 50% 56%,#0a1030a6,#0000 78%),linear-gradient(#0a1030cc,#0a10304d 32% 62%,#0a1030d9),var(--casa) 50% 42%/cover #0a1030}
.pside:has(.pips i.on){background:radial-gradient(ellipse 46% 52% at 50% 56%,#2a0614a6,#0000 78%),linear-gradient(#2a0614cc,#5a0a2066 32% 62%,#2a0614d9),var(--casa) 50% 42%/cover #0a1030}
.pside.opp{--e:.94;padding-block:4px;gap:2px}
.pside:has(.clk){--e:.9}
.pside.opp:has(.clk){--e:.72}
.pside .tag{display:none}
.pside:not(:has(.clk)) .who{margin-bottom:-8px}
.pside.opp:not(:has(.clk)) .who{margin-bottom:-14px}
.pside .who{position:relative;z-index:2;width:100%;max-width:none;gap:8px;color:#f6f2ff;flex:none}
.pside .who .av,.pside .who .av:has(>.avsf){flex:none;width:58px;height:58px;box-sizing:border-box;padding:0;border:2px solid #1a0d00;box-shadow:0 0 0 2px var(--filo),0 0 0 3px #1a0d00,0 0 14px var(--cosmo,#0000);background:radial-gradient(circle at 50% 60%,var(--cosmo,#5cc8ff),#0a1030 85%);overflow:hidden}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:50px;height:50px}
.pside .who .av>*{width:100%;height:100%;object-fit:cover}
.pside .who .nm{flex:1 1 0;text-align:left;font:900 22px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:#fff;-webkit-text-stroke:0;text-shadow:-1px -1px 0 #04061a,1px -1px 0 #04061a,-1px 1px 0 #04061a,1px 1px 0 #04061a,0 2px 0 #04061a,0 0 10px #04061a}
.pside .who :is(.gm,.sale){min-height:36px;padding:3px 8px;border:1px solid var(--filo);border-radius:0;background:#0a1030f0;color:var(--oro);font:900 15px/1 var(--num);letter-spacing:0;box-shadow:0 0 0 1px #04061a}
.pside .who .sale{font-size:13px;color:#f6f2ff}
.pside .who .sale[aria-pressed=true]{background:var(--azul);border-color:#9be4ff;color:#fff}
.pside .hp{--k:calc(1px*var(--e));display:block;position:relative;align-self:center;flex:none;box-sizing:border-box;width:calc(139*var(--k));height:calc(139*var(--k));margin:0 0 calc(-139*var(--k) - 4px);padding:0;border:0;border-radius:0;background:var(--img-reloj) 0 0/100% 100% no-repeat;box-shadow:none;transform:none;overflow:visible}
.pside.opp .hp{margin-bottom:calc(-139*var(--k) - 2px)}
.pside .hp::before,.pside .hp i{content:"";position:absolute;inset:0;width:auto!important;height:auto;border:0;border-radius:0}
.pside .hp::before{background:conic-gradient(#0a1030 calc(100% - var(--v)),#5fdcff 0);-webkit-mask:radial-gradient(closest-side,#0000 42%,#000 43% 46%,#0000 47%);mask:radial-gradient(closest-side,#0000 42%,#000 43% 46%,#0000 47%)}
.pside .hp i{background:var(--img-llamas) 0 0/100% 100% no-repeat;-webkit-mask:conic-gradient(#0000 calc(100% - var(--v)),#000 0);mask:conic-gradient(#0000 calc(100% - var(--v)),#000 0)}
@supports (width:round(up,1px,1px)){.pside .hp i{-webkit-mask:conic-gradient(#0000 calc(100% - round(up,var(--v),8.3334%)),#000 0);mask:conic-gradient(#0000 calc(100% - round(up,var(--v),8.3334%)),#000 0)}}
.pside .hp.poca i{animation:czllama .5s steps(2,jump-none) infinite alternate}
@keyframes czllama{to{opacity:.62}}
.pside:has(.pips i.on) .hp i{background-image:var(--img-llamas-veneno)}
.pside:has(.pips i.on) .hp::before{background:conic-gradient(#0a1030 calc(100% - var(--v)),#ff5a82 0)}
.lrow{position:relative;z-index:1;flex:none;height:calc(139px*var(--e));grid-template-columns:60px 1fr 60px;align-items:center}
.pside .n,.pside.opp .n{align-self:start;margin-top:calc(69.5px*var(--e) - .5em);font:900 max(27px,calc(42px*var(--e)))/1 var(--num);letter-spacing:-.04em;color:#fff;-webkit-text-stroke:0;text-shadow:0 2px 0 #04061a,0 0 8px #04061a,0 0 3px #04061a}
.pside .n .delta{font:900 23px/1 var(--num);color:#ff9a90;-webkit-text-stroke:0;text-shadow:0 1px 0 #04061a,0 0 5px #04061a,0 0 2px #04061a}
.pside .n .delta.up{color:#7df0a8}
.lb,.lrow .lb:last-child,.pside.opp .lb{width:60px;height:60px;padding:0;border:2px solid #1a0d00;border-radius:50%;background:var(--brillo);color:#1a0d00;font:700 40px/.8 var(--body);box-shadow:0 0 0 2px #fff,0 0 0 3px #1a0d00,0 3px 8px #0009;text-shadow:none}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:52px;height:52px}
.lb:active{transform:none;filter:brightness(.85)}
.pside .vidas{align-self:center;font:400 18px/1.1 var(--body);color:#fff;text-shadow:0 1px 2px #04061a,0 0 6px #04061a}
.pside .vidas b{color:#fff}
.pb{border:2px solid var(--filo);border-radius:0;background:#0a1030;color:var(--oro);font:700 27px/.8 var(--body);box-shadow:0 0 0 1px #04061a}
.pside .pz .pl{display:block;padding:0;border:0;background:none;box-shadow:none;font:700 18px/1.1 var(--body);color:#fff;text-shadow:0 1px 2px #04061a,0 0 6px #04061a}
.pside .pips{gap:2px}
.pside .pips i{width:20px;height:22px;box-sizing:border-box;border:0;border-radius:0;background:var(--img-rosa) 50%/contain no-repeat;opacity:.62;filter:none;transform:none;box-shadow:none}
.pside .pips i.on{background:var(--img-rosa-roja) 50%/contain no-repeat;opacity:1}
.pside .clk,.pside.top .clk{position:relative;z-index:1;flex-direction:row;justify-content:space-between;gap:8px;width:100%;min-width:0;padding:4px 10px;border:1px solid var(--filo);border-radius:0;background:#0a1030f0;color:#f6f2ff;box-shadow:0 0 0 1px #04061a}
.pside .clk span{font:900 20px/1.1 var(--num)}
.pside .clk small{font:400 17px/1 var(--body);text-align:right;color:#b6c1ea}
.pside .clk.act{background:var(--azul);border-color:#9be4ff;color:#fff}
.pside .clk.act small{color:#fff}
.pside .clk.out{background:#a10f16;color:#fff}
.pside.ko .hp{filter:grayscale(.7) brightness(.55)}
.pside.ko .n{opacity:1;color:#ff9a90}
.kobox{bottom:12%;background:#0a1030f2;border:14px solid #0000;border-image:var(--img-marco) 48/17px;padding:4px 8px}
.kobox .kot{font:900 25px/1.1 var(--disp);letter-spacing:0;text-transform:none;background:none;color:#ff8f86;-webkit-text-stroke:0;text-shadow:0 2px 0 #04061a;transform:none;padding:0}
.kogg{font:400 19px/1 var(--body);color:#b6c1ea;-webkit-text-stroke:0}
.ctl{background:linear-gradient(#1b2766,#0a1030);border-block:2px solid var(--filo);box-shadow:0 0 0 1px #04061a,0 0 12px #000;padding-block:9px;gap:7px;position:relative;z-index:2}
.tool{border:2px solid var(--filo);border-radius:0;background:#0a1030;color:var(--oro);box-shadow:0 0 0 1px #04061a}
.tool small{font:700 11px/1 var(--body);letter-spacing:-.05em;color:#f6f2ff}
.tool.ok{background:var(--brillo);border-color:#1a0d00;color:#1a0d00;box-shadow:0 0 0 1px #fff}
.tool.ok b{font:900 19px/1 var(--num)}
.tool.ok small{color:#1a0d00}
.tool.ok:disabled{opacity:1;background:#141d52;border-color:#59618a;color:#a5acd0;box-shadow:0 0 0 1px #04061a}
.tool.ok:disabled small{color:#a5acd0}
.led{background:#04061a;border:1px solid var(--filo);box-shadow:0 0 0 1px #04061a;min-width:84px;padding:5px 6px}
.led small{font:700 14px/1 var(--body);letter-spacing:0;color:#b6c1ea}
.led b{font:900 19px/1 var(--num);letter-spacing:0;color:var(--oro);text-shadow:none}
.syncrow{background:#04061a;color:#f6f2ff;border-bottom:1px solid var(--filo);font-size:17px}
.syncrow .dot{font:700 15px/1 var(--body);letter-spacing:0;color:var(--okt)}
.syncrow .dot.off{color:var(--a1t)}
.syncrow .ev{color:#f6f2ff}
.syncrow .libro{font:700 15px/1 var(--body);letter-spacing:0;border:1px solid var(--filo);border-radius:0;background:#0a1030;color:var(--oro)}

.vsx{padding:14px 12px 20px;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto auto auto;row-gap:8px;background:#04061a}
.vsbg{opacity:1;background:linear-gradient(#fff2a6,#ffc81e);clip-path:polygon(calc(50% + 37px) 0,calc(50% + 43px) 0,calc(50% - 37px) 100%,calc(50% - 43px) 100%);z-index:1}
.vst,.vsseed{grid-column:1/3;z-index:3;font:700 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:none;color:var(--oro);text-shadow:0 1px 0 #04061a,0 0 8px #04061a,0 0 4px #04061a}
.vst{grid-row:1}
.vsd{grid-row:1/-1;align-self:stretch;justify-self:stretch!important;width:100%;gap:6px;justify-content:flex-end;padding-bottom:186px;isolation:isolate}
.vsd.l{grid-column:1}
.vsd.r{grid-column:2}
.vsd::before{content:"";position:absolute;z-index:-1;inset:-14px -41px -20px -12px;background:linear-gradient(#0a103066,#0a10301a 40%,#04061ae6 88%),radial-gradient(circle at 46% 56%,var(--cosmo),#0000 62%),var(--casa) 50%/cover;clip-path:polygon(0 0,100% 0,calc(100% - 82px) 100%,0 100%)}
.vsd.r::before{inset:-14px -12px -20px -41px;clip-path:polygon(82px 0,100% 0,100% 100%,0 100%)}
.vsav{width:136%;margin-inline:-18%;height:min(48vh,370px);border:0;box-shadow:none;background:var(--cz) 50% 100%/contain no-repeat}
.vsd.r .vsav{transform:scaleX(-1)}
.vsav .av:has(.avsf){visibility:hidden}
.vsav .av:not(:has(.avsf)){width:140px;height:140px;margin:0 auto;position:relative;top:calc(100% - 150px);border:2px solid var(--filo)}
.vsd.r .vsav .av:not(:has(.avsf)){transform:scaleX(-1)}
.vsd:has(.av>img:not(.avsf)) .vsav{background:none}
.vsn{margin:0;font:900 24px/1.1 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:#fff;-webkit-text-stroke:0;text-shadow:-1px -1px 0 #04061a,1px -1px 0 #04061a,-1px 1px 0 #04061a,1px 1px 0 #04061a,0 2px 0 #04061a,0 0 10px #04061a}
.vsmark{grid-row:3;grid-column:1/3;z-index:3}
.vsmark span{font:900 40px/1 var(--disp);color:#e8202a;-webkit-text-stroke:0;text-shadow:-2px -2px 0 #fff,2px -2px 0 #fff,-2px 2px 0 #fff,2px 2px 0 #fff,0 0 14px #04061a;transform:none}
.vsf{grid-row:4;grid-column:1/3;z-index:3;font:900 33px/1.1 var(--disp);letter-spacing:0;color:var(--oro);-webkit-text-stroke:0;text-shadow:-2px -2px 0 #1a0d00,2px -2px 0 #1a0d00,-2px 2px 0 #1a0d00,2px 2px 0 #1a0d00,0 4px 0 #1a0d00;transform:none}
.vsseed{grid-row:5}
.wx{background:#04061a}
.rays{inset:0;width:auto;height:auto;margin:0;opacity:1;animation:none;background:linear-gradient(#0000 26%,#04061a 66%),radial-gradient(circle at 50% 30%,#ffd23f73,#0000 55%),var(--img-estatua) 50% 0/auto 68% no-repeat #04061a}
.wt,.wadmin{font:400 19px/1.3 var(--body);letter-spacing:0;text-transform:none;border:1px solid var(--filo);border-radius:0;background:#0a1030f0;color:#f6f2ff;box-shadow:0 0 0 1px #04061a}
.wav{width:250px;height:290px;margin-top:14px;box-sizing:border-box;border:14px solid #0000;border-image:var(--img-marco) 48/17px;box-shadow:0 0 44px #ffd23f99;background:repeating-conic-gradient(from 3deg at 50% 60%,#fff4 0 5deg,#fff0 6deg 14deg,#fff4 15deg),radial-gradient(circle at 50% 60%,#fff8d0,#f0a81c 35%,#3a1a50 100%);background-origin:border-box}
.wav .av,.wav .av:has(>.avsf){border:0;background:none;box-shadow:none}
.wav .avsf{content:var(--cz);width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.wname,.wword{font-family:var(--disp);font-weight:900;letter-spacing:0;text-transform:none;transform:none;-webkit-text-stroke:0;text-shadow:-1px -1px 0 #1a0d00,1px -1px 0 #1a0d00,-1px 1px 0 #1a0d00,1px 1px 0 #1a0d00,0 3px 0 #1a0d00,0 0 14px #04061a}
.wname{font-size:38px;margin-top:12px;color:#ffd23f;-webkit-text-stroke:4px #1a0d00;paint-order:stroke fill}
.wword{font-size:25px;color:#fff}
.wx .hint{color:#b6c1ea}
.roll3d:not(.crit){background:var(--img-noche) 0 0/256px}
.roll3d:not(.crit)::before{opacity:.35}
.rbar button,.rbar button:last-child{border:1px solid var(--filo);border-radius:0;background:#0a1030;color:#ffd23f}
.rbar button[aria-pressed=true]{background:var(--azul)!important;color:#fff!important;border-color:#9be4ff}
.rbar button[aria-pressed=true] small{color:#fff!important}
.rhint,.roll3d .rres small{color:#b6c1ea}
.rres b,.dcount b,.mmp b{font-family:var(--num);letter-spacing:0}
.roll3d:not(.crit):not(.fail) .rres b{font-size:68px;font-weight:900;color:#ffd23f;-webkit-text-stroke:0;text-shadow:0 3px 0 #1a0d00,0 0 18px #46c8ff99}

.mmt{font:700 16px/1.2 var(--disp);letter-spacing:0;text-transform:none}
.mmgo{font:900 16px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:#1a0d00;background:var(--brillo);border:2px solid #1a0d00;border-radius:3px;box-shadow:0 0 0 2px #fff,0 0 0 3px #1a0d00;text-shadow:0 1px 0 #fff8}
.mmv i{font:900 16px/1 var(--disp)}
.match .vs{font:900 18px/1.1 var(--disp);color:var(--a1t);-webkit-text-stroke:0;text-shadow:none}
.match .vs .sc{font:700 17px/1.1 var(--body)}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:0}
.xa{font-size:16px}
.timer strong{font-size:23px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:700;font-size:16px;letter-spacing:0}
.p9t{text-shadow:none;font:900 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t)}
.prize{color:var(--ink)}
.prize .lbl{color:var(--a2t)}
.rk .w{font:900 19px/1 var(--num);color:var(--a2t)}
.campeones .ca .y{font:700 15px/1 var(--num)}
.toast{background:#0a1030f5;color:#f6f2ff;border:2px solid var(--filo);border-radius:0;box-shadow:0 0 0 1px #04061a,0 4px 16px #000}
.toast.bad{background:#a10f16;color:#fff}

.tabs{background:var(--img-greca) 0 0/24px 12px repeat-x,linear-gradient(#18235f,#0a1030);border-top:0;padding-top:11px;box-shadow:0 0 0 1px #04061a,0 -4px 14px #0008}
.tabs a{font:700 13px/1 var(--disp);letter-spacing:0;text-transform:none;color:#d6defc;text-shadow:none;padding:6px 0 7px}
.tabs a :is(svg,img){width:36px;height:36px;object-fit:contain;margin:0 auto 4px;opacity:.75}
.tabs a.on{color:var(--oro);background:radial-gradient(ellipse 60% 75% at 50% 40%,#2f7fe0b3,#0000 75%)}
.tabs a.on :is(svg,img){opacity:1}

@media (max-height:820px){
.app{--e:1}
.pside.opp{--e:.76}
.pside:has(.clk){--e:.74}
.pside.opp:has(.clk){--e:.56}
.life2:has(.extra) .pside{--e:.8}
.life2:has(.extra) .pside.opp{--e:.6}
.pside,.pside.top{padding:5px 10px;gap:2px}
.pside.opp{padding:3px 10px;gap:1px}
.pside .hp{margin-bottom:calc(-139*var(--k) - 2px)}
.pside.opp .hp{margin-bottom:calc(-139*var(--k) - 1px)}
.pside .who .av,.pside .who .av:has(>.avsf){width:46px;height:46px}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:42px;height:42px}
.pside .who .nm{font-size:19px}
.pside .who :is(.gm,.sale){min-height:32px}
.pside.opp:not(:has(.clk)) .who{margin-bottom:-12px}
.lb,.lrow .lb:last-child,.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:50px;height:50px;font-size:34px}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:46px;height:46px}
.ctl{padding-block:6px}
.pside .vidas{font-size:17px}
.pside .pips i{width:17px;height:18px}
}
@media (max-height:700px){.app{--e:.84}.pside.opp{--e:.68}.pside:has(.clk){--e:.68}.pside.opp:has(.clk){--e:.52}.life2:has(.extra) .pside{--e:.66}.life2:has(.extra) .pside.opp{--e:.52}.pside.opp:has(.clk) .who .av.av{width:36px;height:36px}.pside.opp:has(.clk) .lrow .lb.lb{width:44px;height:44px}.pside .clk.clk span{font-size:17px}.pside .pb{min-height:36px;height:36px}.pside .vidas{font-size:16px;line-height:1}.vsd{padding-bottom:170px}}
@media (max-height:655px){.pside:has(.clk){--e:.62}.pside.opp:has(.clk){--e:.46;padding-block:1px;gap:0}.pside.opp:has(.clk) .hp{margin-bottom:calc(-139*var(--k))}.pside.opp:has(.clk) .n{font-size:22px}}
@media (max-width:380px){.ctl{gap:5px;padding-inline:7px}.led{min-width:66px}.led b{font-size:16px}}
@media (min-width:700px){.pside,.pside.opp,.pside.top{padding-inline:calc(50% - 250px)}.vsx{padding-inline:calc(50% - 330px)}.start.attract{background-size:auto,cover}.vsd.l::before{left:-50vw}.vsd.r::before{right:-50vw}.rays{background-size:auto,auto,cover}}
.org.panel button{font-size:12px}
@media (max-width:640px){.mesa8 .plnm,html:not(.zoomfit) .mesa8 .plnm{font-size:13px;padding-inline:0}}
.plq b{visibility:visible;background:none;padding:0;font:400 13px/1.05 var(--disp);color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,0 0 6px #000;animation:none}
`,
  secciones: {
    partida: { estilo: '.app{--escena:var(--img-estatua);--lado:50%}' },
    cubo: { estilo: '.app{--escena:var(--img-cajas);--lado:40%}' },
  } };
