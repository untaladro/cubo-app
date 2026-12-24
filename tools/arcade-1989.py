#!/usr/bin/env python3
"""Recorta las piezas del arcade de las Tortugas Ninja (Konami, 1989) y arma su letra: temas/arcade/.

Uso: python3 -I tools/arcade-1989.py CARPETA   (pip install pillow fonttools)
En CARPETA van estos archivos, con estos nombres:
  intro.png    Art/Sprites/Introduction/introduction .png            github.com/eriik1212/Effective
  nivel1.png   Game/TMNT/stage.png                                    github.com/frankuko/TMNT-Arcade-Tribute-SDL
  fuego.png    Game/TMNT/stage_animations2.png                        (el mismo)
  marco.png    res/images/hud/hud4_outline.png                        github.com/valenzuelagustavo/TMNT-ARCADE-MEGADRIVE-PORT
  numeros.png  res/images/hud/lives_digits.png                        (el mismo)
  cabezas.png  res/images/hud/char_select_head.png                    (el mismo)
  pizza.png    res/sprites/pizza.png                                  (el mismo)
  shredder.png res/images/lvl_3_sewer/1432_1459_shredder_bg.png       (el mismo)
"""
import os
import sys
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from PIL import Image

DE, A = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'temas', 'arcade')
os.makedirs(A, exist_ok=True)
abrir = lambda n: Image.open(os.path.join(DE, n)).convert('RGBA')


def guardar(im, n):
    c = im.getcolors(256)
    if c and all(p[3] in (0, 255) for _, p in c):  # con paleta pesa la mitad y no cambia ni un píxel
        cols = [p for _, p in c if p[3]]; idx = {p: i for i, p in enumerate(cols)}; o = Image.new('P', im.size)
        o.putpalette([v for p in cols for v in p[:3]] + [0, 0, 0]); o.putdata([idx.get(p, len(cols)) for p in getattr(im, 'get_flattened_data', im.getdata)()])
        o.save(os.path.join(A, n), optimize=True, transparency=len(cols)) if len(cols) < len(c) else o.save(os.path.join(A, n), optimize=True)
    else:
        im.save(os.path.join(A, n), optimize=True)


# La ciudad de noche de la presentación. La luna está muy arriba para un encabezado: baja hasta quedar entre los edificios.
intro = abrir('intro.png'); ciudad = intro.crop((550, 89, 870, 472)); luna = ciudad.crop((96, 14, 128, 50))
noche = ciudad.crop((0, 106, 320, 206)); noche.paste(luna, (150, 10)); guardar(noche, 'noche.png')
# El pasillo del nivel 1, con la escalera y las puertas.
n1 = abrir('nivel1.png').crop((186, 0, 634, 130)); n1.paste((0, 0, 0, 255), (232, 70, 252, 110)); guardar(n1, 'pasillo.png')  # sin la "A" que marca la puerta en la hoja
# Las llamas del nivel 1: tres cuadros, uno abajo del otro.
f = abrir('fuego.png'); llamas = Image.new('RGBA', (300, 3 * 34))
for i, y in enumerate((431, 501, 567)):
    llamas.paste(f.crop((20, y, 320, y + 34)), (0, i * 34))
guardar(llamas, 'fuego.png')
def contorno(im):  # una línea negra alrededor, como en el juego: así el marco blanco se ve sobre cualquier fondo
    o = Image.new('RGBA', (im.width + 2, im.height + 2)); negro = Image.new('RGBA', im.size, (0, 0, 0, 255))
    for x in (0, 1, 2):
        for y in (0, 1, 2):
            o.paste(negro, (x, y), im)
    o.paste(im, (1, 1), im); return o


# El marco del marcador, con la línea que en el juego tapa el "1UP".
m = abrir('marco.png').crop((5, 0, 70, 32)); b, g = (255, 255, 255, 255), (146, 146, 146, 255)
for x in range(1, 28):
    for y, c in ((9, b), (10, b), (11, g)):
        if x > 1 or y > 9:
            m.putpixel((x, y), c)
guardar(contorno(m), 'marco.png')
o = abrir('marco.png').crop((5, 0, 70, 32)); caja = Image.new('RGBA', (24, 24))  # y el mismo marco sin el escalón, para lo demás
for de, en in (((29, 0, 41, 12), (0, 0)), ((53, 0, 65, 12), (12, 0)), ((0, 20, 12, 32), (0, 12)), ((53, 20, 65, 32), (12, 12))):
    caja.paste(o.crop(de), en)
for y in (8, 9, 10, 11):
    for x, c in ((0, b), (1, b), (2, g), (3, (0, 0, 0, 0))):
        caja.putpixel((x, y), c)
guardar(contorno(caja), 'caja.png')
# Los íconos de la barra: la cabeza de la tortuga, el casco de Shredder y la caja de pizza.
def icono(im, n, fondo=()):
    im = im.copy(); im.putdata([(0, 0, 0, 0) if p[:3] in fondo else p for p in getattr(im, 'get_flattened_data', im.getdata)()]); im = im.crop(im.getbbox())
    o = Image.new('RGBA', (32, 32)); o.paste(im, ((32 - im.width) // 2, 32 - im.height - (32 - im.height) // 2)); guardar(o, n)
icono(abrir('cabezas.png').crop((0, 0, 24, 16)), 'tortuga.png')
icono(abrir('pizza.png').crop((0, 40, 34, 66)).crop((0, 0, 32, 26)), 'pizza-cerrada.png')
icono(abrir('pizza.png').crop((124, 26, 168, 66)).resize((44, 40)).crop((0, 0, 44, 40)).crop((2, 5, 36, 40)), 'pizza.png')
icono(abrir('shredder.png').crop((158, 14, 186, 42)), 'shredder.png', {(0, 0, 255), (0, 0, 206)})

# ---------- la letra del marcador ----------
# P R E S T A son las de "PRESS START"; I N C O ( ) las de "INSERT COIN(S)". El resto sigue el mismo trazo: 2 de ancho, 1 de alto.
L = {
 'A': '.###./##.##/##.##/##.##/##.##/#####/##.##/##.##/##.##/##.##/##.##', 'B': '####./##.##/##.##/##.##/##.##/####./##.##/##.##/##.##/##.##/####.',
 'C': '.###./##.##/##.##/##.../##.../##.../##.../##.../##.##/##.##/.###.', 'D': '####./##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/####.',
 'E': '####/##../##../##../##../###./##../##../##../##../####', 'F': '####/##../##../##../##../###./##../##../##../##../##..',
 'G': '.###./##.##/##.##/##.../##.../##.../##.##/##.##/##.##/##.##/.####', 'H': '##.##/##.##/##.##/##.##/##.##/#####/##.##/##.##/##.##/##.##/##.##',
 'I': '####/.##./.##./.##./.##./.##./.##./.##./.##./.##./####', 'J': '...##/...##/...##/...##/...##/...##/...##/##.##/##.##/##.##/.###.',
 'K': '##.##/##.##/##.##/##.##/####./###../####./##.##/##.##/##.##/##.##', 'L': '##../##../##../##../##../##../##../##../##../##../####',
 'M': '##...##/###.###/#######/##.#.##/##.#.##/##.#.##/##...##/##...##/##...##/##...##/##...##', 'N': '##..##/###.##/###.##/######/######/##.###/##.###/##..##/##..##/##..##/##..##',
 'O': '.###./##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/.###.', 'P': '####./##.##/##.##/##.##/##.##/####./##.../##.../##.../##.../##...',
 'Q': '.###./##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/.###./...##', 'R': '####./##.##/##.##/##.##/##.##/###../####./##.##/##.##/##.##/##.##',
 'S': '.###./##.##/##.##/##.../###../.###./..###/...##/##.##/##.##/.###.', 'T': '######/..##../..##../..##../..##../..##../..##../..##../..##../..##../..##..',
 'U': '##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/.###.', 'V': '##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/.###./..#..',
 'W': '##...##/##...##/##...##/##...##/##...##/##.#.##/##.#.##/##.#.##/#######/###.###/##...##', 'X': '##.##/##.##/##.##/##.##/.###./.###./.###./##.##/##.##/##.##/##.##',
 'Y': '##..##/##..##/##..##/##..##/.####./..##../..##../..##../..##../..##../..##..', 'Z': '#####/...##/...##/..###/..##./..##./.##../.##../###../##.../#####',
 '0': '.###./##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/##.##/.###.', '1': '.##./###./.##./.##./.##./.##./.##./.##./.##./.##./####',
 '2': '.###./##.##/##.##/...##/...##/..###/.###./###../##.../##.../#####', '3': '.###./##.##/##.##/...##/...##/.###./...##/...##/##.##/##.##/.###.',
 '4': '...##/..###/..###/.####/.#.##/##.##/##.##/#####/...##/...##/...##', '5': '#####/##.../##.../##.../####./...##/...##/...##/##.##/##.##/.###.',
 '6': '.###./##.##/##.##/##.../####./##.##/##.##/##.##/##.##/##.##/.###.', '7': '#####/##.##/...##/...##/..##./..##./..##./.##../.##../.##../.##..',
 '8': '.###./##.##/##.##/##.##/##.##/.###./##.##/##.##/##.##/##.##/.###.', '9': '.###./##.##/##.##/##.##/##.##/##.##/.####/...##/##.##/##.##/.###.',
 '.': '/' * 9 + '##/##', ',': '/' * 8 + '##/##/#.', ':': '////##/##////##/##', ';': '////##/##///##/##/#.', '-': '/////####/////', '+': '///.##./.##./####/####/.##./.##.//', '−': '/////####/####////',
 '/': '...##/...##/...##/..##./..##./..##./.##../.##../##.../##.../##...', '(': '.##/##./##./##./##./##./##./##./##./##./.##', ')': '##./.##/.##/.##/.##/.##/.##/.##/.##/.##/##.',
 '!': '##/##/##/##/##/##/##/../../##/##', '?': '.###./##.##/##.##/...##/...##/..##./..##./...../...../..##./..##.', "'": '##/##/#.////////', '"': '##.##/##.##/#..#.////////',
 '·': '/////##/##////', '%': '##..#/##..#/...##/...##/..##./..##./.##../.##../##.../#..##/#..##', '$': '..#../.####/##.#./##.#./###../.###./..###/..###/.#.##/####./..#..',
 '#': '.#.#./.#.#./#####/#####/.#.#./.#.#./.#.#./#####/#####/.#.#./.#.#.', '&': '.##../####./#..#./#..#./.##../.##../####./##.##/##.#./##.##/.##.#', '=': '////#####//#####////',
 '*': '///##.##/.###./#####/.###./##.##///', '°': '.##./#..#/#..#/.##.///////', '>': '//##.../.##../..##./...##/..##./.##../##...//', '<': '//...##/..##./.##../##.../.##../..##./...##//', '_': '/' * 10 + '#####',
 '♥': '//.##.##./#######/#######/#######/.#####./..###../...#...//',
}
SOBRE = {'´': '..##/.##.', '¨': '##.##/', '~': '.##.#/#.##.'}  # van en dos filas arriba de la letra, con una libre en el medio


def filas(s, alto=11):
    r = s.split('/'); r += [''] * (alto - len(r)); assert len(r) == alto, (s, len(r)); w = max(map(len, r)); return [x.ljust(w, '.') for x in r]


def glifo(fs, base, px):
    """Cada tira horizontal de píxeles es un rectángulo; base = fila de abajo contada desde la línea de la letra."""
    pen = TTGlyphPen(None); alto = len(fs)
    for j, fila in enumerate(fs):
        y = (alto - 1 - j + base) * px; i = 0
        while i < len(fila):
            if fila[i] == '#':
                k = i
                while k < len(fila) and fila[k] == '#':
                    k += 1
                for p, q in zip([(i * px, y), (i * px, y + px), (k * px, y + px), (k * px, y)], range(4)):
                    (pen.lineTo if q else pen.moveTo)(p)
                pen.closePath(); i = k
            else:
                i += 1
    return pen.glyph()


def fuente(nombre, archivo, letras, em, px, sube, baja, extra=None):
    fb = FontBuilder(em, isTTF=True); orden, gl, met, cmap = ['.notdef', 'space'], {}, {}, {32: 'space', 160: 'space'}
    vacio = TTGlyphPen(None).glyph(); gl['.notdef'] = gl['space'] = vacio; met['.notdef'] = met['space'] = (4 * px, 0)
    for c, fs in letras.items():
        n = 'u%04X' % ord(c); orden.append(n); gl[n] = glifo(fs, 0, px); met[n] = ((len(fs[0]) + 1) * px, 0); cmap[ord(c)] = n
    for otro, c in (extra or {}).items():
        cmap[ord(otro)] = cmap[ord(c)]
    fb.setupGlyphOrder(orden); fb.setupCharacterMap(cmap); fb.setupGlyf(gl)
    fb.setupHorizontalMetrics({n: (a, getattr(gl[n], 'xMin', 0) or 0) for n, (a, _) in met.items()})
    fb.setupHorizontalHeader(ascent=sube * px, descent=-baja * px); fb.setupNameTable({'familyName': nombre, 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=sube * px, sTypoDescender=-baja * px, usWinAscent=sube * px, usWinDescent=baja * px, sxHeight=11 * px, sCapHeight=11 * px); fb.setupPost()
    fb.font.flavor = 'woff2' if archivo.endswith('woff2') else None; fb.save(os.path.join(A, archivo))


letras = {c: filas(s) for c, s in L.items()}
for l, base, tilde in [('Á', 'A', '´'), ('É', 'E', '´'), ('Í', 'I', '´'), ('Ó', 'O', '´'), ('Ú', 'U', '´'), ('Ü', 'U', '¨'), ('Ñ', 'N', '~')]:
    b = letras[base]; w = max(5, len(b[0])) if tilde != '´' else len(b[0])
    arriba = [x.ljust(w, '.')[:w] for x in SOBRE[tilde].split('/')]; letras[l] = arriba + ['.' * w] + [x.ljust(w, '.') for x in b]
letras['¡'] = letras['!'][::-1]; letras['¿'] = [x[::-1] for x in letras['?'][::-1]]
extra = {c.lower(): c for c in letras if c.isalpha() and c.lower() != c}
extra.update({'–': '-', '—': '-', '›': '>', '‹': '<', '’': "'", '“': '"', '”': '"', 'º': '°', '•': '·', '×': 'X'})
# 16 píxeles de alto por letra: a 16 px (o 32, o 48) cada píxel de la letra cae justo en uno de la pantalla.
fuente('Arcade 1989', 'letra.woff2', letras, 1600, 100, 14, 3, extra)

# Los números de las vidas son los del juego tal cual. La sombra la pone el estilo.
n = abrir('numeros.png'); num = {}
for d in range(10):
    q = n.crop((0, d * 16, 8, d * 16 + 16)); num[str(d)] = [''.join('#' if q.getpixel((x, y))[:3] == (107, 165, 0) else '.' for x in range(8)) for y in range(16)]
num['0'] = [x if y < 4 or y > 9 else '##...##.' for y, x in enumerate(num['0'])]  # sin la rayita: en grande parecía un 8
num['-'] = ['.' * 6] * 6 + ['#' * 6] * 2 + ['.' * 6] * 8
fuente('Arcade 1989 Vidas', 'vidas.woff2', num, 1600, 100, 16, 1)
for a in sorted(os.listdir(A)):
    print(a, os.path.getsize(os.path.join(A, a)))
