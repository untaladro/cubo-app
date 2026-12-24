# Arma temas/streetfighter/figuras.webp y temas/streetfighter/zonas.png: los avatares del tema Street Fighter.
# Son los 17 retratos de la pantalla de selección de Super Street Fighter II Turbo HD Remix (dibujos de Udon), sin nada dibujado encima:
# se saca el fondo gris y se marca qué es piel, pelo y ropa. js/avatares-sf2.js los pinta como los colores alternativos del juego.
# Uso: python3 tools/avatares-sf2.py CARPETA   (los Character_Select_*_by_UdonCrew.jpg, Character_Select_Cammy.jpg y Blanka-udon-select.jpg
# de streetfighter.fandom.com, bajados con &format=original). Necesita numpy, opencv-python-headless y pillow.
import os, sys
import cv2, numpy as np
from PIL import Image

ENTRA, SALE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'temas', 'streetfighter')
PRUEBA = sys.argv[2] if len(sys.argv) > 2 else None
W, H, COLS, ANCHO, ALTO = 600, 672, 6, 300, 336  # las zonas se marcan sobre 600×672 y salen a la mitad

ARCHIVO = {'ryu': 'Ryu', 'honda': 'E_Honda', 'blanka': 'Blanka-udon-select', 'guile': 'Guile', 'hawk': 'T_Hawk', 'feilong': 'Fei_Long', 'balrog': 'Balrog', 'sagat': 'Sagat',
           'ken': 'Ken', 'chunli': 'Chun_Li', 'zangief': 'Zangief', 'dhalsim': 'Dhalsim', 'cammy': 'Character_Select_Cammy', 'deejay': 'Deejay', 'vega': 'Vega', 'bison': 'Bison', 'akuma': 'Akuma'}

# ---------- 1. qué es cada color ----------
# Cada zona: polígonos donde puede estar, polígonos donde no, y la regla de color (h 0-179, s y v 0-255).
TODO = [[(0, 0), (W, 0), (W, H), (0, H)]]
rojo = lambda h, s, v: ((h <= 9) | (h >= 172)) & (s > 175) & (v > 45)
PELO = {
    'ryu': ([[(60, 50), (470, 40), (545, 140), (545, 200), (525, 292), (490, 285), (490, 215), (440, 205), (415, 282), (392, 268), (372, 226), (345, 212), (300, 172), (165, 172), (152, 215), (152, 262), (130, 320), (60, 300)]], [], lambda h, s, v: ~rojo(h, s, v) & ((v < 128) | (s > 105) & (h >= 7)) & ~((h <= 8) & (s > 200))),
    'honda': ([[(100, 230), (160, 140), (180, 20), (440, 0), (430, 100), (560, 220), (545, 275), (500, 275), (478, 320), (455, 240), (430, 260), (424, 332), (398, 300), (372, 268), (396, 212), (372, 172), (330, 170), (232, 214), (192, 158), (160, 200), (152, 250)]], [[(290, 34), (346, 34), (350, 66), (330, 62), (300, 46)]], lambda h, s, v: (v < 135) & (s < 120)),
    'blanka': ([[(130, 60), (200, 0), (W, 0), (W, 300), (530, 320), (440, 230), (420, 282), (350, 230), (360, 214), (322, 202), (330, 150), (306, 120), (200, 200), (165, 210)], [(500, 640), (560, 560), (W, 570), (W, 640)]], [], lambda h, s, v: (h <= 23) & (s > 120)),
    'guile': ([[(0, 60), (200, 10), (540, 30), (540, 70), (462, 130), (460, 262), (440, 214), (412, 204), (392, 215), (380, 272), (352, 278), (345, 232), (306, 222), (298, 166), (160, 214), (110, 200), (0, 180)]], [], lambda h, s, v: (s > 104) & (h >= 11)),
    'hawk': ([[(50, 140), (120, 30), (160, 10), (470, 80), (476, 110), (424, 112), (420, 160), (440, 185), (520, 200), (590, 300), (540, 300), (490, 262), (486, 190), (440, 180), (420, 250), (395, 250), (376, 205), (330, 160), (300, 120), (200, 110), (160, 140), (140, 200), (100, 262), (60, 240)]], [], lambda h, s, v: (v < 175) & (h >= 11) & (h <= 40)),
    'feilong': ([[(60, 220), (110, 110), (240, 0), (420, 20), (530, 200), (508, 300), (500, 360), (470, 352), (462, 230), (440, 240), (404, 312), (372, 262), (344, 214), (322, 178), (262, 238), (176, 292), (136, 262), (134, 290), (150, 360), (100, 330)]], [], lambda h, s, v: (v < 105) | (s < 80)),
    'balrog': ([[(150, 100), (200, 20), (300, 0), (420, 20), (470, 120), (460, 135), (400, 165), (376, 165), (400, 50), (352, 130), (312, 160), (252, 60), (240, 150), (190, 105), (150, 170)]], [], lambda h, s, v: v < 135),
    'ken': ([[(30, 200), (110, 20), (420, 20), (530, 150), (585, 380), (535, 380), (500, 330), (440, 280), (340, 260), (200, 240), (186, 430), (150, 430)]], [[(256, 176), (296, 172), (336, 196), (336, 236), (256, 236)], [(146, 246), (196, 246), (196, 290), (146, 290)]], lambda h, s, v: (h >= 12) & (s > 104) | (v > 228) & (s < 80) & (h > 22)),
    'chunli': ([[(50, 200), (180, 60), (340, 55), (352, 110), (380, 170), (400, 210), (412, 214), (392, 300), (370, 230), (330, 160), (300, 112), (262, 112), (256, 176), (240, 172), (230, 110), (190, 112), (180, 210), (140, 270), (60, 270)], [(452, 206), (512, 210), (490, 270), (482, 360), (440, 362), (446, 300), (462, 262)]], [], lambda h, s, v: (h <= 16) & (s > 95) & (v < 250)),
    'zangief': ([[(130, 60), (180, 0), (420, 20), (480, 100), (470, 116), (440, 90), (360, 46), (230, 44), (160, 90)], [(90, 320), (130, 264), (200, 252), (280, 254), (330, 180), (380, 200), (390, 262), (470, 352), (400, 372), (350, 400), (340, 440), (240, 440), (180, 460), (90, 440)]], [[(146, 288), (190, 280), (286, 340), (290, 382), (240, 346), (150, 362)]], lambda h, s, v: (v < 150) & (h >= 10) & ((h >= 13) | (v < 90))),
    'cammy': ([[(0, 240), (60, 120), (140, 96), (240, 130), (262, 160), (278, 220), (266, 236), (244, 160), (180, 130), (120, 130), (60, 180), (10, 230)], [(364, 230), (420, 262), (452, 300), (470, 306), (518, 316), (500, 380), (480, 370), (480, 326), (450, 308), (430, 320), (384, 370), (404, 300)], [(140, 672), (160, 610), (270, 520), (290, 540), (290, 560), (180, 672)], [(320, 672), (320, 560), (350, 470), (440, 400), (482, 390), (420, 460), (400, 540), (404, 672)], [(262, 254), (320, 252), (358, 288), (330, 268), (264, 274)]], [], lambda h, s, v: (h >= 13) & (s > 108)),
    'deejay': ([[(215, 30), (300, 0), (420, 10), (520, 90), (536, 200), (520, 210), (500, 170), (440, 182), (426, 140), (402, 110), (398, 60), (360, 26), (230, 60)], [(524, 200), (560, 210), (W, 290), (560, 370), (500, 440), (430, 470), (330, 560), (280, 640), (258, 640), (300, 540), (420, 450), (510, 400), (580, 290)], [(110, 672), (130, 590), (180, 550), (290, 500), (300, 516), (180, 590), (160, 672)]], [], lambda h, s, v: (v < 105) & (s < 158)),
    'vega': ([[(20, 300), (50, 40), (90, 10), (330, 20), (400, 70), (440, 190), (420, 190), (395, 130), (350, 120), (340, 140), (296, 226), (268, 200), (210, 90), (150, 60), (100, 100), (92, 250), (180, 372), (170, 440), (90, 440)], [(485, 350), (560, 380), (560, 460), (W, 500), (W, 672), (580, 672), (540, 560), (480, 470), (500, 420)]], [], lambda h, s, v: (h >= 12) & (s > 100)),
}
CEJAS = {'vega': [[(150, 160), (222, 118), (224, 128), (172, 164)]]}
ROPA = {
    'ryu': ([[(0, 480), (190, 495), (320, 480), (440, 400), (500, 360), (560, 290), (W, 290), (W, 672), (0, 672)]], [], lambda h, s, v: (v > 30) & (s < 66) | (v > 30) & (v < 176) & (s < 125)),
    'honda': ([[(140, 250), (430, 250), (430, 440), (340, 440), (330, 340), (180, 340), (200, 440), (160, 430)]], [[(196, 366), (352, 366), (352, 480), (196, 480)]], lambda h, s, v: ((h <= 9) | (h >= 174)) & (s > 178) & (v > 100)),
    'guile': (TODO, [[(0, 0), (W, 0), (W, 380), (0, 380)]], lambda h, s, v: (h >= 28) & (h <= 60) & (s > 60)),
    'hawk': ([[(130, 110), (300, 100), (310, 160), (270, 162), (130, 210)], [(0, 480), (80, 440), (170, 390), (240, 480), (100, 560), (60, 672), (0, 672)], [(420, 480), (460, 360), (W, 240), (W, 672), (440, 672)]], [], lambda h, s, v: (h >= 95) & (h <= 128) & (s > 70)),
    'balrog': ([[(346, 520), (350, 440), (385, 392), (440, 362), (500, 352), (560, 366), (W, 400), (W, 672), (420, 672), (365, 600)], [(0, 510), (120, 510), (210, 620), (210, 672), (0, 672)]], [], lambda h, s, v: ((h <= 12) | (h >= 168)) & (s > 95) & (v > 50)),
    'ken': ([[(0, 500), (190, 400), (240, 460), (400, 640), (400, 672), (0, 672)], [(480, 320), (W, 350), (W, 410), (500, 390)]], [], lambda h, s, v: ((h <= 6) | (h >= 172)) & (s > 175)),
    'chunli': ([[(0, 460), (110, 460), (200, 556), (240, 540), (260, 430), (470, 430), (480, 560), (540, 490), (W, 480), (W, 672), (0, 672)]], [], lambda h, s, v: (h >= 98) & (h <= 118) & (s > 125)),
    'dhalsim': ([[(210, 20), (460, 20), (460, 80), (330, 110), (250, 170), (215, 160)], [(310, 195), (430, 195), (450, 400), (400, 400), (310, 290)], [(0, 530), (150, 540), (110, 672), (0, 672)]], [], lambda h, s, v: ((h <= 8) | (h >= 174)) & (s > 196) & (v > 95) | (h <= 14) & (s > 220) & (v > 130)),
    'cammy': ([[(0, 0), (W, 0), (W, 120), (570, 330), (480, 320), (400, 250), (250, 130), (120, 200), (0, 160)]], [[(268, 100), (308, 117), (302, 145), (286, 147), (270, 126)]], lambda h, s, v: ((h <= 9) | (h >= 172)) & (s > 165)),
    'bison': (TODO, [[(172, 214), (200, 178), (400, 178), (430, 214), (450, 400), (425, 470), (380, 492), (220, 492), (175, 470), (150, 400)], [(198, 116), (262, 100), (270, 84), (332, 84), (340, 100), (406, 116), (394, 168), (330, 152), (330, 166), (270, 166), (270, 152), (210, 168)], [(110, 270), (160, 270), (160, 440), (110, 440)], [(440, 270), (490, 270), (490, 440), (440, 440)]], lambda h, s, v: ((h <= 8) | (h >= 172)) & (s > 120) & (v > 40)),
    'blanka': (TODO, [], lambda h, s, v: (h >= 24) & (h <= 48) & (s > 90)),
    'akuma': (TODO, [], lambda h, s, v: (h >= 80) & (h <= 115)),
    'zangief': ([[(0, 540), (60, 600), (120, 640), (130, 672), (0, 672)]], [], lambda h, s, v: (h <= 9) & (s > 90) & (v > 130)),
}
PIEL = {k: None for k in ARCHIVO if k not in ('blanka', 'akuma')}  # la de Blanka y la de Akuma van como ropa: son su color
NO_PIEL = {
    'ryu': [[(158, 168), (300, 150), (440, 160), (530, 180), (534, 214), (440, 206), (330, 216), (156, 252)], [(530, 185), (575, 205), (580, 260), (568, 340), (548, 400), (522, 450), (492, 500), (462, 550), (438, 610), (424, 672), (362, 672), (374, 600), (400, 545), (440, 495), (480, 445), (512, 400), (534, 350), (546, 300), (548, 250)]],
    'dhalsim': [[(120, 672), (240, 470), (300, 460), (390, 470), (392, 530), (372, 640), (240, 672)]], 'hawk': [[(462, 0), (W, 0), (W, 152), (500, 152), (490, 190), (440, 180), (412, 120), (440, 100)]],
    'vega': [[(214, 500), (250, 440), (275, 392), (330, 400), (430, 430), (465, 480), (440, 520), (432, 590), (390, 650), (382, 672), (210, 672)]], 'ken': [[(462, 672), (500, 560), (548, 400), (W, 400), (W, 672)]],
    'cammy': [[(262, 98), (306, 98), (306, 146), (262, 146)]], 'bison': [[(200, 80), (402, 80), (402, 165), (200, 165)]], 'deejay': [[(248, 624), (300, 624), (300, 672), (248, 672)]],
    'chunli': [[(60, 396), (110, 396), (110, 450), (60, 450)], [(528, 424), (590, 424), (590, 496), (528, 496)], [(0, 470), (240, 470), (336, 470), (356, 508), (394, 514), (402, 590), (424, 590), (430, 508), (428, 480), (448, 440), (456, 418), (480, 418), (W, 470), (W, 672), (0, 672)]]}
es_piel = lambda h, s, v: ((h <= 24) | (h >= 174)) & (s > 36) & (v > 28) | (h <= 32) & (s > 30) & (v > 205)

def pol(ps):
    m = np.zeros((H, W), np.uint8)
    for q in ps: cv2.fillPoly(m, [np.array(q, np.int32)], 1)
    return m > 0

def carga(n):
    f = ARCHIVO[n]; im = cv2.imread(os.path.join(ENTRA, (f if '-' in f or '_S' in f and f[0] == 'C' else f'Character_Select_{f}_by_UdonCrew') + '.jpg'))
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA if im.shape[1] > W else cv2.INTER_CUBIC)

def fondo(e):  # el gris del fondo es siempre 149: se saca lo que toca el borde y los huecos con ese mismo gris
    m = (np.abs(cv2.medianBlur(e, 3).astype(int) - 149).max(2) <= 9).astype(np.uint8); n, l, st, _ = cv2.connectedComponentsWithStats(m, connectivity=4); b = np.zeros((H, W), bool)
    for i in range(1, n):
        if st[i, 4] > 110 and abs(e[l == i].mean() - 149) < 1.3: b |= l == i
    # el borde del dibujo viene mezclado con el gris: se calcula cuánto tiene de línea y se le saca el gris
    v = e.max(2).astype(float); cerca = cv2.dilate(b.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; linea = cv2.erode(e, np.ones((7, 7), np.uint8)).astype(float)
    a = np.where(b, 0., 1.); q = cerca & ~b; lv = linea.max(2); a[q] = np.clip((149 - v[q]) / np.maximum(149 - lv[q], 25), 0, 1); otro = q & (v > 158) & (np.abs(e.astype(int) - 149).max(2) > 26); a[otro] = 1
    n, l, st, _ = cv2.connectedComponentsWithStats((a > .25).astype(np.uint8))  # ruido suelto del jpg
    for i in range(1, n):
        if st[i, 4] < 400: a[l == i] = 0
    c = e.astype(float); k = q & (a < .98) & ~otro; c[k] = linea[k]
    return c, a

def zonas(n, c, a):
    hs = cv2.cvtColor(cv2.bilateralFilter(c.astype(np.uint8), 5, 24, 3), cv2.COLOR_BGR2HSV).astype(int); h, s, v = hs[..., 0], hs[..., 1], hs[..., 2]; hay = a > .3; z = np.zeros((H, W), np.uint8)
    if n in PIEL: z[hay & es_piel(h, s, v) & ~pol(NO_PIEL.get(n, []))] = 1
    for k, D in ((3, ROPA), (2, PELO)):
        if n in D:
            si, no, regla = D[n]; m = hay & pol(si) & ~pol(no) & regla(h, s, v)
            if n == 'ken' and k == 2:  # las líneas finas de la cara tienen el color del pelo: quedan solo los mechones
                g = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); m &= cv2.dilate(g, np.ones((13, 13), np.uint8)) > 0; m &= ~pol([[(205, 215), (250, 235), (340, 240), (340, 205), (380, 215), (380, 270), (205, 270)]])
            z[m] = k
    if n in ('ken', 'vega', 'cammy', 'guile'):  # la línea del pelo rubio es naranja oscura, parecida a la piel
        z[(z == 1) & (h >= 12) & (s > 150) & (v < 215) & (cv2.distanceTransform((z != 2).astype(np.uint8), cv2.DIST_L2, 5) < 5)] = 2
    if n in CEJAS: z[pol(CEJAS[n]) & hay & (h >= 12) & (s > 100)] = 2
    # puntitos sueltos: toman la zona de alrededor
    for k in (1, 2, 3):
        c, l, st, _ = cv2.connectedComponentsWithStats((z == k).astype(np.uint8), connectivity=4)
        for i in range(1, c):
            if st[i, 4] < 60:
                x, y, w, t = st[i][:4]; r = (slice(max(0, y - 3), y + t + 3), slice(max(0, x - 3), x + w + 3)); m = l[r] == i; an = (cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0) & ~m; u = np.bincount(z[r][an], minlength=4); g = u[1:].argmax() + 1; z[r][m] = g if u[g] > .35 * u.sum() else 0
    # las líneas oscuras de adentro van con lo que tienen al lado, así no quedan bordes del color viejo
    orilla = cv2.dilate((a < .3).astype(np.uint8), np.ones((7, 7), np.uint8)) > 0; q = hay & (z == 0) & ((v < 120) | orilla); dist, lab = cv2.distanceTransformWithLabels((z == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); de = np.zeros(lab.max() + 1, np.uint8); de[lab[z > 0]] = z[z > 0]; m = q & (dist < np.where(orilla, 4.5, 2.6)); z[m] = de[lab[m]]
    return z

LUM = np.array([.114, .587, .299])
def tonos(c, m):  # los cuatro tonos con que está pintada la zona, de oscuro a claro
    p = c[m]; l = (p @ LUM).astype(np.float32); cv2.setRNGSeed(1); _, et, ce = cv2.kmeans(l.reshape(-1, 1), 4, None, (3, 40, .2), 4, cv2.KMEANS_PP_CENTERS); et = et.ravel(); o = np.argsort(ce.ravel())
    return [[int(round(x)) for x in np.median(p[et == i], 0)[::-1]] for i in o], [int(round(ce[i, 0])) for i in o]

ns = list(ARCHIVO); filas = -(-len(ns) // COLS); A = np.zeros((filas * ALTO, COLS * ANCHO, 4), np.uint8); Z = np.zeros((filas * ALTO, COLS * ANCHO), np.uint8); ver = []
for i, n in enumerate(ns):
    e = carga(n); c, a = fondo(e); z = zonas(n, c, a); y, x = i // COLS * ALTO, i % COLS * ANCHO
    p = cv2.resize(np.dstack([c * a[..., None], a * 255]).astype(np.float32), (ANCHO, ALTO), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:] / 255, 1e-3); A[y:y + ALTO, x:x + ANCHO] = np.clip(p, 0, 255)
    votos = np.stack([cv2.resize(((z == k) & (a > .1)).astype(np.float32), (ANCHO, ALTO), interpolation=cv2.INTER_AREA) for k in range(4)], 2); votos[..., 0] *= .8; Z[y:y + ALTO, x:x + ANCHO] = votos.argmax(2)
    print(n, {k: tonos(c, (z == j) & (a > .95)) for j, k in ((1, 'piel'), (2, 'pelo'), (3, 'ropa')) if (z == j).sum() > 400})
    if PRUEBA:
        col = np.array([[90, 90, 90], [120, 200, 255], [255, 80, 200], [80, 220, 60]], float)[z]; g = e.astype(float).mean(2, keepdims=True) / 255; o = np.where((z > 0)[..., None], col * (.25 + .75 * g), g * 255); o[a < .3] = (40, 0, 0); ver.append(cv2.resize(o.astype(np.uint8), (330, 370), interpolation=cv2.INTER_AREA))
A[A[..., 3] == 0] = 0
Image.fromarray(cv2.cvtColor(A, cv2.COLOR_BGRA2RGBA)).save(os.path.join(SALE, 'figuras.webp'), quality=84, method=6, alpha_quality=90)
# Las orillas del pelo rubio (naranja oscuro) que quedaron afuera al achicar se verían como un borde naranja en el pelo negro.
for i, n in enumerate(ns):
    if n not in ('ken', 'vega', 'cammy', 'guile'): continue
    y, x = i // 6 * ALTO, i % 6 * ANCHO; z, c = Z[y:y + ALTO, x:x + ANCHO], A[y:y + ALTO, x:x + ANCHO]; h, s, v = cv2.split(cv2.cvtColor(c[..., :3].astype(np.uint8), cv2.COLOR_BGR2HSV))
    z[(z != 2) & (c[..., 3] > 20) & (h >= 9) & (h <= 32) & (s > 135) & (v > 40) & (cv2.distanceTransform((z != 2).astype(np.uint8), cv2.DIST_L2, 5) < 3.2)] = 2
Image.fromarray(Z * 80).quantize(4).save(os.path.join(SALE, 'zonas.png'), optimize=True)
if PRUEBA:
    ver += [np.zeros_like(ver[0])] * (18 - len(ver)); cv2.imwrite(PRUEBA, np.vstack([np.hstack(ver[r * 6:r * 6 + 6]) for r in range(3)]))
