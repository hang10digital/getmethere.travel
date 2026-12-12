# Run: python3 make.py <svg dir>, then NODE_PATH=$(npm root -g) node render.js <svg dir> assets/avatars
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
order = list(A)
for k in order:
    open(f'{OUT}/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">{A[k][1]}</svg>')
open(f'{OUT}/names.tsv', 'w').write('\n'.join(f'{k}\t{A[k][0]}' for k in order))
print(len(order))
