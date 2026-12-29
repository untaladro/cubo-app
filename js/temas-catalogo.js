// Catálogo de piezas de la app, para que una IA sepa qué tocar con la hoja de estilo del tema.
// Cada selector se puede usar tal cual en "estilo"; el tema los mete solo adentro de la app.
export const CATALOGO = [
  ['Toda la app', [
    ['.app', 'La app entera. Atributos: data-sec (iasejuega | partida | cubo según la pestaña; no está en Gente, Ajustes ni Copa), data-mode (dark | light), data-skin (la base elegida).'],
    ['.sky', 'Capa de fondo detrás de todo (en la base arcade, la ciudad). Se le puede poner una imagen: background: var(--img-fondo) center/cover.'],
    ['.body', 'La zona con scroll de cada pantalla, entre la barra de arriba y las pestañas.'],
    ['.card', 'Tarjeta / recuadro de contenido (la pieza que más se repite).'],
    ['.sec, h3.sec, h4.sec', 'Títulos de sección dentro de una pantalla.'],
    ['.lbl', 'Rótulo chico (encima de campos y bloques).'],
    ['.hint, .mute', 'Texto de ayuda / texto apagado.'],
    ['.btn', 'Botón principal. .btn.ghost es el secundario (sin relleno). .btn.small el chico.'],
    ['.link, .aslink', 'Botón con aspecto de link.'],
    ['.seg2, .seg3', 'Selector de 2 o 3 opciones (botones con aria-pressed=true en el elegido).'],
    ['.org', 'Grupo de botones con ícono (.org.panel = el panel del cubo, 4 por fila; .org.casillas = día, sede y gente: button.ok ya está, button.falta no). Adentro: svg, b, small.'],
    ['.org.tira .boleto', 'Boleto de cada fecha que viene, arriba de la mesa (aria-pressed=true = el que se mira; .bdia = el día, .bque = quién va, .fichas i.on = los que ya pueden).'],
    ['.sello b', 'Sello que cae cuando un cubo sale o se confirma.'],
    ['.chips', 'Fila de fichitas para elegir jugadores (button[aria-pressed=true] = elegido).'],
    ['input, textarea', 'Campos de texto.'],
    ['.desp-b', 'Desplegable (el botón). Su lista abierta es .desp-l, con opciones button (la elegida tiene aria-selected=true).'],
    ['.overlay', 'Fondo oscuro de las ventanas que se abren encima.'],
    ['.toast', 'Aviso que aparece arriba un ratito (.toast.bad = error).'],
    ['.sincon', 'Franja de arriba cuando no hay conexión y se ve lo último guardado.'],
  ]],
  ['Barra de arriba y pestañas', [
    ['.bar', 'Barra de arriba de cada pantalla.'],
    ['.bar h2', 'Título de la pantalla.'],
    ['.bar small, .barsub', 'Subtítulo debajo del título.'],
    ['.barico a', 'Botones cuadrados de arriba a la derecha (Copa, Gente, Ajustes). a.on = la pantalla abierta.'],
    ['.ticker', 'Cinta debajo de la barra con el Admin y el puntero de la Copa.'],
    ['.tk-sup', 'Contador de anotados al cubo (b = "5/8", b.full con la mesa llena). Escondido salvo que el tema lo muestre (display:flex).'],
    ['.crown', 'Etiqueta de corona / destacada.'],
    ['.tabs', 'Barra de pestañas de abajo (iasejuega, Partida, Cubo). Se puede mover arriba con order u otro diseño.'],
    ['.tabs a', 'Cada pestaña (ícono svg + nombre). a.on = la elegida.'],
  ]],
  ['Entrada (login)', [
    ['.pl', 'Panel de jugador estilo "elegí tu personaje" (se usa en el login y en la mesa del cubo).'],
    ['.pl .plp', 'El retrato dentro del panel. .plspr = el dibujo del cubero.'],
    ['.plnm, .plps, .plst, .plup', 'Textos del panel: nombre, subtítulo (PRESS START / READY…), estado, etiqueta 1UP.'],
    ['.pinbox span', 'Los 4 cuadraditos del PIN (span.on = ya tipeado).'],
    ['.pad button', 'Teclado numérico del PIN (button.hit = recién tocado).'],
  ]],
  ['iasejuega (organización)', [
    ['.attract', 'Cartel grande "PUSH START" cuando no hay cubo programado (adentro: .marq, .ready, .cta, .credit).'],
    ['.hiscore', 'Tabla HI-SCORE de la Copa en la portada (.hh = encabezado).'],
    ['.mesa8, .plgrid', 'La mesa del cubo: grilla de paneles de los anotados.'],
    ['.plgrid .pl.listo .plp', 'Panel de alguien que ya marcó READY. .plok = el sello READY encima.'],
    ['.plgrid .pl.invita .plp', 'Mi panel titilando para que marque READY.'],
    ['.listos', 'Bloque con cuántos están listos y el botón del organizador.'],
    ['.vote', 'Votación de fechas.'],
    ['.shop', 'Lista del asado (li.done = comprado; .chk = tilde).'],
    ['.xfers, .payq, .xpay', 'Gastos: quién le debe a quién y botón de pagado.'],
  ]],
  ['Partida (torneo y partida en vivo)', [
    ['.mymatch', 'Tarjeta de "mi partida" del torneo (.mmt título, .mmp jugadores, .mmgo botón).'],
    ['.stand .st', 'Fila de la tabla de posiciones (.pos puesto, .nm nombre).'],
    ['.match', 'Una partida en la lista de la ronda.'],
    ['.ctl', 'Consola de la partida en vivo (la franja de controles).'],
    ['.tool', 'Cada botón de la consola. .tool.ok = el botón dorado de confirmar.'],
    ['.syncrow', 'Franja de estado de la conexión (.dot = luz; .dot.off sin señal) y el botón 📖 REGLAS (.libro).'],
    ['.pside', 'Mitad de cada jugador en la partida en vivo (.who = nombre, .tag = etiqueta).'],
    ['.rbar button', 'Botones grandes para cargar el resultado.'],
    ['.vs', 'Pantalla VS antes de una partida (.vsbg fondo, .vsav retratos, .vsn nombres, .vsf texto ¡FIGHT!, .vsx la X).'],
    ['.roll3d, .rres', 'Tirada de dado animada y su resultado grande. .crit = tirada máxima.'],
    ['.dicerow', 'Fila de botones D6 / D20 / Moneda.'],
    ['.dd', 'Juego Daditos (todas sus piezas empiezan con .dd). Colores de la mesa: .dd{--pano (paño), --madera (borde), --vaso (cubilete)}.'],
    ['.ddpano, .ddj, .ddglobo, .ddmios, .ddvaso', 'Daditos: la mesa vista desde arriba, cada jugador en su silla, el globito con lo que cantó y tu cubilete (.ddmios.ver = levantado).'],
  ]],
  ['Cubo (cartas)', [
    ['.p9', 'Vitrina POWER 9 (.p9t título, .p9r fila de cartas).'],
    ['.pgrid', 'Grilla de cartas del cubo.'],
    ['.mana', 'Filtros por color (botones con el número de cartas).'],
    ['.ficha', 'Ficha de una carta abierta (.ficha-h encabezado, .ficha-cara imagen, .girar botón de dar vuelta, .cerrar).'],
  ]],
  ['Copa, Gente y Ajustes', [
    ['.cuptabs', 'Selector Copa / Histórico / Liga.'],
    ['.rank .rk', 'Fila del ranking (.bars i = barritas de partidas).'],
    ['.prize', 'Premio / trofeo de la Copa.'],
    ['.ghosts', 'Grilla de jugadores del historial que todavía no entraron.'],
    ['.tour', 'Recorrido de bienvenida (4 pantallas).'],
  ]],
];

// Variables que el estilo puede usar (además de las de color de la ficha):
export const VARIABLES = [
  ['--bg --panel --ink --mute --a1 --a2 --a3 --line', 'fondo, panel, texto, apagado, acento, destacado, info, línea (de la paleta)'],
  ['--disp --body', 'fuente de títulos y de texto'],
  ['--r --bw', 'radio de las esquinas y grosor de bordes de la base'],
  ['--img-NOMBRE', 'cada imagen de la ficha, lista para background: var(--img-NOMBRE)'],
];

export const catalogoTexto = () => CATALOGO.map(([g, l]) => `### ${g}\n` + l.map(([s, d]) => `- \`${s}\`: ${d}`).join('\n')).join('\n\n')
  + '\n\n### Variables\n' + VARIABLES.map(([v, d]) => `- \`${v}\`: ${d}`).join('\n');
