/**
 * Languages: the ones you can say you speak (Settings, private), and the main languages of the countries people
 * travel to, so the trip page and Ask AI can say when you won't share a language and suggest phrases or an
 * offline translator. Common-knowledge facts: the main official or everyday languages, not every one spoken.
 */

export const LANGUAGE_CHOICES = [
  'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Dutch', 'Swedish', 'Norwegian', 'Danish', 'Finnish', 'Icelandic',
  'Polish', 'Czech', 'Slovak', 'Hungarian', 'Romanian', 'Bulgarian', 'Greek', 'Croatian', 'Serbian', 'Slovenian', 'Albanian', 'Turkish',
  'Russian', 'Ukrainian', 'Arabic', 'Hebrew', 'Persian', 'Hindi', 'Bengali', 'Urdu', 'Tamil', 'Nepali', 'Sinhala', 'Chinese (Mandarin)',
  'Cantonese', 'Japanese', 'Korean', 'Thai', 'Vietnamese', 'Indonesian', 'Malay', 'Filipino (Tagalog)', 'Khmer', 'Lao', 'Burmese', 'Swahili',
  'Amharic', 'Afrikaans', 'Zulu', 'Georgian', 'Armenian',
] as const;

const L = (s: string) => s.split(',').map((x) => x.trim());

/** Main languages by country (ISO code). Countries not listed: we don't say. */
const BY_COUNTRY: Record<string, string[]> = {
  US: L('English, Spanish'), CA: L('English, French'), MX: L('Spanish'), GB: L('English'), IE: L('English'), AU: L('English'), NZ: L('English'),
  FR: L('French'), BE: L('Dutch, French, German'), LU: L('French, German'), CH: L('German, French, Italian'), MC: L('French'),
  DE: L('German'), AT: L('German'), LI: L('German'), NL: L('Dutch'), ES: L('Spanish'), PT: L('Portuguese'), IT: L('Italian'), SM: L('Italian'), VA: L('Italian'), MT: L('English'),
  SE: L('Swedish'), NO: L('Norwegian'), DK: L('Danish'), FI: L('Finnish, Swedish'), IS: L('Icelandic'),
  PL: L('Polish'), CZ: L('Czech'), SK: L('Slovak'), HU: L('Hungarian'), RO: L('Romanian'), BG: L('Bulgarian'), GR: L('Greek'), CY: L('Greek, Turkish, English'),
  HR: L('Croatian'), SI: L('Slovenian'), RS: L('Serbian'), ME: L('Serbian'), BA: L('Croatian, Serbian'), AL: L('Albanian'), MK: L('Albanian'), TR: L('Turkish'),
  RU: L('Russian'), UA: L('Ukrainian'), GE: L('Georgian'), AM: L('Armenian'),
  MA: L('Arabic, French'), TN: L('Arabic, French'), DZ: L('Arabic, French'), EG: L('Arabic'), JO: L('Arabic'), LB: L('Arabic, French'), AE: L('Arabic, English'),
  QA: L('Arabic, English'), OM: L('Arabic, English'), BH: L('Arabic, English'), KW: L('Arabic, English'), SA: L('Arabic'), IL: L('Hebrew, Arabic, English'), IR: L('Persian'),
  IN: L('Hindi, English'), NP: L('Nepali'), LK: L('Sinhala, Tamil, English'), BD: L('Bengali'), PK: L('Urdu, English'), MV: L('English'),
  CN: L('Chinese (Mandarin)'), HK: L('Cantonese, English'), MO: L('Cantonese, Portuguese'), TW: L('Chinese (Mandarin)'), JP: L('Japanese'), KR: L('Korean'),
  TH: L('Thai'), VN: L('Vietnamese'), KH: L('Khmer'), LA: L('Lao'), MM: L('Burmese'), MY: L('Malay, English'), SG: L('English, Chinese (Mandarin), Malay, Tamil'),
  ID: L('Indonesian'), PH: L('Filipino (Tagalog), English'),
  KE: L('Swahili, English'), TZ: L('Swahili, English'), UG: L('English, Swahili'), RW: L('English, French'), ET: L('Amharic'), ZA: L('English, Afrikaans, Zulu'),
  NA: L('English, Afrikaans'), BW: L('English'), ZW: L('English'), ZM: L('English'), GH: L('English'), NG: L('English'), SN: L('French'), MU: L('English, French'), SC: L('English, French'),
  BR: L('Portuguese'), AR: L('Spanish'), CL: L('Spanish'), PE: L('Spanish'), CO: L('Spanish'), EC: L('Spanish'), BO: L('Spanish'), UY: L('Spanish'), PY: L('Spanish'), VE: L('Spanish'),
  CR: L('Spanish'), PA: L('Spanish'), GT: L('Spanish'), BZ: L('English, Spanish'), HN: L('Spanish'), NI: L('Spanish'), SV: L('Spanish'), CU: L('Spanish'), DO: L('Spanish'), PR: L('Spanish, English'),
  JM: L('English'), BS: L('English'), BB: L('English'), TT: L('English'), AW: L('Dutch, English, Spanish'), CW: L('Dutch, English'), LC: L('English'),
  FJ: L('English'), PF: L('French'), NC: L('French'),
};

/** The main languages of a country, or [] when we don't know. */
export const languagesOf = (code: string): string[] => BY_COUNTRY[code.toUpperCase()] ?? [];

/** Whether you share a main language with a country. Null when we don't know its languages or yours. */
export function speaksThere(mine: string[], code: string): boolean | null {
  const there = languagesOf(code);
  if (!there.length || !mine.length) return null;
  const set = new Set(mine.map((m) => m.toLowerCase()));
  return there.some((l) => set.has(l.toLowerCase()));
}
