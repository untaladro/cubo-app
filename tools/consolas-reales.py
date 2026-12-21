#!/usr/bin/env python3
"""Consolas de StarCraft para el tema, armadas con píxeles REALES del juego.

Fuente: las capturas oficiales de StarCraft: Remastered del kit de prensa de Blizzard
(blizzard.gamespress.com, "StarCraft: Remastered Announcement Press Kit": ProtossHD.png,
Terran1_HD.png, ZergHD.png, 1920×1200). De cada consola se recortan esquina, borde de arriba y
borde del costado, y se arma un "9-slice" para border-image (lo que no se ve se saca espejando).

Uso: python3 tools/consolas.py && python3 tools/consolas-reales.py CARPETA_CON_LAS_CAPTURAS
(primero la carne dibujada del marco zerg; después todo lo real)
Escribe temas/starcraft/consola/{raza}-{marco,boton,barra}.webp e imprime el CSS que corresponde.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'temas', 'starcraft', 'consola')


def rec(img, caja):
    return np.asarray(img.crop(caja).convert('RGBA'), dtype=np.float64)


def sin_fondo(a, fondo):
    """Vuelve transparente el piso del mapa que se cuela en los recortes (según la raza)."""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if fondo == 'naranja':      # tierra de Terran
        m = (r - b > 70) & (r > 120) & (g > 60)
    elif fondo == 'gris':       # suelo de Char detrás de la carne zerg: gris azulado, no rojizo
        m = (r < g * 1.12 + 8) & (r < 120) & (np.abs(r - b) < 30)
    else:
        return a
    a = a.copy()
    a[..., 3] = np.where(m, 0, a[..., 3])
    return a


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


def franja(img, caja, contorno=None):
    """Tramo real de la consola, entero. Arriba se ve el mapa: se recorta por 'contorno', la línea de
    arriba de la consola marcada a mano (puntos x, y en px de la captura), con borde suavizado."""
    a = rec(img, caja)
    if contorno:
        x0, y0, x1, y1 = caja
        k = 4
        m = Image.new('L', ((x1 - x0) * k, (y1 - y0) * k), 0)
        pts = [((x - x0) * k, (y - y0) * k) for x, y in contorno] + [((x1 - x0) * k, (y1 - y0) * k), (0, (y1 - y0) * k)]
        ImageDraw.Draw(m).polygon(pts, fill=255)
        m = np.asarray(m.resize((x1 - x0, y1 - y0), Image.LANCZOS), dtype=np.float64) / 255
        a[..., 3] = a[..., 3] * m
    return a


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

    # ---------- TERRAN: barra de acero con las cajas de control (luces rojas) arriba
    esq = sin_fondo(rec(T, (524, 932, 562, 972)), 'naranja')
    arr = sin_fondo(rec(T, (562, 932, 642, 972)), 'naranja')       # caja con dos luces + barra
    cos = rec(T, (524, 1000, 562, 1040))
    o, s = nueve(esq, arr, cos, plano(40, 80, (6, 8, 11, 225)), abajo=rec(T, (700, 950, 780, 972))[::-1],
                 esq_abajo=rec(T, (524, 950, 562, 972))[::-1])
    hecho('terran', 'marco', o, s, .5)
    # botón: el recuadro de arma con borde verde
    esq = rec(T, (771, 1101, 789, 1119))
    o, s = nueve(esq, rec(T, (797, 1101, 831, 1119)), rec(T, (771, 1124, 789, 1148)), plano(24, 34, (14, 40, 22, 240)))
    hecho('terran', 'boton', o, s, .42)
    # barra de abajo: la fila de cajas de control y la barra, sobre acero oscuro
    o = franja(T, (520, 880, 1400, 972), [(520, 880), (565, 880), (565, 912), (630, 912), (633, 932), (680, 932), (684, 910), (818, 910),
                 (822, 932), (958, 932), (962, 910), (1135, 910), (1150, 932), (1280, 932), (1284, 880), (1400, 880)])
    o = sin_fondo(o, 'naranja')
    guardar('terran-barra', o)

    # ---------- PROTOSS: trenza dorada recta + marco de doble línea celeste
    oro = rec(P, (0, 780, 90, 812))                 # trenza dorada (recta en ese tramo)
    def con_oro(pieza, x0, x1):
        return np.concatenate([oro[:, x0:x1], pieza])
    esq = con_oro(rec(P, (521, 944, 551, 968)), 0, 30)
    arr = con_oro(rec(P, (620, 944, 680, 968)), 30, 90)
    cos = rec(P, (521, 1000, 551, 1040))
    o, s = nueve(esq, arr, cos, plano(40, 60, (4, 8, 20, 225)), abajo=rec(P, (620, 944, 680, 968))[::-1],
                 esq_abajo=rec(P, (521, 944, 551, 968))[::-1])
    hecho('protoss', 'marco', o, s, .45)
    esq = rec(P, (771, 1101, 789, 1119))
    o, s = nueve(esq, rec(P, (797, 1101, 831, 1119)), rec(P, (771, 1124, 789, 1148)), plano(24, 34, (10, 24, 64, 240)))
    hecho('protoss', 'boton', o, s, .42)
    # el arco dorado del centro, con la hoja; arriba, todo lo que no es oro es mapa
    o = franja(P, (520, 840, 1400, 972), [(520, 840), (570, 840), (588, 864), (606, 888), (622, 901), (870, 901), (890, 891), (940, 887),
                 (975, 894), (990, 903), (1085, 903), (1100, 894), (1125, 891), (1145, 898), (1160, 906), (1200, 916), (1240, 924),
                 (1330, 924), (1350, 905), (1370, 872), (1388, 846), (1395, 840), (1400, 840)])
    guardar('protoss-barra', o)

    # ---------- ZERG: el tubo de carne con anillos, sobre la consola infestada
    # (el marco de los paneles zerg es la carne dibujada de tools/consolas.py: repetido, el tubo real parece una soga)
    esq = rec(Z, (771, 1101, 789, 1119))
    o, s = nueve(esq, rec(Z, (797, 1101, 831, 1119)), rec(Z, (771, 1124, 789, 1148)), plano(24, 34, (60, 16, 10, 240)))
    hecho('zerg', 'boton', o, s, .42)
    o = franja(Z, (520, 800, 1400, 972), [(520, 800), (545, 800), (545, 846), (560, 846), (578, 864), (598, 890), (620, 907), (660, 907),
                 (700, 900), (740, 896), (780, 903), (820, 915), (870, 912), (900, 908), (950, 905), (1000, 900), (1050, 895), (1100, 892),
                 (1150, 895), (1200, 893), (1250, 886), (1290, 874), (1320, 858), (1350, 846), (1380, 840), (1400, 838)])
    guardar('zerg-barra', o)

    for (r, p), (s, px) in css.items():
        print(f'{r:8} {p:6} corte {s}  px {px}')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
