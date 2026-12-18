import { AWARD_NIGHT_RULES } from './award-night-rules';
import { BASIC_FARES } from './basic-fares';
import { DAY_PASSES, PP_TIERS, PP_VISIT } from './lounge-passes';
import { ESIM_SELLERS, planLabel } from './esim-prices';
import { FX_ROWS } from './fx-fees';
import { TTP_PROGRAMS } from './trusted-travel';
import { STATUS_PROGRAMS } from './airline-status';
import { airportToCityText, CITY_AIRPORTS } from './airport-to-city';
import { TOLL_PLANS } from './rental-fees';
import { sportsGearText } from './sports-gear';
import { noticeText } from './accessible-travel';
import { directBack, GENIUS, HOTEL_EARN, ONE_KEY, pct } from './hotel-booking-sites';
import { JR_PASS, JR_RIDES, yen } from './rail-passes';
import { BUDGET_BAGS, EU_BAG_RULE, FAR_AIRPORTS } from './budget-bags';
import { BY_GENERATION, CFAR, COMPREHENSIVE, MEDICAL_PER_DAY } from './insurance-costs';
import { feeDollars } from './card-guides';
import { cardsWith, cardTitle, PERK_KINDS, perkText } from './card-perks';
import { PET_RULES, PET_TRIPS } from './pet-rules';
import { ROAMING_PLANS } from './phone-roaming';
import { bumpText } from './passenger-rights';
import { PREGNANCY_RULES } from './pregnancy-rules';

/**
 * What an article's interactive check knows, as plain text, so Ask AI (howtoText) can answer from it too.
 * Tables in the same article already carry most facts; this adds the rows only the widget shows.
 */
export function widgetText(id: string): string {
  switch (id) {
    case 'pets':
      return PET_RULES.map(
        (r) =>
          `${r.airline} pets: fee ${r.feeText} each way; carrier ${r.carrier}; counts as ${r.countsAs}; animals ${r.animals}; hold ${r.hold}. ` +
          PET_TRIPS.map((t) => {
            const a = r.trips[t.id];
            const verdict = a.ok === 'yes' ? 'yes' : a.ok === 'no' ? 'no' : a.ok === 'some' ? 'some routes' : a.ok === 'na' ? 'airline doesn’t fly it' : 'ask the airline';
            return `${t.label}: ${verdict}${a.fee ? ` (${a.fee})` : ''}, ${a.text}`;
          }).join(' '),
      ).join('\n');
    case 'basic-fare':
      return BASIC_FARES.map(
        (f) =>
          `${f.airline} ${f.fare}: carry-on ${f.carryOnText}; seat ${f.seat}; boarding ${f.boarding}; changes ${f.changes}; miles ${f.miles}; upgrades ${f.upgrades}${f.kidsTogether ? `; kids ${f.kidsTogether}` : ''}; next fare up about $${f.gap} more round trip.`,
      ).join('\n');
    case 'lounge-pass':
      return [
        ...DAY_PASSES.map((d) => `${d.club} day pass: ${d.price ? `$${d.price}` : 'not sold'}. ${d.rule}.`),
        ...PP_TIERS.map((t) => `Priority Pass ${t.name} (from 6 Jan 2027): $${t.fee} a year, ${t.included ? `${t.included} visits included, then ` : ''}$${PP_VISIT} a visit.`),
        'Cheapest by visits a year (2027 prices): up to 4 visits United Club passes ($59) if flying United, else Priority Pass Standard; 7–13 visits Standard Plus; 14–20 visits Prestige.',
      ].join('\n');
    case 'roaming':
      return [
        ...ROAMING_PLANS.map((p) => `${p.carrier} ${p.plan} abroad: ${p.note} After fast data runs out: ${p.after}. One week at about 1 GB a day costs $${Math.round(p.cost(7, 7))} extra; two weeks $${Math.round(p.cost(14, 14))}.`),
        'Plus taxes; outside Canada and Mexico. Verizon TravelPass is $6 a day in Canada and Mexico.',
      ].join('\n');
    case 'esim':
      return ESIM_SELLERS.map(
        (s) => `${s.name} Europe eSIM (${s.countries} countries, hotspot: ${s.hotspot}): ${s.plans.map((p) => `${planLabel(p)} $${p.price}`).join('; ')}. ${s.note}`,
      ).join('\n');
    case 'award-nights':
      return [
        ...AWARD_NIGHT_RULES.map((r) => `${r.program} free nights on points stays (${r.who}): ${r.rule} A 5-night stay gets ${r.free(5)} free, 10 nights ${r.free(10)} free.`),
        'Hyatt, Accor, Wyndham and Choice have no free-night deal on points stays.',
      ].join('\n');
    case 'fx-fee':
      return FX_ROWS.map((r) => `${r.label}: ${r.low === r.high ? `${r.high}%` : `${r.low}% to ${r.high}%`} of what you spend abroad ($${Math.round(25 * r.high)} on $2,500). ${r.note}`).join('\n');
    case 'plugs':
      return 'Plug checker: pick where you live and where you’re going to see if your plugs fit and whether you need a voltage converter. Every country’s plugs and voltage are in Ask AI’s country_info and at /resources/tools/plugs.';
    case 'trusted-pick':
      return [
        ...TTP_PROGRAMS.map((p) => `${p.name}: ${p.cost}, lasts ${p.lasts}. Gets you past: ${p.skips}.${p.precheck ? ' Includes PreCheck.' : ''}`),
        'Picker rules: drive to Canada often -> NEXUS; cross the Mexico land border -> SENTRI; fly abroad at all, or a card pays the fee -> Global Entry; US flights only -> PreCheck. CLEAR+ only skips the ID line; pair it with PreCheck.',
      ].join('\n');
    case 'card-perks':
      return PERK_KINDS.map((k) => `${k.label}: ${cardsWith(k.id).map((g) => `${cardTitle(g)} ($${feeDollars(g)}/yr): ${perkText(g, k.id)}`).join('; ')}`).join('\n');
    case 'insurance-cost':
      return [
        `Travel insurance cost estimator (Squaremouth 2026): comprehensive plans cost ${Math.round(COMPREHENSIVE.low * 100)}% to ${Math.round(COMPREHENSIVE.high * 100)}% of prepaid, non-refundable trip cost, about ${Math.round(COMPREHENSIVE.typical * 100)}% on average ($300 on a $5,000 trip). Medical-only plans average about $${MEDICAL_PER_DAY} a day.`,
        `Cancel for any reason adds ${Math.round(CFAR.addLow * 100)}% to ${Math.round(CFAR.addHigh * 100)}% to the premium and pays back ${Math.round(CFAR.backLow * 100)}% to ${Math.round(CFAR.backHigh * 100)}%.`,
        `Average policy price by age group: ${BY_GENERATION.map((g) => `${g.label} $${g.premium}`).join(', ')}.`,
      ].join('\n');
    case 'status':
      return STATUS_PROGRAMS.map((p) => `${p.airline} status (${p.year}): ${p.tiers.map((t) => `${t.name} needs ${t.needs}: ${t.bags} free bags, ${t.upgrades}, ${t.alliance}${t.lounges !== 'None' ? `, ${t.lounges}` : ''}`).join('; ')}. ${p.earn} ${p.note}`).join('\n');
    case 'budget-bag':
      return [
        ...BUDGET_BAGS.map((a) => `${a.name} free under-seat bag: ${a.free.join(' x ')} cm${a.kg !== 'Not set' ? `, ${a.kg}` : ''}. Bigger cabin bag: ${a.cabin}.`),
        ...FAR_AIRPORTS.map((a) => `${a.airport} is ${a.km} km from ${a.city}: ${a.coach}.`),
        `EU plan: ${EU_BAG_RULE}`,
      ].join('\n');
    case 'airport-to-city':
      return CITY_AIRPORTS.map((a) => airportToCityText(a.code)).join('\n');
    case 'jr-pass':
      return [
        `Japan Rail Pass, official site: ${JR_PASS.map((p) => `${p.days} days ${yen(p.online)}`).join(', ')}; through agents: ${JR_PASS.map((p) => `${p.days} days ${yen(p.agent)}`).join(', ')}.`,
        ...JR_RIDES.map((r) => `${r.label} one-way reserved: ${yen(r.yen)}${r.nozomi ? `; Nozomi ticket for pass holders ${yen(r.nozomi)}` : ''}.`),
      ].join('\n');
    case 'rental-tolls':
      return TOLL_PLANS.map((p) => `${p.company} ${p.program}: ${p.note}`).join('\n');
    case 'book-direct':
      return [
        ...HOTEL_EARN.map((h) => `Booking direct with ${h.name}: ${h.perDollar} points a dollar at base earn, about ${pct(directBack(h.id))} back at our point values.`),
        ...GENIUS.map((g) => `Booking.com Genius level ${g.level} (${g.needs}): ${g.discount} off select stays.`),
        ...ONE_KEY.map((k) => `Expedia One Key ${k.tier}: ${pct(k.back)} back in OneKeyCash.`),
      ].join('\n');
    case 'access-notice':
      return noticeText();
    case 'sports-gear':
      return sportsGearText();
    case 'bump-pay':
      return bumpText();
    case 'pregnancy-fly':
      return PREGNANCY_RULES.map((r) => `${r.name}: ${r.summary}`).join('\n');
    default:
      return '';
  }
}
