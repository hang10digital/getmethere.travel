#!/usr/bin/env python3
"""
Builds one SQL file per "pack" of free places from Wikidata (CC0), for the shared places catalog.

    python3 scripts/wikidata/import_places.py us-historic            # writes out/catalog-us-historic.sql
    python3 scripts/wikidata/import_places.py --list                 # the packs

How a pack is built (no Google calls, no keys):
1. One SPARQL query on query.wikidata.org finds every candidate (label, description, coordinates,
   photo, number of Wikipedia languages = how well known it is).
2. Towns, cities and other settlements themselves are dropped (we want things to see, not places to
   live), as are things that closed or were demolished (P576 / P3999).
3. The best known N are kept (sitelinks, the same idea as "top 500").
4. Each one gets its town by walking "located in" (P131) up to the nearest settlement; a town our
   catalog already uses ("New York", "Washington, DC") wins, so places land on the city page people
   already know. No settlement at all (parks, battlefields): the nearest town of 1,000+ people within 40 km.
5. Photos: the item's own Commons image, sized to 1280 px, only when it is a real photo (no maps,
   logos, plans, svg/png, tall portraits), checked through the Commons API.
6. Dedupe against the live catalog (see DEDUPE below): a match is enriched (Wikidata id, map pin, photo
   if empty), never duplicated. The SQL repeats the same checks, so it is safe to run more than once.

The dedupe rules here are shared with the AI-suggested places pipeline (trip-check.md): a place is the
same place when it has the same Wikidata id, or the same town and the same name once "the", punctuation
and accents are ignored, or one name holds all the words of the other (2+ real words) in the same town.
"""
from __future__ import annotations

import argparse
import hashlib
import http.client
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

UA = 'getmethere-catalog-import/1.0 (https://getmethere.travel; catalog import, contact via site)'
SPARQL = 'https://query.wikidata.org/sparql'
COMMONS = 'https://commons.wikimedia.org/w/api.php'
SUPABASE = os.environ.get('SUPABASE_URL', 'https://hcpvbamhvppzykcymcpj.supabase.co')
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.cache')

# --------------------------------------------------------------------------------------------------
# Packs. `where` must bind ?item. `subtype` picks our activity subtype from the item's types.

PACKS: dict[str, dict] = {
    'us-historic': {
        'title': 'US historic sites (National Historic Landmarks, Sites and Historical Parks)',
        'where': '{ ?item wdt:P1435 wd:Q624232 } UNION { ?item wdt:P31 wd:Q1258086 } UNION { ?item wdt:P31 wd:Q15836337 } ?item wdt:P17 wd:Q30 .',
        'limit': 500,
        'subtype': 'museum-or-tour',
    },
    'world-heritage': {
        'title': 'UNESCO World Heritage Sites, worldwide',
        # The inscribed site itself (WHS id like "274"), not each part of a serial site ("1112-001"):
        # 45 Inca road segments or 30 Genoa palazzi would swamp the list.
        'where': '?item wdt:P757 ?whs . FILTER(!CONTAINS(STR(?whs), "-"))',
        'limit': 1500,
        'subtype': 'museum-or-tour',
    },
    'museums': {
        'title': 'Best-known museums, worldwide',
        'where': '?item wdt:P31/wdt:P279* wd:Q33506 .',
        'limit': 3000,
        'min_links': 12,
        'subtype': 'museum',
    },
    'us-national-parks': {
        'title': 'US national parks, monuments, seashores and recreation areas',
        'where': 'VALUES ?t { wd:Q34918 wd:Q1636958 wd:Q14929158 wd:Q1144709 wd:Q2558706 } ?item wdt:P31 ?t ; wdt:P17 wd:Q30 .',
        'limit': 600,
        'subtype': 'hike',
        'own_town': True,
        'allow_areas': True,
    },
    'national-parks': {
        'title': 'National parks, worldwide',
        'where': '?item wdt:P31 wd:Q46169 .',
        'limit': 1500,
        'min_links': 8,
        'subtype': 'hike',
        'own_town': True,
        'allow_areas': True,
    },
    'castles-palaces': {
        'title': 'Castles and palaces, worldwide',
        'where': 'VALUES ?t { wd:Q23413 wd:Q16560 wd:Q751876 wd:Q1785071 } ?item wdt:P31 ?t .',
        'limit': 1500,
        'min_links': 10,
        'subtype': 'tour',
    },
    'gardens-zoos': {
        'title': 'Botanic gardens, zoos and aquariums, worldwide',
        'where': 'VALUES ?t { wd:Q167346 wd:Q43501 wd:Q2281788 } ?item wdt:P31 ?t .',
        'limit': 1500,
        'min_links': 6,
        'subtype': 'other',
    },
    'theme-parks': {
        'title': 'Theme and amusement parks, worldwide',
        'where': 'VALUES ?t { wd:Q2416723 wd:Q194195 } ?item wdt:P31 ?t .',
        'limit': 600,
        'min_links': 6,
        'subtype': 'other',
    },
    'beaches': {
        'title': 'Beaches, worldwide',
        'where': '?item wdt:P31 wd:Q40080 .',
        'limit': 1500,
        'min_links': 4,
        'subtype': 'beach',
    },
    'lighthouses': {
        'title': 'Lighthouses, worldwide',
        'where': '?item wdt:P31 wd:Q39715 .',
        'limit': 800,
        'min_links': 6,
        'subtype': 'tour',
    },
    'waterfalls': {
        'title': 'Waterfalls, worldwide',
        'where': '?item wdt:P31 wd:Q34038 .',
        'limit': 800,
        'min_links': 6,
        'subtype': 'hike',
    },
    'landmarks': {
        'title': 'Towers, monuments, bridges and viewpoints, worldwide',
        'where': 'VALUES ?t { wd:Q12518 wd:Q4989906 wd:Q11166728 wd:Q1440300 wd:Q179700 wd:Q12570 } ?item wdt:P31 ?t .',
        'limit': 1500,
        'min_links': 10,
        'subtype': 'tour',
    },
}

# Types that mean "this is a town or an area, not a thing to see".
SETTLEMENT = 'wd:Q486972'  # human settlement (cities, towns, villages, CDPs)
# Not somewhere a traveller can go: wrecks, military bases, labs, reactors, mines, research institutes.
NOT_VISITABLE = 'wd:Q852190 wd:Q245016 wd:Q483242 wd:Q80877 wd:Q820477 wd:Q31855'
# Also not one place to visit: whole regions, prefectures and states, and mountain ranges. Parks are
# protected areas that Wikidata files under these too, so park packs skip this part (allow_areas).
AREA_TYPES = ' wd:Q56061 wd:Q46831'
SKIP_TYPES = {
    'Q5',  # a person
    'Q11446', 'Q174736',  # ships, destroyers (they move)
}
MUSEUM_TYPES = {'Q33506', 'Q207694', 'Q1007870', 'Q588140', 'Q2772772', 'Q17431399', 'Q856584', 'Q16735822'}

# Kinds of town for the nearest-town lookup (a fixed list: subclass walks time out on the query service).
TOWN_KINDS = ' '.join('wd:' + q for q in [
    'Q515', 'Q3957', 'Q532', 'Q1093829', 'Q15127012', 'Q498162', 'Q1549591', 'Q5119', 'Q200250', 'Q2039348',
    'Q747074', 'Q484170', 'Q262166', 'Q1115575', 'Q22865', 'Q1637706', 'Q3184121', 'Q15284', 'Q4946461',
    'Q486972', 'Q1349648', 'Q2074737', 'Q1059478', 'Q17318027', 'Q1840161', 'Q3558970', 'Q106658', 'Q13218690',
])
# Our catalog's names for big cities (Wikidata label → our town).
TOWN_ALIASES = {
    'new york city': 'New York', 'manhattan': 'New York', 'brooklyn': 'New York', 'queens': 'New York',
    'the bronx': 'New York', 'bronx': 'New York', 'staten island': 'New York',
    'washington, d.c.': 'Washington, DC', 'washington': 'Washington, DC',
    'city of london': 'London', 'city of westminster': 'London', 'london borough of camden': 'London',
    'paris': 'Paris', 'rome': 'Rome', 'vatican city': 'Rome', 'greater london': 'London',
}
# Settlement types that are really parts of a bigger city: keep walking up past them.
NEIGHBOURHOOD = {'Q123705', 'Q2983893', 'Q17343829', 'Q1394476'}  # neighbourhood, quarter, unincorporated community?, civil township

# --------------------------------------------------------------------------------------------------
# Small helpers


def http_json(url: str, data: dict | None = None, accept='application/json') -> dict:
    body = urllib.parse.urlencode(data).encode() if data else None
    for attempt in range(6):
        req = urllib.request.Request(url, data=body, headers={'User-Agent': UA, 'Accept': accept})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read())
        except (json.JSONDecodeError, http.client.IncompleteRead):
            # The query service hit its time limit part-way through the reply: the caller splits the query.
            if attempt >= 1:
                raise json.JSONDecodeError('reply cut short', '', 0)
            time.sleep(5)
            continue
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                wait = int(e.headers.get('Retry-After') or 0) or 5 * (attempt + 1)
                print(f'  {e.code}, waiting {wait}s', file=sys.stderr)
                time.sleep(wait)
                continue
            raise
    raise RuntimeError(f'gave up on {url}')


def sparql(query: str) -> list[dict]:
    """Runs a query politely (POST, one at a time, a pause after each), cached on disk."""
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1(query.encode()).hexdigest()[:16]
    path = os.path.join(CACHE, f'sparql-{key}.json')
    if os.path.exists(path):
        return json.load(open(path))
    t0 = time.time()
    res = http_json(SPARQL, {'query': query, 'format': 'json'}, 'application/sparql-results+json')
    if os.environ.get('VERBOSE'):
        print(f'  query {time.time() - t0:.1f}s: {" ".join(query.split())[:90]}', file=sys.stderr)
    rows = [{k: v['value'] for k, v in b.items()} for b in res['results']['bindings']]
    json.dump(rows, open(path, 'w'))
    time.sleep(1.5)
    return rows


qid = lambda uri: uri.rsplit('/', 1)[-1]


def chunks(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


SPELLED = {'ß': 'ss', 'æ': 'ae', 'ø': 'o', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'þ': 'th', 'ð': 'd', 'ı': 'i'}


def slug(s: str) -> str:
    """Same as slug() in src/lib/discover.ts and place_slug() in SQL."""
    s = re.sub(r'^(the|a|an)\s+', '', s, flags=re.I)
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower()
    s = ''.join(SPELLED.get(c, c) for c in s)
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s))


GENERIC = set('the a an and of in at on to for with from hotel museum park beach national historic historical site landmark state house'.split())


def name_words(s: str) -> list[str]:
    return [w for w in slug(s).split('-') if len(w) >= 3 and w not in GENERIC]


def same_name(a: str, b: str) -> bool:
    """DEDUPE rule (shared with the AI places pipeline): same words ignoring 'the'/punctuation, or one holds the other."""
    na, nb = re.sub(r'^the-', '', slug(a)), re.sub(r'^the-', '', slug(b))
    if na == nb:
        return True
    wa, wb = set(name_words(a)), set(name_words(b))
    small, big = (wa, wb) if len(wa) <= len(wb) else (wb, wa)
    return len(small) >= 2 and small <= big


def sql_str(s: str | None) -> str:
    return 'null' if s is None else "'" + s.replace("'", "''") + "'"


# --------------------------------------------------------------------------------------------------
# Steps


def candidates(pack: dict) -> list[dict]:
    q = f"""
SELECT ?item ?label ?desc ?coord ?links ?img ?enwiki (GROUP_CONCAT(DISTINCT ?t; separator=" ") AS ?types) WHERE {{
  {pack['where']}
  ?item wdt:P625 ?coord ; wikibase:sitelinks ?links ; rdfs:label ?label FILTER(lang(?label) = "en")
  {f"FILTER(?links >= {pack['min_links']})" if pack.get('min_links') else ''}
  FILTER NOT EXISTS {{ ?item wdt:P576 [] }}
  FILTER NOT EXISTS {{ ?item wdt:P3999 [] }}
  OPTIONAL {{ ?item wdt:P31 ?t }}
  OPTIONAL {{ ?item schema:description ?desc FILTER(lang(?desc) = "en") }}
  OPTIONAL {{ ?item wdt:P18 ?img }}
  OPTIONAL {{ ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }}
}} GROUP BY ?item ?label ?desc ?coord ?links ?img ?enwiki"""
    rows = sparql(q)
    out: dict[str, dict] = {}
    for r in rows:
        i = qid(r['item'])
        m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['coord'])
        if not m or i in out:
            continue
        out[i] = {
            'qid': i,
            'name': r['label'],
            'desc': r.get('desc'),
            'lng': float(m.group(1)),
            'lat': float(m.group(2)),
            'links': int(r['links']),
            'img': r.get('img'),
            'enwiki': r.get('enwiki'),
            'types': {qid(t) for t in r.get('types', '').split()},
        }
    return list(out.values())


def drop_settlements(items: list[dict], allow_areas: bool = False) -> list[dict]:
    bad: set[str] = set()
    skip = NOT_VISITABLE + ('' if allow_areas else AREA_TYPES)
    for part in chunks([i['qid'] for i in items], 300):
        vals = ' '.join(f'wd:{q}' for q in part)
        rows = sparql(f'SELECT DISTINCT ?item WHERE {{ VALUES ?item {{ {vals} }} VALUES ?bad {{ {SETTLEMENT} {skip} }} ?item wdt:P31/wdt:P279* ?bad }}')
        bad |= {qid(r['item']) for r in rows}
    return [i for i in items if i['qid'] not in bad and not (i['types'] & SKIP_TYPES) and not re.fullmatch(r'Q\d+', i['name'])]


def resolve_towns(items: list[dict], known_towns: set[str], own_town: bool) -> None:
    """Sets item['town'] and item['region'] (state / country) by walking P131 upwards."""
    parent: dict[str, list[str]] = {}
    info: dict[str, dict] = {}
    frontier = {i['qid'] for i in items}
    for _depth in range(6):
        todo = [q for q in frontier if q not in parent]
        if not todo:
            break
        nxt: set[str] = set()
        def ask(part: list[str]) -> list[dict]:
            vals = ' '.join(f'wd:{q}' for q in part)
            try:
                return sparql(f"""
SELECT ?x ?p ?pLabel ?settle ?hood ?top ?country ?countryLabel WHERE {{
  VALUES ?x {{ {vals} }}
  ?x wdt:P131 ?p .
  ?p rdfs:label ?pLabel FILTER(lang(?pLabel) = "en")
  OPTIONAL {{ ?p wdt:P31/wdt:P279* {SETTLEMENT} . BIND(1 AS ?settle) }}
  OPTIONAL {{ ?p wdt:P31 ?ht . VALUES ?ht {{ {' '.join('wd:' + h for h in NEIGHBOURHOOD)} }} BIND(1 AS ?hood) }}
  OPTIONAL {{ ?p wdt:P31/wdt:P279* wd:Q10864048 . BIND(1 AS ?top) }}
  OPTIONAL {{ ?p wdt:P17 ?country . ?country rdfs:label ?countryLabel FILTER(lang(?countryLabel) = "en") }}
}}""")
            except json.JSONDecodeError:
                if len(part) < 20:
                    raise
                half = len(part) // 2
                return ask(part[:half]) + ask(part[half:])

        for part in chunks(todo, 250):
            rows = ask(part)
            for r in rows:
                x, p = qid(r['x']), qid(r['p'])
                parent.setdefault(x, [])
                if p not in parent[x]:
                    parent[x].append(p)
                d = info.setdefault(p, {'label': r['pLabel'], 'settle': False, 'hood': False, 'top': False, 'country': None})
                d['settle'] |= bool(r.get('settle'))
                d['hood'] |= bool(r.get('hood'))
                d['top'] |= bool(r.get('top'))
                d['country'] = d['country'] or r.get('countryLabel')
                nxt.add(p)
            for q in part:
                parent.setdefault(q, [])
        frontier = nxt

    def chain(q: str) -> list[str]:
        out, seen, cur = [], {q}, q
        for _ in range(8):
            ps = [p for p in parent.get(cur, []) if p not in seen]
            if not ps:
                break
            cur = ps[0]
            seen.add(cur)
            out.append(cur)
        return out

    for it in items:
        ups = chain(it['qid'])
        labels = [info[p]['label'] for p in ups]
        town = None
        # A town our catalog already uses wins (within 4 steps), then the nearest real settlement.
        for p in ups[:4]:
            name = TOWN_ALIASES.get(info[p]['label'].lower(), info[p]['label'])
            if name.split(',')[0].lower() in known_towns:
                town = name
                break
        if not town:
            for p in ups:
                if info[p]['settle'] and not info[p]['hood']:
                    town = TOWN_ALIASES.get(info[p]['label'].lower(), info[p]['label'])
                    break
        region = next((info[p]['label'] for p in ups if info[p]['top']), None)
        country = next((info[p]['country'] for p in ups if info[p]['country']), None)
        it['town'] = town
        it['region'] = region
        it['country'] = country
        it['chain'] = labels
        if own_town and it['links'] >= 10:
            # Big parks are their own "town" on Explore (Yosemite, Grand Canyon, Sequoia National Park).
            it['own_town'] = True

    # No settlement up the chain: the nearest town of 1,000+ people within 40 km.
    lost = [i for i in items if not i['town'] and not i.get('own_town')]
    if lost:
        towns = gazetteer()
        for it in lost:
            best = nearest_town(towns, it['lat'], it['lng'])
            if best:
                it['town'] = TOWN_ALIASES.get(best.lower(), best)
                it['near'] = True


def gazetteer() -> list[tuple[str, float, float, int]]:
    """Every town of 1,000+ people with a map pin, one query per kind of town, kept on disk."""
    out: dict[str, tuple[str, float, float, int]] = {}
    for kind in TOWN_KINDS.replace('wd:', '').split():
        path = os.path.join(CACHE, f'towns-{kind}.json')
        if os.path.exists(path):
            rows = json.load(open(path))
        else:
            try:
                rows = sparql(f"SELECT ?t ?l ?c ?pop WHERE {{ ?t wdt:P31 wd:{kind} ; wdt:P1082 ?pop ; wdt:P625 ?c . FILTER(?pop >= 1000) ?t rdfs:label ?l FILTER(lang(?l) = 'en') }}")
            except Exception:  # a kind too big for the query service: keep its bigger towns only
                try:
                    rows = sparql(f"SELECT ?t ?l ?c ?pop WHERE {{ ?t wdt:P31 wd:{kind} ; wdt:P1082 ?pop ; wdt:P625 ?c . FILTER(?pop >= 20000) ?t rdfs:label ?l FILTER(lang(?l) = 'en') }}")
                except Exception as e:  # the others still count
                    print(f'  towns of kind {kind} skipped: {e}', file=sys.stderr)
                    continue
            json.dump(rows, open(path, 'w'))
        for r in rows:
            m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', r['c'])
            if not m:
                continue
            try:
                pop = int(float(r['pop']))
            except ValueError:
                continue
            q = qid(r['t'])
            if q not in out or out[q][3] < pop:
                out[q] = (r['l'], float(m.group(2)), float(m.group(1)), pop)
    print(f'  {len(out)} towns to pick the nearest from', file=sys.stderr)
    return list(out.values())


def nearest_town(towns, lat: float, lng: float, km: float = 40) -> str | None:
    """Bigger and close beats tiny and closest (Monticello -> Charlottesville, not Pantops)."""
    best, score = None, -1e9
    dlat = km / 111
    dlng = km / (111 * max(0.1, math.cos(math.radians(lat))))
    for name, tlat, tlng, pop in towns:
        if abs(tlat - lat) > dlat or abs(tlng - lng) > dlng:
            continue
        d = 6371 * 2 * math.asin(math.sqrt(math.sin(math.radians(tlat - lat) / 2) ** 2 + math.cos(math.radians(lat)) * math.cos(math.radians(tlat)) * math.sin(math.radians(tlng - lng) / 2) ** 2))
        if d > km:
            continue
        sc = math.log(pop) - 2 * math.log(d + 3)
        if sc > score:
            best, score = name, sc
    return best


def commons_photos(items: list[dict]) -> None:
    """Real photos only, 1280 px wide, from the item's own Commons image."""
    bad = re.compile(r'map|flag|logo|locator|coat_of_arms|seal|icon|diagram|plan\b|signature|floor|blueprint|drawing', re.I)
    want = {}
    for it in items:
        if not it.get('img'):
            continue
        name = urllib.parse.unquote(it['img'].rsplit('/', 1)[-1]).replace('_', ' ')
        if bad.search(name) or not re.search(r'\.(jpe?g|webp)$', name, re.I):
            continue
        want.setdefault('File:' + name, []).append(it)
    os.makedirs(CACHE, exist_ok=True)
    for part in chunks(list(want), 50):
        key = hashlib.sha1('|'.join(part).encode()).hexdigest()[:16]
        path = os.path.join(CACHE, f'commons-{key}.json')
        if os.path.exists(path):
            res = json.load(open(path))
        else:
            res = http_json(COMMONS, {'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'url|size',
                                      'iiurlwidth': '1280', 'titles': '|'.join(part)})
            json.dump(res, open(path, 'w'))
            time.sleep(1)
        norm = {n['to']: n['from'] for n in res.get('query', {}).get('normalized', [])}
        for page in res.get('query', {}).get('pages', {}).values():
            ii = (page.get('imageinfo') or [None])[0]
            if not ii:
                continue
            w, h = ii.get('width', 0), ii.get('height', 0)
            if w < 800 or h > w * 1.4:
                continue
            url = ii.get('thumburl') if w > 1280 else ii.get('url')
            # Thumbs now come from thumb.wikimedia.org with tracking: the same file is on upload.wikimedia.org,
            # which is what the database accepts (wikimediaUrl in src/lib/stored-place-photos.ts).
            url = re.sub(r'^https://thumb\.wikimedia\.org/', 'https://upload.wikimedia.org/', (url or '').split('?')[0])
            if not url or not url.startswith('https://upload.wikimedia.org/') or len(url) > 600:
                continue
            for it in want.get(norm.get(page['title'], page['title']), []):
                it['photo'] = url
                it['photo_link'] = ii.get('descriptionurl')


def subtype_of(it: dict, rule: str) -> str:
    if rule == 'museum-or-tour':
        return 'museum' if it['types'] & MUSEUM_TYPES else 'tour'
    return rule


# Wikidata's long country names -> the short names in src/lib/places.ts.
COUNTRY_SHORT = {
    "People's Republic of China": 'China', 'Republic of Ireland': 'Ireland', 'Czech Republic': 'Czechia',
    'Kingdom of the Netherlands': 'Netherlands', 'Russian Federation': 'Russia', 'Republic of Korea': 'South Korea',
    'State of Palestine': 'Palestine', 'Vatican City': 'Italy',
}


def same_country(a: str | None, b: str | None) -> bool:
    return not a or not b or COUNTRY_SHORT.get(a, a) == COUNTRY_SHORT.get(b, b)


def app_town_countries() -> dict[str, str]:
    """Town -> country from the app's own gazetteer (src/lib/places.ts add() lines)."""
    path = os.path.join(HERE, '..', '..', 'src', 'lib', 'places.ts')
    out: dict[str, str] = {}
    if os.path.exists(path):
        for country, names in re.findall(r"^add\('([^']+)', '([^']+)'\);", open(path).read(), re.M):
            for n in names.split(','):
                out.setdefault(n.strip().lower(), country)
    return out


def load_live() -> list[dict]:
    key = os.environ.get('SUPABASE_ANON_KEY')
    if not key:
        env = os.path.join(HERE, '..', '..', '.env')
        if os.path.exists(env):
            m = re.search(r'EXPO_PUBLIC_SUPABASE_ANON_KEY=(\S+)', open(env).read())
            key = m and m.group(1)
    if not key:
        print('No Supabase key: skipping the live dedupe (the SQL still dedupes).', file=sys.stderr)
        return []
    rows: list[dict] = []
    for off in range(0, 2_000_000, 1000):
        url = f'{SUPABASE}/rest/v1/places?select=city_key,slug,name,location&order=city_key,slug&offset={off}&limit=1000'
        req = urllib.request.Request(url, headers={'apikey': key, 'User-Agent': UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            got = json.loads(r.read())
        rows += got
        if len(got) < 1000:
            break
    return rows


# --------------------------------------------------------------------------------------------------


def build(pack_name: str, out_dir: str) -> str:
    pack = PACKS[pack_name]
    live = load_live()
    known = {r['city_key'] for r in live} | {k.split(',')[0].lower() for k in TOWN_ALIASES.values()}
    print(f'{pack_name}: live catalog {len(live)} places in {len(known)} towns', file=sys.stderr)

    items = candidates(pack)
    print(f'  {len(items)} candidates', file=sys.stderr)
    items = drop_settlements(items, pack.get('allow_areas', False))
    items.sort(key=lambda i: (-i['links'], i['name']))
    # Same name in the same spot twice (a building and its museum): keep the better known.
    seen: list[dict] = []
    for it in items:
        if any(same_name(it['name'], s['name']) and abs(it['lat'] - s['lat']) < 0.02 and abs(it['lng'] - s['lng']) < 0.02 for s in seen):
            continue
        seen.append(it)
        if len(seen) >= pack['limit'] * 1.15:
            break
    items = seen
    resolve_towns(items, known, pack.get('own_town', False))
    for it in items:
        if it.get('own_town'):
            it['town'] = it['name']
    items = [i for i in items if i.get('town')][: int(pack['limit'] * 1.1)]
    commons_photos(items)

    by_town: dict[str, list[dict]] = {}
    for r in live:
        by_town.setdefault(r['city_key'], []).append(r)
    # Same-named towns (Florence in Italy and in Alabama) would share one city page, because a place's
    # town is its name: drop the ones that clash with a town we already know, or with a bigger group of
    # this pack in another state or country. They come back once cities get real ids (database.md).
    known_country = app_town_countries()
    groups: dict[str, dict[str, int]] = {}
    for it in items:
        ck = it['town'].split(',')[0].strip().lower()
        g = groups.setdefault(ck, {})
        where = f"{it.get('region')}|{it.get('country')}"
        g[where] = g.get(where, 0) + 1
    clashes = []
    rows = []
    for it in items:
        town = it['town']
        city_key = town.split(',')[0].strip().lower()
        where = f"{it.get('region')}|{it.get('country')}"
        theirs = known_country.get(city_key)
        main = max(groups[city_key].items(), key=lambda kv: kv[1])[0]
        if not same_country(theirs, it.get('country')) or (
            where != main and groups[city_key][where] < groups[city_key][main] and not by_town.get(city_key)
        ):
            clashes.append(f"{it['name']} ({town}, {it.get('region')}, {it.get('country')})")
            continue
        # A town the catalog already has keeps its usual spelling ("New York", "Washington, DC"); a new one
        # gets its state or region and country, so Explore knows which country it is in.
        same_town = next((r['location'] for r in by_town.get(city_key, []) if r.get('location')), None)
        # The catalog's town of that name is in another country (Camden, New Jersey vs Camden, NSW).
        if same_town and ',' in same_town and it.get('country') and not same_country(same_town.rsplit(',', 1)[1].strip(), it['country']):
            if not it['country'] in same_town:
                clashes.append(f"{it['name']} ({town}, {it.get('region')}, {it.get('country')} vs {same_town})")
                continue
        if same_town:
            loc = same_town
        else:
            parts = [town] + [x for x in (it.get('region'), it.get('country')) if x and x not in town]
            loc = ', '.join(dict.fromkeys(parts))
        match = next((r for r in by_town.get(city_key, []) if same_name(r['name'], it['name'])), None)
        name = it['name'][:160]
        rows.append({
            **it,
            'city_key': city_key,
            'location': loc[:120],
            'slug': (match['slug'] if match else slug(name)[:120]) or slug(it['qid']),
            'existing': bool(match),
            'subtype': subtype_of(it, pack['subtype']),
            'name': match['name'] if match else name,
        })

    rows = rows[: pack['limit']]
    if clashes:
        print(f'  {len(clashes)} left out, town name used elsewhere: ' + '; '.join(clashes), file=sys.stderr)
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, f'catalog-{pack_name}.sql')
    write_sql(path, pack_name, pack, rows)
    write_list(os.path.join(out_dir, f'catalog-{pack_name}.md'), pack, rows)
    new = sum(1 for r in rows if not r['existing'])
    print(f'  wrote {path}: {len(rows)} places ({new} new, {len(rows) - new} already in the catalog, enriched)', file=sys.stderr)
    return path


def write_sql(path: str, pack_name: str, pack: dict, rows: list[dict]) -> None:
    sql = f"""-- {pack['title']}: {len(rows)} places from Wikidata (CC0), best known first.
-- Built by scripts/wikidata/import_places.py {pack_name} on {time.strftime('%Y-%m-%d')}. No Google calls.
-- Needs catalog-import.sql (migration 20261215010000) first. Safe to run more than once:
-- a place already in the catalog (same Wikidata id, or same town and same name) is enriched, never doubled.

select public.import_catalog_places('{pack_name}', $json$[
{body_json(rows)}
]$json$::jsonb);
"""
    open(path, 'w').write(sql)


def body_json(rows: list[dict]) -> str:
    out = []
    for r in rows:
        wiki = None
        if r.get('enwiki'):
            title = urllib.parse.unquote(r['enwiki'].rsplit('/', 1)[-1]).replace('_', ' ')
            wiki = {'title': title, 'link': r['enwiki'].replace('http://', 'https://')}
        d = {
            'wikidata_id': r['qid'], 'city_key': r['city_key'], 'slug': r['slug'], 'name': r['name'],
            'subtype': r['subtype'], 'location': r['location'], 'lat': round(r['lat'], 6), 'lng': round(r['lng'], 6),
            'fame': r['links'], 'description': (r.get('desc') or '')[:200] or None,
            'photo_url': r.get('photo'), 'photo_link': r.get('photo_link'), 'wiki': wiki,
        }
        out.append(json.dumps({k: v for k, v in d.items() if v is not None}, ensure_ascii=False).replace('$json$', ''))
    return ',\n'.join(out)


def write_list(path: str, pack: dict, rows: list[dict]) -> None:
    lines = [f"# {pack['title']}", '', f'{len(rows)} places, best known first. "in catalog" = already there, enriched.', '',
             '| # | Place | Town | Type | Photo | Note |', '|---|---|---|---|---|---|']
    for n, r in enumerate(rows, 1):
        note = 'in catalog' if r['existing'] else ('nearest town' if r.get('near') else '')
        lines.append(f"| {n} | [{r['name']}](https://www.wikidata.org/wiki/{r['qid']}) | {r['location']} | {r['subtype']} | {'yes' if r.get('photo') else ''} | {note} |")
    open(path, 'w').write('\n'.join(lines) + '\n')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('packs', nargs='*')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--out', default=os.path.join(HERE, 'out'))
    a = ap.parse_args()
    if a.list or not a.packs:
        for k, p in PACKS.items():
            print(f"{k:20} {p['limit']:>5}  {p['title']}")
        sys.exit(0)
    for p in a.packs:
        build(p, a.out)
