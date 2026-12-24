"""Arma las piezas del tema Caballeros del Zodíaco: python3 -I tools/zodiaco.py CARPETA [gente casas piezas]
CARPETA tiene lo bajado de saintseiya.fandom.com con el nombre de cada archivo (lo que no es letra, número ni punto, cambiado por _): org/ (los personajes), fon/, zod/ y gr/ (los lugares y los objetos).
Usa Pillow, numpy y scipy. Deja todo en temas/zodiaco."""
import heapq, math, os, random, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
from scipy import ndimage as nd

ENT = sys.argv[1].rstrip('/') + '/'
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SAL = RAIZ + 'temas/zodiaco/'
HACER = sys.argv[2:] or ['gente', 'casas', 'piezas']
for c in ('', 'caras', 'bustos', 'gente', 'casas'):
    os.makedirs(SAL + c, exist_ok=True)

# Cada personaje: clave, archivo, la cara (centro x, y y medio lado) y los huecos por donde se ve el fondo (entre el brazo y el cuerpo, entre el pelo…).
GENTE = '''
mu Aries_muu23.png 378,80,59
aldebaran Gold_Taurus_Aldebaran_2.jpeg 246,99,65
saga Gold_Saint_3_Gemini_Saga_1.png 269,83,68 462,439 423,479 393,158
mascara Death_Mask_cancer.png 226,82,51
aioria Leo_Aiolia_Profile.png 293,94,70
shaka Virgo_Shaka.jpg 142,75,51
dohko Gold_Saint_7_Libra_Dohko_2.png 216,53,51 172,49 166,209 285,198
milo Gold_Scorpio_Milo_2.jpg 262,68,53 189,235
aioros Gold_Saint_9_Sagittarius_Aioros_3.png 257,102,70
shura Capricorn_Shura.jpeg 174,123,73
camus Aquarius_Camus.png 399,137,84
afrodita Gold_Pisces_Aphrodite_2.jpg 172,59,53
shion Gold_Saint_1_Aries_Shion_2.jpg 282,107,75
kanon Gold_Saint_3_Gemini_Kanon_1.png 178,102,52
ikkileo Gold_Saint_5_Leo_Ikki_1.jpg 197,81,68
shunvirgo Gold_Saint_6_Virgo_Shun_1.jpg 178,89,66
shiryulibra Gold_Saint_7_Libra_Shiryu_1.png 201,68,48
seiyasagitario Gold_Saint_9_Sagittarius_Seiya_3.png 160,211,52 214,340
hyogaacuario Gold_Saint_11_Aquarius_Hyoga_1.png 309,125,49
seiya Pegasus_Seiya.jpg 118,60,58 189,226
shiryu Bronze_Dragon_Shiryu_V1.jpg 213,123,72
hyoga Cygnus_Hyoga.jpg 135,105,68 211,306
shun Bronze_Andromeda_Shun_V1_.jpg 250,112,75 190,318
ikki Bronze_Phoenix_Ikki_V1.jpg 189,104,71 281,254 270,337
jabu Unicorn_Jabu.jpg 92,95,64 158,267
nachi Bronze_Wolf_Nachi_.jpg 138,71,55 235,222
geki Bronze_Bear_Geki.jpg 351,93,69
ban Bronze_Lionet_Ban_.jpeg 178,65,65 132,273 280,251
ichi Ichi.jpg 149,74,54 59,251
june Bronze_Chameleon_June.jpg 369,97,68 330,600 500,600
marin Eagle_Marin_HD_.png 238,74,64 184,244 286,254
shaina Shina_2_.jpg 255,82,76 306,311
misty Misty_1.png 316,95,72
moses Moses111.jpg 129,76,56 88,239 68,300
asterion Silver_Hound_Asterion.jpg 147,69,54
babel Babel.png 240,95,72
albiore Silver_Cepheus_Albiore.jpg 102,50,44 55,321 137,181
algol Argol_1.png 240,126,74
dio Silver_Musca_Dio.jpg 134,67,52 237,217
sirius Silver_Canis_Mayor_Sirius.jpg 145,72,56 203,222
capella Silver_Auriga_Capella.jpg 115,67,53
jamian Silver_Crow_Jamian.jpg 144,65,54 225,219
dante Dante.png 201,111,76
aracne Tarantula_Arachne555.jpg 152,81,48 72,197 166,210
orfeo Orphee.jpg 193,85,73
tolomeo Sagitta_Ptolemy111.jpg 148,100,76 239,291
shiva Silver_Peacock_Shiva.jpeg 208,74,53 130,488 310,420
agora Bronze_Indus_Agora.jpeg 160,65,48
algheti Silver_Herakles_Algheti.jpg 186,52,46 271,240
cristal Silver_Crystal_Saints.jpg 230,100,71
pegasonegro Black_Pegasus.jpg 145,95,75 227,298 75,375
dragonnegro Black_Dragon999.png 225,156,76
andromedanegro Black_Andromeda11.jpg 205,142,60 40,269 148,303 93,219
fenixnegro V.jpg 128,86,56 178,238 132,372
jango Jango.jpg 140,62,50 256,195
poseidon God_Poseidon.jpg 337,131,73 203,222
dragonmarino Marina_Sea_Dragon_Kanon_.jpg 160,64,46
sorrento Sorrento.jpg 232,99,70
krishna Marina_Chrysaor_Krishna_.jpg 151,61,46 107,183 97,231
isaac Marina_Kraken_Isaac_.jpg 108,50,41
kasa Lyumnades_Ca_a.png 182,101,51
io Mariner_Scylla_Io.jpg 147,70,57
baian Mariner_Sea_Horse_Baian.jpg 181,66,51
tetis Mermaid_Thetis.png 113,68,55 96,181 201,191
hilda Hilda567.jpg 439,197,77
siegfried Dubhe_Alpha_Siegfried22.jpg 215,132,70 282,290
hagen Merak_Beta_H_gen44.jpg 186,114,72 266,260
thor Phecda_Thor55.jpg 163,59,44 68,190 238,203
alberich Megrez_Delta_Alberich55.jpg 214,82,52 251,226
fenrir Alioth_Epsilon_Fenrir77.jpg 175,76,48
mime Odin_006_Mime_de_Benetnash_Eta_.jpg 142,69,46 94,180
syd Mizar_Syd99.jpg 239,94,67
bud Alcor_Zeta_Bud234.jpg 239,94,67
durval Durval.jpg 115,60,42 127,353
hades Hades_123.jpg 523,107,77
pandora Pandora001lc.jpg 255,191,72 133,302 378,422 146,507
radamanthys Specter_Wyvern_Rhadamanthys.jpg 327,107,76 200,534 267,138
aiacos Specter_Garuda_Aiacos.jpg 255,177,69 180,399 342,524
minos Griffon_Minos432.jpg 351,121,73 429,380
hypnos God_Hypnos.jpg 237,69,54
thanatos God_Thanatos.jpeg 181,83,55
caronte Acheron_Charon345.png 205,141,79
myu Specter_Papillon_Myu.jpg 273,152,49
queen Specter_Alraune_Queen.jpg 240,127,71 131,444 302,380
sylphid Specter_Basilisk_Sylphid.jpg 229,112,73
niobe Deep_Niobe345.jpg 284,86,59
raimi Worm.jpg 200,118,46 234,48 187,70 323,179 273,197 169,216 255,226 281,233 85,238 172,240 150,251 281,267 197,308 230,317 300,326 205,336 96,350
gigant Cyclops_Gigant234.png 176,73,50 260,204 260,259 110,252
phlegyas Specter_Lycaon_Phlegyas345.jpg 352,137,75
stand Specter_Deadly_Beetle_Stand.jpg 255,89,59 319,332
zelos Specter_Frog_Zelos.jpg 165,79,47 246,140
lune Specter_Balron_Lune.jpg 166,115,49 269,289 258,480 130,70 215,70
valentine Specter_Harpy_Valentine.jpg 168,68,54
faraon Specter_Sphinx_Pharaoh.jpg 238,131,51
iwan Specter_Troll_Ivan999.jpg 162,65,48 97,199
gordon Specter_Minotaurus_Gordon.jpg 199,64,58 122,203
shionespectro Shion2345.jpg 248,100,71
camusespectro Resurrected_camus.jpg 210,96,69 130,398
shuraespectro Resurrected_shura.jpg 174,130,73 110,337 261,304
afroditaespectro Resurrected_aprodite.png 200,130,78
atenea Athena_1.png 307,106,74
ateneaarmada Athena_God_Cloth.png 277,133,83
patriarca Pope_Saga.png 296,190,64
docrates Docrates.png 247,104,92
cassios Cassios44.png 263,98,79
abel Xx.jpg 111,58,47
jaga Jagger.png 167,99,74
maya Maya.png 302,211,80
orfeofantasma Orpheus.png 252,136,82
christ Christ.png 259,121,77
shionlc Tomas_jefferson_sion.jpg 250,88,62
hasgard Taurus_Hasgard.jpg 287,72,60
aspros Gemini_Aspros.jpg 90,48,42 53,202
manigoldo Manigoldo_de_Cancer.jpg 214,78,60
regulus 22.regulus.jpg 237,68,56
asmita Virgo_Asmita.jpg 243,74,60 382,300
dohkolc Dohko_de_libra_1_.jpg 150,70,56 79,254 215,262 35,228 286,264
kardia 35kardia.jpg 215,90,64 285,75
sisifo Sagitarius_sisifus.jpg 267,84,56 178,453 362,456
elcid Elc.jpg 375,122,62
degel Dgl.jpg 345,132,60
albafica Pisces_Albafica.png 290,74,62
kikiaries Aries_Kiki.png 211,54,36
'''


def halo(rgb, semillas):
    """Fondo negro con un halo de color: desde el borde se avanza mientras el brillo no baje; el contorno negro del dibujo frena."""
    l = nd.gaussian_filter(rgb.max(2), .7); h, w = l.shape; vis = np.zeros((h, w), bool)
    q = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)] + [(y, x) for x, y in semillas]
    for y, x in q: vis[y, x] = True
    q = [(l[p], *p) for p in q]; heapq.heapify(q)
    while q:
        v, y, x = heapq.heappop(q)
        for b, c in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= b < h and 0 <= c < w and not vis[b, c] and l[b, c] >= v - 2.5:
                vis[b, c] = True; heapq.heappush(q, (max(v, l[b, c]), b, c))
    lab, n = nd.label(~vis); t = nd.sum(~vis, lab, range(1, n + 1)); vis |= np.isin(lab, [i + 1 for i in range(n) if t[i] < 90])
    a = np.where(vis, rgb.max(2) / 255, 1)
    return np.where(vis[..., None], rgb / np.maximum(a, .004)[..., None], rgb), a


def recorta(im, huecos):
    """Devuelve el dibujo sin el fondo, sea blanco o negro con halo; los que ya vienen recortados quedan igual."""
    p = np.array(im.convert('RGBA')); rgb = p[..., :3].astype(float)
    if (p[..., 3] < 20).mean() > .12: p[p[..., 3] < 3] = 0; return Image.fromarray(p)
    med = np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]).min(1))
    if med < 60:
        rgb, a = halo(rgb, huecos)
    else:
        mn = rgb.min(2); lab, _ = nd.label((mn >= med - 17) & (mn <= med + (255 if med > 245 else 8))); fuera = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        for x, y in huecos:  # la mancha blanca más cercana a la marca
            v = lab[max(0, y - 25):y + 26, max(0, x - 25):x + 26]; ys, xs = np.nonzero(v)
            if len(ys): i = np.argmin((ys - min(y, 25)) ** 2 + (xs - min(x, 25)) ** 2); fuera.add(v[ys[i], xs[i]])
        fondo = np.isin(lab, list(fuera - {0})); d = nd.distance_transform_edt(~fondo); a = np.where(fondo, 0., 1.)
        filo = (d > 0) & (d <= 2.3); a[filo] = np.clip((255 - mn[filo]) / 120, 0, 1)  # el contorno negro contra el blanco: se le saca el blanco
        k = np.maximum(a, .02)[..., None]; rgb = np.where((a < 1)[..., None], np.clip((rgb - (1 - k) * 255) / k, 0, 255), rgb)
        lab, n = nd.label(a > .3)  # motas sueltas del escaneo
        if n > 1: t = nd.sum(a > .3, lab, range(1, n + 1)); a[np.isin(lab, [i + 1 for i in range(n) if t[i] < t.max() * .004])] = 0
    return Image.fromarray(np.dstack([np.where((a > .01)[..., None], rgb, 0), a * 255]).round().astype('uint8'))


def personaje(linea):
    k, f, cara, *huecos = linea.split(); im = Image.open(ENT + 'org/' + f)
    if im.height > 1000: im = im.convert('RGBA'); im.thumbnail((900, 900))
    par = lambda s: tuple(map(int, s.split(','))); x, y, r = par(cara); im = recorta(im, [par(h) for h in huecos])
    corte = lambda x0, y0, w, h, ancho: im.crop((round(x0), round(y0), round(x0 + w), round(y0 + h))).resize((ancho, round(ancho * h / w)), Image.LANCZOS)
    corte(x - r, y - r, 2 * r, 2 * r, 112).save(SAL + f'caras/{k}.webp', quality=82, method=4)
    corte(x - 1.85 * r, y - 1.2 * r, 3.7 * r, 4.2 * r, 264).save(SAL + f'bustos/{k}.webp', quality=80, method=4)
    c = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox()); c.thumbnail((560, 560), Image.LANCZOS); c.save(SAL + f'gente/{k}.webp', quality=80, method=4)


def gente(solo=''):
    filas = [f for f in GENTE.strip().split('\n') if not solo or f.split()[0] in solo.split(',')]
    with ProcessPoolExecutor(4) as e: list(e.map(personaje, filas))
    print(len(filas), 'personajes', {c: f'{sum(os.path.getsize(SAL + c + "/" + f) for f in os.listdir(SAL + c)) / 1024 / len(filas):.0f} KB' for c in ('caras', 'bustos', 'gente')})


# Dónde pelea cada uno: nombre, archivo, recorte (proporciones) y tinte opcional
CASAS = """aries Aries_Temple_86_.png
tauro Taurus_House_86_.png
geminis Gemini_Temple44.png
cancer Cancer_House_86_.png
leo Leo_house_86_.png
virgo Virgo_House_86_.png
libra Libra_House_86_.png
escorpio Scorpio_House_86_.png
sagitario Sagittarius_house_86_.png
capricornio Capricorn_house_86_.png
acuario Aquarius_Temple_Old_.jpg
piscis Pisces_house_86_.png
torneo Ring_of_Galaxian_Wars.png
rozan Rozan.png
siberia West_Siberia.png
andromeda Andromeda_Island.jpg
reinamuerte The_End_of_Death_Queen_Island.png
estrella Star_Hill_86_.png
asgard Vahalla_Palace01.png
odin Odin_Statue.png
castillo Heinstein_Castle_and_the_landscapes_around_its_looking_from_afar.png
eliseos Elysion.jpg"""


def casas():
    for l in CASAS.split('\n'):
        k, f = l.split(); ImageOps.fit(Image.open(ENT + 'fon/' + f).convert('RGB'), (640, 484), Image.LANCZOS).save(SAL + f'casas/{k}.webp', quality=70, method=6)
    ImageOps.fit(Image.open(ENT + 'zod/Coliseo_Pope.png').convert('RGB'), (640, 484), Image.LANCZOS).save(SAL + 'casas/coliseo.webp', quality=70, method=6)
    ImageOps.fit(Image.open(ENT + 'zod/Pope_Chamber44.png').convert('RGB'), (640, 484), Image.LANCZOS).save(SAL + 'casas/patriarca.webp', quality=70, method=6)
    # El templo submarino no está en la wiki: son las columnas de la casa de Libra teñidas de mar, con la luz que baja
    m = np.asarray(ImageOps.fit(Image.open(ENT + 'zod/Libra_House_86_enter.png').convert('L'), (640, 484), Image.LANCZOS)) / 255.
    y, x = np.mgrid[0:484, 0:640]; luz = .55 + .45 * np.clip(np.sin((x + y * .35) / 34) + .3 * np.sin((x + y * .35) / 13), 0, 1) * (1 - y / 700)
    a, b = np.array([4, 26, 48.]), np.array([120, 236, 226.]); v = np.clip(m * luz, 0, 1)[..., None]
    Image.fromarray((a + (b - a) * v).astype('uint8')).save(SAL + 'casas/mar.webp', quality=70, method=6)
    print('casas', sum(os.path.getsize(SAL + 'casas/' + f) for f in os.listdir(SAL + 'casas')) // 1024, 'KB')


def llama(w, h, colores):
    """Una llama de tres lenguas y tres capas con su resplandor, dibujada al cuádruple."""
    q = 4; W, H = w * q, h * q; yb = H * .9
    def lengua(e, dx, alto, ancho, curva):
        izq, der = [], []
        for i in range(61):
            t = i / 60; r = math.sin(math.pi * min(1, t * .93 + .07) ** .55) * (1 - t) ** .35 * W * ancho * e; x = W / 2 + dx * W * e * (.35 + .65 * t) + W * curva * e * math.sin(t * 3.6); y = yb - H * alto * e * t - H * .05 * (1 - e); izq.append((x - r, y)); der.append((x + r, y))
        return izq + der[::-1]
    capas = [Image.new('L', (W, H)) for _ in range(3)]
    for m, e in zip(capas, (1, .72, .42)):
        d = ImageDraw.Draw(m)
        for l in ((0, .74, .23, .05), (-.17, .46, .15, -.05), (.19, .52, .14, .03)): d.polygon(lengua(e, *l), fill=255)
    im = Image.new('RGBA', (W, H), colores[0] + (0,)); im.putalpha(capas[0].filter(ImageFilter.GaussianBlur(W * .08)).point(lambda v: int(v * .8)))
    for m, c in zip(capas, colores[1:]): t = Image.new('RGBA', (W, H), c + (0,)); t.putalpha(m.filter(ImageFilter.GaussianBlur(q * .5))); im = Image.alpha_composite(im, t)
    return im.resize((w, h), Image.LANCZOS)


SIGNOS = '♈♉♊♋♌♍♎♏♐♑♒♓'


def reloj():
    """El reloj de fuego del Santuario: la esfera con el círculo zodiacal de la serie (Aries arriba a la derecha, sigue como las agujas) y, aparte, las doce llamas."""
    N, q = 480, 3; T = N * q; c = T / 2; im = Image.new('RGBA', (T, T)); d = ImageDraw.Draw(im)
    disco = lambda r, col, **k: d.ellipse((c - r * c, c - r * c, c + r * c, c + r * c), fill=col, **k)
    oro = lambda r0, r1: [disco(r0 + (r1 - r0) * i / 40, tuple(int(a + (b - a) * (math.sin(i / 40 * math.pi) ** 1.4)) for a, b in zip((150, 84, 8), (255, 236, 130))) + (255,)) for i in range(41)]
    disco(.83, (10, 5, 0, 255)); oro(.815, .745); disco(.74, (10, 5, 0, 255)); disco(.727, (16, 24, 66, 255))
    for i in range(12):  # casillas alternadas
        if i % 2: d.pieslice((c - .727 * c, c - .727 * c, c + .727 * c, c + .727 * c), i * 30 - 90, i * 30 - 60, fill=(24, 36, 92, 255))
    for i in range(12):
        a = math.radians(i * 30 - 90); d.line([(c + math.cos(a) * r * c, c + math.sin(a) * r * c) for r in (.45, .73)], fill=(255, 208, 74, 255), width=q * 2)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', int(T * .078))
    for i, s in enumerate(SIGNOS):
        a = math.radians(i * 30 - 75); d.text((c + math.cos(a) * .588 * c, c + math.sin(a) * .588 * c), s, font=f, fill=(255, 216, 96, 255), anchor='mm', stroke_width=q, stroke_fill=(8, 6, 20, 255))
    disco(.468, (10, 5, 0, 255)); oro(.458, .428); disco(.422, (10, 5, 0, 255)); disco(.412, (7, 11, 38, 255))
    y, x = np.mgrid[0:T, 0:T]; r = np.hypot(x - c, y - c) / c; p = np.array(im); k = r < .41; v = np.clip(1 - r / .41, 0, 1)[..., None]
    p[..., :3] = np.where(k[..., None], np.array([7, 11, 38]) + v * np.array([24, 44, 104]), p[..., :3]); im = Image.fromarray(p.astype('uint8')).resize((N, N), Image.LANCZOS)
    im.save(SAL + 'reloj.webp', quality=88, method=6)
    for n, col in (('llamas', ((60, 170, 255), (24, 116, 240), (110, 214, 255), (244, 254, 255))), ('llamas-veneno', ((214, 10, 60), (190, 8, 40), (255, 82, 120), (255, 232, 238)))):
        hoja = Image.new('RGBA', (N, N)); ll = llama(90, 106, col)
        for i in range(12):
            a = math.radians(i * 30 - 75); hoja.alpha_composite(ll, (round(N / 2 + math.cos(a) * .8 * N / 2 - 45), round(N / 2 + math.sin(a) * .8 * N / 2 - 57)))
        hoja.save(SAL + n + '.webp', quality=86, method=6)
    ch = Image.new('RGBA', (N, N)); ch.alpha_composite(im); e = Image.open(SAL + 'llamas.webp').convert('RGBA'); ch.alpha_composite(e); ch.resize((96, 96), Image.LANCZOS).save(SAL + 'icono-reloj.webp', quality=88, method=6)


def sin_negro(im, tope=14):
    """Saca el fondo negro que toca el borde."""
    p = np.array(im.convert('RGBA')); lab, _ = nd.label(nd.gaussian_filter(p[..., :3].max(2).astype(float), .6) < tope); f = np.isin(lab, list(set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}))
    a = nd.gaussian_filter((~nd.binary_dilation(f, iterations=1)).astype(float), .7); p[..., 3] = (np.clip(a * 1.3 - .15, 0, 1) * 255).astype('uint8'); im = Image.fromarray(p); return im.crop(im.getbbox())


def piezas():
    reloj()
    # Las rosas de Afrodita: la blanca, y la que ya chupó la sangre
    p = np.asarray(Image.open(ENT + 'fon/Bloody_Rose_ep6_1.png').convert('RGB')).astype(int); r, g, b = p[..., 0], p[..., 1], p[..., 2]
    m = (g - b > 3) & (g - r > -1) & (g > 105); yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]; m &= ((xx - 541) / 288) ** 2 + ((yy - 310) / 294) ** 2 < 1; m = nd.binary_closing(m, iterations=9); m = nd.binary_fill_holes(m); m = nd.binary_opening(m, iterations=6); lab, n = nd.label(m); m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    a = np.clip(nd.gaussian_filter(m.astype(float), 1.6) * 1.6 - .3, 0, 1); l = p.max(2) / 255.; ys, xs = np.nonzero(m); caja = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    vena = (r - g > 12); l = np.where(vena, .35, l); l = np.clip((l - .5) / .5, 0, 1)[..., None]
    for n, c0, c1 in (('rosa', (70, 78, 110), (244, 250, 255)), ('rosa-roja', (96, 0, 12), (255, 92, 104))):
        c0, c1 = np.array(c0), np.array(c1); im = Image.fromarray(np.dstack([c0 + (c1 - c0) * l ** 1.5, a * 255]).astype('uint8')).crop(caja); im.thumbnail((72, 72), Image.LANCZOS); im.save(SAL + n + '.webp', quality=88, method=6)
    # Las cajas de las armaduras: la de Pegaso para el lugar libre y la de oro de Sagitario para el cubo
    c = sin_negro(Image.open(ENT + 'gr/Pegasus_Pandora_box.jpg'), 60); c.save(SAL + 'caja.webp', quality=84, method=6)
    c = sin_negro(Image.open(ENT + 'fon/Sagittarius_Cloth_Box.png'), 26); c.thumbnail((110, 110), Image.LANCZOS); c.save(SAL + 'icono-caja.webp', quality=86, method=6)
    # El báculo de Atenea
    c = recorta(Image.open(ENT + 'zod/Nikestaff.jpg').crop((0, 0, 178, 160)).resize((712, 640), Image.LANCZOS), [(200, 180), (340, 100)]); c = c.crop(c.getbbox()); c.thumbnail((110, 110), Image.LANCZOS); c.save(SAL + 'icono-baculo.webp', quality=86, method=6)
    c = Image.open(ENT + 'gr/Saint_Seiya_logo.PNG').convert('RGBA'); c.save(SAL + 'logo.webp', quality=88, method=6)
    # Pantallas
    for n, f, caja, ancho in (('portada', 'gr/Bronze_Saints_86_in_Eyecatch.png', None, 720), ('santuario', 'zod/Coliseo_Pope.png', (0, 60, 1440, 760), 1000), ('estatua', 'zod/Pope_Chamber44.png', None, 720), ('cajas', 'fon/Cloth_Box_86_.png', (0, 130, 720, 480), 720)):
        c = Image.open(ENT + f).convert('RGB'); c = c.crop(caja) if caja else c; c.resize((ancho, round(c.height * ancho / c.width)), Image.LANCZOS).save(SAL + n + '.webp', quality=74, method=6)
    # Marco dorado de las tarjetas: esquinas con gema (nueve cortes de 48, se muestra a 16)
    q, L = 4, 144; W = L * q; im = Image.new('RGBA', (W, W)); d = ImageDraw.Draw(im); banda = ((0, (12, 6, 0)), (3, (255, 240, 160)), (8, (255, 206, 48)), (14, (232, 140, 16)), (19, (140, 74, 4)), (22, (12, 6, 0)))
    for i, (o, col) in enumerate(banda): d.rectangle((o * q, o * q, W - 1 - o * q, W - 1 - o * q), fill=col + (255,))
    d.rectangle((25 * q, 25 * q, W - 1 - 25 * q, W - 1 - 25 * q), fill=(0, 0, 0, 0))
    esq = Image.new('RGBA', (48 * q, 48 * q)); e = ImageDraw.Draw(esq); P = lambda *v: [(x * q, y * q) for x, y in v]
    for o, col in ((0, (12, 6, 0)), (3, (255, 240, 160)), (6, (255, 204, 44)), (12, (238, 156, 24))): e.polygon(P((o, o), (46 - o * .6, o), (46 - o * .6, 24 - o * .5), (24 - o * .5, 46 - o * .6), (o, 46 - o * .6)), fill=col + (255,))
    for r0, col in ((11, (12, 6, 0)), (8.6, (150, 12, 16)), (6.6, (226, 32, 30))): e.ellipse([(18 - r0) * q, (18 - r0) * q, (18 + r0) * q, (18 + r0) * q], fill=col + (255,))
    e.ellipse([13.5 * q, 12.5 * q, 18.5 * q, 16.5 * q], fill=(255, 208, 200, 255))
    for k, pos in enumerate(((0, 0), (W - 48 * q, 0), (W - 48 * q, W - 48 * q), (0, W - 48 * q))): im.paste(esq.rotate(-90 * k), pos, esq.rotate(-90 * k))
    im.resize((L, L), Image.LANCZOS).quantize(96, method=Image.Quantize.FASTOCTREE).save(SAL + 'marco.png', optimize=True)
    # Guarda griega para los bordes de arriba y de abajo
    g = Image.new('RGBA', (32, 16)); d = ImageDraw.Draw(g); o = (255, 206, 60, 255)
    for t in (((0, 1), (32, 1)), ((0, 14), (32, 14))): d.line(t, fill=(150, 88, 8, 255), width=1)
    for a0, b0 in ((((2, 11), (2, 4)), 0), (((2, 4), (12, 4)), 0), (((12, 4), (12, 9)), 0), (((12, 9), (7, 9)), 0), (((2, 11), (16, 11)), 0)):
        for dx in (0, 16): d.line([(x + dx, y) for x, y in a0], fill=o, width=1)
    g.resize((64, 32), Image.NEAREST).save(SAL + 'greca.png', optimize=True)
    # Fondos que se repiten: la noche del Santuario y el mármol
    rnd = random.Random(12); N = 256; im = Image.new('RGB', (N, N), (10, 15, 46)); d = ImageDraw.Draw(im)
    for _ in range(120): v = rnd.choice((40, 60, 90)); d.point((rnd.randrange(N), rnd.randrange(N)), fill=(10 + v, 16 + v, 50 + v))
    for _ in range(9):
        x, y = rnd.randrange(8, N - 8), rnd.randrange(8, N - 8); d.line((x - 2, y, x + 2, y), fill=(92, 120, 200)); d.line((x, y - 2, x, y + 2), fill=(92, 120, 200)); d.point((x, y), fill=(235, 245, 255))
    im.save(SAL + 'noche.png', optimize=True)
    np.random.seed(7); z = np.random.rand(N, N); base = sum(nd.gaussian_filter(z, s, mode='wrap') / nd.gaussian_filter(z, s, mode='wrap').std() for s in (6, 14, 30)); base = (base - base.mean()) / base.std(); veta = np.exp(-(base * 3.2) ** 2)[..., None]
    col = np.array([242, 234, 226.]) - veta * np.clip(nd.gaussian_filter(np.random.rand(N, N), 22, mode='wrap') * 60 - 29.6, 0, 1)[..., None] * np.array([20, 20, 17.]) + base[..., None] * 1.6
    Image.fromarray(np.clip(col, 0, 255).astype('uint8')).save(SAL + 'marmol.webp', quality=72, method=6)
    print('piezas', {f: os.path.getsize(SAL + f) // 1024 for f in sorted(os.listdir(SAL)) if os.path.isfile(SAL + f)})


for h in HACER: globals()[h.split('=')[0]](*h.split('=')[1:])  # gente=milo,saga rehace solo esos
