#!/usr/bin/env python3
"""Genera los paisajes de Valle, Ríos y puentes, Cañón y Costa (SVG 1200x448, Soft Light).

Uso:  python tools/landscapes.py            (escribe en assets/img/worlds)
      python tools/landscapes.py --out DIR  (escribe en otra carpeta para revisarlos)

Cada mundo usa una semilla fija: el resultado es reproducible. Sin dependencias externas.
Composición: cielo despejado arriba a la izquierda para el título del mundo, capas con
perspectiva atmosférica (lejos = claro y frío) y vegetación agrupada por ruido, no en fila.
"""
import argparse
import math
import random
from pathlib import Path

W, H = 1200, 448


def num(v):
    return ('%.1f' % v).rstrip('0').rstrip('.')


def pt(x, y):
    return num(x) + ' ' + num(y)


def mix(a, b, t):
    ca = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join('%02x' % round(x + (y - x) * t) for x, y in zip(ca, cb))


def vary(color, rng, amount=0.07):
    t = rng.uniform(-amount, amount)
    return mix(color, '#ffffff', t) if t > 0 else mix(color, '#203028', -t)


class Noise:
    """Suma de senos con fases aleatorias: suave y sin patrones repetidos visibles."""

    def __init__(self, rng, octaves=4, base=1 / 260):
        self.waves = [(base * 2 ** i * rng.uniform(.75, 1.3), rng.uniform(0, 6.283), .55 ** i) for i in range(octaves)]
        self.norm = sum(a for _, _, a in self.waves)

    def __call__(self, x):
        return sum(a * math.sin(x * fr + ph) for fr, ph, a in self.waves) / self.norm


def smooth(points, move=True):
    """Catmull-Rom convertido a curvas Bézier cúbicas."""
    d = ('M' if move else 'L') + pt(*points[0])
    for i in range(len(points) - 1):
        p0 = points[i - 1] if i else points[i]
        p1, p2 = points[i], points[i + 1]
        p3 = points[i + 2] if i + 2 < len(points) else p2
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += 'C' + pt(*c1) + ' ' + pt(*c2) + ' ' + pt(*p2)
    return d


def ridge(rng, base, amp, step=30, octaves=4, scale=1 / 260, slope=0.0, x0=-40, x1=W + 40):
    n = Noise(rng, octaves, scale)
    return [(x, base + amp * n(x) + slope * (x - W / 2)) for x in range(x0, x1 + 1, step)]


def y_at(points, x):
    for (xa, ya), (xb, yb) in zip(points, points[1:]):
        if xa <= x <= xb:
            return ya + (yb - ya) * (x - xa) / (xb - xa)
    return points[-1][1]


def falloff(points, start, direction, softness=900):
    """Hace que una loma de primer plano descienda suavemente fuera del encuadre."""
    return [(x, y + max(0, (x - start) * direction) ** 2 / softness) for x, y in points]


def land(points, fill, extra=''):
    return ('<path d="' + smooth(points) + 'L' + pt(points[-1][0], H + 2) + ' ' + pt(points[0][0], H + 2) +
            'Z" fill="' + fill + '"' + extra + '/>')


def strip(top, bottom, center, width, steps=26):
    """Franja con perspectiva (río o camino): estrecha en el horizonte, ancha delante."""
    left, right = [], []
    for i in range(steps + 1):
        t = i / steps
        y = top + (bottom - top) * t
        c, w = center(t), width(t)
        left.append((c - w / 2, y))
        right.append((c + w / 2, y))
    return smooth(left) + smooth(right[::-1], move=False) + 'Z', left, right


def sky(top, bottom, sun, sun_color='#f8d398'):
    defs = ('<linearGradient id="sky" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="' + top + '"/>'
            '<stop offset="1" stop-color="' + bottom + '"/></linearGradient>'
            '<radialGradient id="glow"><stop stop-color="#fff8e4" stop-opacity=".95"/>'
            '<stop offset="1" stop-color="#fff8e4" stop-opacity="0"/></radialGradient>')
    body = ('<rect width="1200" height="448" fill="url(#sky)"/>'
            '<circle cx="' + num(sun[0]) + '" cy="' + num(sun[1]) + '" r="120" fill="url(#glow)"/>'
            '<circle cx="' + num(sun[0]) + '" cy="' + num(sun[1]) + '" r="34" fill="' + sun_color + '"/>')
    return defs, body


def cloud(rng, cx, cy, w, color='#fffaf0', opacity=.92):
    parts = []
    x = cx - w / 2
    while x < cx + w / 2:
        r = max(rng.uniform(.13, .24) * w * (1 - abs(x - cx) / w), 7)
        parts.append('<circle cx="' + num(x) + '" cy="' + num(cy - r * .55) + '" r="' + num(r) + '"/>')
        x += r * rng.uniform(.8, 1.2)
    parts.append('<rect x="' + num(cx - w / 2 - 6) + '" y="' + num(cy - 9) + '" width="' + num(w + 12) +
                 '" height="12" rx="6"/>')
    return '<g fill="' + color + '" opacity="' + num(opacity) + '">' + ''.join(parts) + '</g>'


def birds(rng, x, y, count, color='#6d7f86'):
    out = []
    for _ in range(count):
        bx, by, s = x + rng.uniform(-60, 60), y + rng.uniform(-22, 22), rng.uniform(.7, 1.3)
        out.append('M' + pt(bx, by) + 'q' + pt(5 * s, -5 * s) + ' ' + pt(10 * s, 0) + 'q' + pt(5 * s, -5 * s) + ' ' + pt(10 * s, 0))
    return ('<path d="' + ''.join(out) + '" fill="none" stroke="' + color +
            '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>')


# Símbolos de vegetación: la copa hereda el color de <use fill>, el tronco tiene el suyo.
FLORA = (
    '<g id="pine"><path fill="#5b5444" d="M-2.5 0-2-22h4l.5 22z"/>'
    '<path d="M0-104q-5 22-16 40l7-2q-8 19-20 33l12-2-17 17q31 8 68-1L17-36l12 2-17-33 7 3z"/></g>'
    '<g id="round"><path fill="#6b5a47" d="m-3 0 1-34-11-12 3-2 9 9 7-14 3 1-7 18 2 34z"/>'
    '<path d="M-26-38q-16-16-2-29 0-18 17-18 11-17 27-8 14-2 16 12 16 5 12 21 6 15-9 22-14 11-29 2-18 6-32-2z"/></g>'
    '<g id="poplar"><path fill="#6b5a47" d="M-2 0v-18h4V0z"/><path d="M0-96q-13 25-12 52 1 22 12 30 11-8 12-30 1-27-12-52z"/></g>'
    '<g id="bush"><path d="M-22 0q-6-13 5-18 2-13 15-11 8-10 18-1 12-2 12 11 9 6 4 19z"/></g>'
    '<g id="cactus"><path d="M-3 0v-44q0-6 4-6t4 6V0zm7-26v-8q0-4 4-4h3v-9q0-4 3-4t3 4v13q0 4-4 4h-6v4zm-11-6h-5q-4 0-4-4v-9q0-4 3-4t3 4v7h3z"/></g>'
    '<g id="reed"><path fill="none" stroke-width="2" stroke-linecap="round" d="M0 0q-2-18-8-30M3 0q1-22-2-38M6 0q4-16 11-26M-3 0q-6-10-14-14"/></g>'
)


def scatter(rng, line, x0, x1, count, symbol, colors, scale=(.6, 1), depth=(2, 8), spacing=16, stroke=False):
    """Coloca vegetación en grupos naturales a lo largo de una línea del terreno."""
    noise = Noise(rng, 3, 1 / 140)
    items, tries = [], 0
    while len(items) < count and tries < count * 40:
        tries += 1
        x = rng.uniform(x0, x1)
        if noise(x) < rng.uniform(-.35, .55):
            continue
        if any(abs(x - other[0]) < spacing for other in items):
            continue
        items.append((x, y_at(line, x) + rng.uniform(*depth), rng.uniform(*scale)))
    items.sort(key=lambda item: item[1])
    attr = 'stroke' if stroke else 'fill'
    return ''.join('<use href="#' + symbol + '" transform="translate(' + pt(x, y) + ') scale(' + num(s * rng.choice((1, -1))) +
                   ' ' + num(s) + ')" ' + attr + '="' + vary(rng.choice(colors), rng, .05) + '"/>' for x, y, s in items)


def svg(title, defs, body):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 448" preserveAspectRatio="xMidYMid slice">'
            '<title>' + title + '</title><defs>' + defs + FLORA + '</defs>' + body + '</svg>\n')


def house(x, y, s, wall='#f1dfbb', roof='#b06a54'):
    return ('<g transform="translate(' + pt(x, y) + ') scale(' + num(s) + ')">'
            '<path d="M-26 0v-27h52V0z" fill="' + wall + '"/>'
            '<path d="m-33-25 33-24 33 24-6 3-27-19-27 19z" fill="' + roof + '"/>'
            '<path d="M-26-27 0-46l26 19z" fill="' + wall + '"/>'
            '<rect x="-17" y="-17" width="9" height="17" fill="#7a6656"/>'
            '<rect x="4" y="-19" width="12" height="9" fill="#8eb1b5"/></g>')


def valle():
    rng = random.Random(1103)
    defs, body = sky('#d5ebe0', '#fff0d6', (905, 84))
    body += cloud(rng, 236, 92, 150) + cloud(rng, 640, 60, 104, opacity=.8) + cloud(rng, 1090, 128, 86, opacity=.85)
    body += birds(rng, 790, 120, 3)
    # Cordillera lejana con nieve en las cumbres.
    mountains = ridge(rng, 166, 74, step=24, octaves=5, scale=1 / 170, slope=-.02)
    mpath = smooth(mountains) + 'L1240 450-40 450Z'
    defs += '<clipPath id="peaks"><path d="' + mpath + '"/></clipPath>'
    body += '<path d="' + mpath + '" fill="#bccfd3"/>'
    snow = ridge(rng, 140, 9, step=16, octaves=3, scale=1 / 32)
    body += ('<g clip-path="url(#peaks)"><path d="M-40 0H1240' + smooth(snow[::-1], move=False) + 'Z" fill="#f3f5ee"/>'
             '<path d="' + smooth(ridge(rng, 196, 16, step=40, scale=1 / 120)) + 'L1240 450-40 450Z" fill="#aec6c4" opacity=".55"/></g>')
    # Lomas lejanas con bosque azulado.
    far = ridge(rng, 214, 18, step=30, scale=1 / 200)
    body += land(far, '#a8c7b6') + scatter(rng, far, -20, 1220, 46, 'pine', ['#93b5a4', '#8aae9d'], (.18, .3), (3, 9), 9)
    # Terrazas de cultivo que siguen la curva de la colina.
    hill = ridge(rng, 236, 26, step=30, scale=1 / 300, slope=-.035)
    body += land(hill, '#9fc29b')
    bands = ['#c9d79f', '#b4cb90', '#ddd09a', '#bdd297', '#a8c68b', '#d7cf9b', '#b7cd93']
    for i, color in enumerate(bands):
        offset = 10 + i * (13 + i * 2.2)
        wobble = Noise(rng, 2, 1 / 180)
        top = [(x, y + offset + 5 * wobble(x)) for x, y in hill]
        body += land(top, color)
        body += '<path d="' + smooth(top) + '" fill="none" stroke="#88a982" stroke-width="1.4" opacity=".55"/>'
        if color in ('#ddd09a', '#d7cf9b'):
            rows = [(x, y + 7) for x, y in top]
            body += '<path d="' + smooth(rows) + '" fill="none" stroke="#c2b47a" stroke-width="2" stroke-dasharray="2 7" opacity=".8"/>'
    # Camino sinuoso hacia el caserío.
    road, _, _ = strip(262, 452, lambda t: 905 - 330 * t + 70 * math.sin(t * 5.2), lambda t: 6 + 92 * t ** 1.6)
    body += '<path d="' + road + '" fill="#efdfbb"/>'
    # Caserío y huerto.
    base = y_at(hill, 905) + 18
    body += scatter(rng, [(x, base - 6) for x in range(780, 1061, 20)], 790, 1040, 9, 'round', ['#7aa27c', '#88ad7f'], (.42, .62), (0, 8), 20)
    body += house(870, base, .72, roof='#a8624e') + house(935, base + 4, .95) + house(992, base - 2, .6, roof='#9b5c4c')
    body += scatter(rng, [(x, base + 8) for x in range(700, 861, 10)], 700, 850, 6, 'poplar', ['#6f9a74', '#7da57b'], (.48, .68), (0, 4), 22)
    # Primer plano: lomas oscuras con arbustos, árboles y flores.
    near_l = falloff(ridge(rng, 372, 20, step=30, scale=1 / 160, slope=.04, x0=-40, x1=720), 360, 1)
    body += land(near_l, '#79a585')
    near_r = falloff(ridge(rng, 386, 18, step=30, scale=1 / 150, slope=-.05, x0=480, x1=1240), 840, -1)
    body += land(near_r, '#6b9a7e')
    body += scatter(rng, near_l, -10, 480, 9, 'bush', ['#5f8f6f', '#6a9877'], (.8, 1.2), (4, 18), 30)
    body += scatter(rng, near_r, 800, 1220, 8, 'bush', ['#5b8a6c', '#64926f'], (.8, 1.2), (4, 18), 30)
    body += scatter(rng, near_l, -20, 200, 3, 'round', ['#5d8d6d', '#689572'], (1.1, 1.4), (10, 22), 60)
    body += scatter(rng, near_r, 1080, 1230, 2, 'round', ['#5a8869'], (1.2, 1.5), (10, 22), 70)
    flowers = ''.join('<circle cx="' + num(rng.uniform(-10, 520)) + '" cy="' + num(rng.uniform(395, 446)) + '" r="' +
                      num(rng.uniform(1.6, 2.8)) + '" fill="' + rng.choice(['#f4d27c', '#f6bba8', '#fff4dc']) + '"/>' for _ in range(34))
    return svg('Valle · Cultivos en terrazas', defs, body + flowers)


def bridge(xl, xr, deck, water, arches, stone='#dccbab', shade='#bda98a'):
    """Puente de piedra con arcos recortados (evenodd) para ver el agua a través."""
    x0, x1 = xl - 46, xr + 46
    d = 'M' + pt(x0, water) + 'L' + pt(x0 + 10, deck) + 'H' + num(x1 - 10) + 'L' + pt(x1, water) + 'Z'
    span = (xr - xl + 40) / arches
    holes = ''
    for i in range(arches):
        a, b = xl - 20 + i * span + 8, xl - 20 + (i + 1) * span - 8
        r = (b - a) / 2
        rise = min(r * .95, (water - deck) - 12)
        holes += ('M' + pt(a, water + 1) + 'V' + num(water - rise * .35) + 'Q' + pt(a, water - rise) + ' ' + pt(a + r, water - rise) +
                  'Q' + pt(b, water - rise) + ' ' + pt(b, water - rise * .35) + 'V' + num(water + 1) + 'Z')
    return ('<path d="' + d + holes + '" fill="' + stone + '" fill-rule="evenodd"/>'
            '<path d="M' + pt(x0 + 4, deck - 7) + 'H' + num(x1 - 4) + 'v7H' + num(x0 + 4) + 'z" fill="' + shade + '"/>'
            '<path d="M' + pt(x0 + 10, deck + 3) + 'H' + num(x1 - 10) + '" stroke="' + shade + '" stroke-width="2" opacity=".7"/>')


def rios():
    rng = random.Random(2207)
    defs, body = sky('#d4e9ee', '#fff0d8', (868, 80))
    body += cloud(rng, 262, 98, 140) + cloud(rng, 600, 66, 92, opacity=.8) + cloud(rng, 1100, 116, 96, opacity=.85)
    body += birds(rng, 980, 150, 4)
    far = ridge(rng, 186, 36, step=24, octaves=5, scale=1 / 210, slope=-.01)
    body += land(far, '#b4cad3')
    mid = ridge(rng, 222, 20, step=30, scale=1 / 200)
    body += land(mid, '#a0c1b1') + scatter(rng, mid, -20, 1220, 60, 'pine', ['#87ab99', '#7fa592'], (.22, .38), (2, 10), 8)
    plain = ridge(rng, 252, 9, step=40, scale=1 / 260)
    body += land(plain, '#b1cd9f')
    center = lambda t: 760 - 300 * t + 85 * math.sin(t * 4.6 + .4)
    width = lambda t: 8 + 430 * t ** 1.55
    # Parcelas en perspectiva separadas por setos; el río se dibuja encima.
    hedges = []
    for i, y in enumerate((266, 286, 314, 352)):
        wobble = Noise(rng, 2, 1 / 160)
        line = [(x, y + 6 * wobble(x) + (x - 600) * .012 * (i - 1)) for x in range(-40, 1241, 40)]
        hedges.append(line)
    tones = ['#bdd6a6', '#a9c894', '#c9d7a1', '#b5cf99', '#c2d29c']
    for upper, lower in zip(hedges, hedges[1:]):
        x = -40
        while x < 1240:
            w = rng.uniform(150, 260)
            top = [(px, py) for px, py in upper if x - 1 <= px <= x + w + 41]
            bottom = [(px, py) for px, py in lower if x - 1 <= px <= x + w + 41][::-1]
            if len(top) > 1 and len(bottom) > 1:
                body += ('<path d="M' + ' L'.join(pt(*p) for p in top + bottom) + 'Z" fill="' + rng.choice(tones) + '" opacity=".85"/>')
            x += w
    for line in hedges:
        body += '<path d="' + smooth(line) + '" fill="none" stroke="#8fb184" stroke-width="2" opacity=".6"/>'
        body += scatter(rng, line, -20, 1220, 14, 'bush', ['#86ab80', '#7ca277'], (.22, .38), (0, 2), 24)
    # Caminos que llegan al puente y molino en la orilla.
    by, bc, bw = 250 + 202 * .42, center(.42), width(.42)
    body += ('<path d="M' + pt(bc - bw / 2 - 46, by + 4) + 'C' + pt(bc - bw / 2 - 160, by + 14) + ' ' + pt(180, 400) + ' ' + pt(60, 452) +
             'M' + pt(bc + bw / 2 + 46, by + 4) + 'C' + pt(bc + bw / 2 + 140, by - 4) + ' ' + pt(1000, 300) + ' ' + pt(1090, 290) +
             '" fill="none" stroke="#e8dcb9" stroke-width="7" stroke-linecap="round"/>')
    body += house(1110, 294, .7, roof='#a8624e')
    body += ('<g transform="translate(1158 296)"><path d="M-8 0l3-40h10l3 40z" fill="#efe2c6"/><path d="M-6-40 0-48l6 8z" fill="#a8624e"/>'
             '<path d="M0-42l17-17M0-42l17 17M0-42l-17 17M0-42l-17-17" stroke="#8a6a52" stroke-width="3" stroke-linecap="round"/></g>')
    # Río con perspectiva; orillas de arena y reflejos.
    river, left, right = strip(250, 452, center, width)
    bank, _, _ = strip(250, 452, center, lambda t: 16 + 470 * t ** 1.55)
    defs += ('<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b3d9de"/>'
             '<stop offset="1" stop-color="#86bfcb"/></linearGradient>')
    body += '<path d="' + bank + '" fill="#e6dcb6"/><path d="' + river + '" fill="url(#water)"/>'
    ripples = ''
    for _ in range(26):
        t = rng.uniform(.08, .98)
        y, c, w = 250 + 202 * t, center(t), width(t)
        x, length = c + rng.uniform(-.32, .32) * w, rng.uniform(.08, .2) * w
        ripples += 'M' + pt(x - length / 2, y) + 'q' + pt(length / 2, -2.5) + ' ' + pt(length, 0)
    body += '<path d="' + ripples + '" fill="none" stroke="#e4f3f2" stroke-width="2" stroke-linecap="round" opacity=".85"/>'
    # Pasarela de madera a lo lejos y puente de piedra en el plano medio.
    fy, fc, fw = 250 + 202 * .12, center(.12), width(.12)
    body += ('<path d="M' + pt(fc - fw / 2 - 18, fy + 2) + 'Q' + pt(fc, fy - 12) + ' ' + pt(fc + fw / 2 + 18, fy + 2) +
             '" fill="none" stroke="#9b7b5c" stroke-width="3"/>')
    by, bc, bw = 250 + 202 * .42, center(.42), width(.42)
    body += bridge(bc - bw / 2, bc + bw / 2, by - 26, by + 6, 3)
    body += '<path d="M' + pt(bc - bw / 2 - 10, by + 12) + 'H' + num(bc + bw / 2 + 10) + '" stroke="#cfe6e6" stroke-width="5" opacity=".6"/>'
    # Árboles y juncos en las orillas.
    body += scatter(rng, plain, -20, bc - bw / 2 - 60, 10, 'round', ['#7fa77f', '#8aaf84'], (.45, .7), (6, 30), 34)
    body += scatter(rng, plain, bc + bw / 2 + 70, 1220, 11, 'round', ['#78a07c', '#86ab80'], (.45, .72), (6, 30), 34)
    body += scatter(rng, plain, bc + bw / 2 + 60, 1220, 6, 'poplar', ['#6f9873'], (.5, .7), (0, 12), 40)
    body += scatter(rng, [(x, y + 4) for x, y in left], 0, 560, 12, 'reed', ['#7e9b6e', '#8fa877'], (.7, 1.1), (0, 6), 18, stroke=True)
    body += scatter(rng, [(x, y + 4) for x, y in right], 560, 1200, 10, 'reed', ['#7e9b6e', '#8fa877'], (.7, 1.1), (0, 6), 18, stroke=True)
    # Barca.
    boat_x, boat_y = center(.7) + 40, 250 + 202 * .7
    body += ('<g transform="translate(' + pt(boat_x, boat_y) + ')"><path d="M-30-6h60l-10 12h-40z" fill="#b7775c"/>'
             '<path d="M-26-6h52" stroke="#d99a77" stroke-width="2"/><path d="M-40 10q40 6 80 0" stroke="#d8eef0" stroke-width="2" fill="none"/></g>')
    # Primer plano.
    near_l = ridge(rng, 400, 16, step=30, scale=1 / 150, slope=.05, x0=-40, x1=300) + [(360, 470)]
    near_r = [(980, 470)] + ridge(rng, 404, 14, step=30, scale=1 / 150, slope=-.05, x0=1020, x1=1240)
    body += land(near_l, '#6f9c7e') + land(near_r, '#6a987b')
    body += scatter(rng, near_l, -20, 260, 4, 'bush', ['#5c8b6c'], (.9, 1.3), (4, 16), 40)
    body += scatter(rng, near_r, 1030, 1230, 3, 'round', ['#5a876a'], (1.1, 1.4), (8, 18), 60)
    return svg('Ríos y puentes · Arcos sobre el agua', defs, body)


def mesa_layer(rng, base, tops, fill, strata=None, clip_id=None):
    """Mesetas de cima plana con laderas en escalón."""
    points = [(-40, base)]
    for x, w, top in tops:
        step = rng.uniform(8, 16)
        points += [(x - w / 2 - 26, base - 6), (x - w / 2 - 10, top + step * 1.8), (x - w / 2, top + step),
                   (x - w / 2 + 6, top), (x + w / 2 - 6, top + rng.uniform(-2, 2)), (x + w / 2, top + step * .8),
                   (x + w / 2 + 14, top + step * 2.2), (x + w / 2 + 30, base - 4)]
    points.append((1240, base))
    points.sort(key=lambda p: p[0])
    d = 'M' + ' L'.join(pt(x, y) for x, y in points) + 'L1240 450-40 450Z'
    out = '<path d="' + d + '" fill="' + fill + '"/>'
    if strata and clip_id:
        lines = ''.join('M-40 ' + num(y) + smooth([(x, y + 2.5 * math.sin(x / 37 + y)) for x in range(-40, 1241, 80)], move=False)
                        for y in range(int(min(t for _, _, t in tops)) + 8, base, 9))
        out += ('<clipPath id="' + clip_id + '"><path d="' + d + '"/></clipPath><path clip-path="url(#' + clip_id + ')" d="' + lines +
                '" fill="none" stroke="' + strata + '" stroke-width="2" opacity=".5"/>')
    return out


def ledges(rng, start, end, steps):
    """Cara rocosa en escalones irregulares entre dos puntos."""
    (x0, y0), (x1, y1) = start, end
    out = [start]
    for i in range(1, steps):
        t = i / steps
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        dx = (x1 - x0) / steps
        out += [(x - dx * rng.uniform(.15, .45), y + rng.uniform(-4, 4)), (x + rng.uniform(-3, 3), y + rng.uniform(6, 14))]
    return out + [end]


def wall(rng, points, fill, strata, clip_id, light_side):
    """Pared del cañón con estratos ondulados y sombra degradada hacia el interior."""
    d = 'M' + ' L'.join(pt(x, y) for x, y in points) + 'Z'
    top = min(y for _, y in points)
    lines = ''.join(smooth([(x, y + 3 * math.sin(x / 47 + y * .7) + 2 * math.sin(x / 13 + y)) for x in range(-40, 1241, 60)])
                    for y in range(int(top) + 9, H, 11))
    xs = [x for x, _ in points]
    x0, x1 = (min(xs), max(xs)) if light_side == 'left' else (max(xs), min(xs))
    gid = clip_id + 'g'
    return ('<linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="' + num(x0) + '" x2="' + num(x1) + '" y1="0" y2="0">'
            '<stop stop-color="#7d4433" stop-opacity="0"/><stop offset=".55" stop-color="#7d4433" stop-opacity=".05"/>'
            '<stop offset="1" stop-color="#7d4433" stop-opacity=".3"/></linearGradient>'
            '<path d="' + d + '" fill="' + fill + '"/><clipPath id="' + clip_id + '"><path d="' + d + '"/></clipPath>'
            '<g clip-path="url(#' + clip_id + ')"><path d="' + lines + '" fill="none" stroke="' + strata + '" stroke-width="2.4" opacity=".5"/>'
            '<rect x="-40" y="0" width="1280" height="452" fill="url(#' + gid + ')"/></g>')


def canon():
    rng = random.Random(3301)
    defs, body = sky('#f4e2d2', '#fff3de', (880, 88), '#f7c88e')
    body += cloud(rng, 300, 104, 120, '#fff6ea', .85) + cloud(rng, 1060, 70, 96, '#fff6ea', .8)
    body += '<path d="M1010 150q16-12 30-4 14-8 30 4-15-4-30 2-15-6-30-2z" fill="#8a6152" opacity=".75"/>'
    body += mesa_layer(rng, 262, [(140, 120, 196), (470, 170, 182), (760, 90, 200), (1040, 180, 176)], '#e8cbb4')
    body += mesa_layer(rng, 290, [(330, 150, 214), (640, 70, 196), (900, 130, 220), (1160, 120, 208)], '#dcae8f', '#cb9273', 'mid')
    # Agujas en el plano medio.
    for x, top, w in ((560, 176, 22), (590, 206, 14), (1000, 196, 18)):
        body += ('<path d="M' + pt(x - w, 300) + 'L' + pt(x - w * .6, top + 14) + 'L' + pt(x - w * .4, top) + 'H' + num(x + w * .4) +
                 'L' + pt(x + w * .55, top + 16) + 'L' + pt(x + w, 300) + 'Z" fill="#d39c7d"/>')
    # Fondo del cañón, río y bancos de arena con matorral.
    body += '<path d="M300 290Q600 270 900 292L900 450 300 450Z" fill="#e7bc98"/>'
    center = lambda t: 610 - 50 * t + 34 * math.sin(t * 6)
    sand, _, _ = strip(284, 452, center, lambda t: 14 + 190 * t ** 1.4)
    river, rl, rr = strip(284, 452, center, lambda t: 6 + 120 * t ** 1.4)
    body += '<path d="' + sand + '" fill="#efcfa9"/><path d="' + river + '" fill="#8fc2c2"/>'
    body += ('<path d="M' + pt(600, 320) + 'q10-2 18 0M' + pt(588, 368) + 'q16-3 30 0M' + pt(570, 420) +
             'q22-3 44 0" stroke="#d8eeea" stroke-width="2" fill="none" stroke-linecap="round"/>')
    body += scatter(rng, [(x - 10, y) for x, y in rl], 420, 640, 6, 'bush', ['#9ba679', '#a3ad80'], (.3, .5), (0, 4), 20)
    body += scatter(rng, [(x + 10, y) for x, y in rr], 560, 780, 6, 'bush', ['#96a274', '#a0aa7c'], (.3, .5), (0, 4), 20)
    # Paredes del cañón: bordes irregulares, cornisas y estratos ondulados.
    rim = Noise(rng, 3, 1 / 90)
    left_top = [(x, 248 + 10 * rim(x) + x * .07) for x in range(-40, 301, 34)]
    left = left_top + ledges(rng, (300, left_top[-1][1] + 8), (540, 452), 7) + [(-40, 452)]
    right_top = [(x, 250 + 10 * rim(x + 400) - (x - 900) * .06) for x in range(1240, 899, -34)]
    right = right_top + ledges(rng, (900, right_top[-1][1] + 8), (676, 452), 7) + [(1240, 452)]
    body += wall(rng, left, '#c77d5d', '#d99474', 'wl', 'left')
    body += wall(rng, right, '#b76c50', '#cc8566', 'wr', 'right')
    rim_l, rim_r = left_top, sorted(right_top)
    body += scatter(rng, rim_l, -20, 320, 9, 'bush', ['#9ba679', '#8c9a6d'], (.4, .7), (1, 5), 22)
    body += scatter(rng, rim_r, 880, 1220, 9, 'bush', ['#96a274', '#889868'], (.4, .7), (1, 5), 22)
    body += scatter(rng, rim_l, 20, 260, 3, 'cactus', ['#7d9a6c'], (.8, 1.1), (2, 6), 60)
    body += scatter(rng, rim_r, 980, 1200, 3, 'cactus', ['#7a966a'], (.8, 1.1), (2, 6), 60)
    # Primer plano: roca cálida en las esquinas.
    near_l = [(-40, 410), (60, 400), (150, 418), (230, 450), (-40, 452)]
    near_r = [(1240, 402), (1150, 396), (1060, 420), (1000, 452), (1240, 452)]
    body += '<path d="M' + ' L'.join(pt(*p) for p in near_l) + 'Z" fill="#a85f46"/>'
    body += '<path d="M' + ' L'.join(pt(*p) for p in near_r) + 'Z" fill="#9f583f"/>'
    body += scatter(rng, [(x, 404) for x in range(-20, 201, 20)], 0, 160, 3, 'bush', ['#8d986a'], (.7, 1), (0, 6), 40)
    return svg('Cañón · Estratos de roca', defs, body)


def lighthouse(x, y):
    return ('<g transform="translate(' + pt(x, y) + ')">'
            '<clipPath id="tower"><path d="M-14 0-10-78h20l4 78z"/></clipPath>'
            '<path d="M-14 0-10-78h20l4 78z" fill="#f7f3ea"/>'
            '<g clip-path="url(#tower)" fill="#d9786a"><rect x="-20" y="-30" width="40" height="13"/><rect x="-20" y="-62" width="40" height="12"/></g>'
            '<rect x="-14" y="-84" width="28" height="6" rx="2" fill="#5f6b73"/>'
            '<rect x="-8" y="-100" width="16" height="16" fill="#f7d89a"/><path d="M-11-100h22l-11-12z" fill="#d9786a"/>'
            '<circle cx="0" cy="-92" r="26" fill="#fff3c9" opacity=".35"/>'
            '<path d="M18 0v-20h30V0z" fill="#efe6d4"/><path d="m14-18 19-14 19 14z" fill="#c9705f"/></g>')


def sail(x, y, s):
    return ('<g transform="translate(' + pt(x, y) + ') scale(' + num(s) + ')"><path d="M-22 0h44l-8 8h-28z" fill="#8a6a5a"/>'
            '<path d="M0-2V-52L24-4z" fill="#fffaf1"/><path d="M-3-4V-40L-20-4z" fill="#f6dcc8"/></g>')


def costa():
    rng = random.Random(4409)
    defs, body = sky('#d6ecf2', '#fff2dc', (742, 92))
    body += cloud(rng, 250, 92, 132) + cloud(rng, 560, 64, 90, opacity=.8) + cloud(rng, 1000, 112, 110, opacity=.85)
    body += birds(rng, 520, 150, 4, '#7a8c92') + birds(rng, 900, 170, 2, '#7a8c92')
    horizon = 236
    defs += ('<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b2dbe1"/>'
             '<stop offset="1" stop-color="#79b6c5"/></linearGradient>')
    body += '<rect y="' + num(horizon) + '" width="1200" height="' + num(H - horizon) + '" fill="url(#sea)"/>'
    body += '<path d="M120 237q30-16 60-4 18-8 40 4z" fill="#a5c3ca"/><path d="M430 237q24-10 52 0z" fill="#a9c7cd"/>'
    # Brillos del sol sobre el agua y olas.
    glints = ''.join('M' + pt(742 + rng.uniform(-60, 60) * (1 + (y - horizon) / 90), y) + 'h' + num(rng.uniform(10, 34))
                     for y in range(horizon + 8, 330, 9))
    body += '<path d="' + glints + '" stroke="#fffbe9" stroke-width="2" stroke-linecap="round" opacity=".8"/>'
    waves = ''.join('M' + pt(rng.uniform(40, 760), rng.uniform(horizon + 20, 360)) + 'q8-5 16 0t16 0' for _ in range(16))
    body += '<path d="' + waves + '" fill="none" stroke="#e2f3f3" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>'
    body += sail(300, 272, .55) + sail(560, 300, .8) + sail(190, 330, 1.05)
    # Promontorio con estratos y faro.
    grass = [(800, 300), (836, 268), (884, 244), (950, 228), (1030, 218), (1110, 216), (1180, 212), (1240, 208)]
    face = ledges(rng, (800, 300), (752, 452), 6)
    cd = smooth(grass[::-1]) + ' L' + ' L'.join(pt(*p) for p in face) + 'L1240 452Z'
    defs += ('<clipPath id="cliff"><path d="' + cd + '"/></clipPath>'
             '<linearGradient id="cliffShade" x1="0" x2="1"><stop stop-color="#8a6a4c" stop-opacity=".32"/>'
             '<stop offset=".35" stop-color="#8a6a4c" stop-opacity=".08"/><stop offset="1" stop-color="#8a6a4c" stop-opacity="0"/></linearGradient>')
    body += '<path d="' + cd + '" fill="#dcc6a4"/>'
    strata = ''.join(smooth([(x, y + 4 * math.sin(x / 53 + y) + (x - 760) * .05) for x in range(740, 1241, 50)])
                     for y in range(248, 452, 15))
    body += ('<g clip-path="url(#cliff)"><path d="' + strata + '" fill="none" stroke="#c9ae8a" stroke-width="2.6" opacity=".6"/>'
             '<rect x="740" y="200" width="500" height="252" fill="url(#cliffShade)"/></g>')
    body += ('<path d="' + smooth(grass) + smooth([(x, y + 14 + 5 * math.sin(x / 40)) for x, y in grass[::-1]], move=False) +
             'Z" fill="#a6c492"/><path d="' + smooth(grass) + '" fill="none" stroke="#bcd6a6" stroke-width="3"/>')
    body += scatter(rng, grass, 860, 1230, 8, 'bush', ['#8eb27f', '#7fa673'], (.4, .65), (2, 8), 26)
    body += lighthouse(1040, 218)
    # Rocas con espuma al pie del acantilado.
    for x, y, s in ((728, 402, 1), (690, 420, .7), (752, 372, .6)):
        body += ('<path d="M' + pt(x - 26 * s, y) + 'q6-' + num(20 * s) + ' ' + num(24 * s) + '-' + num(22 * s) + 'q20 0 ' + num(28 * s) +
                 ' ' + num(22 * s) + 'z" fill="#a98d6e"/>'
                 '<path d="M' + pt(x - 32 * s, y + 2) + 'q' + num(32 * s) + ' 6 ' + num(64 * s) +
                 ' 0" stroke="#f6fbf9" stroke-width="2.4" fill="none" stroke-linecap="round"/>')
    # Playa con arena húmeda, espuma y dunas con hierba.
    shore = [(-40, 352), (120, 360), (280, 378), (420, 402), (540, 430), (620, 452)]
    body += '<path d="' + smooth([(x, y - 8) for x, y in shore]) + 'L-40 452Z" fill="#e8d6ae"/>'
    body += '<path d="' + smooth(shore) + 'L-40 452Z" fill="#f3e4c0"/>'
    body += ('<path d="' + smooth([(x, y - 12 + 3 * math.sin(x / 23)) for x, y in shore]) +
             '" fill="none" stroke="#fbfdfb" stroke-width="3" stroke-linecap="round" opacity=".95"/>')
    body += ('<path d="' + smooth([(x + 20, y - 24 + 3 * math.sin(x / 31)) for x, y in shore[:-1]]) +
             '" fill="none" stroke="#eef8f6" stroke-width="2" stroke-dasharray="40 16" opacity=".8"/>')
    dune = [(-40, 404), (60, 392), (170, 404), (260, 430), (330, 452)]
    body += '<path d="' + smooth(dune) + 'L-40 452Z" fill="#e7d3a4"/>'
    body += scatter(rng, dune, -20, 260, 10, 'reed', ['#9bb07f', '#a9b985'], (.6, .9), (2, 10), 16, stroke=True)
    body += ''.join('<circle cx="' + num(rng.uniform(40, 520)) + '" cy="' + num(rng.uniform(410, 446)) + '" r="1.6" fill="#d9c391"/>'
                    for _ in range(18))
    return svg('Costa · Faro sobre el acantilado', defs, body)


WORLDS = {'valle': valle, 'rios': rios, 'canon': canon, 'costa': costa}


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--out', default=str(Path(__file__).resolve().parents[1] / 'assets' / 'img' / 'worlds'))
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    for name, build in WORLDS.items():
        text = build()
        (out / (name + '.svg')).write_text(text, encoding='utf-8')
        print(name + '.svg', len(text.encode('utf-8')), 'bytes')


if __name__ == '__main__':
    main()
