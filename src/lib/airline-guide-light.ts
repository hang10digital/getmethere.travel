/**
 * What the lighter airline guides add to airline-guide-data.ts: the airline's website, whether it's a
 * full-service or low-cost airline (which decides the general fare and bag advice), and its cabins.
 * Checked December 2026. Airlines with a full guide (airline-guide-full.ts) aren't listed here.
 *
 * One line per airline: code | full or low | website | cabins, comma-separated.
 */
const LIGHT = `HA|full|https://www.hawaiianairlines.com|Main Cabin, Extra Comfort, First Class, Business (long haul)
F9|low|https://www.flyfrontier.com|Economy, UpFront Plus
WS|full|https://www.westjet.com|Economy, Premium, Business
AM|full|https://www.aeromexico.com|Economy, Premier (business)
Y4|low|https://www.volaris.com|Economy
CM|full|https://www.copaair.com|Economy, Business
AV|full|https://www.avianca.com|Economy, Business, Insignia (premium)
LA|full|https://www.latamairlines.com|Economy, Premium Economy, Premium Business
VS|full|https://www.virginatlantic.com|Economy, Premium, Upper Class
IB|full|https://www.iberia.com|Economy, Premium Economy, Business
EI|full|https://www.aerlingus.com|Economy, Business
KL|full|https://www.klm.com|Economy, Economy Comfort, Premium Comfort, Business
LX|full|https://www.swiss.com|Economy, Premium Economy, Business, First
OS|full|https://www.austrian.com|Economy, Premium Economy, Business
SK|full|https://www.flysas.com|SAS Go, SAS Plus, SAS Business
AY|full|https://www.finnair.com|Economy, Premium Economy, Business
TP|full|https://www.flytap.com|Economy, Business
AZ|full|https://www.ita-airways.com|Economy, Premium Economy, Business
TK|full|https://www.turkishairlines.com|Economy, Business
FR|low|https://www.ryanair.com|Economy
U2|low|https://www.easyjet.com|Economy
W6|low|https://wizzair.com|Economy
VY|low|https://www.vueling.com|Economy
DY|low|https://www.norwegian.com|Economy
EY|full|https://www.etihad.com|Economy, Business, First
SV|full|https://www.saudia.com|Economy, Business
ET|full|https://www.ethiopianairlines.com|Economy, Business
CX|full|https://www.cathaypacific.com|Economy, Premium Economy, Business, First
NH|full|https://www.ana.co.jp|Economy, Premium Economy, Business, First
JL|full|https://www.jal.co.jp|Economy, Premium Economy, Business, First
KE|full|https://www.koreanair.com|Economy, Business, First
CI|full|https://www.china-airlines.com|Economy, Premium Economy, Business
BR|full|https://www.evaair.com|Economy, Premium Economy, Business
TG|full|https://www.thaiairways.com|Economy, Premium Economy, Business
MH|full|https://www.malaysiaairlines.com|Economy, Business
QF|full|https://www.qantas.com|Economy, Premium Economy, Business, First
NZ|full|https://www.airnewzealand.com|Economy, Premium Economy, Business
VA|full|https://www.virginaustralia.com|Economy, Economy X, Business
AI|full|https://www.airindia.com|Economy, Premium Economy, Business, First
6E|low|https://www.goindigo.in|Economy, IndiGoStretch (business)
CA|full|https://www.airchina.com|Economy, Premium Economy, Business, First
MU|full|https://www.ceair.com|Economy, Premium Economy, Business
CZ|full|https://www.csair.com|Economy, Premium Economy, Business`;

export type AirlineLight = { kind: 'full' | 'low'; site: string; cabins: string[] };

let rows: Map<string, AirlineLight> | null = null;

export function airlineLight(code: string): AirlineLight | undefined {
  if (!rows) {
    rows = new Map();
    for (const line of LIGHT.split('\n')) {
      const [c, kind, site, cabins] = line.split('|').map((s) => s.trim());
      if (c) rows.set(c, { kind: kind === 'low' ? 'low' : 'full', site, cabins: cabins.split(',').map((s) => s.trim()) });
    }
  }
  return rows.get(code);
}
