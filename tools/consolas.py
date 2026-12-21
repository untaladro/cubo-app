#!/usr/bin/env python3
"""Consolas de StarCraft para el tema: marcos de paneles, botones y la barra de abajo de cada raza.

Están calcadas de las consolas reales de StarCraft: Remastered (las miniaturas de la StarCraft Wiki,
TerranRemastered / ProtossRemastered / ZergRemastered_Console_Game1), generadas en alta resolución:
- Terran: chapa gris cepillada, placas con franjas de peligro arriba, hilera de remaches, tornillos.
- Protoss: paneles azul profundo, ribete plateado, línea celeste y la soga dorada trenzada arriba.
- Zerg: la consola terran infestada: metal oxidado tapado por carne rojiza con pliegues y venas.

Cada imagen es un "9-slice" para border-image: bordes (T, D, A, I en px de pantalla) y un tramo P
que se repite (border-image-repeat: round). Todo es periódico en P, así las repeticiones no se notan.
Se dibuja a 3x para que se vea nítido en el celu. Uso: python3 tools/consolas.py  (escribe temas/starcraft/consola/)
"""
import os
import numpy as np
from PIL import Image

S = 3
OUT = os.path.join(os.path.dirname(__file__), '..', 'temas', 'starcraft', 'consola')
rng = np.random.default_rng(1998)


def ruido(n, f0, f1, aniso=1.0):
    """Ruido suave y periódico (n×n px) con frecuencias entre f0 y f1 ciclos por período."""
    fy = np.fft.fftfreq(n) * n
    fx = np.fft.fftfreq(n) * n
    FX, FY = np.meshgrid(fx, fy)
    r = np.sqrt((FX / aniso) ** 2 + (FY * 1.0) ** 2)
    banda = (r >= f0) & (r <= f1)
    amp = np.where(banda, 1.0 / np.maximum(r, 1), 0)
    spec = amp * np.exp(2j * np.pi * rng.random((n, n)))
    z = np.real(np.fft.ifft2(spec))
    z -= z.min()
    return z / max(z.max(), 1e-9)


class Lienzo:
    """Imagen de (I+P+D) × (T+P+A) px de pantalla, a escala S. Coordenadas en px de pantalla."""

    def __init__(self, T, D, A, I, P):
        self.T, self.D, self.A, self.I, self.P = T, D, A, I, P
        self.w, self.h = (I + P + D) * S, (T + P + A) * S
        self.n = P * S
        y, x = np.mgrid[0:self.h, 0:self.w]
        self.x, self.y = (x + .5) / S, (y + .5) / S
        self.rgb = np.zeros((self.h, self.w, 3))
        self.a = np.zeros((self.h, self.w))

    def per(self, z):
        """Lleva un ruido periódico n×n a todo el lienzo (alineado con el tramo que se repite)."""
        iy = (np.arange(self.h) - self.T * S) % self.n
        ix = (np.arange(self.w) - self.I * S) % self.n
        return z[np.ix_(iy, ix)]

    def lx(self):
        """x local dentro del tramo que se repite (en los bordes de arriba y abajo)."""
        return (self.x - self.I) % self.P

    def ly(self):
        return (self.y - self.T) % self.P

    def pintar(self, m, col, alfa=1.0):
        m = np.clip(m, 0, 1) * alfa
        col = np.broadcast_to(np.asarray(col, float), self.rgb.shape) if np.ndim(col) == 1 else col
        self.rgb = self.rgb * (1 - m[..., None]) + col * m[..., None]
        self.a = self.a + (1 - self.a) * m

    def marco(self):
        """Máscara del marco (todo lo que no es el centro)."""
        c = (self.x > self.I) & (self.x < self.I + self.P) & (self.y > self.T) & (self.y < self.T + self.P)
        return ~c

    def guardar(self, nombre, centro=None):
        if centro is not None:
            c = ~self.marco()
            self.rgb[c] = centro[:3]
            self.a[c] = centro[3]
        if 'SOLO' in globals() and nombre not in SOLO:
            return
        img = np.dstack([np.clip(self.rgb, 0, 255), np.clip(self.a, 0, 1) * 255]).astype(np.uint8)
        os.makedirs(OUT, exist_ok=True)
        Image.fromarray(img, 'RGBA').save(os.path.join(OUT, nombre + '.webp'), 'WEBP', quality=88, method=6)
        print(nombre, img.shape[1], 'x', img.shape[0], 'slice', [v * S for v in (self.T, self.D, self.A, self.I)], 'px', (self.T, self.D, self.A, self.I))


def caja(L, x0, y0, x1, y1, suave=0.5):
    """Rectángulo con borde suave (en px de pantalla)."""
    k = suave
    return (np.clip((L.x - x0) / k + .5, 0, 1) * np.clip((x1 - L.x) / k + .5, 0, 1)
            * np.clip((L.y - y0) / k + .5, 0, 1) * np.clip((y1 - L.y) / k + .5, 0, 1))


def disco(L, cx, cy, r, x=None, y=None):
    x = L.x if x is None else x
    y = L.y if y is None else y
    d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
    return np.clip((r - d) * S * .7 + .5, 0, 1), d


def remache(L, cx, cy, r, x=None, y=None, base=(150, 156, 164)):
    m, d = disco(L, cx, cy, r, x, y)
    x = L.x if x is None else x
    y = L.y if y is None else y
    luz = np.clip(1 - np.sqrt((x - cx + r * .35) ** 2 + (y - cy + r * .35) ** 2) / (r * 1.1), 0, 1)
    col = np.asarray(base, float) * (.45 + .75 * luz[..., None])
    sombra, _ = disco(L, cx + r * .35, cy + r * .45, r * 1.15, x, y)
    L.pintar(sombra * (1 - m), (8, 8, 10), .6)
    L.pintar(m, col)


def bisel(L, x0, y0, x1, y1, ancho, claro, oscuro, alfa=.8):
    """Luz arriba-izquierda y sombra abajo-derecha de una caja."""
    L.pintar(caja(L, x0, y0, x1, y0 + ancho) + caja(L, x0, y0, x0 + ancho, y1), claro, alfa)
    L.pintar(caja(L, x0, y1 - ancho, x1, y1) + caja(L, x1 - ancho, y0, x1, y1), oscuro, alfa)


# ---------------------------------------------------------------- TERRAN
def acero(L, base=(74, 80, 88), var=26):
    cep = L.per(ruido(L.n, 6, 60, aniso=7))  # cepillado horizontal
    man = L.per(ruido(L.n, 1, 6))             # manchas grandes
    g = (cep - .5) * var + (man - .5) * var * .9
    return np.clip(np.asarray(base, float) + g[..., None], 0, 255)


def peligro(L, x0, y0, x1, y1, periodo=8):
    """Placa hundida con franjas amarillas y negras, sucia (como arriba de la consola terran)."""
    L.pintar(caja(L, x0 - .8, y0 - .8, x1 + .8, y1 + .8), (14, 15, 18))
    t = ((L.x + L.y) % periodo) / periodo
    franja = np.clip((np.abs(t - .5) - .25) * 10 + .5, 0, 1)
    mugre = L.per(ruido(L.n, 3, 40))
    amarillo = np.array([176, 160, 66]) * (.7 + .45 * mugre[..., None])
    negro = np.array([24, 23, 20]) * (.8 + .5 * mugre[..., None])
    col = amarillo * franja[..., None] + negro * (1 - franja[..., None])
    vin = np.clip(np.minimum(L.y - y0, y1 - L.y) / 3, .45, 1)  # más oscuro contra los bordes
    L.pintar(caja(L, x0, y0, x1, y1), col * vin[..., None])
    L.pintar(caja(L, x0, y1 - .7, x1, y1), (150, 156, 164), .5)


def terran():
    # Marco de panel
    T, D, A, I, P = 20, 11, 11, 11, 56
    L = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    L.pintar(L.marco() * 1.0, acero(L))
    bisel(L, 0, 0, W, H, 1.2, (170, 178, 188), (12, 13, 16))
    L.pintar(caja(L, 0, 0, W, .7) + caja(L, 0, H - .7, W, H) + caja(L, 0, 0, .7, H) + caja(L, W - .7, 0, W, H), (0, 0, 0))
    # placas de peligro, una por tramo arriba (en las esquinas, el acero con un tornillo grande)
    lx = L.lx()
    enTramo = (L.x >= I) & (L.x < I + P)
    sel = enTramo & (lx > 2.5) & (lx < P - 2.5) & (L.y > 3) & (L.y < 14)
    antes = L.rgb.copy(), L.a.copy()
    peligro(L, -1e9, 3.6, 1e9, 13.4)
    L.rgb = np.where(sel[..., None], L.rgb, antes[0])
    L.a = np.where(sel, L.a, antes[1])
    # marco de cada placa y sus remaches
    L.pintar((enTramo & (((lx > 1.6) & (lx < 2.6)) | ((lx > P - 2.6) & (lx < P - 1.6))) & (L.y > 2.6) & (L.y < 14.4)) * 1.0, (16, 17, 20))
    for cx in (4.6, P - 4.6):
        remache(L, cx, 5.6, .9, x=lx, base=(170, 176, 184))
        remache(L, cx, 11.4, .9, x=lx, base=(170, 176, 184))
    for cx in (5.5, W - 5.5):
        remache(L, cx, 8.5, 2.6)
    # hilera de remaches debajo de las placas
    L.pintar(caja(L, 2, 15.4, W - 2, 18.6), (22, 24, 28))
    lx4 = (L.x - I) % 4
    remache(L, 2, 17, .75, x=lx4, base=(128, 134, 142))
    # canaleta en los costados y abajo
    for x0 in (4.5, W - 6.5):
        L.pintar(caja(L, x0, T, x0 + 2, H - 4) * 1.0, (28, 30, 34))
        L.pintar(caja(L, x0, T, x0 + .6, H - 4) * 1.0, (120, 126, 134), .6)
    ly = L.ly()
    for cx in (3, W - 3):
        remache(L, cx, P / 2, 1.1, y=ly, base=(150, 156, 164))
    L.pintar(caja(L, 4, H - 6.5, W - 4, H - 4.5) * 1.0, (28, 30, 34))
    # labio interior
    bisel(L, I - 1.6, T - 1.6, I + P + 1.6, T + P + 1.6, 1.6, (14, 15, 18), (120, 128, 138), 1)
    L.guardar('terran-marco', centro=(6, 9, 13, .84))

    # Botón: chapa con bisel y dos tornillos chicos
    T = D = A = I = 7
    P = 24
    B = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    B.pintar(B.marco() * 1.0, acero(B, (86, 94, 104), 22))
    bisel(B, 0, 0, W, H, 1.4, (190, 198, 208), (10, 11, 14), .9)
    B.pintar(caja(B, 0, 0, W, .6) + caja(B, 0, H - .6, W, H) + caja(B, 0, 0, .6, H) + caja(B, W - .6, 0, W, H), (0, 0, 0))
    for cx in (3.6, W - 3.6):
        remache(B, cx, 3.6, .9)
        remache(B, cx, H - 3.6, .9)
    bisel(B, I - 1, T - 1, I + P + 1, T + P + 1, 1, (16, 18, 22), (130, 138, 148), 1)
    B.guardar('terran-boton', centro=(30, 52, 78, .92))

    # Barra de abajo: placa de acero con franja de peligro arriba y remaches
    T, D, A, I, P = 16, 0, 0, 0, 56
    Bar = Lienzo(T, D, A, I, P)
    Bar.pintar(np.ones((Bar.h, Bar.w)), acero(Bar, (60, 66, 74), 22))
    sel = (Bar.y < 6)
    antes = Bar.rgb.copy(), Bar.a.copy()
    peligro(Bar, -1e9, 1.2, 1e9, 5.6)
    Bar.rgb = np.where(sel[..., None], Bar.rgb, antes[0])
    Bar.a = np.where(sel, Bar.a, antes[1])
    Bar.pintar(caja(Bar, -1e9, 0, 1e9, 1.2), (150, 158, 168))
    Bar.pintar(caja(Bar, -1e9, 6.2, 1e9, 10), (22, 24, 28))
    remache(Bar, 2, 8.1, .8, x=Bar.lx() % 4, base=(128, 134, 142))
    Bar.pintar(caja(Bar, -1e9, 10, 1e9, 11) * 1.0, (120, 128, 138), .5)
    Bar.pintar(np.clip((Bar.y - 11) / (P - 11), 0, 1) * (Bar.y > 11), (6, 8, 11), .85)
    Bar.guardar('terran-barra')


# ---------------------------------------------------------------- PROTOSS
def soga(L, y0, y1, periodo=8, lx=None):
    """Banda de oro trenzada (la soga dorada de arriba de la consola protoss)."""
    lx = L.x if lx is None else lx
    v = np.clip((L.y - y0) / (y1 - y0), 0, 1)
    cil = np.sin(v * np.pi) ** .6 * (1 - .35 * v)  # luz de cilindro, más arriba
    t = ((lx + (L.y - y0) * 1.3) % periodo) / periodo
    bulto = np.sin(t * np.pi) ** .8                  # cada hebra abultada
    surco = np.clip(1 - np.minimum(t, 1 - t) * 14, 0, 1)
    ruid = L.per(ruido(L.n, 4, 40))
    luz = np.clip(cil * (.55 + .6 * bulto), 0, 1.15)
    oro = np.array([255, 226, 138]) * luz[..., None] + np.array([92, 58, 12]) * (1 - np.clip(luz, 0, 1)[..., None])
    oro = oro * (.85 + .3 * ruid[..., None]) * (1 - .6 * surco[..., None])
    brillo = np.clip((cil - .8) * 5, 0, 1) * bulto
    oro = oro + np.array([255, 250, 220]) * .35 * brillo[..., None]
    m = caja(L, -1e9, y0, 1e9, y1, .6)
    L.pintar(caja(L, -1e9, y0 - .7, 1e9, y1 + .7, .6), (30, 18, 4), .9)
    L.pintar(m, oro)


def azul(L, base=(16, 30, 60)):
    z = L.per(ruido(L.n, 1, 8)) - .5
    f = L.per(ruido(L.n, 8, 50, aniso=.2)) - .5  # vetas verticales finas
    return np.clip(np.asarray(base, float) + (z * 22 + f * 10)[..., None] * np.array([.6, .8, 1.2]), 0, 255)


def redondeo(L, W, H, rs):
    """Máscara del contorno con esquinas redondeadas (rs = radio de cada esquina: ai, ad, bd, bi)."""
    m = np.ones((L.h, L.w))
    for (cx, cy, r, sx, sy) in ((rs[0], rs[0], rs[0], -1, -1), (W - rs[1], rs[1], rs[1], 1, -1),
                                (W - rs[2], H - rs[2], rs[2], 1, 1), (rs[3], H - rs[3], rs[3], -1, 1)):
        if r <= 0:
            continue
        zona = ((L.x - cx) * sx > 0) & ((L.y - cy) * sy > 0)
        d = np.sqrt((L.x - cx) ** 2 + (L.y - cy) ** 2)
        m = np.where(zona, np.clip((r - d) * S * .7 + .5, 0, 1), m)
    return m


def protoss():
    T, D, A, I, P = 19, 10, 10, 10, 56
    L = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    forma = redondeo(L, W, H, (6, 10, 6, 6))
    Y = 4  # todo lo de abajo de la soga se corre 4 px
    L.pintar(forma * L.marco(), azul(L))
    # ribete plateado-lila por fuera y canal oscuro
    interior = redondeo(L, W, H, (6, 10, 6, 6))
    borde = forma - np.clip(caja(L, 2, 2, W - 2, H - 2, .6) * redondeo(L, W, H, (5, 8, 5, 5)), 0, 1)
    L.pintar(np.clip(borde, 0, 1), (206, 190, 214))
    L.pintar(np.clip(forma - caja(L, .8, .8, W - .8, H - .8, .5), 0, 1), (10, 8, 20))
    # soga dorada arriba
    sel = (L.y < 11.6) & (forma > .5)
    antes = L.rgb.copy(), L.a.copy()
    soga(L, .6, 11, periodo=7)
    L.rgb = np.where(sel[..., None], L.rgb, antes[0])
    L.a = np.where(sel, L.a, antes[1])
    # placa superior hundida con el detalle central de cada tramo
    lx = L.lx()
    L.pintar(caja(L, 3, 9 + Y, W - 3, 13.4 + Y), (8, 16, 34))
    L.pintar(caja(L, 3, 13.4 + Y, W - 3, 14 + Y), (60, 150, 210), .8)
    L.pintar(((L.x >= I) & (L.x < I + P)) * caja(L, -1e9, 9.8 + Y, 1e9, 12.6 + Y) * (np.abs(lx - P / 2) < 3.2), (30, 60, 104))
    L.pintar(((L.x >= I) & (L.x < I + P)) * disco(L, P / 2, 11.2 + Y, 1, x=lx)[0], (90, 190, 236))
    # línea celeste interior y canal
    for (x0, x1) in ((I - 3, I - 2.3), (I + P + 2.3, I + P + 3)):
        L.pintar(caja(L, x0, T, x1, T + P + 2), (62, 160, 214), .9)
    L.pintar(caja(L, I - 3, T + P + 2.3, I + P + 3, T + P + 3), (62, 160, 214), .9)
    bisel(L, I - 1.4, T - 1, I + P + 1.4, T + P + 1.4, 1.4, (4, 8, 18), (40, 80, 130), 1)
    # brillo celeste (energía) en el canal interior
    L.guardar('protoss-marco', centro=(6, 10, 24, .82))

    # Botón: azul con ribete dorado y cristal
    T = D = A = I = 7
    P = 24
    B = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    forma = redondeo(B, W, H, (6, 2, 6, 2))
    B.pintar(forma * B.marco(), azul(B, (24, 46, 96)))
    v = np.clip(B.y / H, 0, 1)
    orob = np.array([255, 224, 140]) * (1 - v[..., None]) + np.array([150, 104, 24]) * v[..., None]
    B.pintar(np.clip(forma - caja(B, 1.4, 1.4, W - 1.4, H - 1.4, .5) * redondeo(B, W, H, (5, 1.5, 5, 1.5)), 0, 1), orob)
    B.pintar(np.clip(forma - caja(B, .5, .5, W - .5, H - .5, .4), 0, 1), (30, 18, 4))
    B.pintar(caja(B, I - 1.2, T - 1.2, I + P + 1.2, T + P + 1.2) * (~((B.x > I) & (B.x < I + P) & (B.y > T) & (B.y < T + P))), (62, 160, 214), .9)
    B.guardar('protoss-boton', centro=(26, 48, 108, .94))

    # Barra de abajo: soga dorada, ribete y panel azul
    T, D, A, I, P = 18, 0, 0, 0, 56
    Bar = Lienzo(T, D, A, I, P)
    Bar.pintar(np.ones((Bar.h, Bar.w)), azul(Bar, (14, 24, 52)))
    soga(Bar, .6, 9.4, periodo=7)
    Bar.pintar(caja(Bar, -1e9, 10.1, 1e9, 11.1), (206, 190, 214))
    Bar.pintar(caja(Bar, -1e9, 11.1, 1e9, 11.8), (10, 8, 20))
    Bar.pintar(caja(Bar, -1e9, 14, 1e9, 14.6), (62, 160, 214), .8)
    Bar.pintar(np.clip((Bar.y - 15) / (P - 15), 0, 1) * (Bar.y > 15), (4, 7, 18), .8)
    Bar.guardar('protoss-barra')


# ---------------------------------------------------------------- ZERG (consola terran infestada)
def carne(L):
    """Carne rojiza en relieve: bultos grandes iluminados desde arriba a la izquierda, pliegues y venas violáceas."""
    h = L.per(ruido(L.n, 2, 6)) * .65 + L.per(ruido(L.n, 6, 14)) * .35
    gy, gx = np.gradient(h * S * 6)
    luz = np.clip(.55 - (gx + gy) * .9, 0, 1.2)          # luz desde arriba-izquierda
    pl = np.clip(1 - np.abs(L.per(ruido(L.n, 4, 10)) - .5) * 9, 0, 1)   # surcos entre bultos
    v = L.per(ruido(L.n, 3, 9))
    vena = np.clip(1 - np.abs(v - .5) * 40, 0, 1)
    oscuro, medio, claro = np.array([52, 14, 14]), np.array([140, 58, 46]), np.array([222, 140, 112])
    t = np.clip(h * .5 + luz * .6, 0, 1)
    col = np.where((t < .5)[..., None], oscuro + (medio - oscuro) * (t / .5)[..., None], medio + (claro - medio) * ((t - .5) / .5)[..., None])
    col = col * (1 - .5 * pl[..., None])
    col = col * (1 - .45 * vena[..., None]) + np.array([96, 70, 160]) * .45 * vena[..., None]
    return col, luz / 1.2


def zerg():
    T, D, A, I, P = 20, 14, 15, 14, 56
    L = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    # debajo: el metal terran oxidado con sus placas de peligro apagadas
    L.pintar(L.marco() * 1.0, acero(L, (58, 50, 46), 24))
    lx = L.lx()
    enTramo = (L.x >= I) & (L.x < I + P)
    sel = enTramo & (lx > 2.5) & (lx < P - 2.5) & (L.y > 6) & (L.y < 14)
    antes = L.rgb.copy(), L.a.copy()
    peligro(L, -1e9, 6.6, 1e9, 13.4)
    L.rgb = np.where(sel[..., None], L.rgb * .55, antes[0])
    L.a = np.where(sel, L.a, antes[1])
    L.pintar(caja(L, 2, 14.4, W - 2, 16.6), (24, 18, 16))
    remache(L, 2, 15.5, .6, x=(L.x - I) % 4, base=(110, 96, 84))
    bisel(L, I - 1.6, T - 1.6, I + P + 1.6, T + P + 1.6, 1.6, (14, 10, 10), (96, 70, 60), 1)
    # encima: carne que crece desde afuera, con borde irregular
    col, a = carne(L)
    n2 = L.per(ruido(L.n, 3, 12))
    dist = np.minimum.reduce([L.x, W - L.x, L.y, H - L.y])
    # más carne en las esquinas, arriba sobre las placas sólo bultos
    esquina = np.clip(1 - np.minimum(L.x, W - L.x) / 18, 0, 1) * np.clip(1 - np.minimum(L.y, H - L.y) / 18, 0, 1)
    grosor = 8 + 5 * (n2 - .5) * 2 + 14 * esquina
    grosor = np.where((L.y < T) & enTramo, 3.5 + 9 * np.clip(n2 - .4, 0, 1) * 2, grosor)
    m = np.clip((grosor - dist) * 1.2, 0, 1) * L.marco()
    L.pintar(np.clip((grosor + 1 - dist) * 1.2, 0, 1) * L.marco(), (20, 4, 6), .7)  # sombra de la carne
    L.pintar(m, col)
    # brillo húmedo
    L.pintar(m * np.clip((a - .72) * 6, 0, 1), (240, 170, 150), .35)
    # borde exterior irregular (alfa)
    L.a = L.a * np.clip((dist + 1.5 - 2.5 * n2) * 1.5, 0, 1)
    L.guardar('zerg-marco', centro=(12, 4, 10, .84))

    # Botón: carne con un hueco de metal
    T = D = A = I = 8
    P = 24
    B = Lienzo(T, D, A, I, P)
    W, H = I + P + D, T + P + A
    B.pintar(B.marco() * 1.0, acero(B, (60, 48, 44), 20))
    col, a = carne(B)
    n2 = B.per(ruido(B.n, 2, 8))
    dist = np.minimum.reduce([B.x, W - B.x, B.y, H - B.y])
    m = np.clip((5 + 3 * (n2 - .5) * 2 - dist) * 1.3, 0, 1)
    B.pintar(np.clip((6.2 + 3 * (n2 - .5) * 2 - dist) * 1.3, 0, 1) * B.marco(), (20, 4, 6), .7)
    B.pintar(m * B.marco(), col)
    B.pintar(m * B.marco() * np.clip((a - .7) * 6, 0, 1), (240, 170, 150), .35)
    B.pintar(caja(B, I - 1.2, T - 1.2, I + P + 1.2, T + P + 1.2) * (~((B.x > I) & (B.x < I + P) & (B.y > T) & (B.y < T + P))), (150, 60, 160), .9)
    B.a = B.a * np.clip((dist + 1 - 1.5 * n2) * 1.6, 0, 1)
    B.guardar('zerg-boton', centro=(70, 20, 60, .95))

    # Barra de abajo: carne con bultos sobre el metal
    T, D, A, I, P = 16, 0, 0, 0, 56
    Bar = Lienzo(T, D, A, I, P)
    Bar.pintar(np.ones((Bar.h, Bar.w)), acero(Bar, (44, 36, 34), 20))
    col, a = carne(Bar)
    n2 = Bar.per(ruido(Bar.n, 3, 12))
    borde = 9 + 6 * (n2 - .5) * 2
    m = np.clip((borde - Bar.y) * 1.2, 0, 1)
    Bar.pintar(np.clip((borde + 1.4 - Bar.y) * 1.2, 0, 1), (20, 4, 6), .7)
    Bar.pintar(m, col)
    Bar.pintar(m * np.clip((a - .72) * 6, 0, 1), (240, 170, 150), .3)
    Bar.pintar(np.clip((Bar.y - 9) / (P - 9), 0, 1) * (Bar.y > 9), (10, 3, 8), .85)
    Bar.guardar('zerg-barra')


if __name__ == '__main__':
    # Lo demás ya sale de píxeles reales del juego (tools/consolas-reales.py); de acá queda sólo el
    # marco de los paneles zerg, porque el tubo real repetido parece una soga y la carne dibujada no.
    SOLO = {'zerg-marco'}
    zerg()
