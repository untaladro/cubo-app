#!/usr/bin/env python3
"""Tema Pokémon Rojo/Azul: recorta las piezas del juego y las pinta con los colores del Super Game Boy.

Uso: python -I tools/pokemon.py CARPETA [figuras mapas piezas letras]
En CARPETA van: repo/r (github.com/pret/pokered: gfx, data, maps y constants), repo/fr (github.com/pret/pokefirered: graphics/fonts
y charmap.txt) y api/f y api/b (de github.com/PokeAPI/sprites, generation-i/red-blue/transparent: de ahí sale qué es fondo y qué no).
Pide Pillow, fontTools y brotli. Deja todo en temas/pokemon y las letras en fuentes/.
"""
import glob, os, re, sys
from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

S = os.path.abspath(sys.argv[1]); QUE = sys.argv[2:] or ['figuras', 'mapas', 'piezas', 'letras']
R, FR, API = S + '/repo/r/', S + '/repo/fr/', S + '/api/'
APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = APP + '/temas/pokemon/'; os.makedirs(T, exist_ok=True)

# Las paletas del Super Game Boy: cuatro colores de 5 bits, del claro al oscuro.
PAL = {}
for l in open(R + 'data/sgb/sgb_palettes.asm'):
    m = re.match(r'\s*RGB (.*?)\s*; (PAL_\w+)', l)
    if m and m[2] not in PAL:
        v = [int(x) * 255 // 31 for x in re.findall(r'\d+', m[1])]; PAL[m[2]] = [tuple(v[i:i + 3]) for i in range(0, 12, 3)]
nivel = lambda v: 3 - round(v / 85)  # 0 claro … 3 negro


def guarda(im, n):
    im.save(T + n, optimize=True); print(n, im.size, os.path.getsize(T + n) // 1024, 'KB')


def pinta(im, pal, alfa=None):
    p = PAL[pal] if isinstance(pal, str) else pal; g = im.convert('L').load(); o = Image.new('RGBA', im.size); q = o.load()
    for y in range(im.height):
        for x in range(im.width):
            q[x, y] = (*p[nivel(g[x, y])], 255 if alfa is None or alfa[x, y] else 0)
    return o


def afuera(im):
    """Lo blanco que toca el borde es fondo."""
    g = im.convert('L').load(); W, H = im.size; o = Image.new('L', im.size, 255); q = o.load()
    pila = [(x, y) for x in range(W) for y in (0, H - 1)] + [(x, y) for y in range(H) for x in (0, W - 1)]
    while pila:
        x, y = pila.pop()
        if 0 <= x < W and 0 <= y < H and q[x, y] and g[x, y] > 250:
            q[x, y] = 0; pila += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return o


def chica(im):
    """Pocos colores: un PNG con paleta pesa la mitad."""
    c = [k for _, k in im.convert('RGBA').getcolors(4096)]; vacio = (0, 0, 0, 0); c = [k for k in c if k[3]]; o = Image.new('P', im.size, len(c)); a, q = im.convert('RGBA').load(), o.load(); n = {k: i for i, k in enumerate(c)}
    for y in range(im.height):
        for x in range(im.width):
            q[x, y] = n[a[x, y]] if a[x, y][3] else len(c)
    o.putpalette([v for k in [*c, vacio] for v in k[:3]]); o.info['transparency'] = len(c); return o


DEX = re.findall(r'const DEX_(\w+)', open(R + 'constants/pokedex_constants.asm').read()); clave = lambda d: d.lower().replace('_', '')
archivos = lambda p: {re.sub(r'.*/|\.\w+$', '', f).lower().replace('.', ''): f for f in glob.glob(R + p)}

if 'figuras' in QUE:
    # Una hoja con los 151 de frente (56×56) y otra de espaldas (28×28: el juego descarta las últimas cuatro filas y columnas, y la muestra al doble), en cuatro grises: el teléfono les pone la paleta.
    F, K = archivos('gfx/pokemon/front/*.png'), archivos('gfx/pokemon/back/*.png'); f, k = Image.new('RGBA', (16 * 56, 10 * 56)), Image.new('RGBA', (16 * 28, 10 * 28))
    for i, d in enumerate(DEX):
        for hoja, lado, im, api in ((f, 56, Image.open(F[clave(d)]), 'f'), (k, 28, Image.open(K[clave(d) + 'b']).crop((0, 0, 28, 28)), 'b')):
            im = im.convert('L'); m = Image.open(f'{API}{api}/{i + 1}.png').convert('RGBA').getchannel('A'); m = m if lado == 56 else m.resize((48, 48), Image.NEAREST); caja = im.point(lambda v: 255 - v).getbbox(); b = m.getbbox()
            if (b[2] - b[0], b[3] - b[1]) == (caja[2] - caja[0], caja[3] - caja[1]):
                a = Image.new('L', im.size); a.paste(m.crop(b), caja[:2])
            else:
                a = afuera(im); print('máscara propia:', d, api)
            q = im.convert('RGBA'); q.putalpha(a.point(lambda v: 255 if v > 127 else 0)); hoja.paste(q, (i % 16 * lado + (lado - im.width) // 2, i // 16 * lado + lado - im.height))
    guarda(chica(f), 'frentes.png'); guarda(chica(k), 'espaldas.png')
    # Tipo y paleta de cada uno, para js/avatares-pkmn.js
    tipos = {}
    for g in glob.glob(R + 'data/pokemon/base_stats/*.asm'):
        s = open(g).read(); tipos[re.search(r'DEX_(\w+)', s)[1]] = re.search(r'db (\w+), \w+ ; type', s)[1]
    pals = re.findall(r'db PAL_(\w+)MON\s*; (.+)', open(R + 'data/pokemon/palettes.asm').read())[1:]
    print(' '.join(f'{d}:{tipos[d]}:{p[0]}' for d, p in zip(DEX, pals)))
    print({p[4:-3]: ['#%02x%02x%02x' % c for c in v] for p, v in PAL.items() if p.endswith('MON')}); print({p: ['#%02x%02x%02x' % c for c in PAL[p]] for p in PAL if 'BAR' in p or 'LOGO' in p})

if 'mapas' in QUE:
    baldosas = Image.open(R + 'gfx/tilesets/overworld.png').convert('L'); bloques = open(R + 'gfx/blocksets/overworld.bst', 'rb').read()
    ancho = {m[1]: (int(m[2]), int(m[3])) for m in re.finditer(r'map_const\s+(\w+),\s*(\d+),\s*(\d+)', open(R + 'constants/map_constants.asm').read())}

    def mapa(blk, const):
        w, h = ancho[const]; b = open(R + f'maps/{blk}.blk', 'rb').read(); o = Image.new('L', (w * 32, h * 32))
        for i in range(w * h):
            for t in range(16):
                n = bloques[b[i] * 16 + t]; o.paste(baldosas.crop((n % 16 * 8, n // 16 * 8, n % 16 * 8 + 8, n // 16 * 8 + 8)), (i % w * 32 + t % 4 * 8, i // w * 32 + t // 4 * 8))
        return o
    # Un pedazo de cada ciudad para el encabezado, con la paleta que le pone el juego.
    for n, blk, const, pal, caja in (('verde', 'ViridianCity', 'VIRIDIAN_CITY', 'PAL_VIRIDIAN', (0, 48, 640, 160)), ('celeste', 'CeruleanCity', 'CERULEAN_CITY', 'PAL_CERULEAN', (0, 208, 640, 320)),
                                    ('carmin', 'VermilionCity', 'VERMILION_CITY', 'PAL_VERMILION', (0, 144, 640, 256)), ('azulona', 'CeladonCity', 'CELADON_CITY', 'PAL_CELADON', (0, 48, 800, 160))):
        guarda(chica(pinta(mapa(blk, const).crop(caja), pal)), n + '.png')

if 'piezas' in QUE:
    extra = Image.open(R + 'gfx/font/font_extra.png').convert('L'); pieza = lambda n: extra.crop((n % 16 * 8, n // 16 * 8, n % 16 * 8 + 8, n // 16 * 8 + 8))  # desde $60
    marco = Image.new('L', (24, 24), 255)
    for n, x, y in ((0x19, 0, 0), (0x1a, 8, 0), (0x1b, 16, 0), (0x1c, 0, 8), (0x1c, 16, 8), (0x1d, 0, 16), (0x1a, 8, 16), (0x1e, 16, 16)):
        marco.paste(pieza(n), (x, y))
    a = afuera(marco); al = a.load(); grande = lambda im, k=4: im.resize((im.width * k, im.height * k), Image.NEAREST)
    noche = [(24, 20, 44), (90, 84, 130), (160, 150, 200), (255, 239, 255)]
    guarda(chica(grande(pinta(marco, 'PAL_ROUTE', al))), 'caja.png'); guarda(chica(grande(pinta(marco, noche, al))), 'caja-noche.png')
    fija = lambda im, pal: pinta(im, pal, afuera(im).load())
    logo = Image.open(R + 'gfx/title/pokemon_logo.png'); pl = PAL['PAL_LOGO2']; guarda(chica(fija(logo, [pl[0], (255, 222, 60), (62, 88, 190), (22, 26, 92)])), 'logo.png')
    # La portada: Charizard y Rojo, uno al lado del otro como en la pantalla de título.
    p = Image.new('RGBA', (92, 56)); m = Image.open(API + 'f/6.png').convert('RGBA').getchannel('A'); c = Image.open(R + 'gfx/pokemon/front/charizard.png').convert('L'); al = Image.new('L', c.size); al.paste(m.crop(m.getbbox()), c.point(lambda v: 255 - v).getbbox()[:2])
    c = pinta(c, 'PAL_REDMON', al.load()); p.paste(c, (0, 0), c); r = fija(Image.open(R + 'gfx/title/player.png'), 'PAL_MEWMON'); p.paste(r, (52, 0), r); guarda(chica(p), 'titulo.png')
    # El pasto de los mapas, casi del mismo tono, para el fondo de la app.
    v = Image.open(T + 'verde.png').convert('RGB').crop((400, 32, 416, 48)).convert('L'); lo = v.getextrema()[0]
    for n, base, hoja in (('suelo', (222, 240, 190), (190, 222, 148)), ('suelo-noche', (17, 14, 33), (30, 26, 56))):
        o = Image.new('RGB', v.size); o.putdata([hoja if x < 235 else base for x in v.getdata()]); guarda(chica(o), n + '.png')
    for n, arch, caja, pal in (('tab-dia', 'red', (0, 0, 16, 16), 'PAL_REDMON'), ('tab-partida', 'monster', (0, 0, 16, 16), 'PAL_PURPLEMON'), ('tab-cubo', 'poke_ball', (0, 0, 16, 16), 'PAL_REDMON')):
        guarda(chica(fija(Image.open(R + f'gfx/sprites/{arch}.png').convert('L').crop(caja), pal)), n + '.png')
    bolas = Image.open(R + 'gfx/battle/balls.png').convert('L')
    for n, i in (('bola', 0), ('bola-mal', 2)):
        guarda(chica(fija(bolas.crop((i * 8, 0, i * 8 + 8, 8)), 'PAL_REDMON')), n + '.png')

if 'letras' in QUE:
    def glifo(fs, base, px, gorda=0):
        """Cada tira horizontal de píxeles es un rectángulo; base = fila de abajo contada desde la línea de la letra."""
        pen = TTGlyphPen(None); alto = len(fs)
        for j, fila in enumerate(fs):
            y = (alto - 1 - j + base) * px
            for m in re.finditer('#+', fila):
                a, z = m.start() * px, m.end() * px + gorda
                for p, q in zip([(a, y), (a, y + px), (z, y + px), (z, y)], range(4)):
                    (pen.lineTo if q else pen.moveTo)(p)
                pen.closePath()
        return pen.glyph()

    def fuente(nombre, archivo, letras, em, px, base, sube, baja, espacio, extra=None, gorda=0, peso=400):
        fb = FontBuilder(em, isTTF=True); orden, gl, met, cmap = ['.notdef', 'space'], {}, {}, {32: 'space', 160: 'space', 0x202f: 'space', 0x2009: 'space'}
        gl['.notdef'] = gl['space'] = TTGlyphPen(None).glyph(); met['.notdef'] = met['space'] = (espacio * px, 0)
        for c, (fs, ancho) in letras.items():
            n = 'u%04X' % ord(c); orden.append(n); gl[n] = glifo(fs, base, px, gorda); met[n] = (ancho * px + gorda, 0); cmap[ord(c)] = n
        for otro, c in (extra or {}).items():
            cmap.setdefault(ord(otro), cmap[ord(c)])
        fb.setupGlyphOrder(orden); fb.setupCharacterMap(cmap); fb.setupGlyf(gl); fb.setupHorizontalMetrics({n: (a, getattr(gl[n], 'xMin', 0) or 0) for n, (a, _) in met.items()})
        fb.setupHorizontalHeader(ascent=sube * px, descent=-baja * px); fb.setupNameTable({'familyName': nombre, 'styleName': 'Bold' if peso > 400 else 'Regular'})
        fb.setupOS2(sTypoAscender=sube * px, sTypoDescender=-baja * px, usWinAscent=sube * px, usWinDescent=baja * px, usWeightClass=peso); fb.setupPost()
        fb.font.flavor = 'woff2'; fb.save(APP + '/fuentes/' + archivo); print(archivo, len(letras), 'letras', os.path.getsize(APP + '/fuentes/' + archivo) // 1024, 'KB')

    recorta = lambda fs: (lambda a, z: [x[a:z] for x in fs])(min((x.find('#') for x in fs if '#' in x), default=0), max((x.rfind('#') + 1 for x in fs), default=1))
    dibujo = lambda s, alto: [x.ljust(max(map(len, s.split('/'))), '.') for x in (s.split('/') + [''] * alto)[:alto]]
    igual = {'–': '-', '—': '-', '−': '-', '’': "'", '‘': "'", '“': '"', '”': '"', '«': '"', '»': '"', 'º': '°', '•': '·', '›': '>', '‹': '<', '▸': '▶', '►': '▶', '✕': '×'}

    # La letra del juego (8×8). Las tildes, la ñ y los signos de abrir no están en la versión inglesa: se arman con las mismas letras.
    im = Image.open(R + 'gfx/font/font.png').convert('L'); G = {}
    def baldosa(n): return [''.join('#' if im.getpixel((n % 16 * 8 + x, n // 16 * 8 + y)) < 128 else '.' for x in range(8)) for y in range(8)]
    for i, c in enumerate('ABCDEFGHIJKLMNOPQRSTUVWXYZ():;[]abcdefghijklmnopqrstuvwxyzé'):
        G[c] = baldosa(i)
    for n, c in {0x60: "'", 0x63: '-', 0x66: '?', 0x67: '!', 0x68: '.', 0x6d: '▶', 0x6e: '▼', 0x6f: '♂', 0x71: '×', 0x73: '/', 0x74: ',', 0x75: '♀', **{0x76 + d: str(d) for d in range(10)}}.items():
        G[c] = baldosa(n)
    G = {c: (['.' * 8] * 3 + fs) for c, fs in G.items()}  # tres filas arriba para las tildes
    otras = {'+': '//...#/...#/.#####/...#/...#', '%': '.##...#/.##..#/....#/...#/..#/.#..##/#...##', '$': '...#/..#####/.##.#/..####/....#.##/.#####/...#', '·': '////..##/..##', '"': '.##.##/.##.##/.#..#', '=': '///.#####//.#####', '#': '..#.#/.#####/..#.#/..#.#/.#####/..#.#', '&': '..##/.#..#/..##/.##.#.#/.#..##/.#..##/..##.#',
             '*': '//..#.#/...#/.#####/...#/..#.#', '°': '..##/.#..#/..##', '>': '/..#/...#/....#/...#/..#', '<': '/....#/...#/..#/...#/....#', '_': '//////.######', '→': '//....#/.######/....#', '✓': '/......#/.....##/.#..##/.####/..##', '…': '/////.#.#.#', '|': '...#/...#/...#/...#/...#/...#/...#', '↗': '/..#####/.....##/....#.#/...#..#/..#'}
    for c, s in otras.items():
        G[c] = ['.' * 8] * 3 + dibujo(s, 8)
    def tilde(c, marca, baja=0):  # la marca se apoya una fila arriba de la letra
        b = [x.ljust(8, '.') for x in G[c]]; tope = next(i for i, x in enumerate(b) if '#' in x); a, z = (lambda r: (min(x.find('#') for x in r if '#' in x), max(x.rfind('#') for x in r)))(b)
        ms = marca.split('/'); w = max(map(len, ms)); x0 = max(0, a + round((z - a + 1 - w) / 2)); o = [list(x) for x in b]
        for i, fila in enumerate(ms):
            for j, p in enumerate(fila):
                if p == '#':
                    o[max(0, tope - len(ms) + i + baja)][x0 + j] = '#'
        return [''.join(x) for x in o]
    sinpunto = dict(G); G['ı'] = [x if i > 4 else '.' * 8 for i, x in enumerate(G['i'])]
    for a, b in zip('ÁÉÍÓÚáóú', 'AEIOUaou'):
        G[a] = tilde(b, '..##/.##')
    G['í'] = tilde('ı', '..##/.##'); G['Ñ'] = tilde('N', '.##.#/#.##'); G['ñ'] = tilde('n', '.##.#/#.##'); G['Ü'] = tilde('U', '##.##/'); G['ü'] = tilde('u', '##.##/'); del G['ı']
    G['¡'] = G['!'][:3] + G['!'][3:10][::-1] + G['!'][10:]; G['¿'] = G['?'][:3] + [x[::-1] for x in G['?'][3:10]][::-1] + G['?'][10:]
    L = {}
    for c, fs in G.items():
        r = recorta(fs); w = len(r[0]); L[c] = ([('.' * ((7 - w) // 2) + x) for x in r], 8) if c in '0123456789' else (r, w + 1)  # los números, todos del mismo ancho
    fuente('Pokemon Rojo', 'pokemon.woff2', L, 800, 100, -1, 10, 2, 5, igual)

    # Los textos largos van con la de Rojo Fuego (la misma saga, más angosta), que ya trae el castellano.
    im = Image.open(FR + 'graphics/fonts/latin_normal.png'); px = im.load(); cod = {}
    for l in open(FR + 'charmap.txt', encoding='utf8'):
        m = re.match(r"'(.)'\s*= ([0-9A-F]{2})$", l.strip().split(' @')[0].strip())
        if m:
            cod.setdefault(m[1], int(m[2], 16))
    G = {}
    for c, n in cod.items():
        x0, y0 = n % 16 * 16, n // 16 * 16; w = max((x + 1 for x in range(16) if any(px[x0 + x, y0 + y] for y in range(16))), default=0)
        fs = [''.join('#' if px[x0 + x, y0 + y] == 1 else '.' for x in range(16)) for y in range(16)]
        if w and any('#' in x for x in fs):
            G[c] = (fs, w)
    fila = lambda c: max(i for i, x in enumerate(G[c][0]) if '#' in x); pie = fila('A'); arriba = min(i for i, x in enumerate(G['A'][0]) if '#' in x); print('A:', arriba, pie, 'faltan:', [c for c in 'áéíóúñü¿¡ÁÉÍÓÚÑ%()+=&:;/' if c not in G])
    def nueva(s, sube=0):
        d = dibujo(s, pie - arriba + 1 - sube); return (['.' * 16] * (arriba + sube) + d + ['.' * 16] * (15 - pie), len(d[0]) + 1)
    for c, s in {'$': '..#../.####/#.#../#.#../.###./..#.#/..#.#/####./..#..', '%': '##..#/##..#/...#./..#../..#../.#.../#..##/#..##', '#': './.#.#./#####/.#.#./.#.#./#####/.#.#.', '"': '#.#/#.#', "'": '#/#', '·': '////##/##', '→': '///...#./....#./######/....#./...#.', '*': '/#.#/.#./#.#', '@': '.####./#....#/#.##.#/#.##.#/#.###./#...../.####.',
                 '[': '##/#./#./#./#./#./#./##', ']': '##/.#/.#/.#/.#/.#/.#/##', '_': '////////#####', '°': '.#./#.#/.#.', '>': '/#../.#./..#/.#./#..', '<': '/..#/.#./#../.#./..#', '✓': '/.....#/....#./#..#../.##.../.#....', '×': '///#...#/.#.#./..#../.#.#./#...#', '↗': '/.####/...##/..#.#/.#..#/#....', '|': '#/#/#/#/#/#/#/#/#', '~': '///.#..#/#.##.', '+': '//..#../..#../#####/..#../..#..', '=': '///#####//#####'}.items():
        G[c] = nueva(s)
    G['▶'] = nueva('/#.../##../###./####/###./##../#...')
    for gorda, peso, arch in ((0, 400, 'pokemon-texto.woff2'), (50, 700, 'pokemon-texto-b.woff2')):
        fuente('Pokemon Texto', arch, G, 1300, 100, pie - 15, 12, 4, 4, igual, gorda, peso)
