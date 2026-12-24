#!/usr/bin/env python3
"""Consolas de StarCraft para el tema, armadas con píxeles REALES del juego.

Fuente: las capturas oficiales de StarCraft: Remastered del kit de prensa de Blizzard
(blizzard.gamespress.com, "StarCraft: Remastered Announcement Press Kit": ProtossHD.png,
Terran1_HD.png, ZergHD.png, 1920×1200). Todo sale en "9-slice" para border-image:
  {raza}-base    la consola entera donde el juego muestra la unidad elegida, con la pantalla vacía (barra de abajo)
  zerg-borde     el tubo de carne suelto (borde del banner; Terran y Protoss usan el de arriba de su base)
  protoss-gema   la gema del centro de la trenza
  {raza}-marco, {raza}-boton   paneles y botones
y los íconos de arriba a la derecha (minerales, gas de cada raza, suministro) sin su recuadro azul.

Uso: python3 tools/consolas-reales.py CARPETA_CON_LAS_CAPTURAS
Imprime los cortes que van en CONSOLA (js/temas-ejemplos.js).
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', 'temas', 'starcraft', 'consola')


def rec(img, caja):
    return np.asarray(img.crop(caja).convert('RGBA'), dtype=np.float64)


def nueve(esq, arriba, costado, centro, abajo=None, esq_abajo=None):
    """Arma la imagen 9-slice con esquina (arriba-izq), borde de arriba, borde izquierdo y centro.
    Los lados que faltan salen espejando."""
    ch, cw = esq.shape[:2]
    ah, aw = arriba.shape[:2]
    lh, lw = costado.shape[:2]
    assert ah == ch and lw == cw, (esq.shape, arriba.shape, costado.shape)
    abajo = arriba[::-1] if abajo is None else abajo
    esq_abajo = esq[::-1] if esq_abajo is None else esq_abajo
    bh = abajo.shape[0]
    assert esq_abajo.shape[0] == bh
    W, H = cw + aw + cw, ch + lh + bh
    o = np.zeros((H, W, 4))
    o[:ch, :cw] = esq
    o[:ch, cw:cw + aw] = arriba
    o[:ch, cw + aw:] = esq[:, ::-1]
    o[ch:ch + lh, :cw] = costado
    o[ch:ch + lh, cw:cw + aw] = centro
    o[ch:ch + lh, cw + aw:] = costado[:, ::-1]
    o[ch + lh:, :cw] = esq_abajo
    o[ch + lh:, cw:cw + aw] = abajo
    o[ch + lh:, cw + aw:] = esq_abajo[:, ::-1]
    return o, (ch, cw, bh, cw)


def mascara(h, w, pts, k=4):
    """Contorno marcado a mano sobre la captura, con el borde suavizado (0 a 255)."""
    m = Image.new('L', (w * k, h * k), 0)
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in pts], fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS), dtype=np.float64)


def corre(a, dx):
    """Corre cada renglón dx[y] px de costado (para enderezar los lados inclinados)."""
    X = np.arange(a.shape[1])
    return np.stack([np.stack([np.interp(X + d, X, f[:, c]) for c in range(a.shape[2])], 1) for f, d in zip(a, dx)])


def acorta(a, y0, y1, n=8):
    """Saca los renglones y0..y1 y funde el corte en n renglones."""
    t = np.linspace(0, 1, n)[:, None, None]
    return np.concatenate([a[:y0], a[y0:y0 + n] * (1 - t) + a[y1 - n:y1] * t, a[y1:]])


def funde(a, x0, x1, n):
    """Tramo x0..x1 que se repite sin que se note: el final se funde con lo que hay antes del principio."""
    o = a[:, x0:x1].copy()
    t = np.linspace(0, 1, n)[None, :, None]
    o[:, -n:] = o[:, -n:] * (1 - t) + a[:, x0 - n:x0] * t
    return o


def ajusta(a, xs, de, a_, n):
    """Cerca de la columna xs estira de alto para que los contornos 'de' caigan en 'a_' (a cada lado, n px)."""
    Y = np.arange(a.shape[0])
    o = a.copy()
    for x in range(xs - n, xs + n):
        w = 1 - abs(x - xs) / n
        y = np.interp(Y, a_, [q + (d - q) * w for d, q in zip(de, a_)])
        for c in range(a.shape[2]):
            o[:, x, c] = np.interp(y, Y, a[:, x, c])
    return o


def boton(I, centro):
    """El recuadro de las armas, con su anillo de color entero. De los guiones grises se repite uno justo."""
    izq, der, x, y = slice(766, 787), slice(766, 784), 787, 1097
    def esq(sx, alto):
        e = rec(I, (sx.start, y, sx.stop, y + alto))
        e[16:, 15:] = centro
        return e
    arr, cos = rec(I, (x, y, 803, y + 23)), rec(I, (766, y + 23, 787, y + 38))
    arr[16:], cos[:, 15:] = centro, centro
    fila = lambda alto: np.concatenate([esq(izq, alto), arr[:alto], esq(der, alto)[:, ::-1]], 1)
    med = np.concatenate([cos, plano(15, 16, centro), cos[:, :18][:, ::-1]], 1)
    return np.concatenate([fila(23), med, fila(20)[::-1]]), (23, 18, 20, 21)


def base_terran(T):
    x0, y0, x1, y1 = 529, 908, 1166, 1200
    Y = np.arange(y0, y1)
    A = rec(T, (0, y0, 1920, y1))
    izq = np.interp(Y, [970, 1000, 1130, 1160, 1185, 1199], [531, 526, 512, 509, 507, 509]) - 531
    der = np.interp(Y, [968, 1000, 1130, 1160, 1185, 1199], [1164, 1168, 1174, 1176, 1178, 1177]) - 1166
    der[Y < 968] = 0
    o = corre(A, izq)
    o[:, 850:] = corre(A, der)[:, 850:]
    o = o[:, x0:x1]
    # la pantalla, sin la unidad ni los textos ni las armas
    o[971 - y0:1185 - y0, 566 - x0:1128 - x0, :3] = 8
    o[985 - y0:1170 - y0, 552 - x0:1140 - x0, :3] = 8
    o[1183 - y0:, 750 - x0:970 - x0] = o[1183 - y0:, 749 - x0:750 - x0]
    pts = [(529, 985), (530, 973), (535, 965), (545, 957), (556, 950), (567, 950), (567, 946), (571, 932), (596, 912), (632, 912), (639, 932),
           (688, 932), (704, 912), (811, 912), (821, 932), (957, 932), (963, 911), (1120, 911), (1127, 925), (1136, 932), (1146, 942), (1152, 951),
           (1157, 959), (1162, 968), (1166, 987), (1166, 1200), (529, 1200)]
    o[..., 3] = mascara(y1 - y0, x1 - x0, [(x - x0, y - y0) for x, y in pts])
    # el panel es el mismo marco, sin las cajas de arriba
    m = o[953 - y0:]
    m = np.concatenate([m[:, :40], funde(m, 846 - x0, 936 - x0, 12), m[:, -40:]], 1)
    m[(m[..., :3].max(2) < 12) & (m[..., 3] > 250)] = (6, 8, 11, 225)
    return (acorta(o, 1000 - y0, 1164 - y0), (88, 1166 - 946, 34, 832 - x0)), (acorta(m, 50, 210), (47, 40, 34, 40))


def trenza(P, y0, y1):
    """Tramo recto de la trenza dorada, de anillo a anillo: se repite sin corte."""
    return funde(rec(P, (0, y0, 1920, y1)), 749, 839, 8)


def marco_celeste(P, w, pantalla=None):
    """El marco celeste cerrado de la pantalla protoss: esquina de abajo a la izquierda, y tramo recto."""
    e = rec(P, (516, 1160, 516 + w, 1200))
    e[:, :1, :3] *= .4
    if pantalla:      # adentro, el mismo fondo que el resto del panel
        e[(e[..., :3].max(2) < 30) & (np.arange(w) > 14) & (np.arange(40)[:, None] < 33)] = pantalla
    c = np.repeat(e[:, -1:], 90, axis=1)
    return e, c


def base_protoss(P):
    x0, w = 575, 749 - 575
    izq = rec(P, (x0, 868, 749, 946))
    izq[..., 3] = mascara(78, w, [(-1, 2), (8, 13), (15, 21), (23, 27), (33, 32), (45, 35), (w + 9, 35), (w + 9, 79), (-1, 79)])
    med = trenza(P, 868, 946)
    med[..., 3] = mascara(78, 90, [(-9, 35), (99, 35), (99, 79), (-9, 79)])
    e, c = marco_celeste(P, w)
    ab = np.concatenate([e, c, e[:, ::-1]], 1)
    o = np.concatenate([np.concatenate([izq, med, izq[:, ::-1]], 1), plano(2, ab.shape[1], (0, 0, 8, 255)), ab[::-1], ab])
    return o, (118, w, 38, w)


CARNE = [(545, 850), (553, 849), (566, 853), (580, 860), (592, 867), (603, 875), (612, 888), (622, 900), (628, 907), (640, 911), (652, 915), (664, 916),
         (680, 913), (700, 908), (716, 905), (730, 903), (745, 902), (760, 901), (775, 902), (790, 907), (803, 913), (815, 918), (830, 919), (870, 919),
         (900, 918), (930, 918), (950, 919), (965, 916), (985, 913), (1005, 912), (1030, 916), (1050, 912), (1068, 906), (1085, 900), (1110, 898),
         (1140, 901), (1157, 899), (1166, 903), (1172, 910), (1177, 922), (1181, 935)]
# el lado de abajo del tubo, de derecha a izquierda
PANZA = [(1181, 975), (1150, 972), (1125, 962), (1100, 955), (1075, 951), (1050, 952), (1020, 957), (990, 963), (970, 970), (950, 973), (900, 972), (870, 976),
         (845, 977), (825, 971), (800, 960), (775, 953), (740, 954), (710, 960), (680, 965), (650, 968), (620, 970), (600, 968), (570, 974), (545, 978)]


def zerg(Z):
    """Consola infestada con la pantalla vacía. Devuelve el marco de los paneles, la base y el tubo de arriba suelto."""
    x0, y0, x1, y1 = 545, 848, 1181, 1200
    Y = np.arange(y0, y1)
    A = rec(Z, (0, y0, 1920, y1))
    der = np.interp(Y, [1005, 1040, 1100, 1140, 1150, 1156], [1181, 1181, 1175, 1176, 1180, 1181]) - 1181
    A[:, 1000:] = corre(A, der)[:, 1000:]
    # abajo, donde el juego tapa con las armas: la misma carne, espejada
    A[1165 - y0:, 760:955] = A[1165 - y0:, 565:760][:, ::-1].copy()
    fondo = (12, 10, 7, 255)
    A[986 - y0:1168 - y0, 600:1100] = fondo
    A[1000 - y0:1150 - y0, 574:1125] = fondo
    letras = np.zeros(A.shape[:2], np.uint8)
    letras[974 - y0:990 - y0, 855:1100] = 255 * (A[974 - y0:990 - y0, 855:1100, :3].min(2) > 45)
    A[np.asarray(Image.fromarray(letras).filter(ImageFilter.MaxFilter(5))) > 0] = fondo
    A[..., 3] = 0
    tubo = A.copy()
    A[:, x0:x1, 3] = mascara(y1 - y0, x1 - x0, [(x - x0, y - y0) for x, y in CARNE + [(1181, 1200), (545, 1200)]])
    tubo[:, x0:x1, 3] = mascara(y1 - y0, x1 - x0, [(x - x0, y - y0) for x, y in CARNE + PANZA])
    sal = []
    for q in (A, tubo):
        # el tramo que se repite va de 650 a 870 (anillos en las dos puntas): ahí el tubo tiene que tener el mismo alto
        q = ajusta(q, 870, [0, 919 - y0, 978 - y0, 1010 - y0, y1 - y0], [0, 915 - y0, 968 - y0, 1010 - y0, y1 - y0], 60)
        sal.append(q[:, x0:x1])
    # panel: la punta derecha de los dos lados, y al medio el tubo; los costados se repiten de alto
    A = sal[0][895 - y0:].copy()
    A[1040 - 895:1138 - 895] = funde(A.transpose(1, 0, 2), 1040 - 895, 1138 - 895, 14).transpose(1, 0, 2)
    punta = A[:, 870 - x0:]
    marco = np.concatenate([punta[:, ::-1], A[:, 650 - x0:870 - x0], punta], 1), (145, 311, 62, 311)
    return marco, (acorta(sal[0], 1040 - y0, 1138 - y0, 14), (1040 - y0, 1181 - 870, 62, 105)), (sal[1][34:132, 67:], (0, 1181 - 870, 98, 38))


def icono(img, x, silueta=False):
    """Ícono del marcador de arriba a la derecha, sin el recuadro azul marino. El suministro es una silueta
    negra sobre lila: queda la silueta, en ese lila, para que se vea sobre la consola oscura."""
    a = np.asarray(img.crop((x, 7, x + 36, 43)).convert('RGB').resize((144, 144), Image.LANCZOS), dtype=np.float64)
    if silueta:
        luz = np.clip((a.mean(2) - 60) / 90, 0, 1)
        al = 1 - luz
        al[:18], al[-18:], al[:, :18], al[:, -18:] = 0, 0, 0, 0
        o = np.dstack([np.full(a.shape, (201., 200., 240.)), al * 255])
    else:
        # el fondo es azul marino: poco rojo y poco verde
        al = np.clip((np.maximum(a[..., 0], a[..., 1]) - 42) / 40, 0, 1)
        al[:8], al[-8:], al[:, :8], al[:, -8:] = 0, 0, 0, 0
        o = np.dstack([a, al * 255])
    return o


def plano(h, w, rgba):
    o = np.zeros((h, w, 4))
    o[:] = rgba
    return o


def guardar(nombre, a):
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, nombre + '.webp'), 'WEBP', quality=90, method=6)


def main(dir_):
    T = Image.open(os.path.join(dir_, 'Terran1_HD.png'))
    P = Image.open(os.path.join(dir_, 'ProtossHD.png'))
    Z = Image.open(os.path.join(dir_, 'ZergHD.png'))
    css = {}

    def hecho(raza, pieza, o, s, k):
        """s = cortes (arriba, der, abajo, izq) en px de la imagen; k = px de pantalla por px de imagen."""
        guardar(f'{raza}-{pieza}', o)
        css[(raza, pieza)] = (s, tuple(round(v * k, 1) for v in s))

    # ---------- TERRAN: marco de acero con las cajas de control (luces rojas) arriba
    base, marco = base_terran(T)
    hecho('terran', 'marco', *marco, .5)
    hecho('terran', 'boton', *boton(T, (14, 40, 22, 240)), .42)
    hecho('terran', 'base', *base, .54)

    # ---------- PROTOSS: trenza dorada recta + marco celeste cerrado
    e, c = marco_celeste(P, 30, (4, 8, 20, 225))
    oro = trenza(P, 903, 935)
    esq = np.concatenate([rec(P, (719, 903, 749, 935)), e[::-1][:24]])
    o, s = nueve(esq, np.concatenate([oro, c[::-1][:24]]), np.repeat(e[:1], 40, axis=0), plano(40, 90, (4, 8, 20, 225)), abajo=c[-24:], esq_abajo=e[-24:])
    hecho('protoss', 'marco', o, s, .45)
    hecho('protoss', 'boton', *boton(P, (10, 24, 64, 240)), .42)
    hecho('protoss', 'base', *base_protoss(P), .54)
    g = rec(P, (880, 886, 1016, 942))
    g[..., 3] = mascara(56, 136, [(4, 17), (20, 10), (40, 6), (70, 4), (100, 6), (120, 10), (133, 17), (124, 29), (112, 39), (98, 46), (78, 51), (60, 51), (42, 46), (28, 38), (15, 27)])
    guardar('protoss-gema', g)

    # ---------- ZERG: el tubo de carne con anillos, sobre la consola infestada
    hecho('zerg', 'boton', *boton(Z, (60, 16, 10, 240)), .42)
    marco, base, borde = zerg(Z)
    hecho('zerg', 'marco', *marco, .3)
    hecho('zerg', 'base', *base, .54)
    hecho('zerg', 'borde', *borde, .42)

    # ---------- marcador: minerales, gas de cada raza y suministro
    for raza, I in (('terran', T), ('protoss', P), ('zerg', Z)):
        guardar(f'../gas-{raza}', icono(I, 1579))
        guardar(f'../suministro-{raza}', icono(I, 1749, silueta=True))
    guardar('../minerales', icono(T, 1409))

    for (r, p), (s, px) in css.items():
        print(f'{r:8} {p:6} corte {s}  px {px}')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
