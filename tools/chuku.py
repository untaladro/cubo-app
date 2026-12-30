# Arma las piezas del tema Tierra Cúbica en temas/chuku. Uso: python3 tools/chuku.py MAPA.jpg SELLO.jpg CARPETA_DE_LETRAS FLAMMARION.jpg [PIEZA…]
# MAPA: "Map of the Square and Stationary Earth", Orlando Ferguson, 1893 (dominio público)
#   https://commons.wikimedia.org/wiki/File:Orlando-Ferguson-flat-earth-map_edit.jpg
# SELLO: el reverso del Gran Sello en el billete de un dólar (dominio público)
#   https://commons.wikimedia.org/wiki/File:Dollarnote_siegel_hq.jpg
import sys, math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageOps
import numpy as np
MAPA, SELLO, LETRAS = sys.argv[1:4]; OUT = Path(__file__).resolve().parent.parent / 'temas' / 'chuku'; OUT.mkdir(parents=True, exist_ok=True)
mapa = Image.open(MAPA).convert('RGB'); K = mapa.width / 1500
TINTA, HIELO, ROJO = (34, 22, 18), (238, 248, 250), (206, 24, 20)
letra = lambda n, t: ImageFont.truetype(str(Path(LETRAS) / n), t)
def recorte(x0, y0, x1, y1): return mapa.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
def guardar(im, n, q=82): im.save(OUT / (n + '.webp'), quality=q, method=6); print(n, im.size, (OUT / (n + '.webp')).stat().st_size // 1024, 'KB')
def ruido(w, h, celda, sem):
    r = np.random.default_rng(sem).random((max(2, h // celda), max(2, w // celda))); r = np.concatenate([r, r[:1]], 0); r = np.concatenate([r, r[:, :1]], 1)
    return np.asarray(Image.fromarray((r * 255).astype('uint8')).resize((w + celda, h + celda), Image.BICUBIC)).astype(float)[:h, :w] / 255 - .5

# --- la Tierra de cada uno: el disco del mapa sobre su bloque, y 21 cuadros del muro de hielo (uno por vida)
W, H, CX, CY, RX, RY, S2 = 620, 400, 310, 186, 278, 140, 2
def rim(f, k=1, dy=0): return ((CX + RX * k * math.sin(f)) * S2, (CY + RY * k * math.cos(f) + dy) * S2)
def tierra():
    im = Image.new('RGBA', (W * S2, H * S2)); d = ImageDraw.Draw(im)
    disco = recorte(752 - 555, 518 - 279, 752 + 555, 518 + 279).resize((RX * 2 * S2, RY * 2 * S2), Image.LANCZOS)
    alto = 46; borde = [rim(math.radians(a)) for a in range(-90, 91, 2)]
    d.polygon(borde + [(x, y + alto * S2 * (1 - .35 * abs((x / S2 - CX) / RX) ** 2)) for x, y in reversed(borde)], fill=(122, 96, 72))
    rnd = random.Random(3)
    for k in range(7):  # estratos
        pts = [(x, y + S2 * (4 + k * 6.4) * (1 - .35 * abs((x / S2 - CX) / RX) ** 2) + rnd.uniform(-1.5, 1.5)) for x, y in borde]; d.line(pts, fill=TINTA + (150,), width=2)
    for _ in range(420):
        a = rnd.uniform(-1.5, 1.5); x, y = rim(a); t = rnd.uniform(3, alto - 8) * (1 - .35 * abs(math.sin(a)) ** 2) * S2; d.line([(x, y + t), (x + rnd.uniform(-3, 3), y + t + rnd.uniform(6, 16))], fill=TINTA + (170,), width=2)
    d.line([(x, y + alto * S2 * (1 - .35 * abs((x / S2 - CX) / RX) ** 2)) for x, y in borde], fill=TINTA, width=4)
    m = Image.new('L', disco.size, 0); ImageDraw.Draw(m).ellipse((0, 0, disco.width - 1, disco.height - 1), fill=255)
    a = np.asarray(disco).astype(float); a = np.clip((a - 128) * 1.12 + 120, 0, 255); im.paste(Image.fromarray(a.astype('uint8')), ((CX - RX) * S2, (CY - RY) * S2), m)
    d.ellipse(((CX - RX) * S2, (CY - RY) * S2, (CX + RX) * S2, (CY + RY) * S2), outline=TINTA, width=4)
    return im.resize((W, H), Image.LANCZOS)
def bloque(d, i, capa, rnd):
    f0, f1 = math.radians(i * 18 + 1.1), math.radians(i * 18 + 16.9); fs = [f0 + (f1 - f0) * k / 8 for k in range(9)]; c = math.cos((f0 + f1) / 2); s = math.sin((f0 + f1) / 2)
    alto = 40 + 9 * c; frente = c > 0; kr = 1 if frente else .945; jag = [rnd.uniform(-7, 5) for _ in fs]
    pie = [rim(f, kr) for f in fs]; tope = [(x, y - (alto + j) * S2) for (x, y), j in zip(pie, jag)]; luz = .82 + .18 * -s
    col = tuple(int(v * luz) for v in HIELO); d.polygon(pie + tope[::-1], fill=col + (255,))
    otro = [rim(f, .945 if frente else 1) for f in fs]; techo = [(x, y - (alto + j) * S2) for (x, y), j in zip(otro, jag)]
    d.polygon(tope + techo[::-1], fill=(255, 255, 255, 255)); d.line(techo, fill=TINTA + (255,), width=3)
    for _ in range(26):
        t = rnd.random(); k = min(7, int(t * 8)); u = t * 8 - k; x = pie[k][0] + (pie[k + 1][0] - pie[k][0]) * u; y0 = pie[k][1] + (pie[k + 1][1] - pie[k][1]) * u; y1 = tope[k][1] + (tope[k + 1][1] - tope[k][1]) * u
        l = rnd.uniform(.15, .75) * (1.1 if s > 0 else .7); d.line([(x, y0), (x + rnd.uniform(-3, 3), y0 + (y1 - y0) * min(.95, l))], fill=(70, 110, 132, 255) if rnd.random() < .6 else TINTA + (255,), width=2)
    d.line(pie + tope[::-1] + pie[:1], fill=TINTA + (255,), width=4, joint='curve')
def cae(im, i, rnd, ultimo):
    f0, f1 = math.radians(i * 18), math.radians(i * 18 + 18)
    if math.cos((f0 + f1) / 2) < -.05: return
    capa = Image.new('RGBA', im.size); d = ImageDraw.Draw(capa); fs = [f0 + (f1 - f0) * k / 20 for k in range(21)]; pie = [rim(f, .99) for f in fs]; largo = 150 * S2
    puntas = [rim(f0 + (f1 - f0) * (k / 20), .99) for k in range(21)]; quita = lambda k: largo * (0 if (i == 0 and k < 5) or (i == ultimo and k > 15) else 1) * 1 or rnd.uniform(.1, .32) * largo * (1 + (k if i == 0 else 20 - k)) / 3
    d.polygon(pie + [(x, y + min(largo, quita(k))) for k, (x, y) in reversed(list(enumerate(puntas)))], fill=(126, 186, 204, 255))
    for _ in range(46):
        f = rnd.uniform(f0, f1); x, y = rim(f, .99); a = rnd.uniform(0, 90) * S2; d.line([(x, y + a), (x, y + a + rnd.uniform(20, 70) * S2)], fill=rnd.choice([(240, 250, 252, 255), (240, 250, 252, 255), (44, 84, 104, 255)]), width=3)
    al = np.asarray(capa).copy(); yy = np.arange(al.shape[0])[:, None]; xx = np.arange(al.shape[1])[None]; s = np.clip((xx / S2 - CX) / RX, -1, 1); y0 = (CY + RY * np.sqrt(1 - s * s)) * S2
    al[..., 3] = (al[..., 3] * np.clip(1.1 - (yy - y0) / (66 * S2), 0, 1)).astype('uint8'); im.alpha_composite(Image.fromarray(al))
def muro():
    tira = Image.new('RGBA', (W, H * 21))
    for v in range(21):
        im = Image.new('RGBA', (W * S2, H * S2)); hay = [i for i in range(20) if i >= 20 - v]
        if v:
            for i in range(20 - v): cae(im, i, random.Random(i), 19 - v)
        d = ImageDraw.Draw(im)
        for i in sorted(hay, key=lambda i: math.cos(math.radians(i * 18 + 9))): bloque(d, i, im, random.Random(100 + i))
        tira.paste(im.resize((W, H), Image.LANCZOS), (0, H * v))
    return tira

# --- el ojo de la élite, con pupila de reptil
def ojo(t=520):
    s = Image.open(SELLO).convert('L').crop((262, 62, 462, 262)).resize((t * 2, t * 2), Image.LANCZOS); a = np.asarray(s).astype(float) / 255
    a = 1 / (1 + np.exp(-(a - .52) * 13)); esc = t * 2 / 200; px, py = (356 - 262) * esc, (184.5 - 62) * esc
    tinta, luz = np.array([26, 20, 14.]), np.array([238, 228, 178.]); rgb = tinta + (luz - tinta) * a[..., None]
    im = Image.fromarray(rgb.astype('uint8')).convert('RGBA'); d = ImageDraw.Draw(im); r = 9.6 * esc
    d.ellipse((px - r, py - r * .94, px + r, py + r * .94), fill=(214, 168, 24, 255), outline=(26, 20, 14, 255), width=6)
    for k in range(40): an = k * math.pi / 20; d.line([(px + math.cos(an) * r * .45, py + math.sin(an) * r * .45), (px + math.cos(an) * r * .95, py + math.sin(an) * r * .9)], fill=(120, 74, 8, 255), width=3)
    d.ellipse((px - r * .2, py - r * .92, px + r * .2, py + r * .92), fill=(18, 10, 8, 255)); d.ellipse((px - r * .55, py - r * .6, px - r * .25, py - r * .25), fill=(255, 255, 240, 255))
    yy, xx = np.mgrid[0:t * 2, 0:t * 2]; rr = np.hypot(xx - t * .97, yy - t * 1.02) / t; b = np.asarray(im).copy(); b[..., 3] = (255 * np.clip((1.0 - rr) / .42, 0, 1)).astype('uint8')
    return Image.fromarray(b).resize((t, t), Image.LANCZOS)
def triangulo(t):  # solo la punta de la pirámide
    o = ojo(800); e = 800 / 200; p = [((354 - 262) * e, (115 - 62) * e), ((399.5 - 262) * e, (220 - 62) * e), ((309 - 262) * e, (220 - 62) * e)]; m = Image.new('L', o.size, 0); ImageDraw.Draw(m).polygon(p, fill=255)
    a = Image.new('RGBA', o.size); a.paste(o, (0, 0), m); d = ImageDraw.Draw(a); d.line(p + p[:2], fill=(26, 20, 14, 255), width=10, joint='curve'); a = a.crop((int(p[2][0]) - 8, int(p[0][1]) - 10, int(p[1][0]) + 8, int(p[1][1]) + 8)); q = Image.new('RGBA', (max(a.size),) * 2); q.paste(a, ((q.width - a.width) // 2, (q.height - a.height) // 2)); return q.resize((t, t), Image.LANCZOS)

# --- papel, corcho y sello
def papel(w, h, sem=5, base=(240, 226, 198)):
    n = ruido(w, h, 64, sem) * 26 + ruido(w, h, 9, sem + 1) * 9 + ruido(w, h, 2, sem + 2) * 12
    return Image.fromarray(np.clip(np.array(base)[None, None] + n[..., None] * np.array([1, 1.05, 1.25]), 0, 255).astype('uint8'))
def corcho(t=256):
    n = ruido(t, t, 32, 11) * 10 + ruido(t, t, 6, 12) * 26 + ruido(t, t, 2, 13) * 20; a = np.array([54, 37, 25])[None, None] + n[..., None] * np.array([1, .8, .6]); im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); d = ImageDraw.Draw(im); r = random.Random(4)
    for _ in range(170): x, y, k = r.uniform(4, t - 6), r.uniform(4, t - 6), r.uniform(.6, 2.2); d.ellipse((x, y, x + k * 1.6, y + k), fill=r.choice([(26, 16, 10), (92, 64, 40), (34, 22, 14)]))
    return im.filter(ImageFilter.GaussianBlur(.4))
def hoja(t=240, b=40):  # hoja de borde roto, para cortar en nueve
    e = 2; n = t * e; m = Image.new('L', (n, n), 0); r = random.Random(8); mrg = 9 * e
    def lado():
        v, o = 0, []
        for _ in range(61): v = v * .72 + r.uniform(-3, 3) * e * .55; o.append(v)
        return o
    A, B, C, D = lado(), lado(), lado(), lado(); q = lambda k: mrg + (n - 2 * mrg) * k / 60
    ImageDraw.Draw(m).polygon([(q(k), mrg + A[k]) for k in range(61)] + [(n - mrg + B[k], q(k)) for k in range(61)] + [(q(60 - k), n - mrg + C[k]) for k in range(61)] + [(mrg + D[k], q(60 - k)) for k in range(61)], fill=255)
    p = papel(n, n).convert('RGBA'); osc = ImageChops.subtract(m, m.filter(ImageFilter.GaussianBlur(14))); p = Image.composite(p, Image.new('RGBA', p.size, (150, 112, 70, 255)), ImageOps.invert(osc.point(lambda v: min(150, v))))
    som = Image.new('RGBA', p.size); som.paste((0, 0, 0, 190), (0, 6), m); som = som.filter(ImageFilter.GaussianBlur(6)); som.paste(p, (0, 0), m); return som.resize((t, t), Image.LANCZOS)
def sello(txt, t, ang, col=ROJO):
    f = letra('BlackOpsOne-Regular.ttf', t); x0, y0, x1, y1 = f.getbbox(txt); g = t // 4; w, h = x1 - x0 + g * 4, y1 - y0 + g * 3; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    d.rounded_rectangle((2, 2, w - 3, h - 3), g, outline=255, width=max(4, t // 11)); d.text((g * 2 - x0, g * 1.5 - y0), txt, font=f, fill=255)
    n = ruido(w, h, 5, 21) + ruido(w, h, 2, 22) * .7 + ruido(w, h, 40, 23) * .5; a = np.asarray(m).astype(float) * np.where(n > .36, .12, np.where(n > .27, .6, .95)); im = Image.new('RGBA', (w, h), col + (0,)); im.putalpha(Image.fromarray(a.astype('uint8'))); return im.rotate(ang, Image.BICUBIC, expand=True)
def marcador(d, pts, w=9, col=ROJO):  # trazo de fibrón
    r = random.Random(len(pts)); q = [(x + r.uniform(-1.5, 1.5), y + r.uniform(-1.5, 1.5)) for x, y in pts]; d.line(q, fill=col + (235,), width=w, joint='curve')
    for x, y in (q[0], q[-1]): d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col + (235,))
def redondel(d, x0, y0, x1, y1, w=9):
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2; marcador(d, [(cx + rx * (1 + .0009 * a) * math.cos(math.radians(a - 100)), cy + ry * (1 + .0012 * a - .06) * math.sin(math.radians(a - 100))) for a in range(0, 405, 6)], w)
def flecha(d, a, c, b, w=9):
    p = [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]) for t in [k / 16 for k in range(17)]]; marcador(d, p, w); an = math.atan2(b[1] - p[-4][1], b[0] - p[-4][0])
    for s in (2.5, -2.5): marcador(d, [b, (b[0] + math.cos(an + s) * w * 4.2, b[1] + math.sin(an + s) * w * 4.2)], w)
def escrito(txt, t, ang, col=ROJO):
    f = letra('PermanentMarker-Regular.ttf', t); x0, y0, x1, y1 = f.getbbox(txt); m = Image.new('RGBA', (x1 - x0 + 20, y1 - y0 + 20), col + (0,)); ImageDraw.Draw(m).text((10 - x0, 10 - y0), txt, font=f, fill=col + (240,)); return m.rotate(ang, Image.BICUBIC, expand=True)

def globo(): return recorte(1294, 312, 1494, 448)
def portada(w=1080, h=760):
    im = recorte(33, 14, 1467, 14 + 1434 * h / w).resize((w, h), Image.LANCZOS).convert('RGBA'); k = w / 1434; X = lambda x: (x - 33) * k; Y = lambda y: (y - 14) * k
    im = Image.blend(im, Image.new('RGBA', im.size, (228, 200, 150, 255)), .16); d = ImageDraw.Draw(im)
    redondel(d, X(296), Y(44), X(528), Y(116), 9); im.alpha_composite(escrito('¿CASUALIDAD?', 82, 3), (int(X(520)), int(Y(116)))); flecha(d, (X(512), Y(176)), (X(440), Y(176)), (X(424), Y(130)), 9)
    im.alpha_composite(escrito('¡ES UN CUBO!', 80, 4), (int(X(118)), int(Y(838))))
    for a, b in (((90, 813), (1420, 811)), ((90, 813), (282, 229)), ((90, 813), (86, 1100))): marcador(d, [(X(a[0] + (b[0] - a[0]) * t / 9), Y(a[1] + (b[1] - a[1]) * t / 9)) for t in range(10)], 9)
    g = globo().resize((400, 272), Image.LANCZOS).convert('RGBA'); f = Image.new('RGBA', (432, 304), (250, 244, 228, 255)); f.paste(g, (16, 16)); s = sello('CHUKU', 82, 14); f.alpha_composite(s, (216 - s.width // 2, 152 - s.height // 2))
    f = f.rotate(-5, Image.BICUBIC, expand=True); som = Image.new('RGBA', f.size); som.paste((0, 0, 0, 150), (0, 0), f.getchannel('A')); som = som.filter(ImageFilter.GaussianBlur(7)); p = (w - f.width + 6, h - f.height - 4)
    im.alpha_composite(som, (p[0] - 8, p[1] - 6)); im.alpha_composite(f, p) if p[0] + f.width <= w else im.paste(f, p, f)
    c = Image.new('RGBA', (120, 40), (232, 214, 150, 190)).rotate(8, Image.BICUBIC, expand=True); im.alpha_composite(c, (p[0] + f.width // 2 - 60, p[1] - 14)); return im.convert('RGB')

# --- los tres íconos de abajo
def domo(t=128):
    n = t * 4; im = Image.new('RGBA', (n, n)); d = ImageDraw.Draw(im); y = int(n * .66); r = int(n * .46); k = int(n * .2); e = recorte(197, 239, 1307, 797).resize((r * 2, k * 2), Image.LANCZOS)
    for q in (1, .55, .12): d.arc((n / 2 - r * q, y - r * 1.12, n / 2 + r * q, y + r * 1.12), 180, 360, fill=(243, 230, 204, 255), width=12 if q == 1 else 6)
    d.arc((n / 2 - r * .87, y - r * .5 - k * .8, n / 2 + r * .87, y - r * .5 + k * .8), 0, 180, fill=(243, 230, 204, 255), width=6)
    d.ellipse((n / 2 - r, y - k + 34, n / 2 + r, y + k + 34), fill=(116, 88, 62, 255), outline=TINTA + (255,), width=8); m = Image.new('L', e.size, 0); ImageDraw.Draw(m).ellipse((0, 0, e.width - 1, e.height - 1), fill=255); im.paste(e, (n // 2 - r, y - k), m); d.ellipse((n / 2 - r, y - k, n / 2 + r, y + k), outline=(248, 250, 250, 255), width=14); return im.resize((t, t), Image.LANCZOS)
def cubo(t=128):
    n = t * 4; e = recorte(197, 239, 1307, 797).resize((400, 400), Image.LANCZOS).convert('RGBA'); lado = recorte(90, 812, 420, 935).resize((400, 400), Image.LANCZOS).convert('RGBA'); im = Image.new('RGBA', (n, n)); c, r = n / 2, n * .45; a, b = r * .866, r * .5; o = (c, c)
    def cara(src, p0, p1, p3, luz):  # p0 arriba-izq, p1 arriba-der, p3 abajo-izq
        ux, uy, vx, vy = (p1[0] - p0[0]) / 400, (p1[1] - p0[1]) / 400, (p3[0] - p0[0]) / 400, (p3[1] - p0[1]) / 400; det = ux * vy - vx * uy; A, B, D, E = vy / det, -vx / det, -uy / det, ux / det
        s = Image.eval(src.convert('RGB'), lambda v: int(min(255, v * luz))).convert('RGBA'); im.alpha_composite(s.transform((n, n), Image.AFFINE, (A, B, -(A * p0[0] + B * p0[1]), D, E, -(D * p0[0] + E * p0[1])), Image.BICUBIC))
    cara(e, (c, c - r), (c + a, c - b), (c - a, c - b), 1.1); cara(lado, (c - a, c - b), o, (c - a, c + b), .92); cara(lado, o, (c + a, c - b), (c, c + r), .62); d = ImageDraw.Draw(im)
    for q in ([(c, c - r), (c + a, c - b), (c + a, c + b), (c, c + r), (c - a, c + b), (c - a, c - b), (c, c - r)], [(c - a, c - b), o, (c + a, c - b)], [o, (c, c + r)]): d.line(q, fill=TINTA + (255,), width=12, joint='curve')
    return im.resize((t, t), Image.LANCZOS)
def jeringa(llena, w=48, h=72):
    e = 4; im = Image.new('RGBA', (w * e, h * e)); d = ImageDraw.Draw(im); c = w * e / 2; T = TINTA + (255,); P = (243, 230, 204, 255); V = (126, 206, 58, 255)
    d.line([(c, 4), (c, 80)], fill=P if not llena else V, width=7); d.rectangle((c - 16, 70, c + 16, 92), fill=P, outline=T, width=5); d.rounded_rectangle((c - 38, 88, c + 38, 212), 8, fill=(255, 252, 240, 255) if llena else (243, 230, 204, 90), outline=T if llena else P, width=7)
    if llena: d.rectangle((c - 30, 96, c + 30, 178), fill=V); [d.line([(c - 30, y), (c - 8, y)], fill=T, width=5) for y in (112, 132, 152)]
    d.line([(c, 178 if llena else 212), (c, 268)], fill=P, width=16); d.rectangle((c - 34, 262, c + 34, 278), fill=P, outline=T if llena else P, width=4); d.rectangle((c - 54, 206, c + 54, 222), fill=P, outline=T if llena else P, width=4); return im.resize((w, h), Image.LANCZOS)
def antena(w=130, h=150):
    e = 4; im = Image.new('RGBA', (w * e, h * e)); d = ImageDraw.Draw(im); c, y = w * e / 2, 150; T = TINTA + (255,); V = (150, 230, 70, 255)
    for k, r in enumerate((62, 104, 146)):
        for a in ((-38, 38), (142, 218)): d.arc((c - r, y - r, c + r, y + r), *a, fill=T, width=24); d.arc((c - r + 5, y - r + 5, c + r - 5, y + r - 5), *a, fill=V, width=14)
    L, R, B = (c - 62, h * e - 8), (c + 62, h * e - 8), (c, y)
    for w2, col in ((20, T), (9, (243, 230, 204, 255))):
        d.line([L, B, R], fill=col, width=w2, joint='curve')
        for k in range(5): t0, t1 = .25 + k * .15, .4 + k * .15; q = lambda s, t: (c + s * 62 * t, y + (h * e - 8 - y) * t); d.line([q(-1, t0), q(1, t1), q(-1, t1)], fill=col, width=w2 - 3)
    d.ellipse((c - 18, y - 18, c + 18, y + 18), fill=ROJO + (255,), outline=T, width=6); return im.resize((w, h), Image.LANCZOS)

def gente(q, w=300, h=320):  # los personajes: recortes del mapa (y del grabado de Flammarion) sobre su propio papel
    if q == 'ojo': im = Image.new('RGBA', (w, h), (214, 200, 150, 255)); o = ojo(420); im.alpha_composite(o.crop((60, 55, 360, 375)).resize((w, h))); return im.convert('RGB')
    if q == 'peregrino': im = Image.open(sys.argv[4]).convert('RGB'); s = im.width / 1000; im = im.crop(tuple(round(v * s) for v in PEREGRINO)); a = np.asarray(im.convert('L')).astype(float)[..., None] / 255; im = Image.fromarray((np.array([34, 22, 18.]) + (np.array([240, 226, 198.]) - np.array([34, 22, 18.])) * a).astype('uint8'))
    else: im = recorte(*{'profesor': (42, 316, 176, 459), 'globalista': (1294, 306, 1428, 449), 'angel': (190, 96, 306, 220)}[q])
    return ImageOps.autocontrast(im.resize((w, h), Image.LANCZOS), .4)
PEREGRINO = (120, 520, 420, 840)

if __name__ == '__main__':
    solo = sys.argv[5:]  # opcional: rehacer solo algunas piezas
    guardar = (lambda g: lambda im, n, q=82: g(im() if callable(im) else im, n, q) if not solo or n in solo else None)(guardar)
    guardar(tierra, 'tierra', 84); guardar(muro, 'muro', 66); guardar(ojo, 'ojo', 80); guardar(portada, 'portada', 82); guardar(corcho, 'corcho', 78); guardar(papel(320, 320), 'papel', 78); guardar(hoja, 'hoja', 86)
    guardar(domo, 'domo', 88); guardar(triangulo(128), 'elite', 88); guardar(cubo, 'cubo', 88); guardar(jeringa(False), 'jeringa', 90); guardar(jeringa(True), 'jeringa-llena', 90); guardar(antena, 'antena', 88)
    (OUT / 'gente').mkdir(exist_ok=True); [guardar(lambda q=q: gente(q), 'gente/' + q, 82) for q in ('profesor', 'globalista', 'angel', 'ojo', 'peregrino') if q != 'peregrino' or Path(sys.argv[4]).exists()]
    guardar(recorte(150, 236, 1354, 536).resize((1000, 249), Image.LANCZOS), 'cielo', 76)
