// Tema Tierra Cúbica ("todo chuku"): ni redonda ni plana, es un cubo y la élite lo tapa. Mapa de Orlando Ferguson (1893) y el ojo del
// billete de un dólar, los dos de dominio público, garabateados con fibrón rojo sobre un corcho. Piezas en temas/chuku (tools/chuku.py)
// y avatares en js/avatares-ck.js. La vida es tu Tierra: cada punto es un bloque del muro de hielo, y donde falta uno se cae el mar.
const TODAS = 'portada tierra muro ojo corcho papel hoja domo elite cubo jeringa jeringa-llena antena cielo';

export const CHUKU = { formato: 1, nombre: 'Tierra Cúbica', base: 'arcade', tamano_texto: 18, avatares: 'ck',
  fuentes: { titulos: 'Chuku Titulo', texto: 'Chuku Texto' },
  textos: { ready: '¡LA VE!', listo: '¿LA VES?', pelea: '¡DESPERTÁ!', push_start: 'INVESTIGÁ', proponer: '¡ABRÍ LOS OJOS!', credit: 'RECURSOS INFINITOS', free_play: 'SATÉLITES 0', hi_score: 'LOS DESPIERTOS',
    press_start: 'DESPERTÁ', insert_coin: 'NO LA VE', nuevo_retador: 'OTRO QUE DESPERTÓ', jugador_listo: 'YA DESPERTÓ', elegi_cubero: '¿VOS QUIÉN SOS?', ganador: 'NO ERA CHUKU', ko: 'COGIDO POR LA ÉLITE', lleno: 'DOMO LLENO', desconfio: '¡CHUKU!', veneno: 'Dosis' },
  imagenes: Object.fromEntries(TODAS.split(' ').map(n => [n, `temas/chuku/${n}.webp`])),
  iconos: { cal: 'img:domo', sword: 'img:elite', cube: 'img:cubo' },
  oscuro: { fondo: '#241810', panel: '#33241a', texto: '#f5e8cd', apagado: '#cdb794', acento: '#ff7a66', destacado: '#f2c14e', info: '#9fd0dc', linea: '#7a5d40', ok: '#a5d66a', dorado: '#f2c14e', rojo: '#ce1814', celeste: '#9fd0dc',
    texto_consola: '#f5e8cd', consola: '#1a110b', consola_borde: '#7a5d40', consola_arriba: '#33241a', consola_abajo: '#1a110b', consola_boton: '#33241a', consola_boton2: '#1a110b', consola_luz: '#f2c14e', consola_sombra: '#0c0704', consola_apagado: '#cdb794', tarjeta: '#33241a', tarjeta2: '#241810', boton_arriba: '#ce1814', boton_abajo: '#9c100c' },
  estilo: `
@font-face{font-family:"Chuku Titulo";src:url(temas/chuku/rye.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Chuku Texto";font-weight:400;src:url(temas/chuku/oldstandard-400.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Chuku Texto";font-weight:700;src:url(temas/chuku/oldstandard-700.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Chuku Fibron";src:url(temas/chuku/fibron.woff2) format("woff2");font-display:swap}
@font-face{font-family:"Chuku Sello";src:url(temas/chuku/sello.woff2) format("woff2");font-display:swap}
.app{--dsz:1;--r:0;--bw:1px;--num:"Chuku Titulo",serif;--fib:"Chuku Fibron",cursive;--sello:"Chuku Sello",sans-serif;--tinta:#2b1b12;--crema:#f5e8cd;--fibron:#ce1814;--e:1.15;--a1t:#ff9a88;--a2t:#f2c14e;--a3t:#9fd0dc;--okt:#a5d66a;
  --hojita:var(--img-papel) 0 0/320px;background:var(--img-corcho) 0 0/256px}
.app::after{background:none}
/* sobre papel se escribe con tinta */
.app :is(.card,.daycard,.deckbox,.hero,.total,.hiscore,.htab,.p9,.prize,.pideav,.mymatch,.match,.timer,.hrow,.xf,.dlines,.mybal,.tr,.start,.pl,.toast:not(.bad)){--ink:#2b1b12;--mute:#5f4833;--panel:#e8d9b8;--bg:#f5e8cd;--line:#a58b63;--a1:#a5140e;--a1t:#a5140e;--a2:#8a3a00;--a2t:#7a3200;--c-gold:#8a3a00;--c-hi:#fff6e4;--a3:#1c4f5f;--a3t:#1c4f5f;--okt:#2c5c17;color:#2b1b12}

.bar{background:#1a110b;border-bottom:3px solid var(--fibron);box-shadow:0 4px 12px #000a}
.bar .sky.city{background-image:linear-gradient(#1a110bd0,#1a110ba6 34%,#1a110bbd 66%,#1a110bd9),var(--img-cielo)!important;background-size:auto,cover;background-position:0 0,50% 30%}
.bar h2,.bar .bart h2.fit{font:400 27px/1.15 var(--disp);letter-spacing:0;text-transform:none;color:var(--crema);background:none;box-shadow:none;border:0;padding:0;-webkit-text-stroke:0;text-shadow:0 2px 0 #1a0d06,0 0 8px #000,0 0 4px #000}
.bar .bart h2.fit{font-size:clamp(14px,calc((var(--w) - 8px) / (var(--n) * .61)),31px);max-height:none}
.barsub small{background:none;border:0;color:#fff;text-shadow:0 1px 0 #000,0 0 6px #000,0 0 3px #000;font:700 17px/1.2 var(--body);letter-spacing:0;text-transform:none}
.barico a{border:2px solid #1a0d06;border-radius:50%;background:var(--crema);color:var(--tinta);box-shadow:0 2px 6px #000a;padding:0}
.barico a.on{color:#fff;background:var(--fibron)}
.ticker{background:var(--hojita);border:0;border-radius:0;box-shadow:0 1px 5px #000a;color:var(--tinta)}
.ticker :is(b,span){color:var(--tinta);text-shadow:none;letter-spacing:-.02em;word-spacing:-.1em}
@media (max-width:400px){.ticker :is(b,span){font-size:.88em}}
@media (max-width:480px){.tk-ad em{display:none}}
.ticker small{font:400 13px/1 var(--disp);letter-spacing:0;color:#a5140e;background:none}
:is(.wcrown,.prize svg){display:none}

:is(.card,.daycard,.deckbox,.hero,.total,.hiscore,.htab,.p9,.prize,.pideav,.mymatch){background:none;border:18px solid #0000;border-image:var(--img-hoja) 40 fill/22px/3px;border-radius:0;box-shadow:none;padding:2px}
:is(.match,.timer,.hrow,.xf,.dlines,.mybal,.tr){background:var(--hojita);border:0;border-radius:0;box-shadow:0 2px 5px #0009,inset 0 0 14px #a5794433}
.sec,.sel-t,.dwhen,.tour-c h3{font:400 20px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t);-webkit-text-stroke:0;text-shadow:none}
.sel-t{font-size:25px;margin-bottom:12px}
.sec :is(small,.mute,a){font:400 18px/1.15 var(--body);letter-spacing:0;color:var(--mute);text-shadow:none}
.lbl{font:700 18px/1.2 var(--body);letter-spacing:0;text-transform:none;color:var(--a3t)}
.bar .barsub :is(.chip,button,select){font:400 14px/1 var(--disp);letter-spacing:0;text-transform:none}
.bar .barsub button,.crown{background:#1a110b;color:var(--crema);border:1px solid var(--crema);border-radius:0;box-shadow:none}
.crown{font:400 13px/1 var(--disp);letter-spacing:0;text-transform:none}
.btn{font:400 18px/1.1 var(--disp);letter-spacing:.01em;text-transform:none;min-height:48px;color:#fff6e4;background:#b3170f;border:2px solid #fff6e4;border-radius:2px;box-shadow:0 0 0 2px #b3170f,0 0 0 3px #1a0d06,0 5px 8px #0008;text-shadow:none;padding:4px 14px}
.btn:active{transform:translateY(2px);filter:brightness(.88)}
.btn:disabled{opacity:1}
.btn:disabled:not(.small,.ghost){background:#6d5a48;color:#fff6e4;border-color:#cdb794;box-shadow:0 0 0 2px #6d5a48,0 0 0 3px #1a0d06}
.btn:is(.small,.ghost){color:var(--tinta);background:#fbf2dd;border:2px solid var(--tinta);box-shadow:0 2px 4px #0006;padding:4px 12px}
.btn:is(.small,.ghost):disabled{color:#6b5844;border-color:#a58b63}
.btn.small{font-size:15px;min-height:40px}
:is(.seg2,.seg3) button,.chips button{border:2px solid var(--tinta);border-radius:0;background:#fbf2dd;color:var(--tinta);box-shadow:none}
:is(.seg2,.seg3){gap:6px}
:is(.seg2,.seg3) button{font:400 15px/1.15 var(--disp);letter-spacing:0;text-transform:none}
.seg3 button{padding-inline:2px;font-size:13px!important}
:is(.seg2,.seg3) button small{font:400 17px/1.1 var(--body);letter-spacing:0;color:#5f4833}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:#b3170f!important;color:#fff6e4!important;border:2px solid var(--tinta);box-shadow:none}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff6e4!important;opacity:1}
.btn.dddesc{font:400 27px/1 var(--sello);color:#b3170f;background:#fbf2dd;border:4px solid #b3170f;border-radius:8px;box-shadow:0 0 0 3px #fbf2dd,0 5px 9px #000a;rotate:-1.5deg;margin:6px 0}
.org button:not([aria-pressed=true]) svg{fill:#a5140e}
.rk .bars i:not(.f,.comillas,.cupanchito){color:#1a0d06}
.hud{background:#1a110b;color:var(--crema);font:400 14px/1 var(--disp);letter-spacing:0;text-transform:none}
.hud .up{color:#ff9a88}
.trait button{border:2px solid var(--tinta);border-radius:0;background:#fbf2dd;color:var(--tinta);box-shadow:none}
.trait :is(.tl,.tv){font-size:17px;line-height:1.15;text-transform:none}

/* cada cubero es una foto pinchada en el corcho */
.plgrid,html:not(.zoomfit) .plgrid{grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:14px 12px}
.pl{position:relative;gap:0;padding:6px 6px 5px;border:0;border-radius:0;background:#fbf4e3;box-shadow:0 3px 7px #000b;overflow:visible}
.plgrid .pl:nth-child(3n+1){transform:rotate(-1.6deg)}
.plgrid .pl:nth-child(3n){transform:rotate(1.3deg)}
.plgrid .pl::after{content:"";position:absolute;z-index:3;left:50%;top:-5px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9d90,#ce1814 45%,#7d0b08);box-shadow:1px 3px 3px #0009}
.plhud{display:block;height:auto;min-height:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;order:2}
.plnm,html:not(.zoomfit) .plnm{display:block;min-width:0;padding:6px 1px 0;font:400 17px/1.1 var(--fib);letter-spacing:0;text-transform:none;text-align:center;color:var(--tinta);text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0}
.plup,html:not(.zoomfit) .plup{position:absolute;left:6px;top:6px;z-index:2;padding:3px 5px;border:0;background:#fbf4e3e6;color:#a5140e;font:400 13px/1 var(--num);letter-spacing:0;box-shadow:none;text-shadow:none}
.plup small{display:none}
.plst,html:not(.zoomfit) .plst{position:absolute;right:6px;top:6px;z-index:2;padding:2px 5px;background:#fbf4e3e6;font:700 15px/1 var(--body);color:var(--tinta);text-shadow:none}
.plst:empty{display:none}
.plp{order:1;flex:none;aspect-ratio:.94;margin:0;border:0;outline:0;border-radius:0;overflow:hidden;background:#d9c6a0;box-shadow:inset 0 0 0 1px #0003}
.plp::after{background:none}
.plspr,.pl .plspr{inset:0;width:auto;height:auto;background:var(--hojita)}
.pl .plspr .avtn{object-fit:cover;object-position:50% 0}
.pl .plspr .plimg{inset:0;width:100%;height:100%;object-position:50% 25%;filter:sepia(.35) contrast(1.05)}
.plps,html:not(.zoomfit) .plps{order:3;min-height:0;margin-top:-3px;padding:0 2px;font:400 16px/1.35 var(--body);letter-spacing:0;word-spacing:0;text-align:center;color:#5f4833!important;text-shadow:none;animation:none}
.plgrid .plps:empty{display:none}
.pl.empty .plp{filter:none;background:#1a110b}
.pl.empty .plp::before{content:"?";position:absolute;inset:0;display:grid;place-items:center;font:400 54px/1 var(--fib);color:#ff7a66}
.pl.empty :is(.plnm,.plq){visibility:hidden}
.pl.empty .plps{position:absolute;left:0;right:0;bottom:6px;font:400 15px/1.2 var(--fib);color:#a5140e!important}
.pl:is(.sel,[aria-pressed=true]){box-shadow:0 0 0 4px var(--fibron),0 4px 12px #000c}
.pl.sel .plp,.plgrid .pl.listo .plp{border:0;animation:none}
.plgrid .pl.invita .plp{animation:none}
.plok{top:auto;left:4px;right:4px;bottom:8px;font:400 14px/1 var(--sello);letter-spacing:0;text-transform:none;text-align:center;color:#a5140e;background:#fbf4e3e6;border:2px solid #a5140e;border-radius:4px;padding:3px 0;transform:rotate(-7deg);box-shadow:none;animation:none}
.imready{font:400 19px/1.3 var(--disp);letter-spacing:0;text-transform:none}
.plbig{width:176px}
.plbig .plnm{font-size:23px}
.plbig .plup{display:none}
.plbig .plps{font-size:18px}
.avprev .plps{visibility:hidden}
.avprev .pl{padding-bottom:0}
:is(.av.big,.avimgs .fo button,.avimgs .fadd){border:3px solid #fbf4e3;border-radius:0;box-shadow:0 2px 5px #0009}
.avimgs .fadd{background:#fbf2dd;color:var(--tinta)}
.avimgs .on button{border-color:var(--fibron)}
.av:has(>.avsf){border:2px solid #fbf4e3;background:#e3d3ae;border-radius:0;box-shadow:0 0 0 1px var(--tinta)}

.start.attract{display:flex;flex-direction:column;align-items:center;gap:0;flex:none;padding:0 0 14px;border:0;border-radius:0;background:var(--img-portada) 50% 0/100% auto no-repeat,var(--hojita);box-shadow:0 4px 12px #000b}
.start.attract::before{content:"";order:0;width:100%;aspect-ratio:1.421;margin:0}
.attract .marq{order:1;padding:8px 8px 0;font:400 20px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--tinta);background:none;border:0;text-shadow:none}
.attract .marq i,.start.attract .ready,.attract .credit{display:none}
.attract .cta{order:3;width:auto;min-width:230px;margin:12px 0 0;white-space:nowrap;font:400 21px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:#fff6e4;background:#b3170f;border:2px solid #fff6e4;border-radius:2px;box-shadow:0 0 0 2px #b3170f,0 0 0 3px #1a0d06,0 4px 8px #0007;text-shadow:none}
.ready{font:400 24px/1.2 var(--disp);letter-spacing:0;text-transform:none;transform:none;color:var(--a2t);-webkit-text-stroke:0;text-shadow:none}
.hiscore p{font:400 19px/1.3 var(--body)}
.hiscore .hr:not(.top),.hiscore .hr:not(.top) *{color:var(--ink)}
.hiscore .hr.top,.hiscore .hr.top *{color:var(--a1t)}
:is(.hiscore,.htab) .hh{font:400 19px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--ink)}
.hiscore .hh a{font:400 18px/1 var(--body);color:var(--a3t)}

/* la partida: tu Tierra, con un bloque de muro por vida */
.pside,.pside.opp,.pside.top{color:var(--crema);--mute:#e6d5b4;padding:8px 12px;gap:4px;justify-content:center;background:radial-gradient(ellipse 62% 56% at 50% 54%,#0000,#0d0805d9 96%),var(--img-corcho) 0 0/256px}
.pside.opp{--e:.8;padding-block:4px;gap:2px}
.pside.opp::before{content:"";position:absolute;left:0;right:0;bottom:-2px;height:4px;z-index:1;background:var(--fibron);box-shadow:0 1px 3px #000}
.pside:has(.pips i.on){background:radial-gradient(ellipse 62% 56% at 50% 54%,#5d8a1e59,#0d1405e6 96%),var(--img-corcho) 0 0/256px}
.life2:has(.extra) .pside{--e:.9}
.life2:has(.extra) .pside.opp{--e:.64}
.pside:has(.clk){--e:.84}
.pside.opp:has(.clk){--e:.6}
.pside .tag{display:none}
.pside:not(:has(.clk)) .who{margin-bottom:-6px}
.pside.opp:not(:has(.clk)) .who{margin-bottom:-12px}
.pside .who{position:relative;z-index:2;width:100%;max-width:none;gap:10px;color:var(--crema);flex:none}
.pside .who .av,.pside .who .av:has(>.avsf){flex:none;width:60px;height:60px;box-sizing:border-box;padding:0;border:4px solid #fbf4e3;border-radius:0;box-shadow:0 3px 6px #000b;background:#e3d3ae;overflow:hidden;transform:rotate(-3deg)}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:52px;height:52px}
.pside .who .av>*{width:100%;height:100%;object-fit:cover}
.pside .who .nm{flex:1 1 0;text-align:left;font:400 24px/1.15 var(--disp);letter-spacing:0;text-transform:none;color:var(--crema);-webkit-text-stroke:0;text-shadow:0 2px 0 #0d0805,0 0 8px #0d0805}
.pside .who :is(.gm,.sale){min-height:36px;padding:3px 9px;border:0;border-radius:0;background:#fbf4e3;color:var(--tinta);font:400 16px/1 var(--num);letter-spacing:0;box-shadow:0 2px 4px #000a}
.pside .who .sale{font-size:14px;color:#5f4833}
.pside .who .sale[aria-pressed=true]{background:#b3170f;color:#fff6e4}
.pside .hp{--k:calc(1px*var(--e));display:block;position:relative;align-self:center;flex:none;box-sizing:border-box;width:calc(250*var(--k));height:calc(161*var(--k));margin:0 0 calc(-161*var(--k) - 4px);padding:0;border:0;border-radius:0;background:var(--img-tierra) 0 0/100% 100% no-repeat;box-shadow:none;transform:none;overflow:visible}
.pside.opp .hp{margin-bottom:calc(-161*var(--k) - 2px)}
.pside .hp::before{content:"";position:absolute;inset:0;border:0;border-radius:0;background:radial-gradient(ellipse 25% 27% at 50% 47%,#1a0d06e0 35%,#1a0d0600)}
.pside .hp i{position:absolute;inset:0;width:auto!important;height:auto;border:0;border-radius:0;box-shadow:none;transition:none;background:var(--img-muro) 0 var(--v)/100% 2100% no-repeat}
.pside:has(.pips i.on) .hp::after{content:"";position:absolute;left:12%;top:-3%;width:calc(56*var(--k));height:calc(65*var(--k));background:var(--img-antena) 50%/contain no-repeat;animation:ck5g 1.2s steps(2,jump-none) infinite alternate}
@keyframes ck5g{to{opacity:.7}}
@media (prefers-reduced-motion:reduce){.pside .hp::after{animation:none!important}}
.lrow{position:relative;z-index:1;flex:none;height:calc(161px*var(--e));grid-template-columns:60px 1fr 60px;align-items:center}
.pside .n,.pside.opp .n{align-self:start;margin-top:calc(75px*var(--e) - .5em);font:400 max(30px,calc(50px*var(--e)))/1 var(--num);letter-spacing:0;color:#fff6e4;-webkit-text-stroke:0;text-shadow:0 2px 0 #1a0d06,0 0 6px #1a0d06,0 0 3px #1a0d06}
.pside .n .delta{font:400 28px/1 var(--fib);color:#ff8a78;-webkit-text-stroke:0;text-shadow:0 1px 0 #1a0d06,0 0 5px #1a0d06,0 0 2px #1a0d06}
.pside .n .delta.up{color:#b6ea78}
.lb,.lrow .lb:last-child,.pside.opp .lb{width:60px;height:60px;padding:0;border:2px solid #fff6e4;border-radius:50%;background:#b3170f;color:#fff6e4;font:700 38px/.8 var(--body);box-shadow:0 0 0 2px #1a0d06,0 3px 8px #000b;text-shadow:none}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:52px;height:52px}
.lb:active{transform:none;filter:brightness(.8)}
.pside .vidas{align-self:center;font:400 19px/1.1 var(--fib);color:var(--crema);text-shadow:0 1px 2px #0d0805}
.pside .vidas b{color:#ff9a88;font-weight:400}
.pb{border:2px solid var(--tinta);border-radius:0;background:#fbf4e3;color:var(--tinta);font:700 27px/.8 var(--body);box-shadow:0 2px 4px #000a}
.pside .pz .pl{display:block;padding:0;border:0;background:none;box-shadow:none;font:700 18px/1.1 var(--body);color:var(--crema);text-shadow:0 1px 2px #0d0805}
.pside .pips{gap:1px}
.pside .pips i{width:20px;height:28px;box-sizing:border-box;border:0;border-radius:0;background:var(--img-jeringa) 50%/contain no-repeat;opacity:.6;filter:none;transform:none;box-shadow:none}
.pside .pips i.on{background:var(--img-jeringa-llena) 50%/contain no-repeat;opacity:1}
.pside .clk,.pside.top .clk{position:relative;z-index:1;flex-direction:row;justify-content:space-between;gap:8px;width:100%;min-width:0;padding:4px 10px;border:0;border-radius:0;background:var(--hojita);color:var(--tinta);box-shadow:0 2px 4px #000a}
.pside .clk span{font:400 21px/1.1 var(--num)}
.pside .clk small{font:400 17px/1 var(--body);text-align:right;color:#5f4833}
.pside .clk.act{background:#b3170f;color:#fff6e4}
.pside .clk.act small{color:#fff6e4}
.pside .clk.out{background:#1a110b;color:#ff9a88}
.pside .clk.out small{color:var(--crema)}
.pside.ko .hp{filter:grayscale(.8) brightness(.38)}
.pside.ko :is(.n,.vidas,.pz){visibility:hidden}
.kobox .btn{pointer-events:auto}
.kobox{pointer-events:none;inset:auto 0 2%;gap:0;padding:0;background:none;border:0}
.kobox::before{content:"";width:calc(166px*var(--e));height:calc(166px*var(--e));margin-bottom:calc(-26px*var(--e));background:var(--img-ojo) 50%/contain no-repeat;animation:ckojo .5s ease-out}
@keyframes ckojo{from{opacity:0;transform:scale(1.5)}}
@media (prefers-reduced-motion:reduce){.kobox::before{animation:none}}
.kobox .kot{position:relative;padding:7px 14px 8px;font:400 26px/1 var(--sello);letter-spacing:0;text-transform:none;white-space:nowrap;color:#fff6e4;background:#b3170f;border:3px solid #fff6e4;border-radius:6px;-webkit-text-stroke:0;text-shadow:none;transform:none;rotate:-4deg;box-shadow:0 0 0 3px #b3170f,0 5px 12px #000c}
.pside.opp .kobox .kot{font-size:24px;padding:5px 12px 6px}
.kogg{margin:12px 0 6px;font:400 20px/1 var(--fib);letter-spacing:0;color:var(--crema);-webkit-text-stroke:0;text-shadow:0 1px 3px #000}
.ctl{background:#1a110b;border-block:2px solid var(--fibron);box-shadow:0 0 12px #000;padding-block:9px;gap:7px;position:relative;z-index:2}
.tool{border:0;border-radius:0;background:#fbf4e3;color:var(--tinta);box-shadow:0 2px 4px #000a}
.tool small{font:700 10.5px/1 var(--body);letter-spacing:-.05em;color:var(--tinta)}
.tool.ok{background:#b3170f;color:#fff6e4;box-shadow:0 0 0 1px #fff6e4}
.tool.ok b{font:400 19px/1 var(--num)}
.tool.ok small{color:#fff6e4}
.tool.ok:disabled{opacity:1;filter:none;background:#4a382a;color:#e6d5b4;box-shadow:none}
.tool.ok:disabled small{color:#e6d5b4}
.led{background:#0d0805;border:1px solid #7a5d40;box-shadow:none;min-width:84px;padding:5px 6px}
.led small{font:700 14px/1 var(--body);letter-spacing:0;color:#cdb794}
.led b{font:400 20px/1 var(--num);letter-spacing:0;color:var(--crema);text-shadow:none}
.syncrow{background:#0d0805;color:var(--crema);border-bottom:1px solid #7a5d40;font-size:17px}
.syncrow .dot{font:700 15px/1 var(--body);letter-spacing:0;color:#a5d66a}
.syncrow .dot.off{color:#ff9a88}
.syncrow .ev{color:var(--crema)}
.syncrow .libro{font:700 15px/1 var(--body);letter-spacing:0;border:0;border-radius:0;background:#fbf4e3;color:var(--tinta)}

.vsx{background:radial-gradient(ellipse 80% 70% at 50% 50%,#0000,#0d0805cc),var(--img-corcho) 0 0/256px}
.vsbg{opacity:1;clip-path:none;background:none}
.vsd.l .vsav::before{content:"";position:absolute;z-index:4;left:50%;top:3px;width:3px;height:54vh;height:calc(hypot(100vw - 206px,50.7vh - 52px) + 6px);margin-left:-1px;transform:rotate(-26deg);transform:rotate(calc(-1*atan2(100vw - 206px,50.7vh - 52px)));transform-origin:50% 0;background:linear-gradient(90deg,#7d0b08,#ff3b30 45%,#ce1814);box-shadow:3px 5px 4px #0009}
.vsav{border:0;background:none;box-shadow:none;width:auto;height:auto;position:relative}
.vsav .av,.vsav .av:has(>.avsf){width:178px;height:190px;box-sizing:border-box;border:11px solid #fbf4e3;border-bottom-width:22px;box-shadow:0 8px 18px #000c;background:#e3d3ae;transform:rotate(-5deg)}
.vsd.r .vsav .av,.vsd.r .vsav .av:has(>.avsf){transform:rotate(4deg)}
.vsav .av>*{width:100%;height:100%;object-fit:cover}
.vsav::after{content:"";position:absolute;z-index:3;left:50%;top:-6px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9d90,#ce1814 45%,#7d0b08);box-shadow:2px 5px 4px #000a}
.vsn{font:400 27px/1.1 var(--disp);letter-spacing:0;text-transform:none;color:var(--crema);-webkit-text-stroke:0;text-shadow:0 3px 0 #0d0805,0 0 8px #0d0805}
.vsmark span{font:400 46px/1 var(--fib);color:#ff5a48;-webkit-text-stroke:0;text-shadow:0 0 10px #0d0805,0 2px 0 #0d0805;transform:none}
.vsf{font:400 34px/1.1 var(--sello);letter-spacing:0;color:#fff6e4;-webkit-text-stroke:0;text-shadow:0 3px 0 #0d0805}
:is(.vst,.vsseed){font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:none;color:var(--crema);text-shadow:0 1px 3px #000}
.wx{background:var(--img-corcho) 0 0/256px}
.rays{inset:0;width:auto;height:auto;margin:0;opacity:1;animation:none;background:radial-gradient(circle at 50% 34%,#f2c14e66,#0000 58%)}
.wt,.wadmin{font:400 19px/1.3 var(--body);letter-spacing:0;text-transform:none;border:0;border-radius:0;background:var(--hojita);color:var(--tinta);box-shadow:0 3px 7px #000a}
.wav{width:230px;height:250px;margin-top:14px;box-sizing:border-box;border:12px solid #fbf4e3;border-bottom-width:22px;box-shadow:0 6px 18px #000c;background:var(--hojita);transform:rotate(-2deg)}
.wav .av,.wav .av:has(>.avsf){border:0;background:none;box-shadow:none}
.wav .avsf{width:100%;height:100%;object-fit:cover}
.wname,.wword{letter-spacing:0;text-transform:none;-webkit-text-stroke:0}
.wname{font:400 42px/1.1 var(--disp);margin-top:18px;color:var(--crema);text-shadow:0 3px 0 #0d0805}
.wword{font:400 28px/1 var(--sello);color:#fff6e4;background:#2c5c17;border:3px solid #fff6e4;border-radius:6px;padding:6px 14px;transform:rotate(-4deg);text-shadow:none;box-shadow:0 0 0 3px #2c5c17}
.wx .hint{color:var(--crema)}
.rbar button,.rbar button:last-child{border:0;border-radius:0;background:#fbf4e3;color:var(--tinta)}
.rbar button[aria-pressed=true]{background:#b3170f!important;color:#fff6e4!important}
.rbar button[aria-pressed=true] small{color:#fff6e4!important}
.rres b,.dcount b,.mmp b{font-family:var(--num);letter-spacing:0}
.mmt{font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none}
.mmgo{font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:#fff6e4;background:#b3170f;border:2px solid #fff6e4;border-radius:2px;box-shadow:0 0 0 2px #b3170f;text-shadow:none}
.mmv i{font:400 17px/1 var(--fib)}
.match .vs{font:400 19px/1.1 var(--fib);color:var(--a1t);-webkit-text-stroke:0;text-shadow:none}
.match .vs .sc{font:700 17px/1.1 var(--body)}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:0;font-weight:400}
.timer strong{font-size:23px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:700;font-size:16px;letter-spacing:0}
.p9t{text-shadow:none;font:400 18px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--ink)}
.rk .w{font:400 19px/1 var(--num);color:var(--a2t)}
.campeones .ca .y{font:400 15px/1 var(--num)}
.toast{background:var(--hojita);color:var(--tinta);border:0;border-radius:0;box-shadow:0 0 0 2px var(--tinta),0 4px 16px #000}
.toast.bad{background:#a5140e;color:#fff}

.tabs{background:#1a110b;border-top:3px solid var(--fibron);box-shadow:0 -4px 12px #000a}
.tabs a{font:400 14px/1 var(--disp);letter-spacing:0;text-transform:none;color:#e6d5b4;text-shadow:none;padding:6px 0 7px}
.tabs a :is(svg,img){width:40px;height:40px;object-fit:contain;margin:0 auto 3px;opacity:.72}
.tabs a.on{color:#fff6e4;background:none;box-shadow:none}
.tabs a.on :is(svg,img){opacity:1;filter:drop-shadow(0 0 5px #f2c14e)}

@media (max-height:820px){
.app{--e:.96}
.pside.opp{--e:.68}
.pside:has(.clk){--e:.7}
.pside.opp:has(.clk){--e:.48}
.life2:has(.extra) .pside{--e:.74}
.life2:has(.extra) .pside.opp{--e:.56}
.pside,.pside.top{padding:5px 10px;gap:2px}
.pside.opp{padding:3px 10px;gap:1px}
.pside .who .av,.pside .who .av:has(>.avsf){width:48px;height:48px}
.pside.opp .who .av,.pside.opp .who .av:has(>.avsf){width:44px;height:44px}
.pside .who .nm{font-size:21px}
.pside .who :is(.gm,.sale){min-height:32px}
.lb,.lrow .lb:last-child,.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:50px;height:50px;font-size:32px}
.pside.opp .lb,.pside.opp .lrow .lb:last-child{width:46px;height:46px}
.ctl{padding-block:6px}
.pside .pips i{width:17px;height:22px}
.pside .vidas{font-size:17px}
.kobox .kot{font-size:23px}
.pside.opp .kobox .kot{font-size:20px}
}
@media (min-width:700px){.pside,.pside.opp,.pside.top{padding-inline:calc(50% - 250px)}}
` };
