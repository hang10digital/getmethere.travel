/**
 * The airport guide list: about 110 of the world's busiest airports (and the ones our travellers use most),
 * with the airlines biggest there. The hand-written summaries and "into town" lines were removed on
 * 18 Dec 2026 (never sourced): pages now build their intro from sourced facts (Level 1, content-levels.ts),
 * and "Getting into town" comes from airport-to-city.ts or the full guide. The airline lists are only
 * shown on full guides, where they were checked against Wikipedia airline tables.
 *
 * One line per airport: code | airlines (IATA codes, biggest first). A third and fourth field
 * (summary | into town) are still read if present, but only shown once sourced. The airport's name, city and time zone come from the bundled
 * airport lists (airport-zones-data.ts, airports-data.ts); NAMES and CITIES below fix the few that read oddly.
 */

/** Shorter or clearer names than the bundled list's. */
export const GUIDE_NAMES: Record<string, string> = {
  IST: 'Istanbul Airport',
  MSP: 'Minneapolis–Saint Paul International',
  MUC: 'Munich Airport',
  FRA: 'Frankfurt Airport',
  ATL: 'Hartsfield–Jackson Atlanta International',
  ZRH: 'Zurich Airport',
  OSL: 'Oslo Gardermoen',
  DUB: 'Dublin Airport',
  BRU: 'Brussels Airport',
  MEL: 'Melbourne Tullamarine',
  AKL: 'Auckland Airport',
  YUL: 'Montréal–Trudeau International',
  GRU: 'São Paulo–Guarulhos International',
  GIG: 'Rio de Janeiro–Galeão International',
  SCL: 'Santiago International',
  DPS: 'Bali Ngurah Rai International',
  MAN: 'Manchester Airport',
  EDI: 'Edinburgh Airport',
  OPO: 'Porto Airport',
  BLR: 'Bengaluru Kempegowda International',
  FCO: 'Rome Fiumicino',
  BCN: 'Barcelona–El Prat',
  MAD: 'Madrid–Barajas',
  BOM: 'Mumbai Chhatrapati Shivaji Maharaj International',
  DEL: 'Delhi Indira Gandhi International',
  KEF: 'Keflavík International',
};

/** The city travellers mean, where the bundled list names the airport's own town. */
export const GUIDE_CITIES: Record<string, string> = {
  KUL: 'Kuala Lumpur',
  PTY: 'Panama City',
  EDI: 'Edinburgh',
  DPS: 'Bali',
  RDU: 'Raleigh',
  DEL: 'Delhi',
};

export const AIRLINE_NAMES: Record<string, string> = {
  '3U': 'Sichuan Airlines', '5J': 'Cebu Pacific', '6E': 'IndiGo', A3: 'Aegean Airlines', AA: 'American Airlines', AC: 'Air Canada',
  AD: 'Azul', AF: 'Air France', AI: 'Air India', AK: 'AirAsia', AM: 'Aeroméxico', AS: 'Alaska Airlines', AT: 'Royal Air Maroc',
  AV: 'Avianca', AY: 'Finnair', AZ: 'ITA Airways', B6: 'JetBlue', BA: 'British Airways', BR: 'EVA Air', CA: 'Air China',
  CI: 'China Airlines', CM: 'Copa Airlines', CX: 'Cathay Pacific', CZ: 'China Southern', DL: 'Delta Air Lines', DY: 'Norwegian',
  EI: 'Aer Lingus', EK: 'Emirates', ET: 'Ethiopian Airlines', EY: 'Etihad Airways', F9: 'Frontier', FA: 'FlySafair', FI: 'Icelandair',
  FM: 'Shanghai Airlines', FR: 'Ryanair', FZ: 'flydubai', G3: 'Gol', GA: 'Garuda Indonesia', HA: 'Hawaiian Airlines', HO: 'Juneyao Air',
  IB: 'Iberia', JA: 'JetSMART', JL: 'Japan Airlines', JQ: 'Jetstar', JX: 'Starlux', KE: 'Korean Air', KL: 'KLM', KQ: 'Kenya Airways',
  LA: 'LATAM', LH: 'Lufthansa', LM: 'Loganair', LS: 'Jet2', LX: 'Swiss', LY: 'El Al', MH: 'Malaysia Airlines', MM: 'Peach',
  MS: 'EgyptAir', MU: 'China Eastern', NH: 'ANA', NZ: 'Air New Zealand', OS: 'Austrian Airlines', OZ: 'Asiana Airlines',
  PC: 'Pegasus Airlines', PR: 'Philippine Airlines', QF: 'Qantas', QR: 'Qatar Airways', QZ: 'Indonesia AirAsia', SA: 'South African Airways',
  SK: 'SAS', SN: 'Brussels Airlines', SQ: 'Singapore Airlines', SV: 'Saudia', SY: 'Sun Country', TG: 'Thai Airways', TK: 'Turkish Airlines',
  TP: 'TAP Air Portugal', TR: 'Scoot', U2: 'easyJet', UA: 'United Airlines', UO: 'HK Express', UX: 'Air Europa', VA: 'Virgin Australia',
  VJ: 'VietJet Air', VN: 'Vietnam Airlines', VS: 'Virgin Atlantic', VY: 'Vueling', W6: 'Wizz Air', WN: 'Southwest Airlines', WS: 'WestJet', XY: 'flynas',
  Y4: 'Volaris', ZH: 'Shenzhen Airlines',
};

export const GUIDE = `ATL|DL
DXB|EK FZ
DFW|AA
HND|NH JL
LHR|BA VS
DEN|UA WN F9
IST|TK
LAX|DL AA UA AS
ORD|UA AA
DEL|AI 6E
CDG|AF
JFK|B6 DL AA
CAN|CZ
AMS|KL
FRA|LH
PVG|MU FM
SIN|SQ TR
MCO|WN B6
LAS|WN
ICN|KE OZ
CLT|AA
MIA|AA
BKK|TG
SEA|AS DL
MAD|IB UX
SFO|UA AS
PEK|CA
PKX|MU CZ
SZX|ZH
BOM|AI 6E
EWR|UA
MEX|AM
CGK|GA
BCN|VY
YYZ|AC WS
PHX|AA WN
IAH|UA
SYD|QF VA
KUL|MH AK
DOH|QR
JED|SV
RUH|SV XY
BOS|B6 DL
FLL|B6 WN
MSP|DL SY
MUC|LH
FCO|AZ
HKG|CX UO
TPE|CI BR JX
DTW|DL
LGA|DL AA
PHL|AA
SHA|MU FM HO
MNL|PR 5J
GRU|LA G3
BLR|6E AI
NRT|NH JL
BOG|AV
SLC|DL
BWI|WN
DCA|AA
IAD|UA
SAN|WN AS
TPA|WN
AUS|WN AA
BNA|WN
LGW|BA U2
ZRH|LX
CPH|SK
OSL|SK DY
ARN|SK
VIE|OS
DUB|EI FR
LIS|TP
PMI|FR U2 VY
ATH|A3
MXP|U2 AZ
BRU|SN
HEL|AY
AYT|PC TK
SAW|PC
MEL|QF VA JQ
BNE|QF VA
AKL|NZ
YVR|AC WS
YUL|AC
CUN|Y4 AM
GIG|G3 LA AD
LIM|LA
SCL|LA JA
PTY|CM
JNB|SA
CAI|MS
ADD|ET
AUH|EY
MAA|AI 6E
HYD|AI 6E
HAN|VN VJ
SGN|VN VJ
KIX|NH JL MM
HNL|HA
PDX|AS
MDW|WN
DAL|WN
OPO|TP FR
NCE|AF U2
AGP|FR U2 VY
GVA|LX U2
STN|FR
EDI|U2 FR LM
MAN|LS U2
DPS|GA QZ
CPT|FA SA
NBO|KQ
CMN|AT
TLV|LY
KEF|FI`;
