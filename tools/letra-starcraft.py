#!/usr/bin/env python3
"""Le agrega a la letra del logo de StarCraft lo que usa el castellano: vocales con acento, ü, ñ, ¡, ¿ y ·.
Las letras son las mismas de la fuente; el acento se dibuja con su mismo trazo cortado en diagonal.

Uso: python3 tools/letra-starcraft.py   (pip install fonttools; reescribe temas/starcraft/starcraft.ttf)
"""
import os
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'temas', 'starcraft', 'starcraft.ttf')
f = TTFont(F)
cmap, gs, u = f.getBestCmap(), f.getGlyphSet(), f['head'].unitsPerEm


def caja(n):
    p = BoundsPen(gs); gs[n].draw(p); return p.bounds


def figura(pen, puntos):
    pen.moveTo(puntos[0])
    for q in puntos[1:]:
        pen.lineTo(q)
    pen.closePath()


def nueva(letra, dibujo, ancho):
    n = 'uni%04X' % ord(letra); pen = TTGlyphPen(gs); dibujo(pen)
    f['glyf'][n] = g = pen.glyph(); g.recalcBounds(f['glyf'])
    f['hmtx'][n] = (ancho, g.xMin)
    for t in f['cmap'].tables:
        if t.isUnicode():
            t.cmap[ord(letra)] = n


nuevas = []
for base, letra, tipo in [(b, l, t) for t, par in {'agudo': 'AÁEÉIÍOÓUÚaáeéiíoóuú', 'puntos': 'UÜuü', 'tilde': 'NÑnñ'}.items() for b, l in zip(par[::2], par[1::2])]:
    if ord(letra) in cmap:
        continue
    n = cmap[ord(base)]; x0, _, x1, y1 = caja(n); g = u * .045; m, y, a = (x0 + x1) / 2, y1 + u * .05, u * .09

    def dibujo(pen, n=n, m=m, y=y, a=a, tipo=tipo):
        gs[n].draw(pen)
        if tipo == 'agudo':
            figura(pen, [(m - a * .9, y), (m + a * .2, y + a * 1.5), (m + a * 1.5, y + a * 1.5), (m - a * .1, y)])
        elif tipo == 'puntos':
            for s in (-1, 1):
                figura(pen, [(m + s * a * 1.3 - a * .5, y), (m + s * a * 1.3 - a * .35, y + a), (m + s * a * 1.3 + a * .55, y + a), (m + s * a * 1.3 + a * .4, y)])
        else:
            figura(pen, [(m - a * 2.1, y), (m - a * 1.7, y + a * 1.2), (m - a * .2, y + a * 1.2), (m + a * .5, y + a * .75), (m + a * 1.3, y + a * .75), (m + a * 1.4, y + a * 1.2), (m + a * 2.2, y + a * 1.2), (m + a * 1.8, y), (m + a * .3, y), (m - a * .4, y + a * .45), (m - a * 1.2, y + a * .45), (m - a * 1.3, y)])
    nueva(letra, dibujo, f['hmtx'][n][0]); nuevas.append(letra)
for base, letra in ('!¡', '?¿'):
    if ord(letra) in cmap:
        continue
    n = cmap[ord(base)]; x0, y0, x1, y1 = caja(n)
    nueva(letra, lambda pen: gs[n].draw(TransformPen(pen, (-1, 0, 0, -1, x0 + x1, y0 + y1))), f['hmtx'][n][0]); nuevas.append(letra)
if ord('·') not in cmap:
    n = cmap[ord('.')]; alto = caja(cmap[ord('A')])[3]
    nueva('·', lambda pen: gs[n].draw(TransformPen(pen, (1, 0, 0, 1, 0, alto * .4))), f['hmtx'][n][0]); nuevas.append('·')
if nuevas:
    f['maxp'].numGlyphs = len(f.getGlyphOrder()); f['hhea'].ascent = max(f['hhea'].ascent, 0)
    f.save(F)
print('agregadas:', ''.join(nuevas) or 'nada, ya estaban')
