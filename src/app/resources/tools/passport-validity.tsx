import { useState } from 'react';
import { View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Chip, Field, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { countryByCode, flag } from '@/lib/countries';
import { countryPath } from '@/lib/country-guide';
import { usePageMeta } from '@/lib/page-meta';

type Rule = { months: number; text: string };

const SCHENGEN: Rule = { months: 3, text: 'Valid at least 3 months after the day you leave the Schengen area, and issued in the last 10 years.' };
const STAY: Rule = { months: 0, text: 'Valid for your whole stay.' };
const SIX: Rule = { months: 6, text: 'Valid at least 6 months after you arrive. Airlines check this and can refuse to board you.' };
const ENTRY: Rule = { months: 0, text: 'Valid on the day you arrive; no minimum beyond that. Keep it valid for the whole trip anyway.' };

/** US passport holders, by country (read on each travel.state.gov country page, December 18, 2026). */
const RULES: Record<string, Rule> = {
  FR: SCHENGEN, IT: SCHENGEN, ES: SCHENGEN, DE: SCHENGEN, GR: SCHENGEN, PT: SCHENGEN, NL: SCHENGEN,
  GB: STAY, IE: STAY, JP: STAY,
  CA: ENTRY, MX: ENTRY, AU: ENTRY,
  NZ: { months: 3, text: 'Valid at least 3 months after the day you leave.' },
  SG: { months: 6, text: 'Valid at least 6 months after the day you leave.' },
  BR: { months: 1, text: 'Valid at least 1 month when you arrive. You also need a visa, applied for before you go.' },
  IN: { months: 6, text: 'Valid at least 6 months past the date you apply for the visa, with 2 blank pages.' },
  TH: SIX, VN: SIX, ID: SIX, PH: SIX, MY: SIX, CN: SIX, AE: SIX, EG: SIX, KE: SIX, PE: SIX,
};

const PICKS = ['MX', 'CA', 'GB', 'FR', 'IT', 'ES', 'JP', 'TH', 'VN', 'ID', 'PH', 'SG', 'AE', 'AU', 'NZ', 'BR', 'PE', 'IN', 'CN', 'KE'];
const OTHER: Rule = { months: 6, text: 'We haven’t checked this one. Six months past your trip is the safe rule: check the country page before you book.' };

const parse = (s: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s.trim()) ? new Date(`${s.trim()}T12:00:00`) : null);
const addMonths = (d: Date, m: number) => {
  const out = new Date(d);
  out.setMonth(out.getMonth() + m);
  return out;
};
const fmt = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Resources → Tools → Passport validity: will my US passport be valid long enough for this trip? Each country's
 * rule (valid for the stay, 3 months after leaving, or 6 months), the date it needs to last until, and a verdict.
 */
export default function PassportValidityTool() {
  usePageMeta({ title: 'Passport validity checker', description: 'Check if your passport is valid long enough for your trip: the 6-month rule, Schengen’s 3-month rule, and countries that only need it valid for your stay.' });
  const [code, setCode] = useState('TH');
  const [expires, setExpires] = useState('2027-05-01');
  const [arrive, setArrive] = useState('2027-01-10');
  const [leave, setLeave] = useState('2027-01-24');
  const rule = RULES[code] ?? OTHER;
  const exp = parse(expires);
  const inDate = parse(arrive);
  const outDate = parse(leave) ?? inDate;
  // The six-month rule counts from arrival at most borders; we count from the day you leave to be safe.
  const needed = outDate ? addMonths(outDate, rule.months) : null;
  const ok = exp && needed ? exp.getTime() >= needed.getTime() : null;
  const name = countryByCode(code)?.name ?? code;
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Passport validity checker"
        intro="Is your passport valid long enough for this trip?"
        notes={
          <>
            <Callout kind="warn" title="Airlines check, not just borders" text="If your passport is too close to expiring, the airline can refuse to board you at check-in. Renewing takes 4–6 weeks routine, 2–3 weeks expedited." />
            <PointList icon="link" items={['[US passport wait times](/resources/tools/passport-wait)', `[${flag(code)} ${name}: entry rules and advisory](${countryPath(code)})`, '[Passports and visas](/how-to/passports-and-visas)']} />
            <ThemedText type="small" themeColor="textSecondary">
              For US passports, checked December 2026. We count from the day you leave to be on the safe side; some countries count from arrival. Always confirm on the country’s page at travel.state.gov.
            </ThemedText>
          </>
        }>
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="smallBold">Where are you going?</ThemedText>
          <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
            {PICKS.map((c) => (
              <Chip key={c} label={`${flag(c)} ${countryByCode(c)?.name ?? c}`} selected={code === c} onPress={() => setCode(c)} />
            ))}
          </Row>
          <ThemedText type="small" themeColor="textSecondary">
            {name}: {rule.text}
          </ThemedText>
        </View>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <View style={{ width: 190 }}>
            <Field label="Passport expires" value={expires} onChangeText={(t) => setExpires(t.slice(0, 10))} placeholder="YYYY-MM-DD" />
          </View>
          <View style={{ width: 190 }}>
            <Field label="You arrive" value={arrive} onChangeText={(t) => setArrive(t.slice(0, 10))} placeholder="YYYY-MM-DD" />
          </View>
          <View style={{ width: 190 }}>
            <Field label="You leave" value={leave} onChangeText={(t) => setLeave(t.slice(0, 10))} placeholder="YYYY-MM-DD" />
          </View>
        </Row>
        {needed && exp ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="subtitle">{ok ? '✅ You’re fine' : '⚠️ Renew before you go'}</ThemedText>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={fmt(needed)} label="Needs to be valid until" />
              <Stat big={fmt(exp)} label="Your passport expires" />
            </Row>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Type dates as YYYY-MM-DD.
          </ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
