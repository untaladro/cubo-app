// Pokémon Rojo/Azul: la app como el juego en un Super Game Boy. La partida es la pantalla de combate (vos de espaldas abajo, el rival de frente arriba,
// con la barra de PS), el encabezado son los mapas y las ventanas llevan el marco de las bolas. De noche en modo oscuro, de día en claro.
// Piezas en temas/pokemon (las arma tools/pokemon.py) y avatares en js/avatares-pkmn.js, que además da a cada uno --pf y --pb (de frente y de espaldas),
// --p1, --p2 y --p3 (sus colores) y --tipo.
const consola = { consola: '#1a1530', consola_borde: '#ffeeff', consola_arriba: '#231d40', consola_abajo: '#110e21', consola_boton: '#2b2450', consola_boton2: '#1d1838', consola_luz: '#a4d5ff', consola_sombra: '#0b0918', tarjeta: '#1d1838', tarjeta2: '#2b2450' };

export const POKEMON = { formato: 1, nombre: 'Pokémon Rojo/Azul', base: 'arcade', tamano_texto: 18, avatares: 'pkmn',
  fuentes: { titulos: 'Pokemon Rojo', texto: 'Pokemon Texto' },
  textos: { ready: '¡Listo!', listo: '¿Listo?', pelea: '¡A luchar!', ganador: '¡Nuevo Campeón!', elegi_cubero: 'Elegí tu Pokémon', press_start: 'Elegir', insert_coin: 'Salvaje', jugador_listo: 'Capturado', nuevo_retador: '¡Es salvaje!', hi_score: 'Hall de la Fama', proponer: 'Proponer cubo', ko: '¡Se debilitó!', lleno: 'Equipo completo' },
  imagenes: { caja: 'temas/pokemon/caja.png', 'caja-noche': 'temas/pokemon/caja-noche.png', logo: 'temas/pokemon/logo.png', titulo: 'temas/pokemon/titulo.png', verde: 'temas/pokemon/verde.png', celeste: 'temas/pokemon/celeste.png', carmin: 'temas/pokemon/carmin.png', azulona: 'temas/pokemon/azulona.png',
    suelo: 'temas/pokemon/suelo.png', 'suelo-noche': 'temas/pokemon/suelo-noche.png', bola: 'temas/pokemon/bola.png', 'bola-mal': 'temas/pokemon/bola-mal.png', entrenador: 'temas/pokemon/tab-dia.png', monstruo: 'temas/pokemon/tab-partida.png', pokebola: 'temas/pokemon/tab-cubo.png' },
  iconos: { cal: 'img:entrenador', sword: 'img:monstruo', cube: 'img:pokebola' },
  oscuro: { fondo: '#110e21', panel: '#18142c', texto: '#ffeeff', apagado: '#c9bfe0', acento: '#c23a1c', destacado: '#ffe673', info: '#a4d5ff', linea: '#8a80b4', dorado: '#ffe673', rojo: '#c23a1c', celeste: '#a4d5ff', ...consola },
  claro: { fondo: '#def0be', panel: '#ffeeff', texto: '#181010', apagado: '#4a3f52', acento: '#b5300f', destacado: '#ffd23c', info: '#1c4f96', linea: '#181010', dorado: '#ffd23c', rojo: '#b5300f', celeste: '#1c4f96', ...consola },
  estilo: `
.app{--dsz:1;--r:0;--bw:2px;--num:"Pokemon Rojo",monospace;--v:#18142c;--t:#ffeeff;--caja:var(--img-caja-noche);--escena:var(--img-verde);--lado:66% 0;--borde:drop-shadow(1px 0 #ffeeffb0) drop-shadow(-1px 0 #ffeeffb0) drop-shadow(0 -1px #ffeeffb0);--velo:linear-gradient(#0d0a24b8,#0d0a2480 60%,#0d0a24a8);
  --doble:0 0 0 2px var(--t),0 0 0 4px var(--v),0 0 0 6px var(--t);--boton:inset 2px 2px 0 #ff9a62,inset -2px -2px 0 #7a1d08,0 0 0 2px #181010;
  background:var(--img-suelo-noche) 0 0/32px;image-rendering:pixelated}
.app[data-mode=light]{--v:#ffeeff;--t:#181010;--caja:var(--img-caja);--velo:none;--borde:none;background:var(--img-suelo) 0 0/32px}
.app::after{background:none}

.bar{background:var(--v);border-bottom:0;box-shadow:0 2px 0 #181010,0 4px 0 var(--v),0 6px 0 var(--t)}
.bar .sky.city{background-image:var(--velo),var(--escena)!important;background-size:auto 224px;background-position:0 0,var(--lado);image-rendering:pixelated}
.bar h2,.bar .bart h2.fit{flex:0 1 auto;width:max-content;font:400 20px/1.2 var(--disp);color:var(--t);-webkit-text-stroke:0;text-transform:none;letter-spacing:0;text-shadow:none;background:var(--v);padding:7px 9px 5px;margin:6px;box-shadow:var(--doble)}
.bar .bart h2.fit{font-size:clamp(13px,calc((var(--w) - 40px) / (var(--n) * .86)),22px);line-height:1.15;max-height:none}
.barsub small{background:var(--v);color:var(--t);border:0;box-shadow:0 0 0 2px var(--t);padding:2px 8px;margin-left:2px}
.barico a{background:var(--v);color:var(--t);border:0;border-radius:0;box-shadow:0 0 0 2px var(--t)}
.barico a.on{background:#c23a1c;color:#fff}
.ticker{background:var(--v);border:0;border-radius:0;box-shadow:0 0 0 2px var(--t);color:var(--t)}
.ticker :is(b,span){color:var(--t);text-shadow:none}
.ticker i{color:var(--t)}
@media (max-width:480px){.tk-ad em{display:none}}
.ticker small{font:400 11px/1 var(--disp);letter-spacing:0;color:var(--a2t,#ffe673);background:none}
:is(.ticker svg,.wcrown,.prize svg){display:none}

:is(.card,.daycard,.deckbox,.hero,.total,.hiscore,.htab,.p9,.prize,.pideav,.mymatch){background:none;border:14px solid;border-image:var(--caja) 32 fill/14px;border-radius:0;box-shadow:none;padding:2px 4px;image-rendering:pixelated}
:is(.match,.timer,.hrow,.xf,.dlines,.mybal,.tr){background:var(--v);border:0;border-radius:0;box-shadow:inset 0 0 0 2px var(--v),0 0 0 2px var(--t)}
.sec,.sel-t,.dwhen,.tour-c h3{font:400 18px/1.3 var(--disp);letter-spacing:0;text-transform:none;color:var(--t);-webkit-text-stroke:0;text-shadow:none}
.sel-t{font-size:19px;margin-bottom:12px}
.sec :is(small,.mute,a){font:400 17px/1.15 var(--body);letter-spacing:0;color:var(--mute);text-shadow:none}
.lbl{font:700 17px/1.2 var(--body);letter-spacing:0;text-transform:none}
.bar .barsub :is(.chip,button,select){font:400 13px/1 var(--disp);letter-spacing:0;text-transform:none}
.bar .barsub button,.crown{background:#ffe673;color:#181010;border:0;border-radius:0;box-shadow:0 0 0 2px #181010}
.crown{font:400 12px/1 var(--disp);letter-spacing:0;text-transform:none}
.btn{font:400 16px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:#c23a1c;color:#fff;border:0;border-radius:0;box-shadow:var(--boton);text-shadow:none}
.ddjugar .btn{font-size:min(3.4vw,13px)}
.btn:active{transform:translateY(1px);box-shadow:inset 2px 2px 0 #7a1d08,0 0 0 2px #181010}
.btn.small{font-size:13px}
.btn.ghost{background:var(--v);color:var(--t);box-shadow:inset 0 0 0 2px var(--v),0 0 0 2px var(--t)}
.app:not([data-mode=light]) .btn:not(.ghost){box-shadow:inset 2px 2px 0 #ff9a62,inset -2px -2px 0 #7a1d08,0 0 0 2px #ffeeff}
:is(.seg2,.seg3) button,.chips button{border:0;border-radius:0;background:var(--v);color:var(--t);box-shadow:0 0 0 2px var(--t)}
:is(.seg2,.seg3){gap:10px;padding:2px}
.seg3 button{padding-inline:3px;font-size:13px!important}
:is(.seg2,.seg3) button{font:400 14px/1.2 var(--disp);letter-spacing:0;text-transform:none}
:is(.seg2,.seg3) button small{font:400 16px/1.1 var(--body);letter-spacing:0;color:var(--mute)}
[aria-pressed=true]:is(.chips button,.seg2 button,.seg3 button){background:#c23a1c!important;color:#fff!important}
:is(.seg2,.seg3) button[aria-pressed=true] small{color:#fff!important;opacity:1}
.hud{background:var(--v);color:var(--t);font:400 13px/1 var(--disp);letter-spacing:0;text-transform:none}
.trait button{background:var(--v);color:var(--t);border:0;border-radius:0;box-shadow:0 0 0 2px var(--t)}
.trait :is(.tl,.tv){font-size:17px}

.plgrid,html:not(.zoomfit) .plgrid{grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:14px;padding:6px}
.pl{position:relative;gap:0;padding:0 0 5px;border:0;border-radius:0;background:var(--v);box-shadow:var(--doble);overflow:visible}
.plhud{display:block;height:auto;min-height:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;order:2}
.plnm,html:not(.zoomfit) .plnm{display:block;min-width:0;padding:5px 3px 1px;font:400 13px/1.2 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:var(--t);text-shadow:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.plup,html:not(.zoomfit) .plup{position:absolute;left:0;top:0;z-index:2;padding:3px 4px 2px;border:0;background:var(--v);color:var(--t);font:400 10px/1 var(--num);letter-spacing:0;box-shadow:none}
.plup small{display:none}
.plst,html:not(.zoomfit) .plst{position:absolute;right:2px;top:2px;z-index:2;font:700 15px/1 var(--body);color:#181010;text-shadow:none}
.plp{order:1;flex:none;aspect-ratio:1;margin:0;border:0;outline:0;border-radius:0;overflow:hidden;background:radial-gradient(ellipse 46% 11% at 50% 90%,var(--p3,#7b7b94) 98%,#0000),var(--p2,#d5acb4);box-shadow:0 2px 0 var(--t)}
.app[data-mode=light] .plp{background:radial-gradient(ellipse 46% 11% at 50% 90%,var(--p2,#d5acb4) 98%,#0000),var(--p1,#efdfe5)}
.plp::after{background:none}
.plspr,.pl .plspr{inset:4% 4% 6%;width:auto;height:auto}
.pl .plspr .avtn{object-fit:contain;object-position:50% 100%}
.pl .plspr .plimg{inset:0;width:100%;height:100%;object-position:50% 25%}
.pl:has(.plimg) .plspr{inset:0}
.plps,html:not(.zoomfit) .plps{order:3;min-height:0;padding:0 3px;font:400 16px/1.05 var(--body);letter-spacing:0;word-spacing:0;text-align:center;color:var(--mute)!important;text-shadow:none;animation:none}
.plgrid .plps:empty{display:none}
.pl.empty{box-shadow:0 0 0 2px var(--linea,#8a80b4)}
.pl.empty .plp,.app[data-mode=light] .pl.empty .plp{background:var(--img-pokebola) 50% 50%/48px no-repeat;box-shadow:none;filter:none}
.pl.empty :is(.plnm,.plq){visibility:hidden}
.pl.empty .plps{position:absolute;left:0;right:0;bottom:8px;font:400 14px/1.2 var(--disp);color:var(--t)!important}
.pl.empty .plps:not(:empty)::before{content:"▶ "}
.pl:is(.sel,[aria-pressed=true]){box-shadow:0 0 0 2px var(--t),0 0 0 4px #ffe673,0 0 0 7px #c23a1c}
.pl.sel .plp,.plgrid .pl.listo .plp{border:0;box-shadow:0 2px 0 var(--t);animation:none}
.plgrid .pl.invita .plp{animation:none}
.plok{top:auto;left:0;right:0;bottom:0;font:400 12px/1 var(--disp);letter-spacing:0;text-transform:none;text-align:center;color:#fff;background:#2a7a3a;border:0;border-top:2px solid var(--t);padding:5px 0 4px;transform:none;box-shadow:none;animation:none}
.imready{font:400 17px/1.3 var(--disp);letter-spacing:0;text-transform:none}
.plbig{width:172px}
.plbig .plnm{font-size:18px}
.plbig .plup{display:none}
.plbig .plps{font-size:18px}
.avprev .plps{visibility:hidden}
.avprev .pl{padding-bottom:0}
:is(.av.big,.avimgs .fo button,.avimgs .fadd){border:0;border-radius:0;box-shadow:0 0 0 2px var(--t)}
.avimgs .fadd{background:var(--v);color:var(--t)}
.avimgs .on button{box-shadow:0 0 0 2px var(--t),0 0 0 5px #c23a1c}
.av .avsf{image-rendering:pixelated}

.start.attract{display:flex;flex-direction:column;align-items:center;gap:0;flex:none;padding:6px 0 4px;border:14px solid;border-image:var(--caja) 32 fill/14px;border-radius:0;background:none;box-shadow:none}
.start.attract::before{content:"";order:0;width:256px;height:112px;max-width:100%;background:var(--img-logo) 50%/contain no-repeat;image-rendering:pixelated}
.start.attract::after{content:"";order:2;width:184px;height:112px;margin:10px 0 0;background:var(--img-titulo) 50% 100%/contain no-repeat;image-rendering:pixelated}
.attract .marq{order:1;font:400 17px/1 var(--disp);letter-spacing:0;text-transform:none;color:var(--t);background:none;border:0;padding:4px 0 0;text-shadow:none}
.attract .marq i,.start.attract .ready,.attract .credit{display:none}
.attract .cta{order:3;width:auto;margin:12px 0 2px;white-space:nowrap;font:400 17px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:#c23a1c;color:#fff;border:0;border-radius:0;box-shadow:var(--boton);text-shadow:none}
.ready{font:400 19px/1.3 var(--disp);letter-spacing:0;text-transform:none;transform:none;color:var(--t);-webkit-text-stroke:0;text-shadow:none}
.hiscore p{font:400 18px/1.3 var(--body)}
.hiscore .hr:not(.top),.hiscore .hr:not(.top) *{color:var(--ink)}
:is(.hiscore,.htab) .hh{font:400 15px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t,#ffe673)}
.hiscore .hh a{font:400 17px/1 var(--body)}

.pside,.pside.opp,.pside.top{color:var(--t);--ink:var(--t);--mute:var(--t);padding:10px 14px;gap:4px;justify-content:center;background:var(--v)}
.app[data-mode=light] .pside{--mute:#4a3f52}
.pside::before{content:"";flex:none;width:112px;height:112px;align-self:flex-start;margin:0 0 -108px;filter:var(--borde);pointer-events:none;background:var(--pb) 50% 100%/100% no-repeat,radial-gradient(ellipse 48% 12% at 50% 90%,var(--p2) 98%,#0000);image-rendering:pixelated}
.pside:is(.opp,.top)::before{align-self:flex-end;background:var(--pf) 50% 100%/100% no-repeat,radial-gradient(ellipse 48% 12% at 50% 90%,var(--p2) 98%,#0000)}
.pside:has(.who .av>img:not(.avsf))::before{background:none}
.pside .tag{display:none}
.pside .who{align-self:flex-end;width:calc(100% - 124px);max-width:none;flex-wrap:wrap;gap:5px 9px;color:var(--t);flex:none}
.pside:is(.opp,.top) .who{align-self:flex-start}
.pside .who .av{display:none}
.pside .who .av:has(>img:not(.avsf)){display:block;position:absolute;left:-122px;top:2px;width:104px;height:104px;box-shadow:0 0 0 2px var(--t)}
.pside:is(.opp,.top) .who .av:has(>img:not(.avsf)){left:auto;right:-122px}
.pside .who .nm{flex:1 0 100%;max-width:100%;text-align:left;font:400 19px/1.3 var(--disp);letter-spacing:0;text-transform:none;color:var(--t);-webkit-text-stroke:0;text-shadow:none}
.pside .who .gm{min-height:32px;padding:5px 7px 3px;border:0;border-radius:0;background:var(--v);color:var(--t);font:400 13px/1 var(--num);box-shadow:0 0 0 2px var(--t)}
.pside .who .sale{min-height:32px;padding:5px 7px 3px;border:0;border-radius:0;background:var(--v);color:var(--t);font:400 11px/1 var(--disp);letter-spacing:0;box-shadow:0 0 0 2px var(--t)}
.pside .who .sale[aria-pressed=true]{background:#ffe673;color:#181010}
.pside .hp{display:block;position:relative;align-self:flex-end;width:calc(100% - 164px);height:14px;flex:none;box-sizing:border-box;margin:4px 0 8px;padding:2px;border:0;border-radius:7px;background:var(--v);box-shadow:0 0 0 2px var(--t);transform:none}
.pside:is(.opp,.top) .hp{align-self:flex-start;margin-left:40px}
.pside .hp::before{content:"PS";position:absolute;right:calc(100% + 6px);top:-1px;font:400 14px/1.2 var(--disp);color:var(--a2t,#ffe673)}
.pside .hp i{height:100%;border-radius:5px;background:#4aa45a;transition:width .5s steps(16)}
.pside .hp.media i{background:#d5a400}
.pside .hp.poca i{background:#d55231}
.pside:has(.clk) .who{flex-wrap:nowrap;gap:6px}
.pside:has(.clk) .who .nm{flex:1 1 0;font-size:15px}
.pside:has(.clk) .hp{margin-bottom:3px}
.pside .clk,.pside.top .clk{position:relative;z-index:1;align-self:flex-end;flex-direction:row;justify-content:space-between;gap:8px;width:calc(100% - 124px);min-width:0;padding:5px 8px 3px;border:0;background:var(--v);color:var(--t);box-shadow:0 0 0 2px var(--t)}
.pside:is(.opp,.top) .clk{align-self:flex-start}
.pside .clk span{font:400 17px/1.1 var(--num)}
.pside .clk small{font:400 15px/1 var(--body);text-align:right}
.pside .clk.act{background:#ffe673;color:#181010}
.pside .clk.out{background:#a82f13;color:#fff}
.pside .n,.pside.opp .n{font:400 64px/1 var(--num);letter-spacing:-.02em;color:var(--t);-webkit-text-stroke:0;text-shadow:none}
.pside.opp .n{font-size:48px}
.pside .n .delta{font:400 18px/1 var(--num);color:#ff9a8a;-webkit-text-stroke:0;text-shadow:none;top:-4px}
.pside .n .delta.up{color:#7fd08c}
.app[data-mode=light] .pside .n .delta{color:#b5300f}
.app[data-mode=light] .pside .n .delta.up{color:#1f6b2e}
.pside .vidas{font:400 17px/1.1 var(--body);color:var(--mute)}
.pside .vidas b{color:var(--t)}
.lrow{position:relative;z-index:1;grid-template-columns:64px 1fr 64px}
.pside .who{position:relative;z-index:1}
.lb,.lrow .lb:last-child,.pside.opp .lb{width:58px;height:58px;border-radius:50%;border:0;color:#fff;font:400 26px/1 var(--num);background:radial-gradient(circle at 38% 30%,#d2568c,#a42a62 52%,#7c1a48);box-shadow:0 0 0 3px #181010,2px 4px 0 2px #0006}
.lb:active{transform:translateY(2px);box-shadow:0 0 0 3px #181010}
.app:not([data-mode=light]) .lb{box-shadow:0 0 0 2px #ffeeff}
.pb{border:0;border-radius:0;background:var(--v);color:var(--t);font:400 18px/1 var(--num);box-shadow:0 0 0 2px var(--t)}
.pside .pz .pl{display:block;padding:0;border:0;background:none;box-shadow:none;font:700 17px/1.1 var(--body);color:var(--t)}
.pside .pips i{width:14px;height:14px;border:0;border-radius:0;background:var(--img-bola) center/contain no-repeat;image-rendering:pixelated}
.pside .pips i.on{background:var(--img-bola-mal) center/contain no-repeat}
.pside.ko::before{animation:pkcae .5s steps(8) both}
@keyframes pkcae{to{transform:translateY(60%);clip-path:inset(0 0 100% 0)}}
.pside.ko .n{opacity:1;color:#d55231}
.kobox{bottom:14%;border:14px solid;border-image:var(--caja) 32 fill/14px;padding:4px;image-rendering:pixelated}
.kobox .kot{font:400 21px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:none;color:var(--t);-webkit-text-stroke:0;text-shadow:none;transform:none;padding:0}
.kogg{font:400 18px/1 var(--body);color:var(--mute);-webkit-text-stroke:0}
.ctl{background:var(--v);border-block:2px solid var(--t);box-shadow:inset 0 2px 0 var(--v),inset 0 4px 0 var(--t),inset 0 -2px 0 var(--v),inset 0 -4px 0 var(--t);padding-block:12px;gap:8px}
.tool{background:var(--v);border:0;border-radius:0;box-shadow:0 0 0 2px var(--t)}
.tool small{font:700 13px/1 var(--body);letter-spacing:-.02em;color:var(--t)}
.tool.ok{background:#c23a1c;color:#fff}
.tool.ok b{font:400 15px/1 var(--num)}
.tool.ok small{color:#fff}
.led{background:none;border:0;box-shadow:none;min-width:84px;padding:0}
.led small{font:400 11px/1 var(--disp);letter-spacing:0;color:var(--mute)}
.led b{font:400 17px/1 var(--num);letter-spacing:0;color:var(--t);text-shadow:none}
.syncrow{background:var(--v);color:var(--t);border-bottom:2px solid var(--t);font-size:16px}
.syncrow .dot{font:700 14px/1 var(--body);letter-spacing:0}
.syncrow .libro{font:700 14px/1 var(--body);letter-spacing:0;border:0;border-radius:0;background:var(--v);color:var(--t);box-shadow:0 0 0 2px var(--t)}

.vsx{padding:14px 14px 18px;grid-template-rows:auto auto auto auto auto;align-content:center;row-gap:14px}
.vsbg{opacity:1;background:var(--v)}
.vst,.vsseed{font:400 13px/1.3 var(--disp);letter-spacing:0;text-transform:none;background:var(--v);color:var(--t);border-radius:0}
.vsd{flex-direction:row;align-items:flex-end;gap:10px;width:100%;max-width:440px}
.vsd.r{grid-row:2;flex-direction:row-reverse;justify-self:end}
.vsd.l{grid-row:3;align-self:end}
.vsav{flex:none;width:min(224px,52vw,27vh);filter:var(--borde);height:auto;aspect-ratio:1;border:0;box-shadow:none;background:var(--pb) 50% 100%/100% no-repeat;image-rendering:pixelated}
.vsd.r .vsav{background:var(--pf) 50% 100%/100% no-repeat,radial-gradient(ellipse 48% 10% at 50% 92%,var(--p2) 98%,#0000)}
.vsav .av:has(.avsf){visibility:hidden}
.vsn{flex:1;min-width:0;margin:0 0 14px;padding:0 0 9px 8px;font:400 19px/1.3 var(--disp);letter-spacing:0;text-transform:none;color:var(--t);-webkit-text-stroke:0;text-shadow:none;border:solid var(--t);border-width:0 0 4px 4px}
.vsd.l .vsn{padding:0 8px 9px 0;text-align:right;border-width:0 4px 4px 0}
.vsn::after{content:"";display:block;height:12px;margin:6px 4px 0;border-radius:6px;background:#4aa45a;box-shadow:0 0 0 2px var(--v),0 0 0 4px var(--t)}
.vsmark{display:none}
.vsf{grid-row:4;justify-self:stretch;margin:0;padding:8px 6px;border:16px solid;border-image:var(--caja) 32 fill/16px;font:400 22px/1.3 var(--disp);letter-spacing:0;color:var(--t);-webkit-text-stroke:0;text-shadow:none;text-align:left;transform:none;image-rendering:pixelated}
.vsseed{grid-row:5;justify-self:end;background:none;margin-top:10px}
.vsseed::after{content:" ▼"}
.wx{background:var(--v)}
.rays{opacity:0}
.wt,.wadmin{font:400 18px/1.3 var(--body);letter-spacing:0;text-transform:none;border-radius:0;background:var(--v);color:var(--t);box-shadow:0 0 0 2px var(--t)}
.wav{width:200px;height:200px;margin-top:22px;border:0;box-shadow:var(--doble);background:var(--v)}
:is(.vsav,.wav) .avmg{transform:none}
.wname,.wword{font-family:var(--disp);letter-spacing:0;text-transform:none;transform:none;-webkit-text-stroke:0;text-shadow:none}
.wname{font-size:30px;margin-top:14px;color:var(--t)}
.wword{font-size:21px;color:var(--a2t,#ffe673)}
.wx .hint{color:var(--mute)}
.roll3d:not(.crit){background:var(--img-suelo-noche) 0 0/32px}
.roll3d:not(.crit)::before{opacity:.4}
.rbar button,.rbar button:last-child{border:0;border-radius:0;background:#18142c;color:#ffeeff;box-shadow:0 0 0 2px #ffeeff}
.rbar button[aria-pressed=true],.rbar button[aria-pressed=true] small{background:#c23a1c!important;color:#fff!important}
.rhint,.roll3d .rres small{color:#c9bfe0}
.rres b,.dcount b,.mmp b{font-family:var(--num);letter-spacing:0}
.roll3d:not(.crit):not(.fail) .rres b{font-size:60px;color:#ffeeff;-webkit-text-stroke:0;text-shadow:4px 4px 0 #c23a1c}

.mmt{font:400 14px/1.2 var(--disp);letter-spacing:0;text-transform:none}
.mmgo{font:400 14px/1.2 var(--disp);letter-spacing:0;text-transform:none;background:#c23a1c;border:0;border-radius:0;box-shadow:var(--boton);color:#fff}
.mmv i{font:400 13px/1 var(--disp)}
.match .vs{font:400 15px/1.1 var(--disp);-webkit-text-stroke:0;text-shadow:none}
.match .vs .sc{font:700 16px/1.1 var(--body)}
.mybal,.xa,.dcount,.timer strong,.lst b{font-family:var(--num);letter-spacing:0}
.timer strong{font-size:20px}
.xa{font-size:14px}
:is(.curve small,.dli .cmc,.mana,.rbar button small,.alsor button small,.rres small,.start small){font-family:var(--body);font-weight:700;font-size:15px;letter-spacing:0}
.p9t{text-shadow:none;font:400 15px/1.2 var(--disp);letter-spacing:0;text-transform:none;color:var(--a2t,#ffe673)}
.prize{color:var(--t)}
.prize .lbl{color:var(--a2t,#ffe673)}
.rk .w{font:400 15px/1 var(--num)}
.campeones .ca .y{font:400 13px/1 var(--num)}
:is(.neg,.mybal.neg,.err,.timer strong,.rk .w){color:#ff9a8a}
.toast{background:var(--v);color:var(--t);border:0;border-radius:0;box-shadow:var(--doble)}
.toast.bad{background:#a82f13;color:#fff}

.tabs{background:var(--v);border-top:2px solid var(--t);box-shadow:inset 0 2px 0 var(--v),inset 0 4px 0 var(--t)}
.tabs a{font:400 12px/1 var(--disp);letter-spacing:0;text-transform:none;color:var(--mute);padding:11px 0 8px}
.tabs a :is(svg,img){width:32px;height:32px;margin:0 auto 5px;image-rendering:pixelated;filter:grayscale(1) opacity(.65)}
.tabs a.on{color:var(--t)}
.tabs a.on :is(svg,img){filter:none;animation:pkanda .5s steps(2) 3}
@keyframes pkanda{50%{transform:translateY(-3px)}}

.app[data-mode=light]{--a1t:#a02a0c;--a2t:#7a4a00;--a3t:#1c4f96;--okt:#1f6b2e}
.app[data-mode=light] .hint{color:var(--mute)}
.app[data-mode=light] .syncrow .dot{color:var(--okt)}
.app[data-mode=light] .syncrow .dot.off{color:var(--a1t)}
.app[data-mode=light] .syncrow .ev{color:var(--t)}
.app[data-mode=light] .match .vs{color:var(--a1t)}
.app[data-mode=light] :is(.lbl,.link,.mtag,.more>summary,.how a,.mute a,.mmt){color:var(--a3t)}
.app[data-mode=light] :is(.timer strong,.win,.neg,.mybal.neg,.err,.mid2 .clock,.rk .w){color:var(--a1t)}
.app[data-mode=light] :is(.st-available,.mybal.pos,.imready){color:var(--okt)}
.app[data-mode=light] .hiscore .hr.top,.app[data-mode=light] .hiscore .hr.top *{color:var(--a2t)}
@media (max-height:820px){
.pside,.pside.opp,.pside.top{padding:5px 12px;gap:1px}
.pside::before{width:84px;height:84px;margin-bottom:-85px}
.pside .who{width:calc(100% - 94px);flex-wrap:nowrap;gap:5px}
.pside .who .nm{flex:1 1 0;font-size:15px;line-height:1.2}
.pside .who :is(.gm,.sale){min-height:30px;padding-inline:5px}
.pside .who .av:has(>img:not(.avsf)){width:78px;height:78px;left:-92px}
.pside:is(.opp,.top) .who .av:has(>img:not(.avsf)){left:auto;right:-92px}
.pside .hp{width:calc(100% - 134px);height:12px;margin:3px 0 18px}
.pside.opp .hp{margin-bottom:12px}
.pside:has(.clk) .hp{margin-block:2px 0}
.pside .clk,.pside.top .clk{width:calc(100% - 94px);padding:3px 7px 1px}
.pside .clk small{font-size:14px}
.pside .n{font-size:48px}
.pside.opp .n{font-size:38px}
.lb,.lrow .lb:last-child,.pside.opp .lb{width:46px;height:46px;font-size:21px}
.ctl{padding-block:8px}
.pside .pips i{width:12px;height:12px}
}
@media (max-height:700px){.start.attract::before{height:84px}.start.attract::after{height:84px}}
@media (max-width:380px){.ctl{gap:5px;padding-inline:7px}.led{min-width:66px}.led small{font-size:10px}.led b{font-size:15px}}
@media (min-width:700px){.pside,.pside.opp,.pside.top,.vsx{padding-inline:calc(50% - 250px)}}
.org.panel button{font-size:11px;letter-spacing:-.3px}.org.casillas button{font-size:11px;letter-spacing:-.3px}.org.tira .boleto{font-size:12px;letter-spacing:-.3px}.org.panel button small{font-size:15px}
@media (max-width:640px){.mesa8 .plnm,html:not(.zoomfit) .mesa8 .plnm{font-size:11.5px;padding-inline:1px}}
.plq b{visibility:visible;background:none;padding:0;font:400 12px/1.05 var(--disp);color:var(--t);text-shadow:none;animation:none}.pl.empty .plq{justify-content:flex-end;font-size:0}.pl.empty .plq b::before{content:"▶"}
`,
  secciones: {
    partida: { oscuro: {}, estilo: '.app{--escena:var(--img-carmin);--lado:41% 0}' },
    cubo: { oscuro: {}, estilo: '.app{--escena:var(--img-celeste);--lado:43% 0}' },
  } };
