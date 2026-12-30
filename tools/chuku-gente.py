# Los personajes del tema Tierra Cúbica (temas/chuku/gente). Uso: python3 tools/chuku-gente.py CARPETA_DE_RETRATOS TIERRA.jpg CARPETA_DE_LETRAS [personaje…]
# CARPETA_DE_RETRATOS: retratos de dominio público (cuadros y fotos viejas) como están en github.com/mathigon/textbooks, content/shared/bios.
# A los que no existen en ningún grabado (reptiliano, paloma, marciano…) se los modela acá con volúmenes simples. A todos se les pasa el mismo rayado.
import sys, math, random
from pathlib import Path
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
import numpy as np
RET, TIERRA, LETRAS = sys.argv[1:4]; OUT = Path(__file__).resolve().parent.parent / 'temas' / 'chuku' / 'gente'; OUT.mkdir(parents=True, exist_ok=True)
W, H, E = 300, 320, 2; PAPEL, TINTA, ROJO = np.array([238, 224, 194.]), np.array([32, 21, 17.]), (206, 24, 20)

# --- el rayado: líneas que se ondulan con el volumen y engordan con la sombra
def desenfoca(a, r): return np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
def grabar(L, paso=5.4, tono=.42, color=PAPEL):
    h, w = L.shape; yy, xx = np.mgrid[0:h, 0:w].astype(float); v = desenfoca(L, 9); osc = 1 - np.clip(L, 0, 1)
    def raya(ang, corr, desde):
        f = (yy * math.cos(ang) + xx * math.sin(ang) - corr * v) / paso; t = .5 + .5 * np.cos(2 * np.pi * f); d = np.clip((osc - desde) / (1 - desde), 0, 1); return np.clip((d * 1.25 - t) * 3 + .5, 0, 1) * (d > .02)
    tinta = np.maximum(raya(.12, 34, .06), raya(-.95, 20, .5) * .9); borde = np.clip((desenfoca(L, 5) - desenfoca(L, 1.2) - .035) * 9, 0, 1); tinta = np.maximum(tinta, borde)
    k = np.clip(tinta * (1 - tono) + osc * tono * 1.25, 0, 1)[..., None]; a = color * (1 - k) + TINTA * k; r = np.random.default_rng(3).random((h, w, 1)); return Image.fromarray(np.clip(a + (r - .5) * 14, 0, 255).astype('uint8'))
def cerrar(im, n): im = im.resize((W, H), Image.LANCZOS).convert('RGB'); im.save(OUT / (n + '.webp'), quality=80, method=6); return f'{n} {(OUT / (n + ".webp")).stat().st_size // 1024} KB'

# --- volúmenes: distancia a cada pieza, y se camina el rayo hasta tocar
def v3(*a): return np.array(a, float)
def lar(p): return np.sqrt((p * p).sum(-1))
def esf(p, c, r): return lar(p - v3(*c)) - r
def eli(p, c, r): q = p - v3(*c); r = v3(*r); k0 = lar(q / r); k1 = lar(q / (r * r)) + 1e-9; return k0 * (k0 - 1) / k1
def cap(p, a, b, r, r2=None): a, b = v3(*a), v3(*b); ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1); return lar(p - a - t[..., None] * ab) - (r if r2 is None else r + (r2 - r) * t)
def caja(p, c, b, r=.03): q = np.abs(p - v3(*c)) - v3(*b) + r; return lar(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def une(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def gira(p, ang, eje=1): c, s = math.cos(ang), math.sin(ang); i, j = [(1, 2), (2, 0), (0, 1)][eje]; q = p.copy(); q[..., i] = c * p[..., i] + s * p[..., j]; q[..., j] = -s * p[..., i] + c * p[..., j]; return q
def render(piezas, fondo=.97, luz=(-.55, .6, .75)):
    """piezas(p) -> lista de (distancia, albedo); albedo: número o función de p."""
    w, h = W * E, H * E; yy, xx = np.mgrid[0:h, 0:w]; P = np.stack([(xx / w * 2 - 1).ravel(), (-(yy / h * 2 - 1) * H / W).ravel(), np.full(w * h, 2.2)], -1); vivo = np.arange(w * h); toca = np.zeros(w * h, bool)
    for _ in range(80):
        d = np.min([q[0] for q in piezas(P[vivo])], 0); P[vivo, 2] -= np.clip(d, -.05, .5) * .85; ya = np.abs(d) < .003; toca[vivo[ya]] = True; vivo = vivo[~ya & (P[vivo, 2] > -1.8)]
        if not len(vivo): break
    L = np.full(w * h, float(fondo)); i = np.nonzero(toca)[0]; p = P[i]; D = lambda q: np.min([x[0] for x in piezas(q)], 0); e = .004; n = np.stack([D(p + v3(*u) * e) - D(p - v3(*u) * e) for u in ((1, 0, 0), (0, 1, 0), (0, 0, 1))], -1); n /= lar(n)[:, None] + 1e-9
    z = piezas(p); cual = np.argmin([q[0] for q in z], 0); alb = np.zeros(len(i))
    for k, q in enumerate(z): m = cual == k; alb[m] = q[1](p[m]) if callable(q[1]) else q[1]
    l = v3(*luz); l /= lar(l); dif = np.clip(n @ l, 0, 1); cielo = .5 + .5 * n[:, 1]; hal = l + v3(0, 0, 1); hal /= lar(hal); bri = np.clip(n @ hal, 0, 1) ** 28; oc = np.clip(D(p + n * .12) / .12, .25, 1)
    L[i] = np.clip(alb * (.16 + .72 * dif + .2 * cielo) * oc + bri * .28, 0, 1); return L.reshape(h, w)
def traje(p, tono=.24, corbata=.32):
    cuerpo = une(eli(p, (0, -1.28, -.05), (.98, .62, .46)), cap(p, (0, -.5, -.05), (0, -.9, -.05), .2), .12)
    def tela(q):
        x, y = np.abs(q[:, 0]), q[:, 1]; v = np.clip((y + 1.12) * .42, 0, .2); a = np.full(len(q), tono); a[x < v] = .98; a[(x < .035 + np.clip(-y - .72, 0, 1) * .1) & (x < v)] = corbata; a[np.abs(x - v - .012) < .014] = .06; a[np.abs(x - v * 1.0 - .13 - (y + .7) * .12) < .009] = .08; return a
    return [(cuerpo, tela)]

def reptiliano():
    def f(p):
        q = gira(p, -.5); c = une(eli(q, (0, .2, -.05), (.42, .46, .5)), eli(q, (0, .0, .48), (.27, .19, .42)), .22); c = une(c, eli(q, (0, -.2, .38), (.25, .12, .42)), .06); c = une(c, cap(p, (0, -.1, -.1), (0, -.9, -.1), .27, .34), .16)
        for s in (-1, 1): c = une(c, eli(q, (s * .27, .36, .3), (.13, .1, .2)), .08); c = np.maximum(c, -esf(q, (s * .1, .08, .87), .035))
        for k in range(6): c = np.minimum(c, cap(q, (0, .6 - k * .045, .1 - k * .13), (0, .8 - k * .06, -.02 - k * .14), .05, .004))
        def piel(r):
            t = gira(r, -.5); u, v = np.arctan2(t[:, 0], t[:, 2]) * 13, t[:, 1] * 21; e = np.cos(u * 2 + np.pi * (np.floor(v) % 2)) * np.cos((v % 1 - .5) * np.pi * 2); a = .66 + .2 * e; boca = -.105 + .05 * np.sin(t[:, 2] * 5); a[(np.abs(t[:, 1] - boca) < .017) & (t[:, 2] > .12)] = .02; return a
        z = [(c, piel)]
        for s in (-1, 1):
            o = (s * .3, .25, .4)
            def ojo(r, o=o): t = gira(r, -.5) - v3(*o); a = np.full(len(r), 1.25); a[np.abs(t[:, 0] * .8 - t[:, 2] * .6 * np.sign(o[0])) < .026] = 0; return a
            z.append((esf(q, o, .118), ojo))
        return z + traje(p)
    return render(f)
def hombre():
    def f(p):
        q = gira(p, -.22); c = une(eli(q, (0, .12, 0), (.33, .4, .36)), eli(q, (0, -.14, .06), (.24, .25, .27)), .12); c = une(c, cap(p, (0, -.2, -.05), (0, -.8, -.05), .17), .08); c = une(c, cap(q, (0, .12, .34), (0, -.03, .42), .035, .055), .05)
        for s in (-1, 1): c = une(c, eli(q, (s * .33, .06, 0), (.05, .1, .07)), .03)
        def cara(r): t = gira(r, -.22); a = np.full(len(r), .92); a[(np.abs(t[:, 1] + .19) < .012) & (np.abs(t[:, 0]) < .1) & (t[:, 2] > 0)] = .1; return a
        ala = eli(q, (0, .42, 0), (.66, .055, .6)); copa = une(eli(q, (0, .62, 0), (.36, .3, .4)), caja(q, (0, .55, 0), (.33, .12, .36), .1), .05); copa = np.maximum(copa, -cap(q, (0, .98, -.3), (0, .94, .4), .1))
        def fieltro(r): t = gira(r, -.22); a = np.full(len(r), .24); a[(t[:, 1] > .45) & (t[:, 1] < .55)] = .7; return a
        lentes = np.minimum(caja(q, (.155, .15, .36), (.135, .085, .04), .035), caja(q, (-.155, .15, .36), (.135, .085, .04), .035)); lentes = np.minimum(lentes, cap(q, (-.33, .19, .28), (.33, .19, .28), .014)); lentes = np.minimum(lentes, cap(q, (-.1, .19, .38), (.1, .19, .38), .016))
        return [(c, cara), (np.minimum(ala, copa), fieltro), (lentes, .02)] + traje(p, .2, .08)
    return render(f)
def encapuchado():
    def f(p):
        c = une(eli(p, (0, .18, -.08), (.5, .66, .5)), cap(p, (0, .6, -.1), (.04, .92, -.22), .2, .05), .16); c = np.maximum(c, -eli(p, (0, .06, .42), (.31, .47, .5))); cu = eli(p, (0, -1.2, -.1), (.98, .78, .5)); pl = .018 * np.sin(p[..., 0] * 26 + p[..., 1] * 3) * (p[..., 1] < -.3)
        z = [(une(c, cu + pl, .14), .52), (eli(p, (0, .06, -.05), (.32, .46, .3)), 0)]
        for s in (-1, 1): z.append((eli(gira(p, s * .28, 2), (s * .125 if s > 0 else -.125, .13, .27), (.075, .024, .02)), 3.))
        z += [(cap(p, (-.36, -.42, .28), (0, -.78, .5), .02), .95), (cap(p, (.36, -.42, .28), (0, -.78, .5), .02), .95)]; return z
    L = render(f); return L
def paloma():
    def f(p):
        cue = une(eli(gira(p, .5, 2), (-.2, -.42, 0), (.66, .4, .4)), cap(p, (.2, -.2, 0), (.3, .4, 0), .32, .2), .2); cue = une(cue, esf(p, (.3, .45, 0), .235), .08); cola = eli(gira(p, .7, 2), (-.95, -.3, -.05), (.45, .1, .24)); ala = eli(gira(p, .55, 2), (-.4, -.35, .34), (.6, .25, .12))
        def pluma(r): t = gira(r, .55, 2); return .62 + .28 * np.sign(np.sin(t[:, 0] * 19 + np.abs(t[:, 1] + .35) * 9))
        def cuerpo(r): a = np.full(len(r), .84); a[(r[:, 1] < .24) & (r[:, 1] > .02)] = .5; return a
        z = [(np.minimum(cue, cola), cuerpo), (ala, pluma), (une(eli(p, (.6, .4, 0), (.17, .05, .06)), eli(p, (.51, .45, 0), (.06, .05, .06)), .03), .3), (cap(p, (.22, .64, 0), (.12, .98, 0), .013), .1), (esf(p, (.12, .99, 0), .045), .1)]
        z += [(caja(p, (.32, -.22, .4), (.23, .16, .12), .03), .2), (cap(p, (.32, -.22, .5), (.32, -.22, .62), .105), .75), (cap(p, (.32, -.22, .55), (.32, -.22, .68), .066), .02), (cap(p, (-.05, .02, .3), (.55, -.05, .26), .02), .1), (cap(p, (.38, .47, .14), (.38, .47, .25), .095), .1)]
        def lente(r): d = np.hypot(r[:, 0] - .38, r[:, 1] - .47); a = np.full(len(r), .95); a[d < .055] = 0; a[d < .02] = 3; return a
        z += [(cap(p, (.38, .47, .2), (.38, .47, .285), .073), lente), (cap(p, (-.02, -.7, .1), (-.02, -1.1, .1), .03), .45), (cap(p, (.16, -.68, .1), (.16, -1.1, .1), .03), .45)]; return z
    return render(f)
def astronauta():
    def f(p):
        def blanco(r): a = np.full(len(r), .97); a[(np.abs(r[:, 1] + .47) < .035)] = .4; return a
        c = np.maximum(esf(p, (0, .2, 0), .56), -eli(p, (0, .2, .5), (.42, .37, .34))); cu = une(eli(p, (0, -1.2, 0), (.86, .66, .46)), cap(p, (0, -.4, 0), (0, -.55, 0), .4), .08); br = np.minimum(cap(p, (-.72, -.78, 0), (-.86, -1.3, .1), .22), cap(p, (.72, -.78, 0), (.86, -1.3, .1), .22))
        z = [(np.minimum(c, une(cu, br, .06)), blanco), (eli(p, (0, .2, .1), (.44, .39, .42)), .16), (caja(p, (0, -.3, -.42), (.7, .62, .16), .08), .75), (caja(p, (0, -.88, .42), (.27, .16, .1), .03), .7)]
        for k in range(3): z.append((esf(p, (-.15 + k * .15, -.84, .53), .035), .05 if k else 2))
        z += [(cap(p, (-.2, -.98, .5), (-.62, -.62, .3), .04), .5), (cap(p, (.2, -.98, .5), (.62, -.62, .3), .04), .5)]; return z
    L = render(f); im = Image.fromarray((L * 255).astype('uint8')); d = ImageDraw.Draw(im); s = E * 1.0; X, Y = 150 * s, 124 * s  # en el visor se refleja el set de filmación
    for a, b in ((-18, 34), (0, 40), (18, 34)): d.line([(X, Y + 4 * s), (X + a * s, Y + b * s)], fill=250, width=int(3 * s))
    d.rectangle((X - 17 * s, Y - 14 * s, X + 13 * s, Y + 6 * s), fill=250); d.polygon([(X + 13 * s, Y - 8 * s), (X + 25 * s, Y - 14 * s), (X + 25 * s, Y + 6 * s), (X + 13 * s, Y)], fill=250); [d.ellipse((X + a * s, Y - 27 * s, X + (a + 15) * s, Y - 12 * s), fill=250, outline=40, width=3) for a in (-18, -2)]
    d.polygon([(X - 45 * s, Y - 34 * s), (X - 34 * s, Y - 40 * s), (X - 28 * s, Y - 27 * s), (X - 40 * s, Y - 22 * s)], fill=255); d.line([(X - 42 * s, Y - 26 * s), (X - 46 * s, Y + 18 * s)], fill=235, width=int(2 * s)); return np.asarray(im).astype(float) / 255
def marciano():
    def f(p):
        c = une(eli(p, (0, .32, 0), (.6, .54, .5)), eli(p, (0, -.16, .08), (.21, .32, .26)), .3); c = une(c, cap(p, (0, -.3, -.02), (0, -.8, -.05), .1), .07); cu = une(eli(p, (0, -1.25, -.05), (.52, .55, .3)), cap(p, (0, -.8, -.05), (0, -1., -.05), .12), .1)
        def piel(r): a = np.full(len(r), .8); a[(np.abs(r[:, 1] + .3) < .011) & (np.abs(r[:, 0]) < .075) & (r[:, 2] > 0)] = .05; a[(np.hypot(np.abs(r[:, 0]) - .035, r[:, 1] + .12) < .014) & (r[:, 2] > 0)] = .05; return a
        z = [(np.minimum(c, cu), piel)]
        for s in (-1, 1): q = p - v3(s * .27, .12, .4); q = gira(gira(q, s * .55, 2), s * -.45, 1); z.append((eli(q, (0, 0, 0), (.225, .125, .09)), .03))
        return z
    return render(f)
def nessie():
    def f(p):
        cu = cap(p, (-.42, -1.1, 0), (-.34, -.3, 0), .27, .17); cu = une(cu, cap(p, (-.34, -.3, 0), (-.1, .35, 0), .17, .13), .1); cu = une(cu, cap(p, (-.1, .35, 0), (.1, .55, 0), .13, .13), .1); cu = une(cu, eli(p, (.3, .56, .02), (.34, .14, .17)), .1); cu = une(cu, eli(p, (.12, .7, .05), (.12, .07, .12)), .06)
        for k in range(7): cu = np.minimum(cu, cap(p, (-.55 + k * .055 + k * k * .006, -.8 + k * .17, 0), (-.67 + k * .06 + k * k * .006, -.74 + k * .18, 0), .045, .005))
        jo = np.minimum(eli(p, (.42, -.95, -.1), (.36, .36, .26)), eli(p, (.98, -1.02, -.15), (.26, .27, .2)))
        def piel(r): a = .56 + .16 * np.sin(r[:, 1] * 30) * (r[:, 0] > -.4 + r[:, 1] * .3); a[(np.abs(r[:, 1] - .515 - .06 * np.sin(r[:, 0] * 5)) < .013) & (r[:, 0] > .2)] = .02; return a
        return [(np.minimum(cu, jo), piel), (esf(p, (.2, .63, .15), .05), lambda r: np.where(np.hypot(r[:, 0] - .21, r[:, 1] - .63) < .024, 0, 1.4))]
    L = render(f); h, w = L.shape; yy, xx = np.mgrid[0:h, 0:w] / E; niebla = .97 - .3 * np.clip((yy - 215) / 60, 0, 1); L = np.where(L > .965, niebla, L); agua = yy > 262 + 3 * np.sin(xx / 9) + 2 * np.sin(xx / 4.1 + 1); ola = .52 + .4 * np.sin(yy * .9 + 2.4 * np.sin(xx / 13 + yy / 6)); return np.where(agua, np.clip(ola, 0, 1), L)
def satelite():
    def f(p):
        q = gira(gira(gira(p, .5, 2), -.6, 1), .35, 0)
        def panel(r): t = gira(gira(gira(r, .5, 2), -.6, 1), .35, 0); a = np.full(len(r), .3); a[((np.abs(t[:, 0]) * 7) % 1 < .12) | (((t[:, 1] + 5) * 7) % 1 < .12)] = 1; return a
        z = [(caja(q, (0, 0, 0), (.24, .3, .24), .03), .8), (np.minimum(caja(q, (.78, 0, 0), (.44, .27, .02), .01), caja(q, (-.78, 0, 0), (.44, .27, .02), .01)), panel), (cap(q, (-.4, 0, 0), (.4, 0, 0), .03), .4), (cap(q, (0, .3, 0), (0, .72, .1), .015), .3), (esf(q, (0, .74, .1), .045), .1)]
        pl = np.maximum(np.abs(esf(q, (0, -.72, .1), .36)) - .015, -(q[..., 1] + .72)); z += [(np.maximum(np.abs(esf(q, (0, -.2, .55), .34)) - .015, q[..., 2] - .42), .95), (cap(q, (0, -.2, .24), (0, -.2, .6), .02), .2), (esf(q, (0, -.2, .62), .045), .1)]; return z
    return render(f)
def globo():
    im = Image.open(TIERRA).convert('L').resize((250 * E, 250 * E), Image.LANCZOS); a = np.asarray(ImageOps.autocontrast(im, 1)).astype(float) / 255; L = np.full((H * E, W * E), .97); o = 25 * E, 22 * E; yy, xx = np.mgrid[0:250 * E, 0:250 * E]; r = np.hypot(xx - 125 * E, yy - 125 * E) / (125 * E); m = r < .985
    z = np.sqrt(np.clip(1 - r * r, 0, 1)); s = np.clip(.45 + .75 * a, 0, 1) * np.clip(.35 + .8 * z, 0, 1); t = L[o[1]:o[1] + 250 * E, o[0]:o[0] + 250 * E]; t[m] = s[m]; i = Image.fromarray((L * 255).astype('uint8')); d = ImageDraw.Draw(i); d.arc((14 * E, 11 * E, 286 * E, 283 * E), 60, 250, fill=40, width=7 * E); d.rectangle((143 * E, 280 * E, 157 * E, 300 * E), fill=60); d.ellipse((92 * E, 294 * E, 208 * E, 314 * E), fill=50); return np.asarray(i).astype(float) / 255
def sello(im, txt, t, ang, c):
    f = ImageFont.truetype(str(Path(LETRAS) / 'BlackOpsOne-Regular.ttf'), t); x0, y0, x1, y1 = f.getbbox(txt); g = t // 4; w, h = x1 - x0 + g * 4, y1 - y0 + g * 3; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); d.rounded_rectangle((2, 2, w - 3, h - 3), g, outline=255, width=max(4, t // 11)); d.text((g * 2 - x0, g * 1.5 - y0), txt, font=f, fill=255)
    r = np.random.default_rng(5).random((h // 4 + 1, w // 4 + 1)); n = np.asarray(Image.fromarray((r * 255).astype('uint8')).resize((w, h), Image.BICUBIC)).astype(float) / 255; a = np.asarray(m) * np.where(n > .82, .15, .95); s = Image.new('RGBA', (w, h), ROJO + (0,)); s.putalpha(Image.fromarray(a.astype('uint8'))); s = s.rotate(ang, Image.BICUBIC, expand=True); im = im.convert('RGBA'); im.alpha_composite(s, (max(0, int(c[0] - s.width / 2)), max(0, int(c[1] - s.height / 2)))); return im

CIENCIA = {'aristoteles': 'aristotle', 'arquimedes': 'archimedes', 'leonardo': 'leonardo', 'copernico': 'copernicus', 'galileo': 'galileo', 'kepler': 'kepler', 'descartes': 'descartes', 'newton': 'newton', 'halley': 'halley', 'lovelace': 'lovelace', 'nightingale': 'nightingale', 'einstein': 'einstein', 'johnson': 'johnson'}
MODELOS = {f.__name__: f for f in (reptiliano, hombre, encapuchado, paloma, astronauta, marciano, nessie, satelite, globo)}
def hacer(n):
    if n in CIENCIA:
        im = Image.open(Path(RET) / (CIENCIA[n] + '.jpg')).convert('L'); w, h = im.size; k = min(w, h * W / H); im = im.crop((int((w - k) / 2), 0, int((w + k) / 2), int(k * H / W))).resize((W * E, H * E), Image.LANCZOS); a = np.asarray(ImageOps.autocontrast(im, (1, 2))).astype(float) / 255
        loc = desenfoca(a, 60); a = np.clip(.62 + (a - loc) * 1.15 + (loc - .5) * .45, 0, 1); return cerrar(grabar(a, 4.8, .55), n)
    im = grabar(MODELOS[n]())
    if n in ('globo', 'satelite'): im = sello(im, 'TODO CHUKU', 66, 14, (300, 300) if n == 'globo' else (310, 520))
    return cerrar(im, n)
if __name__ == '__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(hacer, sys.argv[4:] or [*CIENCIA, *MODELOS]): print(r, flush=True)
