/**
 * What each country is like, for the World → Countries filters and the ✨ Ask AI search there: how pricey it is
 * on the ground, how far English gets you, how big it is, its landscapes ("vibes"), the trips it suits, its
 * main international airports (for flight time from home) and, for countries without a country-facts entry,
 * the best months to go.
 *
 * Sources: area in km² from Wikidata (P2046, December 2026). Everything else is hand-judged from common
 * travel knowledge in December 2026 and meant as a rough guide, not a ranking: budget is the day-to-day cost
 * of a mid-range trip (rooms, meals, getting around), not flights. Main languages live in languages.ts.
 *
 * One line per country: code · budget 1–4 · English (w widely, s some/tourist areas, l little) · area km² ·
 * vibes · trip types · gateway airports (IATA) · best months, or "-" when country-facts.ts has them.
 */
import { AIRPORT_COORDS } from './airport-coords-data';
import { AIRPORTS } from './airports-data';
import { factsFor } from './country-facts';
import { languagesOf } from './languages';

export const VIBES = [
  { value: 'beach', label: 'Beaches' },
  { value: 'tropical', label: 'Tropical' },
  { value: 'islands', label: 'Islands' },
  { value: 'desert', label: 'Desert' },
  { value: 'snow', label: 'Snow & mountains' },
  { value: 'cities', label: 'Big cities' },
  { value: 'wildlife', label: 'Wildlife' },
  { value: 'history', label: 'History & ruins' },
  { value: 'green', label: 'Lakes & forests' },
] as const;
export type Vibe = (typeof VIBES)[number]['value'];

export const TRIP_TYPES = [
  { value: 'honeymoon', label: 'Honeymoon' },
  { value: 'family', label: 'Family' },
  { value: 'food', label: 'Food & drink' },
  { value: 'adventure', label: 'Adventure' },
  { value: 'culture', label: 'Art & culture' },
  { value: 'nightlife', label: 'Nightlife' },
  { value: 'backpack', label: 'Backpacking' },
  { value: 'road', label: 'Road trips' },
  { value: 'ski', label: 'Skiing' },
  { value: 'dive', label: 'Diving & snorkelling' },
  { value: 'wellness', label: 'Wellness & retreats' },
] as const;
export type TripType = (typeof TRIP_TYPES)[number]['value'];

export const BUDGETS = [
  { value: '1', label: '$ Cheap', hint: 'Under about $75 a day' },
  { value: '2', label: '$$ Good value', hint: 'About $75–150 a day' },
  { value: '3', label: '$$$ Pricey', hint: 'About $150–250 a day' },
  { value: '4', label: '$$$$ Very pricey', hint: 'Over about $250 a day' },
] as const;

export const SIZES = [
  { value: 'tiny', label: 'Tiny', hint: 'Under 1,000 km²', max: 1_000 },
  { value: 'small', label: 'Small', hint: 'Easy to see in a week', max: 60_000 },
  { value: 'medium', label: 'Medium', hint: 'A week or two', max: 700_000 },
  { value: 'large', label: 'Large', hint: 'Pick a region', max: 3_000_000 },
  { value: 'huge', label: 'Huge', hint: 'A continent of a country', max: Infinity },
] as const;
export type Size = (typeof SIZES)[number]['value'];

export const ENGLISH = { w: 'English widely spoken', s: 'Some English, mostly in tourist areas', l: 'Little English' } as const;
export type EnglishLevel = keyof typeof ENGLISH;

/** The languages the Language filter offers: the ones most travellers ask about. */
export const LANGUAGE_FILTERS = ['English', 'Spanish', 'French', 'Portuguese', 'Italian', 'German', 'Dutch', 'Arabic', 'Russian', 'Chinese (Mandarin)', 'Swahili'] as const;

export const FLIGHT_TIMES = [
  { value: 'short', label: 'Under 3 hours', max: 3 },
  { value: 'mid', label: '3 to 6 hours', max: 6 },
  { value: 'long', label: '6 to 10 hours', max: 10 },
  { value: 'far', label: 'Over 10 hours', max: Infinity },
] as const;
export type FlightTime = (typeof FLIGHT_TIMES)[number]['value'];

export type CountryAttributes = {
  budget: 1 | 2 | 3 | 4;
  english: EnglishLevel;
  areaKm2: number;
  size: Size;
  vibes: Vibe[];
  trips: TripType[];
  gateways: string[];
  best: number[];
};

const RAW = `
DZ 2 l 2381741 desert,history,beach culture,adventure ALG 3,4,5,10,11
AO 3 l 1246700 beach,wildlife,desert adventure NBJ 5,6,7,8,9
BJ 2 l 114763 history,beach,wildlife culture,adventure COO 11,12,1,2
BW 4 s 581737 wildlife,desert,green honeymoon,adventure,family GBE,MUB,BBK -
BF 1 l 274200 history,wildlife culture,adventure OUA 11,12,1,2
BI 1 l 27834 green,beach adventure BJM 6,7,8
CV 2 s 4033 beach,islands,tropical honeymoon,family,dive RAI,SID,BVC -
CM 2 l 475442 wildlife,green,beach adventure DLA,NSI 11,12,1,2
CF 2 l 622984 wildlife,green adventure BGF 12,1,2
TD 3 l 1284000 desert,wildlife adventure NDJ 11,12,1,2
KM 2 l 2034 beach,islands,tropical dive,adventure HAH 5,6,7,8,9,10
CG 3 l 342000 wildlife,green adventure BZV 6,7,8,9
CD 3 l 2345410 wildlife,green adventure FIH,GOM 6,7,8,9
CI 2 l 322463 beach,tropical,cities food,culture ABJ -
DJ 3 l 23200 desert,beach dive,adventure JIB 11,12,1,2
EG 1 s 1010408 history,desert,beach culture,dive,family,backpack CAI,HRG,SSH,LXR -
GQ 3 l 28051 beach,green,islands adventure SSG 12,1,2
ER 2 l 117600 history,beach,desert culture,adventure ASM 10,11,12,1,2,3
SZ 2 w 17364 wildlife,green adventure,road SHO 5,6,7,8,9
ET 1 s 1129819 history,snow,wildlife culture,adventure,backpack ADD -
GA 3 l 267667 wildlife,beach,green adventure LBV 6,7,8,9
GM 1 w 11300 beach,wildlife,tropical backpack,family BJL 11,12,1,2,3,4
GH 2 w 238535 beach,history,tropical culture,food,backpack ACC -
GN 2 l 245857 green,wildlife adventure CKY 11,12,1,2,3
GW 2 l 36125 islands,beach,wildlife adventure OXB 12,1,2,3,4
KE 2 w 581309 wildlife,beach,cities honeymoon,adventure,family NBO,MBA -
LS 2 w 30355 snow,green adventure,road,ski MSU 3,4,5,9,10,11
LR 2 w 111369 beach,green adventure ROB 11,12,1,2,3
LY 2 l 1759540 desert,history culture,adventure MJI 3,4,10,11
MG 2 l 587295 wildlife,beach,islands,tropical adventure,dive,honeymoon TNR,NOS -
MW 1 w 118484 green,wildlife,beach adventure,backpack LLW,BLZ 5,6,7,8,9,10
ML 2 l 1241231 desert,history culture,adventure BKO 11,12,1,2
MR 2 l 1030700 desert,history adventure,culture NKC 11,12,1,2,3
MU 3 w 2040 beach,islands,tropical honeymoon,family,dive MRU -
MA 1 s 446550 desert,history,snow,beach,cities culture,food,adventure,backpack,road RAK,CMN,FEZ,TNG -
MZ 2 l 801590 beach,islands,tropical,wildlife dive,honeymoon,adventure MPM,VNX -
NA 3 w 825615 desert,wildlife road,adventure,honeymoon WDH -
NE 2 l 1267000 desert,history adventure NIM 11,12,1,2
NG 2 w 923768 cities,beach food,nightlife,culture LOS,ABV -
RE 3 l 2512 islands,tropical,snow,beach adventure,family,dive RUN 5,6,7,8,9,10,11
RW 3 w 26338 wildlife,green adventure,honeymoon KGL -
ST 3 l 1001 islands,tropical,beach,green honeymoon,adventure TMS 6,7,8,9
SN 2 l 196722 beach,history,wildlife culture,food,backpack DSS -
SC 4 w 459 beach,islands,tropical honeymoon,dive,family SEZ -
SL 2 w 71740 beach,wildlife,tropical adventure,backpack FNA 11,12,1,2,3,4
SO 2 l 637657 beach,desert adventure MGQ 12,1,2,3
ZA 2 w 1220813 wildlife,beach,cities,green food,adventure,road,honeymoon,family JNB,CPT,DUR -
SS 3 l 644329 wildlife adventure JUB 12,1,2
SD 2 l 1878000 desert,history culture,adventure KRT 11,12,1,2
TZ 3 w 947303 wildlife,beach,islands,snow,tropical honeymoon,adventure,dive,family DAR,JRO,ZNZ -
TG 1 l 56785 beach,green culture,adventure LFW 11,12,1,2
TN 1 s 163610 beach,desert,history family,culture,food TUN,DJE,MIR -
UG 2 w 241038 wildlife,green adventure,backpack EBB -
ZM 3 w 752618 wildlife,green adventure,honeymoon LUN,LVI -
ZW 3 w 390757 wildlife,history adventure,honeymoon HRE,VFA -
AF 2 l 652230 snow,history adventure KBL 5,6,9,10
AM 1 s 29743 snow,history culture,food,road,backpack EVN -
AZ 2 s 86600 history,cities,snow food,culture,road GYD -
BH 3 s 787 cities,desert,beach nightlife,food BAH 11,12,1,2,3
BD 1 l 147570 green,wildlife,beach culture,backpack,adventure DAC 11,12,1,2
BT 4 s 38394 snow,history,green culture,adventure,wellness PBH -
BN 3 s 5765 green,wildlife culture,family BWN 2,3,4,5,6,7,8,9
KH 1 s 181035 history,beach,tropical,islands culture,backpack,food,honeymoon KTI,SAI -
CN 2 l 9562910 cities,history,snow,green culture,food,adventure,road PEK,PVG,CAN,CTU -
HK 3 w 2755 cities,islands food,nightlife,family HKG -
IN 1 w 3287593 history,cities,beach,snow,desert,wildlife culture,food,backpack,adventure,wellness DEL,BOM,BLR,MAA,GOI -
ID 1 s 1916907 beach,islands,tropical,green dive,honeymoon,backpack,adventure,wellness DPS,CGK -
IR 1 l 1648195 history,desert,snow,cities culture,food,ski IKA 3,4,5,9,10,11
IQ 2 l 437072 history,desert culture,adventure BGW,EBL 3,4,10,11
IL 3 w 20770 history,beach,desert,cities food,nightlife,culture TLV 3,4,5,9,10,11
JP 3 l 377974 cities,snow,history,green food,culture,ski,family,road,honeymoon NRT,HND,KIX,CTS,FUK -
JO 2 s 89341 desert,history culture,adventure,road,dive AMM,AQJ -
KZ 2 l 2724910 snow,desert,cities adventure,road,ski ALA,NQZ -
KW 3 s 17818 cities,desert food KWI 11,12,1,2,3
KG 1 l 199951 snow,green adventure,backpack,road BSZ 6,7,8,9
LA 1 s 236800 green,history,tropical backpack,culture,adventure VTE,LPQ -
LB 2 s 10452 history,beach,snow,cities food,nightlife,culture BEY 4,5,6,9,10
MO 3 s 118 cities,history food,nightlife MFM 10,11,12,3,4
MY 2 w 330803 tropical,islands,beach,cities,green food,dive,family,backpack KUL,PEN,BKI -
MV 4 w 298 beach,islands,tropical honeymoon,dive,wellness MLE -
MN 2 l 1564116 desert,snow,wildlife adventure,road UBN 6,7,8,9
MM 1 l 676577 history,beach,green culture,adventure RGN,MDL 11,12,1,2
NP 1 s 147181 snow,history,wildlife adventure,backpack,culture KTM -
KP 3 l 120540 cities,history culture FNJ 4,5,9,10
OM 3 s 309500 desert,beach,snow,history road,adventure,dive,honeymoon MCT -
PK 1 s 881913 snow,history,desert adventure,road,culture,food ISB,LHE,KHI 4,5,6,9,10
PS 2 s 6020 history,cities culture,food TLV 3,4,5,10,11
PH 1 w 343448 beach,islands,tropical dive,honeymoon,backpack,family MNL,CEB -
QA 3 w 11437 cities,desert family,food,culture DOH -
SA 3 s 2250000 desert,history,cities,beach culture,adventure,dive RUH,JED -
SG 3 w 719 cities,tropical,green food,family,nightlife SIN -
KR 2 s 100295 cities,snow,green,history food,nightlife,culture,ski ICN,PUS -
LK 1 w 65610 beach,tropical,wildlife,history,green honeymoon,culture,backpack,adventure,road CMB -
SY 2 l 185180 history,desert culture DAM 4,5,10,11
TW 2 s 36197 cities,green,snow,islands food,nightlife,culture,road TPE,KHH -
TJ 1 l 143100 snow adventure,road DYU 6,7,8,9
TH 1 s 513120 beach,islands,tropical,cities,history food,backpack,honeymoon,dive,nightlife,family,wellness BKK,HKT,CNX -
TL 2 l 14919 beach,islands,tropical dive,adventure DIL 5,6,7,8,9,10
TM 2 l 491210 desert,history culture,adventure ASB 4,5,9,10
AE 3 w 83600 cities,desert,beach family,nightlife,food,honeymoon DXB,AUH -
UZ 1 l 448978 history,desert culture,food,road TAS,SKD -
VN 1 s 331690 beach,green,cities,history,tropical food,backpack,culture,adventure,road SGN,HAN,DAD -
YE 2 l 455503 history,desert,islands adventure SAH 10,11,12,1,2,3
AL 1 s 28748 beach,snow,history road,backpack,food,adventure TIA -
AD 3 s 468 snow,green ski,adventure,family BCN 12,1,2,3,6,7,8,9
AT 3 w 83879 snow,cities,green,history ski,culture,food,family,road VIE,SZG,INN -
BY 1 l 207597 cities,green,history culture MSQ 5,6,7,8,9
BE 3 w 30688 cities,history food,culture,nightlife BRU -
BA 1 s 51209 history,snow,green culture,food,backpack,adventure SJJ -
BG 1 s 110994 beach,snow,history ski,backpack,food,family SOF,VAR -
HR 2 s 56594 beach,islands,history,green honeymoon,road,food,nightlife,family,dive ZAG,SPU,DBV -
CY 2 w 9242 beach,history,islands family,nightlife,food,dive LCA,PFO -
CZ 2 w 78871 cities,history,green culture,food,nightlife PRG -
DK 4 w 42925 cities,beach,islands food,culture,family CPH -
EE 2 w 45335 cities,green,history culture,food TLL -
FO 4 s 1399 islands,green road,adventure FAE -
FI 4 w 338478 snow,green,cities adventure,family,wellness,ski HEL,RVN -
FR 3 s 643801 cities,beach,snow,history,green food,culture,honeymoon,ski,road,family CDG,NCE,LYS -
GE 1 s 69700 snow,history,cities food,adventure,road,backpack,ski TBS,KUT -
DE 3 w 357588 cities,history,snow,green culture,food,nightlife,road FRA,MUC,BER -
GI 3 w 7 beach,history family,culture GIB 4,5,6,9,10
GR 2 s 131957 beach,islands,history food,honeymoon,family,nightlife,culture,dive ATH,HER,JTR -
GL 4 s 2166086 snow,islands,wildlife adventure GOH 6,7,8,3
HU 2 w 93011 cities,history,green culture,nightlife,food,wellness BUD -
IS 4 w 103004 snow,islands,green,wildlife adventure,road,honeymoon KEF -
IE 3 w 69797 green,history,cities road,food,nightlife,culture DUB,SNN -
IT 3 s 302068 cities,history,beach,snow,green food,culture,honeymoon,road,ski,family FCO,MXP,VCE,NAP -
XK 1 s 10909 history,snow culture,backpack,adventure PRN 5,6,7,8,9
LV 2 w 64594 cities,beach,green culture,food,nightlife RIX -
LI 4 w 161 snow,green adventure,ski ZRH 6,7,8,9,12,1,2
LT 2 w 65300 cities,beach,history culture,food VNO -
LU 4 w 2593 cities,green,history culture,food LUX 5,6,7,8,9
MT 2 w 316 beach,islands,history dive,culture,nightlife,family MLA -
MD 1 s 33844 green,history food,culture RMO 5,6,9,10
MC 4 w 2 beach,cities honeymoon,nightlife NCE 5,6,7,8,9
ME 2 s 13883 beach,snow,history,green road,adventure,honeymoon,family TGD,TIV -
NL 3 w 42201 cities,green,history culture,food,nightlife,family AMS -
MK 1 s 25713 history,green,snow culture,food,backpack SKP,OHD 5,6,7,8,9
NO 4 w 385207 snow,green,islands,wildlife road,adventure,ski,honeymoon OSL,BGO,TOS -
PL 2 s 312683 cities,history,snow,green culture,food,nightlife,ski WAW,KRK -
PT 2 w 92225 beach,cities,history,islands food,culture,family,road,honeymoon LIS,OPO,FAO,FNC -
RO 1 s 238397 history,snow,green culture,road,adventure OTP,CLJ -
RU 2 l 17098246 cities,snow,history culture,adventure SVO,LED 5,6,7,8,9
SM 3 s 61 history culture,family BLQ 5,6,7,8,9
RS 1 s 88499 cities,history,green nightlife,food,culture BEG -
SK 2 s 49034 snow,history,green ski,adventure,culture BTS -
SI 2 w 20271 snow,green,history adventure,road,food,honeymoon LJU -
ES 2 s 505990 beach,cities,history,islands,snow food,nightlife,culture,family,honeymoon,road MAD,BCN,AGP,PMI -
SE 4 w 447425 cities,green,islands,snow culture,food,adventure,family ARN,GOT -
CH 4 w 41291 snow,green,cities ski,adventure,road,honeymoon,family,wellness ZRH,GVA -
TR 1 s 783562 history,beach,cities food,culture,family,honeymoon,adventure IST,AYT -
UA 1 s 603550 cities,history,beach culture,food WAW 5,6,7,8,9
GB 3 w 242495 cities,history,green culture,food,nightlife,road,family LHR,MAN,EDI -
VA 3 w 1 history culture FCO 4,5,9,10
AG 4 w 440 beach,islands,tropical honeymoon,family ANU -
AW 4 w 193 beach,islands,desert family,honeymoon,dive AUA -
BS 4 w 13878 beach,islands,tropical family,honeymoon,dive NAS -
BB 4 w 439 beach,islands,tropical food,family,honeymoon BGI -
BZ 2 w 22966 beach,tropical,islands,history,wildlife dive,adventure,honeymoon,backpack BZE -
BM 4 w 53 beach,islands family,honeymoon,dive BDA -
CA 3 w 9984670 snow,cities,wildlife,green road,ski,adventure,family,food YYZ,YVR,YUL,YYC -
KY 4 w 262 beach,islands,tropical dive,family,honeymoon GCM -
CR 3 s 51180 tropical,beach,wildlife,green adventure,family,honeymoon,wellness SJO,LIR -
CU 2 s 109884 beach,history,tropical,cities culture,nightlife,backpack HAV,VRA -
CW 3 w 444 beach,islands,tropical dive,family CUR 1,2,3,4,5,6,7,8,9,10,11,12
DM 2 w 751 tropical,green,islands adventure,dive DOM -
DO 2 s 48671 beach,tropical,islands family,honeymoon,adventure PUJ,SDQ -
SV 1 s 21041 beach,tropical,history adventure,backpack SAL -
GD 3 w 349 beach,islands,tropical honeymoon,dive,family GND 1,2,3,4,5
GP 3 l 1628 beach,islands,tropical family,dive,adventure PTP 12,1,2,3,4
GT 1 s 108889 history,tropical,green culture,backpack,adventure GUA -
HT 2 l 27750 beach,history,tropical culture PAP 11,12,1,2,3
HN 1 s 112492 beach,islands,tropical,history dive,backpack,adventure SAP,RTB -
JM 3 w 10992 beach,tropical,islands food,honeymoon,family,nightlife MBJ,KIN -
MQ 3 l 1128 beach,islands,tropical food,family,dive FDF 12,1,2,3,4
MX 2 s 1960647 beach,history,cities,desert,tropical food,culture,honeymoon,family,dive,backpack,nightlife MEX,CUN,SJD,GDL -
NI 1 s 120340 beach,tropical,history backpack,adventure MGA -
PA 2 s 74177 beach,islands,tropical,cities food,dive,adventure,family PTY -
PR 3 w 9104 beach,tropical,islands,history food,family,nightlife SJU -
KN 4 w 272 beach,islands,tropical honeymoon,family SKB 12,1,2,3,4
LC 4 w 617 beach,islands,tropical honeymoon,dive,adventure UVF -
VC 3 w 389 beach,islands,tropical honeymoon,dive SVD 12,1,2,3,4,5
TT 2 w 5128 beach,islands,tropical food,nightlife,dive POS 1,2,3,4,5
TC 4 w 417 beach,islands honeymoon,dive,family PLS -
US 3 w 9833517 cities,beach,desert,snow,wildlife,green road,family,food,ski,nightlife,adventure JFK,LAX,ORD,MIA,SFO -
VI 3 w 346 beach,islands,tropical dive,family,honeymoon STT 12,1,2,3,4
VG 4 w 153 beach,islands,tropical honeymoon,dive EIS 12,1,2,3,4
AR 2 s 2780085 snow,cities,desert,green,wildlife food,nightlife,adventure,road,culture EZE,BRC,MDZ -
BO 1 l 1098581 snow,desert,history adventure,backpack,culture LPB,VVI -
BR 2 l 8509361 beach,tropical,cities,wildlife,green nightlife,food,adventure,family GRU,GIG -
CL 3 s 756102 desert,snow,green,islands adventure,road,food,ski SCL -
CO 1 s 1141748 tropical,beach,cities,green food,nightlife,backpack,adventure,culture BOG,MDE,CTG -
EC 2 s 257204 islands,wildlife,snow,tropical adventure,backpack,dive UIO,GYE -
GF 3 l 83534 tropical,wildlife,green adventure CAY 7,8,9,10,11
GY 3 w 214970 tropical,wildlife,green adventure GEO 9,10,11,2,3
PY 1 l 406756 green,history,wildlife culture,adventure ASU 4,5,6,7,8,9
PE 1 s 1285216 history,snow,desert,beach,tropical food,culture,adventure,backpack LIM,CUZ -
SR 2 s 163270 tropical,wildlife,green adventure,culture PBM 8,9,10,11,2,3
UY 2 s 176215 beach,cities food,family,road MVD -
VE 2 l 912050 beach,tropical,snow,islands,green adventure CCS 12,1,2,3,4
AU 3 w 7688287 beach,cities,desert,wildlife,tropical road,family,dive,food,adventure,honeymoon SYD,MEL,BNE,PER -
CK 3 w 240 beach,islands,tropical honeymoon,dive,family RAR -
FJ 3 w 18274 beach,islands,tropical honeymoon,dive,family NAN -
PF 4 l 4167 beach,islands,tropical honeymoon,dive PPT -
GU 3 w 544 beach,islands,tropical dive,family GUM 1,2,3,4,5,12
KI 3 w 811 islands,beach,tropical dive,adventure TRW 4,5,6,7,8,9,10
MH 3 w 181 islands,beach,tropical dive,adventure MAJ 12,1,2,3,4
FM 3 w 702 islands,tropical,history dive,adventure PNI,TKK 1,2,3,4
NR 3 w 21 islands,tropical adventure INU 3,4,5,6,7,8,9,10
NC 4 l 18576 beach,islands,tropical dive,honeymoon,family NOU -
NZ 3 w 268021 snow,green,beach,wildlife road,adventure,ski,honeymoon,family AKL,CHC,ZQN -
PW 4 w 466 islands,beach,tropical dive,honeymoon ROR 11,12,1,2,3,4
PG 3 s 462840 tropical,islands,green,wildlife dive,adventure POM 5,6,7,8,9,10
WS 2 w 2842 beach,islands,tropical honeymoon,family APW -
SB 3 w 28400 islands,tropical,history dive,adventure HIR 5,6,7,8,9,10
TO 3 w 749 islands,beach,wildlife,tropical dive,adventure TBU 5,6,7,8,9,10
TV 3 w 26 islands,beach,tropical adventure FUN 5,6,7,8,9,10
VU 3 w 12190 islands,beach,tropical dive,adventure,honeymoon VLI -
AQ 4 w 14106900 snow,wildlife adventure USH -
`;

let table: Map<string, CountryAttributes> | null = null;

function load(): Map<string, CountryAttributes> {
  if (table) return table;
  table = new Map();
  for (const line of RAW.trim().split('\n')) {
    const [code, budget, english, area, vibes, trips, gateways, best] = line.split(' ');
    const km2 = Number(area);
    table.set(code, {
      budget: Number(budget) as CountryAttributes['budget'],
      english: english as EnglishLevel,
      areaKm2: km2,
      size: SIZES.find((s) => km2 < s.max)!.value,
      vibes: vibes.split(',') as Vibe[],
      trips: trips.split(',') as TripType[],
      gateways: gateways.split(','),
      best: best === '-' ? (factsFor(code)?.best ?? []) : best.split(',').map(Number),
    });
  }
  return table;
}

/** What a country is like, or null for a code we have no line for. */
export function attributesFor(code: string): CountryAttributes | null {
  return load().get(code.toUpperCase()) ?? null;
}

/** "$$" */
export const budgetSigns = (b: number) => '$'.repeat(b);

/** Whether a country's main languages include this one ("English" also counts where English is widely spoken). */
export function speaks(code: string, language: string): boolean {
  if (language === 'English' && attributesFor(code)?.english === 'w') return true;
  return languagesOf(code).some((l) => l.toLowerCase() === language.toLowerCase());
}

let coords: Map<string, [number, number]> | null = null;
function airportCoords(code: string | undefined): [number, number] | null {
  if (!code) return null;
  if (!coords) {
    coords = new Map();
    for (const line of AIRPORT_COORDS.split('\n')) {
      const [c, lat, lng] = line.trim().split(' ');
      if (c && lat && lng) coords.set(c, [Number(lat), Number(lng)]);
    }
  }
  return coords.get(code.toUpperCase()) ?? null;
}

/** The country an airport is in, from the bundled airport list ("SAN" → "US"). */
export function airportCountry(code: string): string | undefined {
  const m = AIRPORTS.match(new RegExp(`\\|${code.toUpperCase().replace(/[^A-Z]/g, '')}\\|[^|\\n]*\\|([A-Z]{2})-`));
  return m?.[1];
}

const toRad = (d: number) => (d * Math.PI) / 180;
function km(a: [number, number], b: [number, number]) {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Rough non-stop flying time in hours from an airport to the nearest of a country's main airports: great-circle
 * distance at about 800 km/h plus half an hour for take-off and landing. Null when we can't place either end.
 * Real trips with a connection take longer; this is for "how far is it", not for booking.
 */
export function flightHours(from: string | undefined, code: string): number | null {
  // Your own country isn't a flight away.
  if (from && airportCountry(from) === code.toUpperCase()) return null;
  const home = airportCoords(from);
  const a = attributesFor(code);
  if (!home || !a) return null;
  let best = Infinity;
  for (const g of a.gateways) {
    const there = airportCoords(g);
    if (there) best = Math.min(best, km(home, there));
  }
  return best === Infinity ? null : best / 800 + 0.5;
}

/** "~6h flight", "<1h flight" */
export function flightLabel(hours: number): string {
  return hours < 1 ? '<1h flight' : `~${Math.round(hours)}h flight`;
}

export const flightBand = (hours: number): FlightTime => FLIGHT_TIMES.find((f) => hours < f.max)!.value;

/** One line on what a country is like, for Ask AI: "Budget $$ (about $75–150 a day) · English widely spoken · …". */
export function attributesText(code: string): string {
  const a = attributesFor(code);
  if (!a) return '';
  const b = BUDGETS.find((x) => x.value === String(a.budget))!;
  const size = SIZES.find((s) => s.value === a.size)!;
  return [
    `Budget ${budgetSigns(a.budget)} (${b.hint.toLowerCase()} on the ground)`,
    ENGLISH[a.english],
    `${size.label} (${Math.round(a.areaKm2).toLocaleString('en-US')} km²)`,
    `Known for: ${a.vibes.map((v) => VIBES.find((x) => x.value === v)!.label.toLowerCase()).join(', ')}`,
    `Good for: ${a.trips.map((t) => TRIP_TYPES.find((x) => x.value === t)!.label.toLowerCase()).join(', ')}`,
    `Main airports: ${a.gateways.join(', ')}`,
  ].join(' · ');
}
