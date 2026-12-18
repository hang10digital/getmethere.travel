/**
 * Flying while pregnant: each airline's rules, read on its own page on PREGNANCY_READ. Behind the "Can I fly
 * pregnant?" checker (components/pregnancy-fly-check.tsx, /resources/tools/fly-pregnant) and the how-to.
 * United's page only loads with JavaScript and American's own page says only "within 4 weeks of your due date",
 * so neither gets rules we couldn't read. Weeks are completed weeks of pregnancy on the day of the flight.
 */

export const PREGNANCY_READ = '2026-12-18';

export type PregnancyRule = {
  code: string;
  name: string;
  /** Certificate or letter needed from this week (single pregnancy); null = none asked for. */
  certFrom: number | null;
  /** Last week you may fly with one baby; null = no cutoff. */
  lastSingle: number | null;
  /** Last week you may fly with twins or more; null = same as single / not stated. */
  lastMultiple: number | null;
  /** Certificate from this week for twins or more, when it differs. */
  certFromMultiple?: number;
  /** Advises against flying from this week, without forbidding it. */
  adviseAgainstFrom?: number;
  /** One line on the rule, as the airline words it. */
  summary: string;
  url: string;
};

export const PREGNANCY_RULES: PregnancyRule[] = [
  {
    code: 'DL',
    name: 'Delta',
    certFrom: null,
    lastSingle: null,
    lastMultiple: null,
    summary: 'No restrictions and no medical certificate. Check with your doctor if you fly after your eighth month. Change fees aren’t waived for pregnancy.',
    url: 'https://www.delta.com/us/en/special-circumstances/overview',
  },
  {
    code: 'AA',
    name: 'American',
    certFrom: 36,
    lastSingle: null,
    lastMultiple: null,
    summary: 'A doctor’s certificate if your due date is within 4 weeks of the flight, saying you’ve been examined recently and are fit to fly.',
    url: 'https://www.aa.com/i18n/travel-info/special-assistance/traveling-children.html',
  },
  {
    code: 'WN',
    name: 'Southwest',
    certFrom: null,
    lastSingle: null,
    lastMultiple: null,
    adviseAgainstFrom: 38,
    summary: 'Recommends against flying from the 38th week, and may ask you not to sit in an exit row. No paperwork is mentioned.',
    url: 'https://support.southwest.com/helpcenter/article/Advice-to-pregnant-Passengers',
  },
  {
    code: 'AC',
    name: 'Air Canada',
    certFrom: 36,
    lastSingle: null,
    lastMultiple: null,
    summary: 'Uncomplicated pregnancies fly up to and including the 36th week. From 36 weeks, or for a high-risk pregnancy, your doctor fills in its assessment form for medical clearance.',
    url: 'https://www.aircanada.com/ca/en/aco/home/plan/special-assistance/travelling-with-children.html',
  },
  {
    code: 'BA',
    name: 'British Airways',
    certFrom: 28,
    lastSingle: 36,
    lastMultiple: 32,
    summary: 'From week 28, its pregnancy form or a letter stamped by your doctor or midwife. No flying after the end of week 36 (week 32 with twins or more).',
    url: 'https://www.britishairways.com/content/en/information/travel-assistance/pregnancy',
  },
  {
    code: 'EK',
    name: 'Emirates',
    certFrom: 29,
    lastSingle: 36,
    lastMultiple: 32,
    summary: 'From week 29, a certificate from your doctor or midwife (single or multiple, no complications, due date, last date fit to fly). Not from week 37, or week 33 with twins or more.',
    url: 'https://www.emirates.com/us/english/before-you-fly/health/before-you-leave/',
  },
  {
    code: 'QR',
    name: 'Qatar Airways',
    certFrom: 29,
    lastSingle: 36,
    lastMultiple: 32,
    summary: 'From week 29, a medical certificate dated within 10 days of the first flight (it covers the return). Not beyond 36 weeks, or 32 with twins or more.',
    url: 'https://www.qatarairways.com/en-gb/family/expectant-mothers.html',
  },
];

export type PregnancyVerdict = { level: 'ok' | 'paper' | 'advise' | 'no'; text: string };

/** What one airline says for a flight at `week` completed weeks. */
export function pregnancyVerdict(rule: PregnancyRule, week: number, multiple: boolean): PregnancyVerdict {
  const last = multiple ? (rule.lastMultiple ?? rule.lastSingle) : rule.lastSingle;
  const certFrom = multiple ? (rule.certFromMultiple ?? rule.certFrom) : rule.certFrom;
  if (last != null && week > last) return { level: 'no', text: `${rule.name} won’t fly you after week ${last}${multiple && rule.lastMultiple != null ? ' with twins or more' : ''}.` };
  if (certFrom != null && week >= certFrom) return { level: 'paper', text: 'You’ll need paperwork from your doctor or midwife (the rule is below).' };
  if (rule.adviseAgainstFrom != null && week >= rule.adviseAgainstFrom) return { level: 'advise', text: `${rule.name} recommends against flying from week ${rule.adviseAgainstFrom}, but doesn’t forbid it.` };
  return { level: 'ok', text: 'No paperwork needed.' };
}

/** CDC Yellow Book (Pregnant travelers, reviewed April 23, 2025). */
export const PREGNANCY_CDC = {
  usualCutoffWeeks: 36,
  cruiseCutoffWeeks: 24,
  cabinAltitudeFt: [6000, 8000],
  clotRiskTimes: 5,
};
