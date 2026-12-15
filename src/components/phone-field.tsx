import { AsYouType, getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import { Platform, StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { countryByCode, flag } from '@/lib/countries';
import { SelectField } from './select-field';
import { Field, Row } from './ui';

const COMMON_PHONE: CountryCode[] = ['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'MX', 'FR', 'DE', 'ES', 'IT', 'PT', 'NL', 'JP', 'SG', 'ZA'];
/** Phone country choices: every country on the web's dropdown, a short list of common ones on phones. */
export const PHONE_COUNTRIES: { value: CountryCode; label: string }[] = (Platform.OS === 'web' ? getCountries() : COMMON_PHONE)
  .map((c) => ({ value: c, name: countryByCode(c)?.name ?? c }))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map(({ value, name }) => ({ value, label: `${flag(value)} ${name} +${getCountryCallingCode(value)}` }));

/** The most digits a phone number can have (international standard), so typing stops there. */
export const PHONE_MAX_DIGITS = 15;

/** Typed text → neat number for that country, as you type: "8055550142" → "(805) 555-0142". Letters are dropped. */
export function formatAsYouType(text: string, country: CountryCode): string {
  const kept = text.replace(/[^\d+]/g, '').replace(/(?!^)\+/g, '');
  const digits = kept.replace(/\D/g, '').slice(0, PHONE_MAX_DIGITS);
  const typed = (kept.startsWith('+') ? '+' : '') + digits;
  return new AsYouType(country).input(typed);
}

/** A saved number (any style) → the field's country and its formatted rest. */
export function splitForField(saved: string | null | undefined, fallback: CountryCode = 'US'): { country: CountryCode; text: string } {
  const p = saved?.trim() ? parsePhoneNumberFromString(saved.trim(), fallback) : undefined;
  return p ? { country: (p.country ?? fallback) as CountryCode, text: p.formatNational() } : { country: fallback, text: saved?.trim() ?? '' };
}

/** Country + number → "+1 (805) 555-0142"-style text to store ('' for empty). Throws a readable error if it can't be a number. */
export function joinForSave(country: CountryCode, text: string): string {
  const s = text.trim();
  if (!s) return '';
  const p = parsePhoneNumberFromString(s, country);
  if (!p || !p.isPossible()) throw new Error(`That phone number doesn’t look right for +${getCountryCallingCode(country)}.`);
  return p.countryCallingCode === '1' ? `+1 ${p.formatNational()}` : p.formatInternational();
}

/** A phone field: pick the country, then type; it formats as you type and stops at a real number's length. */
export function PhoneField({
  label = 'Phone',
  country,
  text,
  onChange,
}: {
  label?: string;
  country: CountryCode;
  text: string;
  onChange: (v: { country: CountryCode; text: string }) => void;
}) {
  return (
    <View style={styles.wrap}>
      <SelectField<CountryCode> label={`${label} country`} value={country} options={PHONE_COUNTRIES} onChange={(c) => onChange({ country: c, text: formatAsYouType(text, c) })} width={220} />
      <Row>
        <View style={{ flex: 1 }}>
          <Field
            label={`${label} (+${getCountryCallingCode(country)})`}
            value={text}
            onChangeText={(t) => onChange({ country, text: formatAsYouType(t, country) })}
            maxLength={24}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            placeholder={country === 'US' || country === 'CA' ? '(805) 555-0142' : 'Phone number'}
          />
        </View>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: Spacing.two } });
