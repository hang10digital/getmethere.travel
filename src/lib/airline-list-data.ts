/**
 * Airline facts (Level 1): 181 major airlines, including the short-guide airlines in airline-guide-data.ts
 * (whose hand-written summaries stay hidden). Built by scripts/build-airline-list.py from Wikidata on 2026-12-18; alliances from
 * the alliances' own member lists. Full write-ups come later, in the weekly slot.
 *
 * One line per airline: IATA | ICAO | name | alliance | country | hubs | loyalty program | full or low | website | Wikidata item | founded.
 */
export const AIRLINE_LIST_CHECKED = '2026-12-18';

export const AIRLINE_LIST = `HA|HAL|Hawaiian Airlines|oneworld|United States|HNL OGG|Atmos Rewards|full|https://www.hawaiianairlines.com/|Q642610|1929
F9|FFT|Frontier Airlines||United States|DEN|Frontier Miles|low|https://www.flyfrontier.com/|Q1139541|1994
WS|WJA|WestJet||Canada|YYC YYZ|WestJet Rewards|full|https://www.westjet.com/fr-ca|Q1059770|1994
AM|AMX|Aeroméxico|skyteam|Mexico|MEX|Aeroméxico Rewards|full|https://aeromexico.com/es-mx/|Q381563|1934
Y4|VOI|Volaris||Mexico|MEX|altitude|low|http://www.volaris.com|Q431757|2005
CM|CMP|Copa Airlines|star|Panama|PTY|ConnectMiles|full|https://www.copaair.com|Q849404|1947
AV|AVA|Avianca|star|Colombia|BOG|LifeMiles|full|https://www.avianca.com|Q308911|1919
LA|LAN|LATAM Airlines||Chile|SCL|LATAM Pass|full|http://www.latam.com/|Q649178|1929
VS|VIR|Virgin Atlantic|skyteam|United Kingdom|LHR MAN|Flying Club|full|https://www.virginatlantic.com/|Q32277|1984
IB|IBE|Iberia|oneworld|Spain|MAD|Iberia Club|full|https://www.iberia.com/|Q187972|1927
EI|EIN|Aer Lingus||Ireland|DUB|AerClub|full|https://www.aerlingus.com|Q83716|1936
KL|KLM|KLM|skyteam|Netherlands|AMS|Flying Blue|full|https://www.klm.com|Q181912|1919
LX|SWR|Swiss International Air Lines|star|Switzerland|ZRH GVA|Miles & More|full|https://www.swiss.com|Q156776|2002
OS|AUA|Austrian Airlines|star|Austria|VIE|Miles & More|full|https://www.austrian.com/|Q781770|1957
SK|SAS|Scandinavian Airlines|skyteam|Norway|CPH OSL ARN|EuroBonus|full|https://www.sas.se/|Q187854|1946
AY|FIN|Finnair|oneworld|Finland|HEL|Finnair Plus|full|https://www.finnair.com/|Q201821|1923
TP|TAP|TAP Air Portugal|star|Portugal|LIS OPO FNC|TAP Miles&Go|full|https://www.flytap.com/|Q208232|1945
AZ|ITY|ITA Airways|star|Italy|FCO LIN|Miles & More|full|https://www.ita-airways.com/|Q108251249|2020
TK|THY|Turkish Airlines|star|Türkiye|IST|Miles&Smiles|full|https://www.turkishairlines.com/|Q4548|1933
FR|RYR|Ryanair||Ireland|STN||low|https://www.ryanair.com/|Q170614|1985
U2|EZY|easyJet||United Kingdom|LTN MXP||low|https://easyjet.com|Q191551|1995
W6|WZZ|Wizz Air||Hungary|BUD||low|https://wizzair.com|Q335147|2003
VY|VLG|Vueling||Spain|BCN|Avios|low|https://www.vueling.com|Q646741|2004
DY|NOZ|Norwegian Air Shuttle||Norway|OSL ARN CPH HEL AMS BCN BGO CDG DUB LGW RIX|Norwegian Reward|low|https://www.norwegian.no/|Q215392|1993
EY|ETD|Etihad Airways||United Arab Emirates|AUH|Etihad Guest|full|https://www.etihad.com/|Q212304|2003
SV|SVA|Saudia|skyteam|Saudi Arabia|JED|Al Fursan Loyalty|full|https://www.saudia.com/|Q541179|1945
ET|ETH|Ethiopian Airlines|star|Ethiopia|ADD|ShebaMiles|full|https://www.ethiopianairlines.com|Q245233|1945
CX|CPA|Cathay Pacific|oneworld|Hong Kong|HKG|Asia Miles|full|https://www.cathaypacific.com|Q32141|1946
NH|ANA|All Nippon Airways|star|Japan|HND NRT ITM KIX|ANA Mileage Club|full|https://www.ana.co.jp|Q204284|1952
JL|JAL|Japan Airlines|oneworld|Japan|HND NRT ITM KIX|JAL Mileage Bank|full|https://www.jal.co.jp/jp/en/|Q213140|1951
KE|KAL|Korean Air|skyteam|South Korea|ICN GMP|SKYPASS|full|https://www.koreanair.com/|Q213147|1969
CI|CAL|China Airlines|skyteam|Taiwan|TPE|Dynasty Flyer|full|https://www.china-airlines.com|Q51756|1959
BR|EVA|EVA Air|star|Taiwan|TPE|Infinity MileageLands|full|https://www.evaair.com/|Q715113|1989
TG|THA|Thai Airways|star|Thailand|BKK|Royal Orchid Plus|full|http://www.thaiairways.com|Q188710|1960
MH|MAS|Malaysia Airlines|oneworld|Malaysia|KUL BKI KCH|Enrich|full|https://www.malaysiaairlines.com/|Q308952|1972
QF|QFA|Qantas Airways|oneworld|Australia|SYD MEL BNE PER|Qantas Frequent Flyer|full|https://www.qantas.com|Q32491|1920
NZ|ANZ|Air New Zealand|star|New Zealand|AKL|Airpoints|full|https://www.airnewzealand.com|Q204296|1940
VA|VOZ|Virgin Australia||Australia|BNE SYD MEL AKL CHC|Velocity Frequent Flyer|full|http://www.virginaustralia.com/|Q727074|2000
AI|AIC|Air India|star|India|DEL BOM CCU MAA|Maharaja Club|full|https://www.airindia.com|Q69906|1932
6E|IGO|IndiGo||India|DEL|BluChip|low|https://www.goindigo.in|Q1057110|2005
CA|CCA|Air China|star|China|PEK CTU PVG|PhoenixMiles|full|http://www.airchina.com/|Q51747|1988
MU|CES|China Eastern Airlines|skyteam|China|PVG SHA KMG XIY PKX|Eastern Miles|full|http://global.ceair.com|Q291796|1988
CZ|CSN|China Southern Airlines||China|CAN PKX URC CKG|Sky Pearl Club|full|http://www.csair.com/|Q291090|1988
SN|BEL|Brussels Airlines|star|Belgium|BRU|Miles & More|full|https://www.brusselsairlines.com|Q153571|2006
OU|CTN|Croatia Airlines|star|Croatia|ZAG|Miles & More|full|https://www.croatiaairlines.com/|Q308974|1990
MS|MSR|EgyptAir|star|Egypt|CAI|EgyptAir Plus|full|https://www.egyptair.com/|Q374740|1932
A3|AEE|Aegean Airlines|star|Greece|ATH SKG CFU HER KLX LCA RHO|Miles+Bonus|full|http://www.aegeanair.com|Q380580|1987
LO|LOT|LOT Polish Airlines|star|Poland|WAW|Miles & More|full|https://www.lot.com|Q204268|1929
SA|SAA|South African Airways|star|South Africa|JNB CPT|Voyager|full|https://www.flysaa.com|Q223763|1934
ZH|CSZ|Shenzhen Airlines|star|China|SZX CAN NNG SHE|PhoenixMiles|full|http://www.shenzhenair.com/|Q974899|1992
OZ|AAR|Asiana Airlines||South Korea|ICN GMP|Asiana Club|full|https://www.flyasiana.com|Q211165|1988
FJ|FJI|Fiji Airways|oneworld|Fiji|NAN SUV|Tabua Club Plus|full|http://www.fijiairways.com|Q407719|1947
WY|OMA|Oman Air|oneworld|Oman|MCT||full|http://www.omanair.com|Q860379|1993
AT|RAM|Royal Air Maroc|oneworld|Morocco|CMN||full|http://www.royalairmaroc.com|Q866103|1957
RJ|RJA|Royal Jordanian|oneworld|Jordan|AMM|Royal Club|full|http://www.rj.com|Q824225|1967
UL|ALK|SriLankan Airlines|oneworld|Sri Lanka|CMB|FlySmiLes|full|http://www.srilankan.com|Q853293|1979
AR|ARG|Aerolíneas Argentinas|skyteam|Argentina|AEP|Aerolíneas Plus|full|https://www.aerolineas.com.ar/en-us|Q83535|1950
UX|AEA|Air Europa|skyteam|Spain|MAD|Suma|full|https://www.aireuropa.com/us/en/home|Q332980|1986
MF|CXA|Xiamen Airlines|skyteam|China|XMN|Egret Card|full|https://www.xiamenair.com/|Q147208|1984
GA|GIA|Garuda Indonesia|skyteam|Indonesia|CGK DPS BPN KNO SUB UPG|GarudaMiles|full|https://www.garuda-indonesia.com/|Q512468|1947
KQ|KQA|Kenya Airways|skyteam|Kenya|NBO|Flying Blue|full|http://www.kenya-airways.com/|Q638900|1977
ME|MEA|Middle East Airlines|skyteam|Lebanon|BEY|Cedar Miles|full|https://www.mea.com.lb/|Q859510|1945
RO|ROT|TAROM|skyteam|Romania|OTP|Flying Blue|full|https://www.tarom.ro/|Q240656|1954
VN|HVN|Vietnam Airlines|skyteam|Vietnam|HAN SGN DAD||full|http://www.vietnamairlines.com/|Q174386|1956
PR|PAL|Philippine Airlines||Philippines|CEB MNL||full|https://www.philippineairlines.com|Q846910|1941
G4|AAY|Allegiant Air||United States|LAS FLL LAX MCO||low|https://www.allegiantair.com/|Q1319601|1997
SY|SCX|Sun Country Airlines||United States|MSP||low|https://www.suncountry.com/|Q866289|2002
MX|MXY|Breeze Airways||United States|||low|https://www.flybreeze.com/|Q55641146|2018
XP|VXP|Avelo Airlines||United States|HVN BUR ILM LAS MCO RDU STS||low|https://www.aveloair.com/|Q8045045|1989
TS|TSC|Air Transat||Canada|YUL YYZ YVR||full|https://www.airtransat.com/fr-CA/accueil|Q407869|1986
PD|POE|Porter Airlines||Canada|YTZ||full|https://www.flyporter.com/fr-ca/|Q1811473|2006
F8|FLE|Flair Airlines||Canada|YEG||low|https://flyflair.com/|Q4038797|2005
VB|VIV|Viva||Mexico|MTY||low|http://www.vivaaerobus.com/|Q795990|2006
G3|GLO|Gol||Brazil|BSB CGH GIG||full|http://www.voegol.com.br|Q691637|2001
AD|AZU|Azul||Brazil|VCP CNF MAO||full|http://www.voeazul.com.br/|Q794272|2008
H2|SKU|Sky Airline||Chile|SCL||low|http://www.skyairline.com|Q1427299|2002
JA|JAT|JetSMART||Chile|SCL||low|https://jetsmart.com/us/en/|Q30106175|2016
FO|FBZ|Flybondi||Argentina|AEP||low|https://flybondi.com/ar|Q28958607|2016
P5|RPB|Wingo||Colombia|BOG||low|https://www.wingo.com|Q1129944|1992
DM|DWI|Arajet||Dominican Republic|||low|https://www.arajet.com/|Q19903242|2014
BW|BWA|Caribbean Airlines||Trinidad and Tobago|POS||full|http://www.caribbean-airlines.com/|Q1036118|2006
KX|CAY|Cayman Airways||Cayman Islands|GCM||full|http://www.caymanairways.com|Q1052017|1968
UP|BHS|Bahamasair||Bahamas|NAS||full|https://www.bahamasair.com/|Q800208|1973
OB|BOV|Boliviana de Aviación||Bolivia|CBB||full|https://www.boa.bo|Q891372|2007
FI|ICE|Icelandair||Iceland|KEF|Saga Club|full|http://www.icelandair.com|Q216645|1937
BT|BTI|airBaltic||Latvia|RIX||full|http://www.airbaltic.com/|Q300924|1995
JU|ASL|Air Serbia||Serbia|BEG||full|https://www.airserbia.com/en/|Q460373|2013
LS|EXS|Jet2||United Kingdom|||low|https://www.jet2.com/|Q1140807|2002
PC|PGT|Pegasus Airlines||Türkiye|AYT SAW||low|https://www.flypgs.com/en|Q1100424|1989
XQ|SXS|SunExpress||Türkiye|ADB AYT SAW||low|https://www.sunexpress.com/tr/|Q1137136|1990
VF|TKJ|AJet||Türkiye|ESB SAW|Miles&Smiles|low|https://www.anadolujet.com/|Q483676|2008
EW|EWG|Eurowings||Germany|DUS|Miles & More|low|https://www.eurowings.com/|Q168836|1993
DE|CFG|Condor||Germany|FRA||full|https://www.condor.com|Q312517|1955
HV|TRA|Transavia||Netherlands||Flying Blue|low|http://www.transavia.com|Q246952|1965
TO|TVF|Transavia France||France|ORY|Flying Blue|low|https://www.transavia.com/accueil/fr-fr|Q1188990|2006
V7|VOE|Volotea||Spain|||low|https://www.volotea.com|Q2296193|2011
LG|LGL|Luxair||Luxembourg|LUX|Miles & More|full|http://www.luxair.lu/|Q726813|1961
WK|EDW|Edelweiss Air||Switzerland|||full|https://www.flyedelweiss.com/EN/|Q662050|1995
WF|WIF|Widerøe||Norway|BGO OSL BOO TOS TRD TRF|EuroBonus|full|https://wideroe.no/en|Q28344|1934
NT|IBB|Binter Canarias||Spain|LPA TFN||full|https://www.bintercanarias.com/|Q864087|1989
I2|IBS|Iberia Express|oneworld|Spain|MAD||low|https://www.iberiaexpress.com/|Q1655820|2011
LM|LOG|Loganair||United Kingdom|GLA||full|http://www.loganair.co.uk|Q934983|1962
BY|TOM|TUI Airways||United Kingdom|LTN||low|https://www.tui.co.uk|Q1156859|2008
X3|TUI|TUI fly Germany||Germany|HAJ|BlueMiles|low|https://www.tuifly.com|Q508417|1972
LL|LVL|Level||Spain|BCN||low|http://www.flylevel.com|Q28955954|2017
NO|NOS|Neos||Italy|MXP||full|https://www.neosair.com/|Q73986|2001
S4|RZO|Azores Airlines||Portugal|||full|https://www.azoresairlines.pt/|Q2205178|1998
KM|KMM|KM Malta Airlines||Malta|MLA||full|https://kmmaltairlines.com|Q123144232|2023
FZ|FDB|flydubai||United Arab Emirates|DXB||low|https://www.flydubai.com/|Q1048495|2008
G9|ABY|Air Arabia||United Arab Emirates|||low|https://www.airarabia.com/|Q406798|2003
GF|GFA|Gulf Air||Bahrain|BAH||full|https://www.gulfair.com|Q473231|1950
KU|KAC|Kuwait Airways||Kuwait|KWI||full|http://www.kuwaitairways.com|Q860389|1954
J9|JZR|Jazeera Airways||Kuwait|KWI||low|http://www.jazeeraairways.com|Q1064048|2005
XY|KNE|flynas||Saudi Arabia|RUH JED AHB||low|http://www.flynas.com|Q1189080|2006
F3|FAD|flyadeal||Saudi Arabia|||low||Q24035331|2016
RX|RXI|Riyadh Air||Saudi Arabia|RUH||full|https://www.riyadhair.com|Q115802741|2023
LY|ELY|El Al||Israel|TLV|EL AL Matmid Frequent Flyer Club|full|https://www.elal.co.il|Q208489|1948
KC|KZR|Air Astana||Kazakhstan|ALA NQZ||full|http://www.airastana.com/|Q406828|2001
HY|UZB|Uzbekistan Airways||Uzbekistan|TAS||full|http://www.uzairways.com|Q610003|1992
J2|AHY|Azerbaijan Airlines||Azerbaijan|GYD||full|http://azal.az/en|Q333679|1992
WB|RWD|RwandAir||Rwanda|KGL||full|http://www.rwandair.com/|Q392542|2002
FA|SFR|FlySafair||South Africa|||low|https://www.flysafair.co.za/|Q17053011|2013
4Z|LNK|Airlink||South Africa|JNB||full|https://flyairlink.com/|Q408831|1995
DT|DTA|TAAG Angola Airlines||Angola|LAD||full|http://www.taag.com/|Q1050518|1938
TC|ATC|Air Tanzania||Tanzania|DAR||full|https://www.airtanzania.co.tz/|Q407842|1977
MK|MAU|Air Mauritius||Mauritius|MRU||full|http://www.airmauritius.com|Q407556|1967
HM|SEY|Air Seychelles||Seychelles|SEZ||full|http://www.airseychelles.com|Q407783|1978
AH|DAH|Air Algérie||Algeria|ALG||full|https://airalgerie.dz/|Q406764|1953
TU|TAR|Tunisair||Tunisia|TUN||full|http://www.tunisair.com/|Q692811|1948
P4|APK|Air Peace||Nigeria|||full|http://www.flyairpeace.com/|Q18161750|2013
UR|UGD|Uganda Airlines||Uganda|||full||Q65086967|2018
HF|VRE|Air Côte d'Ivoire||Côte d'Ivoire|ABJ||full|https://www.aircotedivoire.com/|Q392864|2012
AK|AXM|AirAsia||Malaysia|KUL BKI KCH PEN|AirAsia BIG|low|http://www.airasia.com/|Q406643|1993
D7|XAX|AirAsia X||Malaysia|KUL||low|http://www.airasiax.com|Q406632|2007
FD|AIQ|Thai AirAsia||Thailand|DMK||low|http://www.airasia.com|Q1148568|2003
QZ|AWQ|Indonesia AirAsia||Indonesia|CGK||low|https://www.airasia.com/en/gb|Q745971|2004
Z2|APG|Philippines AirAsia||Philippines|MNL||low|http://www.airasia.com/ph/en/home.page|Q1319117|2010
5J|CEB|Cebu Pacific||Philippines|MNL CEB CRK DVO ILO KLO||low|https://www.cebupacificair.com|Q995151|1988
TR|TGW|Scoot||Singapore|SIN|KrisFlyer|low|http://www.flyscoot.com|Q1319404|2011
VJ|VJC|VietJet Air||Vietnam|SGN HAN||low|http://www.vietjetair.com/|Q853878|2012
QH|BAV|Bamboo Airways||Vietnam|HAN SGN||full|https://www.bambooairways.com/en/|Q51779763|2018
VZ|TVJ|Thai Vietjet Air||Thailand|BKK||low|https://th.vietjetair.com|Q23899316|2014
PG|BKP|Bangkok Airways||Thailand|DMK||full|http://www.bangkokair.com|Q806487|1968
DD|NOK|Nok Air||Thailand|DMK||low|http://www.nokair.com/|Q1065088|2004
SL|TLM|Thai Lion Air||Thailand|DMK||low|http://www.lionairthai.com/|Q15043926|2013
OD|MXD|Batik Air Malaysia||Malaysia|KUL||full|http://www.malindoair.com|Q6743729|2012
ID|BTK|Batik Air||Indonesia|CGK HLP MDC||full|https://www.batikair.com/|Q618960|2013
JT|LNI|Lion Air||Indonesia|CGK MES SUB||low|http://www.lionair.co.id/|Q1056794|1999
QG|CTV|Citilink||Indonesia|SUB||low|http://www.citilink.co.id/|Q1093383|2001
MM|APJ|Peach||Japan|KIX||low|http://www.flypeach.com|Q1376634|2011
GK|JJP|Jetstar Japan||Japan|KIX NRT||low|http://www.jetstar.com/jp/ja/home|Q117433|2011
BC|SKY|Skymark Airlines||Japan|||low|http://www.skymark.co.jp|Q735664|1996
7C|JJA|Jeju Air||South Korea|CJU||low|http://www.jejuair.net|Q482642|2005
LJ|JNA|Jin Air||South Korea|ICN GMP||low|http://www.jinair.com/|Q484872|2008
TW|TWB|Trinity Airways||South Korea|TAE||low|https://www.trinityairways.com/app/main|Q494775|2004
BX|ABL|Air Busan||South Korea|PUS||low|http://www.airbusan.com|Q406932|2007
HX|CRK|Hong Kong Airlines||Hong Kong|HKG||full|http://www.hongkongairlines.com|Q1035195|2001
UO|HKE|HK Express||Hong Kong|HKG||low|http://www.hkexpress.com|Q1365358|2004
NX|AMU|Air Macau||Macau|MFM|PhoenixMiles|full|http://www.airmacau.com.mo/|Q407478|1994
JX|SJX|Starlux Airlines||Taiwan|TPE||full|https://www.starlux-airlines.com/|Q28056940|2018
IT|TTW|Tigerair Taiwan||Taiwan|TPE||low|https://www.tigerairtw.com/|Q15434492|2014
HU|CHH|Hainan Airlines||China|HAK PEK|Fortune Wings Club|full|https://www.hainanairlines.com/|Q292428|1989
3U|CSC|Sichuan Airlines||China|CTU CKG KMG||full|http://www.sichuanair.com|Q291944|1986
FM|CSH|Shanghai Airlines||China|PVG||full|http://www.shanghai-air.com|Q721994|1985
HO|DKH|Juneyao Air||China|SHA||full|https://www.juneyaoair.com/|Q1713277|2005
9C|CQH|Spring Airlines||China|PVG||low|https://www.ch.com/|Q1340408|2004
SC|CDG|Shandong Airlines||China|TNA|PhoenixMiles|full|http://www.shandongair.com.cn/|Q1153602|1994
GS|GCR|Tianjin Airlines||China|||full|https://www.tianjin-air.com|Q1436155|2004
JD|CBJ|Beijing Capital Airlines||China|PEK||full|https://www.jdair.net/|Q302642|2010
IX|AXB|Air India Express||India|||low|http://www.airindiaexpress.in|Q407343|2005
SG|SEJ|SpiceJet||India|MAA||low|https://www.spicejet.com/|Q943813|2005
QP|AKJ|Akasa Air||India|||low|http://akasaair.com/|Q109536115|2021
BG|BBC|Biman Bangladesh Airlines||Bangladesh|DAC||full|http://www.biman-airlines.com|Q863432|1972
PK|PIA|PIA (Pakistan International)||Pakistan|KHI ISB LHE||full|https://www.piac.com.pk/|Q204887|1955
KB|DRK|Drukair||Bhutan|PBH||full|https://www.drukair.com.bt|Q909560|1981
OM|MGL|MIAT Mongolian Airlines||Mongolia|ULN||full|https://miat.com|Q564717|1956
BI|RBA|Royal Brunei Airlines||Brunei|BWN||full|https://www.flyroyalbrunei.com/|Q1050783|1974
JQ|JST|Jetstar Airways||Australia|MEL BNE CNS OOL||low|https://www.jetstar.com/us/en/|Q767627|2003
PX|ANG|Air Niugini||Papua New Guinea|POM||full|http://www.airniugini.com.pg|Q407675|1973
TN|THT|Air Tahiti Nui||French Polynesia|PPT||full|http://www.airtahitinui.com/|Q339237|1996
SB|ACI|Aircalin||New Caledonia|NOU|Flying Blue|full|https://www.aircalin.com/|Q408408|1983`;
