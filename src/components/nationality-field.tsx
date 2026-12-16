import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { MAX_NATIONALITIES, PASSPORT_CODES } from '@/lib/entry-check';
import { saveNationalities, useSavedNationalities } from '@/lib/nationality';
import { useTravelDocs } from '@/lib/travel-docs-api';

const PICKABLE = new Set(PASSPORT_CODES);

/**
 * Pick your nationality (citizenship): one or more countries, saved as you go. Private: only you see it.
 * Suggests the countries of passports already in your travel documents.
 */
export function NationalityField({ compact }: { compact?: boolean }) {
  const theme = useTheme();
  const { codes, loaded, error: loadError } = useSavedNationalities();
  const { docs } = useTravelDocs();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const full = codes.length >= MAX_NATIONALITIES;
  const matches = query.trim() ? searchCountries(query, 12).filter((c) => PICKABLE.has(c.code) && !codes.includes(c.code)).slice(0, 6) : [];
  const suggested = [...new Set(docs.passports.map((p) => p.country.toUpperCase()))].filter((c) => PICKABLE.has(c) && !codes.includes(c));

  const save = (next: string[]) => {
    setError(null);
    saveNationalities(next).then(
      () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      },
      (e: Error) => setError(e.message),
    );
  };

  if (!loaded) return <ThemedText type="small" themeColor="textSecondary">Loading…</ThemedText>;
  return (
    <View style={{ gap: Spacing.two }}>
      {codes.length ? (
        <Row style={{ alignItems: 'center' }}>
          {codes.map((c) => (
            <Chip key={c} label={`${flag(c)} ${countryByCode(c)?.name ?? c}  ✕`} selected onPress={() => save(codes.filter((x) => x !== c))} />
          ))}
          {saved ? (
            <ThemedText type="small" style={{ color: Accent }}>
              Saved ✓
            </ThemedText>
          ) : null}
        </Row>
      ) : null}
      {suggested.length && !full ? (
        <Row style={{ alignItems: 'center' }}>
          <ThemedText type="small" themeColor="textSecondary">
            From your passports:
          </ThemedText>
          {suggested.map((c) => (
            <Chip key={c} label={`+ ${flag(c)} ${countryByCode(c)?.name ?? c}`} onPress={() => save([...codes, c])} />
          ))}
        </Row>
      ) : null}
      {full ? (
        <ThemedText type="small" themeColor="textSecondary">
          That’s the most you can add ({MAX_NATIONALITIES}). Tap one to remove it.
        </ThemedText>
      ) : (
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={codes.length ? 'Add another citizenship' : 'Search a country, e.g. United States'}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Search for a country of citizenship"
            maxLength={40}
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background, maxWidth: compact ? undefined : 360 }]}
          />
          {matches.length ? (
            <Row>
              {matches.map((c) => (
                <Chip
                  key={c.code}
                  label={`${flag(c.code)} ${c.name}`}
                  onPress={() => {
                    setQuery('');
                    save([...codes, c.code]);
                  }}
                />
              ))}
            </Row>
          ) : null}
        </>
      )}
      <ErrorText message={error ?? loadError ?? null} />
    </View>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
});
