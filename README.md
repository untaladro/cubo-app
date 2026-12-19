# App del Cubo

App web (PWA) para organizar los cubos del grupo: fechas, anotados, sedes, drafts y pairings, copa anual (Cucopa), asado y gastos.

## Estado

Etapa de diseño. Todavía no hay app funcionando: solo mockups y datos históricos.

| Carpeta | Qué hay |
| --- | --- |
| `mockups/` | Mockups interactivos de 7 pantallas, con temas Arcade, Torneo y Mesa, modo claro/oscuro y sonidos 8-bit |
| `historial/` | Resultados de la Cucopa 2025 y 2026 (ganadores y finalistas), listos para importar |

La especificación completa vive en un documento aparte (App del Cubo — Especificación).

## Ver los mockups

Con GitHub Pages activado, la raíz del sitio redirige a `mockups/`. Localmente, abrir `mockups/index.html` en el navegador.

## Historial

Una fila por resultado: `anio, jugador, resultado, participantes, con_comillas[, cupanchito], nota`.

- `resultado`: `ganador`, `finalista`, `descalificado` o `baneo_por_bobo`.
- `con_comillas`: cubo de un solo draft, sin gran final.
- `cupanchito`: cubo de 5 jugadores.

## Etapas

1. Organización: usuarios, fechas, pantalla de selección, sedes.
2. Torneo y copa: pairings, resultados, final, Cucopa.
3. Asado y gastos.
4. Companion: vida, dados, timers.
5. Colecciones: Cubo Original, Cuchori, Cubreas.
