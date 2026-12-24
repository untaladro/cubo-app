# Recorta las piezas del tema Street Fighter (temas/streetfighter): fondos, escenarios, logo, íconos y la letra de los números.
# Los avatares van aparte, en tools/avatares-sf2.py. Uso: python3 tools/streetfighter.py CARPETA, con estos archivos adentro:
#   seleccion.jpeg  "SSFII Turbo HD Remix character select.jpeg"      pelea.png  "Widescreen ON.png"      logo.jpg  "HD Remix logo.jpg"
#   hadoken.jpg     "SSF2THDR-ryu-hadoken.jpg"      shadaloo.jpg  "Shadaloo Logo.jpg"      templo.jpeg  "Shin Akuma USFII screen.jpeg"
#   base.jpg        "Guile ultra street fighter 2 the final challengers.jpg"      castillo.jpg  "SuzakuCastle.jpg"
#   (todos de streetfighter.fandom.com, bajados con &format=original) y Bangers-Regular.ttf y ArchivoBlack-Regular.ttf (Google Fonts, licencia OFL).
# Necesita numpy, opencv-python-headless, pillow y fonttools con brotli.
import os, sys
import cv2, numpy as np
from PIL import Image
from fontTools import subset

E, RAIZ = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S = os.path.join(RAIZ, 'temas', 'streetfighter')
abre = lambda n: Image.open(os.path.join(E, n)).convert('RGB')
def guarda(im, n, q=80): im.save(os.path.join(S, n), quality=q, method=6)

# Los brochazos de la pantalla de selección: el lado azul del 1P y el rojo del 2P.
sel = abre('seleccion.jpeg')
guarda(sel.crop((2, 14, 258, 1200)).resize((440, 960), Image.LANCZOS), 'azul.webp', 74)
guarda(sel.crop((1700, 100, 2210, 1196)).resize((440, 945), Image.LANCZOS), 'rojo.webp', 74)

# Un escenario por pestaña: la base de Guile, el templo de Sagat y el castillo de Ryu.
guarda(abre('base.jpg').crop((300, 40, 1800, 640)).resize((1000, 400), Image.LANCZOS), 'base.webp', 76)
guarda(abre('templo.jpeg').crop((40, 0, 1460, 424)).resize((1000, 299), Image.LANCZOS), 'templo.webp', 76)
guarda(abre('castillo.jpg').crop((300, 60, 1800, 660)).resize((1000, 400), Image.LANCZOS), 'castillo.webp', 76)

def sin_blanco(im, tol=12):  # saca el blanco que toca el borde y suaviza la orilla
    a = np.asarray(im).astype(np.uint8); b = (a.min(2) >= 255 - tol).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(b, connectivity=4); borde = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]]))) - {0}
    f = np.isin(l, list(borde)); return a, f, (n, l, st)
def con_alfa(a, f):  # c = a·color + (1-a)·blanco en la orilla
    d = cv2.dilate(f.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; al = np.where(f, 0., 1.); o = d & ~f; al[o] = np.clip(1 - a[o].min(1) / 255. + .15, .15, 1); c = a.astype(float); c[o] = np.clip((c[o] - 255 * (1 - al[o, None])) / al[o, None], 0, 255)
    return Image.fromarray(np.dstack([c, al * 255]).astype(np.uint8), 'RGBA')
def ajusta(im): return im.crop(im.getchannel('A').getbbox())

a, f, (n, l, st) = sin_blanco(abre('logo.jpg'))
for i in range(1, n):
    if st[i, 4] > 60 and a[l == i].min() >= 250: f |= l == i  # el blanco entre las letras
logo = ajusta(con_alfa(a, f)); logo.thumbnail((520, 520), Image.LANCZOS); guarda(logo, 'logo.webp', 84)

# Íconos de las pestañas: el mapa de la selección, el hadoken y el escudo de Shadaloo.
m = sel.crop((722, 226, 1488, 764)); w, h = m.size; yy, xx = np.mgrid[:h, :w]; r = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2
m = Image.fromarray(np.dstack([np.asarray(m), np.clip((1 - r) * 60, 0, 1) * 255]).astype(np.uint8), 'RGBA').resize((108, 78), Image.LANCZOS); guarda(m, 'mapa.webp', 84)
h = abre('hadoken.jpg').crop((350, 6, 612, 156)); a, f, _ = sin_blanco(h, 3); lleno = cv2.erode((~f).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
suave = cv2.GaussianBlur(lleno.astype(np.float32), (0, 0), 5); al = np.maximum(1 - a.min(2) / 255., np.clip((suave - .8) * 5, 0, 1)); al[f] = 0
c = np.clip((a - 255 * (1 - al[..., None])) / np.maximum(al[..., None], .05), 0, 255); had = ajusta(Image.fromarray(np.dstack([c, al * 255]).astype(np.uint8), 'RGBA')); had.thumbnail((108, 108), Image.LANCZOS); guarda(had, 'hadoken.webp', 86)
z = np.asarray(abre('shadaloo.jpg').resize((612, 338), Image.LANCZOS)).astype(np.float32); f = (z.max(2) < 26).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(f, connectivity=4)
borde = set(np.unique(np.concatenate([l[0], l[-1], l[:, 0], l[:, -1]]))) - {0}; fuera = np.isin(l, [i for i in range(1, n) if i in borde or st[i, 4] > 260]); al = cv2.GaussianBlur((~fuera).astype(np.float32), (0, 0), 1)
z = np.clip(z * 1.5, 0, 255); sh = ajusta(Image.fromarray(np.dstack([z, al * 255]).astype(np.uint8), 'RGBA')); sh.thumbnail((132, 132), Image.LANCZOS); guarda(sh, 'shadaloo.webp', 88)

# La chapa "K.O." del medio de las barras de vida.
guarda(abre('pelea.png').crop((882, 113, 1034, 158)), 'ko.webp', 88)

def letra(ttf, salida, texto=None):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.hinting = False; f = subset.load_font(os.path.join(E, ttf), o); s = subset.Subsetter(o); s.populate(unicodes=[ord(x) for x in texto] if texto else [*range(0x20, 0x7f), *range(0xa0, 0x100), 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026, 0x2022]); s.subset(f); subset.save_font(f, salida, o)
letra('Bangers-Regular.ttf', os.path.join(RAIZ, 'fuentes', 'bangers.woff2'))
letra('ArchivoBlack-Regular.ttf', os.path.join(S, 'numeros.woff2'), '0123456789:-+/− ')
