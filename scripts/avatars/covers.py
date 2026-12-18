# Run: python3 covers.py <svg dir>, then NODE_PATH=$(npm root -g) node render-covers.js <svg dir> assets/covers,
# then python3 shrink.py assets/covers
# Illustrated profile covers (Customize profile → Cover art), the same flat style as the avatar illustrations,
# each unlocked by a badge (COVERS in src/lib/profile-style.ts). 600x200, drawn wide so phones can crop the middle.
import os, random, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
W, H = 600, 200


def bg(a, b):
    return (f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="{W}" height="{H}" fill="url(#g)"/>')


def stars(n, seed, c='#fff', ymax=120):
    r = random.Random(seed)
    return ''.join(f'<circle cx="{r.randint(0, W)}" cy="{r.randint(4, ymax)}" r="{r.choice([0.8, 1.1, 1.5])}" fill="{c}" opacity="{r.choice([0.5, 0.8, 1])}"/>' for _ in range(n))


def hills(y, amp, color, seed, step=60):
    r = random.Random(seed)
    pts = ' '.join(f'Q{x + step / 2} {y - r.randint(0, amp)} {x + step} {y - r.randint(0, amp // 2)}' for x in range(0, W, step))
    return f'<path d="M0 {y} {pts} L{W} {H} L0 {H}Z" fill="{color}"/>'


def peaks(base, tops, color, snow=None):
    s = ''
    for x, h, w in tops:
        s += f'<path d="M{x - w} {base} L{x} {base - h} L{x + w} {base}Z" fill="{color}"/>'
        if snow:
            s += f'<path d="M{x} {base - h} L{x + w * 0.28} {base - h * 0.72} L{x + w * 0.1} {base - h * 0.76} L{x} {base - h * 0.68} L{x - w * 0.12} {base - h * 0.75} L{x - w * 0.28} {base - h * 0.72}Z" fill="{snow}"/>'
    return s


def pines(pts, color):
    return ''.join(f'<path d="M{x} {y - h} L{x - h * 0.3} {y} L{x + h * 0.3} {y}Z" fill="{color}"/>' for x, y, h in pts)


C = {}
C['lanterns'] = ('Lantern night', bg('#2b1055', '#d53369') + stars(40, 1) +
  ''.join(f'<path d="M{x} 0 L{x} {y - 14}" stroke="#ffd6a5" stroke-width="1" opacity="0.5"/>'
          f'<ellipse cx="{x}" cy="{y}" rx="{11 * k}" ry="{14 * k}" fill="#ff5d5d"/><ellipse cx="{x}" cy="{y}" rx="{5 * k}" ry="{14 * k}" fill="#ff9e7a" opacity="0.6"/>'
          f'<rect x="{x - 5 * k}" y="{y - 16 * k}" width="{10 * k}" height="{3 * k}" fill="#3d1a1a"/><rect x="{x - 5 * k}" y="{y + 13 * k}" width="{10 * k}" height="{3 * k}" fill="#3d1a1a"/>'
          for x, y, k in [(40, 60, 1), (110, 40, 0.8), (190, 76, 1.1), (270, 48, 0.9), (350, 70, 1.2), (430, 44, 0.8), (500, 66, 1), (570, 50, 0.9)]) +
  '<path d="M0 200 L0 150 L40 150 L40 130 L60 116 L80 130 L80 150 L150 150 L150 120 L200 104 L250 120 L250 150 L330 150 L330 136 L360 122 L390 136 L390 150 L470 150 L470 124 L520 108 L570 124 L570 150 L600 150 L600 200Z" fill="#1a0b2e"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="6" height="8" fill="#ffd166" opacity="0.8"/>' for x, y in [(55, 136), (190, 130), (215, 130), (355, 140), (505, 132), (535, 132)]))
C['northern'] = ('Northern sky', bg('#06142e', '#1b3a4b') + stars(60, 2, ymax=110) +
  '<path d="M-20 90 C80 20 160 120 260 60 S420 30 620 80 L620 110 C460 70 380 110 260 100 S60 70 -20 130Z" fill="#43e0a1" opacity="0.45"/>'
  '<path d="M-20 60 C100 10 200 90 300 40 S480 20 620 50 L620 70 C480 40 400 80 300 70 S100 40 -20 90Z" fill="#8e5cf7" opacity="0.3"/>'
  + peaks(170, [(80, 70, 90), (220, 95, 110), (380, 80, 100), (520, 100, 110)], '#132a3a', '#e8f1f8') +
  hills(190, 20, '#e8f1f8', 3) + pines([(40, 196, 34), (70, 198, 26), (470, 196, 32), (500, 198, 40), (560, 197, 28)], '#0b1d29'))
C['savanna'] = ('Savanna', bg('#ff9a3c', '#ffd56b') +
  '<circle cx="300" cy="140" r="70" fill="#fff1c1" opacity="0.9"/>' + hills(165, 14, '#d48a3a', 4) +
  '<path d="M440 160 L446 110 M446 120 Q420 104 400 108 M446 116 Q476 98 500 106" stroke="#3d2c1e" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="450" cy="100" rx="60" ry="14" fill="#3d2c1e"/>'
  '<path d="M90 160 L92 120 M92 128 Q76 116 62 118" stroke="#3d2c1e" stroke-width="5" fill="none"/><ellipse cx="88" cy="112" rx="40" ry="10" fill="#3d2c1e"/>'
  '<g fill="#3d2c1e"><path d="M200 168 L202 140 L206 140 L206 168Z M224 168 L224 140 L228 140 L230 168Z"/><ellipse cx="216" cy="136" rx="22" ry="10"/><path d="M228 134 L246 92 L252 94 L236 138Z"/><ellipse cx="252" cy="90" rx="9" ry="5"/></g>'
  '<g fill="#3d2c1e"><ellipse cx="330" cy="150" rx="26" ry="16"/><rect x="312" y="156" width="7" height="16"/><rect x="340" y="156" width="7" height="16"/><path d="M308 142 Q296 150 300 170 L306 170 Q304 154 314 150Z"/></g>'
  + hills(190, 8, '#b8702b', 5))
C['rooftops'] = ('Old town', bg('#a8c0ff', '#f0d9ff') +
  '<ellipse cx="120" cy="40" rx="50" ry="12" fill="#fff" opacity="0.8"/><ellipse cx="460" cy="30" rx="40" ry="10" fill="#fff" opacity="0.8"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{200 - y}" fill="{c}"/><path d="M{x - 4} {y} L{x + w / 2} {y - 22} L{x + w + 4} {y}Z" fill="#c8553d"/>'
            + ''.join(f'<rect x="{x + 6 + i * 16}" y="{y + 14 + j * 22}" width="8" height="12" fill="#5c4d7d" opacity="0.5"/>' for i in range(int((w - 6) // 16)) for j in range(3))
            for x, y, w, c in [(0, 110, 60, '#f2cc8f'), (60, 90, 50, '#e9a178'), (110, 120, 70, '#f4e3c3'), (180, 100, 44, '#e07a5f'), (224, 84, 56, '#f2cc8f'), (330, 104, 60, '#f4e3c3'), (390, 92, 48, '#e9a178'), (438, 116, 70, '#f2cc8f'), (508, 96, 50, '#e07a5f'), (558, 110, 42, '#f4e3c3')]) +
  '<rect x="282" y="40" width="44" height="160" fill="#d4a373"/><path d="M276 40 L304 0 L332 40Z" fill="#7b2d26"/><circle cx="304" cy="66" r="12" fill="#fff8e1" stroke="#7b2d26" stroke-width="3"/>')
C['lagoon'] = ('Island lagoon', bg('#4cc9f0', '#caf0f8') +
  '<circle cx="500" cy="50" r="26" fill="#fff3b0"/><ellipse cx="120" cy="40" rx="46" ry="11" fill="#fff" opacity="0.9"/>'
  '<rect y="110" width="600" height="90" fill="#00b4d8"/><path d="M0 130 Q300 116 600 130 L600 200 L0 200Z" fill="#48cae4"/>'
  '<ellipse cx="200" cy="126" rx="120" ry="16" fill="#f4d58d"/><ellipse cx="200" cy="130" rx="140" ry="20" fill="#90e0ef" opacity="0.5"/>'
  '<path d="M190 120 Q186 80 170 56" stroke="#6b4a2b" stroke-width="6" fill="none"/><path d="M230 122 Q240 90 256 70" stroke="#6b4a2b" stroke-width="6" fill="none"/>'
  + ''.join(f'<path d="M{x} {y} Q{x + dx} {y - 16} {x + dx * 2} {y + 4} Q{x + dx} {y - 6} {x} {y}Z" fill="#2e7d4f"/>' for x, y, dx in [(170, 56, 22), (170, 56, -22), (170, 56, 10), (256, 70, 22), (256, 70, -22), (256, 70, -8)]) +
  '<g transform="translate(420 150)"><path d="M-40 0 Q0 14 40 0 L36 8 Q0 20 -36 8Z" fill="#e07a5f"/><path d="M0 -2 L0 -50 L30 -8Z" fill="#fff"/></g>'
  + ''.join(f'<path d="M{x} {y} q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" opacity="0.7"/>' for x, y in [(60, 160), (330, 176), (520, 168), (260, 190)]))
C['alpine'] = ('Alpine lake', bg('#89c2d9', '#e0f2fe') +
  peaks(130, [(60, 80, 90), (200, 110, 120), (360, 90, 110), (520, 115, 120)], '#5b7fa3', '#fff') +
  hills(132, 10, '#4c9a5b', 6) + '<rect y="132" width="600" height="68" fill="#3a86c8"/>'
  '<g opacity="0.35" transform="translate(0 264) scale(1 -1)">' + peaks(132, [(200, 60, 120), (520, 64, 120)], '#5b7fa3') + '</g>'
  + pines([(30, 140, 40), (56, 140, 30), (560, 140, 42), (586, 140, 30)], '#1b4332') +
  '<g transform="translate(300 168)"><path d="M-30 0 Q0 10 30 0 Q26 6 0 8 Q-26 6 -30 0Z" fill="#d1603d"/><circle cx="2" cy="-8" r="5" fill="#f2c9a0"/></g>'
  + ''.join(f'<path d="M{x} {y} l20 0" stroke="#fff" stroke-width="2" opacity="0.5"/>' for x, y in [(80, 150), (420, 156), (200, 180), (500, 186)]))
C['dunes'] = ('Desert dunes', bg('#ff7e5f', '#feb47b') + '<circle cx="440" cy="80" r="40" fill="#fff3c4" opacity="0.9"/>' +
  '<path d="M0 130 Q150 80 300 130 T600 120 L600 200 L0 200Z" fill="#e9a35a"/><path d="M0 160 Q120 120 260 160 T600 150 L600 200 L0 200Z" fill="#d4793a"/>'
  '<path d="M0 185 Q200 160 400 186 T600 180 L600 200 L0 200Z" fill="#b85f27"/>'
  + ''.join(f'<g transform="translate({x} {y}) scale({k})"><path d="M0 0 Q2 -14 14 -14 Q20 -28 28 -14 Q34 -12 36 -6 L44 -22 Q46 -28 52 -28 L58 -25 L56 -21 L50 -21 L42 0 Q40 6 34 8 L35 26 L31 26 L29 9 L13 9 L11 26 L7 26 L8 8 Q-2 6 0 0Z" fill="#3d2c1e"/></g>'
            for x, y, k in [(120, 118, 0.8), (170, 122, 0.75), (220, 126, 0.7)]))
C['jungle'] = ('Rainforest', bg('#2d6a4f', '#95d5b2') +
  '<path d="M260 0 L340 0 L380 200 L220 200Z" fill="#fff" opacity="0.08"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r, c in [(20, 40, 50, '#1b4332'), (90, 20, 44, '#2d6a4f'), (520, 30, 54, '#1b4332'), (590, 70, 46, '#2d6a4f'), (460, 10, 36, '#40916c')]) +
  '<path d="M300 0 Q290 60 304 120 Q312 160 296 200" stroke="#7fd3f5" stroke-width="26" fill="none"/>'
  '<path d="M300 0 Q290 60 304 120 Q312 160 296 200" stroke="#fff" stroke-width="6" fill="none" opacity="0.5" stroke-dasharray="10 12"/>'
  + ''.join(f'<path d="M{x} 200 Q{x + d} {y + 40} {x + d * 2} {y}" stroke="#1b4332" stroke-width="6" fill="none"/>' for x, y, d in [(100, 90, 20), (180, 110, -16), (420, 100, 18), (500, 120, -12)])
  + ''.join(f'<path d="M{x} {y} q{w} -24 {w * 2} 0 q-{w} 12 -{w * 2} 0Z" fill="{c}"/>' for x, y, w, c in [(0, 150, 40, '#40916c'), (120, 170, 34, '#52b788'), (380, 160, 40, '#40916c'), (480, 176, 46, '#52b788'), (200, 80, 26, '#74c69d'), (360, 60, 30, '#74c69d')]) +
  '<g transform="translate(150 70)"><ellipse cx="0" cy="0" rx="10" ry="16" fill="#1d1d24"/><ellipse cx="2" cy="-8" rx="6" ry="7" fill="#fff3c4"/><path d="M5 -12 Q24 -16 30 -8 Q24 -2 6 -4Z" fill="#ff9f1c"/></g>')
C['skyline'] = ('City lights', bg('#0f0c29', '#302b63') + stars(50, 7, ymax=90) +
  '<circle cx="520" cy="44" r="16" fill="#fff3c4"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{200 - y}" fill="{c}"/>' + ''.join(f'<rect x="{x + 4 + i * 9}" y="{y + 8 + j * 12}" width="4" height="6" fill="#ffd166" opacity="{0.9 if (i + j + x) % 3 else 0.25}"/>' for i in range(int((w - 4) // 9)) for j in range(int((190 - y) // 12)))
            for x, y, w, c in [(0, 120, 40, '#1f1b4a'), (40, 80, 36, '#2a245e'), (76, 104, 50, '#1f1b4a'), (126, 60, 30, '#2a245e'), (156, 96, 44, '#1f1b4a'), (200, 40, 34, '#2a245e'), (234, 110, 40, '#1f1b4a'), (274, 74, 48, '#2a245e'), (322, 100, 36, '#1f1b4a'), (358, 50, 40, '#2a245e'), (398, 92, 50, '#1f1b4a'), (448, 66, 34, '#2a245e'), (482, 112, 44, '#1f1b4a'), (526, 84, 40, '#2a245e'), (566, 104, 34, '#1f1b4a')]) +
  '<path d="M215 40 L217 10 L219 40" stroke="#e5484d" stroke-width="2"/><circle cx="217" cy="10" r="2.5" fill="#e5484d"/>')
C['sailing'] = ('Open sea', bg('#ffafbd', '#ffc3a0') + '<circle cx="150" cy="110" r="44" fill="#fff3c4" opacity="0.9"/>' +
  '<rect y="120" width="600" height="80" fill="#3d7ea6"/><path d="M0 120 L600 120" stroke="#fff3c4" stroke-width="2" opacity="0.6"/>'
  + ''.join(f'<path d="M{x} {y} q15 -6 30 0 t30 0" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>' for x, y in [(30, 140), (200, 150), (420, 136), (500, 170), (100, 182), (320, 186)]) +
  '<g transform="translate(400 120)"><path d="M-60 0 L60 0 L46 22 L-46 22Z" fill="#1d3557"/><path d="M-2 -4 L-2 -110 L54 -6Z" fill="#fff"/><path d="M-8 -4 L-8 -90 L-52 -6Z" fill="#f1faee"/><path d="M-2 -110 L-2 -124 L14 -118Z" fill="#e63946"/></g>'
  '<ellipse cx="80" cy="40" rx="40" ry="9" fill="#fff" opacity="0.8"/><path d="M250 50 q5 -5 10 0 q5 -5 10 0 M280 40 q4 -4 8 0 q4 -4 8 0" stroke="#5c4d7d" stroke-width="2" fill="none"/>')
C['blossom'] = ('Cherry blossom', bg('#ffe5ec', '#fff7f9') + '<circle cx="470" cy="60" r="34" fill="#ff8fab" opacity="0.4"/>' +
  hills(170, 16, '#b7e4c7', 8) + peaks(170, [(470, 110, 130)], '#a3b3d1', '#fff') +
  '<path d="M60 200 Q70 140 120 100 Q150 80 200 76 M120 100 Q110 70 80 56 M160 84 Q190 50 240 48" stroke="#5c3d2e" stroke-width="9" fill="none" stroke-linecap="round"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r, c in [(80, 50, 26, '#ffb3c6'), (120, 30, 30, '#ff8fab'), (180, 40, 28, '#ffb3c6'), (240, 44, 30, '#ff8fab'), (210, 76, 24, '#ffc2d1'), (60, 80, 22, '#ffc2d1'), (150, 64, 22, '#fb6f92')]) +
  ''.join(f'<ellipse cx="{x}" cy="{y}" rx="3.5" ry="2" fill="#ff8fab" transform="rotate({x % 60} {x} {y})"/>' for x, y in [(300, 120), (340, 90), (380, 150), (280, 170), (420, 130), (330, 180), (260, 140)]))
C['worldmap'] = ('World map', bg('#f3e3c3', '#e9d6a8') +
  ''.join(f'<path d="M{x} 0 L{x} 200" stroke="#c49a4a" stroke-width="0.8" opacity="0.5"/>' for x in range(0, 600, 50)) +
  ''.join(f'<path d="M0 {y} L600 {y}" stroke="#c49a4a" stroke-width="0.8" opacity="0.5"/>' for y in range(0, 200, 40)) +
  '<path d="M60 40 Q100 20 150 40 Q170 70 140 90 Q120 120 130 150 Q110 160 100 120 Q70 100 60 70Z M250 40 Q290 26 320 40 Q330 60 300 70 Q290 100 300 140 Q280 160 270 120 Q250 90 260 70Z M360 30 Q440 14 520 40 Q540 70 500 90 Q470 100 440 90 Q400 80 380 60Z M470 130 Q510 120 530 140 Q520 160 490 158 Q470 150 470 130Z" fill="#a7c957" stroke="#6a8f3a" stroke-width="1.5"/>'
  '<path d="M120 80 Q260 10 420 60 Q470 100 500 140" stroke="#e5484d" stroke-width="2.5" stroke-dasharray="6 6" fill="none"/>'
  '<g transform="translate(300 32) rotate(15)"><path d="M-14 0 L14 0 M0 -3 L-6 -10 M0 3 L-6 10" stroke="#1d3557" stroke-width="3" stroke-linecap="round"/></g>'
  '<circle cx="540" cy="160" r="26" fill="none" stroke="#7a5c22" stroke-width="2"/><path d="M540 136 L545 160 L540 184 L535 160Z" fill="#7a5c22"/>')

if __name__ == '__main__':
    for k, (label, body) in C.items():
        open(f'{OUT}/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{body}</svg>')
    print(len(C), 'covers')
