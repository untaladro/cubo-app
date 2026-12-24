#!/usr/bin/env python3
"""Avatares y paisajes del tema StarCraft.

Los retratos son los que StarCraft II muestra en la consola, tal cual (nada dibujado encima). Salen del wiki
de StarCraft (https://starcraft.fandom.com/wiki/File:NOMBRE). De cada uno se guardan dos archivos en
temas/starcraft/retratos: el retrato entero (240×364) y la cara (160×160, terminada en -c).

Uso: python3 tools/avatares-sc2.py CARPETA   (con las imágenes bajadas como NOMBRE_SIN_EXTENSIÓN.img)
"""
import os
import sys
from PIL import Image, ImageEnhance

PAISAJES = {  # clave: (archivo del wiki, recorte [x, y, ancho] en partes de la imagen, ancho final, alto final)
    'nave-terran': ('Hyperion_SC2_DevRend2', (0, .04, 1), 840, 380), 'nave-protoss': ('SpearofAdun_SC2-LotV_Art2', (.02, .06, .96), 840, 380),
    'nave-zerg': ('Char_SC2_Art1', (.06, .03, .94), 840, 380), 'nave-adjunta': ('Korhal_SC2_HotS_Art1', (.12, .06, .88), 840, 380),
}
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'temas', 'starcraft')
W, H, C = 240, 364, 160
# clave: (archivo del wiki, cara [x, y, lado] sobre 218×330, brillo)
RETRATOS = {
    # Terran
    'raynor': ('JimRaynor_SC2_Head2', (33, 28, 150), 1.15), 'tychus': ('TychusFindlay_SC2_Head4', (42, 40, 150), 1.2),
    'nova': ('Nova_SC2_Head2', (28, 65, 165), 1.1), 'mengsk': ('ArcturusMengsk_SC2_Head3', (35, 8, 155), 1.05),
    'swann': ('RorySwann_SC2_Head2', (20, 25, 165), 1.1), 'stetmann': ('EgonStetmann_SC2_Head4', (10, 50, 165), 1.1),
    'horner': ('MattHorner_SC2_Head2', (40, 8, 140), 1.2), 'tosh': ('GabrielTosh_SC2_Head2', (45, 25, 145), 1.25),
    'mira': ('MiraHan_SC2_Head1', (30, 15, 160), 1.15), 'hanson': ('ArielHanson_SC2_Head2', (22, 35, 170), 1.0),
    'warfield': ('Horace_Warfield_SC2_Head1', (60, 15, 130), 1.2), 'marine': ('Marine_SC2_Head2', (45, 15, 145), 1.15),
    'ghost': ('Ghost_SC2_Head2', (30, 15, 160), 1.25), 'reaper': ('Reaper_SC2_Head1', (45, 65, 150), 1.05),
    'firebat': ('Firebat_SC2_Head1', (30, 15, 165), 1.1), 'medic': ('Medic_SC2_Head1', (55, 25, 155), 1.05),
    'thor': ('Thor_SC2_Head1', (30, 30, 160), 1.1), 'scv': ('SCV_SC2_Head1', (45, 15, 160), 1.1),
    # Protoss
    'zeratul': ('Zeratul_SC2_Head2', (35, 70, 160), 1.6), 'artanis': ('Artanis_SC2-LotV_Portrait', (30, 70, 160), 1.05),
    'tassadar': ('TassadarEternal_SC2_Head1', (30, 75, 160), 1.1), 'alarak': ('Alarak_SC2-LotV_Portrait', (45, 75, 145), 1.1),
    'karax': ('Karax_SC2-LotV_Portrait', (30, 60, 160), 1.0), 'vorazun': ('Vorazun_SC2-LotV_Portrait', (45, 60, 150), 1.1),
    'selendis': ('Selendis_SC2-LotV_Portrait', (35, 45, 155), 1.0), 'talandar': ('Talandar_SC2-LotV_Head2', (35, 35, 150), 1.0),
    'zealot': ('Zealot_SC2_Head1', (35, 30, 165), 1.05), 'stalker': ('Stalker_SC2_Head1', (25, 90, 165), 1.15),
    'dt': ('DarkTemplar_SC2_Head1', (45, 100, 160), 1.1), 'ht': ('HighTemplar_SC2_Head1', (45, 80, 155), 1.05),
    'archon': ('Archon_SC2_Head1', (30, 60, 165), 1.0), 'adept': ('Adept_SC2-LotV_Portrait', (30, 40, 160), 1.05),
    'sentry': ('Sentry_SC2_Head1', (15, 90, 170), 1.0), 'probe': ('Probe_SC2_Head1', (10, 95, 170), 1.05),
    # Zerg
    'kerrigan': ('InfestedKerrigan_SC2_Head2', (30, 70, 165), 1.15), 'primal': ('PrimalKerrigan_SC2-Hots_Head1', (30, 75, 165), 1.1),
    'stukov': ('Infested_Stukov_SC2-HotS_Portrait', (20, 60, 165), 1.15), 'abathur': ('Abathur_SC2_Portrait', (33, 60, 185), 1.75),
    'dehaka': ('Dehaka_SC2-HotS_Portrait', (30, 60, 180), 1.1), 'zagara': ('Zagara_SC2-HosS_Portrait', (20, 85, 170), 1.3),
    'overmind': ('Overmind_SC2_Head1', (30, 65, 170), 1.2), 'hydralisk': ('Hydralisk_SC2_Head1', (45, 45, 160), 1.35),
    'zergling': ('Zergling_SC2_Head1', (45, 95, 165), 1.05), 'baneling': ('Baneling_SC2_head1', (40, 85, 175), 1.3),
    'roach': ('Roach_SC2_Head2', (20, 135, 170), 1.1), 'mutalisk': ('Mutalisk_SC2_Head1', (25, 80, 180), 1.25),
    'queen': ('Queen_SC2_Head2', (50, 0, 165), 1.1), 'overlord': ('Overlord_SC2_Head1', (15, 60, 175), 1.0),
    'ultralisk': ('Ultralisk_SC2_Head2', (40, 65, 175), 1.15), 'drone': ('Drone_SC2_Head1', (40, 110, 170), 1.1),
    'marinez': ('InfestedMarine_SC2_Head1', (40, 45, 155), 1.05),
    # La Adjunta: atiende las pantallas que no son de ninguna raza
    'adjutant': ('Adjutant_SC2_Head1', (30, 60, 165), 1.1),
}


def main(carpeta):
    out = os.path.join(RAIZ, 'retratos')
    os.makedirs(out, exist_ok=True)
    total = 0
    for k, (archivo, (x, y, l), luz) in RETRATOS.items():
        im = Image.open(os.path.join(carpeta, archivo + '.img')).convert('RGB')
        # todos a la misma proporción, sin deformar
        w, h = im.size
        if w * H > h * W:
            n = round(h * W / H); im = im.crop(((w - n) // 2, 0, (w - n) // 2 + n, h))
        else:
            n = round(w * H / W); im = im.crop((0, (h - n) // 2, w, (h - n) // 2 + n))
        if luz != 1:
            # aclara las sombras sin quemar lo que ya brilla
            im = im.point([round(255 * (v / 255) ** (1 / luz)) for v in range(256)] * 3)
            im = ImageEnhance.Color(im).enhance(1.08)
        e = im.width / 218
        for nombre, foto, q in ((k, im.resize((W, H), Image.LANCZOS), 80), (k + '-c', im.crop([round(v * e) for v in (x, y, x + l, y + l)]).resize((C, C), Image.LANCZOS), 82)):
            f = os.path.join(out, nombre + '.webp'); foto.save(f, quality=q, method=6); total += os.path.getsize(f)
    print(len(RETRATOS), 'retratos,', total // 1024, 'KB')
    for k, (archivo, (x, y, w), aw, ah) in PAISAJES.items():
        im = Image.open(os.path.join(carpeta, archivo + '.img')).convert('RGB'); n = w * im.width
        caja = [round(v) for v in (x * im.width, y * im.height, x * im.width + n, min(im.height, y * im.height + n * ah / aw))]
        im.crop(caja).resize((aw, ah), Image.LANCZOS).save(os.path.join(RAIZ, k + '.webp'), quality=80, method=6)
    # El logo viene sobre negro: lo oscuro pasa a transparente.
    im = Image.open(os.path.join(carpeta, 'StarCraft2_SC2_Logo1.img')).convert('RGB'); im = im.resize((640, 280), Image.LANCZOS); px = []
    for p in im.getdata():
        a = max(0, min(1, (max(p) - 34) / 120)); px.append(tuple(min(255, round(v / max(a, .35))) if a < 1 else v for v in p) + (round(a * 255),))
    lo = Image.new('RGBA', im.size); lo.putdata(px); lo.crop((8, 20, 632, 262)).save(os.path.join(RAIZ, 'logo.webp'), quality=88, method=6)


if __name__ == '__main__':
    main(sys.argv[1])
