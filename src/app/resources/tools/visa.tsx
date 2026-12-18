import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Callout, InfoTable } from '@/components/article-ui';
import { EntryRow } from '@/components/entry-notice';
import { SearchBox } from '@/components/explore-ui';
import { PassportPicker, usePassportChoice } from '@/components/passport-picker';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Chip, Row, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { COUNTRIES, countryByCode, flag, searchCountries } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { bestEntry, entryRule, IATA_SOURCE, passportName, type EntryAnswer } from '@/lib/entry-check';
import { ENTRY_CHECKED, ENTRY_KINDS, type EntryKind } from '@/lib/entry-rules';
import { ENTRY_MATRIX_DATE } from '@/lib/entry-matrix';
import { usePageMeta } from '@/lib/page-meta';

const KINDS: EntryKind[] = ['free', 'arrival', 'eta', 'evisa', 'visa', 'closed'];

/**
 * Resources → Tools → Visa checker: do I need a visa for X on my passport, and where can I go visa-free.
 * Opens on your own passports (private nationality, or saved passports); dual citizens see the easiest way in.
 */
export default function VisaChecker() {
  usePageMeta({ title: 'Visa checker: do I need a visa?', description: 'Check visa and entry rules for any passport and any country: visa-free, visa on arrival, online travel permit (ETA), e-visa or visa needed, and how long you can stay.' });
  const choice = usePassportChoice();
  const [dest, setDest] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<EntryKind | null>(null);
  const hits = query.trim().length > 1 ? searchCountries(query, 6) : [];
  const passportKey = choice.codes.join(',');

  const all = useMemo(() => {
    const codes = passportKey.split(',');
    return COUNTRIES.filter((c) => c.code !== 'AQ').map((c) => bestEntry(codes, c.code)).filter((a): a is EntryAnswer => !!a && a.kind !== 'home');
  }, [passportKey]);
  const counts = useMemo(() => Object.fromEntries(KINDS.map((k) => [k, all.filter((a) => a.kind === k).length])) as Record<EntryKind, number>, [all]);
  const easy = counts.free + counts.arrival;
  const shown = kind ? all.filter((a) => a.kind === kind) : [];

  const answers = dest ? choice.codes.map((p) => entryRule(p, dest)).filter((a): a is EntryAnswer => !!a) : [];
  const best = dest ? bestEntry(choice.codes, dest) : null;

  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        wide
        title="Visa checker"
        intro="Do you need a visa, an online permit or nothing at all? For any passport and any country, on a holiday."
        notes={
          <Callout
            kind="note"
            title="Where this comes from"
            text={`US passports: checked by us, ${ENTRY_CHECKED}. Other passports: Passport Index data, ${ENTRY_MATRIX_DATE}. Rules change often and depend on why you travel, so confirm with the country's embassy or the ${IATA_SOURCE.label} before you book. Many countries also want 6 months left on your passport.`}
          />
        }>
        <PassportPicker codes={choice.codes} onChange={choice.set} yours={choice.yours} />
        <SearchBox value={query} onChange={setQuery} placeholder="Where are you going?" compact />
        {hits.length ? (
          <Row>
            {hits.map((h) => (
              <Chip
                key={h.code}
                label={`${flag(h.code)} ${h.name}`}
                onPress={() => {
                  setDest(h.code);
                  setQuery('');
                }}
              />
            ))}
          </Row>
        ) : null}
        {dest ? (
          <View style={{ gap: Spacing.three }}>
            <ThemedText type="smallBold" style={{ fontSize: 18 }}>
              {flag(dest)} {countryByCode(dest)?.name ?? dest}
            </ThemedText>
            {!answers.length ? <ThemedText themeColor="textSecondary">We don’t have rules for there yet. Check the IATA Travel Centre.</ThemedText> : null}
            {(best ? [best, ...answers.filter((a) => a.passport !== best.passport)] : answers).map((a, i) => (
              <View key={a.passport} style={{ opacity: i === 0 ? 1 : 0.75 }}>
                {answers.length > 1 && i === 0 ? (
                  <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                    Easiest way in
                  </ThemedText>
                ) : null}
                <EntryRow a={a} showPassport />
              </View>
            ))}
          </View>
        ) : null}
      </ToolPage>

      <View style={{ gap: Spacing.three, maxWidth: 860, marginTop: Spacing.five }}>
        <ThemedText type="subtitle">Where {choice.codes.length > 1 ? 'your passports' : `a ${passportName(choice.codes[0])}`} can go</ThemedText>
        <ThemedText themeColor="textSecondary">
          {easy} countries with no visa to arrange ahead (visa-free or on arrival), {counts.eta} with a quick online permit, {counts.evisa} with an e-visa and{' '}
          {counts.visa} that need a visa from an embassy.
        </ThemedText>
        <Row>
          {KINDS.filter((k) => counts[k]).map((k) => (
            <Chip key={k} label={`${ENTRY_KINDS[k].short} (${counts[k]})`} selected={kind === k} onPress={() => setKind(kind === k ? null : k)} />
          ))}
        </Row>
        {kind ? (
          <InfoTable
            head={['Country', 'Entry', 'Stay']}
            flex={[1.4, 1, 1]}
            rows={shown.map((a) => [`${flag(a.dest)} [${countryByCode(a.dest)?.name ?? a.dest}](${countryPath(a.dest)})${choice.codes.length > 1 ? ` · ${flag(a.passport)}` : ''}`, ENTRY_KINDS[a.kind as EntryKind].short, a.rule?.stay ?? '–'])}
          />
        ) : (
          <Pressable onPress={() => setKind('free')} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent }}>
              Pick a kind above to see the countries →
            </ThemedText>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}
