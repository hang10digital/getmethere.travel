"""
Builds src/lib/airline-list-data.ts: the basic airline pages, for the major airlines that don't have a
written guide yet (airline-guide-data.ts has those). Facts come from Wikidata (a tier 2 reference source,
see source-tiers.ts): IATA/ICAO codes, country, hubs, website, loyalty program and year founded.

Which airlines are listed is a hand-picked choice (Mark, Dec 2026: "the major ones, not every airline in
the world"): every alliance member, plus the big low-cost, leisure and national airlines travellers book.
Alliances come from the alliances' own member lists (Nov/Dec 2026), not Wikidata, which lags. Whether an
airline is full-service or low-cost is our own label. Airlines that stopped flying are left out (Spirit,
May 2026; Jetstar Asia, Play).

Re-run to refresh the facts (query.wikidata.org works from the container):
  python3 -I scripts/build-airline-list.py src/lib/airline-list-data.ts
then rebuild the data ledger: node scripts/data-health/build-ledger.mjs
To add an airline, add its code and Wikidata item to AIRLINES below (and KIND/ALLIANCE if it applies).
"""
import json, sys, urllib.parse, urllib.request, datetime

out = sys.argv[1]

# Code → Wikidata item, roughly in order of how much travellers fly them within each region.
AIRLINES = {
    # Short-guide airlines without a full guide (airline-guide-data.ts): Level 1 facts from here since 18 Dec 2026.
    'HA': 'Q642610', 'F9': 'Q1139541', 'WS': 'Q1059770', 'AM': 'Q381563', 'Y4': 'Q431757', 'CM': 'Q849404', 'AV': 'Q308911', 'LA': 'Q649178', 'VS': 'Q32277', 'IB': 'Q187972', 'EI': 'Q83716', 'KL': 'Q181912', 'LX': 'Q156776', 'OS': 'Q781770', 'SK': 'Q187854', 'AY': 'Q201821', 'TP': 'Q208232', 'AZ': 'Q108251249', 'TK': 'Q4548', 'FR': 'Q170614', 'U2': 'Q191551', 'W6': 'Q335147', 'VY': 'Q646741', 'DY': 'Q215392', 'EY': 'Q212304', 'SV': 'Q541179', 'ET': 'Q245233', 'CX': 'Q32141', 'NH': 'Q204284', 'JL': 'Q213140', 'KE': 'Q213147', 'CI': 'Q51756', 'BR': 'Q715113', 'TG': 'Q188710', 'MH': 'Q308952', 'QF': 'Q32491', 'NZ': 'Q204296', 'VA': 'Q727074', 'AI': 'Q69906', '6E': 'Q1057110', 'CA': 'Q51747', 'MU': 'Q291796', 'CZ': 'Q291090',
    # Alliance members
    'SN': 'Q153571', 'OU': 'Q308974', 'MS': 'Q374740', 'A3': 'Q380580', 'LO': 'Q204268', 'SA': 'Q223763', 'ZH': 'Q974899',
    'OZ': 'Q211165', 'FJ': 'Q407719', 'WY': 'Q860379', 'AT': 'Q866103', 'RJ': 'Q824225', 'UL': 'Q853293', 'AR': 'Q83535',
    'UX': 'Q332980', 'MF': 'Q147208', 'GA': 'Q512468', 'KQ': 'Q638900', 'ME': 'Q859510', 'RO': 'Q240656', 'VN': 'Q174386',
    'PR': 'Q846910',
    # North America
    'G4': 'Q1319601', 'SY': 'Q866289', 'MX': 'Q55641146', 'XP': 'Q8045045', 'TS': 'Q407869', 'PD': 'Q1811473', 'F8': 'Q4038797',
    'VB': 'Q795990',
    # Latin America and the Caribbean
    'G3': 'Q691637', 'AD': 'Q794272', 'H2': 'Q1427299', 'JA': 'Q30106175', 'FO': 'Q28958607', 'P5': 'Q1129944', 'DM': 'Q19903242',
    'BW': 'Q1036118', 'KX': 'Q1052017', 'UP': 'Q800208', 'OB': 'Q891372',
    # Europe
    'FI': 'Q216645', 'BT': 'Q300924', 'JU': 'Q460373', 'LS': 'Q1140807', 'PC': 'Q1100424', 'XQ': 'Q1137136', 'VF': 'Q483676',
    'EW': 'Q168836', 'DE': 'Q312517', 'HV': 'Q246952', 'TO': 'Q1188990', 'V7': 'Q2296193', 'LG': 'Q726813', 'WK': 'Q662050',
    'WF': 'Q28344', 'NT': 'Q864087', 'I2': 'Q1655820', 'LM': 'Q934983', 'BY': 'Q1156859', 'X3': 'Q508417', 'LL': 'Q28955954',
    'NO': 'Q73986', 'S4': 'Q2205178', 'KM': 'Q123144232',
    # Middle East and Central Asia
    'FZ': 'Q1048495', 'G9': 'Q406798', 'GF': 'Q473231', 'KU': 'Q860389', 'J9': 'Q1064048', 'XY': 'Q1189080', 'F3': 'Q24035331',
    'RX': 'Q115802741', 'LY': 'Q208489', 'KC': 'Q406828', 'HY': 'Q610003', 'J2': 'Q333679',
    # Africa
    'WB': 'Q392542', 'FA': 'Q17053011', '4Z': 'Q408831', 'DT': 'Q1050518', 'TC': 'Q407842', 'MK': 'Q407556', 'HM': 'Q407783',
    'AH': 'Q406764', 'TU': 'Q692811', 'P4': 'Q18161750', 'UR': 'Q65086967', 'HF': 'Q392864',
    # Asia
    'AK': 'Q406643', 'D7': 'Q406632', 'FD': 'Q1148568', 'QZ': 'Q745971', 'Z2': 'Q1319117', '5J': 'Q995151', 'TR': 'Q1319404',
    'VJ': 'Q853878', 'QH': 'Q51779763', 'VZ': 'Q23899316', 'PG': 'Q806487', 'DD': 'Q1065088', 'SL': 'Q15043926', 'OD': 'Q6743729',
    'ID': 'Q618960', 'JT': 'Q1056794', 'QG': 'Q1093383', 'MM': 'Q1376634', 'GK': 'Q117433', 'BC': 'Q735664', '7C': 'Q482642',
    'LJ': 'Q484872', 'TW': 'Q494775', 'BX': 'Q406932', 'HX': 'Q1035195', 'UO': 'Q1365358', 'NX': 'Q407478', 'JX': 'Q28056940',
    'IT': 'Q15434492', 'HU': 'Q292428', '3U': 'Q291944', 'FM': 'Q721994', 'HO': 'Q1713277', '9C': 'Q1340408', 'SC': 'Q1153602',
    'GS': 'Q1436155', 'JD': 'Q302642', 'IX': 'Q407343', 'SG': 'Q943813', 'QP': 'Q109536115', 'BG': 'Q863432', 'PK': 'Q204887',
    'KB': 'Q909560', 'OM': 'Q564717', 'BI': 'Q1050783',
    # Oceania
    'JQ': 'Q767627', 'PX': 'Q407675', 'TN': 'Q339237', 'SB': 'Q408408',
}

# From the alliances' member lists (Star Alliance 25 after Asiana left on 16 Dec 2026; oneworld 16; SkyTeam 18).
# Iberia Express flies as part of Iberia's oneworld membership.
ALLIANCE = {
    **{c: 'star' for c in 'SN OU MS A3 LO SA ZH'.split()},
    **{c: 'oneworld' for c in 'FJ WY AT RJ UL I2'.split()},
    **{c: 'skyteam' for c in 'AR UX MF GA KQ ME RO VN'.split()},
    # Checked against Wikipedia's member lists of the three alliances, 18 Dec 2026.
    **{c: 'oneworld' for c in 'HA IB AY CX JL MH QF'.split()},
    **{c: 'skyteam' for c in 'AM VS KL SK SV KE CI MU'.split()},
    **{c: 'star' for c in 'CM AV LX OS TP AZ TK ET NH BR TG NZ AI CA'.split()},
}

LOW_COST = set('F9 Y4 FR U2 W6 VY DY 6E G4 SY MX XP F8 VB H2 JA FO P5 DM LS PC XQ VF EW HV TO V7 I2 BY X3 LL FZ G9 J9 XY F3 FA AK D7 FD QZ Z2 5J TR VJ VZ DD SL JT QG MM GK BC 7C LJ TW BX UO IT 9C IX SG QP JQ'.split())

# The names travellers know, where Wikidata's label is a legal name or missing.
NAMES = {
    'AD': 'Azul', 'UP': 'Bahamasair', 'BG': 'Biman Bangladesh Airlines', 'BW': 'Caribbean Airlines', 'XY': 'flynas',
    'HO': 'Juneyao Air', 'FO': 'Flybondi', 'UR': 'Uganda Airlines', 'P5': 'Wingo', 'LY': 'El Al', 'ME': 'Middle East Airlines',
    'G3': 'Gol', 'DE': 'Condor', 'BT': 'airBaltic', 'VB': 'Viva', 'JA': 'JetSMART', 'LS': 'Jet2', 'TU': 'Tunisair',
    'PK': 'PIA (Pakistan International)', 'X3': 'TUI fly Germany', 'FA': 'FlySafair', 'VF': 'AJet', 'RO': 'TAROM',
}

COUNTRY = {
    "People's Republic of China": 'China', 'Republic of Ireland': 'Ireland', 'Turkey': 'Türkiye', 'The Bahamas': 'Bahamas', 'Ivory Coast': "Côte d'Ivoire",
}
COUNTRY_OF = {'CX': 'Hong Kong', 'HX': 'Hong Kong', 'UO': 'Hong Kong', 'NX': 'Macau', 'SB': 'New Caledonia', 'TN': 'French Polynesia',
              'KX': 'Cayman Islands', 'FO': 'Argentina', 'IT': 'Taiwan', 'UR': 'Uganda', 'P5': 'Colombia'}

# Wikidata lists hubs in no order: these go first (all are in Wikidata's own list).
HUB_FIRST = {
    # Short-guide airlines: our own hub order (only hubs Wikidata also lists are kept).
    'HA': 'HNL OGG KOA LIH', 'F9': 'DEN LAS MCO ATL PHL', 'WS': 'YYC YYZ YVR', 'AM': 'MEX MTY GDL', 'Y4': 'GDL TIJ MEX CUN', 'CM': 'PTY', 'AV': 'BOG SAL LIM', 'LA': 'SCL GRU LIM BOG', 'VS': 'LHR MAN', 'IB': 'MAD', 'EI': 'DUB SNN', 'KL': 'AMS', 'LX': 'ZRH GVA', 'OS': 'VIE', 'SK': 'CPH OSL ARN', 'AY': 'HEL', 'TP': 'LIS OPO', 'AZ': 'FCO LIN', 'TK': 'IST SAW', 'FR': 'DUB STN BGY', 'U2': 'LGW LTN MAN BRS GVA', 'W6': 'BUD WAW OTP LTN', 'VY': 'BCN FCO ORY', 'DY': 'OSL ARN CPH HEL', 'EY': 'AUH', 'SV': 'JED RUH', 'ET': 'ADD', 'CX': 'HKG', 'NH': 'HND NRT', 'JL': 'HND NRT', 'KE': 'ICN GMP', 'CI': 'TPE', 'BR': 'TPE', 'TG': 'BKK', 'MH': 'KUL', 'QF': 'SYD MEL BNE PER', 'NZ': 'AKL CHC WLG', 'VA': 'BNE SYD MEL', 'AI': 'DEL BOM BLR', '6E': 'DEL BOM BLR HYD', 'CA': 'PEK CTU PVG', 'MU': 'PVG SHA KMG XIY', 'CZ': 'CAN PKX URC',
    'A3': 'ATH SKG', 'GA': 'CGK DPS', 'AK': 'KUL', 'ZH': 'SZX', 'JT': 'CGK', 'ID': 'CGK', '5J': 'MNL CEB', 'G3': 'GRU',
    'AD': 'VCP', 'G4': 'LAS', 'XP': 'HVN BUR', 'HU': 'HAK PEK', '3U': 'CTU', 'PK': 'KHI ISB', 'KC': 'ALA NQZ', 'WF': 'BGO OSL',
    'OZ': 'ICN', 'SA': 'JNB', 'TS': 'YUL YYZ', 'JQ': 'MEL', 'XY': 'RUH JED', 'MF': 'XMN', 'LJ': 'ICN', 'NT': 'LPA', 'SC': 'TNA',
    'VN': 'HAN SGN', 'VJ': 'SGN HAN', 'QH': 'HAN', 'BI': 'BWN',
}

# Where Wikidata's hub list is wrong (Biman's is Dhaka, not Sylhet).
HUB_SET = {'BG': 'DAC', '6E': 'DEL', 'QF': 'SYD MEL BNE PER', 'HA': 'HNL OGG'}

# Where Wikidata's website isn't the English one.
SITE_SET = {'PC': 'https://www.flypgs.com/en'}

# Where Wikidata's program is out of date or missing: each airline's Wikipedia infobox, read 18 Dec 2026.
PROGRAM_SET = {'HA': 'Atmos Rewards', 'AI': 'Maharaja Club', 'EY': 'Etihad Guest', '6E': 'BluChip', 'KL': 'Flying Blue',
               'WS': 'WestJet Rewards', 'IB': 'Iberia Club', 'Y4': 'altitude'}

# Loyalty program values on Wikidata that aren't a program the airline runs or uses.
NOT_PROGRAMS = {'Etihad Airways', 'Japan Airlines', 'International Airlines Group', 'China Eastern Airlines', 'Qantas Airways',
                'Mileage Plan/Emirates', 'MileagePlus', 'Etihad Guest', 'Emirates', 'Mileage Plan'}

vals = ' '.join('wd:' + q for q in AIRLINES.values())
query = f'''SELECT ?a ?aLabel (SAMPLE(?icao_) AS ?icao) (GROUP_CONCAT(DISTINCT ?cl; separator="/") AS ?country)
  (GROUP_CONCAT(DISTINCT ?hubIata; separator=" ") AS ?hubs) (SAMPLE(?site_) AS ?site)
  (GROUP_CONCAT(DISTINCT ?pL; separator="/") AS ?prog) (MIN(?inc_) AS ?inc) WHERE {{
  VALUES ?a {{ {vals} }}
  OPTIONAL {{ ?a wdt:P230 ?icao_ }}
  OPTIONAL {{ ?a wdt:P17 ?c . ?c rdfs:label ?cl FILTER(lang(?cl)="en") }}
  OPTIONAL {{ ?a wdt:P113 ?hub . ?hub wdt:P238 ?hubIata }}
  OPTIONAL {{ ?a wdt:P856 ?site_ }}
  OPTIONAL {{ ?a wdt:P4446 ?p . ?p rdfs:label ?pL FILTER(lang(?pL)="en") }}
  OPTIONAL {{ ?a wdt:P571 ?inc_ }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }}
}} GROUP BY ?a ?aLabel'''
req = urllib.request.Request('https://query.wikidata.org/sparql?' + urllib.parse.urlencode({'query': query}),
                             headers={'Accept': 'application/sparql-results+json', 'User-Agent': 'airline-list-builder/1.0'})
rows = {b['a']['value'].rsplit('/', 1)[1]: {k: v['value'] for k, v in b.items()} for b in json.load(urllib.request.urlopen(req))['results']['bindings']}

lines = []
for code, qid in AIRLINES.items():
    r = rows[qid]
    name = NAMES.get(code, r['aLabel'])
    countries = [COUNTRY.get(c, c) for c in r.get('country', '').split('/') if c]
    country = COUNTRY_OF.get(code) or (countries[0] if countries else '')
    hubs = HUB_SET[code].split() if code in HUB_SET else r.get('hubs', '').split()
    first = HUB_FIRST.get(code, '').split()
    hubs = [h for h in first if h in hubs] + sorted(h for h in hubs if h not in first)
    progs = [PROGRAM_SET[code]] if code in PROGRAM_SET else [p for p in r.get('prog', '').split('/') if p and p not in NOT_PROGRAMS]
    site = SITE_SET.get(code, r.get('site', ''))
    founded = r.get('inc', '')[:4]
    kind = 'low' if code in LOW_COST else 'full'
    lines.append('|'.join([code, r.get('icao', ''), name, ALLIANCE.get(code, ''), country, ' '.join(hubs), progs[0] if progs else '', kind, site, qid, founded]))

today = datetime.date.today().isoformat()
with open(out, 'w') as f:
    f.write(f'''/**
 * Airline facts (Level 1): {len(lines)} major airlines, including the short-guide airlines in airline-guide-data.ts
 * (whose hand-written summaries stay hidden). Built by scripts/build-airline-list.py from Wikidata on {today}; alliances from
 * the alliances' own member lists. Full write-ups come later, in the weekly slot.
 *
 * One line per airline: IATA | ICAO | name | alliance | country | hubs | loyalty program | full or low | website | Wikidata item | founded.
 */
export const AIRLINE_LIST_CHECKED = '{today}';

export const AIRLINE_LIST = `{chr(10).join(lines)}`;
''')
print(len(lines), 'airlines →', out)
