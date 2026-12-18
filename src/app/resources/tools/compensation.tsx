import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { Callout, PointList } from '@/components/article-ui';
import { ClaimServices } from '@/components/partner-links';
import { AirportField } from '@/components/airport-field';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { ToolPage } from '@/components/tool-page';
import { Field, Row, Screen, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { CLAIM_STEPS, claimLink, flightRights, RULES_CHECKED } from '@/lib/flight-rights';
import { findAirport } from '@/lib/flight-times';
import { usePageMeta } from '@/lib/page-meta';

type What = 'delay' | 'cancel';

/**
 * Resources → Tools → Delay compensation checker: route, airline and how late you landed (or cancelled) →
 * which rules cover the flight (EU261, UK261, US DOT refunds) and what you may be owed. Uses the same
 * flight-rights.ts as the trip flight cards.
 */
export default function CompensationTool() {
  usePageMeta({ title: 'Flight delay compensation checker (EU261, UK, US)', description: 'Check what you may be owed for a delayed or cancelled flight under EU261, the UK rules and the US DOT refund rule, with how to claim.' });
  const [from, setFrom] = useState('LHR');
  const [to, setTo] = useState('JFK');
  const [airline, setAirline] = useState('BA');
  const [what, setWhat] = useState<What>('delay');
  const [late, setLate] = useState('4');
  const a = findAirport(from);
  const b = findAirport(to);
  const hours = Number(late.replace(',', '.'));
  const rules = a && b ? flightRights({ from: a.code, to: b.code, airlineCode: airline.trim().toUpperCase() || null, cancelled: what === 'cancel', arrivalDelay: what === 'delay' && Number.isFinite(hours) ? Math.round(hours * 60) : 0 }) : [];
  const claim = claimLink(airline.trim());
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Delay compensation checker"
        intro="What you may be owed for a late or cancelled flight, and how to claim."
        notes={
          <>
            <Callout kind="note" title="A guide, not legal advice" text={`Rules checked ${RULES_CHECKED}. Airlines don’t owe compensation for “extraordinary circumstances” like storms or air traffic control strikes. Being bumped is different: see our how-to.`} />
            <PointList items={['[Delays and cancellations: your rights](/how-to/flight-delays-and-cancellations)', '[Bumped from a flight](/how-to/bumped-from-a-flight)']} icon="link" />
          </>
        }>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <AirportField label="From" value={from} onChange={setFrom} placeholder="City or airport" style={{ flex: 1, minWidth: 180 }} />
          <AirportField label="To" value={to} onChange={setTo} placeholder="City or airport" style={{ flex: 1, minWidth: 180 }} />
          <View style={{ width: 160 }}>
            <Field label="Airline code" value={airline} onChangeText={setAirline} placeholder="BA" maxLength={3} autoCapitalize="characters" />
          </View>
        </Row>
        <Row style={{ gap: Spacing.three, alignItems: 'flex-end' }}>
          <Segmented options={[{ value: 'delay', label: 'Delayed' }, { value: 'cancel', label: 'Cancelled' }]} value={what} onChange={setWhat} small />
          {what === 'delay' ? (
            <View style={{ width: 200 }}>
              <Field label="Hours late landing" value={late} onChangeText={setLate} keyboardType="decimal-pad" maxLength={4} />
            </View>
          ) : null}
        </Row>
        {a && b ? (
          rules.length ? (
            <View style={{ gap: Spacing.four }}>
              {rules.map((r) => (
                <View key={r.key} style={{ gap: Spacing.two }}>
                  <ThemedText type="smallBold" style={{ fontSize: 17 }}>
                    {r.qualifies ? '✅ ' : ''}
                    {r.title}
                    {r.amount ? ` · up to ${r.amount} each` : ''}
                  </ThemedText>
                  <ThemedText>{r.summary}</ThemedText>
                  <PointList items={r.points} />
                  <Pressable onPress={() => Linking.openURL(r.link.url)} accessibilityRole="link">
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                      {r.link.label} →
                    </ThemedText>
                  </Pressable>
                </View>
              ))}
              <View style={{ gap: Spacing.two }}>
                <ThemedText type="smallBold">How to claim</ThemedText>
                <PointList items={CLAIM_STEPS} />
                {claim ? (
                  <Pressable onPress={() => (claim.url.startsWith('http') ? Linking.openURL(claim.url) : router.push(claim.url as Href))} accessibilityRole="link">
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                      {claim.label} →
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>
              <ClaimServices source="claims" />
            </View>
          ) : (
            <ThemedText>No passenger-rights law we track covers this route (EU, UK or US). Check the airline’s own commitment and your travel insurance.</ThemedText>
          )
        ) : (
          <ThemedText themeColor="textSecondary">Pick the airports to check.</ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
