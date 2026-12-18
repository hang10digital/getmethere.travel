# Run: python3 skins.py <svg dir>, then NODE_PATH=$(npm root -g) node render.js <svg dir> assets/avatars/skins
# then python3 shrink.py assets/avatars/skins, then python3 skins.py --ts > src/lib/skin-files.ts
#
# Traveller skins: our own flat cartoon travellers that unlock with badges and ranks (src/lib/avatars.ts SKINS).
# Each is a head-and-shoulders character on a gradient, with a hat or kit that says what unlocked it.
#
# Every traveller comes in two looks (m: short hair, sometimes a beard; f: longer hair, lashes, earrings) and six
# skin tones, so each skin is written once as parts and drawn 12 times: <name>-<look><tone>.svg. The look and
# tone a traveller was first drawn in is its default (the plain `lib:skin-<name>` id).
import os, sys

INK = '#2b2b33'

T = {  # skin tones, light to deep
    1: '#f6d3b8', 2: '#eebd94', 3: '#d49a6a', 4: '#a86b43', 5: '#7a4a2c', 6: '#53311d',
}


def bg(a, b, extra=''):
    return (f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>' + extra)


def body(color, collar=None, extra=''):
    s = f'<path d="M30 205 Q32 150 100 144 Q168 150 170 205Z" fill="{color}"/>'
    s += '<rect x="88" y="122" width="24" height="26" rx="8" fill="SKIN"/>'
    if collar:
        s += f'<path d="M80 146 L100 168 L120 146 L112 143 L100 156 L88 143Z" fill="{collar}"/>'
    return s + extra


CURLS_TOP = [(70, 78), (82, 66), (100, 61), (118, 66), (130, 78), (66, 92), (134, 92)]
CURLS_SIDE = [(60, 106), (58, 122), (62, 138), (140, 106), (142, 122), (138, 138)]


def hair_back(hair, style):
    """Hair that sits behind the head (drawn before the face)."""
    if not hair:
        return ''
    if style == 'long':
        return f'<path d="M62 96 Q60 56 100 54 Q140 56 138 96 L142 150 Q120 140 118 120 L82 120 Q80 140 58 150Z" fill="{hair}"/>'
    if style == 'bob':
        return f'<path d="M62 96 Q60 56 100 54 Q140 56 138 96 L142 128 Q130 132 122 118 L78 118 Q70 132 58 128Z" fill="{hair}"/>'
    if style == 'curlylong':
        return ''.join(f'<circle cx="{x}" cy="{y}" r="12" fill="{hair}"/>' for x, y in CURLS_SIDE)
    if style == 'ponytail':
        return f'<path d="M128 64 Q162 70 160 118 Q156 132 148 138 Q152 110 134 88Z" fill="{hair}"/>'
    if style == 'bun':
        return f'<circle cx="100" cy="52" r="15" fill="{hair}"/>'
    if style == 'afro':
        return f'<circle cx="100" cy="82" r="50" fill="{hair}"/>'
    return ''


def hair_top(hair, style):
    """The fringe over the forehead (drawn after the face circle)."""
    if not hair:
        return ''
    if style in ('short', 'long', 'bob', 'ponytail', 'bun'):
        return f'<path d="M64 92 Q62 58 100 57 Q138 58 136 92 Q122 74 100 76 Q76 74 64 92Z" fill="{hair}"/>'
    if style == 'buzz':
        return f'<path d="M65 88 Q64 60 100 59 Q136 60 135 88 Q120 72 100 73 Q80 72 65 88Z" fill="{hair}" opacity="0.85"/>'
    if style in ('curly', 'curlylong'):
        return ''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="{hair}"/>' for x, y in CURLS_TOP)
    if style == 'afro':
        return f'<path d="M64 90 Q62 60 100 58 Q138 60 136 90 Q122 72 100 74 Q78 72 64 90Z" fill="{hair}"/>'
    return ''


def head(hair, style):
    s = hair_back(hair, style)
    s += '<ellipse cx="63" cy="100" rx="7" ry="9" fill="SKIN"/><ellipse cx="137" cy="100" rx="7" ry="9" fill="SKIN"/>'
    s += '<circle cx="100" cy="96" r="37" fill="SKIN"/>'
    return s + hair_top(hair, style)


def face(look, eyes=True, smile=True):
    s = ''
    if eyes:
        s += f'<circle cx="87" cy="98" r="4" fill="{INK}"/><circle cx="113" cy="98" r="4" fill="{INK}"/>'
        s += '<circle cx="88.4" cy="96.6" r="1.3" fill="#fff"/><circle cx="114.4" cy="96.6" r="1.3" fill="#fff"/>'
        if look == 'f':
            s += (f'<path d="M83.5 95.5 L79.5 92.5 M84 94 L81.5 90.5 M116.5 95.5 L120.5 92.5 M116 94 L118.5 90.5" '
                  f'stroke="{INK}" stroke-width="1.8" stroke-linecap="round"/>')
    s += '<circle cx="78" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/><circle cx="122" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/>'
    if smile:
        s += f'<path d="M90 113 Q100 122 110 113" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    if look == 'f':
        s += '<circle cx="63" cy="111" r="3" fill="#f2c14e"/><circle cx="137" cy="111" r="3" fill="#f2c14e"/>'
    return s


def beard(kind, color):
    if kind == 'full':
        return f'<path d="M70 104 Q70 134 100 136 Q130 134 130 104 Q126 122 112 120 Q100 128 88 120 Q74 122 70 104Z" fill="{color}"/>'
    if kind == 'stache':
        return f'<path d="M80 117 Q90 110 100 115 Q110 110 120 117 Q110 121 100 118 Q90 121 80 117Z" fill="{color}"/>'
    if kind == 'stubble':
        return f'<path d="M68 104 Q70 134 100 136 Q130 134 132 104 Q128 126 100 128 Q72 126 68 104Z" fill="{color}" opacity="0.3"/>'
    if kind == 'captain':
        return f'<path d="M76 116 Q100 134 124 116 Q124 128 100 132 Q76 128 76 116Z" fill="{color}"/>'
    return ''


def shades(color=INK, lens='#3d4b5c', y=96):
    return (f'<rect x="73" y="{y-8}" width="24" height="15" rx="7" fill="{lens}" stroke="{color}" stroke-width="2.5"/>'
            f'<rect x="103" y="{y-8}" width="24" height="15" rx="7" fill="{lens}" stroke="{color}" stroke-width="2.5"/>'
            f'<path d="M97 {y-2} L103 {y-2}" stroke="{color}" stroke-width="2.5"/>'
            f'<path d="M77 {y-4} L83 {y-4}" stroke="#fff" stroke-width="2" opacity="0.6" stroke-linecap="round"/>'
            f'<path d="M107 {y-4} L113 {y-4}" stroke="#fff" stroke-width="2" opacity="0.6" stroke-linecap="round"/>')


def heart(cx, cy, fill):
    return (f'<path d="M{cx} {cy+9} L{cx-11} {cy-1} Q{cx-13} {cy-10} {cx-6} {cy-11} Q{cx-1} {cy-11} {cx} {cy-5} '
            f'Q{cx+1} {cy-11} {cx+6} {cy-11} Q{cx+13} {cy-10} {cx+11} {cy-1}Z" fill="{fill}" stroke="{INK}" stroke-width="2"/>')


def beanie(color, band, pom=None):
    s = (f'<path d="M62 84 Q60 44 100 44 Q140 44 138 84Z" fill="{color}"/>'
         f'<rect x="60" y="76" width="80" height="13" rx="6" fill="{band}"/>')
    if pom:
        s += f'<circle cx="100" cy="42" r="11" fill="{pom}"/>'
    return s


def stars(pts, c='#fff'):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r in pts)


S = {}


def add(name, label, look, tone, bgs, bod, hair, m='short', f='long', top='', back='', eyes=True,
        bm=None, bf=None, hair_f=None, beard_color=None, top_m='', top_f=''):
    S[name] = dict(label=label, look=look, tone=tone, bg=bgs, body=bod, hair=hair, m=m, f=f, top=top, back=back,
                   eyes=eyes, bm=bm, hair_f=hair_f or hair, beard_color=beard_color or hair, top_m=top_m, top_f=top_f)


def draw(sp, look, tone):
    hair = sp['hair'] if look == 'm' else sp['hair_f']
    style = sp[look]
    s = sp['bg'] + sp['body'] + sp['back'] + head(hair, style) + face(look, sp['eyes'])
    if look == 'm' and sp['bm']:
        s += beard(sp['bm'], sp['beard_color'])
    s += sp['top'] + sp['top_' + look]
    return s.replace('SKIN', T[tone])


# ---------------------------------------------------------------- free to start
add('backpacker', 'Backpacker', 'm', 2, bg('#9be7c4', '#3fb68e', '<circle cx="160" cy="40" r="14" fill="#fff3b0"/>'),
    body('#f28c38', extra='<path d="M58 160 L72 205 M142 160 L128 205" stroke="#5b3b22" stroke-width="10" stroke-linecap="round"/>'),
    '#5a3825', f='ponytail',
    top='<path d="M62 84 Q64 52 100 52 Q136 52 138 84Z" fill="#2f6fd6"/><path d="M62 84 Q40 86 34 94 Q60 92 72 86Z" fill="#2257ad"/>'
        '<circle cx="100" cy="52" r="4" fill="#2257ad"/>')

add('daytripper', 'Day tripper', 'f', 4, bg('#ffe29a', '#ffb36b'), body('#4fb0c6', collar='#ffffff'), '#2b1d14',
    top='<ellipse cx="100" cy="72" rx="66" ry="14" fill="#f3d27a"/><path d="M70 72 Q72 40 100 40 Q128 40 130 72Z" fill="#f3d27a"/>'
        '<path d="M70 66 Q100 74 130 66 L130 72 Q100 80 70 72Z" fill="#e5484d"/>')

add('citywalker', 'City walker', 'm', 3, bg('#c9d6ff', '#8ea2e8',
    '<rect x="14" y="90" width="22" height="80" fill="#fff" opacity="0.35"/><rect x="40" y="70" width="18" height="100" fill="#fff" opacity="0.3"/>'
    '<rect x="150" y="80" width="26" height="90" fill="#fff" opacity="0.35"/>'),
    body('#2d3142', extra='<path d="M60 150 Q100 175 140 150 L140 160 Q100 185 60 160Z" fill="#e5484d"/>'), '#1d1d24',
    top='<path d="M62 86 Q60 46 100 46 Q140 46 138 86Z" fill="#ffb703"/><rect x="60" y="78" width="80" height="12" rx="6" fill="#fb8500"/>'
        '<circle cx="100" cy="44" r="8" fill="#fb8500"/>')

# ---------------------------------------------------------------- unlocked by badges (first set)
add('pilot', 'Pilot', 'm', 3, bg('#8fd3fe', '#4a90e2',
    '<ellipse cx="40" cy="160" rx="34" ry="11" fill="#fff" opacity="0.85"/><ellipse cx="165" cy="45" rx="24" ry="8" fill="#fff" opacity="0.85"/>'),
    body('#ffffff', collar='#1f2f4d', extra='<path d="M60 160 L80 160 M120 160 L140 160" stroke="#f2c14e" stroke-width="5"/>'
         '<path d="M98 160 L102 160 L101 200 L99 200Z" fill="#1f2f4d"/>'),
    '#3b2a20', f='bob',
    top=shades('#c9a54a', '#2b3a4f') +
    '<path d="M60 78 Q62 46 100 44 Q138 46 140 78Z" fill="#1f2f4d"/><rect x="58" y="72" width="84" height="10" rx="4" fill="#111a2e"/>'
    '<path d="M58 80 Q100 92 142 80 L140 86 Q100 98 60 86Z" fill="#111a2e"/>'
    '<path d="M84 60 L100 66 L116 60 L100 58Z" fill="#f2c14e"/><circle cx="100" cy="61" r="4" fill="#f2c14e"/>')

add('explorer', 'Explorer', 'm', 1, bg('#b7e4a8', '#6aa84f',
    '<path d="M0 160 Q40 140 80 160 T160 155 T220 160 L200 200 L0 200Z" fill="#4c8a3a" opacity="0.5"/>'),
    body('#c8a165', collar='#9c7a45', extra='<path d="M72 146 Q100 170 128 146 L126 156 Q100 180 74 156Z" fill="#e5484d"/>'),
    '#c97b3a',
    top='<ellipse cx="100" cy="76" rx="56" ry="11" fill="#e9d6a8"/><path d="M64 76 Q62 38 100 36 Q138 38 136 76Z" fill="#e9d6a8"/>'
        '<path d="M64 70 Q100 78 136 70 L136 76 Q100 84 64 76Z" fill="#8a6b3c"/>')

add('captain', 'Captain', 'm', 2, bg('#7fc8f8', '#2a6fdb',
    '<path d="M0 170 Q25 162 50 170 T100 170 T150 170 T200 170 L200 200 L0 200Z" fill="#fff" opacity="0.25"/>'),
    body('#ffffff', extra=''.join(f'<path d="M{x0} {y} L{x1} {y}" stroke="#1d4e9e" stroke-width="5"/>' for x0, x1, y in
         [(40, 160, 168), (34, 166, 180), (31, 169, 192)])),
    '#e8e4dc', f='bob', bm='captain',
    top='<path d="M60 74 Q58 46 100 44 Q142 46 140 74Z" fill="#ffffff" stroke="#d9dee6" stroke-width="2"/>'
        '<rect x="62" y="70" width="76" height="12" rx="4" fill="#1d2a44"/><path d="M64 80 Q100 92 136 80 L134 86 Q100 96 66 86Z" fill="#111a2e"/>'
        '<path d="M100 52 L100 66 M94 56 L106 56 M93 62 Q100 70 107 62" stroke="#f2c14e" stroke-width="2.5" fill="none" stroke-linecap="round"/>')

add('railrider', 'Rail rider', 'm', 5, bg('#ffd1a1', '#e8704a',
    '<path d="M0 180 L200 180 M0 190 L200 190" stroke="#7a3b26" stroke-width="3" opacity="0.4"/>'),
    body('#7a1f2b', collar='#f2c14e', extra='<circle cx="86" cy="178" r="3" fill="#f2c14e"/><circle cx="114" cy="178" r="3" fill="#f2c14e"/>'),
    '#2b1d14', m='curly', f='curlylong',
    top='<path d="M62 78 L66 50 Q100 40 134 50 L138 78Z" fill="#7a1f2b"/><rect x="60" y="72" width="80" height="10" rx="3" fill="#4f121b"/>'
        '<path d="M62 80 Q100 92 138 80 L136 86 Q100 96 64 86Z" fill="#2b2b33"/><rect x="88" y="56" width="24" height="10" rx="2" fill="#f2c14e"/>')

add('roadtripper', 'Road tripper', 'f', 2, bg('#ffb199', '#ff6a88',
    '<path d="M100 200 L90 120 L110 120Z" fill="#fff" opacity="0.25"/><circle cx="100" cy="70" r="50" fill="#ffd166" opacity="0.45"/>'),
    body('#3a86ff', extra='<path d="M100 150 L100 205" stroke="#2a64c4" stroke-width="3"/><circle cx="100" cy="166" r="2.5" fill="#fff"/><circle cx="100" cy="182" r="2.5" fill="#fff"/>'),
    '#8b5a2b', bm='stubble',
    top=shades('#e5484d', '#2b2b33') +
    '<path d="M62 74 Q100 50 138 74 L138 82 Q100 62 62 82Z" fill="#e5484d"/><path d="M136 78 L156 70 L150 86Z" fill="#e5484d"/>'
    '<circle cx="78" cy="70" r="2" fill="#fff"/><circle cx="96" cy="64" r="2" fill="#fff"/><circle cx="116" cy="65" r="2" fill="#fff"/>')

add('surfer', 'Surfer', 'f', 1, bg('#7ee8fa', '#1fa2c4',
    '<path d="M0 150 Q30 135 60 150 T120 150 T180 150 T240 150 L240 200 L0 200Z" fill="#fff" opacity="0.3"/>'
    '<circle cx="165" cy="40" r="18" fill="#fff3b0"/>'),
    body('#ff7a59', extra='<path d="M60 150 Q100 168 140 150" stroke="#ffd166" stroke-width="9" stroke-dasharray="2 9" fill="none" stroke-linecap="round"/>'),
    '#f4c96a', m='curly', top=shades('#ffffff', '#ff7a59', 70))

add('mountaineer', 'Mountaineer', 'm', 3, bg('#d7ecff', '#8fb8de',
    '<path d="M-10 190 L60 90 L130 190Z" fill="#fff" opacity="0.7"/><path d="M80 200 L150 100 L220 200Z" fill="#fff" opacity="0.5"/>'),
    body('#e5484d', extra='<path d="M100 146 L100 205" stroke="#b3262b" stroke-width="4"/><path d="M68 150 Q100 140 132 150 L132 162 Q100 152 68 162Z" fill="#2d3142"/>'),
    '#4a2f1f', f='long', bm='full',
    top='<path d="M62 82 Q60 44 100 42 Q140 44 138 82Z" fill="#2a9d8f"/>'
    + ''.join(f'<path d="M{x} 50 L{x} 80" stroke="#21867a" stroke-width="4"/>' for x in (76, 88, 100, 112, 124)) +
    '<rect x="60" y="76" width="80" height="12" rx="6" fill="#f4a261"/><circle cx="100" cy="38" r="10" fill="#f4a261"/>'
    '<rect x="74" y="62" width="52" height="16" rx="8" fill="#ffb703" stroke="#2b2b33" stroke-width="2.5"/>'
    '<path d="M82 66 L92 66" stroke="#fff" stroke-width="2" opacity="0.8" stroke-linecap="round"/>')

add('diver', 'Diver', 'm', 4, bg('#48cae4', '#0077b6',
    '<circle cx="40" cy="60" r="6" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/><circle cx="50" cy="40" r="4" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>'
    '<circle cx="160" cy="150" r="5" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>'
    '<path d="M150 70 q10 -8 20 0 q-10 8 -20 0Z M170 70 l8 -6 l0 12Z" fill="#ffb703"/>'),
    body('#1d2a44', extra='<path d="M56 160 Q100 150 144 160" stroke="#ffb703" stroke-width="5" fill="none"/>'),
    '#2b1d14', eyes=False,
    top='<rect x="70" y="84" width="60" height="28" rx="12" fill="#bde7f5" stroke="#ffb703" stroke-width="5"/>'
        f'<circle cx="87" cy="98" r="4" fill="{INK}"/><circle cx="113" cy="98" r="4" fill="{INK}"/>'
        '<path d="M64 96 L58 70 L64 64" stroke="#ff7a59" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        '<rect x="54" y="52" width="12" height="16" rx="4" fill="#ff7a59"/>',
    top_f=f'<path d="M83 94 L79.5 91 M117 94 L120.5 91" stroke="{INK}" stroke-width="1.8" stroke-linecap="round"/>')

add('foodie', 'Foodie', 'm', 1, bg('#ffe8d6', '#ffb4a2',
    '<circle cx="35" cy="45" r="12" fill="#e5484d" opacity="0.5"/><circle cx="168" cy="150" r="10" fill="#ffd166" opacity="0.7"/>'),
    body('#ffffff', extra='<circle cx="88" cy="170" r="3" fill="#2b2b33"/><circle cx="112" cy="170" r="3" fill="#2b2b33"/>'
         '<path d="M70 146 L84 160 L100 150 L116 160 L130 146" stroke="#e5484d" stroke-width="6" fill="none" stroke-linejoin="round"/>'),
    '#3b2a20', f='ponytail', bm='stache',
    top='<rect x="66" y="58" width="68" height="22" rx="4" fill="#ffffff" stroke="#e6e6e6" stroke-width="2"/>'
        '<circle cx="74" cy="44" r="16" fill="#fff"/><circle cx="100" cy="34" r="20" fill="#fff"/><circle cx="126" cy="44" r="16" fill="#fff"/>')

add('camper', 'Camper', 'm', 3, bg('#2d4059', '#1b2838',
    '<circle cx="150" cy="40" r="14" fill="#fff8d6"/><circle cx="160" cy="34" r="12" fill="#2a3a52"/>'
    + stars([(30, 30, 1.6), (60, 20, 1.6), (100, 15, 1.6), (40, 60, 1.6), (175, 80, 1.6), (120, 40, 1.6)])
    + '<path d="M0 200 L20 150 L40 200Z M160 200 L180 140 L200 200Z" fill="#1f5c3d"/>'),
    body('#6a994e', collar='#386641', extra='<rect x="60" y="164" width="20" height="14" rx="3" fill="#386641"/><rect x="120" y="164" width="20" height="14" rx="3" fill="#386641"/>'),
    '#6b3e1f', bm='stubble',
    top='<ellipse cx="100" cy="74" rx="58" ry="10" fill="#bc8a5f"/><path d="M68 74 L76 42 Q100 34 124 42 L132 74Z" fill="#bc8a5f"/>'
        '<path d="M100 38 L92 60 L100 54 L108 60Z" fill="#9c6b44"/><rect x="68" y="66" width="64" height="7" fill="#6b4226"/>')

add('photographer', 'Photographer', 'f', 1, bg('#e0c3fc', '#8ec5fc'),
    body('#2d3142', extra='<path d="M56 150 Q100 200 144 150" stroke="#e5484d" stroke-width="5" fill="none"/>'
         '<rect x="80" y="160" width="40" height="28" rx="6" fill="#1b1f2b"/><circle cx="100" cy="174" r="10" fill="#4f5d75"/>'
         '<circle cx="100" cy="174" r="5" fill="#3d7ea6"/><rect x="84" y="156" width="12" height="6" rx="2" fill="#1b1f2b"/>'),
    '#c2552d',
    top='<path d="M58 76 Q64 46 104 48 Q144 52 140 76 Q100 66 58 76Z" fill="#e5484d"/><circle cx="104" cy="46" r="4" fill="#e5484d"/>')

add('globetrotter', 'Globetrotter', 'm', 4, bg('#ffd89b', '#19547b',
    '<circle cx="155" cy="50" r="22" fill="none" stroke="#fff" stroke-width="2" opacity="0.5"/>'
    '<path d="M133 50 L177 50 M155 28 Q143 50 155 72 Q167 50 155 28" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>'),
    body('#8d6e63', collar='#ffffff', extra='<path d="M96 156 L104 156 L106 200 L94 200Z" fill="#c0392b"/>'),
    '#2b1d14', f='long',
    top='<ellipse cx="100" cy="76" rx="54" ry="10" fill="#5d4037"/><path d="M68 76 L72 46 Q100 36 128 46 L132 76Z" fill="#5d4037"/>'
        '<path d="M72 46 Q100 56 128 46" stroke="#4e342e" stroke-width="4" fill="none"/>'
        '<rect x="69" y="64" width="62" height="8" fill="#2b2b33"/>')

# ---------------------------------------------------------------- unlocked by badges (new set)
add('skier', 'Skier', 'f', 2, bg('#e3f4ff', '#9cc9ee',
    '<path d="M0 170 L200 118 L200 200 L0 200Z" fill="#fff"/>'
    + stars([(30, 40, 3), (60, 70, 2.5), (160, 30, 3), (176, 80, 2.5), (130, 50, 2)])),
    body('#e63946', extra='<path d="M84 144 L84 158 Q100 164 116 158 L116 144Z" fill="#1d3557"/><path d="M100 160 L100 205" stroke="#b3262b" stroke-width="3"/>'),
    '#6b4226', bm='stubble',
    top=beanie('#457b9d', '#f1faee', '#f1faee') +
    '<path d="M62 70 L138 70" stroke="#1d3557" stroke-width="6"/>'
    '<rect x="70" y="58" width="60" height="22" rx="11" fill="#ffb703" stroke="#2b2b33" stroke-width="3"/>'
    '<rect x="75" y="62" width="50" height="14" rx="7" fill="#f77f00"/><path d="M80 66 L92 66" stroke="#fff" stroke-width="2.5" opacity="0.8" stroke-linecap="round"/>')

add('hiker', 'Hiker', 'm', 3, bg('#d8f3dc', '#52b788',
    '<path d="M-10 170 L50 100 L110 170Z M90 175 L150 95 L215 175Z" fill="#40916c" opacity="0.55"/>'),
    body('#457b9d', extra='<path d="M64 152 L74 205 M136 152 L126 205" stroke="#8b5e34" stroke-width="10" stroke-linecap="round"/>'
         '<path d="M70 176 L130 176" stroke="#8b5e34" stroke-width="5"/><rect x="94" y="171" width="12" height="10" rx="2" fill="#2b2b33"/>'),
    '#3b2a20', f='ponytail', bm='full',
    top='<path d="M54 84 Q100 70 146 84 L140 92 Q100 80 60 92Z" fill="#bc8a5f"/>'
        '<path d="M66 82 Q66 48 100 48 Q134 48 134 82Z" fill="#d4a373"/><path d="M66 74 Q100 80 134 74 L134 82 Q100 88 66 82Z" fill="#6b4226"/>')

add('cruiser', 'Cruiser', 'f', 3, bg('#bdf3ff', '#2c7da0',
    '<path d="M138 132 L196 132 L188 148 L146 148Z" fill="#fff"/><rect x="148" y="120" width="38" height="12" rx="2" fill="#fff"/>'
    '<rect x="170" y="108" width="9" height="12" fill="#e63946"/>'
    + ''.join(f'<circle cx="{x}" cy="126" r="1.8" fill="#2c7da0"/>' for x in range(154, 184, 7))),
    body('#ffffff', extra=''.join(f'<path d="M30 {y} L170 {y}" stroke="#1d3557" stroke-width="5"/>' for y in (162, 176, 190))),
    '#8b5a2b',
    top=shades('#ffffff', '#264653') +
    '<ellipse cx="100" cy="72" rx="62" ry="12" fill="#fefae0"/><path d="M68 72 Q70 42 100 42 Q130 42 132 72Z" fill="#fefae0"/>'
    '<path d="M68 66 Q100 74 132 66 L132 72 Q100 80 68 72Z" fill="#1d3557"/>')

add('winetaster', 'Wine taster', 'm', 2, bg('#f3e3f3', '#a05d8a',
    '<path d="M0 160 Q50 150 100 160 T200 158 L200 200 L0 200Z" fill="#6a994e" opacity="0.6"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="#6d2e5b"/>' for x, y in
              [(30, 40), (40, 40), (35, 49), (45, 49), (40, 58), (165, 40), (175, 40), (170, 49)])
    + '<path d="M35 32 Q40 24 48 30 M170 32 Q175 24 183 30" stroke="#6a994e" stroke-width="4" fill="none" stroke-linecap="round"/>'),
    body('#f5f0e6', collar='#7b2d5b', extra='<path d="M60 150 L64 205 M140 150 L136 205" stroke="#7b2d5b" stroke-width="6"/>'),
    '#2b1d14', f='bob', bm='stache',
    top='<path d="M146 136 Q146 160 158 160 Q170 160 170 136Z" fill="#fff" opacity="0.85" stroke="#d9d9d9" stroke-width="1.5"/>'
        '<path d="M147 146 Q148 160 158 160 Q168 160 169 146Z" fill="#8e1b3a"/>'
        '<path d="M158 160 L158 182 M150 184 L166 184" stroke="#e6e6e6" stroke-width="3.5" stroke-linecap="round"/>')

add('loungelover', 'Lounge lover', 'm', 4, bg('#f7e1c0', '#c08552',
    '<rect x="18" y="26" width="42" height="58" rx="20" fill="#bfe3ff" stroke="#fff" stroke-width="5"/>'
    '<path d="M28 60 L50 50 L46 56 L52 58Z" fill="#fff"/>'
    '<rect x="140" y="30" width="44" height="8" rx="4" fill="#fff" opacity="0.5"/>'),
    body('#2f3e46', collar='#ffffff', extra='<path d="M86 150 L100 158 L114 150 L114 166 L100 158 L86 166Z" fill="#e63946"/><circle cx="100" cy="158" r="3.5" fill="#b3262b"/>'),
    '#1d1d24', f='long',
    top='<path d="M150 124 L166 124 L162 152 L154 152Z" fill="#fff3b0" stroke="#e6d8a8" stroke-width="1.5"/>'
        '<path d="M152 132 L164 132 L162 150 L154 150Z" fill="#f6c453"/>'
        '<path d="M158 152 L158 174 M151 176 L165 176" stroke="#eee" stroke-width="3" stroke-linecap="round"/>'
        '<circle cx="157" cy="140" r="1.3" fill="#fff"/><circle cx="160" cy="145" r="1" fill="#fff"/>')

add('redeye', 'Red-eye', 'f', 5, bg('#2b2d64', '#11163a',
    '<path d="M150 30 A20 20 0 1 0 172 58 A16 16 0 1 1 150 30Z" fill="#fff3b0"/>'
    + stars([(30, 30, 1.6), (60, 50, 1.2), (110, 20, 1.5), (40, 80, 1.2), (180, 100, 1.4)])
    + '<path d="M20 120 L40 112 L36 118 L44 120Z" fill="#fff" opacity="0.8"/>'),
    body('#6c63ff', extra='<path d="M90 150 L88 180 M110 150 L112 180" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>'),
    '#5a3825', bm='stubble',
    top='<rect x="66" y="64" width="68" height="20" rx="10" fill="#ff7eb6"/><path d="M60 74 L66 74 M134 74 L140 74" stroke="#2b2b33" stroke-width="3"/>'
        f'<path d="M78 74 Q86 80 94 74 M106 74 Q114 80 122 74" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
        '<path d="M66 122 Q70 158 100 158 Q130 158 134 122" stroke="#ffb4a2" stroke-width="15" fill="none" stroke-linecap="round"/>'
        '<path d="M70 132 Q78 150 100 151" stroke="#ffd6cc" stroke-width="3" fill="none" stroke-linecap="round"/>')

LEI = [(72, 148), (79, 156), (87, 162), (96, 165), (104, 165), (113, 162), (121, 156), (128, 148)]
add('islandhopper', 'Island hopper', 'f', 4, bg('#ffe5a3', '#2ec4b6',
    '<circle cx="160" cy="40" r="18" fill="#fff3b0"/>'
    '<path d="M24 200 Q30 130 18 90" stroke="#8d6e63" stroke-width="7" fill="none"/>'
    '<path d="M18 90 Q0 80 -8 92 Q8 86 18 92Z M18 90 Q30 70 50 76 Q32 78 19 92Z M18 90 Q40 88 46 106 Q32 92 19 92Z" fill="#2a9d8f" stroke="#2a9d8f" stroke-width="5" stroke-linejoin="round"/>'),
    body('#ff6b6b', extra=''.join(f'<circle cx="{x}" cy="{y}" r="4" fill="#fff" opacity="0.8"/>' for x, y in [(50, 180), (70, 196), (140, 182), (156, 196), (120, 200)])),
    '#2b1d14', m='curly',
    top=''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}"/>' for (x, y), c in zip(LEI, ['#ff4d6d', '#ffd166', '#f72585', '#ff9f1c'] * 2)) +
    ''.join(f'<circle cx="{136 + dx}" cy="{80 + dy}" r="7" fill="#ff4d6d"/>' for dx, dy in [(0, -8), (8, -2), (5, 8), (-5, 8), (-8, -2)]) +
    '<circle cx="136" cy="80" r="4" fill="#ffd166"/>')

add('safari', 'Safari guide', 'm', 5, bg('#ffcf7a', '#e07a2e',
    '<circle cx="150" cy="120" r="34" fill="#fff3b0" opacity="0.7"/>'
    '<path d="M30 160 L34 104 L38 160Z" fill="#3d2c1e"/><ellipse cx="34" cy="100" rx="30" ry="8" fill="#3d2c1e"/>'
    '<path d="M0 170 Q100 150 200 170 L200 200 L0 200Z" fill="#c0803a" opacity="0.6"/>'),
    body('#c2a878', collar='#a68a5b', extra='<path d="M74 146 Q100 168 126 146" stroke="#3d2c1e" stroke-width="2.5" fill="none"/>'
         '<rect x="81" y="164" width="16" height="22" rx="5" fill="#2b2b33"/><rect x="103" y="164" width="16" height="22" rx="5" fill="#2b2b33"/>'
         '<rect x="96" y="170" width="8" height="8" fill="#2b2b33"/><circle cx="89" cy="183" r="4" fill="#5c6b7a"/><circle cx="111" cy="183" r="4" fill="#5c6b7a"/>'),
    '#2b1d14', f='bob', bm='stubble',
    top='<ellipse cx="100" cy="80" rx="58" ry="10" fill="#e3d2a6"/><path d="M62 80 Q62 40 100 40 Q138 40 138 80Z" fill="#efe2c0"/>'
        '<rect x="62" y="70" width="76" height="9" fill="#8a6b3c"/><circle cx="100" cy="41" r="4" fill="#e3d2a6"/>'
        '<path d="M80 48 Q100 44 120 48" stroke="#fff" stroke-width="3" opacity="0.6" fill="none" stroke-linecap="round"/>')

add('stargazer', 'Stargazer', 'f', 3, bg('#1b1f4b', '#3a2c6b',
    stars([(24, 28, 1.6), (56, 18, 1.2), (150, 24, 1.8), (178, 60, 1.3), (130, 44, 1.1), (18, 74, 1.2), (90, 14, 1.4), (170, 110, 1.4)])
    + '<path d="M120 20 L170 40" stroke="#fff" stroke-width="2" opacity="0.7" stroke-linecap="round"/><circle cx="170" cy="40" r="2.5" fill="#fff"/>'
    + '<g transform="rotate(-35 40 150)"><rect x="6" y="140" width="64" height="16" rx="5" fill="#cfd8dc"/><rect x="62" y="137" width="12" height="22" rx="3" fill="#90a4ae"/></g>'
    + '<path d="M42 150 L30 200 M42 150 L54 200" stroke="#90a4ae" stroke-width="3"/>'),
    body('#ffb703', extra='<path d="M78 146 Q100 156 122 146 L122 158 Q100 168 78 158Z" fill="#fb8500"/>'),
    '#3b2a20', f='bun',
    top=f'<circle cx="87" cy="98" r="11" fill="none" stroke="{INK}" stroke-width="2.8"/><circle cx="113" cy="98" r="11" fill="none" stroke="{INK}" stroke-width="2.8"/>'
        f'<path d="M98 97 Q100 95 102 97 M76 96 L68 94 M124 96 L132 94" stroke="{INK}" stroke-width="2.8" fill="none"/>')

add('cyclist', 'Cyclist', 'f', 2, bg('#c7f9cc', '#38b000',
    '<path d="M0 186 L200 166" stroke="#fff" stroke-width="5" stroke-dasharray="16 12" opacity="0.6"/>'
    '<circle cx="34" cy="60" r="16" fill="none" stroke="#fff" stroke-width="4" opacity="0.5"/><circle cx="74" cy="60" r="16" fill="none" stroke="#fff" stroke-width="4" opacity="0.5"/>'
    '<path d="M34 60 L50 44 L64 44 L74 60 M50 44 L56 60 L34 60" stroke="#fff" stroke-width="3.5" fill="none" opacity="0.5"/>'),
    body('#ffd60a', extra='<path d="M44 160 L60 205 M156 160 L140 205" stroke="#0077b6" stroke-width="10"/><path d="M96 146 L104 146 L104 200 L96 200Z" fill="#0077b6" opacity="0.5"/>'),
    '#a0522d', f='ponytail',
    top='<path d="M60 86 Q58 46 100 44 Q142 46 140 86 Q100 74 60 86Z" fill="#0077b6"/>'
        '<path d="M80 52 L76 68 M100 48 L100 66 M120 52 L124 68" stroke="#023e8a" stroke-width="6" stroke-linecap="round"/>'
        '<path d="M60 86 Q100 74 140 86" stroke="#ffd60a" stroke-width="3" fill="none"/>')

add('coffeelover', 'Coffee lover', 'm', 4, bg('#f3e1d0', '#b08968',
    ''.join(f'<g transform="rotate({r} {x} {y})"><ellipse cx="{x}" cy="{y}" rx="7" ry="5" fill="#6f4e37"/>'
            f'<path d="M{x-6} {y} Q{x} {y-2} {x+6} {y}" stroke="#3b2a20" stroke-width="1.5" fill="none"/></g>' for x, y, r in
            [(30, 34, 20), (52, 60, -30), (168, 30, 40), (24, 110, -10)])),
    body('#9c6644', collar='#e6ccb2', extra=''.join(f'<circle cx="100" cy="{y}" r="2.5" fill="#e6ccb2"/>' for y in (176, 190))),
    '#3b2a20', m='curly', f='curlylong', bm='stubble',
    top='<path d="M136 150 L170 150 L166 190 L140 190Z" fill="#fff"/><rect x="133" y="142" width="40" height="10" rx="3" fill="#5e3b2a"/>'
        '<path d="M138 164 L168 164 L167 176 L139 176Z" fill="#b08968"/>'
        '<path d="M146 134 q6 -8 0 -16 M158 134 q6 -8 0 -16" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>')

add('festivalgoer', 'Festival goer', 'f', 3, bg('#ff9ff3', '#feca57',
    ''.join(f'<rect x="{x}" y="{y}" width="8" height="4" rx="1" fill="{c}" transform="rotate({r} {x} {y})"/>' for x, y, c, r in
            [(20, 30, '#5f27cd', 20), (50, 60, '#00d2d3', -30), (170, 40, '#ff6b6b', 40), (150, 80, '#5f27cd', -10),
             (30, 120, '#10ac84', 60), (176, 130, '#00d2d3', 15), (110, 20, '#10ac84', -40)])),
    body('#5f27cd', extra='<path d="M44 176 Q100 160 156 176" stroke="#ff9ff3" stroke-width="6" fill="none"/>'
         '<path d="M40 188 Q100 172 160 188" stroke="#00d2d3" stroke-width="6" fill="none"/>'),
    '#8b5a2b',
    top=''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}"/><circle cx="{x}" cy="{y}" r="2.5" fill="#fff3b0"/>' for x, y, c in
                [(66, 78, '#ff6b6b'), (78, 66, '#feca57'), (92, 60, '#ff9ff3'), (108, 60, '#48dbfb'), (122, 66, '#ff6b6b'), (134, 78, '#feca57')])
    + '<path d="M72 72 L74 68 M86 62 L88 58 M115 62 L113 58 M128 72 L126 68" stroke="#10ac84" stroke-width="4" stroke-linecap="round"/>'
    + heart(87, 99, '#ff4d6d') + heart(113, 99, '#ff4d6d') + f'<path d="M97 97 L103 97" stroke="{INK}" stroke-width="2"/>'
    + '<path d="M72 118 l2 -4 l2 4 l-2 4Z M126 118 l2 -4 l2 4 l-2 4Z" fill="#fff"/>')

add('climber', 'Climber', 'm', 6, bg('#f4a261', '#a0522d',
    '<path d="M20 0 L30 50 L18 90 L34 140 M170 20 L160 70 L176 120" stroke="#7f4120" stroke-width="3" fill="none" opacity="0.5"/>'
    '<circle cx="40" cy="60" r="5" fill="#7b2cbf"/><circle cx="160" cy="100" r="5" fill="#2a9d8f"/><circle cx="170" cy="40" r="5" fill="#ffd166"/>'),
    body('#2a9d8f', extra='<ellipse cx="62" cy="172" rx="22" ry="13" fill="none" stroke="#e76f51" stroke-width="5"/>'
         '<ellipse cx="62" cy="176" rx="22" ry="13" fill="none" stroke="#f4a261" stroke-width="4"/>'
         '<path d="M72 150 L128 200" stroke="#e76f51" stroke-width="5"/>'),
    '#2b1d14', f='ponytail', bm='stubble',
    top='<path d="M62 88 Q60 44 100 44 Q140 44 138 88Z" fill="#f72585"/><path d="M58 88 L142 88" stroke="#b5179e" stroke-width="7" stroke-linecap="round"/>'
        '<path d="M80 54 Q100 48 120 54" stroke="#fff" stroke-width="3" opacity="0.5" fill="none" stroke-linecap="round"/>')

add('kayaker', 'Kayaker', 'f', 4, bg('#90e0ef', '#0096c7',
    '<path d="M0 150 Q25 140 50 150 T100 150 T150 150 T200 150" stroke="#fff" stroke-width="4" fill="none" opacity="0.5"/>'
    '<path d="M0 120 Q25 110 50 120 T100 120" stroke="#fff" stroke-width="3" fill="none" opacity="0.4"/>'),
    body('#ff7b00', extra='<path d="M78 148 L78 205 M122 148 L122 205" stroke="#1d3557" stroke-width="7"/>'
         '<rect x="72" y="170" width="12" height="9" rx="2" fill="#adb5bd"/><rect x="116" y="170" width="12" height="9" rx="2" fill="#adb5bd"/>'),
    '#4a2f1f', bm='full',
    top='<path d="M18 160 L182 188" stroke="#ffd166" stroke-width="6" stroke-linecap="round"/>'
        '<ellipse cx="16" cy="159" rx="16" ry="8" fill="#ef476f" transform="rotate(10 16 159)"/>'
        '<ellipse cx="184" cy="189" rx="16" ry="8" fill="#ef476f" transform="rotate(10 184 189)"/>'
        '<path d="M62 74 Q100 64 138 74 L138 84 Q100 74 62 84Z" fill="#06d6a0"/><path d="M136 78 L152 70 L150 88Z" fill="#06d6a0"/>')

add('golfer', 'Golfer', 'm', 1, bg('#d8f3dc', '#80b918',
    '<path d="M0 176 Q60 160 120 172 T200 168 L200 200 L0 200Z" fill="#55a630"/>'
    '<path d="M36 170 L36 96" stroke="#fff" stroke-width="3"/><path d="M36 96 L62 106 L36 116Z" fill="#e63946"/>'
    '<ellipse cx="36" cy="172" rx="8" ry="3" fill="#2b2b33"/><circle cx="170" cy="60" r="16" fill="#fff3b0"/>'),
    body('#3a5a40', collar='#ffffff', extra=''.join(f'<path d="M{x} {y-10} L{x+9} {y} L{x} {y+10} L{x-9} {y}Z" fill="#588157"/>' for x, y in
         [(60, 175), (82, 182), (118, 182), (140, 175), (70, 196), (130, 196), (100, 196)])),
    '#6b4226', f='bob',
    top='<path d="M62 82 Q62 52 100 50 Q140 52 140 80 Q110 70 62 82Z" fill="#f4f1de"/>'
        '<path d="M62 82 Q100 66 140 80 L152 88 Q100 78 58 90Z" fill="#e07a5f"/>'
        '<circle cx="100" cy="51" r="4" fill="#e07a5f"/>')

add('rancher', 'Rancher', 'm', 3, bg('#ffd6a5', '#e76f51',
    '<path d="M0 150 L20 150 L24 130 L60 130 L64 150 L140 150 L146 120 L184 120 L190 150 L200 150 L200 200 L0 200Z" fill="#9c4a2a" opacity="0.5"/>'
    '<circle cx="160" cy="54" r="18" fill="#fff3b0"/>'),
    body('#3d5a80', collar='#2c4466', extra='<path d="M78 146 L100 176 L122 146Z" fill="#d62828"/>'
         + ''.join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="#fff"/>' for x, y in [(90, 152), (100, 160), (110, 152), (100, 150)])),
    '#c97b3a', bm='stache',
    top='<path d="M70 74 Q66 40 84 40 Q100 48 116 40 Q134 40 130 74Z" fill="#8b5a2b"/>'
        '<rect x="69" y="62" width="62" height="8" fill="#5b3a1e"/>'
        '<path d="M40 70 Q48 88 100 86 Q152 88 160 70 Q150 64 140 72 Q100 80 60 72 Q50 64 40 70Z" fill="#a0693a"/>')

add('runner', 'Runner', 'f', 6, bg('#ffadad', '#ff6b6b',
    '<path d="M10 60 L50 60 M20 80 L60 80 M150 120 L190 120 M140 140 L186 140" stroke="#fff" stroke-width="4" opacity="0.5" stroke-linecap="round"/>'),
    body('#118ab2', extra='<rect x="78" y="164" width="44" height="30" rx="3" fill="#fff"/>'
         '<circle cx="82" cy="168" r="1.8" fill="#adb5bd"/><circle cx="118" cy="168" r="1.8" fill="#adb5bd"/>'
         '<text x="100" y="187" font-family="Arial, sans-serif" font-weight="700" font-size="16" fill="#2b2b33" text-anchor="middle">42</text>'),
    '#2b1d14', m='buzz', f='ponytail',
    top='<rect x="62" y="68" width="76" height="13" rx="6" fill="#ffd166"/><path d="M66 74 L134 74" stroke="#ef476f" stroke-width="3"/>')

add('aurorahunter', 'Aurora hunter', 'f', 1, bg('#061a40', '#0b3d5c',
    '<path d="M-10 80 C30 30 70 100 110 50 S170 60 210 30 L210 70 C170 100 140 80 110 100 S40 80 -10 120Z" fill="#43e0a1" opacity="0.5"/>'
    '<path d="M-10 60 C40 20 80 70 120 30 S180 40 210 10 L210 35 C170 60 130 60 110 75 S40 60 -10 90Z" fill="#8f7bff" opacity="0.35"/>'
    + stars([(30, 20, 1.3), (160, 16, 1.3), (100, 10, 1.1)])),
    body('#e76f51', extra='<path d="M100 150 L100 205" stroke="#c4553b" stroke-width="4"/>'),
    '#c97b3a', m='short', f='long', bm='stubble',
    back='<circle cx="100" cy="94" r="54" fill="#e76f51"/>',
    top='<circle cx="100" cy="96" r="44" fill="none" stroke="#f1e3d3" stroke-width="10" stroke-dasharray="7 3"/>'
        '<circle cx="100" cy="96" r="49" fill="none" stroke="#c4553b" stroke-width="2"/>')

add('spaday', 'Spa day', 'f', 4, bg('#e9f5db', '#95d5b2',
    '<path d="M20 180 Q30 140 60 130 Q50 160 20 180Z M180 180 Q170 140 140 130 Q150 160 180 180Z" fill="#52b788"/>'
    '<circle cx="40" cy="50" r="6" fill="#fff" opacity="0.6"/><circle cx="160" cy="40" r="9" fill="#fff" opacity="0.6"/>'),
    body('#ffffff', extra='<path d="M70 146 L100 200 L130 146 L120 144 L100 182 L80 144Z" fill="#e9ecef"/>'),
    '#2b1d14', m='none', f='long', eyes=False, bm='stubble',
    top='<path d="M60 86 Q54 40 100 36 Q146 40 140 86 Q122 70 100 72 Q78 70 60 86Z" fill="#ffffff" stroke="#dee2e6" stroke-width="2"/>'
        '<path d="M76 54 Q100 44 124 58 M70 70 Q100 56 132 72" stroke="#dee2e6" stroke-width="2.5" fill="none"/>'
        + ''.join(f'<circle cx="{x}" cy="98" r="10" fill="#d8f3dc" stroke="#52b788" stroke-width="3.5"/>'
                  f'<circle cx="{x-3}" cy="96" r="1.2" fill="#95d5b2"/><circle cx="{x+3}" cy="96" r="1.2" fill="#95d5b2"/><circle cx="{x}" cy="101" r="1.2" fill="#95d5b2"/>'
                  for x in (87, 113)))

add('ghosthunter', 'Ghost hunter', 'm', 2, bg('#3c096c', '#10002b',
    '<path d="M38 200 L4 110 L56 110Z" fill="#fff3b0" opacity="0.18"/>'
    '<path d="M152 26 Q172 26 172 46 L172 72 L166 66 L160 72 L154 66 L148 72 L142 66 L136 72 L136 46 Q136 26 152 26Z" fill="#fff" opacity="0.92"/>'
    '<circle cx="148" cy="46" r="2.5" fill="#3c096c"/><circle cx="160" cy="46" r="2.5" fill="#3c096c"/><ellipse cx="154" cy="56" rx="3" ry="4" fill="#3c096c"/>'
    + stars([(30, 30, 1.2), (80, 18, 1.4), (110, 40, 1)])),
    body('#2b2d42', collar='#4a4e69', extra='<path d="M68 146 L80 205 M132 146 L120 205" stroke="#4a4e69" stroke-width="5"/>'),
    '#1d1d24', m='curly', f='curlylong', bm='stubble',
    top='<g transform="rotate(-20 40 170)"><rect x="26" y="160" width="30" height="14" rx="4" fill="#ffd166"/><rect x="18" y="157" width="12" height="20" rx="3" fill="#ffb703"/></g>')

add('artist', 'Artist', 'f', 5, bg('#fff1e6', '#ffd6e0',
    '<circle cx="30" cy="40" r="12" fill="#4cc9f0" opacity="0.6"/><circle cx="170" cy="60" r="9" fill="#f72585" opacity="0.5"/>'
    '<circle cx="24" cy="150" r="8" fill="#ffd166" opacity="0.7"/><circle cx="44" cy="62" r="5" fill="#4cc9f0" opacity="0.6"/>'),
    body('#f8f9fa', extra='<circle cx="70" cy="178" r="5" fill="#f72585"/><circle cx="120" cy="190" r="4" fill="#4cc9f0"/><circle cx="96" cy="170" r="3" fill="#ffd166"/>'
         '<path d="M78 146 Q100 160 122 146" stroke="#e9ecef" stroke-width="5" fill="none"/>'),
    '#2b1d14', f='bob', bm='stache',
    top='<ellipse cx="92" cy="62" rx="40" ry="15" fill="#e63946" transform="rotate(-8 92 62)"/><path d="M92 48 L94 40" stroke="#e63946" stroke-width="4" stroke-linecap="round"/>'
        '<path d="M138 150 Q130 130 154 130 Q184 130 184 158 Q184 184 160 182 Q146 180 152 170 Q156 160 138 150Z" fill="#d4a373"/>'
        '<circle cx="152" cy="142" r="5" fill="#f72585"/><circle cx="166" cy="140" r="5" fill="#4cc9f0"/><circle cx="174" cy="154" r="5" fill="#ffd166"/><circle cx="168" cy="168" r="5" fill="#06d6a0"/>'
        '<path d="M120 196 L150 150" stroke="#8b5a2b" stroke-width="4" stroke-linecap="round"/><path d="M150 150 L156 140" stroke="#2b2b33" stroke-width="5" stroke-linecap="round"/>')

add('festive', 'Festive', 'm', 3, bg('#2d6a4f', '#1b4332',
    stars([(24, 30, 3), (60, 60, 2.5), (170, 30, 3), (150, 90, 2.2), (30, 110, 2.5), (180, 140, 2.8), (100, 18, 2)])),
    body('#c1121f', extra='<path d="M34 178 L46 168 L58 178 L70 168 L82 178 L94 168 L106 178 L118 168 L130 178 L142 168 L154 178 L166 168" stroke="#fff" stroke-width="4" fill="none"/>'
         '<rect x="88" y="182" width="24" height="10" rx="2" fill="#2d6a4f"/>'),
    '#5a3825', bm='full',
    top='<path d="M62 80 Q70 36 116 38 Q150 44 160 94 Q142 64 130 62 L138 80Z" fill="#d62828"/>'
        '<rect x="58" y="72" width="84" height="16" rx="8" fill="#fff"/><circle cx="160" cy="96" r="10" fill="#fff"/>')

add('partystarter', 'Party starter', 'f', 2, bg('#240046', '#5a189a',
    ''.join(f'<path d="M{x} {y} L{x + 14 * c} {y + 14 * s}" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
            for x, y, col in [(36, 50, '#ffd60a'), (166, 60, '#4cc9f0')] for c, s in
            [(1, 0), (0.7, 0.7), (0, 1), (-0.7, 0.7), (-1, 0), (-0.7, -0.7), (0, -1), (0.7, -0.7)])
    + ''.join(f'<rect x="{x}" y="{y}" width="7" height="4" fill="{c}" transform="rotate({r} {x} {y})"/>' for x, y, c, r in
              [(20, 120, '#f72585', 30), (176, 130, '#ffd60a', -20), (60, 20, '#4cc9f0', 50), (140, 14, '#f72585', -40)])),
    body('#1d1d24', extra=''.join(f'<circle cx="{x}" cy="{y}" r="2" fill="#ffd60a"/>' for x, y in
         [(50, 180), (64, 168), (80, 186), (120, 186), (136, 168), (150, 180), (100, 196), (70, 198), (130, 198)])),
    '#2b1d14', m='buzz', f='afro',
    top='<path d="M100 16 L126 76 L74 76Z" fill="#ffd60a"/><path d="M88 46 L112 46 M82 60 L118 60" stroke="#f72585" stroke-width="5"/>'
        '<circle cx="100" cy="16" r="8" fill="#4cc9f0"/><path d="M74 76 Q70 100 76 112 M126 76 Q130 100 124 112" stroke="#adb5bd" stroke-width="1.5" fill="none"/>')

# ---------------------------------------------------------------- unlocked by rank
add('stroller', 'Stroller', 'f', 3, bg('#cdeac0', '#8fc0a9',
    '<circle cx="30" cy="70" r="24" fill="#57a773" opacity="0.6"/><rect x="27" y="90" width="6" height="40" fill="#6b4a2b" opacity="0.6"/>'
    '<circle cx="176" cy="60" r="20" fill="#57a773" opacity="0.6"/><rect x="173" y="78" width="6" height="40" fill="#6b4a2b" opacity="0.6"/>'),
    body('#9a8c98', extra='<path d="M66 146 Q100 166 134 146 L134 160 Q100 178 66 160Z" fill="#e9c46a"/><path d="M118 156 L126 200 L114 200Z" fill="#e9c46a"/>'),
    '#6b4226', f='bob',
    top='<path d="M62 82 Q62 54 100 52 Q140 54 142 76 Q120 70 62 82Z" fill="#6d597a"/>'
        '<path d="M62 82 Q100 70 142 76 L148 84 Q100 78 60 88Z" fill="#544660"/><circle cx="100" cy="53" r="4" fill="#544660"/>'
        '<path d="M146 150 L160 186 L174 150Z" fill="#e9c46a"/><path d="M150 154 L170 154 M152 162 L168 162" stroke="#d4a24c" stroke-width="2"/>'
        '<circle cx="160" cy="142" r="13" fill="#ffafcc"/><circle cx="156" cy="130" r="10" fill="#b8f2e6"/><circle cx="160" cy="120" r="3" fill="#e63946"/>')

add('rover', 'Rover', 'm', 4, bg('#a2d2ff', '#cde7ff',
    '<ellipse cx="40" cy="150" rx="34" ry="10" fill="#fff"/><ellipse cx="160" cy="44" rx="26" ry="8" fill="#fff"/>'
    '<path d="M150 110 L186 110 M160 102 L176 102 L176 118 L160 118" stroke="#e63946" stroke-width="3" fill="none" opacity="0.7"/>'),
    body('#6f4518', collar='#f1e3d3', extra='<path d="M120 146 Q160 150 186 136 Q168 160 128 160Z" fill="#fff"/>'),
    '#3b2a20', f='long', bm='stache',
    top='<path d="M58 110 Q54 44 100 42 Q146 44 142 110 L130 110 Q132 76 100 74 Q68 76 70 110Z" fill="#8b5a2b"/>'
        '<path d="M100 42 L100 74" stroke="#6b4226" stroke-width="2.5"/>'
        '<path d="M64 68 L136 68" stroke="#5b3a1e" stroke-width="5"/>'
        '<circle cx="86" cy="66" r="11" fill="#9ad1d4" stroke="#5b3a1e" stroke-width="4"/><circle cx="114" cy="66" r="11" fill="#9ad1d4" stroke="#5b3a1e" stroke-width="4"/>'
        '<path d="M80 62 L84 60 M108 62 L112 60" stroke="#fff" stroke-width="2" stroke-linecap="round"/>')

add('pathfinder', 'Pathfinder', 'f', 5, bg('#e9edc9', '#a3b18a',
    '<path d="M10 200 Q40 160 20 130 Q0 100 30 80 Q60 60 40 30" stroke="#fefae0" stroke-width="5" stroke-dasharray="8 8" fill="none"/>'
    '<path d="M150 40 L158 56 L176 58 L162 70 L166 88 L150 78 L134 88 L138 70 L124 58 L142 56Z" fill="#fefae0" opacity="0.6"/>'),
    body('#606c38', collar='#283618', extra='<path d="M80 144 L100 170 L120 144Z" fill="#f4a261"/><circle cx="100" cy="164" r="5" fill="#dda15e"/>'
         '<circle cx="100" cy="184" r="10" fill="#f2c14e" stroke="#bc8a5f" stroke-width="2.5"/><path d="M100 177 L103 184 L100 191 L97 184Z" fill="#e63946"/>'),
    '#2b1d14', m='short', f='long',
    top='<ellipse cx="100" cy="76" rx="60" ry="9" fill="#936639"/>'
        '<path d="M72 74 L78 42 L92 50 L100 40 L108 50 L122 42 L128 74Z" fill="#a68a64"/>'
        '<rect x="72" y="64" width="56" height="8" fill="#582f0e"/>')

add('trailblazer', 'Trailblazer', 'm', 6, bg('#264653', '#2a9d8f',
    '<path d="M100 66 L20 0 L180 0Z" fill="#fff3b0" opacity="0.25"/>'
    + ''.join(f'<path d="M{x} 200 L{x} {y + 50} M{x - 14} {y + 40} L{x} {y} L{x + 14} {y + 40}Z" fill="#1b3a2f" stroke="#1b3a2f" stroke-width="3"/>' for x, y in
              [(20, 110), (180, 100), (46, 130), (156, 126)])),
    body('#e76f51', extra='<path d="M100 146 L100 205" stroke="#c4553b" stroke-width="4"/><path d="M64 150 Q100 140 136 150 L136 160 Q100 150 64 160Z" fill="#264653"/>'),
    '#2b1d14', f='ponytail', bm='full',
    top=beanie('#f4a261', '#e76f51') +
    '<path d="M60 74 L140 74" stroke="#2b2b33" stroke-width="5"/>'
    '<circle cx="100" cy="70" r="10" fill="#ffd60a" stroke="#2b2b33" stroke-width="3"/><circle cx="97" cy="67" r="3" fill="#fff"/>')

add('navigator', 'Navigator', 'f', 2, bg('#a8dadc', '#457b9d',
    '<circle cx="160" cy="150" r="30" fill="none" stroke="#fff" stroke-width="2" opacity="0.4"/>'
    '<path d="M160 112 L166 150 L160 188 L154 150Z M122 150 L160 144 L198 150 L160 156Z" fill="#fff" opacity="0.4"/>'
    '<path d="M10 40 Q50 30 70 60 T120 70" stroke="#fff" stroke-width="2" stroke-dasharray="4 5" fill="none" opacity="0.6"/>'),
    body('#1d3557', extra='<path d="M84 146 Q100 160 116 146 L112 168 Q100 176 88 168Z" fill="#f1faee"/>'
         + ''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#f2c14e"/>' for x, y in [(80, 176), (80, 192), (120, 176), (120, 192)])),
    '#8b5a2b', bm='full',
    top='<path d="M120 52 Q150 26 172 36 Q150 42 130 62Z" fill="#e63946"/>'
        '<path d="M46 80 Q58 46 100 42 Q142 46 154 80 Q128 66 100 70 Q72 66 46 80Z" fill="#1d3557" stroke="#f2c14e" stroke-width="3"/>'
        '<circle cx="100" cy="58" r="5" fill="#f2c14e"/>'
        '<g transform="rotate(-30 160 170)"><rect x="130" y="164" width="56" height="12" rx="3" fill="#c9a54a"/><rect x="176" y="161" width="12" height="18" rx="3" fill="#8a6b3c"/></g>')

add('odyssey', 'Odyssey', 'm', 3, bg('#0b0c2a', '#3c1053',
    stars([(20, 30, 1.6), (60, 16, 1.2), (110, 10, 1.4), (30, 100, 1.2), (180, 120, 1.4), (20, 160, 1.4), (186, 176, 1.2)])
    + '<circle cx="160" cy="40" r="16" fill="#f4a261"/><ellipse cx="160" cy="40" rx="28" ry="7" fill="none" stroke="#ffd166" stroke-width="3" transform="rotate(-20 160 40)"/>'),
    body('#f1f3f5', extra='<rect x="82" y="166" width="36" height="24" rx="4" fill="#dee2e6"/>'
         '<circle cx="92" cy="178" r="4" fill="#e63946"/><circle cx="104" cy="178" r="4" fill="#4cc9f0"/><rect x="110" y="174" width="5" height="9" fill="#ffd166"/>'
         '<rect x="40" y="170" width="16" height="10" rx="2" fill="#457b9d"/>'),
    '#5a3825', f='long', bm='stubble',
    top='<rect x="70" y="134" width="60" height="12" rx="6" fill="#adb5bd"/>'
        '<circle cx="100" cy="94" r="52" fill="#bde0fe" fill-opacity="0.14" stroke="#e9ecef" stroke-width="8"/>'
        '<path d="M66 70 Q76 52 96 48" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>')

add('jetsetter', 'Jet-setter', 'm', 2, bg('#f7971e', '#ffd200',
    '<path d="M20 170 L60 150 M140 50 L180 30" stroke="#fff" stroke-width="3" opacity="0.6" stroke-linecap="round"/>'),
    body('#111111', collar='#ffffff', extra='<path d="M90 148 L100 160 L110 148 L106 172 L94 172Z" fill="#c9a54a"/>'),
    '#111111',
    top=shades('#c9a54a', '#111') +
    '<path d="M60 96 Q58 50 100 48 Q142 50 140 96" stroke="#2b2b33" stroke-width="7" fill="none"/>'
    '<rect x="50" y="86" width="16" height="26" rx="6" fill="#e5484d"/><rect x="134" y="86" width="16" height="26" rx="6" fill="#e5484d"/>')

add('nomad', 'Nomad', 'f', 4, bg('#f6d365', '#d4793a',
    '<path d="M0 170 Q50 145 100 165 T200 160 L200 200 L0 200Z" fill="#e8a65d"/>'
    '<circle cx="160" cy="45" r="16" fill="#fff3b0"/>'),
    body('#3d5a80', extra='<path d="M60 146 Q100 170 140 146 L140 164 Q100 186 60 164Z" fill="#ee6c4d"/>'),
    None, m='none', f='none', bm='full', beard_color='#2b1d14',
    top='<path d="M58 100 Q54 48 100 46 Q146 48 142 100 Q140 80 132 74 Q100 64 68 74 Q60 80 58 100Z" fill="#e0fbfc"/>'
        '<path d="M60 74 Q100 58 140 74" stroke="#98c1d9" stroke-width="5" fill="none"/>'
        '<path d="M58 100 Q56 140 72 150 L76 120 Z M142 100 Q144 140 128 150 L124 120Z" fill="#e0fbfc"/>')

add('legend', 'Legend', 'm', 3, bg('#fceabb', '#f8b500',
    ''.join(f'<path d="M100 100 L{x} {y}" stroke="#fff" stroke-width="10" opacity="0.25"/>' for x, y in
            [(0, 0), (100, -20), (200, 0), (220, 100), (200, 200), (0, 200), (-20, 100)])),
    body('#6a0dad', extra='<path d="M30 205 Q32 160 60 150 L100 205Z M170 205 Q168 160 140 150 L100 205Z" fill="#8e2de2"/>'
         '<path d="M66 148 Q100 164 134 148" stroke="#f2c14e" stroke-width="6" fill="none"/><circle cx="100" cy="166" r="7" fill="#e5484d" stroke="#f2c14e" stroke-width="3"/>'),
    '#5a3825', bm='full',
    top='<path d="M64 74 L64 40 L80 56 L100 32 L120 56 L136 40 L136 74Z" fill="#f2c14e" stroke="#c9952a" stroke-width="2.5" stroke-linejoin="round"/>'
        '<circle cx="100" cy="58" r="5" fill="#e5484d"/><circle cx="78" cy="64" r="3.5" fill="#3a86ff"/><circle cx="122" cy="64" r="3.5" fill="#2a9d8f"/>')

# ---------------------------------------------------------------- more choices for the top ranks (two extra per rank 6-10)
add('cartographer', 'Cartographer', 'f', 1, bg('#f3e3c3', '#d9b77a',
    '<path d="M10 30 Q50 20 70 50 T130 60 T190 40" stroke="#8a6b3c" stroke-width="2" stroke-dasharray="5 5" fill="none" opacity="0.6"/>'
    '<path d="M150 150 L170 170 M170 150 L150 170" stroke="#c0392b" stroke-width="4" stroke-linecap="round" opacity="0.7"/>'),
    body('#2a6f6f', collar='#f1e3d3', extra='<g transform="rotate(-20 150 175)"><rect x="120" y="166" width="60" height="18" rx="9" fill="#f3e3c3" stroke="#8a6b3c" stroke-width="2"/>'
         '<circle cx="122" cy="175" r="9" fill="#e9d6a8" stroke="#8a6b3c" stroke-width="2"/></g>'),
    '#8b3a1e', f='long',
    top='<ellipse cx="96" cy="64" rx="44" ry="16" fill="#7b2d26" transform="rotate(-8 96 64)"/><circle cx="76" cy="52" r="5" fill="#7b2d26"/>'
        '<path d="M130 56 Q150 30 160 20 Q150 40 136 60Z" fill="#fff" stroke="#c9a54a" stroke-width="1.5"/>')

add('voyager', 'Voyager', 'm', 4, bg('#1d3557', '#457b9d',
    '<path d="M0 170 Q25 162 50 170 T100 170 T150 170 T200 170 L200 200 L0 200Z" fill="#a8dadc" opacity="0.3"/>'
    '<path d="M150 40 L150 100 M150 44 L176 70 L150 70Z" stroke="#f1faee" stroke-width="2" fill="#f1faee" opacity="0.5"/>'),
    body('#7b2d26', collar='#f1faee', extra=''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#f2c14e"/>' for x, y in [(90, 176), (90, 190), (110, 176), (110, 190)])
         + '<g transform="rotate(-25 40 170)"><rect x="20" y="164" width="50" height="10" rx="3" fill="#c9a54a"/><rect x="62" y="161" width="10" height="16" rx="2" fill="#8a6b3c"/></g>'),
    '#2b1d14', f='ponytail', bm='stache',
    top='<path d="M50 78 Q60 40 100 46 Q140 40 150 78 Q100 60 50 78Z" fill="#1d1d24"/>'
        '<path d="M50 78 Q100 60 150 78 Q100 70 50 78Z" fill="#c9a54a"/><path d="M100 46 L94 34 L106 34Z" fill="#1d1d24"/>'
        '<circle cx="100" cy="56" r="5" fill="#f1faee"/>')

add('firstclass', 'First class', 'f', 2, bg('#2b2d42', '#8d99ae',
    '<rect x="140" y="110" width="40" height="70" rx="10" fill="#edf2f4" opacity="0.15"/>'
    '<path d="M150 50 L154 60 L164 62 L156 68 L158 78 L150 72 L142 78 L144 68 L136 62 L146 60Z" fill="#f2c14e" opacity="0.6"/>'),
    body('#edf2f4', extra='<path d="M70 150 Q100 166 130 150 L126 205 L74 205Z" fill="#2b2d42"/><path d="M96 150 L100 160 L104 150Z" fill="#ef233c"/>'
         '<g transform="translate(148 132)"><path d="M0 0 L16 0 L12 20 L4 20Z" fill="#fff" opacity="0.6"/><path d="M2 6 L14 6 L12 18 L4 18Z" fill="#f2c14e"/><path d="M8 20 L8 36 M2 36 L14 36" stroke="#fff" stroke-width="2.5"/></g>'),
    '#1d1d24', f='bob',
    top='<rect x="66" y="66" width="68" height="18" rx="9" fill="#ef233c"/>'
        '<path d="M74 74 Q82 80 90 74 M110 74 Q118 80 126 74" stroke="#2b2d42" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
        '<path d="M66 75 L60 80 M134 75 L140 80" stroke="#2b2d42" stroke-width="3"/>')

add('aviator', 'Aviator', 'm', 5, bg('#ffd6a5', '#e76f51',
    '<path d="M20 60 L60 40 L66 46 L28 66Z" fill="#fff" opacity="0.4"/><ellipse cx="160" cy="160" rx="40" ry="12" fill="#fff" opacity="0.5"/>'),
    body('#6f4518', collar='#d4a373', extra='<path d="M70 150 Q100 170 130 150 Q140 180 160 205 L150 205 Q130 180 118 166 Q100 174 82 166Z" fill="#fefae0"/>'),
    '#2b1d14', f='long', bm='stubble',
    top='<path d="M60 100 Q56 48 100 46 Q144 48 140 100 L130 100 Q132 70 100 68 Q68 70 70 100Z" fill="#8b5a2b"/>'
        '<path d="M60 100 L56 118 L70 116 L70 100Z M140 100 L144 118 L130 116 L130 100Z" fill="#8b5a2b"/>'
        '<path d="M62 70 L138 70" stroke="#5b3a1e" stroke-width="6"/>'
        '<circle cx="84" cy="66" r="12" fill="#a9def9" stroke="#c9a54a" stroke-width="4"/><circle cx="116" cy="66" r="12" fill="#a9def9" stroke="#c9a54a" stroke-width="4"/>'
        '<path d="M78 62 L82 59 M110 62 L114 59" stroke="#fff" stroke-width="2" stroke-linecap="round"/>')

add('wanderer', 'Wanderer', 'm', 2, bg('#bc6c25', '#fefae0',
    '<path d="M0 160 L40 120 L80 150 L130 100 L200 160 L200 200 L0 200Z" fill="#dda15e" opacity="0.6"/>'),
    body('#606c38', extra='<path d="M30 205 Q40 150 100 150 Q160 150 170 205Z" fill="#bc6c25"/>'
         + ''.join(f'<path d="M{x} 160 L{x+8} 176 L{x+16} 160" stroke="#fefae0" stroke-width="3" fill="none"/>' for x in (48, 76, 108, 136))
         + ''.join(f'<path d="M{x} 186 L{x+8} 196 L{x+16} 186" stroke="#283618" stroke-width="3" fill="none"/>' for x in (44, 76, 108, 140))),
    '#3b2a20', f='long', bm='full',
    top='<ellipse cx="100" cy="74" rx="66" ry="12" fill="#6b4226"/><path d="M68 74 Q68 42 100 40 Q132 42 132 74Z" fill="#7f5539"/>'
        '<path d="M68 66 Q100 72 132 66 L132 72 Q100 78 68 72Z" fill="#283618"/>'
        '<path d="M124 66 Q140 40 150 30 Q146 50 130 68Z" fill="#e76f51"/><path d="M128 64 Q140 46 148 36" stroke="#fefae0" stroke-width="1.5" fill="none"/>')

add('pincollector', 'Pin collector', 'f', 6, bg('#90e0ef', '#0077b6',
    '<circle cx="164" cy="160" r="26" fill="#caf0f8" opacity="0.4"/><path d="M138 160 L190 160 M164 134 Q150 160 164 186 Q178 160 164 134" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>'),
    body('#ffb703', extra='<path d="M60 146 Q100 172 140 146 L140 162 Q100 186 60 162Z" fill="#e63946"/>'
         + ''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="{c}" stroke="#fff" stroke-width="1.5"/>' for x, y, c in [(70, 180, '#2a9d8f'), (130, 184, '#f72585'), (100, 194, '#3a86ff')])),
    '#1d1d24', m='curly', f='afro',
    top='<path d="M62 84 Q62 48 100 46 Q138 48 138 84Z" fill="#023e8a"/><path d="M62 84 Q40 84 34 92 Q60 92 74 86Z" fill="#03045e"/>'
        + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r, c in [(80, 64, 6, '#e63946'), (100, 56, 5, '#ffb703'), (118, 66, 6, '#2a9d8f'), (92, 74, 4, '#fff'), (128, 52, 4, '#f72585')])
        + '<rect x="104" y="70" width="12" height="8" rx="1" fill="#fff"/><path d="M104 74 L116 74 M110 70 L110 78" stroke="#e63946" stroke-width="2"/>')

add('timetraveller', 'Time traveller', 'm', 1, bg('#3c1053', '#ad5389',
    '<circle cx="160" cy="150" r="28" fill="none" stroke="#ffd166" stroke-width="3" opacity="0.5"/><path d="M160 130 L160 150 L174 158" stroke="#ffd166" stroke-width="3" fill="none" opacity="0.5"/>'
    + ''.join(f'<path d="M{x} {y} l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3Z" fill="#fff" opacity="0.6"/>' for x, y in [(30, 40), (176, 50), (24, 150)])),
    body('#6d4c41', collar='#ffd166', extra='<path d="M100 160 L100 205" stroke="#c9a54a" stroke-width="3"/><path d="M100 176 Q120 180 120 196" stroke="#c9a54a" stroke-width="2" fill="none"/>'
         '<circle cx="120" cy="198" r="6" fill="#ffd166" stroke="#c9a54a" stroke-width="2"/>'),
    '#e8e4dc', m='curly', f='curlylong', bm='stache',
    top='<rect x="70" y="20" width="60" height="52" rx="4" fill="#2b2b33"/><ellipse cx="100" cy="72" rx="46" ry="8" fill="#2b2b33"/>'
        '<rect x="70" y="54" width="60" height="10" fill="#c9a54a"/><circle cx="84" cy="59" r="3" fill="#2b2b33"/>'
        '<circle cx="104" cy="59" r="7" fill="#4cc9f0" stroke="#c9a54a" stroke-width="3"/><circle cx="122" cy="59" r="7" fill="#4cc9f0" stroke="#c9a54a" stroke-width="3"/>')

add('deepdiver', 'Deep diver', 'f', 3, bg('#03045e', '#0096c7',
    ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#caf0f8" stroke-width="2" opacity="0.7"/>' for x, y, r in [(160, 40, 6), (170, 20, 4), (150, 14, 3), (30, 60, 5)])
    + '<g transform="translate(30 150)"><ellipse cx="0" cy="0" rx="14" ry="8" fill="#ffb703"/><path d="M12 0 L22 -7 L22 7Z" fill="#ffb703"/><circle cx="-7" cy="-2" r="2" fill="#03045e"/></g>'),
    body('#7f5539', extra='<rect x="60" y="150" width="80" height="12" rx="4" fill="#c9a54a"/>' + ''.join(f'<circle cx="{x}" cy="156" r="3" fill="#8a6b3c"/>' for x in (68, 84, 100, 116, 132))),
    '#5a3825', f='bob',
    top='<circle cx="100" cy="96" r="54" fill="#c9a54a" fill-opacity="0.0" stroke="#c9a54a" stroke-width="12"/>'
        '<circle cx="100" cy="96" r="58" fill="none" stroke="#8a6b3c" stroke-width="2"/>'
        '<circle cx="100" cy="96" r="44" fill="#90e0ef" fill-opacity="0.18"/>'
        + ''.join(f'<circle cx="{100+58*c:.0f}" cy="{96+58*s:.0f}" r="7" fill="#c9a54a" stroke="#8a6b3c" stroke-width="2"/>' for c, s in [(0, -1), (0.87, -0.5), (-0.87, -0.5)])
        + '<path d="M72 70 Q80 58 96 54" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>')

add('laurel', 'Laurel crown', 'f', 5, bg('#fff1c1', '#f8b500',
    ''.join(f'<path d="M100 100 L{x} {y}" stroke="#fff" stroke-width="10" opacity="0.25"/>' for x, y in [(0, 0), (100, -20), (200, 0), (220, 100), (-20, 100)])),
    body('#fdfcdc', extra='<path d="M30 205 Q40 160 100 150 L150 205Z" fill="#e9d8a6"/><path d="M60 156 L150 205" stroke="#c9952a" stroke-width="6"/>'
         '<circle cx="64" cy="158" r="7" fill="#f2c14e" stroke="#c9952a" stroke-width="2"/>'),
    '#2b1d14', m='curly', f='curlylong', bm='full',
    top=''.join(f'<ellipse cx="{100+s*x}" cy="{y}" rx="9" ry="4.5" fill="#d4a017" stroke="#a87a00" stroke-width="1" transform="rotate({s*r} {100+s*x} {y})"/>'
                for s in (-1, 1) for x, y, r in [(40, 84, -70), (38, 72, -55), (32, 62, -40), (22, 54, -25), (10, 50, -10)])
        + '<path d="M60 86 Q62 56 96 50 M140 86 Q138 56 104 50" stroke="#a87a00" stroke-width="2.5" fill="none"/>')

add('phoenix', 'Phoenix', 'm', 6, bg('#370617', '#dc2f02',
    ''.join(f'<path d="M{x} 200 Q{x-10} {y+30} {x} {y} Q{x+10} {y+30} {x} 200Z" fill="#ffba08" opacity="0.35"/>' for x, y in [(20, 120), (180, 110), (40, 150), (160, 150)])),
    body('#9d0208', extra='<path d="M30 205 Q20 150 60 140 L100 205Z M170 205 Q180 150 140 140 L100 205Z" fill="#e85d04"/>'
         '<path d="M70 150 Q100 166 130 150" stroke="#ffba08" stroke-width="5" fill="none"/><path d="M100 160 L106 172 L100 184 L94 172Z" fill="#ffba08"/>'),
    '#1d1d24', m='buzz', f='bun',
    top=''.join(f'<path d="M100 74 Q{100+dx*0.6} {60} {100+dx} {y} Q{100+dx*0.9} {70} 100 76Z" fill="{c}"/>' for dx, y, c in
                [(-46, 40, '#e85d04'), (46, 40, '#e85d04'), (-30, 24, '#f48c06'), (30, 24, '#f48c06'), (-12, 12, '#ffba08'), (12, 12, '#ffba08'), (0, 6, '#fff3b0')])
        + '<path d="M64 80 Q100 66 136 80 L136 86 Q100 74 64 86Z" fill="#ffba08"/><circle cx="100" cy="76" r="5" fill="#9d0208" stroke="#ffba08" stroke-width="2"/>')


if __name__ == '__main__':
    if sys.argv[1] == '--ts':
        # src/lib/skin-files.ts: one require per picture, so the bundler ships each as its own file.
        print('// Generated by scripts/avatars/skins.py --ts. Every traveller skin picture: <name>-<look><tone>.')
        print('export const SKIN_FILES: Record<string, number> = {')
        for name in S:
            for look in 'mf':
                for tone in T:
                    print(f"  '{name}-{look}{tone}': require('@/assets/avatars/skins/{name}-{look}{tone}.png'),")
        print('};')
        print('export const SKIN_DEFAULTS: Record<string, string> = {')
        for name, sp in S.items():
            print(f"  {name}: '{sp['look']}{sp['tone']}',")
        print('};')
        sys.exit()
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[2:])
    n = 0
    for name, sp in S.items():
        if only and name not in only:
            continue
        for look in 'mf':
            for tone in T:
                with open(f'{OUT}/{name}-{look}{tone}.svg', 'w') as f:
                    f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">{draw(sp, look, tone)}</svg>')
                n += 1
    print(len(S), 'skins,', n, 'pictures')
