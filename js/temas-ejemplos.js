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
  // Prueba: tres facciones de ciencia ficción, una por pestaña. Solo colores y fuentes, sin logos ni arte.
  starcraft: { formato: 1, nombre: 'Sector Koprulu', base: 'torneo', fuentes: { titulos: 'Orbitron', texto: 'Rajdhani' }, tamano_texto: 18,
    oscuro: { fondo: '#05080d', panel: '#0f1822', texto: '#dce8f2', apagado: '#8597a8', acento: '#2f7fd1', destacado: '#8fd3ff', info: '#5fe0c0', linea: '#2b4a66',
      contorno: '#000000', texto_consola: '#dce8f2', consola: '#0f1822', consola_borde: '#2b4a66', consola_arriba: '#132233', consola_abajo: '#060b12',
      consola_boton: '#1d3550', consola_boton2: '#122338', consola_luz: '#4f7fae', consola_sombra: '#050a10', consola_apagado: '#8597a8', tarjeta: '#0f1822', tarjeta2: '#17263a' },
    secciones: {
      // Terran: acero, óxido y amarillo de advertencia
      iasejuega: { oscuro: { fondo: '#0b0f14', panel: '#1a222b', texto: '#e6eaee', apagado: '#8e9aa6', acento: '#c8501e', destacado: '#f2b233', info: '#7fb2e0', linea: '#56626e',
        tarjeta: '#1a222b', tarjeta2: '#2a3440' } },
      // Protoss: oro y energía celeste
      partida: { oscuro: { fondo: '#070b18', panel: '#121a33', texto: '#eef3ff', apagado: '#9aa8cc', acento: '#2a9df4', destacado: '#f5c542', info: '#5ff3ff', linea: '#c9a43a',
        consola: '#121a33', consola_borde: '#c9a43a', consola_arriba: '#1a2650', consola_abajo: '#070b18', consola_boton: '#203070', consola_boton2: '#152150',
        consola_luz: '#5ff3ff', consola_sombra: '#05081a', consola_apagado: '#9aa8cc', texto_consola: '#eef3ff', tarjeta: '#121a33', tarjeta2: '#1f2d5c', ok: '#5ff3ff', dorado: '#f5c542' } },
      // Zerg: violeta orgánico y verde ácido
      cubo: { oscuro: { fondo: '#0e0510', panel: '#22102a', texto: '#f3e6f2', apagado: '#b593b4', acento: '#a0207a', destacado: '#c6ff3d', info: '#ff6fae', linea: '#5a1e55',
        tarjeta: '#22102a', tarjeta2: '#3a1640', ok: '#c6ff3d' } },
    },
    textos: { ready: 'EN POSICIÓN', listo: '¿LISTO?', esperando: 'EN CAMINO', pelea: '¡A LA CARGA!' } },
};
