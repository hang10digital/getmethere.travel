# Run: python3 skins.py <svg dir>, then NODE_PATH=$(npm root -g) node render.js <svg dir> assets/avatars
# Traveller skins: our own flat cartoon travellers that unlock with badges and ranks (src/lib/avatars.ts SKINS).
# Each is a head-and-shoulders character on a gradient, with a hat or kit that says what unlocked it.
import os, sys
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

INK = '#2b2b33'

def bg(a, b, extra=''):
    return (f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>' + extra)

def body(color, collar=None, extra=''):
    s = f'<path d="M30 205 Q32 150 100 144 Q168 150 170 205Z" fill="{color}"/>'
    s += f'<rect x="88" y="122" width="24" height="26" rx="8" fill="SKIN"/>'
    if collar:
        s += f'<path d="M80 146 L100 168 L120 146 L112 143 L100 156 L88 143Z" fill="{collar}"/>'
    return s + extra

def head(skin, hair=None, hair_shape='short'):
    s = ''
    if hair and hair_shape == 'long':
        s += f'<path d="M62 96 Q60 56 100 54 Q140 56 138 96 L142 150 Q120 140 118 120 L82 120 Q80 140 58 150Z" fill="{hair}"/>'
    s += f'<ellipse cx="63" cy="100" rx="7" ry="9" fill="{skin}"/><ellipse cx="137" cy="100" rx="7" ry="9" fill="{skin}"/>'
    s += f'<circle cx="100" cy="96" r="37" fill="{skin}"/>'
    if hair and hair_shape in ('short', 'long'):
        s += f'<path d="M64 92 Q62 58 100 57 Q138 58 136 92 Q122 74 100 76 Q76 74 64 92Z" fill="{hair}"/>'
    if hair and hair_shape == 'curly':
        s += ''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="{hair}"/>' for x, y in
                     [(70, 78), (82, 66), (100, 61), (118, 66), (130, 78), (66, 92), (134, 92)])
    return s

def face(eyes=True, smile=True):
    s = ''
    if eyes:
        s += f'<circle cx="87" cy="98" r="4" fill="{INK}"/><circle cx="113" cy="98" r="4" fill="{INK}"/>'
        s += '<circle cx="88.4" cy="96.6" r="1.3" fill="#fff"/><circle cx="114.4" cy="96.6" r="1.3" fill="#fff"/>'
    s += '<circle cx="78" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/><circle cx="122" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/>'
    if smile:
        s += f'<path d="M90 113 Q100 122 110 113" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    return s

def shades(color=INK, lens='#3d4b5c', y=96):
    return (f'<rect x="73" y="{y-8}" width="24" height="15" rx="7" fill="{lens}" stroke="{color}" stroke-width="2.5"/>'
            f'<rect x="103" y="{y-8}" width="24" height="15" rx="7" fill="{lens}" stroke="{color}" stroke-width="2.5"/>'
            f'<path d="M97 {y-2} L103 {y-2}" stroke="{color}" stroke-width="2.5"/>'
            f'<path d="M77 {y-4} L83 {y-4}" stroke="#fff" stroke-width="2" opacity="0.6" stroke-linecap="round"/>'
            f'<path d="M107 {y-4} L113 {y-4}" stroke="#fff" stroke-width="2" opacity="0.6" stroke-linecap="round"/>')

T = {  # skin tones
    1: '#f6d3b8', 2: '#eebd94', 3: '#d49a6a', 4: '#a86b43', 5: '#7a4a2c',
}

S = {}

def add(name, label, svg, tone):
    S[name] = (label, svg.replace('SKIN', T[tone]))

# Free to start
add('backpacker', 'Backpacker', bg('#9be7c4', '#3fb68e',
    '<circle cx="160" cy="40" r="14" fill="#fff3b0"/>') +
    body('#f28c38', extra='<path d="M58 160 L72 205 M142 160 L128 205" stroke="#5b3b22" stroke-width="10" stroke-linecap="round"/>'
         '<rect x="48" y="150" width="20" height="40" rx="8" fill="#c0612a" opacity="0.0"/>') +
    head('SKIN', '#5a3825') + face() +
    '<path d="M62 84 Q64 52 100 52 Q136 52 138 84Z" fill="#2f6fd6"/><path d="M62 84 Q40 86 34 94 Q60 92 72 86Z" fill="#2257ad"/>'
    '<circle cx="100" cy="52" r="4" fill="#2257ad"/>', 2)

add('daytripper', 'Day tripper', bg('#ffe29a', '#ffb36b') +
    body('#4fb0c6', collar='#ffffff') +
    head('SKIN', '#2b1d14', 'long') + face() +
    '<ellipse cx="100" cy="72" rx="66" ry="14" fill="#f3d27a"/><path d="M70 72 Q72 40 100 40 Q128 40 130 72Z" fill="#f3d27a"/>'
    '<path d="M70 66 Q100 74 130 66 L130 72 Q100 80 70 72Z" fill="#e5484d"/>', 4)

add('citywalker', 'City walker', bg('#c9d6ff', '#8ea2e8',
    '<rect x="14" y="90" width="22" height="80" fill="#fff" opacity="0.35"/><rect x="40" y="70" width="18" height="100" fill="#fff" opacity="0.3"/>'
    '<rect x="150" y="80" width="26" height="90" fill="#fff" opacity="0.35"/>') +
    body('#2d3142', extra='<path d="M60 150 Q100 175 140 150 L140 160 Q100 185 60 160Z" fill="#e5484d"/>') +
    head('SKIN', '#1d1d24') + face() +
    '<path d="M62 86 Q60 46 100 46 Q140 46 138 86Z" fill="#ffb703"/><rect x="60" y="78" width="80" height="12" rx="6" fill="#fb8500"/>'
    '<circle cx="100" cy="44" r="8" fill="#fb8500"/>', 3)

# Unlocked by badges
add('pilot', 'Pilot', bg('#8fd3fe', '#4a90e2',
    '<ellipse cx="40" cy="160" rx="34" ry="11" fill="#fff" opacity="0.85"/><ellipse cx="165" cy="45" rx="24" ry="8" fill="#fff" opacity="0.85"/>') +
    body('#ffffff', collar='#1f2f4d', extra='<path d="M60 160 L80 160 M120 160 L140 160" stroke="#f2c14e" stroke-width="5"/>'
         '<path d="M98 160 L102 160 L101 200 L99 200Z" fill="#1f2f4d"/>') +
    head('SKIN', '#3b2a20') + face() + shades('#c9a54a', '#2b3a4f') +
    '<path d="M60 78 Q62 46 100 44 Q138 46 140 78Z" fill="#1f2f4d"/><rect x="58" y="72" width="84" height="10" rx="4" fill="#111a2e"/>'
    '<path d="M58 80 Q100 92 142 80 L140 86 Q100 98 60 86Z" fill="#111a2e"/>'
    '<path d="M84 60 L100 66 L116 60 L100 58Z" fill="#f2c14e"/><circle cx="100" cy="61" r="4" fill="#f2c14e"/>', 3)

add('explorer', 'Explorer', bg('#b7e4a8', '#6aa84f',
    '<path d="M0 160 Q40 140 80 160 T160 155 T220 160 L200 200 L0 200Z" fill="#4c8a3a" opacity="0.5"/>') +
    body('#c8a165', collar='#9c7a45', extra='<path d="M72 146 Q100 170 128 146 L126 156 Q100 180 74 156Z" fill="#e5484d"/>') +
    head('SKIN', '#c97b3a') + face() +
    '<ellipse cx="100" cy="76" rx="56" ry="11" fill="#e9d6a8"/><path d="M64 76 Q62 38 100 36 Q138 38 136 76Z" fill="#e9d6a8"/>'
    '<path d="M64 70 Q100 78 136 70 L136 76 Q100 84 64 76Z" fill="#8a6b3c"/>', 1)

add('captain', 'Captain', bg('#7fc8f8', '#2a6fdb',
    '<path d="M0 170 Q25 162 50 170 T100 170 T150 170 T200 170 L200 200 L0 200Z" fill="#fff" opacity="0.25"/>') +
    body('#ffffff', extra=''.join(f'<path d="M{x0} {y} L{x1} {y}" stroke="#1d4e9e" stroke-width="5"/>' for x0, x1, y in
         [(40, 160, 168), (34, 166, 180), (31, 169, 192)])) +
    head('SKIN', '#e8e4dc') + face() +
    '<path d="M76 116 Q100 134 124 116 Q124 128 100 132 Q76 128 76 116Z" fill="#e8e4dc"/>'  # beard
    '<path d="M60 74 Q58 46 100 44 Q142 46 140 74Z" fill="#ffffff" stroke="#d9dee6" stroke-width="2"/>'
    '<rect x="62" y="70" width="76" height="12" rx="4" fill="#1d2a44"/><path d="M64 80 Q100 92 136 80 L134 86 Q100 96 66 86Z" fill="#111a2e"/>'
    '<path d="M100 52 L100 66 M94 56 L106 56 M93 62 Q100 70 107 62" stroke="#f2c14e" stroke-width="2.5" fill="none" stroke-linecap="round"/>', 2)

add('railrider', 'Rail rider', bg('#ffd1a1', '#e8704a',
    '<path d="M0 180 L200 180 M0 190 L200 190" stroke="#7a3b26" stroke-width="3" opacity="0.4"/>') +
    body('#7a1f2b', collar='#f2c14e', extra='<circle cx="86" cy="178" r="3" fill="#f2c14e"/><circle cx="114" cy="178" r="3" fill="#f2c14e"/>') +
    head('SKIN', '#2b1d14', 'curly') + face() +
    '<path d="M62 78 L66 50 Q100 40 134 50 L138 78Z" fill="#7a1f2b"/><rect x="60" y="72" width="80" height="10" rx="3" fill="#4f121b"/>'
    '<path d="M62 80 Q100 92 138 80 L136 86 Q100 96 64 86Z" fill="#2b2b33"/><rect x="88" y="56" width="24" height="10" rx="2" fill="#f2c14e"/>', 5)

add('roadtripper', 'Road tripper', bg('#ffb199', '#ff6a88',
    '<path d="M100 200 L90 120 L110 120Z" fill="#fff" opacity="0.25"/><circle cx="100" cy="70" r="50" fill="#ffd166" opacity="0.45"/>') +
    body('#3a86ff', extra='<path d="M100 150 L100 205" stroke="#2a64c4" stroke-width="3"/><circle cx="100" cy="166" r="2.5" fill="#fff"/><circle cx="100" cy="182" r="2.5" fill="#fff"/>') +
    head('SKIN', '#8b5a2b', 'long') + face() + shades('#e5484d', '#2b2b33') +
    '<path d="M62 74 Q100 50 138 74 L138 82 Q100 62 62 82Z" fill="#e5484d"/><path d="M136 78 L156 70 L150 86Z" fill="#e5484d"/>'
    '<circle cx="78" cy="70" r="2" fill="#fff"/><circle cx="96" cy="64" r="2" fill="#fff"/><circle cx="116" cy="65" r="2" fill="#fff"/>', 2)

add('surfer', 'Surfer', bg('#7ee8fa', '#1fa2c4',
    '<path d="M0 150 Q30 135 60 150 T120 150 T180 150 T240 150 L240 200 L0 200Z" fill="#fff" opacity="0.3"/>'
    '<circle cx="165" cy="40" r="18" fill="#fff3b0"/>') +
    body('#ff7a59', extra='<path d="M60 150 Q100 168 140 150" stroke="#ffd166" stroke-width="9" stroke-dasharray="2 9" fill="none" stroke-linecap="round"/>') +
    head('SKIN', '#f4c96a', 'long') + face() +
    shades('#ffffff', '#ff7a59', 70), 1)

add('mountaineer', 'Mountaineer', bg('#d7ecff', '#8fb8de',
    '<path d="M-10 190 L60 90 L130 190Z" fill="#fff" opacity="0.7"/><path d="M80 200 L150 100 L220 200Z" fill="#fff" opacity="0.5"/>') +
    body('#e5484d', extra='<path d="M100 146 L100 205" stroke="#b3262b" stroke-width="4"/><path d="M68 150 Q100 140 132 150 L132 162 Q100 152 68 162Z" fill="#2d3142"/>') +
    head('SKIN', '#4a2f1f') + face() +
    '<path d="M62 82 Q60 44 100 42 Q140 44 138 82Z" fill="#2a9d8f"/>'
    + ''.join(f'<path d="M{x} 50 L{x} 80" stroke="#21867a" stroke-width="4"/>' for x in (76, 88, 100, 112, 124)) +
    '<rect x="60" y="76" width="80" height="12" rx="6" fill="#f4a261"/><circle cx="100" cy="38" r="10" fill="#f4a261"/>'
    '<rect x="74" y="62" width="52" height="16" rx="8" fill="#ffb703" stroke="#2b2b33" stroke-width="2.5"/>'
    '<path d="M82 66 L92 66" stroke="#fff" stroke-width="2" opacity="0.8" stroke-linecap="round"/>', 3)

add('diver', 'Diver', bg('#48cae4', '#0077b6',
    '<circle cx="40" cy="60" r="6" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/><circle cx="50" cy="40" r="4" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>'
    '<circle cx="160" cy="150" r="5" fill="none" stroke="#fff" stroke-width="2" opacity="0.6"/>'
    '<path d="M150 70 q10 -8 20 0 q-10 8 -20 0Z M170 70 l8 -6 l0 12Z" fill="#ffb703"/>') +
    body('#1d2a44', extra='<path d="M56 160 Q100 150 144 160" stroke="#ffb703" stroke-width="5" fill="none"/>') +
    head('SKIN', '#2b1d14') + face(eyes=False) +
    '<rect x="70" y="84" width="60" height="28" rx="12" fill="#bde7f5" stroke="#ffb703" stroke-width="5"/>'
    f'<circle cx="87" cy="98" r="4" fill="{INK}"/><circle cx="113" cy="98" r="4" fill="{INK}"/>'
    '<path d="M64 96 L58 70 L64 64" stroke="#ff7a59" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    '<rect x="54" y="52" width="12" height="16" rx="4" fill="#ff7a59"/>', 4)

add('foodie', 'Foodie', bg('#ffe8d6', '#ffb4a2',
    '<circle cx="35" cy="45" r="12" fill="#e5484d" opacity="0.5"/><circle cx="168" cy="150" r="10" fill="#ffd166" opacity="0.7"/>') +
    body('#ffffff', extra='<circle cx="88" cy="170" r="3" fill="#2b2b33"/><circle cx="112" cy="170" r="3" fill="#2b2b33"/>'
         '<path d="M70 146 L84 160 L100 150 L116 160 L130 146" stroke="#e5484d" stroke-width="6" fill="none" stroke-linejoin="round"/>') +
    head('SKIN', '#3b2a20') + face() +
    '<path d="M76 118 Q88 112 100 117 Q112 112 124 118 Q112 122 100 119 Q88 122 76 118Z" fill="#3b2a20"/>'
    '<rect x="66" y="58" width="68" height="22" rx="4" fill="#ffffff" stroke="#e6e6e6" stroke-width="2"/>'
    '<circle cx="74" cy="44" r="16" fill="#fff"/><circle cx="100" cy="34" r="20" fill="#fff"/><circle cx="126" cy="44" r="16" fill="#fff"/>', 1)

add('camper', 'Camper', bg('#2d4059', '#1b2838',
    '<circle cx="150" cy="40" r="14" fill="#fff8d6"/><circle cx="160" cy="34" r="12" fill="#2a3a52"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="1.6" fill="#fff"/>' for x, y in [(30, 30), (60, 20), (100, 15), (40, 60), (175, 80), (120, 40)])
    + '<path d="M0 200 L20 150 L40 200Z M160 200 L180 140 L200 200Z" fill="#1f5c3d"/>') +
    body('#6a994e', collar='#386641', extra='<rect x="60" y="164" width="20" height="14" rx="3" fill="#386641"/><rect x="120" y="164" width="20" height="14" rx="3" fill="#386641"/>') +
    head('SKIN', '#6b3e1f') + face() +
    '<ellipse cx="100" cy="74" rx="58" ry="10" fill="#bc8a5f"/><path d="M68 74 L76 42 Q100 34 124 42 L132 74Z" fill="#bc8a5f"/>'
    '<path d="M100 38 L92 60 L100 54 L108 60Z" fill="#9c6b44"/><rect x="68" y="66" width="64" height="7" fill="#6b4226"/>', 3)

add('photographer', 'Photographer', bg('#e0c3fc', '#8ec5fc') +
    body('#2d3142', extra='<path d="M56 150 Q100 200 144 150" stroke="#e5484d" stroke-width="5" fill="none"/>'
         '<rect x="80" y="160" width="40" height="28" rx="6" fill="#1b1f2b"/><circle cx="100" cy="174" r="10" fill="#4f5d75"/>'
         '<circle cx="100" cy="174" r="5" fill="#3d7ea6"/><rect x="84" y="156" width="12" height="6" rx="2" fill="#1b1f2b"/>') +
    head('SKIN', '#c2552d', 'long') + face() +
    '<path d="M58 76 Q64 46 104 48 Q144 52 140 76 Q100 66 58 76Z" fill="#e5484d"/><circle cx="104" cy="46" r="4" fill="#e5484d"/>', 1)

add('globetrotter', 'Globetrotter', bg('#ffd89b', '#19547b',
    '<circle cx="155" cy="50" r="22" fill="none" stroke="#fff" stroke-width="2" opacity="0.5"/>'
    '<path d="M133 50 L177 50 M155 28 Q143 50 155 72 Q167 50 155 28" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>') +
    body('#8d6e63', collar='#ffffff', extra='<path d="M96 156 L104 156 L106 200 L94 200Z" fill="#c0392b"/>') +
    head('SKIN', '#2b1d14') + face() +
    '<ellipse cx="100" cy="76" rx="54" ry="10" fill="#5d4037"/><path d="M68 76 L72 46 Q100 36 128 46 L132 76Z" fill="#5d4037"/>'
    '<path d="M72 46 Q100 56 128 46" stroke="#4e342e" stroke-width="4" fill="none"/>'
    '<rect x="69" y="64" width="62" height="8" fill="#2b2b33"/>', 4)

# Unlocked by rank
add('jetsetter', 'Jet-setter', bg('#f7971e', '#ffd200',
    '<path d="M20 170 L60 150 M140 50 L180 30" stroke="#fff" stroke-width="3" opacity="0.6" stroke-linecap="round"/>') +
    body('#111111', collar='#ffffff', extra='<path d="M90 148 L100 160 L110 148 L106 172 L94 172Z" fill="#c9a54a"/>') +
    head('SKIN', '#111111') + face() + shades('#c9a54a', '#111') +
    '<path d="M60 96 Q58 50 100 48 Q142 50 140 96" stroke="#2b2b33" stroke-width="7" fill="none"/>'
    '<rect x="50" y="86" width="16" height="26" rx="6" fill="#e5484d"/><rect x="134" y="86" width="16" height="26" rx="6" fill="#e5484d"/>', 2)

add('nomad', 'Nomad', bg('#f6d365', '#d4793a',
    '<path d="M0 170 Q50 145 100 165 T200 160 L200 200 L0 200Z" fill="#e8a65d"/>'
    '<circle cx="160" cy="45" r="16" fill="#fff3b0"/>') +
    body('#3d5a80', extra='<path d="M60 146 Q100 170 140 146 L140 164 Q100 186 60 164Z" fill="#ee6c4d"/>') +
    head('SKIN') + face() +
    '<path d="M58 100 Q54 48 100 46 Q146 48 142 100 Q140 80 132 74 Q100 64 68 74 Q60 80 58 100Z" fill="#e0fbfc"/>'
    '<path d="M60 74 Q100 58 140 74" stroke="#98c1d9" stroke-width="5" fill="none"/>'
    '<path d="M58 100 Q56 140 72 150 L76 120 Z M142 100 Q144 140 128 150 L124 120Z" fill="#e0fbfc"/>', 4)

add('legend', 'Legend', bg('#fceabb', '#f8b500',
    ''.join(f'<path d="M100 100 L{x} {y}" stroke="#fff" stroke-width="10" opacity="0.25"/>' for x, y in
            [(0, 0), (100, -20), (200, 0), (220, 100), (200, 200), (0, 200), (-20, 100)])) +
    body('#6a0dad', extra='<path d="M30 205 Q32 160 60 150 L100 205Z M170 205 Q168 160 140 150 L100 205Z" fill="#8e2de2"/>'
         '<path d="M66 148 Q100 164 134 148" stroke="#f2c14e" stroke-width="6" fill="none"/><circle cx="100" cy="166" r="7" fill="#e5484d" stroke="#f2c14e" stroke-width="3"/>') +
    head('SKIN', '#5a3825') + face() +
    '<path d="M64 74 L64 40 L80 56 L100 32 L120 56 L136 40 L136 74Z" fill="#f2c14e" stroke="#c9952a" stroke-width="2.5" stroke-linejoin="round"/>'
    '<circle cx="100" cy="58" r="5" fill="#e5484d"/><circle cx="78" cy="64" r="3.5" fill="#3a86ff"/><circle cx="122" cy="64" r="3.5" fill="#2a9d8f"/>', 3)

for name, (label, svg) in S.items():
    with open(f'{OUT}/skin-{name}.svg', 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">{svg}</svg>')
print(len(S), 'skins')
