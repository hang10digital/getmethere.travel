/**
 * Forgiving text search for the header 🔍 (site-search.ts): people type questions, not titles. "how much is a
 * checked bag on delta" or "lounge with showers sfo" should find the bag fee comparison, Delta, SFO and lounge
 * guides, even though no title holds every word.
 *
 * How it works:
 * - The query is cut into terms: filler words dropped ("how", "is", "a", "on", "with"), plurals folded
 *   ("showers" = "shower"), and each term widened with a few everyday synonyms ("bag" = "baggage" = "luggage").
 * - Each item has fields: its title, keywords (codes, cities, programs, article keywords), and for articles
 *   their body text. A term counts more in the title than in keywords, and least in the body.
 * - A term can hit a field as a whole word, the start of a word, a close typo (long words) or inside a long word.
 * - Rare words matter more than common ones: weights come from how many items hold the word, so "delta" or
 *   "sfo" decide a search and "travel" barely moves it.
 * - Items holding every term rank first; items holding at least half the weight still show, lower down.
 *
 * Pure (no imports), so it can be checked from a script.
 */

/** Words that carry no meaning in a search box. */
const STOP = new Set(
  (
    'a an the and or but of to in on at by for from with without into onto over about as is are was were be been being am do does did ' +
    'how what whats which who whom whose where when why can could should would will shall may might must i im ive me my we our you your ' +
    'it its this that these those there here get got getting find show tell give need want know any some all much many more most ' +
    'best good great top near nearby around vs versus if than then so just also very really please there whats'
  ).split(' '),
);

/** Everyday words people use for the same thing. Each group is matched as one term. */
const SYNONYMS: string[][] = [
  ['bag', 'baggage', 'luggage', 'suitcase'],
  ['lounge', 'club'],
  ['fee', 'cost', 'price', 'charge', 'fare'],
  ['flight', 'fly', 'flying', 'plane', 'airplane'],
  ['airline', 'carrier'],
  ['hotel', 'stay', 'resort'],
  ['car', 'rental', 'hire'],
  ['wifi', 'internet'],
  ['kid', 'child', 'children', 'family'],
  ['baby', 'infant', 'toddler'],
  ['pet', 'dog', 'cat'],
  ['train', 'rail', 'railway'],
  ['point', 'mile', 'miles', 'award'],
  ['plug', 'adapter', 'adaptor', 'socket'],
  ['phone', 'esim', 'sim', 'mobile', 'roaming'],
  ['cheap', 'budget', 'cheapest'],
  ['money', 'cash', 'currency'],
  ['seat', 'seating'],
  ['delay', 'delayed', 'cancel', 'cancelled', 'canceled'],
  ['insurance', 'cover', 'coverage'],
  ['security', 'tsa', 'precheck'],
  ['jetlag', 'jet lag'],
  ['visa', 'eta', 'esta', 'etias'],
  ['card', 'credit'],
];

/** Plural and simple word endings folded: "showers" → "shower", "fees" → "fee", "cities" → "city". */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (/(ss|sh|ch|x)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && !w.endsWith('is')) return w.slice(0, -1);
  return w;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Words of a text, folded and stemmed. */
export const words = (s: string | undefined): string[] => (s ? fold(s).split(' ').filter(Boolean).map(stem) : []);

const SYN = new Map<string, string[]>();
for (const group of SYNONYMS) {
  const stems = group.flatMap((g) => words(g));
  for (const s of stems) SYN.set(s, [...new Set([...(SYN.get(s) ?? []), ...stems])]);
}

export type Term = { word: string; alts: string[] };

/**
 * The query's terms: filler dropped, stemmed, with synonyms. "how much" means a cost. When every word is
 * filler ("where"), they're kept, so short searches still work.
 */
export function queryTerms(query: string): Term[] {
  const raw = fold(query.replace(/\bhow much\b/gi, ' cost ')).split(' ').filter(Boolean);
  const kept = raw.filter((w) => !STOP.has(w));
  const list = (kept.length ? kept : raw).map(stem);
  const seen = new Set<string>();
  return list
    .filter((w) => !seen.has(w) && !!seen.add(w))
    .map((word) => ({ word, alts: (SYN.get(word) ?? []).filter((a) => a !== word) }));
}

/** The query with filler dropped, for searches that need every word (the database name search). */
export const cleanQuery = (query: string) => {
  const raw = fold(query).split(' ').filter(Boolean);
  const kept = raw.filter((w) => !STOP.has(w) && w !== 'much');
  return (kept.length ? kept : raw).join(' ');
};

/** Typing slips (letters swapped, missing, extra or wrong) between two words, stopping early past `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    if (Math.min(...row) > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

/**
 * A close typo of a long word: same first letter, one slip for 5–7 letters, two from 8. Also against the
 * start of a longer word. "tower" isn't "power".
 */
export function closeTypo(w: string, x: string): boolean {
  if (w.length < 5 || w[0] !== x[0]) return false;
  const max = w.length >= 8 ? 2 : 1;
  return editDistance(w, x, max) <= max || (x.length > w.length && editDistance(w, x.slice(0, w.length), max) <= max);
}

/** One field of an item, prepared once: its words as a set and a list. */
export type Field = { set: Set<string>; list: string[]; weight: number; typos: boolean };
export type Doc = { fields: Field[] };

/** Title words count fully, keywords a bit less, body text least. Typos only in title and keywords. */
export const FIELD_WEIGHT = { title: 1, keys: 0.8, body: 0.5 } as const;

export function makeDoc(parts: { title: string; keys?: (string | undefined)[]; body?: string }): Doc {
  const field = (text: string, weight: number, typos: boolean): Field => {
    const list = [...new Set(words(text))];
    return { set: new Set(list), list, weight, typos };
  };
  const fields = [field(parts.title, FIELD_WEIGHT.title, true)];
  const keys = (parts.keys ?? []).filter(Boolean).join(' ');
  if (keys) fields.push(field(keys, FIELD_WEIGHT.keys, true));
  if (parts.body) fields.push(field(parts.body, FIELD_WEIGHT.body, false));
  return { fields };
}

/**
 * How strongly a term hits a field: 1 whole word, 0.85 a synonym, 0.75 the start of a word, 0.6 a close
 * typo, 0.4 inside a long word, 0 not at all.
 */
function termHit(t: Term, f: Field): number {
  if (f.set.has(t.word)) return 1;
  if (t.alts.some((a) => f.set.has(a))) return 0.85;
  const w = t.word;
  let best = 0;
  for (const x of f.list) {
    // Two letters only start title words ("ro" → Rome), never keywords or article text.
    if ((w.length >= 3 || f.weight === FIELD_WEIGHT.title) && x.length > w.length && x.startsWith(w)) return 0.75;
    if (best < 0.6 && f.typos && closeTypo(w, x)) best = 0.6;
    else if (best < 0.4 && w.length >= 5 && x.includes(w)) best = 0.4;
  }
  return best;
}

/** Best hit of a term in a doc, weighted by field. */
const docHit = (t: Term, d: Doc) => d.fields.reduce((best, f) => Math.max(best, termHit(t, f) * f.weight), 0);

/**
 * Weights for the terms: rare words count more. `corpus` is every searchable item; a term held by most of
 * them counts little ("travel"), one held by a handful decides ("delta"). Short codes count as rare.
 */
export function termWeights(terms: Term[], corpus: Doc[]): number[] {
  const n = Math.max(1, corpus.length);
  return terms.map((t) => {
    let df = 0;
    for (const d of corpus) if (d.fields.some((f) => f.set.has(t.word) || t.alts.some((a) => f.set.has(a)))) df++;
    return Math.log(1 + n / (1 + df));
  });
}

/**
 * How well a doc fits the terms, on the site search scale: about 4 when every term is a whole word in the
 * title, 2.5–3.5 when every term is somewhere in it, under 2 when only the rarer half of the words are. 0 when
 * less than half the query's weight is there.
 */
export function relevance(terms: Term[], weights: number[], d: Doc): number {
  if (!terms.length) return 0;
  let got = 0;
  let total = 0;
  let matched = 0;
  let strength = 0;
  terms.forEach((t, i) => {
    const h = docHit(t, d);
    total += weights[i];
    if (h > 0) {
      matched++;
      got += weights[i];
      strength += h * weights[i];
    }
  });
  if (!matched || total <= 0) return 0;
  const share = got / total;
  const avg = strength / got;
  // Every term: 4 all whole words in the title, 3.5 in keywords, 2.75 only in an article's text.
  if (matched === terms.length) return 1.5 + 2.5 * avg;
  // Partial: one word of two only when it carries most of the weight ("delta bags" → Delta).
  if (share < (terms.length === 2 ? 0.6 : 0.5)) return 0;
  return Math.min(1.9, share * (1 + avg));
}

/** Words that don't tell one airline, airport or hotel group from another. */
const GENERIC = new Set(words('air airline airlines airways lines aviation international intl airport regional national municipal hotel hotels resort resorts group the and of de la le del da do world rewards club'));

/**
 * True when what was typed names the item, among other words: "how much is a checked bag on delta" names
 * Delta Air Lines ("delta" is its telling word), "rome food" names Rome. Words of 4+ letters only, so a
 * passing "is" or "nice" in a sentence doesn't pull in Iceland. Pass the names an item goes by.
 */
export function namedIn(terms: Term[], ...names: (string | undefined)[]): boolean {
  const typed = new Set(terms.map((t) => t.word));
  return names.some((name) => {
    const telling = words(name).filter((w) => !GENERIC.has(w));
    return telling.length > 0 && telling.join('').length >= 4 && telling.every((w) => typed.has(w));
  });
}
