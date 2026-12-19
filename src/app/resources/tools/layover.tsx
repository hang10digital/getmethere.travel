import { useState } from 'react';
import { View } from 'react-native';

import { Callout, InfoTable, PointList, Rich, Steps } from '@/components/article-ui';
import { AirportField } from '@/components/airport-field';
import { StorageLine } from '@/components/partner-links-ui';
import { ResourcesTabs } from '@/components/resources-tabs';
import { ThemedText } from '@/components/themed-text';
import { Stat, ToolPage } from '@/components/tool-page';
import { Chip, Field, Row, Screen, Segmented } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { airportDetailFor, airportInfo } from '@/lib/airport-guide';
import { countryByCode, countryByName } from '@/lib/countries';
import { countryPath, entryLine } from '@/lib/country-guide';
import { findAirport } from '@/lib/flight-times';
import { layoverNeeds, layoverVerdict, SCHENGEN_NOTE, timeInTown, TRANSIT_NOTES, VERDICTS, type Leg } from '@/lib/layover';
import { usePageMeta } from '@/lib/page-meta';
import { connectionHelp, pickableTerminals } from '@/lib/terminal-transfers';

const SCHENGEN = new Set('AT BE CH CZ DE DK EE ES FI FR GR HR HU IS IT LI LT LU LV MT NL NO PL PT SE SI SK BG RO'.split(' '));
const LEGS = [
  { value: 'domestic' as const, label: 'Domestic' },
  { value: 'international' as const, label: 'International' },
];
const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`);

/**
 * Resources → Tools → Layover checker: is the time between two flights enough? A verdict from the kind of
 * connection (US customs on arrival from abroad, terminal change, separate tickets), what the connection involves,
 * and on long layovers whether it's worth leaving the airport, with entry and transit notes for US passports.
 */
export default function LayoverTool() {
  usePageMeta({ title: 'Layover checker: is my connection long enough?', description: 'Check if your layover is long enough: domestic and international connections, US customs, terminal changes, separate tickets, and whether you can leave the airport on a long layover.' });
  const [code, setCode] = useState('ORD');
  const [arriving, setArriving] = useState<Leg>('international');
  const [leaving, setLeaving] = useState<Leg>('domestic');
  const [hours, setHours] = useState('2');
  const [mins, setMins] = useState('0');
  const [terminalChange, setTerminalChange] = useState(false);
  const [separateTickets, setSeparateTickets] = useState(false);
  const [termIn, setTermIn] = useState('');
  const [termOut, setTermOut] = useState('');
  const airport = findAirport(code);
  const info = airport ? airportInfo(airport.code) : null;
  const detail = airport ? airportDetailFor(airport.code) : undefined;
  const country = airport ? (countryByCode(airport.country) ?? countryByName(airport.country)) : undefined;
  const inUS = country?.code === 'US';
  const minutes = Math.max(0, (Number(hours) || 0) * 60 + (Number(mins) || 0));
  // Terminal pickers only where our guide knows how the terminals join; picks reset when the airport changes.
  const terms = airport && detail ? pickableTerminals(airport.code, detail.terminals.map((t) => t.name)) : [];
  const tIn = terms.includes(termIn) ? termIn : '';
  const tOut = terms.includes(termOut) ? termOut : '';
  // Only what the airport's own site says (terminal-transfers.ts). The minutes are our allowance, not the airport's.
  const help = airport && tIn && tOut ? connectionHelp(airport.code, tIn, tOut, inUS && arriving === 'international') : null;
  const transfer = help ? { mins: tIn === tOut ? 0 : help.airside ? 15 : 30, step: help.lines.join(' ') } : null;
  const input = { inUS, arriving, leaving, minutes, terminalChange: transfer ? false : terminalChange, separateTickets, transfer: transfer ?? undefined };
  const verdict = VERDICTS[layoverVerdict(input)];
  const { bands, steps } = layoverNeeds(input);
  const town = minutes >= 300 ? timeInTown(input) : null;
  const entry = country && !inUS ? entryLine(country.code) : null;
  const notes = [country ? TRANSIT_NOTES[country.code] : undefined, country && SCHENGEN.has(country.code) && arriving === 'international' ? SCHENGEN_NOTE : undefined].filter((n): n is string => !!n);
  return (
    <Screen>
      <ResourcesTabs active="tools" titled />
      <ToolPage
        title="Layover checker"
        intro="Is the time between your flights long enough, and can you leave the airport?"
        notes={
          <>
            <Callout kind="tip" title="One ticket protects you" text="When both flights are on one booking, the airline sold you a connection it considers legal and must rebook you if you miss it. With separate tickets, you’re on your own." />
            <PointList icon="link" items={['[Delays and cancellations: your rights](/how-to/flight-delays-and-cancellations)', '[Delay compensation checker](/resources/tools/compensation)', '[Airport guides](/airports)', '[Lounges](/flights/lounges)']} />
            <ThemedText type="small" themeColor="textSecondary">
              Our suggested times, checked December 2026. They sit above the legal minimum connection times airlines use; big airports and peak times need the upper end.
            </ThemedText>
          </>
        }>
        <Row style={{ gap: Spacing.three, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <AirportField label="Connecting at" value={code} onChange={setCode} placeholder="City or airport" style={{ flexGrow: 0, flexBasis: 'auto', width: 300 }} />
          <Field label="Layover hours" width={130} value={hours} onChangeText={(t) => setHours(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
          <Field label="Minutes" width={110} value={mins} onChangeText={(t) => setMins(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" />
        </Row>
        <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Flight in</ThemedText>
            <Segmented options={LEGS} value={arriving} onChange={setArriving} small />
          </View>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Flight out</ThemedText>
            <Segmented options={LEGS} value={leaving} onChange={setLeaving} small />
          </View>
        </Row>
        {terms.length > 1 ? (
          <View style={{ gap: Spacing.two }}>
            <ThemedText type="smallBold">
              Terminals <ThemedText type="small" themeColor="textSecondary">(optional, from your boarding passes)</ThemedText>
            </ThemedText>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              {[
                { label: 'Arriving at', value: tIn, set: setTermIn },
                { label: 'Leaving from', value: tOut, set: setTermOut },
              ].map((p) => (
                <View key={p.label} style={{ gap: Spacing.one, flexShrink: 1 }}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {p.label}
                  </ThemedText>
                  <Row style={{ gap: Spacing.one, flexWrap: 'wrap' }}>
                    {terms.map((t) => (
                      <Chip key={t} label={t} selected={p.value === t} onPress={() => p.set(p.value === t ? '' : t)} />
                    ))}
                  </Row>
                </View>
              ))}
            </Row>
          </View>
        ) : null}
        <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
          {transfer ? null : <Chip label="Changing terminals" selected={terminalChange} onPress={() => setTerminalChange(!terminalChange)} />}
          <Chip label="Separate tickets" selected={separateTickets} onPress={() => setSeparateTickets(!separateTickets)} />
        </Row>
        {airport ? (
          <View style={{ gap: Spacing.three }}>
            <ThemedText type="subtitle">
              {verdict.dot} {verdict.label}: {hm(minutes)} at {airport.code}
            </ThemedText>
            <ThemedText>{verdict.text}</ThemedText>
            <Row style={{ gap: Spacing.four, flexWrap: 'wrap' }}>
              <Stat big={hm(bands[1])} label="We suggest at least" />
              <Stat big={hm(bands[2])} label="Comfortable" />
              {town ? <Stat big={`~${hm(town)}`} label="Free time in town" /> : null}
            </Row>
            <Steps items={steps.map((s, n) => ({ title: `Step ${n + 1}`, text: s }))} />
            {town ? (
              <Callout
                kind="note"
                title="Long enough to leave the airport"
                text={`${info?.toTown ? `${info.toTown} ` : ''}${inUS ? '' : entry ? `With a US passport: ${entry}. ` : 'Check entry rules before you go out. '}Keep your boarding pass and be back ${leaving === 'international' ? '3' : '2'} hours before the next flight.`}
              />
            ) : null}
            {town && info ? <StorageLine city={info.city} country={info.country} source="guide" airport /> : null}
            {help ? (
              <Rich
                small
                text={`Terminal facts from ${help.sources.map((s) => `[${s.name}](${s.url})`).join(' and ')}, checked ${help.checked}. Terminals and gates change: check your boarding pass and the airport signs on the day.`}
              />
            ) : null}
            {notes.map((n) => (
              <Callout key={n} kind="warn" title="Transit rules" text={n} />
            ))}
            {detail?.terminals.length ? (
              <View style={{ gap: Spacing.two }}>
                <ThemedText type="smallBold">Terminals at {airport.code}</ThemedText>
                <InfoTable head={['Terminal', 'Airlines']} rows={detail.terminals.map((t) => [t.name, t.airlines])} note={detail.terminalNote} />
              </View>
            ) : null}
            <PointList
              icon="link"
              items={[
                ...(info ? [`[${airport.code} airport guide](/airports/${airport.code})`] : []),
                `[Lounges at ${airport.code}](/flights/lounges?airport=${airport.code})`,
                ...(country && !inUS ? [`[${country.name}: entry rules and advisory](${countryPath(country.code)})`] : []),
              ]}
            />
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Pick the airport where you change planes.
          </ThemedText>
        )}
      </ToolPage>
    </Screen>
  );
}
