"""
Builds the data behind the page every airport gets (src/lib/airport-rank-data.ts and src/lib/airport-world-*.ts):

- airport-rank-data.ts (small, used by the Airports tab): passengers a year per airport, for "busiest first".
  From Wikidata's patronage (P3872): the latest year it has, unless that is a Covid year (2020-2022), when
  the best year from 2019 on stands in.
- airport-world-*.ts (split by first letter, loaded only on airport pages): full name, exact location, elevation, ICAO code and
  official website from OurAirports; the airport's own Wikidata photo (P18) with its author and licence from
  Commons; and the airlines Wikidata lists as based there, kept only when they are airlines we already name.

Photos are kept only when they are a freely licensed, wide, big JPEG whose file name doesn't say logo, map,
diagram and the like. The hand-checked photos in airport-photos-data.ts and the full guides' photos win.

Sources: OurAirports (public domain), Wikidata (CC0), Wikimedia Commons (file metadata). Needs
query.wikidata.org, commons.wikimedia.org and raw.githubusercontent.com. Re-run now and then:

  mkdir -p /tmp/oa && curl -sS -o /tmp/oa/airports.csv https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv
  python3 -I scripts/build-airport-world.py /tmp/oa/airports.csv src/lib
"""
import csv, html, json, math, re, sys, time, urllib.parse, urllib.request

src, out_dir = sys.argv[1], sys.argv[2].rstrip('/')
UA = {'User-Agent': 'getmethere.travel-catalog/1.0 (airport pages)'}
TYPES = {'large_airport', 'medium_airport', 'small_airport'}


CACHE = '/tmp/airport-world-cache'
__import__('os').makedirs(CACHE, exist_ok=True)


def get(url, accept='application/json', tries=8, data=None, optional=False):
    key = f"{CACHE}/{__import__('hashlib').md5((url + (data or '')).encode()).hexdigest()}"
    try:
        return open(key, encoding='utf-8').read()
    except OSError:
        pass
    for t in range(tries):
        try:
            req = urllib.request.Request(url, data=data.encode() if data else None, headers={**UA, 'Accept': accept, **({'Content-Type': 'application/x-www-form-urlencoded'} if data else {})})
            body = urllib.request.urlopen(req, timeout=120).read().decode()
            open(key, 'w', encoding='utf-8').write(body)
            return body
        except Exception as e:  # 429s and 502s from busy servers: wait and try again
            print('  retry', t + 1, str(e)[:80], file=sys.stderr)
            time.sleep(65)
            if optional and t >= 1:
                return None
    raise SystemExit(f'gave up on {url[:120]}')


def sparql(q):
    return list(csv.DictReader(get('https://query.wikidata.org/sparql', 'text/csv', data=urllib.parse.urlencode({'query': q})).splitlines()))


def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (*a, *b))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def clean(s):
    return re.sub(r'\s+', ' ', (s or '').replace('|', ' ').replace('`', "'")).strip()


# 1. Every airport with an IATA code and scheduled passenger flights (the same rule as the other airport files).
oa = {}
for r in csv.DictReader(open(src, encoding='utf-8')):
    code = r['iata_code'].strip()
    if not re.fullmatch(r'[A-Z]{3}', code) or r['scheduled_service'] != 'yes' or r['type'] not in TYPES:
        continue
    try:
        at = (float(r['latitude_deg']), float(r['longitude_deg']))
    except ValueError:
        continue
    site = r['home_link'].strip()
    oa[code] = {
        'name': clean(r['name']),
        'at': at,
        'elev': r['elevation_ft'].strip(),
        'icao': r['icao_code'].strip() or (r['ident'].strip() if re.fullmatch(r'[A-Z]{4}', r['ident'].strip()) else ''),
        'site': site if site.startswith('http') else '',
    }
codes = sorted(oa)
print(len(codes), 'airports', file=sys.stderr)

# 2. The Wikidata item for each code: the one with that IATA code nearest to where OurAirports puts it.
cands = {}
for i in range(0, len(codes), 1000):
    vals = ' '.join(f'"{c}"' for c in codes[i:i + 1000])
    for r in sparql(f'''SELECT ?iata ?item ?coord ?img ?site WHERE {{ VALUES ?iata {{ {vals} }} ?item wdt:P238 ?iata .
        OPTIONAL {{ ?item wdt:P625 ?coord }} OPTIONAL {{ ?item wdt:P18 ?img }} OPTIONAL {{ ?item wdt:P856 ?site }} }}'''):
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['coord'] or '')
        if not m:
            continue
        d = km(oa[r['iata']]['at'], (float(m.group(2)), float(m.group(1))))
        if d > 40:
            continue
        q = r['item'].rsplit('/', 1)[1]
        c = cands.setdefault(r['iata'], {}).setdefault(q, {'d': d, 'img': set(), 'site': set()})
        if r['img']:
            c['img'].add(urllib.parse.unquote(r['img'].rsplit('/', 1)[1]).replace('_', ' '))
        if r['site']:
            c['site'].add(r['site'])
    time.sleep(1)
item = {code: min(qs.items(), key=lambda kv: kv[1]['d']) for code, qs in cands.items()}
print(len(item), 'matched on Wikidata', file=sys.stderr)

# 3. Passengers a year.
by_item = {q: code for code, (q, _) in item.items()}
pax = {}
qids = sorted(by_item)
for i in range(0, len(qids), 1000):
    vals = ' '.join(f'wd:{q}' for q in qids[i:i + 1000])
    for r in sparql(f'SELECT ?item ?pax ?when WHERE {{ VALUES ?item {{ {vals} }} ?item p:P3872 ?st . ?st ps:P3872 ?pax . OPTIONAL {{ ?st pq:P585 ?when }} }}'):
        try:
            n = float(r['pax'])
        except ValueError:
            continue
        year = int(r['when'][:4]) if re.match(r'\d{4}', r['when'] or '') else 0
        if n < 1000 or year > 2026:
            continue
        pax.setdefault(by_item[r['item'].rsplit('/', 1)[1]], []).append((year, n))
    time.sleep(1)


def busiest(rows):
    latest = max(rows)  # latest year, then biggest
    if latest[0] >= 2023 or latest[0] < 2020:
        return latest
    # The latest is a Covid year (2020-2022): use the best year from 2019 on, so the airport doesn't sink.
    return max((r for r in rows if r[0] >= 2019), key=lambda r: r[1])


rank = {code: busiest(rows) for code, rows in pax.items()}
print(len(rank), 'with passenger numbers', file=sys.stderr)

# 4. Photos: Commons metadata for each airport's own photo, then the size/licence/name rules.
BAD_NAME = re.compile(r'logo|map|diagram|plan\b|layout|location|locator|karte|lageplan|chart|sign\b|signage|emblem|icon|seal|flag|svg|scheme|schema|overview', re.I)
FREE = re.compile(r'^(CC BY(-SA)? [\d.]+( [a-z]+)?|CC0|Public domain|PD.*)$', re.I)
want = {}
for code, (q, c) in item.items():
    for f in sorted(c['img']):
        if re.search(r'\.jpe?g$', f, re.I) and not BAD_NAME.search(f):
            want[code] = f
            break
# Busiest airports first, so a run cut short by rate limits still covers the airports people look at most.
order = sorted(want, key=lambda c: -rank.get(c, (0, 0))[1])
files = list(dict.fromkeys(want[c] for c in order))
meta = {}
started = time.time()
MINUTES = float(__import__('os').environ.get('PHOTO_MINUTES', '40'))
# Each file's own Commons page (the Commons API rate-limits hard; the file pages don't).
for n, f in enumerate(files):
    url = 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(f.replace(' ', '_'))
    cached = __import__('os').path.exists(f"{CACHE}/{__import__('hashlib').md5(url.encode()).hexdigest()}")
    if not cached and time.time() - started > MINUTES * 60:
        continue  # out of time: the rest wait for the next run
    raw = get(url, 'text/html', optional=True)
    if raw is None:
        continue
    page = html.unescape(raw)
    size = re.search(r'Original file.*?\(([\d,]+) × ([\d,]+) pixels', page) or re.search(r'fullImageLink.*?([\d,]+) × ([\d,]+) pixels', page, re.S)
    lic = re.findall(r'class="licensetpl_short"[^>]*>([^<]*)<', page)
    aut = re.search(r'id="fileinfotpl_aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>', page, re.S)
    attr = re.findall(r'class="licensetpl_attr"[^>]*>(.*?)</', page)
    by = attr[0] if attr else (aut.group(1) if aut else '')
    by = re.sub(r'<style.*?</style>', ' ', by, flags=re.S)
    by = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', by)).strip()
    by = re.split(r'\s(?:from|at|\(|or alternatively|/)\s?', by)[0]
    by = re.sub(r'^(©\s*|Photo by\s+|User:)', '', by, flags=re.I).replace('_', ' ')[:60].strip(' ,.[]')
    by = '' if '{{' in by else re.sub(r'^:?[a-z-]*:?User:', '', by)
    if size:
        meta[f] = {'w': int(size.group(1).replace(',', '')), 'h': int(size.group(2).replace(',', '')), 'lic': lic[0].strip() if lic else '', 'by': by}
    if not cached:
        time.sleep(0.5)


def licence(l):
    l = l.strip()
    if re.match(r'(?i)cc0', l):
        return 'CC0'
    if re.match(r'(?i)(public domain|pd)', l):
        return 'public domain'
    m = re.match(r'(?i)(CC BY(-SA)?)', l)
    return m.group(1).upper() if m else ''


# Photos spotted by eye that don't show the airport travellers use (military scenes).
SKIP_PHOTOS = {'DRW', 'MGM'}
photos = {}
for code, f in want.items():
    m = meta.get(f)
    if code in SKIP_PHOTOS or not m or not FREE.match(m['lic']) or m['w'] < 1200 or not (1.2 <= m['w'] / m['h'] <= 2.7):
        continue
    lic = licence(m['lic'])
    by = m['by'] if m['by'] and not re.search(r'(?i)unknown|anonymous', m['by']) else ''
    if lic.startswith('CC BY') and not by:
        continue  # an attribution licence with no one to credit: skip it
    md5 = __import__('hashlib').md5(f.replace(' ', '_').encode()).hexdigest()
    photos[code] = (clean(f), f'{md5[0]}/{md5[:2]}', clean(', '.join(x for x in (by, lic) if x)))
print(len(photos), 'photos kept of', len(want), 'candidates', file=sys.stderr)

# 5. Airlines based at each airport (Wikidata "hub" P113), only airlines we already name, by the same name.
names_ts = open(f'{out_dir}/airport-guide-data.ts', encoding='utf-8').read()
names_block = names_ts.split('AIRLINE_NAMES')[1].split('};')[0]
NAMES = {k.strip("'\""): v for k, v in re.findall(r"""['"]?([A-Z0-9]{2})['"]?\s*:\s*['"]([^'"]+)['"]""", names_block)}
word = lambda s: re.sub(r'[^a-z]', '', s.lower().split()[0]) if s.strip() else ''
hubs = {}
for r in sparql('''SELECT ?code ?name ?hubcode WHERE { ?airline wdt:P229 ?code ; p:P113 ?hs . ?hs ps:P113 ?hub . ?hub wdt:P238 ?hubcode .
    ?airline rdfs:label ?name FILTER(lang(?name)="en")
    FILTER NOT EXISTS { ?airline wdt:P576 ?end } FILTER NOT EXISTS { ?hs pq:P582 ?hend } }'''):
    code, hub = r['code'].strip(), r['hubcode'].strip()
    if hub in oa and code in NAMES and word(NAMES[code]) == word(r['name']) and not re.search(r'(?i)cargo|express|regional|connect', r['name']):
        hubs.setdefault(hub, set()).add(code)

# 6. Write the files.
with open(f'{out_dir}/airport-rank-data.ts', 'w', encoding='utf-8') as f:
    f.write('// Generated by scripts/build-airport-world.py from Wikidata (CC0). Do not edit by hand.\n')
    f.write('// IATA code | passengers a year, in thousands | the year. Busiest first.\n\n')
    rows = sorted(rank.items(), key=lambda kv: -kv[1][1])
    f.write('export const AIRPORT_PASSENGERS = `' + '\n'.join(f'{c}|{round(n / 1000)}|{y or ""}' for c, (y, n) in rows) + '`;\n')

lines = []
for code in codes:
    a = oa[code]
    q = item.get(code, ('', None))[0]
    site = a['site'] or next(iter(sorted(item[code][1]['site'])), '') if code in item else a['site']
    p = photos.get(code, ('', '', ''))
    lines.append('|'.join([code, a['name'], f"{a['at'][0]:.4f}", f"{a['at'][1]:.4f}", a['elev'], a['icao'], clean(site), q, ' '.join(sorted(hubs.get(code, ()))), *p]))
# One file per group of first letters, so an airport page downloads only its own slice (~25 KB, not ~200 KB).
# Keep these groups in step with WORLD_PARTS in src/lib/airport-world.ts.
for part in ['AB', 'CD', 'EFG', 'HIJ', 'KL', 'MNO', 'PQR', 'ST', 'UVWXYZ']:
    with open(f'{out_dir}/airport-world-{part.lower()}.ts', 'w', encoding='utf-8') as f:
        f.write('// Generated by scripts/build-airport-world.py from OurAirports (public domain), Wikidata (CC0) and\n')
        f.write(f'// Wikimedia Commons file details. Do not edit by hand. Airports whose code starts with {", ".join(part)};\n')
        f.write('// loaded only on those airport pages.\n')
        f.write('// IATA | full name | lat | lng | elevation ft | ICAO | website | Wikidata id | airlines based here | photo file | photo path | photo credit\n\n')
        f.write('export const AIRPORT_WORLD = `' + '\n'.join(l for l in lines if l[0] in part) + '`;\n')
print('done', file=sys.stderr)
