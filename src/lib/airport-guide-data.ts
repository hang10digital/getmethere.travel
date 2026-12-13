/**
 * The airport guide: about 110 of the world's busiest airports (and the ones our travellers use most),
 * each with a short summary, how to get into town, and the airlines based there. Written by hand in
 * December 2026 from public sources; it is a light guide, so nothing here is live or per-visit.
 *
 * One line per airport: code | airlines based there (IATA codes, biggest first) | summary | into town.
 * Leave a field empty to skip it. The airport's name, city and time zone come from the bundled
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

export const GUIDE = `ATL|DL|Delta's home and biggest hub, and the world's busiest airport for passengers. Concourses T and A to F sit in a line, linked underground by the Plane Train.|MARTA trains run from the domestic terminal to downtown Atlanta in about 20 minutes.
DXB|EK FZ|Home of Emirates and flydubai, and the world's busiest airport for international passengers. Emirates uses Terminal 3 on its own.|The Dubai Metro Red Line stops at Terminals 1 and 3; downtown is 20 to 30 minutes away.
DFW|AA|American Airlines' biggest hub, about halfway between Dallas and Fort Worth. Five terminals are linked inside security by the Skylink train.|DART's Orange Line runs to downtown Dallas and TEXRail to Fort Worth, each in about 50 minutes.
HND|NH JL|Tokyo's closer airport and a hub for both ANA and Japan Airlines, with more and more long-haul flights. Terminal 3 handles international flights.|The Keikyu line and the Tokyo Monorail reach central Tokyo in 15 to 30 minutes.
LHR|BA VS|Britain's busiest airport and British Airways' home, with four terminals: 2, 3, 4 and 5.|The Elizabeth line, the Heathrow Express (15 minutes to Paddington) and the Piccadilly line all run into London.
DEN|UA WN F9|A hub for United, Southwest and Frontier, known for its white peaked roof. One terminal and three concourses, linked by an underground train.|The A Line train reaches Union Station downtown in about 37 minutes.
IST|TK|Turkish Airlines' home, opened in 2018 on the European side about 40 km from the centre. Turkish flies to more countries from here than any airline does from anywhere.|The M11 metro and Havaist buses run into the city; allow an hour or more.
LAX|DL AA UA AS|Southern California's main gateway, with nine terminals around a horseshoe, and a hub for Delta, American, United and Alaska.|Traffic around the horseshoe is heavy, so allow time. Taxis and rideshares pick up at LAX-it, a short shuttle ride away.
ORD|UA AA|A hub for both United and American and one of the busiest airports in the US. Terminal 5 handles most international flights.|The CTA Blue Line runs 24 hours to the Loop in about 45 minutes.
DEL|AI 6E|India's busiest airport and Air India's main hub. Terminal 3 handles international flights.|The Airport Express metro line reaches New Delhi station in about 20 minutes.
CDG|AF|Paris's main airport and Air France's home, with three terminals; Terminal 2 alone has seven halls.|RER B trains reach central Paris in about 35 minutes; the Roissybus runs to Opéra.
JFK|B6 DL AA|New York's main international airport and a hub for JetBlue, Delta and American. New terminals are being built on both sides of the airport.|AirTrain JFK links to the subway and the LIRR at Jamaica; Manhattan is 45 to 60 minutes away.
CAN|CZ|China Southern's main hub and one of the busiest airports in China.|Metro Line 3 reaches central Guangzhou in about 40 minutes.
AMS|KL|KLM's home, with every gate in one terminal and a train station right under it.|Trains reach Amsterdam Centraal in about 15 minutes.
FRA|LH|Lufthansa's biggest hub and Germany's busiest airport, with two terminals linked by the SkyLine train.|S-Bahn trains reach the city centre in about 15 minutes; long-distance trains stop here too.
PVG|MU FM|Shanghai's main international airport and a hub for China Eastern.|The Maglev reaches Longyang Road in 8 minutes; Metro Line 2 runs into the city.
SIN|SQ TR|Singapore Airlines' home, famous for Jewel's indoor waterfall, gardens and free things to do between flights.|The MRT reaches the city in 30 to 40 minutes; taxis take about 20.
MCO|WN B6|Florida's busiest airport and the gateway to Orlando's theme parks. Terminal C opened in 2022.|Brightline trains to Miami leave from Terminal C; the parks are 20 to 30 minutes by car.
LAS|WN|Las Vegas's airport, a few minutes from the Strip, with slot machines at the gates. Southwest is the biggest airline here.|Taxis and rideshares reach the Strip in 10 to 20 minutes.
ICN|KE OZ|Seoul's main international airport and Korean Air's home, often rated among the world's best. Korean Air and SkyTeam use Terminal 2.|AREX trains reach Seoul Station in 45 to 60 minutes.
CLT|AA|American Airlines' second-biggest hub, mostly people changing planes, and known for its white rocking chairs.|Uptown Charlotte is 15 to 20 minutes by car or the CATS Sprinter bus.
MIA|AA|American Airlines' gateway to Latin America and the Caribbean.|The MIA Mover links to Metrorail and Tri-Rail at the Miami Intermodal Center.
BKK|TG|Bangkok's main airport and Thai Airways' hub, about 30 km east of the city.|The Airport Rail Link reaches Phaya Thai in about 30 minutes.
SEA|AS DL|Alaska Airlines' home and a growing Delta hub.|Link light rail reaches downtown Seattle in about 40 minutes.
MAD|IB UX|Iberia's home and Spain's busiest airport. Terminal 4, under its wavy bamboo roof, is for Iberia and oneworld.|Metro Line 8 and Cercanías trains reach the city in about 30 minutes.
SFO|UA AS|United's hub across the Pacific, with four terminals around a loop linked by the AirTrain.|BART reaches downtown San Francisco in about 30 minutes.
PEK|CA|Air China's main hub and Beijing's older airport, with a vast Terminal 3.|The Capital Airport Express reaches Dongzhimen in about 20 minutes.
PKX|MU CZ|Beijing's newer airport, opened in 2019, with a starfish-shaped terminal by Zaha Hadid Architects.|The Daxing Airport Express reaches Caoqiao in about 20 minutes.
SZX|ZH|Shenzhen Airlines' home, with a honeycomb-patterned terminal.|Metro Line 11 reaches Futian in about 30 minutes.
BOM|AI 6E|Mumbai's main airport. Terminal 2 handles international flights under a roof inspired by the peacock.|Taxis and rideshares to South Mumbai take 45 to 90 minutes depending on traffic.
EWR|UA|United's East Coast hub, in New Jersey about 25 km from Manhattan. A new Terminal A opened in 2023.|AirTrain Newark links to NJ Transit and Amtrak; Penn Station is about 30 minutes away.
MEX|AM|Mexico's busiest airport and Aeroméxico's hub, right inside the city.|Metro Line 5 and Metrobús Line 4 reach the centre; taxis take 20 to 40 minutes.
CGK|GA|Jakarta's main airport and Garuda Indonesia's hub.|The airport train reaches central Jakarta in about 45 minutes.
BCN|VY|Barcelona's airport and Vueling's base. Terminal 1 has most long-haul and full-service airlines.|The Aerobús and metro L9 Sud reach the city in about 30 minutes; R2 Nord trains leave from Terminal 2.
YYZ|AC WS|Canada's busiest airport and Air Canada's main hub.|The UP Express train reaches Union Station in 25 minutes.
PHX|AA WN|A big hub for American and Southwest, close to downtown.|The PHX Sky Train links to Valley Metro Rail at 44th Street.
IAH|UA|United's hub for Latin America, about 35 km north of downtown Houston.|A taxi or rideshare downtown takes 30 to 45 minutes.
SYD|QF VA|Australia's busiest airport and Qantas's home, on Botany Bay.|The Airport Link train reaches Central in about 15 minutes.
KUL|MH AK|The hub for Malaysia Airlines and AirAsia, about 50 km south of the city. AirAsia flies from Terminal 2.|KLIA Ekspres trains reach KL Sentral in about 30 minutes.
DOH|QR|Qatar Airways' home and a big hub for changing planes between Europe, Asia and Africa.|The Doha Metro Red Line reaches the city centre in about 20 minutes.
JED|SV|Saudia's hub and the main gateway for pilgrims to Mecca.|Haramain high-speed trains run to Mecca and Medina from the airport station.
RUH|SV XY|Riyadh's airport and a hub for Saudia and flynas.|Riyadh Metro Line 4 links the airport to the city.
BOS|B6 DL|Boston's airport, right across the harbour from downtown, and JetBlue's biggest New England base.|Free Silver Line buses run to South Station; the Blue Line is a free shuttle away.
FLL|B6 WN|A busy low-cost airport for South Florida, close to the beaches and the cruise port.|Fort Lauderdale's beaches and Port Everglades are 10 to 20 minutes by car.
MSP|DL SY|Delta's Midwest hub and Sun Country's home.|METRO Blue Line light rail runs from both terminals to downtown Minneapolis.
MUC|LH|Lufthansa's second hub. Terminal 2 is shared by Lufthansa and Star Alliance, and the airport even has its own brewery.|S-Bahn lines S1 and S8 reach the city centre in about 40 minutes.
FCO|AZ|Rome's main airport and ITA Airways' hub, near the coast at Fiumicino.|The Leonardo Express reaches Roma Termini in 32 minutes.
HKG|CX UO|Cathay Pacific's home, built on reclaimed land at Chek Lap Kok.|The Airport Express reaches Central in 24 minutes.
TPE|CI BR JX|Taiwan's main international airport and the hub for China Airlines, EVA Air and Starlux.|The Taoyuan Airport MRT reaches Taipei Main Station in about 35 minutes.
DTW|DL|Delta's Detroit hub. The McNamara Terminal has an indoor tram and a tunnel of light and music.|Downtown Detroit is about 30 minutes by car.
LGA|DL AA|New York's airport closest to Manhattan, rebuilt from scratch in the 2020s.|The free Q70 LaGuardia Link bus connects to the subway at Jackson Heights.
PHL|AA|American Airlines' hub for Europe from the Northeast.|SEPTA's Airport Line train reaches Center City in about 25 minutes.
SHA|MU FM HO|Shanghai's older airport, closer in and mostly domestic, beside Hongqiao high-speed rail station.|Metro Lines 2 and 10 run into the city.
MNL|PR 5J|Manila's main airport and a hub for Philippine Airlines and Cebu Pacific. Its terminals aren't linked inside security.|Taxis and Grab rides are easiest; traffic can be heavy.
GRU|LA G3|Brazil's busiest airport and LATAM's main hub.|CPTM Line 13 trains and airport buses reach São Paulo; allow an hour or more.
BLR|6E AI|Bengaluru's airport, with a garden-themed Terminal 2.|Vayu Vajra buses and taxis reach the city; allow an hour or more.
NRT|NH JL|Tokyo's bigger international airport, about 60 km east of the city, with many long-haul flights and low-cost airlines in Terminal 3.|The Narita Express and Keisei Skyliner reach central Tokyo in 40 to 60 minutes.
BOG|AV|Avianca's home and one of Latin America's busiest airports.|Taxis and TransMilenio buses reach the centre in 30 to 45 minutes.
SLC|DL|Delta's Mountain West hub, with a new terminal from 2020. Ski resorts are under an hour away.|The TRAX Green Line runs downtown in about 20 minutes.
BWI|WN|Southwest's biggest East Coast base, between Baltimore and Washington.|MARC and Amtrak trains from BWI station reach Washington Union Station in about 35 minutes.
DCA|AA|Washington's closest airport, just across the river from the National Mall.|Metrorail's Blue and Yellow lines stop at the terminal.
IAD|UA|United's Washington hub and the region's main long-haul airport, in Virginia.|Metrorail's Silver Line reaches downtown in about 50 minutes.
SAN|WN AS|One of the closest airports to a downtown in the US, with a single runway on San Diego Bay. A new Terminal 1 is opening in stages.|The free San Diego Flyer shuttle runs to the Old Town trolley; downtown is about 10 minutes by car.
TPA|WN|Often rated one of the best airports in the US, with one central terminal and shuttles out to the gates.|Downtown Tampa is about 15 minutes by car.
AUS|WN AA|Austin's fast-growing airport, with live music in the terminal.|CapMetro bus 20 runs downtown in about 30 minutes.
BNA|WN|Nashville's airport, with live music on stages and Southwest as its biggest airline.|Downtown Nashville is about 15 minutes by car.
LGW|BA U2|London's second airport and easyJet's biggest base, south of the city.|Gatwick Express, Southern and Thameslink trains reach central London in about 30 minutes.
ZRH|LX|Swiss's hub, compact and efficient, with a train station under the terminal.|Trains reach Zürich HB in about 10 minutes.
CPH|SK|SAS's main hub, just 8 km from the city.|The metro and trains reach the centre in about 15 minutes.
OSL|SK DY|Norway's main airport and a base for SAS and Norwegian, built with lots of wood.|The Flytoget train reaches Oslo S in about 20 minutes.
ARN|SK|Sweden's main airport, about 40 km north of Stockholm.|The Arlanda Express reaches Stockholm Central in 18 minutes.
VIE|OS|Austrian Airlines' hub.|The CAT train reaches Wien Mitte in 16 minutes; the S7 is cheaper and slower.
DUB|EI FR|Ireland's main airport, home of Aer Lingus and Ryanair. With US preclearance you clear US immigration before you fly.|Airlink and Dublin Express buses reach the city centre in about 30 minutes.
LIS|TP|TAP Air Portugal's hub, unusually close to the city.|The metro Red Line reaches the centre in about 20 minutes.
PMI|FR U2 VY|Mallorca's airport and one of Spain's busiest in summer.|Bus A1 reaches Palma in about 15 minutes.
ATH|A3|Aegean Airlines' home and the gateway to the Greek islands.|Metro Line 3 and the suburban railway reach Syntagma in about 40 minutes.
MXP|U2 AZ|Milan's main long-haul airport, about 50 km northwest of the city.|The Malpensa Express reaches Milano Cadorna or Centrale in about 50 minutes.
BRU|SN|Brussels Airlines' hub.|Trains reach Brussels Central in about 20 minutes.
HEL|AY|Finnair's hub, on a short route between Europe and Asia.|Commuter trains reach Helsinki Central in about 30 minutes.
AYT|PC TK|Antalya's airport, very busy in summer with Turkish Riviera holidays.|The tram reaches Antalya; resorts are 30 to 90 minutes away by transfer.
SAW|PC|Istanbul's second airport, on the Asian side, and Pegasus Airlines' base.|Metro M4 runs to Kadıköy; Havabus to Taksim takes about an hour.
MEL|QF VA JQ|Melbourne's main airport, a base for Qantas, Virgin Australia and Jetstar.|SkyBus reaches Southern Cross Station in 20 to 30 minutes.
BNE|QF VA|Brisbane's airport and a gateway to the Gold Coast and Sunshine Coast.|Airtrain reaches the city in about 20 minutes and runs on to the Gold Coast.
AKL|NZ|Air New Zealand's hub and the country's main international airport.|Buses reach the city centre in 40 to 60 minutes; allow more at rush hour.
YVR|AC WS|Air Canada's Pacific hub, full of First Nations art.|The Canada Line reaches downtown in about 25 minutes.
YUL|AC|Air Canada's Montréal hub.|The 747 bus runs downtown around the clock.
CUN|Y4 AM|Mexico's second-busiest airport and the gateway to the Riviera Maya.|ADO buses run to downtown Cancún and Playa del Carmen; the Hotel Zone is about 20 minutes by car.
GIG|G3 LA AD|Rio's main international airport, on Ilha do Governador.|Taxis or BRT buses; allow 30 to 60 minutes to Copacabana.
LIM|LA|LATAM's Peru hub, with a new terminal opened in 2025.|Taxis to Miraflores take 45 to 90 minutes.
SCL|LA JA|Chile's main airport and LATAM's biggest hub.|Buses and taxis reach the centre in about 30 minutes.
PTY|CM|Copa Airlines' hub, linking North, Central and South America.|Taxis reach the city in about 30 minutes.
JNB|SA|Africa's busiest airport and South African Airways' hub.|The Gautrain reaches Sandton in about 15 minutes.
CAI|MS|EgyptAir's hub and the gateway to the pyramids, about 20 km from downtown.|Taxis and rideshares; Giza is about an hour away.
ADD|ET|Ethiopian Airlines' hub, Africa's biggest for changing planes.|Taxis reach the city centre in about 15 minutes.
AUH|EY|Etihad's home, with a new Terminal A from 2023. With US preclearance you clear US immigration before you fly.|Taxis and buses reach the city in about 30 minutes; Yas Island is closer.
MAA|AI 6E|Chennai's airport and a gateway to South India.|Chennai Metro's Blue Line stops at the airport.
HYD|AI 6E|Hyderabad's airport, about 30 km from the city.|Pushpak buses and taxis take about 45 minutes.
HAN|VN VJ|Vietnam Airlines' northern hub.|Bus 86 runs to the Old Quarter in about an hour; taxis take 30 to 45 minutes.
SGN|VN VJ|Vietnam's busiest airport, inside Ho Chi Minh City. Terminal 3 opened in 2025 for domestic flights.|Bus 109 and taxis reach District 1 in 30 to 45 minutes.
KIX|NH JL MM|Osaka's international airport, on an island in Osaka Bay, and the main airport for Kyoto.|The Haruka reaches Kyoto in about 75 minutes; Nankai trains reach Namba in about 40.
HNL|HA|Hawaiian Airlines' home, with open-air walkways and gardens.|TheBus and taxis reach Waikīkī in 30 to 45 minutes.
PDX|AS|Portland's airport, with a new timber roof from 2024 and shops at street prices.|The MAX Red Line runs downtown in about 40 minutes.
MDW|WN|Chicago's closer-in airport, mostly Southwest.|The CTA Orange Line reaches the Loop in about 25 minutes.
DAL|WN|Southwest's home, close to downtown Dallas.|DART bus 524 links to the Green Line at Inwood/Love Field.
OPO|TP FR|Porto's airport, often rated one of Europe's best.|Metro Line E reaches the centre in about 30 minutes.
NCE|AF U2|France's third-busiest airport, on the sea at the edge of Nice; the gateway to the Riviera and Monaco.|Tram Line 2 reaches the city centre in about 25 minutes.
AGP|FR U2 VY|The gateway to the Costa del Sol.|The C1 train reaches Málaga Centro in about 15 minutes.
GVA|LX U2|Geneva's airport, with exits to both Switzerland and France.|Trains reach Geneva Cornavin in about 7 minutes; take a free transport ticket at baggage claim.
STN|FR|Ryanair's biggest base, about 60 km northeast of London.|The Stansted Express reaches Liverpool Street in about 50 minutes.
EDI|U2 FR LM|Scotland's busiest airport.|Trams and the Airlink 100 bus reach the city centre in about 30 minutes.
MAN|LS U2|Northern England's main airport.|Trains reach Manchester Piccadilly in about 20 minutes; Metrolink trams run too.
DPS|GA QZ|Bali's airport, in the south of the island near Kuta.|Taxis and rides; Ubud is 1.5 to 2 hours away in traffic.
CPT|FA SA|Cape Town's airport, about 20 km from the city.|MyCiTi buses reach the Civic Centre in about 30 minutes.
NBO|KQ|Kenya Airways' hub and the gateway to East African safaris.|Taxis reach the city in 30 to 60 minutes.
CMN|AT|Royal Air Maroc's hub.|Al Bidaoui trains reach Casa-Port in about 40 minutes.
TLV|LY|El Al's home, between Tel Aviv and Jerusalem.|Trains reach Tel Aviv in about 15 minutes and Jerusalem in about 25.
KEF|FI|Icelandair's hub and a popular stopover between North America and Europe, about 50 km from Reykjavík.|Flybus reaches Reykjavík in about 45 minutes; the Blue Lagoon is on the way.`;
