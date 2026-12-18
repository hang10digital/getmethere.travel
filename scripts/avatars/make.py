# Run: python3 make.py <svg dir>, then NODE_PATH=$(npm root -g) node render.js <svg dir> assets/avatars, then python3 shrink.py on the new PNGs
# Original flat travel illustrations for the profile picture library. Writes SVGs, then renders PNGs.
import os, sys
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

def bg(a, b):
    return f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>'

def stars(pts, c='#fff'):
    return ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" opacity="0.9"/>' for x, y, r in pts)

STARS = [(30,30,1.6),(60,18,1.2),(150,28,1.8),(175,55,1.2),(110,40,1.1),(20,70,1.2),(90,15,1.5),(135,62,1)]

A = {}
A['plane'] = ('Plane', bg('#7cc4f5', '#d9f0ff') +
  '<ellipse cx="55" cy="150" rx="40" ry="14" fill="#fff"/><ellipse cx="80" cy="142" rx="26" ry="16" fill="#fff"/>'
  '<ellipse cx="150" cy="60" rx="30" ry="10" fill="#fff" opacity="0.9"/>'
  '<g transform="rotate(-18 100 100)"><path d="M40 100 Q40 92 52 92 L150 92 Q172 96 172 100 Q172 104 150 108 L52 108 Q40 108 40 100Z" fill="#fff"/>'
  '<path d="M95 96 L70 58 L84 58 L122 96Z" fill="#ff7a59"/><path d="M95 104 L70 142 L84 142 L122 104Z" fill="#e8643f"/>'
  '<path d="M44 96 L36 74 L48 74 L60 96Z" fill="#ff7a59"/>'
  + ''.join(f'<circle cx="{x}" cy="99" r="2.6" fill="#7cc4f5"/>' for x in range(70, 150, 12)) +
  '<path d="M160 96 Q170 98 170 100 L158 100Z" fill="#1f3b57"/></g>')
A['beach'] = ('Beach sunset', bg('#ff9a62', '#ffd27f') +
  '<circle cx="100" cy="118" r="38" fill="#fff3c4"/><rect y="118" width="200" height="40" fill="#2f8fb8"/>'
  '<path d="M0 128 Q25 124 50 128 T100 128 T150 128 T200 128" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>'
  '<path d="M0 150 Q100 135 200 150 L200 200 L0 200Z" fill="#f4cf8e"/>'
  '<path d="M150 150 Q146 110 132 76" stroke="#6b4a2b" stroke-width="7" fill="none" stroke-linecap="round"/>'
  '<path d="M132 76 Q110 66 94 82 Q114 74 132 78Z M132 76 Q120 56 100 56 Q120 62 131 77Z M132 76 Q150 58 170 64 Q150 66 133 78Z M132 76 Q156 76 168 94 Q150 82 133 78Z M132 76 Q136 56 150 46 Q140 60 133 77Z" fill="#2e7d4f" stroke="#2e7d4f" stroke-width="6" stroke-linejoin="round"/>')
A['mountains'] = ('Mountains', bg('#9ad0ec', '#e6f6ff') +
  '<circle cx="150" cy="50" r="16" fill="#ffe082"/>'
  '<path d="M-10 170 L60 70 L130 170Z" fill="#5b7fa3"/><path d="M60 70 L76 93 L66 88 L58 98 L50 90 L44 93Z" fill="#fff"/>'
  '<path d="M60 170 L140 60 L220 170Z" fill="#3f5f80"/><path d="M140 60 L160 88 L148 82 L140 94 L130 84 L121 87Z" fill="#fff"/>'
  '<path d="M0 160 Q50 145 100 160 T200 155 L200 200 L0 200Z" fill="#4c9a5b"/>'
  '<path d="M30 175 L38 150 L46 175Z M44 180 L52 158 L60 180Z M150 178 L158 152 L166 178Z" fill="#2f6b3b"/>')
A['balloon'] = ('Hot air balloon', bg('#ffb38a', '#ffe3c9') +
  '<ellipse cx="45" cy="60" rx="22" ry="8" fill="#fff" opacity="0.8"/><ellipse cx="160" cy="140" rx="26" ry="9" fill="#fff" opacity="0.8"/>'
  '<path d="M100 28 C140 28 150 70 130 100 L112 124 L88 124 L70 100 C50 70 60 28 100 28Z" fill="#e5484d"/>'
  '<path d="M100 28 C116 28 120 70 112 100 L106 124 L94 124 L88 100 C80 70 84 28 100 28Z" fill="#ffd166"/>'
  '<path d="M64 70 Q100 80 136 70" stroke="#fff" stroke-width="3" fill="none" opacity="0.7"/>'
  '<path d="M90 124 L92 140 M110 124 L108 140" stroke="#6b4a2b" stroke-width="2"/>'
  '<rect x="89" y="140" width="22" height="16" rx="3" fill="#8d5a33"/>'
  '<path d="M0 185 Q60 170 120 185 T200 180 L200 200 L0 200Z" fill="#c98b5a" opacity="0.6"/>')
A['compass'] = ('Compass', bg('#1f4e5f', '#2f7a8a') +
  '<circle cx="100" cy="100" r="62" fill="#f3e3c3"/><circle cx="100" cy="100" r="62" fill="none" stroke="#c49a4a" stroke-width="8"/>'
  '<circle cx="100" cy="100" r="48" fill="none" stroke="#c49a4a" stroke-width="1.5" stroke-dasharray="3 5"/>'
  '<path d="M100 52 L112 100 L100 148 L88 100Z" fill="#3a3a3a"/><path d="M100 52 L112 100 L88 100Z" fill="#e5484d"/>'
  '<path d="M52 100 L100 90 L148 100 L100 110Z" fill="#8a7b62" opacity="0.6"/>'
  '<circle cx="100" cy="100" r="6" fill="#c49a4a"/>'
  '<text x="100" y="47" font-family="Arial, sans-serif" font-weight="700" font-size="11" fill="#7a5c22" text-anchor="middle">N</text>')
A['camera'] = ('Camera', bg('#f7c6d9', '#fde8f0') +
  '<rect x="40" y="70" width="120" height="80" rx="14" fill="#2d3142"/><rect x="62" y="58" width="34" height="18" rx="5" fill="#2d3142"/>'
  '<rect x="40" y="90" width="120" height="10" fill="#c8553d"/>'
  '<circle cx="100" cy="112" r="30" fill="#4f5d75"/><circle cx="100" cy="112" r="22" fill="#1b1f2b"/><circle cx="100" cy="112" r="12" fill="#3d7ea6"/><circle cx="93" cy="105" r="4" fill="#fff" opacity="0.8"/>'
  '<circle cx="142" cy="80" r="5" fill="#ffd166"/>')
A['suitcase'] = ('Suitcase', bg('#b8e0d2', '#eaf7f2') +
  '<rect x="80" y="40" width="40" height="20" rx="6" fill="none" stroke="#6b4a2b" stroke-width="7"/>'
  '<rect x="45" y="58" width="110" height="100" rx="14" fill="#e07a5f"/>'
  '<rect x="70" y="58" width="10" height="100" fill="#c8553d"/><rect x="120" y="58" width="10" height="100" fill="#c8553d"/>'
  '<circle cx="98" cy="96" r="11" fill="#f2cc8f"/><rect x="100" y="118" width="30" height="18" rx="3" fill="#81b29a" transform="rotate(-10 115 127)"/>'
  '<circle cx="62" cy="165" r="6" fill="#3d405b"/><circle cx="138" cy="165" r="6" fill="#3d405b"/>')
A['surf'] = ('Surf', bg('#5ec8e5', '#c9f1fb') +
  '<circle cx="155" cy="45" r="18" fill="#ffe082"/>'
  '<path d="M0 120 C40 60 110 50 150 90 C130 80 115 90 120 110 C130 130 170 120 200 110 L200 200 L0 200Z" fill="#1d7fb0"/>'
  '<path d="M0 140 C50 110 110 120 200 135 L200 200 L0 200Z" fill="#145f86"/>'
  '<path d="M150 90 C138 86 128 96 132 106" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>'
  '<path d="M40 120 Q70 105 100 118 Q70 124 40 120Z" fill="#ffd166"/><path d="M48 119 L96 117" stroke="#e07a5f" stroke-width="2"/>')
A['desert'] = ('Desert', bg('#ffcf8b', '#fff0d6') +
  '<circle cx="60" cy="60" r="22" fill="#ff9f43"/>'
  '<path d="M0 140 Q60 100 120 130 T200 120 L200 200 L0 200Z" fill="#e9a35d"/>'
  '<path d="M0 165 Q80 135 200 160 L200 200 L0 200Z" fill="#d48945"/>'
  '<path d="M140 150 L140 92 Q140 84 147 84 Q154 84 154 92 L154 150Z" fill="#3e8e5a"/>'
  '<path d="M140 120 L130 120 Q124 120 124 114 L124 102 Q124 97 129 97 Q134 97 134 102 L134 112 L140 112Z" fill="#3e8e5a"/>'
  '<path d="M154 110 L162 110 L162 98 Q162 93 167 93 Q172 93 172 98 L172 112 Q172 118 166 118 L154 118Z" fill="#3e8e5a"/>')
A['aurora'] = ('Northern lights', bg('#0b1d3a', '#1d3d5c') + stars(STARS) +
  '<path d="M-10 90 C30 40 70 110 110 60 S170 70 210 40 L210 80 C170 110 140 90 110 110 S40 90 -10 130Z" fill="#43e0a1" opacity="0.55"/>'
  '<path d="M-10 70 C40 30 80 80 120 40 S180 50 210 20 L210 45 C170 70 130 70 110 85 S40 70 -10 100Z" fill="#8f7bff" opacity="0.35"/>'
  '<path d="M0 160 L40 120 L70 150 L110 110 L150 150 L180 125 L200 145 L200 200 L0 200Z" fill="#0e2a3f"/>'
  '<path d="M0 175 L200 172 L200 200 L0 200Z" fill="#e8f1f7"/>')
A['lighthouse'] = ('Lighthouse', bg('#8ecae6', '#dff2fb') +
  '<path d="M100 52 L170 30 L170 60Z" fill="#fff6c2" opacity="0.8"/>'
  '<path d="M82 160 L88 64 L112 64 L118 160Z" fill="#fff"/>'
  '<path d="M86 96 L114 96 L115 112 L85 112Z M84 128 L116 128 L117 144 L83 144Z M88 64 L112 64 L113 80 L87 80Z" fill="#e5484d"/>'
  '<rect x="90" y="46" width="20" height="18" fill="#ffd166"/><path d="M86 46 L100 34 L114 46Z" fill="#2d3142"/>'
  '<path d="M40 170 Q60 150 90 156 L120 156 Q150 150 170 170Z" fill="#6c757d"/>'
  '<path d="M0 168 Q50 160 100 168 T200 166 L200 200 L0 200Z" fill="#219ebc"/>')
A['sailboat'] = ('Sailboat', bg('#a0d8ef', '#effaff') +
  '<circle cx="45" cy="45" r="16" fill="#ffe082"/>'
  '<path d="M100 40 L100 130 L50 130Z" fill="#fff"/><path d="M106 52 L106 130 L148 130Z" fill="#ff7a59"/>'
  '<path d="M100 38 L100 136" stroke="#5a3e2b" stroke-width="3"/>'
  '<path d="M48 136 L156 136 L142 154 L62 154Z" fill="#2d3142"/>'
  '<path d="M0 156 Q25 150 50 156 T100 156 T150 156 T200 156 L200 200 L0 200Z" fill="#2a7ab0"/>'
  '<path d="M0 172 Q25 166 50 172 T100 172 T150 172 T200 172 L200 200 L0 200Z" fill="#1d5f8c"/>')
A['camping'] = ('Camping', bg('#14213d', '#2b4a6f') + stars(STARS) +
  '<circle cx="150" cy="45" r="14" fill="#f8f3d4"/><circle cx="156" cy="41" r="12" fill="#14213d"/>'
  '<path d="M0 150 L50 100 L90 140 L130 95 L200 150 L200 200 L0 200Z" fill="#1b3a2f"/>'
  '<path d="M0 160 L200 160 L200 200 L0 200Z" fill="#244d3a"/>'
  '<path d="M60 162 L100 100 L140 162Z" fill="#fca311"/><path d="M100 100 L88 162 L112 162Z" fill="#b5651d"/>'
  '<path d="M150 162 Q156 146 160 152 Q164 142 168 162Z" fill="#ff6b35"/>')
A['city'] = ('City lights', bg('#2b2d6e', '#6c4ab6') + stars(STARS[:5]) +
  '<rect x="10" y="110" width="30" height="90" fill="#1c1d4a"/><rect x="38" y="80" width="28" height="120" fill="#24265e"/>'
  '<rect x="64" y="96" width="26" height="104" fill="#1c1d4a"/><path d="M92 200 L92 60 L102 40 L112 60 L112 200Z" fill="#2e3175"/>'
  '<rect x="114" y="88" width="30" height="112" fill="#1c1d4a"/><rect x="142" y="120" width="26" height="80" fill="#24265e"/><rect x="166" y="100" width="30" height="100" fill="#1c1d4a"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="4" height="5" fill="#ffd166" opacity="{o}"/>' for (x,y,o) in [(16,120,1),(26,134,.7),(44,92,1),(54,108,.8),(44,124,1),(70,106,.7),(80,122,1),(97,74,1),(97,96,.8),(105,118,1),(120,100,1),(132,116,.7),(148,132,1),(172,112,.9),(184,128,1),(172,146,.7),(26,160,1),(54,150,.8),(120,150,1)]))
A['train'] = ('Train', bg('#c7e8c4', '#f2fbf1') +
  '<path d="M0 120 Q50 100 100 115 T200 105 L200 200 L0 200Z" fill="#8cc084"/>'
  '<rect x="0" y="160" width="200" height="6" fill="#6b4a2b"/>'
  '<rect x="30" y="100" width="70" height="56" rx="10" fill="#d1495b"/><rect x="104" y="106" width="66" height="50" rx="8" fill="#edae49"/>'
  '<rect x="40" y="110" width="16" height="16" rx="3" fill="#eaf6ff"/><rect x="62" y="110" width="16" height="16" rx="3" fill="#eaf6ff"/>'
  '<rect x="112" y="116" width="14" height="14" rx="3" fill="#eaf6ff"/><rect x="132" y="116" width="14" height="14" rx="3" fill="#eaf6ff"/><rect x="152" y="116" width="12" height="14" rx="3" fill="#eaf6ff"/>'
  '<path d="M30 140 L18 156 L30 156Z" fill="#d1495b"/><circle cx="86" cy="140" r="4" fill="#fff6c2"/>'
  + ''.join(f'<circle cx="{x}" cy="158" r="5" fill="#2d3142"/>' for x in (46, 84, 118, 156)))
A['globe'] = ('Globe', bg('#ffe5a0', '#fff6da') +
  '<circle cx="100" cy="95" r="58" fill="#3a86ff"/>'
  '<path d="M62 70 Q75 55 92 62 Q100 74 88 84 Q80 96 70 90 Q58 86 62 70Z M110 52 Q130 50 140 66 Q132 74 120 70 Q108 64 110 52Z M104 100 Q120 92 134 104 Q140 124 124 136 Q110 132 112 118 Q100 112 104 100Z M70 112 Q80 108 84 120 Q78 128 70 122Z" fill="#6ac46a"/>'
  '<path d="M100 37 Q150 40 158 95" stroke="#fff" stroke-width="3" fill="none" opacity="0.5"/>'
  '<path d="M100 153 L100 170 M78 174 L122 174" stroke="#8d5a33" stroke-width="6" stroke-linecap="round"/>')
A['pin'] = ('Map pin', bg('#d4f0e8', '#f3fbf8') +
  '<path d="M20 60 L70 44 L130 60 L180 44 L180 156 L130 172 L70 156 L20 172Z" fill="#fefae0"/>'
  '<path d="M70 44 L70 156 M130 60 L130 172" stroke="#e9dfb4" stroke-width="2"/>'
  '<path d="M30 140 Q60 110 90 130 T150 100" stroke="#e07a5f" stroke-width="3" stroke-dasharray="6 5" fill="none"/>'
  '<path d="M150 100 C150 100 128 76 128 62 A22 22 0 0 1 172 62 C172 76 150 100 150 100Z" fill="#e5484d"/><circle cx="150" cy="62" r="8" fill="#fff"/>'
  '<circle cx="30" cy="140" r="5" fill="#2a9d8f"/>')
A['island'] = ('Island', bg('#5fd0d8', '#c8f4f2') +
  '<circle cx="45" cy="45" r="16" fill="#fff3b0"/>'
  '<rect y="120" width="200" height="80" fill="#1fa2b4"/><path d="M0 120 L200 120 L200 126 L0 126Z" fill="#7fe0e8" opacity="0.6"/>'
  '<ellipse cx="110" cy="124" rx="50" ry="12" fill="#f4d58d"/>'
  '<path d="M112 122 Q110 90 100 66" stroke="#7a5230" stroke-width="6" fill="none" stroke-linecap="round"/>'
  '<path d="M100 66 Q80 58 66 72 Q84 66 100 68Z M100 66 Q92 46 74 46 Q92 52 99 67Z M100 66 Q116 48 134 54 Q116 56 101 68Z M100 66 Q122 66 132 82 Q116 72 101 68Z" fill="#2e8b57" stroke="#2e8b57" stroke-width="6" stroke-linejoin="round"/>'
  '<path d="M20 160 Q30 156 40 160 M150 170 Q160 166 170 170" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>')
A['volcano'] = ('Volcano', bg('#ffb4a2', '#ffe5d9') +
  '<path d="M84 60 Q76 40 90 30 Q100 40 96 50 Q110 36 120 46 Q112 60 116 66Z" fill="#b8b8b8" opacity="0.8"/>'
  '<path d="M20 170 L86 72 L114 72 L180 170Z" fill="#6d4c41"/><path d="M86 72 L114 72 L120 82 L108 96 L100 84 L90 100 L80 82Z" fill="#ff7043"/>'
  '<path d="M0 165 Q100 150 200 165 L200 200 L0 200Z" fill="#558b2f"/>')
A['snow'] = ('Snowy peaks', bg('#cfe8ff', '#f4fbff') +
  '<path d="M-10 160 L70 60 L150 160Z" fill="#a9c6e8"/><path d="M70 60 L92 88 L78 82 L70 92 L62 82 L48 88Z" fill="#fff"/>'
  '<path d="M60 170 L135 80 L210 170Z" fill="#7fa4cf"/><path d="M135 80 L155 104 L142 100 L135 110 L127 100 L115 104Z" fill="#fff"/>'
  '<path d="M0 160 Q100 140 200 160 L200 200 L0 200Z" fill="#fff"/>'
  + ''.join(f'<path d="M{x} {y+18} L{x+7} {y} L{x+14} {y+18}Z" fill="#2f6b4f"/>' for x, y in [(20,152),(36,148),(150,150),(166,154)])
  + ''.join(f'<circle cx="{x}" cy="{y}" r="2" fill="#fff"/>' for x, y in [(30,40),(60,30),(120,25),(170,45),(100,55),(180,90),(20,100)]))
A['cablecar'] = ('Cable car', bg('#b3d9ff', '#eaf4ff') +
  '<path d="M0 150 L60 80 L120 150Z M80 160 L150 70 L220 160Z" fill="#6a8caf"/>'
  '<path d="M0 40 L200 90" stroke="#2d3142" stroke-width="2"/>'
  '<path d="M100 65 L100 82" stroke="#2d3142" stroke-width="3"/>'
  '<rect x="74" y="82" width="52" height="44" rx="8" fill="#e5484d"/><rect x="80" y="90" width="18" height="16" rx="3" fill="#eaf6ff"/><rect x="102" y="90" width="18" height="16" rx="3" fill="#eaf6ff"/>'
  '<path d="M0 165 Q100 150 200 165 L200 200 L0 200Z" fill="#5b9e5f"/>')
A['ferris'] = ('Ferris wheel', bg('#ffd6e0', '#fff1f5') +
  '<circle cx="100" cy="90" r="56" fill="none" stroke="#5c4d7d" stroke-width="5"/>'
  + ''.join(f'<path d="M100 90 L{100+56*c:.1f} {90+56*s:.1f}" stroke="#5c4d7d" stroke-width="2"/><circle cx="{100+56*c:.1f}" cy="{90+56*s+8:.1f}" r="8" fill="{col}"/>' for c, s, col in [(1,0,'#ff6b6b'),(0.707,0.707,'#ffd93d'),(0,1,'#6bcB77'),(-0.707,0.707,'#4d96ff'),(-1,0,'#ff6b6b'),(-0.707,-0.707,'#ffd93d'),(0,-1,'#6bcb77'),(0.707,-0.707,'#4d96ff')]) +
  '<path d="M100 90 L76 170 M100 90 L124 170" stroke="#5c4d7d" stroke-width="5"/><circle cx="100" cy="90" r="6" fill="#5c4d7d"/>'
  '<rect y="170" width="200" height="30" fill="#c9b6e4"/>')
A['forest'] = ('Forest', bg('#d8f3dc', '#f4fff6') +
  '<circle cx="150" cy="45" r="15" fill="#ffd166"/>'
  + ''.join(f'<path d="M{x} {y} L{x-w} {y+h} L{x+w} {y+h}Z" fill="{c}"/><path d="M{x} {y+h*0.35} L{x-w*1.2} {y+h*1.4} L{x+w*1.2} {y+h*1.4}Z" fill="{c}"/>' for x, y, w, h, c in [(40,70,22,50,'#40916c'),(100,50,26,60,'#2d6a4f'),(160,74,22,48,'#52b788'),(70,100,18,40,'#1b4332'),(132,96,20,42,'#1b4332')]) +
  '<rect y="175" width="200" height="25" fill="#74c69d"/>')
A['passport'] = ('Passport', bg('#ffe0b5', '#fff5e6') +
  '<rect x="58" y="40" width="84" height="120" rx="8" fill="#264653" transform="rotate(-6 100 100)"/>'
  '<g transform="rotate(-6 100 100)"><circle cx="100" cy="92" r="22" fill="none" stroke="#e9c46a" stroke-width="3"/>'
  '<path d="M78 92 L122 92 M100 70 Q88 92 100 114 Q112 92 100 70" stroke="#e9c46a" stroke-width="2" fill="none"/>'
  '<rect x="78" y="128" width="44" height="5" rx="2" fill="#e9c46a"/></g>'
  '<rect x="120" y="120" width="44" height="30" rx="3" fill="#e76f51" transform="rotate(12 142 135)"/>')

# Locked illustrations: unlock with a rank or a badge (LOCKED_ILLUSTRATIONS in src/lib/avatars.ts). Kept out of
# `order`'s first 24 so the default picture picked from a user id never changes.
A['gondola'] = ('Venice gondola', bg('#ffcf99', '#ffeedd') +
  '<rect x="0" y="60" width="44" height="100" fill="#e9a178"/><rect x="40" y="40" width="40" height="120" fill="#f4c095"/>'
  '<rect x="130" y="50" width="34" height="110" fill="#e07a5f"/><rect x="160" y="74" width="40" height="86" fill="#f2cc8f"/>'
  + ''.join(f'<path d="M{x} {y} L{x} {y-10} Q{x+5} {y-16} {x+10} {y-10} L{x+10} {y}Z" fill="#7a4a2c" opacity="0.7"/>' for x, y in [(12,90),(52,70),(64,110),(140,84),(172,100),(16,130)]) +
  '<rect y="150" width="200" height="50" fill="#2a9d8f"/>'
  '<path d="M0 160 Q25 156 50 160 T100 160 T150 160 T200 160" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>'
  '<path d="M30 160 Q100 178 170 160 Q178 150 186 140 Q176 170 100 176 Q40 176 30 160Z" fill="#1d1d24"/>'
  '<path d="M116 158 L150 104" stroke="#8b5a2b" stroke-width="3"/>'
  '<circle cx="110" cy="128" r="7" fill="#f2c9a0"/><rect x="104" y="135" width="12" height="22" rx="3" fill="#fff"/>'
  + ''.join(f'<path d="M104 {y} L116 {y}" stroke="#e63946" stroke-width="2.5"/>' for y in (140, 146, 152)) +
  '<ellipse cx="110" cy="121" rx="10" ry="3" fill="#f3d27a"/><rect x="104" y="115" width="12" height="6" fill="#f3d27a"/>')
A['campervan'] = ('Camper van', bg('#ffd166', '#fff3c4') +
  '<circle cx="150" cy="50" r="22" fill="#ff9f1c"/>'
  '<path d="M0 140 Q60 120 120 138 T200 130 L200 200 L0 200Z" fill="#e9c46a"/>'
  '<rect y="160" width="200" height="40" fill="#6c757d"/><path d="M0 178 L200 178" stroke="#fff" stroke-width="3" stroke-dasharray="16 12"/>'
  '<rect x="40" y="104" width="120" height="56" rx="16" fill="#e5e5e5"/><rect x="40" y="104" width="120" height="26" rx="14" fill="#2a9d8f"/>'
  '<rect x="40" y="122" width="120" height="8" fill="#2a9d8f"/>'
  '<rect x="54" y="110" width="26" height="16" rx="4" fill="#bde0fe"/><rect x="88" y="110" width="26" height="16" rx="4" fill="#bde0fe"/><rect x="122" y="110" width="26" height="16" rx="4" fill="#bde0fe"/>'
  '<path d="M60 96 L140 96 L146 104 L54 104Z" fill="#6c757d"/><rect x="74" y="88" width="56" height="8" rx="3" fill="#f4a261"/>'
  '<circle cx="70" cy="160" r="13" fill="#2b2b33"/><circle cx="70" cy="160" r="5" fill="#ced4da"/><circle cx="132" cy="160" r="13" fill="#2b2b33"/><circle cx="132" cy="160" r="5" fill="#ced4da"/>'
  '<circle cx="155" cy="140" r="4" fill="#ffd166"/>')
A['treasure'] = ('Treasure map', bg('#7cc6c0', '#bde6e1') +
  '<path d="M24 40 L176 32 L170 168 L30 172Z" fill="#f3e3c3" stroke="#c49a4a" stroke-width="3"/>'
  '<path d="M60 80 Q80 60 100 76 Q122 92 116 120 Q100 136 76 128 Q54 116 60 80Z" fill="#a7c957" opacity="0.7"/>'
  '<path d="M44 150 Q70 140 80 110 T130 80 T150 60" stroke="#e5484d" stroke-width="3" stroke-dasharray="6 5" fill="none"/>'
  '<path d="M142 52 L158 68 M158 52 L142 68" stroke="#e5484d" stroke-width="5" stroke-linecap="round"/>'
  '<circle cx="146" cy="138" r="18" fill="none" stroke="#7a5c22" stroke-width="2"/><path d="M146 116 L150 138 L146 160 L142 138Z" fill="#7a5c22"/>'
  '<rect x="30" y="150" width="40" height="28" rx="4" fill="#8b5a2b"/><path d="M30 158 L70 158" stroke="#f2c14e" stroke-width="3"/><rect x="46" y="154" width="8" height="10" rx="2" fill="#f2c14e"/>')
A['pyramids'] = ('Pyramids', bg('#ffb347', '#ffe5b4') +
  '<circle cx="150" cy="50" r="20" fill="#fff3c4"/>'
  '<path d="M20 160 L80 70 L140 160Z" fill="#e9b872"/><path d="M80 70 L140 160 L100 160Z" fill="#c9954c"/>'
  '<path d="M110 160 L150 100 L190 160Z" fill="#e9b872"/><path d="M150 100 L190 160 L164 160Z" fill="#c9954c"/>'
  '<path d="M0 156 Q100 146 200 156 L200 200 L0 200Z" fill="#f4d58d"/>'
  '<path d="M30 180 q6 -8 12 0 q6 -8 12 0" stroke="#8b5a2b" stroke-width="3" fill="none"/>'
  '<path d="M150 182 l10 -10 l6 4 l6 -6" stroke="#6b4a2b" stroke-width="2" fill="none"/>')
A['cruiseship'] = ('Cruise ship', bg('#7fd1ff', '#d7f2ff') +
  '<ellipse cx="50" cy="44" rx="26" ry="8" fill="#fff"/>'
  '<rect y="140" width="200" height="60" fill="#1d6fa3"/>'
  '<path d="M20 120 L190 120 L172 152 L38 152Z" fill="#fff"/><path d="M28 136 L184 136" stroke="#1d3557" stroke-width="6"/>'
  '<rect x="50" y="98" width="120" height="22" rx="3" fill="#fff"/><rect x="70" y="80" width="84" height="18" rx="3" fill="#fff"/>'
  + ''.join(f'<circle cx="{x}" cy="109" r="3" fill="#457b9d"/>' for x in range(58, 166, 10))
  + ''.join(f'<rect x="{x}" y="86" width="6" height="6" fill="#457b9d"/>' for x in range(78, 150, 12)) +
  '<rect x="112" y="58" width="16" height="22" fill="#e63946"/><rect x="112" y="58" width="16" height="6" fill="#1d1d24"/>'
  '<path d="M0 160 Q25 154 50 160 T100 160 T150 160 T200 160" stroke="#fff" stroke-width="2.5" fill="none" opacity="0.6"/>')
A['privatejet'] = ('Private jet', bg('#ff9a8b', '#ffd3a5') +
  '<circle cx="60" cy="140" r="30" fill="#fff3c4" opacity="0.8"/>'
  '<ellipse cx="40" cy="170" rx="50" ry="14" fill="#fff" opacity="0.9"/><ellipse cx="160" cy="176" rx="60" ry="14" fill="#fff" opacity="0.9"/>'
  '<g transform="rotate(-12 100 90)"><path d="M30 92 Q30 82 46 82 L156 82 Q182 86 182 92 Q182 98 156 102 L46 102 Q30 102 30 92Z" fill="#fff"/>'
  '<path d="M92 92 L74 124 L90 124 L120 96Z" fill="#c9a54a"/><path d="M36 84 L26 60 L40 60 L56 84Z" fill="#c9a54a"/>'
  + ''.join(f'<circle cx="{x}" cy="90" r="2.6" fill="#264653"/>' for x in range(70, 150, 14)) +
  '<path d="M60 96 L170 96" stroke="#c9a54a" stroke-width="2"/><path d="M164 86 Q176 88 178 92 L162 92Z" fill="#264653"/></g>')
A['caravan'] = ('Desert caravan', bg('#2b2d64', '#d4793a') + stars(STARS[:6]) +
  '<path d="M150 30 A18 18 0 1 0 168 56 A14 14 0 1 1 150 30Z" fill="#fff3c4"/>'
  '<path d="M0 150 Q50 120 100 140 T200 130 L200 200 L0 200Z" fill="#c9773a"/>'
  '<path d="M0 170 Q80 150 200 172 L200 200 L0 200Z" fill="#a85d2a"/>'
  + ''.join(
    f'<g transform="translate({x} {y}) scale({k})"><path d="M0 0 Q2 -14 14 -14 Q20 -28 28 -14 Q34 -12 36 -6 L44 -22 Q46 -28 52 -28 L58 -25 L56 -21 L50 -21 L42 0 Q40 6 34 8 L35 26 L31 26 L29 9 L13 9 L11 26 L7 26 L8 8 Q-2 6 0 0Z" fill="#3d2c1e"/><path d="M-1 2 Q-6 10 -4 16" stroke="#3d2c1e" stroke-width="2" fill="none"/></g>'
    for x, y, k in [(30, 128, 1.1), (90, 138, 1.0), (146, 130, 0.9)]))
A['rocket'] = ('Rocket', bg('#0b0c2a', '#3c1053') + stars(STARS) +
  '<circle cx="40" cy="160" r="30" fill="#4cc9f0" opacity="0.5"/><circle cx="160" cy="40" r="10" fill="#f4a261"/>'
  '<g transform="rotate(30 100 100)"><path d="M100 26 Q124 50 122 110 L78 110 Q76 50 100 26Z" fill="#f1f3f5"/>'
  '<path d="M100 26 Q112 38 116 54 L84 54 Q88 38 100 26Z" fill="#e63946"/>'
  '<circle cx="100" cy="76" r="11" fill="#4cc9f0" stroke="#adb5bd" stroke-width="4"/>'
  '<path d="M78 92 L62 122 L80 114Z M122 92 L138 122 L120 114Z" fill="#e63946"/>'
  '<path d="M84 112 Q100 160 116 112Z" fill="#ffd166"/><path d="M90 112 Q100 140 110 112Z" fill="#ff7b00"/></g>')
A['trophy'] = ('Golden trophy', bg('#fceabb', '#f8b500') +
  ''.join(f'<path d="M100 90 L{x} {y}" stroke="#fff" stroke-width="10" opacity="0.25"/>' for x, y in [(0,0),(100,-20),(200,0),(220,90),(0,90)]) +
  '<path d="M64 40 L136 40 Q136 104 100 110 Q64 104 64 40Z" fill="#f2c14e" stroke="#c9952a" stroke-width="3"/>'
  '<path d="M64 52 Q40 52 44 74 Q48 90 70 92 M136 52 Q160 52 156 74 Q152 90 130 92" stroke="#c9952a" stroke-width="6" fill="none"/>'
  '<rect x="92" y="108" width="16" height="22" fill="#c9952a"/><rect x="72" y="130" width="56" height="12" rx="3" fill="#f2c14e"/>'
  '<rect x="64" y="142" width="72" height="24" rx="4" fill="#6a0dad"/>'
  '<path d="M100 56 L105 68 L118 69 L108 77 L111 90 L100 83 L89 90 L92 77 L82 69 L95 68Z" fill="#fff8e1"/>'
  '<path d="M76 48 Q78 70 88 86" stroke="#fff" stroke-width="4" opacity="0.5" fill="none" stroke-linecap="round"/>')
A['giraffe'] = ('Giraffe', bg('#ffcf7a', '#ffe9c2') +
  '<circle cx="150" cy="60" r="22" fill="#fff3c4"/>'
  '<path d="M0 170 Q100 150 200 170 L200 200 L0 200Z" fill="#c0803a"/>'
  '<path d="M150 170 L154 120 L158 170Z" fill="#3d2c1e"/><ellipse cx="154" cy="118" rx="28" ry="7" fill="#3d2c1e"/>'
  '<path d="M70 176 L72 140 M80 176 L80 140 M104 176 L102 140 M112 176 L112 140" stroke="#e9a84c" stroke-width="7" stroke-linecap="round"/>'
  '<ellipse cx="92" cy="134" rx="30" ry="16" fill="#f4b860"/>'
  '<path d="M108 128 L120 60 L132 60 L122 132Z" fill="#f4b860"/>'
  '<ellipse cx="132" cy="56" rx="16" ry="9" fill="#f4b860" transform="rotate(20 132 56)"/>'
  '<path d="M122 48 L120 38 M130 46 L130 36" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/>'
  '<circle cx="134" cy="52" r="2.5" fill="#2b2b33"/><ellipse cx="144" cy="60" rx="4" ry="3" fill="#e0a050"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#a0612a"/>' for x, y, r in [(80,130,5),(96,126,6),(108,138,4),(84,142,4),(118,100,4),(122,82,3.5),(116,118,4),(124,68,3)]))
A['castle'] = ('Fairytale castle', bg('#cdb4db', '#ffe5ec') +
  '<ellipse cx="40" cy="50" rx="24" ry="8" fill="#fff" opacity="0.8"/>'
  '<path d="M0 170 Q100 150 200 170 L200 200 L0 200Z" fill="#80b918"/>'
  '<rect x="60" y="90" width="80" height="76" fill="#f1f3f5"/>'
  + ''.join(f'<rect x="{x}" y="84" width="10" height="10" fill="#f1f3f5"/>' for x in (60, 78, 96, 114, 130)) +
  '<rect x="44" y="70" width="24" height="96" fill="#e9ecef"/><rect x="132" y="70" width="24" height="96" fill="#e9ecef"/>'
  '<rect x="88" y="54" width="24" height="60" fill="#e9ecef"/>'
  '<path d="M40 72 L56 36 L72 72Z M128 72 L144 36 L160 72Z" fill="#7b2cbf"/><path d="M84 56 L100 16 L116 56Z" fill="#9d4edd"/>'
  '<path d="M100 16 L100 6 L112 10 L100 14" fill="#e63946" stroke="#e63946" stroke-width="1"/>'
  '<path d="M88 166 L88 140 Q100 126 112 140 L112 166Z" fill="#8b5a2b"/>'
  '<rect x="52" y="96" width="8" height="12" rx="4" fill="#5a189a"/><rect x="140" y="96" width="8" height="12" rx="4" fill="#5a189a"/><rect x="96" y="76" width="8" height="12" rx="4" fill="#5a189a"/>')
A['igloo'] = ('Igloo', bg('#90caf9', '#e3f2fd') +
  '<path d="M-10 90 C30 50 70 110 110 70 S170 80 210 50 L210 80 C170 110 140 90 110 110 S40 90 -10 120Z" fill="#43e0a1" opacity="0.35"/>'
  '<path d="M0 160 Q100 146 200 160 L200 200 L0 200Z" fill="#fff"/>'
  '<path d="M40 162 Q40 92 100 92 Q160 92 160 162Z" fill="#f8fbff" stroke="#bcd4ea" stroke-width="2"/>'
  '<path d="M44 140 L156 140 M50 118 L150 118 M66 100 L134 100 M80 100 L76 118 M120 100 L124 118 M64 118 L60 140 M100 118 L100 140 M136 118 L140 140" stroke="#bcd4ea" stroke-width="2"/>'
  '<path d="M84 162 L84 146 Q100 128 116 146 L116 162Z" fill="#5c7fa3"/>'
  '<g transform="translate(160 150)"><ellipse cx="0" cy="0" rx="12" ry="10" fill="#2b2b33"/><ellipse cx="0" cy="3" rx="7" ry="7" fill="#fff"/><circle cx="0" cy="-12" r="7" fill="#2b2b33"/><path d="M-2 -11 L-8 -9 L-2 -8Z" fill="#ff9f1c"/><circle cx="2" cy="-13" r="1.3" fill="#fff"/></g>')
# More badge-locked illustrations (PR: more unlockables). One per badge track, level in LOCKED_ILLUSTRATIONS.
A['waterfall'] = ('Waterfall', bg('#a8e6cf', '#e8fff4') +
  '<path d="M0 60 L60 60 L60 200 L0 200Z" fill="#6b8f71"/><path d="M140 50 L200 50 L200 200 L140 200Z" fill="#5a7d60"/>'
  '<path d="M0 60 Q30 44 60 60 M140 50 Q170 36 200 50" stroke="#3f7d4f" stroke-width="16" fill="none"/>'
  '<path d="M60 58 L140 50 L140 170 L60 170Z" fill="#7fd3f5"/>'
  + ''.join(f'<path d="M{x} 56 L{x} 168" stroke="#fff" stroke-width="{w}" opacity="0.7"/>' for x, w in [(72,3),(88,5),(104,3),(118,6),(132,3)]) +
  '<ellipse cx="100" cy="172" rx="70" ry="14" fill="#4fb3e0"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity="0.85"/>' for x, y, r in [(66,166,9),(84,162,11),(104,164,12),(124,162,10),(140,166,8)]) +
  '<path d="M0 182 Q100 168 200 182 L200 200 L0 200Z" fill="#3f8f5b"/>'
  '<path d="M70 120 A40 40 0 0 1 130 120" stroke="#ff9aa2" stroke-width="3" fill="none" opacity="0.6"/><path d="M74 124 A36 36 0 0 1 126 124" stroke="#ffd166" stroke-width="3" fill="none" opacity="0.6"/>')
A['onsen'] = ('Hot spring', bg('#c9d6ff', '#f1f4ff') +
  '<path d="M-10 110 L50 50 L110 110Z" fill="#8ea6c9"/><path d="M50 50 L62 62 L54 60 L50 66 L44 60 L38 62Z" fill="#fff"/>'
  '<path d="M80 110 L150 40 L220 110Z" fill="#7189b0"/><path d="M150 40 L164 54 L156 52 L150 58 L142 52 L136 54Z" fill="#fff"/>'
  '<path d="M0 108 L200 108 L200 200 L0 200Z" fill="#e3e9f5"/>'
  + ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#9aa5b1"/>' for x, y, rx, ry in [(30,150,22,14),(170,148,24,15),(56,178,18,11),(146,180,20,12),(100,186,22,10)]) +
  '<ellipse cx="100" cy="152" rx="62" ry="24" fill="#5fc6d6"/><ellipse cx="96" cy="148" rx="36" ry="9" fill="#fff" opacity="0.35"/>'
  + ''.join(f'<path d="M{x} 128 q-8 -10 0 -20 q8 -10 0 -20" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>' for x in (78, 100, 122)) +
  '<circle cx="132" cy="146" r="9" fill="#d9a07a"/><path d="M122 150 Q132 158 142 150" fill="#5fc6d6"/><rect x="125" y="134" width="14" height="5" rx="2" fill="#fff"/>')
A['ruins'] = ('Ancient ruins', bg('#ffb385', '#ffe2c2') +
  '<circle cx="155" cy="45" r="18" fill="#fff3c4"/>'
  '<path d="M0 168 Q100 156 200 168 L200 200 L0 200Z" fill="#d9b26f"/>'
  '<path d="M36 70 L164 70 L100 44Z" fill="#fbf1dc"/><rect x="34" y="70" width="132" height="10" fill="#d9bf8c"/>'
  + ''.join(f'<rect x="{x}" y="80" width="14" height="{h}" fill="#fbf1dc"/><path d="M{x+4} 84 L{x+4} {78+h} M{x+10} 84 L{x+10} {78+h}" stroke="#cdb48a" stroke-width="1.5"/>' for x, h in [(42,86),(70,86),(116,86),(144,86)]) +
  '<rect x="93" y="120" width="14" height="46" fill="#fbf1dc"/><rect x="88" y="114" width="24" height="7" fill="#d9bf8c"/>'
  '<rect x="30" y="164" width="140" height="8" fill="#d9bf8c"/>'
  '<rect x="128" y="174" width="30" height="10" rx="2" fill="#d9bf8c" transform="rotate(-8 143 179)"/>'
  '<path d="M44 176 q6 -10 10 0 M60 178 q4 -8 8 0" stroke="#7a9a4a" stroke-width="3" fill="none"/>')
A['pagoda'] = ('Pagoda', bg('#ffb7c5', '#fff0f3') +
  '<circle cx="100" cy="70" r="40" fill="#ff7b7b" opacity="0.5"/>'
  '<path d="M0 172 Q100 160 200 172 L200 200 L0 200Z" fill="#7cb07a"/>'
  + ''.join(f'<rect x="{100-w/2+8}" y="{y}" width="{w-16}" height="{h}" fill="#c1121f"/><path d="M{100-w/2-8} {y} Q100 {y-12} {100+w/2+8} {y} L{100+w/2-4} {y+6} L{100-w/2+4} {y+6}Z" fill="#3d2c3e"/>' for y, w, h in [(140,96,30),(112,80,28),(86,64,26),(62,50,24)]) +
  '<path d="M100 36 L100 62" stroke="#c9a54a" stroke-width="3"/><circle cx="100" cy="38" r="4" fill="#c9a54a"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="6" height="10" fill="#ffd166"/>' for x, y in [(97,150),(97,122),(97,95),(97,70)]) +
  ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity="0.9"/>' for x, y, r in [(30,40,3),(46,60,2.5),(166,52,3),(178,96,2.5),(22,110,2),(150,130,2)]) +
  '<path d="M10 80 Q30 60 40 90 M160 150 Q180 130 196 156" stroke="#5c3d2e" stroke-width="4" fill="none"/>'
  '<circle cx="18" cy="76" r="10" fill="#ff8fab"/><circle cx="36" cy="86" r="8" fill="#ffb3c6"/><circle cx="176" cy="140" r="10" fill="#ff8fab"/>')
A['iceberg'] = ('Glacier', bg('#a0d8ef', '#e8f7ff') +
  '<path d="M-10 120 L40 60 L70 90 L110 40 L150 84 L170 66 L210 120Z" fill="#fff"/>'
  '<path d="M40 60 L56 120 L-10 120Z M110 40 L120 120 L70 90Z M170 66 L176 120 L150 84Z" fill="#cfe9f7"/>'
  '<rect y="118" width="200" height="82" fill="#2b7fb8"/>'
  '<path d="M60 118 L84 92 L110 104 L132 86 L152 118Z" fill="#f4fbff"/><path d="M84 92 L96 118 L60 118Z M132 86 L138 118 L110 104Z" fill="#cfe9f7"/>'
  '<path d="M60 120 L152 120 L136 170 L80 168Z" fill="#7ec8e3" opacity="0.6"/>'
  '<path d="M0 140 Q25 135 50 140 T100 140 T150 140 T200 140" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>'
  '<g transform="translate(160 150)"><ellipse cx="0" cy="0" rx="14" ry="5" fill="#d9d9d9"/><path d="M-12 -2 L12 -2 L8 -12 L-6 -12Z" fill="#e63946"/></g>')
A['canyon'] = ('Canyon', bg('#ffcc80', '#fff0d6') +
  '<circle cx="100" cy="56" r="20" fill="#fff3c4"/>'
  '<path d="M0 70 L40 70 L48 90 L70 92 L76 120 L84 200 L0 200Z" fill="#d1603d"/>'
  '<path d="M200 64 L160 64 L150 86 L130 90 L124 120 L116 200 L200 200Z" fill="#b84a2a"/>'
  '<path d="M0 104 L60 104 M0 136 L72 136 M140 100 L200 100 M128 134 L200 134" stroke="#9c3d22" stroke-width="3" opacity="0.6"/>'
  '<path d="M76 120 L124 120 L116 200 L84 200Z" fill="#e8885a"/>'
  '<path d="M96 120 Q92 150 104 170 Q110 186 98 200 L106 200 Q118 186 112 168 Q100 150 104 120Z" fill="#3fa7c9"/>'
  '<path d="M30 60 l4 -16 l4 16 M170 54 l4 -14 l4 14" stroke="#4f7a3a" stroke-width="4" stroke-linecap="round"/>'
  '<path d="M60 40 q6 -6 12 0 q6 -6 12 0" stroke="#3d2c1e" stroke-width="2" fill="none"/>')
A['cave'] = ('Cave', bg('#3a2f4a', '#5b4a6e') +
  '<path d="M0 0 L200 0 L200 200 L0 200Z M30 200 Q20 90 100 70 Q180 90 170 200Z" fill="#2a2236" fill-rule="evenodd"/>'
  '<path d="M30 200 Q20 90 100 70 Q180 90 170 200Z" fill="#4a3d5e"/>'
  + ''.join(f'<path d="M{x} {y} L{x+6} {y} L{x+3} {y+l}Z" fill="#6c5a80"/>' for x, y, l in [(50,96,24),(72,78,30),(96,70,20),(118,76,34),(140,88,22),(156,106,18)]) +
  '<path d="M30 200 Q100 176 170 200Z" fill="#2f6f8f"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#9ef5ff" opacity="0.9"/>' for x, y, r in [(64,124,2),(80,110,1.6),(120,116,2.2),(136,132,1.6),(100,104,1.8),(150,150,2),(54,150,1.6),(110,140,1.4),(90,130,1.6)]) +
  '<g transform="translate(86 160)"><circle cx="0" cy="-26" r="7" fill="#f2c9a0"/><path d="M-7 -30 Q0 -40 7 -30Z" fill="#ffd166"/><circle cx="0" cy="-34" r="2.5" fill="#fff8c4"/><rect x="-7" y="-19" width="14" height="22" rx="4" fill="#e07a5f"/></g>'
  '<path d="M86 126 L160 96 L160 150Z" fill="#fff8c4" opacity="0.18"/>')
A['steamtrain'] = ('Steam train', bg('#b7e4c7', '#f0fff4') +
  '<path d="M0 140 Q50 110 100 130 T200 120 L200 200 L0 200Z" fill="#74c69d"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity="{o}"/>' for x, y, r, o in [(62,70,12,0.95),(76,54,16,0.9),(98,40,20,0.8),(128,32,22,0.7),(160,30,20,0.55)]) +
  '<rect y="166" width="200" height="6" fill="#6b4a2b"/>'
  + ''.join(f'<rect x="{x}" y="170" width="8" height="8" fill="#8b5a2b"/>' for x in range(4, 200, 18)) +
  '<rect x="40" y="110" width="80" height="40" rx="6" fill="#1d3557"/><rect x="104" y="92" width="40" height="58" rx="4" fill="#e63946"/>'
  '<rect x="112" y="100" width="24" height="18" rx="3" fill="#fff3c4"/><rect x="100" y="86" width="48" height="8" rx="2" fill="#1d1d24"/>'
  '<rect x="56" y="88" width="14" height="24" fill="#1d1d24"/><path d="M52 84 L74 84 L70 92 L56 92Z" fill="#1d1d24"/>'
  '<path d="M40 150 L28 150 L34 136 L40 136Z" fill="#c9a54a"/><circle cx="36" cy="122" r="6" fill="#ffd166"/>'
  + ''.join(f'<circle cx="{x}" cy="154" r="{r}" fill="#2b2b33"/><circle cx="{x}" cy="154" r="{r*0.4:.1f}" fill="#c9a54a"/>' for x, r in [(60,12),(90,12),(126,10)]) +
  '<path d="M60 154 L126 154" stroke="#adb5bd" stroke-width="3"/>')
A['nighttrain'] = ('Night train', bg('#14213d', '#3d5a80') + stars(STARS) +
  '<path d="M150 30 A18 18 0 1 0 168 56 A14 14 0 1 1 150 30Z" fill="#fff3c4"/>'
  '<path d="M0 150 L40 110 L80 140 L130 96 L200 150 L200 200 L0 200Z" fill="#253a5e"/>'
  '<rect y="166" width="200" height="4" fill="#8d99ae"/>'
  + ''.join(f'<rect x="{x}" y="128" width="58" height="34" rx="6" fill="#98c1d9"/>' + ''.join(f'<rect x="{x+6+i*17}" y="134" width="12" height="12" rx="2" fill="#ffd166"/>' for i in range(3)) + f'<rect x="{x}" y="150" width="58" height="4" fill="#ee6c4d"/>' for x in (-20, 42, 104)) +
  '<path d="M166 128 L196 128 Q212 132 212 162 L166 162Z" fill="#ee6c4d"/><rect x="172" y="134" width="16" height="12" rx="2" fill="#fff3c4"/>'
  + ''.join(f'<circle cx="{x}" cy="164" r="4" fill="#1d1d24"/>' for x in (-6, 26, 56, 88, 118, 150, 176, 198)) +
  '<path d="M60 140 L64 136 L68 140" stroke="#3d5a80" stroke-width="1.5" fill="none"/>')
A['reef'] = ('Coral reef', bg('#48cae4', '#023e8a') +
  ''.join(f'<path d="M{x} 0 L{x+20} 0 L{x+60} 120 L{x+50} 120Z" fill="#fff" opacity="0.08"/>' for x in (10, 70, 130)) +
  '<path d="M0 170 Q100 156 200 170 L200 200 L0 200Z" fill="#e9c46a"/>'
  '<path d="M30 172 L30 140 M30 150 L20 132 M30 156 L42 136 M20 132 L16 122 M42 136 L48 126" stroke="#ff6b6b" stroke-width="7" stroke-linecap="round" fill="none"/>'
  '<path d="M150 172 Q146 140 156 120 M156 140 Q170 132 172 116" stroke="#c77dff" stroke-width="6" stroke-linecap="round" fill="none"/>'
  '<ellipse cx="96" cy="168" rx="20" ry="12" fill="#f4a261"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="3" fill="#e76f51"/>' for x, y in [(86,162),(96,158),(106,162),(92,170),(102,170)]) +
  '<path d="M180 172 q-4 -20 4 -34 q-8 18 -2 34 M188 172 q2 -16 10 -26" stroke="#2a9d8f" stroke-width="4" fill="none"/>'
  '<g transform="translate(70 80)"><ellipse cx="0" cy="0" rx="20" ry="12" fill="#ff9f1c"/><path d="M-6 -11 L-6 11 M6 -11 L6 11" stroke="#fff" stroke-width="4"/><path d="M18 0 L32 -10 L32 10Z" fill="#ff9f1c"/><circle cx="-12" cy="-3" r="2.5" fill="#1d1d24"/></g>'
  '<g transform="translate(140 64) scale(-0.7 0.7)"><ellipse cx="0" cy="0" rx="20" ry="12" fill="#ffd166"/><path d="M18 0 L32 -10 L32 10Z" fill="#ffd166"/><circle cx="-12" cy="-3" r="2.5" fill="#1d1d24"/></g>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="#fff" stroke-width="1.5" opacity="0.7"/>' for x, y, r in [(50,66,3),(46,52,2.2),(52,40,1.6),(124,110,2.6),(128,96,1.8)]))
A['bridge'] = ('Famous bridge', bg('#ffa69e', '#ffe3d8') +
  '<circle cx="40" cy="120" r="22" fill="#fff3c4" opacity="0.9"/>'
  '<rect y="140" width="200" height="60" fill="#3d7ea6"/>'
  '<path d="M0 150 Q25 146 50 150 T100 150 T150 150 T200 150" stroke="#fff" stroke-width="2" fill="none" opacity="0.5"/>'
  '<path d="M-10 70 Q30 120 60 124 Q100 128 140 124 Q170 120 210 70" stroke="#c0392b" stroke-width="3" fill="none"/>'
  '<path d="M60 48 Q100 118 140 48" stroke="#c0392b" stroke-width="3" fill="none"/>'
  + ''.join(f'<path d="M{x} {y} L{x} 126" stroke="#c0392b" stroke-width="1.2"/>' for x, y in [(70,66),(80,82),(90,93),(100,97),(110,93),(120,82),(130,66),(20,98),(36,112),(164,112),(180,98)]) +
  '<rect x="54" y="40" width="12" height="104" fill="#c0392b"/><rect x="134" y="40" width="12" height="104" fill="#c0392b"/>'
  '<rect x="52" y="60" width="16" height="5" fill="#a93226"/><rect x="132" y="60" width="16" height="5" fill="#a93226"/><rect x="52" y="90" width="16" height="5" fill="#a93226"/><rect x="132" y="90" width="16" height="5" fill="#a93226"/>'
  '<rect x="-10" y="124" width="220" height="8" fill="#a93226"/>'
  '<ellipse cx="170" cy="170" rx="60" ry="14" fill="#fff" opacity="0.5"/><ellipse cx="20" cy="56" rx="26" ry="8" fill="#fff" opacity="0.7"/>')
A['streetart'] = ('Street art', bg('#d4d4d4', '#ededed') +
  ''.join(f'<rect x="{x}" y="{y}" width="38" height="18" fill="none" stroke="#bdbdbd" stroke-width="1.5"/>' for y in range(0, 200, 18) for x in range((y // 18) % 2 * -19, 200, 38)) +
  '<path d="M20 60 Q60 20 110 50 Q160 80 180 40 L184 130 Q140 150 100 120 Q50 90 16 140Z" fill="#ff006e" opacity="0.85"/>'
  '<path d="M30 100 Q80 70 120 96 Q150 116 176 92" stroke="#ffbe0b" stroke-width="14" fill="none" stroke-linecap="round"/>'
  '<circle cx="70" cy="70" r="18" fill="#3a86ff"/><circle cx="64" cy="66" r="4" fill="#fff"/><circle cx="78" cy="66" r="4" fill="#fff"/><path d="M62 78 Q70 84 78 78" stroke="#fff" stroke-width="3" fill="none"/>'
  '<path d="M128 56 l6 12 l13 2 l-10 9 l3 13 l-12 -7 l-12 7 l3 -13 l-10 -9 l13 -2Z" fill="#8338ec"/>'
  '<g transform="rotate(20 150 160)"><rect x="140" y="134" width="22" height="48" rx="5" fill="#2b2b33"/><rect x="140" y="146" width="22" height="16" fill="#ff006e"/><rect x="146" y="126" width="10" height="8" rx="2" fill="#adb5bd"/></g>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="1.8" fill="#ff006e" opacity="0.7"/>' for x, y in [(128,118),(122,112),(132,108),(118,120),(126,102)]) +
  '<path d="M30 156 L30 176 M24 168 Q30 182 36 168" stroke="#ffbe0b" stroke-width="3" fill="none" opacity="0.7"/>')
A['noodles'] = ('Noodle bowl', bg('#ffe066', '#fff7d1') +
  ''.join(f'<path d="M{x} 80 q-6 -12 0 -24 q6 -12 0 -24" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>' for x in (80, 100, 120)) +
  '<path d="M120 32 L176 104 M132 30 L182 98" stroke="#8b5a2b" stroke-width="5" stroke-linecap="round"/>'
  '<ellipse cx="100" cy="104" rx="70" ry="14" fill="#f4a261"/>'
  '<path d="M44 104 Q60 92 80 104 Q100 92 120 104 Q140 92 156 104" stroke="#ffe8a3" stroke-width="6" fill="none"/>'
  '<circle cx="74" cy="100" r="10" fill="#fff"/><circle cx="74" cy="100" r="5" fill="#ffb703"/>'
  '<path d="M120 98 L140 96 L138 106 L118 106Z" fill="#e07a5f"/><circle cx="104" cy="96" r="4" fill="#52b788"/><circle cx="94" cy="104" r="3" fill="#52b788"/>'
  '<path d="M30 104 Q34 160 100 164 Q166 160 170 104Z" fill="#e63946"/><path d="M40 120 Q100 132 160 120" stroke="#fff" stroke-width="3" fill="none" opacity="0.6"/>'
  '<rect x="80" y="162" width="40" height="10" rx="3" fill="#c1121f"/>'
  '<path d="M60 136 q6 -6 12 0 t12 0 M118 136 q6 -6 12 0 t12 0" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>')
A['market'] = ('Market stall', bg('#ffcad4', '#fff0f3') +
  '<path d="M30 60 L170 60 L180 90 L20 90Z" fill="#fff"/>'
  + ''.join(f'<path d="M{30+i*20} 60 L{50+i*20} 60 L{50+i*22.9:.0f} 90 L{20+i*22.9:.0f} 90Z" fill="#e63946"/>' for i in range(0, 7, 2)) +
  ''.join(f'<path d="M{20+i*20} 90 q10 12 20 0" fill="{"#e63946" if i % 2 == 0 else "#fff"}"/>' for i in range(8)) +
  '<rect x="30" y="90" width="6" height="80" fill="#8b5a2b"/><rect x="164" y="90" width="6" height="80" fill="#8b5a2b"/>'
  '<rect x="22" y="132" width="156" height="40" rx="4" fill="#b5838d"/>'
  + ''.join(f'<rect x="{x}" y="120" width="40" height="16" rx="4" fill="#8b5a2b"/>' for x in (32, 80, 128)) +
  ''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="{c}"/>' for x, y, c in [(40,118,'#e63946'),(52,118,'#e63946'),(46,110,'#ff6b6b'),(88,118,'#ffb703'),(100,118,'#ffb703'),(112,118,'#fb8500'),(94,110,'#ffb703'),(106,110,'#fb8500'),(136,118,'#52b788'),(148,118,'#40916c'),(160,118,'#52b788'),(142,110,'#2d6a4f'),(154,110,'#52b788')]) +
  '<path d="M0 172 L200 172 L200 200 L0 200Z" fill="#cdb4db"/>'
  '<g transform="translate(150 150)"><rect x="0" y="0" width="22" height="16" rx="2" fill="#fff"/><text x="11" y="12" font-family="Arial" font-size="9" font-weight="700" fill="#e63946" text-anchor="middle">$1</text></g>')
A['coaster'] = ('Roller coaster', bg('#bde0fe', '#f0f8ff') +
  '<ellipse cx="160" cy="40" rx="24" ry="8" fill="#fff"/>'
  '<path d="M-10 160 Q30 40 70 120 Q100 180 130 70 Q150 10 170 100 Q180 140 210 120" stroke="#e63946" stroke-width="6" fill="none"/>'
  '<path d="M-10 168 Q30 48 70 128 Q100 188 130 78 Q150 18 170 108 Q180 148 210 128" stroke="#e63946" stroke-width="2" fill="none"/>'
  + ''.join(f'<path d="M{x} {y} L{x} 190" stroke="#8d99ae" stroke-width="3"/>' for x, y in [(20,92),(40,74),(60,104),(90,150),(120,100),(142,40),(160,66),(180,124),(196,122)]) +
  '<rect y="186" width="200" height="14" fill="#80b918"/>'
  '<g transform="rotate(-62 136 56)"><rect x="124" y="46" width="26" height="14" rx="4" fill="#ffd166"/><circle cx="131" cy="44" r="4" fill="#f2c9a0"/><circle cx="143" cy="44" r="4" fill="#8d5a33"/><path d="M129 40 L127 32 M145 40 L149 33" stroke="#f2c9a0" stroke-width="2"/></g>')
A['canoe'] = ('Lake canoe', bg('#ffd6a5', '#fdffb6') +
  '<circle cx="100" cy="96" r="26" fill="#fff3c4"/>'
  '<path d="M-10 110 L40 50 L80 98 L120 40 L170 100 L210 70 L210 110Z" fill="#6a8caf"/>'
  + ''.join(f'<path d="M{x} {y} L{x-9} {y+24} L{x+9} {y+24}Z" fill="#2d6a4f"/>' for x, y in [(10,86),(26,80),(160,84),(176,90),(192,82)]) +
  '<rect y="110" width="200" height="90" fill="#4ea8de"/>'
  '<path d="M90 120 L110 120 M80 132 L120 132 M86 144 L114 144" stroke="#fff3c4" stroke-width="4" opacity="0.6" stroke-linecap="round"/>'
  '<path d="M40 160 Q100 178 160 160 Q150 172 100 174 Q50 172 40 160Z" fill="#d1603d"/>'
  '<circle cx="104" cy="146" r="7" fill="#f2c9a0"/><rect x="98" y="152" width="12" height="12" rx="3" fill="#ffd166"/>'
  '<path d="M80 140 L130 172" stroke="#8b5a2b" stroke-width="3"/><ellipse cx="132" cy="174" rx="6" ry="3" fill="#8b5a2b" transform="rotate(35 132 174)"/>'
  '<path d="M20 186 Q40 182 60 186 M140 190 Q160 186 180 190" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>'
  '<path d="M150 50 q5 -5 10 0 q5 -5 10 0" stroke="#3d2c1e" stroke-width="2" fill="none"/>')
A['toucan'] = ('Toucan', bg('#95d5b2', '#d8f3dc') +
  ''.join(f'<path d="M{x} {y} q{w} -20 {w*2} 0 q-{w} 10 -{w*2} 0Z" fill="{c}"/>' for x, y, w, c in [(0,40,30,'#2d6a4f'),(140,30,30,'#40916c'),(-10,170,40,'#1b4332'),(120,180,44,'#2d6a4f'),(150,120,26,'#52b788'),(0,110,24,'#40916c')]) +
  '<path d="M20 150 Q100 136 180 152" stroke="#6b4a2b" stroke-width="10" fill="none" stroke-linecap="round"/>'
  '<ellipse cx="90" cy="100" rx="26" ry="40" fill="#1d1d24"/>'
  '<ellipse cx="96" cy="82" rx="16" ry="18" fill="#fff3c4"/>'
  '<path d="M104 70 Q150 58 166 78 Q150 94 106 88Z" fill="#ff9f1c"/><path d="M106 80 Q140 82 166 78 Q150 94 106 88Z" fill="#e63946"/><path d="M150 66 Q164 70 166 78 Q158 74 150 72Z" fill="#1d1d24"/>'
  '<circle cx="98" cy="74" r="7" fill="#4cc9f0"/><circle cx="98" cy="74" r="3.5" fill="#1d1d24"/>'
  '<path d="M80 136 L76 150 M92 138 L92 150" stroke="#4cc9f0" stroke-width="4" stroke-linecap="round"/>'
  '<path d="M70 132 L60 172 L84 140Z" fill="#1d1d24"/><ellipse cx="90" cy="130" rx="10" ry="6" fill="#e63946"/>')
A['fireworks'] = ('Fireworks', bg('#1a1446', '#3c2a7d') + stars(STARS[:5]) +
  ''.join(
    ''.join(f'<path d="M{cx} {cy} L{cx+r*c:.1f} {cy+r*s:.1f}" stroke="{col}" stroke-width="3" stroke-linecap="round"/><circle cx="{cx+(r+6)*c:.1f}" cy="{cy+(r+6)*s:.1f}" r="2.5" fill="{col}"/>'
            for c, s in [(1,0),(0.707,0.707),(0,1),(-0.707,0.707),(-1,0),(-0.707,-0.707),(0,-1),(0.707,-0.707),(0.924,0.383),(0.383,0.924),(-0.383,0.924),(-0.924,0.383),(-0.924,-0.383),(-0.383,-0.924),(0.383,-0.924),(0.924,-0.383)])
    for cx, cy, r, col in [(70,70,30,'#ffd166'),(140,56,22,'#ff6b9d'),(150,112,16,'#4cc9f0')]) +
  '<path d="M0 160 L20 160 L20 130 L34 130 L34 150 L50 150 L50 110 L64 110 L64 160 L84 160 L84 136 L100 120 L116 136 L116 160 L134 160 L134 124 L150 124 L150 160 L170 160 L170 140 L186 140 L186 160 L200 160 L200 200 L0 200Z" fill="#0d0a26"/>'
  + ''.join(f'<rect x="{x}" y="{y}" width="4" height="5" fill="#ffd166" opacity="0.8"/>' for x, y in [(24,138),(54,118),(54,132),(90,140),(104,140),(138,132),(140,146),(174,146)]) +
  '<path d="M0 176 Q100 168 200 176 L200 200 L0 200Z" fill="#1a1446"/><path d="M60 182 L140 182" stroke="#ffd166" stroke-width="2" opacity="0.4"/>')
A['seaplane'] = ('Seaplane', bg('#90e0ef', '#caf0f8') +
  '<ellipse cx="40" cy="50" rx="28" ry="8" fill="#fff"/><ellipse cx="166" cy="34" rx="22" ry="7" fill="#fff"/>'
  '<path d="M120 140 L160 96 L200 140Z" fill="#52b788"/><path d="M150 140 L184 110 L210 140Z" fill="#40916c"/>'
  '<rect y="138" width="200" height="62" fill="#00b4d8"/>'
  '<path d="M0 156 Q25 150 50 156 T100 156 T150 156 T200 156" stroke="#fff" stroke-width="2" fill="none" opacity="0.6"/>'
  '<g transform="rotate(-8 90 100)"><path d="M30 96 Q30 86 44 86 L120 86 Q140 90 140 96 Q140 102 120 106 L44 106 Q30 106 30 96Z" fill="#ffd166"/>'
  '<rect x="54" y="78" width="90" height="8" rx="3" fill="#e63946"/><path d="M34 88 L26 66 L38 66 L48 88Z" fill="#e63946"/>'
  '<rect x="104" y="90" width="12" height="8" rx="2" fill="#023e8a"/><rect x="88" y="90" width="12" height="8" rx="2" fill="#023e8a"/>'
  '<path d="M140 88 L140 104" stroke="#2b2b33" stroke-width="3"/><path d="M142 80 L142 112" stroke="#adb5bd" stroke-width="2"/>'
  '<path d="M60 106 L56 122 M110 106 L114 122" stroke="#2b2b33" stroke-width="3"/>'
  '<path d="M40 122 L130 122 Q138 122 136 128 L44 128Z" fill="#f1f3f5"/></g>')
A['treehouse'] = ('Treehouse', bg('#cdeac0', '#f1faee') +
  '<path d="M0 176 Q100 164 200 176 L200 200 L0 200Z" fill="#74c69d"/>'
  '<path d="M90 200 L96 60 L108 60 L114 200Z" fill="#7f5539"/><path d="M104 120 L140 96 M98 140 L64 118" stroke="#7f5539" stroke-width="7" stroke-linecap="round"/>'
  + ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>' for x, y, r, c in [(100,50,40,'#40916c'),(60,74,30,'#52b788'),(142,70,32,'#52b788'),(70,40,22,'#2d6a4f'),(134,36,24,'#2d6a4f')]) +
  '<rect x="60" y="104" width="84" height="8" fill="#9c6644"/>'
  '<rect x="68" y="78" width="66" height="28" fill="#ddb892"/><path d="M60 80 L101 54 L142 80Z" fill="#b5651d"/>'
  '<rect x="80" y="86" width="14" height="12" rx="2" fill="#ffd166"/><rect x="108" y="84" width="14" height="22" rx="2" fill="#7f5539"/>'
  '<path d="M140 112 L140 176 M152 112 L152 176" stroke="#9c6644" stroke-width="2"/>'
  + ''.join(f'<path d="M140 {y} L152 {y}" stroke="#9c6644" stroke-width="3"/>' for y in range(122, 176, 12)) +
  '<path d="M30 140 L30 172 M30 140 q-8 -6 0 -12 q8 6 0 12" stroke="#ffb703" stroke-width="2" fill="#ffb703"/>')
order = list(A)
for k in order:
    open(f'{OUT}/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">{A[k][1]}</svg>')
open(f'{OUT}/names.tsv', 'w').write('\n'.join(f'{k}\t{A[k][0]}' for k in order))
print(len(order))
