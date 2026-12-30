# App del Cubo

App web (PWA, se instala en el celu) para organizar los cubos del grupo: fechas, anotados, sedes, drafts y pairings, partida compartida, copa anual (Cucopa).

Sitio: https://untaladro.github.io/cubo-app/ · Mockups originales: `/mockups/`

## Qué hace hoy

- **Ingreso con apodo + PIN.** El primero en entrar queda activo; los demás esperan que cualquier activo los apruebe (pestaña Gente).
- **Cubo.** Proponer fechas y votarlas, grilla de 8 + "También vienen", anotar a alguien sin app, sedes (cualquiera propone la casa de otro, el dueño la marca disponible), confirmar con día + sede + 5 anotados. Reloj por ronda o de ajedrez.
- **Varios cubos a la vez.** Uno por día. Con un cubo ya armado, proponer otra fecha crea un cubo "propuesto": los que tocan "Puedo" ocupan un lugar y, con 5, sale. En la portada va el más próximo que ya tiene gente; los demás quedan arriba, como boletos, y toman su lugar cuando ese se juega. Un día del mismo finde es otra opción para el mismo cubo.
- **El panel del cubo.** Debajo de los anotados, tres casillas (día, sede y gente) se prenden cuando están, y con las tres el cubo se confirma. Más abajo, un botón para cada cosa: asado, gastos, fotos, sumar, proponer, cucampo, ajustes y registro. Tu nombre en ese cubo se cambia tocando tu panel.
- **Cucampo.** Un campamento de varios días: se vota la fecha, cada uno marca qué días va, el cubo de cada día se abre solo y los gastos van en una sola cuenta. No frena al cubo que se esté armando.
- **Gastos.** Cada gasto se divide en partes iguales, por partes, por porcentaje o con montos a mano (y en un cucampo, también por día o por noche). Quien armó el cubo elige la forma de toda la cuenta, y cada gasto puede tener la suya.
- **Torneo.** Drafts con primera ronda al azar o por asiento, suizo sin revanchas, bye rotativo, posiciones (puntos, OMW%, GW%), final entre ganadores de draft, cierre con categoría (cubo, con comillas, cupanchito).
- **Partida.** La ven solo los dos jugadores, sincronizada entre ambos celulares: vida, veneno, reloj de ajedrez, games, dados y moneda. Al final se carga el resultado.
- **Copa.** Ranking anual (cubos ganados; desempate por tamaño y finales), historial 2025–2026, premio anual.
- **Gente.** Aprobar ingresos, avatar, alias/CBU, oscuro/claro, sonido, tema (cada uno el suyo; el Admin y los mods pueden ponerlo para todos).

Pendiente: listas de las colecciones del grupo y propuestas/vetos de cartas, varias mesas, Elo, mazo ganador con foto.

## Puesta en marcha (una vez)

1. Crear un proyecto en [Supabase](https://supabase.com) (plan gratis).
2. Authentication → Sign In / Providers → Email → desactivar **Confirm email**.
3. SQL Editor → pegar y correr, en orden, los archivos de `supabase/migrations/` (o `npx supabase db push` con el proyecto vinculado).
4. Project Settings → API → copiar **Project URL** y la clave **anon / publishable** en `js/config.js`. Son públicas por diseño: la seguridad la dan las políticas RLS del esquema. La contraseña de la base no va en ningún lado del repo.

Mientras `js/config.js` esté vacío, el sitio muestra "Falta conectar el servidor".

## Desarrollo

Cambios a la base: cada uno es una migración nueva en `supabase/migrations/` (`npx supabase migration new <nombre>`). La configuración del proyecto está en `supabase/config.jsonc`.


Sin build: módulos ES, Preact + htm y supabase-js vendorizados en `vendor/`.

```
python3 -m http.server 8765        # servir la raíz
node tests/version.test.mjs        # antes de publicar: ¿subió el número de versión?
node tests/logic.test.mjs          # pairings, posiciones, copa
node tests/e2e.cjs /tmp/capturas   # flujo completo con un Supabase falso (Playwright)
node tests/dbz.cjs /tmp/dbz         # avatares del tema Dragon Ball Z
node tests/sf.cjs /tmp/sf           # avatares del tema Street Fighter
node tests/magic.cjs /tmp/magic     # tema Magic 93/94: criaturas y marcos
node tests/pokemon.cjs /tmp/pokemon # tema Pokémon Rojo/Azul: los 151 y la partida como combate
node tests/diablo.cjs /tmp/diablo  # tema Diablo II: los 83 personajes animados y la vida en la esfera
node tests/zodiaco.cjs /tmp/zodiaco  # tema Caballeros del Zodíaco: los 123 personajes, sus casas y la vida en el reloj de fuego
node tests/chuku.cjs /tmp/chuku  # tema Tierra Cúbica: los 26 personajes, la vida en el muro de hielo, las dosis y la derrota
node tests/cumples.cjs /tmp/cumples    # cumpleaños y cucumple (SKIN=starcraft MODO=light)
node tests/varios.cjs /tmp/varios      # varios cubos a la vez: proponer, juntar 5, sale y vuelve el otro
node tests/cucampo.cjs /tmp/cucampo    # el cucampo, de la propuesta al registro (SKIN=dbz MODO=light)
node tests/gastos.cjs /tmp/gastos      # todas las formas de dividir los gastos
node tests/contraste.cjs            # que todo se lea en un tema (TEMA=dbz MODO=light; PARTE=2 para VS, victoria, Liga e Histórico)
node tests/sin-senal.cjs            # abrir sin señal, con señal lenta y con la sesión vencida
node tests/globito.cjs              # el globito del ícono con los avisos sin ver (con avisos de verdad)
NODE_OPTIONS="-r ./tests/como-iphone.cjs" node tests/e2e.cjs  # cualquier prueba, como en un iPhone con la app instalada
node tests/ensayo5.cjs /tmp/ens 5    # un cubo entero con pocos jugadores (4 a 7)
bash tests/db/correr.sh              # la base: permisos, reglas y dos celus haciendo lo mismo a la vez (Postgres local)
```

**Versiones.** El número está en `js/app.js` (`VERSION`) y en `version.json`, junto con una línea que dice qué trae: es lo que muestra el cartel de versión nueva. Después de tocar la app se corre `node tools/firmar.mjs`, que anota ahí la firma de cada archivo: con eso el celu baja solo lo que cambió y no guarda mezclas.
El tercer número sube con arreglos y el segundo con cosas nuevas; la 1.0.0 queda para cuando esté bien probada entre varios. Los cambios chicos se juntan en una misma versión.

| Carpeta | Qué hay |
| --- | --- |
| `js/` | `app.js` (pantallas), `logic.js` (pairings y ranking), `db.js` (Supabase), `ui.js` (avatares, íconos, sonidos) |
| `supabase/` | Esquema con RLS, funciones y realtime; carga del historial |
| `historial/` | Resultados 2025 y 2026 en CSV |
| `tests/` | Tests de lógica y E2E con backend falso |
| `mockups/` | Mockups interactivos de diseño |
