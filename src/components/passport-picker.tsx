import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SearchBox } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { MAX_NATIONALITIES, PASSPORT_CODES } from '@/lib/entry-check';
import { usePassports } from '@/lib/nationality';
import { selectCurrentUser, useStore } from '@/lib/store';

const PICKABLE = new Set(PASSPORT_CODES);

/**
 * Which passports a visa view is for: chosen here, else yours (private nationality or saved passports), else US.
 * Picking here never changes your saved nationality.
 */
export function usePassportChoice(): { codes: string[]; set: (codes: string[]) => void; yours: boolean } {
  const mine = usePassports();
  const [picked, setPicked] = useState<string[] | null>(null);
  if (picked) return { codes: picked, set: setPicked, yours: picked.join() === mine.codes.join() && mine.codes.length > 0 };
  return { codes: mine.codes.length ? mine.codes : ['US'], set: setPicked, yours: mine.codes.length > 0 };
}

/** The passports in use as chips, with a search to switch or add one (dual citizens can compare). */
export function PassportPicker({ codes, onChange, yours }: { codes: string[]; onChange: (codes: string[]) => void; yours: boolean }) {
  const user = useStore(selectCurrentUser);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const hits = query.trim().length > 1 ? searchCountries(query, 12).filter((c) => PICKABLE.has(c.code) && !codes.includes(c.code)).slice(0, 6) : [];
  return (
    <View style={{ gap: Spacing.two }}>
      <Row style={{ alignItems: 'center' }}>
        <ThemedText type="small" themeColor="textSecondary">
          {codes.length > 1 ? 'Passports:' : 'Passport:'}
        </ThemedText>
        {codes.map((c) => (
          <Chip
            key={c}
            label={`${flag(c)} ${countryByCode(c)?.name ?? c}${codes.length > 1 ? '  ✕' : ''}`}
            selected
            onPress={codes.length > 1 ? () => onChange(codes.filter((x) => x !== c)) : () => setAdding(true)}
          />
        ))}
        {!adding ? (
          <Pressable onPress={() => setAdding(true)} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Change
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      {adding ? (
        <View style={{ gap: Spacing.one }}>
          <SearchBox value={query} onChange={setQuery} placeholder="Search a passport country" compact />
          {hits.length ? (
            <Row>
              {hits.map((h) => (
                <Chip
                  key={h.code}
                  label={`${flag(h.code)} ${h.name}`}
                  onPress={() => {
                    onChange([h.code]);
                    setQuery('');
                    setAdding(false);
                  }}
                />
              ))}
              {codes.length < MAX_NATIONALITIES
                ? hits.slice(0, 1).map((h) => (
                    <Chip
                      key={`add-${h.code}`}
                      label={`+ Add ${h.name} as a second passport`}
                      onPress={() => {
                        onChange([...codes, h.code]);
                        setQuery('');
                        setAdding(false);
                      }}
                    />
                  ))
                : null}
            </Row>
          ) : null}
        </View>
      ) : null}
      {!yours ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {user ? (
            <>
              <Link href="/settings/travel">
                <ThemedText type="small" style={{ color: Accent, fontSize: 12 }}>
                  Add your nationality
                </ThemedText>
              </Link>{' '}
              in Settings (private) and this opens on your passport, and your trips warn you about visas.
            </>
          ) : (
            'Signed in, add your nationality (private) and your trips warn you about visas.'
          )}
        </ThemedText>
      ) : null}
    </View>
  );
}
