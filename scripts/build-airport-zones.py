"""
Builds src/lib/airport-zones-data.ts: every airport with an IATA code and scheduled passenger service,
with its short name, the city people know it by, and its time zone. Flight cards use it to show airport
codes and to work out real flight times across time zones.

Sources: OurAirports (public domain, https://ourairports.com/data/) for airports, and mwgg/Airports
(MIT, https://github.com/mwgg/Airports) for time zones. Re-run now and then:

  mkdir -p /tmp/ap && curl -sS -o /tmp/ap/airports.csv https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/airports.csv
  curl -sS -o /tmp/ap/airports.json https://raw.githubusercontent.com/mwgg/Airports/master/airports.json
  python3 -I scripts/build-airport-zones.py /tmp/ap src/lib/airport-zones-data.ts
"""
import csv, json, re, sys

src, out = sys.argv[1], sys.argv[2]
TYPES = {'large_airport': 'L', 'medium_airport': 'M', 'small_airport': 'S'}

# Airports whose town is not the city people fly to them for.
CITY = {
    'NRT': 'Tokyo', 'HND': 'Tokyo', 'CDG': 'Paris', 'ORY': 'Paris', 'BVA': 'Paris', 'EWR': 'New York', 'JFK': 'New York',
    'LGA': 'New York', 'KIX': 'Osaka', 'ITM': 'Osaka', 'DPS': 'Bali', 'SNA': 'Orange County', 'IAD': 'Washington',
    'DCA': 'Washington', 'BWI': 'Baltimore', 'STN': 'London', 'LTN': 'London', 'LCY': 'London', 'LGW': 'London', 'LHR': 'London',
    'MXP': 'Milan', 'LIN': 'Milan', 'BGY': 'Milan', 'FCO': 'Rome', 'CIA': 'Rome', 'ICN': 'Seoul', 'GMP': 'Seoul',
    'PVG': 'Shanghai', 'SHA': 'Shanghai', 'PEK': 'Beijing', 'PKX': 'Beijing', 'KEF': 'Reykjavík', 'GRU': 'São Paulo',
    'GIG': 'Rio de Janeiro', 'EZE': 'Buenos Aires', 'AEP': 'Buenos Aires', 'MEX': 'Mexico City', 'NLU': 'Mexico City',
    'YYZ': 'Toronto', 'YUL': 'Montreal', 'BKK': 'Bangkok', 'DMK': 'Bangkok', 'SAW': 'Istanbul', 'IST': 'Istanbul',
    'CPH': 'Copenhagen', 'ARN': 'Stockholm', 'OSL': 'Oslo', 'AMS': 'Amsterdam', 'FRA': 'Frankfurt', 'ZRH': 'Zurich',
    'DXB': 'Dubai', 'DWC': 'Dubai', 'CGK': 'Jakarta', 'SFO': 'San Francisco', 'OAK': 'Oakland', 'SJC': 'San Jose',
    'MIA': 'Miami', 'FLL': 'Fort Lauderdale', 'ORD': 'Chicago', 'MDW': 'Chicago', 'IAH': 'Houston', 'HOU': 'Houston',
    'DFW': 'Dallas', 'DAL': 'Dallas', 'LAX': 'Los Angeles', 'VIE': 'Vienna', 'BRU': 'Brussels', 'PRG': 'Prague',
    'ATH': 'Athens', 'HEL': 'Helsinki', 'DUB': 'Dublin', 'LIS': 'Lisbon', 'MAD': 'Madrid', 'BCN': 'Barcelona',
    'MUC': 'Munich', 'BER': 'Berlin', 'TPE': 'Taipei', 'SYD': 'Sydney', 'MEL': 'Melbourne', 'AKL': 'Auckland',
    'SAN': 'San Diego', 'SEA': 'Seattle', 'YVR': 'Vancouver', 'NCE': 'Nice', 'VCE': 'Venice', 'NAP': 'Naples',
    'CUN': 'Cancún', 'SJD': 'Los Cabos', 'PVR': 'Puerto Vallarta', 'HNL': 'Honolulu', 'OGG': 'Maui', 'KOA': 'Kona',
    'LIH': 'Kauai', 'MLE': 'Malé', 'HKT': 'Phuket', 'SIN': 'Singapore', 'HKG': 'Hong Kong', 'DOH': 'Doha',
    'CPT': 'Cape Town', 'JNB': 'Johannesburg', 'NBO': 'Nairobi', 'RAK': 'Marrakesh', 'CMN': 'Casablanca',
    'BOS': 'Boston', 'DEN': 'Denver', 'ATL': 'Atlanta', 'LAS': 'Las Vegas', 'MSY': 'New Orleans', 'AUS': 'Austin',
    'PDX': 'Portland', 'SLC': 'Salt Lake City', 'PHX': 'Phoenix', 'MCO': 'Orlando', 'BNA': 'Nashville',
    'SCL': 'Santiago', 'LIM': 'Lima', 'BOG': 'Bogotá', 'CTG': 'Cartagena', 'EDI': 'Edinburgh', 'MAN': 'Manchester',
}
# When a city has several airports, the one to assume if someone just types the city.
PRIMARY = ['LHR', 'JFK', 'CDG', 'HND', 'ORD', 'IAD', 'MXP', 'FCO', 'ICN', 'PVG', 'PEK', 'GRU', 'EZE', 'MEX', 'BKK',
           'IST', 'DXB', 'IAH', 'DFW', 'KIX', 'SFO', 'MIA', 'YYZ', 'YUL', 'CGK', 'TPE', 'GIG', 'SVO', 'TSN', 'DEL',
           'BOM', 'KUL', 'MNL', 'SGN', 'HAN', 'LAX', 'SEA', 'BCN', 'MAD', 'OSL', 'ARN', 'CPH', 'BER', 'MUC', 'FRA',
           'SYD', 'MEL', 'AKL', 'HNL', 'LAS', 'BOS', 'DEN', 'ATL', 'SAN', 'PDX', 'SLC', 'PHX', 'MCO', 'BNA', 'AUS']

def clean(town):
    town = re.sub(r'\s*\(.*?\)', '', town or '').strip()
    return town.split(',')[0].strip().split(' / ')[0].strip()

def short(name):
    name = re.sub(r'\s*\(.*?\)', '', name)
    name = re.sub(r'\s+(International\s+)?Airport$', lambda m: ' International' if m.group(1) else '', name.strip())
    return name.replace('|', ' ').strip()

mw = json.load(open(f'{src}/airports.json', encoding='utf-8'))
tz_by_iata = {a['iata']: a['tz'] for a in mw.values() if a.get('iata') and a.get('tz')}
tz_by_icao = {a['icao']: a['tz'] for a in mw.values() if a.get('icao') and a.get('tz')}

rows, missing = [], []
for r in csv.DictReader(open(f'{src}/airports.csv', encoding='utf-8')):
    code = r['iata_code'].strip()
    if not re.fullmatch(r'[A-Z]{3}', code) or r['scheduled_service'] != 'yes' or r['type'] not in TYPES:
        continue
    tz = tz_by_icao.get(r['icao_code'] or r['ident']) or tz_by_iata.get(code)
    if not tz:
        missing.append(code)
        continue
    city = CITY.get(code) or clean(r['municipality'])
    if not city:
        continue
    rank = 0 if code in PRIMARY else 'LMS'.index(TYPES[r['type']]) + 1
    rows.append((rank, code, short(r['name']), city.replace('|', ' '), r['iso_country'], tz))
rows.sort()
zones = sorted({r[5] for r in rows})
zi = {z: i for i, z in enumerate(zones)}

with open(out, 'w', encoding='utf-8') as f:
    f.write('// Generated by scripts/build-airport-zones.py from OurAirports (public domain) and mwgg/Airports (MIT).\n')
    f.write('// Do not edit by hand. One airport per line, most important first:\n')
    f.write('// IATA code | short name | city | country | index into ZONES.\n\n')
    f.write('export const ZONES = ' + json.dumps(zones) + ';\n\n')
    f.write('export const AIRPORT_ZONES = `' + '\n'.join(f'{c}|{n}|{city}|{cc}|{zi[tz]}' for _, c, n, city, cc, tz in rows) + '`;\n')
print(len(rows), 'airports,', len(zones), 'zones, no time zone for', len(missing), missing[:20])
