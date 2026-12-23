# Arma js/avatares-tortugas-capas.js: los avatares del tema Arcade, con las Tortugas Ninja del arcade de Konami (1989).
# Son los 4 retratos de la pantalla de selección y los 4 de la presentación, sin nada dibujado encima: cada color original
# pasa a ser una zona (piel, vincha, caparazón, arma, fondo) y la app la pinta, como hacía el juego con sus paletas.
# Uso: python3 tools/avatares-tortugas.py "introduction .png"   (Art/Sprites/Introduction, de github.com/eriik1212/Effective)
import os, re, sys
from PIL import Image

W, H = 64, 92
AQUI = os.path.dirname(os.path.abspath(__file__))
# K negro · g piel · v vincha · p caparazón · c correa · m arma y dientes · . fondo · s sombra sobre el fondo (0 = más oscuro)
COMUN = {'000000': 'K', '006b39': 'g0', '008442': 'g1', '52b552': 'g2', '008c00': 'g0', '00a563': 'g1', '00bd63': 'g2',
         'c69400': 'p1', 'e7bd00': 'p2', '7b7300': 'p0', 'b5a500': 'p1', 'bdd600': 'p2', '947b4a': 'c', '736b5a': 'c',
         '737373': 'm0', '8c949c': 'm0', 'ada5a5': 'm1', 'adadad': 'm1', 'cecece': 'm2', 'd6d6d6': 'm2', 'ffffff': 'm3'}
# nombre: esquina del recorte en la hoja y lo que es propio de cada dibujo
DIBUJOS = {
    'leo0': (16, 824, {'008cbd': '.', '0084ad': 's', '0073ce': 'v1', '6b9ce7': 'v2'}),
    'mike0': (101, 824, {'d68c6b': '.', '9c6b63': 's', '946b00': 'v0', 'bd7b00': 'v1', 'd6b500': 'v2'}),
    'don0': (193, 824, {'bd8494': '.', 'a56b84': 's', 'a500a5': 'v1', 'de73c6': 'v2'}),
    'raph0': (290, 824 + 8, {'bda500': '.', '9c8c00': 's', '6b0000': 'v0', '940000': 'v1', 'ce0000': 'v2'}),
    'leo1': (14 + 46, 658, {'0084d6': '.', '0000a5': 'v1', '0000c6': 'v2', '006bff': 'v2'}),
    'mike1': (340 + 28, 658, {'de9400': '.', 'c6bd00': 'v2', 'ffff00': 'v2'}),
    'don1': (174 + 33, 658, {'9c00ad': '.', 'b500ce': 'v1', 'd600e7': 'v2', 'ff00ff': 'v2'}),
    'raph1': (500 + 55, 658, {'e700ad': '.', 'd60000': 'v1', 'ff0000': 'v2', 'ff8400': 'v2'}),
}
# Mike comparte colores entre la vincha, el caparazón y los nunchakus: ahí se separa por lugar.
def separar(n, x, y, s):
    en = lambda *cajas: any(a <= x < c and b <= y < d for a, b, c, d in cajas)
    if n == 'mike0' and s[0] == 'v' and en((32, 7, 49, 16), (49, 63, 61, 77)): return {'v0': 'c', 'v1': 'p1', 'v2': 'p2'}[s]
    if n == 'mike0' and s in ('p1', 'p2', 'c') and en((8, 39, 40, 53)): return {'c': 'v0', 'p1': 'v1', 'p2': 'v2'}[s]
    if n == 'mike1' and s in ('p0', 'p1', 'c') and not en((0, 32, 10, 47), (0, 56, 16, 80), (50, 34, 56, 39)): return {'p0': 'v0', 'p1': 'v1', 'c': 'v0'}[s]
    return s


SIM = ['.', 's', 'K', 'g0', 'g1', 'g2', 'v0', 'v1', 'v2', 'p0', 'p1', 'p2', 'c', 'm0', 'm1', 'm2', 'm3']
ALFA = '.sKabcdefghijklmn'
assert len(SIM) == len(ALFA)


def capa(hoja, n, x0, y0, propios):
    m = {**COMUN, **propios}; t = ''
    for y in range(H):
        for x in range(W):
            r, g, b, a = hoja.getpixel((x0 + x, y0 + y)); k = '%02x%02x%02x' % (r, g, b)
            assert a == 255 and k in m, (x0 + x, y0 + y, k, a)
            t += ALFA[SIM.index(separar(n, x, y, m[k]))]
    return re.sub(r'(.)\1*', lambda q: q.group(1) + (str(len(q.group())) if len(q.group()) > 1 else ''), t)


if __name__ == '__main__':
    hoja = Image.open(sys.argv[1]).convert('RGBA')
    out = ['// Generado por tools/avatares-tortugas.py: no editar a mano. Dibujos de %d×%d en texto (símbolo + repeticiones).' % (W, H),
           'export const W = %d, H = %d, ALFA = "%s", SIM = "%s".split(" ");' % (W, H, ALFA, ' '.join(SIM)), 'export const DIBUJOS = {']
    out += ['  %s: "%s",' % (n, capa(hoja, n, *d)) for n, d in DIBUJOS.items()] + ['};', '']
    open(os.path.join(AQUI, '..', 'js', 'avatares-tortugas-capas.js'), 'w').write('\n'.join(out))
