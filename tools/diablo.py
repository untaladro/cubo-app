"""Arma las piezas del tema Diablo II: python3 -I tools/diablo.py CARPETA [piezas gente letras]
CARPETA tiene lo bajado: Diablerie/ (github.com/mofr/Diablerie: interfaz, pantallas y letras del juego) y gif/ (los GIF de diablo.fandom.com, ver temas/diablo/LEEME.txt).
Usa Pillow; las letras, además, fontTools, brotli y potracer. Deja todo en temas/diablo."""
import os, random, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps, ImageSequence

ENT = sys.argv[1].rstrip('/') + '/'
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SAL, IMG = RAIZ + 'temas/diablo/', ENT + 'Diablerie/Assets/Images/'
HACER = sys.argv[2:] or ['piezas', 'gente', 'letras']
os.makedirs(SAL, exist_ok=True)


def guarda(im, n, **k):
    im.save(SAL + n, **({'lossless': True} if n.endswith('.webp') and not k else {}), **k)
    print(n, im.size, round(os.path.getsize(SAL + n) / 1024, 1), 'KB')


def piezas():
    abre = lambda f: Image.open(IMG + f).convert('RGBA')
    # El ángel y el demonio, juntos alrededor de una sola esfera (en el juego cada uno abraza la suya).
    cp = abre('ControlPanel/ControlPanel.png')
    izq, der = cp.crop((11, 0, 157, 139)), cp.crop((772, 0, 945, 139))
    est = Image.new('RGBA', (319, 139)); est.paste(izq, (0, 0)); est.paste(der, (146, 0))
    for y in range(50, 72):  # el brillo suelto de la esfera viene pintado en la barra: va en la esfera, no acá
        for x in range(135, 180):
            est.putpixel((x, y), (0, 0, 0, 0))
    guarda(est, 'estatuas.webp')
    roja = abre('ControlPanel/healthbar.png').resize((160, 160), Image.BICUBIC); roja = ImageEnhance.Brightness(roja).enhance(1.45)
    guarda(roja, 'esfera.webp', quality=88)
    r, g, b, a = roja.split()
    guarda(Image.merge('RGBA', (g, r.point(lambda v: int(v * .82)), g, a)), 'esfera-veneno.webp', quality=88)
    # Marcos en nueve partes: la casilla de las habilidades, la placa oscura del inventario y los botones de piedra.
    guarda(cp.crop((224, 82, 264, 123)).convert('RGB'), 'casilla.png')
    inv, ficha = abre('Panels/inventory.png').convert('RGB'), abre('Panels/charstat.png').convert('RGB')
    guarda(inv.crop((132, 173, 195, 208)), 'placa.png')
    bot = abre('Menu/button_medium.png').convert('RGB')
    luz = Image.new('L', bot.size); ImageDraw.Draw(luz).rounded_rectangle((21, 7, 106, 27), 5, fill=255); bot.paste(ImageEnhance.Contrast(ImageEnhance.Brightness(bot).enhance(1.62)).enhance(.8), (0, 0), luz.filter(ImageFilter.GaussianBlur(2)))
    guarda(bot.crop((0, 0, 128, 35)), 'boton.png'); guarda(bot.crop((256, 0, 384, 35)), 'boton-no.png')
    # El filo dorado de los paneles, con sus cuatro esquinas (en el juego solo se ven dos).
    q = Image.new('RGBA', (30, 30)); esq = inv.crop((1, 0, 19, 17)).convert('RGBA'); m = Image.new('L', esq.size); ImageDraw.Draw(m).polygon([(0, 0), (17, 0), (0, 14)], fill=255); q.paste(esq, (0, 0), m)
    q.paste(inv.crop((20, 0, 32, 1)), (18, 0)); q.paste(inv.crop((1, 20, 2, 35)), (0, 15))
    mar = Image.new('RGBA', (58, 58))
    for x, y, im in ((0, 0, q), (28, 0, ImageOps.mirror(q)), (0, 28, ImageOps.flip(q)), (28, 28, ImageOps.flip(ImageOps.mirror(q)))): mar.alpha_composite(im, (x, y))
    guarda(mar, 'marco.png')
    # La piedra de los paneles: pedazos al azar con los bordes esfumados, para que siga sin que se note dónde se repite.
    p = ficha.crop((10, 334, 122, 424)); az = random.Random(2); T = 256; pie = Image.new('RGB', (T, T), (46, 46, 48))
    for i in range(150):
        l = az.randrange(50, 84); x, y = az.randrange(p.width - l), az.randrange(p.height - l); c = p.crop((x, y, x + l, y + l)); c = ImageOps.mirror(c) if az.random() < .5 else c
        mk = Image.new('L', (l, l)); ImageDraw.Draw(mk).ellipse((9, 9, l - 9, l - 9), fill=255); mk = mk.filter(ImageFilter.GaussianBlur(5)); X, Y = az.randrange(T), az.randrange(T)
        for dx in (0, -T):
            for dy in (0, -T): pie.paste(c, (X + dx, Y + dy), mk)
    guarda(ImageEnhance.Brightness(pie).enhance(.5), 'piedra.webp', quality=80)
    guarda(ImageEnhance.Brightness(pie).enhance(.85), 'piedra-clara.webp', quality=80)
    # Pantallas del juego: el campamento de noche, la puerta con el bárbaro y el fogón de la elección de personaje.
    esc = lambda f, caja, luz: ImageEnhance.Brightness(Image.open(IMG + 'Menu/' + f).convert('RGB').crop(caja)).enhance(luz)
    guarda(esc('multi_player_screen.png', (0, 270, 800, 490), 1.25), 'campamento.webp', quality=80)
    guarda(esc('load_screen.png', (0, 230, 800, 450), 1.35), 'puerta.webp', quality=80)
    guarda(esc('class_select_screen.png', (0, 60, 800, 560), 1.9), 'fogon.webp', quality=78)
    anima(ENT + 'gif/Diablo_II_logo.gif', 'logo.webp', None, 60)
    for f, n in (('Horadric-cube.gif', 'cubo'), ('Tome-blue.gif', 'tomo'), ('D2Bastardsword.gif', 'espada'), ('RancidGasPotion.gif', 'veneno'), ('Antidote.gif', 'antidoto'), ('SuperHealing.gif', 'pocion')):
        i = Image.open(ENT + 'gif/' + f).convert('RGBA'); i = i.crop(caja_de([i]))
        if n in ('tomo', 'espada'):  # estos dos vienen sobre negro
            g = Image.new('RGB', (i.width + 2, i.height + 2)); g.paste(i.convert('RGB'), (1, 1)); ImageDraw.floodfill(g, (0, 0), (255, 0, 255), thresh=30); g = g.convert('RGBA')
            g.putdata([(0, 0, 0, 0) if v[:3] == (255, 0, 255) else v for v in g.getdata()]); i = g.crop(g.getbbox())
        if n == 'espada': i = i.resize((i.width * 2, i.height * 2), Image.LANCZOS).resize((i.width * 3, i.height * 2), Image.LANCZOS).rotate(-45, Image.BICUBIC, expand=True); i = i.crop(i.getbbox()).resize((72, 72), Image.LANCZOS); i = ImageEnhance.Brightness(Image.alpha_composite(ImageOps.mirror(i), i)).enhance(1.3)
        guarda(i, n + '.png')


def cuadros(f):
    """Todos los cuadros del GIF, enteros, con lo que dura cada uno."""
    im = Image.open(f); L, D = [], []
    for c in ImageSequence.Iterator(im):
        L.append(c.convert('RGBA')); D.append(max(60, c.info.get('duration') or 100))
    return L, D


def caja_de(L, borde=0):
    u = None
    for c in L:
        a = c.getchannel('A'); n = Image.new('RGBA', c.size, (0, 0, 0, 255)); n.alpha_composite(c)
        b = ImageChops.multiply(n.convert('L').point(lambda v: 255 if v > 16 else 0), a.point(lambda v: 255 if v > 128 else 0)).getbbox()
        if b: u = b if not u else (min(u[0], b[0]), min(u[1], b[1]), max(u[2], b[2]), max(u[3], b[3]))
    return (max(0, u[0] - borde), max(0, u[1] - borde), min(L[0].width, u[2] + borde), min(L[0].height, u[3] + borde))


def anima(f, sal, caja, q):
    L, D = cuadros(f)
    if L[0].getpixel((0, 0))[3]:  # viene sobre negro: el negro pasa a transparente
        for c in L: c.putalpha(ImageChops.multiply(c.getchannel('A'), ImageChops.lighter(ImageChops.lighter(*c.split()[:2]), c.split()[2]).point(lambda v: 255 if v > 4 else 0)))
    if caja: L = [c.crop(caja) for c in L]
    b = caja_de(L, 1); L = [c.crop(b) for c in L]
    L[0].save(SAL + sal, save_all=True, append_images=L[1:], duration=D, loop=0, quality=q, method=6)
    return L[0]


# gente.json: [clave, archivo, cara [x, y, lado] en el dibujo recortado, retrato [archivo, caja] o null]. La cara de las clases sale de su retrato.
def gente():
    import json
    T = json.load(open(os.path.join(ENT, 'gente.json'))); LADO = 72; total = 0
    for d in ('gente', 'caras'): os.makedirs(SAL + d, exist_ok=True)
    for k, f, cara, retrato in T:
        c = anima(ENT + 'gif/' + f, f'gente/{k}.webp', (120, 0, 280, 160) if k == 'tyrael' else None, 78); total += os.path.getsize(SAL + f'gente/{k}.webp')
        if retrato:
            r = Image.open(ENT + 'gif/' + retrato[0]).convert('RGB'); x, y, l = retrato[1]
        else:
            r, (x, y, l) = Image.alpha_composite(Image.new('RGBA', c.size, (0, 0, 0, 255)), c).convert('RGB'), cara
        n = Image.new('RGB', (l, l)); n.paste(r, (-x, -y))
        if not retrato: n = ImageOps.autocontrast(n, cutoff=(0, 1), preserve_tone=True).point(lambda v: round(255 * (v / 255) ** .8))  # en chiquito, si no, queda negro
        n.resize((LADO, LADO), Image.LANCZOS).save(SAL + f'caras/{k}.webp', quality=84, method=6)
    print(len(T), 'personajes', total // 1024, 'KB')


def dc6(f):
    """Cada letra del juego: ancho, alto y sus puntos (índices de la paleta, 0 = vacío)."""
    d = open(f, 'rb').read(); n = struct.unpack_from('<I', d, 20)[0]; o = []
    for p in struct.unpack_from(f'<{n}I', d, 24):
        _, w, h, _, _, _, _, l = struct.unpack_from('<8i', d, p); m = [bytearray(w) for _ in range(h)]; x, y, i, fin = 0, h - 1, p + 32, p + 32 + l
        while i < fin:
            b = d[i]; i += 1
            if b == 0x80: x = 0; y -= 1
            elif b & 0x80: x += b & 0x7f
            else: m[y][x:x + b] = d[i:i + b]; i += b; x += b
        o.append((w, h, m))
    return o


def letras():
    import numpy as np, potrace
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    from fontTools.pens.cu2quPen import Cu2QuPen
    L = dc6(ENT + 'Diablerie/Assets/StreamingAssets/data/local/font/font42.DC6'); mw, mh = max(l[0] for l in L), max(l[1] for l in L)
    atlas = Image.open(ENT + 'Diablerie/Assets/Resources/Fonts/font42.png').convert('RGBA'); print('letra', mw, mh, atlas.size)
    # El dorado del dibujo dice qué es letra y qué es sombra: cuánto brilla cada índice, contando sobre el atlas del proyecto.
    cw = next(c for c in range(mw, mw + 4) if abs(1024 // c - 24) < 2); luz = {}
    ch = ajusta(atlas, L, cw, mh, luz)
    ESC, UPM, K = 6, 1000, 1000 / 40; gl, avs, cm = {}, {}, {}
    nombres = ['.notdef']; vacio = TTGlyphPen(None).glyph(); gl['.notdef'] = vacio; avs['.notdef'] = (400, 0)
    base = None
    for cod in [*range(32, 127), 0xa1, 0xbf, 0xb0, 0xab, 0xbb, *range(0xc0, 0x100)]:
        w, h, m = L[cod]; g = np.zeros((h + 4, w + 4), float)
        for y in range(h):
            for x in range(w): g[y + 2][x + 2] = luz.get(m[y][x], 0) if m[y][x] else 0
        n = f'u{cod:04X}'; nombres.append(n); cm[cod] = n
        gg = Image.fromarray((np.clip(g, 0, 1) * 255).astype('uint8')).resize(((w + 4) * ESC, (h + 4) * ESC), Image.BICUBIC); a = np.array(gg) > 96
        if cod == 48:  # el cero del juego lleva una barra y en las vidas 20 parece 28: queda el aro solo
            g0 = Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.MaxFilter(13)); ImageDraw.floodfill(g0, (0, 0), 128)
            g0 = g0.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(41)).filter(ImageFilter.MaxFilter(27)); c = g0.getbbox(); m = Image.new('L', g0.size); m.paste(g0.crop(c).resize((int((c[2] - c[0]) * .8), c[3] - c[1])), c[:2]); a = (np.array(m) > 127) & ~(np.array(m.filter(ImageFilter.MinFilter(33))) > 127)
        if cod == 72: base = int(np.where(a.any(1))[0].max()) + 1
        if base is None and cod == 65: base = int(np.where(a.any(1))[0].max()) + 1
        if not a.any(): gl[n] = vacio; avs[n] = (260, 0); continue
        xs = np.where(a.any(0))[0]; x0, x1 = xs.min(), xs.max() + 1; pen = TTGlyphPen(None); q = Cu2QuPen(pen, 1.0, reverse_direction=True)
        gl[n] = (a, x0, x1, pen, q); avs[n] = None
    cifra = max(gl[cm[ord(d)]][2] - gl[cm[ord(d)]][1] for d in '23456789') / ESC * K + 60  # todas las cifras del mismo ancho, para que el reloj no baile
    for n, v in list(gl.items()):
        if not isinstance(v, tuple): continue
        a, x0, x1, pen, q = v; num = n in {cm[ord(d)] for d in '0123456789'}; lado = (cifra - (x1 - x0) / ESC * K) / 2 if num else 38
        f = lambda p: (round((p.x - x0) / ESC * K + lado), round((base - p.y) / ESC * K))
        for c in potrace.Bitmap(~a).trace(turdsize=20, alphamax=1.05, opttolerance=.5):
            q.moveTo(f(c.start_point))
            for s in c.segments:
                if s.is_corner: q.lineTo(f(s.c)); q.lineTo(f(s.end_point))
                else: q.curveTo(f(s.c1), f(s.c2), f(s.end_point))
            q.closePath()
        gl[n] = pen.glyph(); avs[n] = (round(cifra if num else (x1 - x0) / ESC * K + 76), 0)
    for a, b in ((0x2019, 39), (0x2018, 39), (0x2013, 45), (0x2014, 45), (0x2212, 45), (0x201c, 34), (0x201d, 34), (0xa0, 32)): cm[a] = cm[b]
    for f in sorted(set(cm.values()) - set(nombres)): nombres.append(f)
    fb = FontBuilder(UPM, isTTF=True); fb.setupGlyphOrder(nombres); fb.setupCharacterMap(cm); fb.setupGlyf(gl)
    tab = fb.font['glyf']; fb.setupHorizontalMetrics({n: (avs[n][0], getattr(tab[n], 'xMin', 0) or 0) for n in nombres}); fb.setupHorizontalHeader(ascent=900, descent=-240)
    fb.setupNameTable({'familyName': 'Diablo Dos', 'styleName': 'Regular'}); fb.setupOS2(sTypoAscender=900, sTypoDescender=-240, usWinAscent=1000, usWinDescent=300); fb.setupPost()
    fb.font.flavor = 'woff2'; s = SAL + 'diablo.woff2'; fb.save(s); print('diablo.woff2', len(nombres), 'letras', os.path.getsize(s) // 1024, 'KB')


def ajusta(atlas, L, cw, mh, luz):
    """Encuentra la grilla del atlas y anota el brillo de cada índice de la paleta."""
    mejor = None
    px = atlas.load()
    for c in range(cw - 1, cw + 4):
        for h in range(mh - 1, mh + 4):
            col = 1024 // c; suma = {}; n = {}; mal = 0
            for cod in range(65, 91):
                w, hh, m = L[cod]; X, Y = cod % col * c, cod // col * h
                for y in range(hh):
                    for x in range(w):
                        if X + x >= 1024 or Y + y >= 1024: mal += 1; continue
                        p = px[X + x, Y + y]; v = m[y][x]
                        if (v != 0) != (p[3] > 0): mal += 1
                        elif v: suma[v] = suma.get(v, 0) + max(p[:3]); n[v] = n.get(v, 0) + 1
            if mejor is None or mal < mejor[0]: mejor = (mal, c, h, {v: suma[v] / n[v] for v in suma})
    print('atlas: no coinciden', mejor[0], 'celda', mejor[1:3]); alto = max(mejor[3].values())
    luz.update({v: min(1, max(0, (b - 45) / (alto * .55 - 45))) for v, b in mejor[3].items()}); return mejor[2]


for paso in HACER: globals()[paso]()
