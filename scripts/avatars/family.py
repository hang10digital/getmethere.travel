# Run: python3 family.py <svg dir>, then NODE_PATH=$(npm root -g) node render.js <svg dir> assets/avatars/family
# Family avatars: small flat cartoon kids, babies, grown-ups and pets for family members on profiles and trips
# (src/lib/family.ts). Same flat style as skins.py: a head on a soft gradient.
import os, sys
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

INK = '#2b2b33'
T = {1: '#f6d3b8', 2: '#eebd94', 3: '#d49a6a', 4: '#a86b43', 5: '#7a4a2c'}

def bg(a, b, extra=''):
    return (f'<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{a}"/>'
            f'<stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>' + extra)

def eyes(y=104, gap=15, r=4.5):
    return (f'<circle cx="{100-gap}" cy="{y}" r="{r}" fill="{INK}"/><circle cx="{100+gap}" cy="{y}" r="{r}" fill="{INK}"/>'
            f'<circle cx="{101.5-gap}" cy="{y-1.6}" r="1.5" fill="#fff"/><circle cx="{101.5+gap}" cy="{y-1.6}" r="1.5" fill="#fff"/>')

def cheeks(y=116, gap=25):
    return (f'<circle cx="{100-gap}" cy="{y}" r="7" fill="#ff8a8a" opacity="0.4"/>'
            f'<circle cx="{100+gap}" cy="{y}" r="7" fill="#ff8a8a" opacity="0.4"/>')

def smile(y=119, w=9, open_=False):
    if open_:
        return f'<path d="M{100-w} {y} Q100 {y+14} {100+w} {y}Z" fill="#c2414b"/>'
    return f'<path d="M{100-w} {y} Q100 {y+9} {100+w} {y}" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>'

def kid(skin, shirt, hair, style, extra_top='', extra_bg=('#ffe29a', '#ffb36b'), stripe=None):
    # Bigger head, smaller body than the grown-up skins: reads as a child at a glance.
    s = bg(*extra_bg)
    s += f'<path d="M44 205 Q46 160 100 156 Q154 160 156 205Z" fill="{shirt}"/>'
    if stripe:
        s += f'<path d="M48 182 Q100 176 152 182 L153 192 Q100 186 47 192Z" fill="{stripe}"/>'
    s += f'<rect x="90" y="138" width="20" height="22" rx="8" fill="{skin}"/>'
    if style == 'pigtails':
        s += f'<circle cx="52" cy="92" r="16" fill="{hair}"/><circle cx="148" cy="92" r="16" fill="{hair}"/>'
        s += '<circle cx="62" cy="84" r="5" fill="#e5484d"/><circle cx="138" cy="84" r="5" fill="#e5484d"/>'
    if style == 'long':
        s += f'<path d="M58 100 Q56 52 100 50 Q144 52 142 100 L146 150 Q124 144 120 124 L80 124 Q76 144 54 150Z" fill="{hair}"/>'
    s += f'<ellipse cx="57" cy="106" rx="8" ry="10" fill="{skin}"/><ellipse cx="143" cy="106" rx="8" ry="10" fill="{skin}"/>'
    s += f'<circle cx="100" cy="100" r="44" fill="{skin}"/>'
    if style in ('short', 'pigtails', 'long'):
        s += f'<path d="M57 96 Q55 54 100 53 Q145 54 143 96 Q128 72 100 75 Q74 72 57 96Z" fill="{hair}"/>'
    if style == 'curly':
        s += ''.join(f'<circle cx="{x}" cy="{y}" r="13" fill="{hair}"/>' for x, y in
                     [(64, 80), (78, 64), (100, 57), (122, 64), (136, 80), (58, 96), (142, 96)])
    if style == 'spiky':
        s += f'<path d="M58 92 L62 62 L74 74 L82 52 L94 68 L102 48 L112 68 L124 54 L128 74 L140 64 L142 92 Q124 76 100 78 Q76 76 58 92Z" fill="{hair}"/>'
    if style == 'tuft':
        s += f'<path d="M96 58 Q92 44 104 40 Q100 50 108 56Z" fill="{hair}"/>'
    s += eyes() + cheeks() + smile(open_=style in ('spiky', 'pigtails'))
    return s + extra_top

F = {}

def add(name, label, svg):
    F[name] = (label, svg)

# Kids
add('kid-cap', 'Kid in a cap', kid(T[2], '#4fb0c6', '#5a3825', 'short',
    '<path d="M58 86 Q60 48 100 48 Q140 48 142 86Z" fill="#e5484d"/><path d="M58 86 Q34 88 28 96 Q56 94 70 88Z" fill="#c2414b"/>'
    '<circle cx="100" cy="48" r="4" fill="#c2414b"/>', ('#c9f0ff', '#7cc4f5')))
add('kid-pigtails', 'Kid with pigtails', kid(T[1], '#f28c38', '#c9893f', 'pigtails', '', ('#ffe29a', '#ffb36b'), '#fff3c4'))
add('kid-curly', 'Kid with curly hair', kid(T[4], '#9b6bd6', '#2b1d14', 'curly', '', ('#ffd6e0', '#ff9fb8')))
add('kid-spiky', 'Kid with spiky hair', kid(T[3], '#3fb68e', '#1d1d24', 'spiky', '', ('#d7f5c4', '#8fd47a'), '#ffffff'))
add('kid-long', 'Kid with long hair', kid(T[2], '#ffb703', '#7a3e1d', 'long',
    '<path d="M70 62 Q100 50 130 62" stroke="#3fb68e" stroke-width="7" fill="none" stroke-linecap="round"/>', ('#e2d9ff', '#a99af0')))
add('kid-sunhat', 'Kid in a sun hat', kid(T[5], '#e5484d', '#1d1d24', 'short',
    '<ellipse cx="100" cy="70" rx="64" ry="13" fill="#f3d27a"/><path d="M66 70 Q68 36 100 36 Q132 36 134 70Z" fill="#f3d27a"/>'
    '<path d="M66 64 Q100 72 134 64 L134 70 Q100 78 66 70Z" fill="#4fb0c6"/>', ('#9be7c4', '#3fb68e')))
add('kid-beanie', 'Kid in a beanie', kid(T[1], '#2f6fd6', '#e2b04a', 'short',
    '<path d="M58 84 Q58 44 100 44 Q142 44 142 84Z" fill="#9b6bd6"/><rect x="54" y="78" width="92" height="14" rx="7" fill="#7b4fc0"/>'
    '<circle cx="100" cy="40" r="9" fill="#fff"/>', ('#dfe8ff', '#9fb4f0')))
add('kid-goggles', 'Kid with swim goggles', kid(T[4], '#f28c38', '#2b1d14', 'short',
    '<rect x="70" y="64" width="26" height="16" rx="8" fill="#7cd3f5" stroke="#2f6fd6" stroke-width="3"/>'
    '<rect x="104" y="64" width="26" height="16" rx="8" fill="#7cd3f5" stroke="#2f6fd6" stroke-width="3"/>'
    '<path d="M96 72 L104 72" stroke="#2f6fd6" stroke-width="3"/>', ('#bff0ff', '#4fb0c6')))

# Babies: round face, a tuft, a dummy or a bonnet
add('baby-tuft', 'Baby', kid(T[2], '#ffd166', '#c9893f', 'tuft', '', ('#fff3c4', '#ffd6a0')))
add('baby-bonnet', 'Baby in a bonnet', kid(T[4], '#ff9fb8', '#2b1d14', 'none',
    '<path d="M52 108 Q48 48 100 46 Q152 48 148 108 Q140 74 100 72 Q60 74 52 108Z" fill="#ffffff"/>'
    '<path d="M52 108 Q60 130 74 138" stroke="#ff9fb8" stroke-width="5" fill="none" stroke-linecap="round"/>'
    '<path d="M148 108 Q140 130 126 138" stroke="#ff9fb8" stroke-width="5" fill="none" stroke-linecap="round"/>', ('#e8f6ff', '#b9dcf7')))

# Grown-ups who aren't on Getmethere (a grandparent, a nanny)
def grown(skin, shirt, hair, extra='', bgc=('#e6f6ff', '#9ad0ec')):
    s = bg(*bgc)
    s += f'<path d="M30 205 Q32 150 100 144 Q168 150 170 205Z" fill="{shirt}"/>'
    s += f'<rect x="88" y="122" width="24" height="26" rx="8" fill="{skin}"/>'
    s += f'<ellipse cx="63" cy="100" rx="7" ry="9" fill="{skin}"/><ellipse cx="137" cy="100" rx="7" ry="9" fill="{skin}"/>'
    s += f'<circle cx="100" cy="96" r="37" fill="{skin}"/>'
    s += f'<path d="M64 92 Q62 58 100 57 Q138 58 136 92 Q122 74 100 76 Q76 74 64 92Z" fill="{hair}"/>'
    s += (f'<circle cx="87" cy="98" r="4" fill="{INK}"/><circle cx="113" cy="98" r="4" fill="{INK}"/>'
          '<circle cx="78" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/><circle cx="122" cy="110" r="6" fill="#ff8a8a" opacity="0.35"/>'
          f'<path d="M90 113 Q100 122 110 113" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>')
    return s + extra

add('grown-glasses', 'Grown-up with glasses', grown(T[1], '#6b8f71', '#d9d9de',
    f'<circle cx="87" cy="98" r="10" fill="none" stroke="{INK}" stroke-width="2.5"/><circle cx="113" cy="98" r="10" fill="none" stroke="{INK}" stroke-width="2.5"/>'
    f'<path d="M97 98 L103 98" stroke="{INK}" stroke-width="2.5"/>'))
add('grown-bun', 'Grown-up with a bun', grown(T[4], '#e5484d', '#2b1d14', '<circle cx="100" cy="54" r="15" fill="#2b1d14"/>', ('#ffe3c9', '#ffb38a')))
add('grown-beard', 'Grown-up with a beard', grown(T[3], '#2f6fd6', '#5a3825',
    '<path d="M68 104 Q70 140 100 142 Q130 140 132 104 Q126 124 100 124 Q74 124 68 104Z" fill="#5a3825"/>'
    f'<path d="M92 116 Q100 121 108 116" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>', ('#d7f5c4', '#8fd47a')))

# Pets
def dog(fur, ear, spot=None, bgc=('#c9f0ff', '#7cc4f5'), collar='#e5484d'):
    s = bg(*bgc)
    s += f'<path d="M40 205 Q44 150 100 146 Q156 150 160 205Z" fill="{fur}"/>'
    s += f'<rect x="70" y="146" width="60" height="10" rx="5" fill="{collar}"/><circle cx="100" cy="162" r="7" fill="#ffd166"/>'
    s += f'<path d="M52 66 Q36 70 38 120 Q48 128 62 112Z" fill="{ear}"/><path d="M148 66 Q164 70 162 120 Q152 128 138 112Z" fill="{ear}"/>'
    s += f'<ellipse cx="100" cy="100" rx="46" ry="44" fill="{fur}"/>'
    if spot:
        s += f'<ellipse cx="118" cy="88" rx="16" ry="14" fill="{spot}"/>'
    s += f'<ellipse cx="100" cy="122" rx="24" ry="18" fill="#fff" opacity="0.85"/>'
    s += eyes(96, 17, 5)
    s += f'<ellipse cx="100" cy="114" rx="9" ry="6.5" fill="{INK}"/>'
    s += f'<path d="M100 120 L100 128 M92 128 Q100 134 108 128" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    s += '<path d="M96 132 Q100 144 104 132Z" fill="#ff7a8a"/>'
    return s

def cat(fur, inner='#ffb3c0', stripes=None, bgc=('#ffe29a', '#ffb36b'), collar='#2f6fd6'):
    s = bg(*bgc)
    s += f'<path d="M44 205 Q48 154 100 150 Q152 154 156 205Z" fill="{fur}"/>'
    s += f'<rect x="72" y="148" width="56" height="9" rx="4.5" fill="{collar}"/><circle cx="100" cy="163" r="6" fill="#ffd166"/>'
    s += f'<path d="M58 80 L56 34 L92 60Z" fill="{fur}"/><path d="M142 80 L144 34 L108 60Z" fill="{fur}"/>'
    s += f'<path d="M64 70 L62 46 L82 60Z" fill="{inner}"/><path d="M136 70 L138 46 L118 60Z" fill="{inner}"/>'
    s += f'<ellipse cx="100" cy="102" rx="48" ry="44" fill="{fur}"/>'
    if stripes:
        s += f'<path d="M92 60 L96 76 M100 58 L100 78 M108 60 L104 76" stroke="{stripes}" stroke-width="5" stroke-linecap="round"/>'
    s += f'<ellipse cx="82" cy="98" rx="6" ry="8" fill="#3d7a3a"/><ellipse cx="118" cy="98" rx="6" ry="8" fill="#3d7a3a"/>'
    s += f'<ellipse cx="82" cy="98" rx="2" ry="6" fill="{INK}"/><ellipse cx="118" cy="98" rx="2" ry="6" fill="{INK}"/>'
    s += '<path d="M95 114 L105 114 L100 120Z" fill="#ff7a8a"/>'
    s += f'<path d="M100 120 Q94 128 88 124 M100 120 Q106 128 112 124" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    s += f'<path d="M58 112 L80 116 M58 122 L80 120 M142 112 L120 116 M142 122 L120 120" stroke="{INK}" stroke-width="1.6" opacity="0.6"/>'
    return s

add('pet-dog', 'Dog', dog('#c98a4b', '#8a5a2b', None))
add('pet-dog-spot', 'Spotty dog', dog('#f4f1ea', '#3b3b40', '#3b3b40', ('#d7f5c4', '#8fd47a'), '#2f6fd6'))
add('pet-dog-dark', 'Black dog', dog('#3b3b40', '#26262b', None, ('#ffe3c9', '#ffb38a'), '#3fb68e'))
add('pet-cat', 'Ginger cat', cat('#f28c38', stripes='#c9641f'))
add('pet-cat-grey', 'Grey cat', cat('#9aa3ad', bgc=('#e2d9ff', '#a99af0'), collar='#e5484d'))

for name, (label, svg) in F.items():
    with open(os.path.join(OUT, f'{name}.svg'), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">{svg}</svg>')
print(len(F), 'family avatars')
