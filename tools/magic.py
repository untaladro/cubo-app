# Arma las piezas del tema Magic 93/94 (temas/magic, fuentes/goudy.woff2 y fuentes/newsreader*.woff2). Los símbolos de maná (mana-*.svg) son de Card Conjurer, sin tocar.
# Uso: python3 -I tools/magic.py CARPETA   (CARPETA tiene cc/ con los marcos limpios, dorso.png, artes/ y artes.json, y f/ con las letras)
# De dónde sale: dibujos y dorso, api.scryfall.com (Alpha, Arabian Nights, Antiquities y Legends); marcos, el repositorio de Card Conjurer (img/frames/old);
# letras, Goudy Medieval Alternate de Dieter Steffmann (gratuita) y Newsreader (licencia SIL OFL).
import json, os, subprocess, sys
import cv2, numpy as np
S = sys.argv[1]; D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); T = D + '/temas/magic'; os.makedirs(T + '/criaturas', exist_ok=True)
rng = np.random.default_rng(93)
lee = lambda f: cv2.imread(f'{S}/{f}', cv2.IMREAD_UNCHANGED)
def guarda(n, i, w=None, q=74):
    if w: i = cv2.resize(i, (w, round(i.shape[0] * w / i.shape[1])), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{T}/{n}.webp', i, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, i.shape[1::-1], os.path.getsize(f'{T}/{n}.webp') // 1024, 'KB')

# --- una textura grande a partir de tiras chicas: se pegan pedazos y se corta por donde menos se nota ---
def corte(e):  # camino de menor diferencia, de arriba abajo
    c = e.copy()
    for y in range(1, len(c)):
        p = np.pad(c[y - 1], 1, constant_values=1e9); c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    m = np.zeros(e.shape, bool); x = int(c[-1].argmin())
    for y in range(len(c) - 1, -1, -1):
        m[y, x:] = True
        if y: a = max(0, x - 1); x = a + int(c[y - 1, a:x + 2].argmin())
    return m
def textura(tiras, lado, b, o):
    P = [(t, y, x) for t in tiras for y in range(0, t.shape[0] - b + 1, 5) for x in range(0, t.shape[1] - b + 1, 9)]; n = -(-(lado + 60 - o) // (b - o)); L = n * (b - o) + o; out = np.zeros((L, L, 3), np.float32)
    for i in range(n):
        for j in range(n):
            y, x = i * (b - o), j * (b - o); C = [P[k] for k in rng.choice(len(P), min(260, len(P)), replace=False)]; A = np.stack([t[v:v + b, u:u + b] for t, v, u in C]).astype(np.float32); z = out[y:y + b, x:x + b]; e = np.zeros(len(C))
            if j: e += ((A[:, :, :o] - z[:, :o]) ** 2).sum((1, 2, 3))
            if i: e += ((A[:, :o] - z[:o]) ** 2).sum((1, 2, 3))
            s = A[rng.choice(np.argsort(e)[:4])]; m = np.ones((b, b), bool)
            if j: m[:, :o] &= corte(((s[:, :o] - z[:, :o]) ** 2).sum(2))
            if i: m[:o] &= corte(((s[:o] - z[:o]) ** 2).sum(2).T).T
            k = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]; k[~m] *= (z[~m].sum(1, keepdims=True) > 0); out[y:y + b, x:x + b] = s * k + z * (1 - k)
    d = L - lado; k = np.linspace(0, 1, d)[:, None, None]; out[:d] = out[:d] * k + out[lado:] * (1 - k); k = k.transpose(1, 0, 2); out[:, :d] = out[:, :d] * k + out[:, lado:] * (1 - k)  # el final se funde con el principio: así se repite sin que se note la unión
    return out[:lado, :lado].clip(0, 255).astype(np.uint8)

# --- los siete marcos: el recuadro del texto y la textura del borde. La carta la arma el estilo del tema con esas dos piezas ---
def dorado():  # Legends: la mediana de 42 cartas dorada, sin los restos de las letras (cada renglón se rellena con el oro de arriba y de abajo)
    i = cv2.imread(f'{S}/marco-M.png').astype(np.float32);
    for y0, y1, x0, x1 in ((35, 76, 44, 624), (523, 558, 64, 620), (848, 893, 60, 630)): k = np.linspace(0, 1, y1 - y0)[:, None, None]; i[y0:y1, x0:x1] = i[y0 - 2:y0].mean(0)[None, x0:x1] * (1 - k) + i[y1:y1 + 2].mean(0)[None, x0:x1] * k + rng.normal(0, 1.2, (y1 - y0, x1 - x0, 1))
    b = i[574:828, 90:586]; i[574:828, 90:586] = cv2.GaussianBlur(b, (0, 0), 17); return i.clip(0, 255).astype(np.uint8)
lisa = lambda i: cv2.bilateralFilter(cv2.GaussianBlur(i, (0, 0), 1.1), 7, 16, 5)  # sin los puntitos de la imprenta
def marcos():
    for c in 'wubrga':
        i = lisa(lee(f'cc/{c}.png')[..., :3]); abajo = i[1880:1990, 100:1400]
        guarda('caja-' + c, i[1236:1874, 170:1330], 580, 72)
        guarda('tela-' + c, textura([abajo] if c == 'g' else [abajo, i[1164:1240, 200:1300], i[106:176, 200:1300]], 900, 70, 18), 600, 62)
    i = dorado(); guarda('caja-m', cv2.GaussianBlur(i, (0, 0), .8)[557:842, 72:601], 580, 76)
    l = cv2.GaussianBlur(cv2.resize(i[110:510, 36:59], (600, 600), interpolation=cv2.INTER_CUBIC), (0, 0), 3); y, x = np.mgrid[:600, :600].astype(np.float32); guarda('tela-m', cv2.remap(l, x, y + 16 * np.sin(x / 95) + 7 * np.sin(x / 37 + 1), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT), 600, 70)

# --- el dorso, la mesa (el marrón del dorso) y las tierras de la cabecera ---
def dorso():
    i = lee('dorso.png')[..., :3]; guarda('dorso', i, 640, 74); j = lisa(i)
    guarda('mesa', textura([j[95:180, 64:150], j[72:150, 440:570], j[690:830, 66:140]], 620, 40, 12), 620, 60)
    for n, f, y in (('isla', 'island', .30), ('montana', 'mountain-1', .12), ('loto', 'black-lotus', .22)): i = lisa(cv2.imread(f'{S}/artes/{f}.jpg')); h, w = i.shape[:2]; i = i[4:h - 4, 4:w - 4]; h = round(w * .5); guarda(n, i[round(y * i.shape[0]):][:h], None, 76)

# --- las criaturas ---
CRIATURAS = {
    'w': 'serra-angel savannah-lions white-knight benalish-hero northern-paladin samite-healer mesa-pegasus pearled-unicorn veteran-bodyguard king-suleiman camel war-elephant akron-legionnaire osai-vultures',
    'u': 'prodigal-sorcerer mahamoti-djinn lord-of-atlantis merfolk-of-the-pearl-trident clone vesuvan-doppelganger pirate-ship serendib-efreet serendib-djinn sage-of-latnam azure-drake giant-tortoise psionic-entity time-elemental',
    'b': 'juzam-djinn sengir-vampire hypnotic-specter lord-of-the-pit nightmare royal-assassin black-knight plague-rats zombie-master drudge-skeletons khabal-ghoul elhajjaj junun-efreet priest-of-yawgmoth',
    'r': 'shivan-dragon goblin-king dragon-whelp kird-ape keldon-warlord uthden-troll hurloon-minotaur gray-ogre stone-giant twoheaded-giant-of-foriys ironclaw-orcs ali-from-cairo atog dwarven-warriors',
    'g': 'force-of-nature craw-wurm birds-of-paradise llanowar-elves erhnam-djinn grizzly-bears fungusaur elvish-archers verduran-enchantress gaeas-liege ironroot-treefolk ley-druid rabid-wombat durkwood-boars',
    'a': 'juggernaut obsianus-golem living-wall triskelion suchi tetravus dragon-engine yotian-soldier brass-man shapeshifter grapeshot-catapult clay-statue bronze-horse mishras-war-machine',
    'm': 'nicol-bolas dakkon-blackblade arcades-sabboth solkanar-the-swamp-king xira-arien stangg angus-mackenzie tetsuo-umezawa tor-wauki boris-devilboon jacques-le-vert rasputin-dreamweaver barktooth-warbeard jedit-ojanen johan ragnar sunastian-falconer urdrago'}
def criaturas():
    d = json.load(open(S + '/artes.json')); n = 0; q = open(T + '/LEEME.txt', 'w'); q.write('Dibujos de Magic: The Gathering (Alpha, Arabian Nights, Antiquities y Legends, 1993-1994). Son de Wizards of the Coast y de cada artista.\nBajados de Scryfall (scryfall.com). Los marcos, de Card Conjurer; el dorso, de Scryfall. Los arma tools/magic.py.\n\n')
    for c, l in CRIATURAS.items():
        for s in l.split():
            i = cv2.imread(f'{S}/artes/{s}.jpg'); h, w = i.shape[:2]; i = cv2.resize(i[4:h - 4, 4:w - 4], (340, 274), interpolation=cv2.INTER_AREA); f = f'{T}/criaturas/{s}.webp'; cv2.imwrite(f, i, [cv2.IMWRITE_WEBP_QUALITY, 72]); n += os.path.getsize(f); q.write(f"{d[s]['nombre']}: {d[s]['artist']}, {d[s]['uri'].split('?')[0]}\n")
    print('criaturas', sum(len(l.split()) for l in CRIATURAS.values()), n // 1024, 'KB')

# --- las letras: solo las latinas ---
def letras():
    from fontTools.ttLib import TTFont; from fontTools.varLib import instancer; from fontTools import subset
    def graba(f, n, u):
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'lnum', 'mark']; s = subset.Subsetter(o); s.populate(unicodes=u); s.subset(f); f.flavor = 'woff2'; f.save(f'{D}/fuentes/{n}.woff2'); print(n, os.path.getsize(f'{D}/fuentes/{n}.woff2') // 1024, 'KB')
    U = [*range(32, 127), *range(160, 256), 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026, 0x2212, 0x2190, 0x2192, 0x2191, 0x2193, 0x2713]
    graba(TTFont(S + '/cc/Goudy_Medieval_Alternate.ttf'), 'goudy', U)
    for f, n in (('lib', 'newsreader'), ('lib-i', 'newsreader-i')): t = TTFont(f'{S}/f/{f}.ttf'); graba(instancer.instantiateVariableFont(t, {'opsz': 14, 'wght': (400, 700)} if f == 'lib' else {'opsz': 14, 'wght': 500}), n, U)

for paso in sys.argv[2:] or ('marcos', 'dorso', 'criaturas', 'letras'): globals()[paso]()
