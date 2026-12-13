/**
 * The airline guide: about 55 of the airlines our travellers fly most, each with its alliance, home
 * country, hubs, loyalty program and a short summary. Written by hand in December 2026 from public
 * sources; it is a light guide, so nothing here is live or per-visit.
 *
 * One line per airline: code | alliance (star, oneworld, skyteam or empty) | country | hubs (IATA codes,
 * biggest first) | loyalty program | summary. Names come from AIRLINE_NAMES in airport-guide-data.ts.
 */
export const AIRLINE_GUIDE = `AA|oneworld|United States|DFW CLT ORD MIA PHL PHX DCA LAX JFK|AAdvantage|The world's biggest airline by fleet and passengers, flying across the Americas and to Europe and Asia. Dallas/Fort Worth is its largest hub by far.
DL|skyteam|United States|ATL MSP DTW SLC SEA LAX JFK BOS|SkyMiles|A big US network airline known for running on time, with Atlanta as its home. Its Sky Clubs and Delta One lounges are among the best-rated in the US.
UA|star|United States|ORD DEN IAH EWR SFO IAD LAX|MileagePlus|The US airline with the most international routes, especially across the Pacific from San Francisco and to Europe from Newark.
WN||United States|DAL HOU MDW BWI DEN LAS PHX MCO|Rapid Rewards|America's biggest low-cost airline, flying point to point across the US, Mexico and the Caribbean. Two checked bags were free until 2025; it now sells assigned seats and fare bundles.
AS|oneworld|United States|SEA PDX SFO LAX ANC HNL|Atmos Rewards|Seattle's airline, now joined with Hawaiian under one company, and adding long-haul flights to Europe and Asia from Seattle.
B6||United States|JFK BOS FLL MCO SJU|TrueBlue|A New York low-cost airline with roomier seats, free fast Wi-Fi and Mint, its business class with lie-flat seats.
HA|oneworld|United States|HNL OGG KOA LIH|Atmos Rewards|Hawai'i's own airline, flying between the islands and to the US mainland, Asia and the South Pacific. Part of Alaska Air Group; joined oneworld in April 2026.
F9||United States|DEN LAS MCO ATL PHL|Frontier Miles|An ultra-low-cost airline with the animal tails: low base fares, with seats and bags paid for separately.
AC|star|Canada|YYZ YUL YVR YYC|Aeroplan|Canada's biggest airline, flying from Toronto, Montréal and Vancouver to six continents.
WS||Canada|YYC YYZ YVR|WestJet Rewards|Calgary's airline, Canada's second-biggest, flying across North America, to sun spots and to Europe.
AM|skyteam|Mexico|MEX MTY GDL|Aeroméxico Rewards|Mexico's flag carrier, flying from Mexico City across the Americas and to Europe and Asia, with close ties to Delta.
Y4||Mexico|GDL TIJ MEX CUN|v.club|Mexico's big low-cost airline, with many flights between Mexico and the US.
CM|star|Panama|PTY|ConnectMiles|Panama's airline, whose single hub at Tocumen links North, Central and South America and the Caribbean.
AV|star|Colombia|BOG SAL LIM|LifeMiles|Colombia's flag carrier and one of the oldest airlines in the world, with hubs in Bogotá and San Salvador.
LA||Chile|SCL GRU LIM BOG|LATAM Pass|South America's biggest airline group, flying from Santiago, São Paulo, Lima and Bogotá, with close ties to Delta.
BA|oneworld|United Kingdom|LHR LGW|The British Airways Club|Britain's flag carrier, flying from London Heathrow to more than 200 places. It earns and spends Avios.
VS|skyteam|United Kingdom|LHR MAN|Flying Club|A British long-haul airline known for its style, flying from Heathrow to the US, the Caribbean, Asia and Africa.
IB|oneworld|Spain|MAD|Iberia Club|Spain's flag carrier and the big airline between Europe and Latin America, from Madrid's Terminal 4.
EI||Ireland|DUB SNN|AerClub|Ireland's flag carrier, with lots of flights to the US where you clear US immigration before you leave Dublin.
AF|skyteam|France|CDG ORY|Flying Blue|France's flag carrier, flying from Paris Charles de Gaulle to around 200 places, with La Première, one of the world's most exclusive first classes.
KL|skyteam|Netherlands|AMS|Flying Blue|The world's oldest airline still flying under its own name, with everything at Amsterdam Schiphol.
LH|star|Germany|FRA MUC|Miles & More|Germany's flag carrier and the biggest airline group in Europe, with hubs in Frankfurt and Munich and a new Allegris cabin.
LX|star|Switzerland|ZRH GVA|Miles & More|Switzerland's airline, part of the Lufthansa Group, flying from Zurich and Geneva.
OS|star|Austria|VIE|Miles & More|Austria's airline, part of the Lufthansa Group, and a handy hub in Vienna for Central and Eastern Europe.
SK|skyteam|Scandinavia|CPH OSL ARN|EuroBonus|The airline of Denmark, Norway and Sweden. It left Star Alliance for SkyTeam in 2024.
AY|oneworld|Finland|HEL|Finnair Plus|Finland's airline, using Helsinki as a short way between Europe and Asia. Finnair Plus earns Avios.
TP|star|Portugal|LIS OPO|Miles&Go|Portugal's flag carrier, the big airline between Europe and Brazil, with free stopovers in Lisbon or Porto.
AZ|star|Italy|FCO LIN|Volare|Italy's flag carrier since 2021, flying from Rome Fiumicino. Part-owned by Lufthansa, it joined Star Alliance in 2026.
TK|star|Türkiye|IST SAW|Miles&Smiles|Flies to more countries than any other airline, almost all through its home at Istanbul Airport.
FR||Ireland|DUB STN BGY||Europe's biggest airline by passengers: very low fares on short flights, often from smaller airports, with everything else paid for.
U2||United Kingdom|LGW LTN MAN BRS GVA||A big European low-cost airline, often from main airports, with a bag in the cabin included.
W6||Hungary|BUD WAW OTP LTN|WIZZ Discount Club|A low-cost airline from Central and Eastern Europe, with very low fares and paid extras.
VY||Spain|BCN FCO ORY|Vueling Club|Barcelona's low-cost airline, part of IAG alongside British Airways and Iberia. It earns Avios.
DY||Norway|OSL ARN CPH HEL|Norwegian Reward|A Nordic low-cost airline flying across Scandinavia and to sun spots around Europe.
EK||United Arab Emirates|DXB|Skywards|The world's biggest long-haul airline, flying the A380 and 777 from Dubai to six continents, with showers in first class.
QR|oneworld|Qatar|DOH|Privilege Club|Flies from Doha to more than 170 places, known for Qsuite business class. Privilege Club earns Avios.
EY||United Arab Emirates|AUH|Etihad Guest|Abu Dhabi's airline, flying long haul from Zayed International, with The Residence on some A380s.
SV|skyteam|Saudi Arabia|JED RUH|Alfursan|Saudi Arabia's flag carrier, flying from Jeddah and Riyadh, and the main airline for pilgrims to Mecca.
ET|star|Ethiopia|ADD|ShebaMiles|Africa's biggest airline, linking the continent to the world through Addis Ababa.
SQ|star|Singapore|SIN|KrisFlyer|Singapore's flag carrier, known for service, and among the world's longest flights to New York.
CX|oneworld|Hong Kong|HKG|Cathay|Hong Kong's home airline, flying to Asia, Australia, Europe and North America from HKG.
NH|star|Japan|HND NRT|ANA Mileage Club|Japan's biggest airline, flying from both Tokyo airports, with The Room business class on long haul.
JL|oneworld|Japan|HND NRT|JAL Mileage Bank|Japan's flag carrier, flying from Tokyo Haneda and Narita, known for calm service and roomy economy seats.
KE|skyteam|South Korea|ICN GMP|SKYPASS|South Korea's flag carrier, flying from Seoul Incheon, and now bringing Asiana into one airline.
CI|skyteam|Taiwan|TPE|Dynasty Flyer|Taiwan's flag carrier, flying from Taipei Taoyuan across Asia and to North America, Europe and Australia.
BR|star|Taiwan|TPE|Infinity MileageLands|A Taiwanese airline from Taipei Taoyuan, with green-and-orange planes and well-rated service.
TG|star|Thailand|BKK|Royal Orchid Plus|Thailand's flag carrier, flying from Bangkok Suvarnabhumi across Asia and to Europe and Australia.
MH|oneworld|Malaysia|KUL|Enrich|Malaysia's flag carrier, flying from Kuala Lumpur across Asia and to Australia and London.
QF|oneworld|Australia|SYD MEL BNE PER|Qantas Frequent Flyer|Australia's flag carrier, from Sydney, Melbourne, Brisbane and Perth, including non-stops from Perth to London and Paris.
NZ|star|New Zealand|AKL CHC WLG|Airpoints|New Zealand's airline, flying from Auckland across the Pacific and to the US and Asia.
VA||Australia|BNE SYD MEL|Velocity|Australia's second airline, flying across the country and to the Pacific, with Qatar Airways as a part-owner.
AI|star|India|DEL BOM BLR|Maharaja Club|India's flag carrier, owned by Tata since 2022, now joined with Vistara and renewing its planes.
6E||India|DEL BOM BLR HYD|BluChip|India's biggest airline by far, low-cost and on time, flying across India and to Asia, the Middle East and Europe.
CA|star|China|PEK CTU PVG|PhoenixMiles|China's flag carrier, flying from Beijing Capital across China and to every continent.
MU|skyteam|China|PVG SHA KMG XIY|Eastern Miles|Shanghai's big airline, flying from Pudong and Hongqiao across China and abroad.
CZ||China|CAN PKX URC|Sky Pearl Club|China's biggest airline by fleet, from Guangzhou Baiyun, with lots of flights to Australia and Southeast Asia.`;
