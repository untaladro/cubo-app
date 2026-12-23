# Arma js/avatares-sf2-capas.js: los avatares del tema Street Fighter, por capas.
# El modelo base son los retratos de Ryu y Ken de Street Fighter II (16 colores): acá se separan en zonas
# (piel, pelo, ropa, vincha) y se dibujan las piezas que el juego no trae (gorra, barba, anteojos, lo de la mano).
# La app pinta cada zona con los rasgos de cada uno, como hacía el juego con sus paletas.
# Uso: python3 tools/avatares-sf2.py CARPETA_CON_LOS_GIF   (Ryu-sf2-portrait.gif y Ken-sf2-portrait.gif, de streetfighter.fandom.com)
import sys, math, os
from PIL import Image, ImageDraw

W, H, OY = 112, 128, 16  # 16 filas de aire arriba, para gorras, crestas y espadas
SRC = sys.argv[1]
AQUI = os.path.dirname(os.path.abspath(__file__))

# Símbolos: zona + nivel de luz (0 = más oscuro). F* = color fijo.
FIJOS = ['#101010', '#f0f0f0', '#604030', '#66ccff', '#cfeaff', '#eef3f8', '#9fb0c2', '#5a6a80', '#ffd23f', '#c79a1e', '#fff6b0', '#ff4a3d',
         '#c8231b', '#7a120e', '#8a5a2b', '#5b3a1a', '#3b2416', '#b59cff', '#7b3fb5', '#c9792c', '#222a38']
SIM = [f's{i}' for i in range(6)] + [f'c{i}' for i in range(6)] + [f'h{i}' for i in range(5)] + [f'g{i}' for i in range(5)] + [f'b{i}' for i in range(3)] + [f'a{i}' for i in range(5)] + [f'F{i}' for i in range(len(FIJOS))]
ALFA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-/:;<=>?@[]^_{|}~'
assert len(SIM) <= len(ALFA)


def vacia(): return [[None] * W for _ in range(H)]
def mascara(*polis):
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    for p in polis: d.polygon([(x, y + OY) for x, y in p], fill=1)
    px = im.load(); return lambda x, y: 0 <= x < W and 0 <= y + OY < H and px[x, y + OY] != 0
def poli(g, p, s):
    m = mascara(p)
    for y in range(-OY, H - OY):
        for x in range(W):
            if m(x, y): g[y + OY][x] = s(x, y) if callable(s) else s
def linea(g, pts, s, ancho=1):
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im); d.line([(x, y + OY) for x, y in pts], fill=1, width=ancho); px = im.load()
    for y in range(H):
        for x in range(W):
            if px[x, y]: g[y][x] = s
def contorno(g, s='F0', solo=None):
    o = [r[:] for r in g]
    for y in range(H):
        for x in range(W):
            if g[y][x] is None and (solo is None or solo(x, y - OY)) and any(0 <= x + a < W and 0 <= y + b < H and g[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[y][x] = s
    return o
def nivel(v, n, x, y):  # 0..1 -> nivel, con la trama de puntos del juego en los bordes
    v = max(0, min(.999, v)) * n; k = int(v); f = v - k
    if f > .72 and (x + y) % 2 and k < n - 1: k += 1
    return k


def cargar(f):
    i = Image.open(os.path.join(SRC, f)).convert('RGBA'); w, h = i.size; p = i.load()
    return lambda x, y: ('%02x%02x%02x' % p[x, y][:3]) if 0 <= x < w and 0 <= y < h and p[x, y][3] else None


PIEL = {'604030': 's0', '906050': 's1', 'c08060': 's2', 'e09070': 's3', 'f0b080': 's4', 'f0d090': 's5'}
MANO = mascara([(9, 88), (17, 79), (24, 71), (40, 69), (49, 74), (57, 86), (57, 93), (52, 101), (40, 104), (30, 111), (0, 111), (0, 93)])
# Lo que es pecho (piel entre las solapas): con remera se pinta de tela, de este cuello para abajo.
CUELLO = mascara([(38, 111), (40, 104), (52, 101), (57, 93), (56, 85), (64, 88), (74, 89), (84, 86), (92, 78), (92, 111)])


def base(f, pelo, cara, tela):
    q = cargar(f); g = vacia()
    for y in range(0, 112):
        for x in range(W):
            c = q(x, y)
            if c is None: continue
            s = pelo(x, y, c)
            if s is None:
                if c in tela and not cara(x, y) and not MANO(x, y): s = tela[c]
                elif c in ('f0f0f0', 'd0d0b0'): s = 'F1'
                elif c == '101010': s = 'F0'
                elif c in ('a08070', 'b0a080', '706050'): s = 's1'
                elif c == '604030' and MANO(x, y) and x < 31 and y > 84: s = 'F2'
                elif c in PIEL: s = PIEL[c]
                else: s = 's2'
                if s[0] == 's' and CUELLO(x, y) and not MANO(x, y): s = 'c' + s[1]
            g[y + OY][x] = s
    return g


# ---------- Ryu: la cabeza de casi todos ----------
P_PELO = mascara([(16, 26), (17, 14), (26, 2), (40, -1), (70, -1), (88, 5), (99, 16), (104, 30), (100, 46), (90, 47), (87, 40), (88, 31), (80, 29), (60, 28), (56, 31), (46, 31), (44, 35), (38, 32), (34, 27), (29, 28), (27, 34), (29, 46), (31, 52), (24, 54), (19, 40)])
CEJAS = mascara([(43, 36), (47, 34), (57, 35), (71, 38), (71, 40), (58, 39), (45, 38)], [(73, 39), (80, 36), (87, 34), (87, 37), (80, 39), (74, 40)])
CARA_RYU = mascara([(28, 27), (40, 28), (88, 30), (87, 44), (84, 60), (76, 78), (60, 80), (36, 70), (30, 50)])
ROJO = {'f00000': 'b2', 'b00000': 'b1', '700000': 'b0'}
def pelo_ryu(x, y, c):
    if c in ROJO: return ROJO[c]
    if P_PELO(x, y): return {'101010': 'h0', '604030': 'h1', '906050': 'h2', 'c08060': 'h3', 'e09070': 'h3', 'f0b080': 'h3', 'f0d090': 'h4', 'f0f0f0': 'h4', 'd0d0b0': 'h4'}.get(c, 'h2')
    if CEJAS(x, y) and c in ('101010', '604030'): return 'h0' if c == '101010' else 'h1'
ryu = base('Ryu-sf2-portrait.gif', pelo_ryu, CARA_RYU, {'f0f0f0': 'g4', 'd0d0b0': 'g3', 'b0a080': 'g2', 'a08070': 'g1', '706050': 'g0'})

# La vincha sale a su propia capa; abajo queda lo que tapaba.
vincha = vacia()
def en(g, x, y): return g[y + OY][x] if 0 <= x < W and 0 <= y + OY < H else None
for y in range(0, 112):
    for x in range(W):
        s = en(ryu, x, y)
        if not s or s[0] != 'b': continue
        vincha[y + OY][x] = s
        if x < 19 and y < 48: n = None                                # la punta que vuela: fondo
        elif x < 29 and y >= 47: n = 'g1' if x > 22 else 'g3' if x > 19 else 'g4'  # cae sobre la ropa
        else:
            n = None
            for d in range(7, 26):
                a = en(ryu, x, y - d)
                if a and a[0] == 'h': n = a; break
            n = n or 'h1'
        ryu[y + OY][x] = n
# ---------- Ken: el pelo largo ----------
CARA_KEN = mascara([(35, 41), (44, 34), (52, 32), (70, 31), (71, 20), (70, 14), (75, 14), (80, 22), (82, 34), (86, 35), (83, 44), (80, 54), (77, 66), (71, 74), (60, 78), (48, 73), (38, 61)])
qk = cargar('Ken-sf2-portrait.gif')
CEJAS_KEN = mascara([(42, 34), (50, 31), (58, 33), (70, 38), (70, 40), (58, 38), (44, 37)], [(74, 40), (80, 35), (87, 34), (86, 38), (78, 41)])
def pelo_ken(x, y, c):
    if c in ('f0c050', 'e09000'): return 'h3' if c == 'f0c050' else 'h1'
    if c == 'f0d090' and y < 78 and not CARA_KEN(x, y) and not MANO(x, y): return 'h4'
    if c == 'f0d090' and y < 74 and not CARA_KEN(x, y) and any(qk(x + a, y + b) in ('f0c050', 'e09000') for a in (-1, 0, 1) for b in (-1, 0, 1)): return 'h4'
    if CEJAS_KEN(x, y) and c in ('101010', '604030'): return 'h0' if c == '101010' else 'h1'
ken = base('Ken-sf2-portrait.gif', pelo_ken, CARA_KEN, {'f00000': 'g4', 'd00000': 'g3', 'b00000': 'g2', '900000': 'g1', '700000': 'g0'})
vincha_ken = vacia()
poli(vincha_ken, [(14, 27), (30, 29), (50, 27), (72, 21), (92, 17), (95, 22), (74, 27), (52, 33), (30, 35), (13, 32)], lambda x, y: 'b' + str(2 if (y + x * .28) < 41 else 1))
poli(vincha_ken, [(16, 28), (9, 34), (4, 46), (1, 60), (6, 62), (10, 50), (15, 40), (19, 34)], lambda x, y: 'b' + str(1 if (x + y // 3) % 4 else 0))

# Cuerpo y cara sin pelo: lo que queda debajo de cada peinado.
CRANEO = mascara([(20, 30), (22, 18), (29, 9), (40, 3), (54, 1), (68, 3), (79, 9), (86, 19), (88, 31), (88, 36), (28, 36), (28, 50), (24, 48)])
def luz_craneo(x, y):
    dx, dy = (x - 66) / 44, (y - 13) / 30
    return 1 - math.hypot(dx, dy) * .82
cuerpo = vacia(); pelo_r = vacia()
for y in range(H):
    for x in range(W):
        s = ryu[y][x]
        if s and s[0] == 'h' and not CEJAS(x, y - OY): pelo_r[y][x] = s
        else: cuerpo[y][x] = s
for y in range(-OY, 60):
    for x in range(W):
        if CRANEO(x, y) and (cuerpo[y + OY][x] is None):
            cuerpo[y + OY][x] = 's' + str(max(1, nivel(luz_craneo(x, y), 6, x, y)))

FRENTE = mascara([(40, 30), (44, 26), (60, 22), (88, 20), (89, 33), (80, 33), (73, 37), (58, 32), (48, 30), (42, 33)])
for y in range(16, 40):
    for x in range(36, 92):
        if FRENTE(x, y) and not CEJAS(x, y): cuerpo[y + OY][x] = 's' + str(max(2, min(5, nivel(1.12 - math.hypot((x - 70) / 40, (y - 27) / 34), 6, x, y))))
for g in (cuerpo, ken):
    for y in range(1, H - 1):  # huecos y píxeles sueltos
        for x in range(1, W - 1):
            v = [g[y + b][x + a] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            if g[y][x] is None and sum(q is not None for q in v) >= 3: g[y][x] = next(q for q in v if q)
            elif g[y][x] and sum(q is None for q in v) >= 3: g[y][x] = None
    if not any(g[H - 1]): g[H - 1] = g[H - 2][:]
for x in range(20, 34):
    for y in range(34, 56):
        if cuerpo[y + OY][x] is None and x > 24: cuerpo[y + OY][x] = 's1'

# Peinados sobre esa cabeza
capas = {}
revuelto = [r[:] for r in pelo_r]
for x in range(50, 88):  # el flequillo, entero y con puntas (en el original asoma la vincha entre los mechones)
    fin = 26 + [0, 1, 3, 4, 2, 1, 0, 2, 4, 5, 3, 1][(x // 2) % 12]
    for y in range(20, 40): revuelto[y + OY][x] = (('h' + str([0, 1, 1, 2, 0, 1][(x + y // 5) % 6])) if y <= fin else None) if y > 23 else revuelto[y + OY][x] or 'h1'
def mechon(x0, y0, x1, y1, a):  # de ancho a en la base, termina en punta, con vetas a lo largo
    dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    for i in range(int(L * 3) + 1):
        t = i / (L * 3); an = a * (1 - t) ** .8; cx, cy = x0 + dx * t + nx * math.sin(t * 2) * 2, y0 + dy * t + ny * math.sin(t * 2) * 2
        for j in range(-int(an * 2), int(an * 2) + 1):
            x, y = round(cx + nx * j / 2), round(cy + ny * j / 2)
            if 0 <= x < W and 0 <= y + OY < H: b = j / 2 + a; revuelto[y + OY][x] = 'h' + str([0, 1, 3, 1, 0, 2, 4, 2, 1, 0][int(b) % 10])
for m in ((28, 10, 13, 1, 6), (24, 20, 9, 14, 5), (36, 5, 27, -9, 7), (48, 4, 45, -13, 7), (60, 4, 65, -13, 7), (72, 5, 84, -10, 7), (82, 9, 100, -2, 6), (88, 16, 107, 10, 5)): mechon(*m)
revuelto = contorno(revuelto, 'h0', lambda x, y: y < 18)
capas['revuelto'] = revuelto
CORTO = mascara([(20, 34), (21, 18), (28, 8), (40, 2), (56, 0), (70, 2), (81, 8), (88, 18), (89, 27), (84, 25), (76, 24), (66, 23), (56, 26), (47, 27), (43, 33), (38, 31), (33, 26), (28, 28), (27, 44), (24, 44)])
corto = vacia()
for y in range(H):
    for x in range(W):
        if CORTO(x, y - OY): corto[y][x] = pelo_r[y][x] or 'h1'
capas['corto'] = corto
# Pelado: apenas la sombra de los costados
pelado = vacia()
LADOS = mascara([(21, 26), (26, 20), (36, 21), (42, 27), (43, 33), (38, 31), (33, 26), (28, 28), (27, 46), (24, 46)])
for y in range(H):
    for x in range(W):
        if LADOS(x, y - OY) and (x + y) % 2: pelado[y][x] = 'h2'
for p in ([(62, 6), (72, 7), (78, 12), (70, 11)],): poli(pelado, p, lambda x, y: 's5' if (x + y) % 3 else 'F1')
capas['pelado'] = pelado
# Cresta: costados rapados y el penacho de Guile, parado
cresta = vacia()
for y in range(H):
    for x in range(W):
        if LADOS(x, y - OY): cresta[y][x] = 'h1' if (x + y) % 2 else None
for k in range(27):
    x0 = 33 + k * 2; an = (k - 9) / 26; x1 = x0 - 6 + an * 34; top = -13 + abs(k - 12) * .42; piso = 7 - 5 * math.sin(k / 26 * math.pi) + (k / 26) * 9
    poli(cresta, [(x0 - 1, piso), (x0 + 3, piso + 1), (x1 + 2, top), (x1, top)], lambda x, y, k=k: 'h' + str([1, 3, 2, 4, 2, 0][(k * 2 + (1 if (x + y) % 5 == 0 else 0)) % 6]))
capas['cresta'] = contorno(cresta, 'h0', lambda x, y: y < 12)

# Gorras: copa con gajos y visera, con la luz del mismo lado que la cara
COPA = [(18, 29), (19, 16), (25, 6), (36, -2), (50, -6), (66, -5), (79, 1), (87, 11), (90, 25), (74, 22), (56, 23), (36, 26)]
def luz_gorra(x, y): return .98 - math.hypot((x - 66) / 58, (y - 3) / 36) * .95
def gorra():
    g = vacia()
    for y in range(H):  # patillas
        for x in range(W):
            if LADOS(x, y - OY) and y - OY > 24: g[y][x] = pelo_r[y][x] or 'h1'
    poli(g, COPA, lambda x, y: 'a' + str(nivel(luz_gorra(x, y), 5, x, y)))
    for pts in ([(56, -5), (50, 6), (48, 23)], [(57, -5), (74, 4), (80, 23)]): linea(g, pts, 'a0')
    poli(g, [(53, -8), (60, -8), (61, -5), (52, -5)], 'a1')
    return g
g = gorra()
poli(g, [(42, 24), (56, 20), (74, 19), (90, 22), (103, 29), (107, 35), (98, 35), (84, 31), (64, 30), (46, 32)], lambda x, y: 'a' + str(nivel(.95 - (y - 19) / 17, 5, x, y)))
linea(g, [(46, 32), (64, 30), (84, 31), (98, 35), (107, 35)], 'a0', 2)
capas['gorra'] = contorno(g, 'F0', lambda x, y: y < 38)
g = gorra()
poli(g, [(36, 24), (56, 21), (76, 20), (90, 23), (90, 29), (76, 26), (56, 27), (38, 31)], lambda x, y: 'a' + str(1 if y > 25 else 2))
poli(g, [(50, 21), (56, 14), (68, 13), (76, 20)], lambda x, y: 's4' if (x + y) % 2 else 's5')
linea(g, [(50, 21), (56, 14), (68, 13), (76, 20)], 'a0', 2)
poli(g, [(22, 20), (10, 25), (3, 33), (8, 36), (22, 31)], lambda x, y: 'a' + str(1 if y > 29 else 2))
capas['gorra atrás'] = contorno(g, 'F0', lambda x, y: y < 38)

# La vincha, entera por delante del pelo (en el retrato original el flequillo la tapa a medias)
vincha_e = [f[:] for f in vincha]
for y in range(14, 38):
    for x in range(29, 95): vincha_e[y + OY][x] = None
poli(vincha_e, [(23, 17), (36, 20), (56, 24), (74, 26), (89, 26), (89, 32), (74, 33), (56, 31), (36, 27), (23, 24)], lambda x, y: 'b' + str(2 if y < 21 + x * .12 else 1 if y < 24 + x * .08 else 0))

# ---------- Barbas: qué parte de la piel se vuelve pelo ----------
def zona(*si, no=()):
    a = mascara(*si); b = mascara(*no) if no else (lambda x, y: False); g = vacia()
    for y in range(-OY, H - OY):
        for x in range(W):
            if a(x, y) and not b(x, y): g[y + OY][x] = 'h2'
    return g
BR = {'mandibula': [(37, 44), (41, 50), (47, 57), (55, 58), (62, 56), (71, 56), (77, 57), (82, 50), (83, 56), (80, 64), (76, 71), (70, 75), (60, 75), (50, 71), (42, 64), (38, 56)],
      'boca': [(57, 60), (62, 59), (72, 59), (74, 61), (71, 65), (60, 65)], 'bigote': [(55, 61), (58, 57), (64, 55), (71, 55), (75, 58), (76, 62), (72, 59), (62, 59)],
      'chiva': [(55, 61), (59, 65), (71, 65), (75, 60), (77, 66), (73, 74), (66, 77), (58, 75), (54, 68)]}
BK = {'mandibula': [(38, 46), (43, 54), (52, 60), (59, 57), (66, 54), (73, 56), (77, 58), (80, 54), (78, 64), (75, 70), (70, 74), (60, 76), (50, 72), (42, 64), (38, 56)],
      'boca': [(60, 59), (66, 57), (73, 57), (75, 60), (72, 66), (63, 66)], 'bigote': [(57, 60), (61, 56), (67, 53), (74, 55), (77, 59), (74, 57), (66, 57), (60, 60)],
      'chiva': [(58, 60), (62, 66), (72, 66), (76, 60), (77, 66), (73, 74), (66, 77), (59, 76), (56, 68)]}
barbas = {}
for n, B in (('', BR), ('k', BK)):
    barbas['tupida' + n] = zona(B['mandibula'], B['bigote'], no=[B['boca']]); barbas['candado' + n] = zona(B['bigote'], B['chiva'], no=[B['boca']]); barbas['bigote' + n] = zona(B['bigote'])

# ---------- Anteojos ----------
def anteojos(izq, der, puente, pata, negros):
    g = vacia()
    for p in (izq, der):
        poli(g, p, (lambda x, y: 'F3' if (x - y) % 13 in (0, 1) and y < p[2][1] - 2 else 'F0' if (x + y) % 9 else 'F20') if negros else (lambda x, y: 'F4' if (x - y) % 12 in (0, 1) else None))
        linea(g, p + [p[0]], 'F0', 2)
    linea(g, puente, 'F0', 2); linea(g, pata, 'F0', 2); return g
LR = ([(46, 36), (66, 38), (65, 47), (61, 50), (51, 49), (47, 45)], [(72, 38), (87, 36), (87, 45), (84, 48), (75, 49), (72, 46)], [(66, 41), (72, 41)], [(37, 37), (46, 38)])
LK = ([(45, 36), (66, 39), (65, 47), (61, 50), (51, 49), (46, 45)], [(73, 40), (87, 37), (86, 46), (83, 49), (76, 49), (73, 46)], [(66, 42), (73, 42)], [(36, 37), (45, 38)])
lentes = {'anteojos': anteojos(*LR, False), 'lentes negros': anteojos(*LR, True), 'anteojosk': anteojos(*LK, False), 'lentes negrosk': anteojos(*LK, True)}
def corrido(p, dx, dy): return [(x + dx, y + dy) for x, y in p]
cab = tuple(corrido(p, -1, -25) for p in LR); lentes['lentes en la cabeza'] = anteojos(*cab, True)

# ---------- En la mano: sale del puño, por delante de la ropa y por detrás de los dedos ----------
def sin_mano(g):
    for y in range(H):
        for x in range(W):
            if MANO(x, y - OY) and g[y][x]: g[y][x] = None
    return g
prop = {}
g = vacia()
poli(g, [(24, 66), (30, 64), (13, -9), (9, -14), (7, -8)], 'F5'); poli(g, [(24, 66), (27, 65), (10, -10), (9, -14), (7, -8)], 'F6'); linea(g, [(26, 62), (11, -6)], 'F7')
poli(g, [(13, 68), (38, 60), (40, 64), (15, 73)], lambda x, y: 'F8' if y < 66 or (x + y) % 3 else 'F9'); poli(g, [(24, 66), (31, 64), (34, 76), (28, 78)], 'F15')
prop['espada'] = sin_mano(contorno(g))
g = vacia(); cx, cy = 17, 58; R = 15; hexa = [(cx + R * math.sin(a * math.pi / 3), cy - R * math.cos(a * math.pi / 3)) for a in range(6)]
poli(g, hexa, 'F12'); tri = [(cx, cy - 9), (cx + 9, cy + 6), (cx - 9, cy + 6)]
poli(g, [hexa[0], hexa[5], tri[2], tri[0]], 'F11'); poli(g, [hexa[0], hexa[1], tri[1], tri[0]], 'F12'); poli(g, [hexa[3], tri[1], tri[2]], 'F13'); poli(g, tri, 'F11')
for a, b in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0]), (hexa[0], tri[0]), (hexa[1], tri[1]), (hexa[2], tri[1]), (hexa[3], tri[1]), (hexa[3], tri[2]), (hexa[4], tri[2]), (hexa[5], tri[2]), (hexa[5], tri[0]), (hexa[1], tri[0])): linea(g, [a, b], 'F13')
for x, y in [(0, 0), (1, 0), (2, 0), (2, 1), (1, 2), (0, 3), (0, 4), (1, 4), (2, 4), (4, 0), (5, 0), (6, 0), (4, 1), (6, 1), (4, 2), (6, 2), (4, 3), (6, 3), (4, 4), (5, 4), (6, 4)]: g[cy - 1 + y + OY][cx - 3 + x] = 'F1'
prop['d20'] = sin_mano(contorno(g))
g = vacia(); poli(g, [(20, -12), (4, 22), (14, 22), (6, 46), (18, 40), (30, 74), (22, 34), (28, 30), (17, 14), (25, 12)], 'F8'); poli(g, [(20, -12), (9, 12), (15, 12), (22, -8)], 'F10'); poli(g, [(14, 22), (9, 38), (14, 36), (17, 24)], 'F10')
prop['rayo'] = sin_mano(contorno(g))
g = vacia(); poli(g, [(11, 4), (17, 3), (33, 74), (27, 76)], lambda x, y: 'F14' if (x - (11 + (y - 4) * .23)) < 3 else 'F15')
for r, s in ((10, 'F18'), (7, 'F17'), (3, 'F1')): poli(g, [(13 + r * math.cos(a / 8 * math.pi), -4 + r * math.sin(a / 8 * math.pi)) for a in range(16)], s)
poli(g, [(6, 4), (20, 2), (18, 8), (9, 9)], 'F9'); prop['bastón'] = sin_mano(contorno(g))
g = vacia()
for k in range(3): poli(g, corrido([(4, 40), (24, 35), (32, 66), (12, 71)], k * -2, k * -2), 'F16' if k < 2 else 'F14')
m = [(0, 36), (20, 31), (28, 62), (8, 67)]; linea(g, m + [m[0]], 'F16', 2); poli(g, [(7, 41), (18, 38), (22, 56), (11, 60)], lambda x, y: 'F19' if (x + y) % 3 else 'F8'); prop['mazo'] = sin_mano(contorno(g))


# ---------- a texto ----------
def txt(g):
    r = [ALFA[SIM.index(s)] if s else '.' for f in g for s in f]; o = ''; i = 0
    while i < len(r):
        j = i
        while j < len(r) and r[j] == r[i]: j += 1
        n = j - i; o += r[i] + (str(n) if n > 1 else ''); i = j
    return o
import json
js = {'cuerpo': txt(cuerpo), 'ken': txt(ken), 'vincha': txt(vincha_e), 'vinchak': txt(vincha_ken), 'pelo': {k: txt(v) for k, v in capas.items()}, 'barba': {k: txt(v) for k, v in barbas.items()}, 'ojos': {k: txt(v) for k, v in lentes.items()}, 'prop': {k: txt(v) for k, v in prop.items()}}
sal = '// Generado por tools/avatares-sf2.py: no editar a mano. Capas de ' + f'{W}×{H}' + ' en texto (símbolo + repeticiones).\n'
sal += f'export const W = {W}, H = {H}, ALFA = {json.dumps(ALFA)}, SIM = {json.dumps(SIM)}, FIJOS = {json.dumps(FIJOS)};\nexport const CAPAS = {json.dumps(js, ensure_ascii=False)};\n'
open(os.path.join(AQUI, '..', 'js', 'avatares-sf2-capas.js'), 'w').write(sal)
print(len(sal) // 1024, 'KB')
