import { Image } from '@/components/image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { flightSearchUrl, openPartner } from '@/lib/affiliate';
import { awardIdeaFor } from '@/lib/award-ideas';
import { airlineLogoUrl } from '@/lib/airlines';
import { formatDay } from '@/lib/dates';
import { cityOf, flightDealItems, money, percentOff, type FlightDeal } from '@/lib/deals';
import { regionNameOf, resolvePlace } from '@/lib/geo';
import { fareKey, type TripSaveable } from '@/lib/trip-resources';

import { CompareFlights } from './book-links-row';
import { DealCard, usePlanTrip } from './deal-card';
import { pickTripFor } from './trip-save';
import { useButtonStyle } from './ui';
import { HoverHint } from './hover-hint';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import '@/lib/geo-now';

/**
 * A fare as a card: where to, price, then two icon rows (airline · stops, dates · trip length), and
 * See flights as the main button (Explore → Flights, airport pages). With `points`, a fare that also makes a good award trip gets one quiet line that leads to Points.
 */
export function FlightDealCard({ deal: d, dream, points }: { deal: FlightDeal; dream: boolean; points?: boolean }) {
  const idea = points ? awardIdeaFor(resolvePlace(d.from)?.keys, resolvePlace(d.to)?.keys) : undefined;
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  const when = d.return ? `${formatDay(d.depart)} to ${formatDay(d.return)}` : formatDay(d.depart);
  const nights = tripNights(d);
  const theme = useTheme();
  return (
    <DealCard
      id={d.id}
      photoOf={cityOf(d)}
      photoFallback={wherePhoto(d)}
      kicker={[`${d.from} → ${d.to}`, d.country].filter(Boolean).join(' · ')}
      title={d.toCity}
      price={money(d.price)}
      priceNote={`${d.return ? 'round trip' : 'one way'}${d.cabin === 'Economy' ? '' : `, ${d.cabin.toLowerCase()}`}`}
      off={percentOff(d.price, d.usual)}
      badge={dream ? '★ Dream list' : d.special ? 'Airline sale' : undefined}
      photoHeight={170}
      rows={
        <View style={{ gap: 4, marginTop: 2 }}>
          <IconRow
            left={
              <View style={styles.chip}>
                {d.airlineCode ? (
                  <Image source={{ uri: airlineLogoUrl(d.airlineCode) }} alt={`${d.airline} logo`} style={styles.logo} contentFit="contain" accessibilityIgnoresInvertColors />
                ) : (
                  <LineIcon name="plane" color={theme.textSecondary} size={14} />
                )}
                <ThemedText type="small" themeColor="textSecondary" style={styles.text} numberOfLines={1}>
                  {d.airline}
                </ThemedText>
              </View>
            }
            right={<Chip icon="plane" label={d.stops ? `${stops} each way` : 'Nonstop'} text={stops} color={d.stops === 0 ? Accent : undefined} />}
          />
          <IconRow
            left={<Chip icon="calendar" label={`${d.live ? '' : 'For example '}${when}`} text={`${d.live ? '' : 'e.g. '}${shortDates(d.depart, d.return)}`} />}
            right={
              <Chip
                icon="clock"
                label={nights === null ? 'One way' : `${nights} ${nights === 1 ? 'night' : 'nights'} away`}
                text={nights === null ? 'One way' : `${nights} ${nights === 1 ? 'night' : 'nights'}`}
              />
            }
          />
        </View>
      }
      extra={
        idea || d.live ? (
          <View style={{ gap: 4 }}>
            {idea ? (
              <Link href="/flights/points">
                <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
                  {`${idea.cabin} class on points too →`}
                </ThemedText>
              </Link>
            ) : null}
            {/* Real fares only: sample deals have made-up dates. */}
            {d.live ? <CompareFlights from={d.from} to={d.to} depart={d.depart} ret={d.return || undefined} /> : null}
          </View>
        ) : undefined
      }
      book={
        d.live
          ? {
              label: 'See flights',
              onPress: () => openPartner(d.link ?? flightSearchUrl(d.from, d.to, d.depart, d.return || undefined), 'flights'),
            }
          : undefined
      }
      tripTitle={`${cityOf(d)} trip`}
      items={flightDealItems(d)}
      save={flightSave(d)}
    />
  );
}

/**
 * The same fare as one standard flight row, like a Search result: airline logo, route and city, dates,
 * stops and nights, the price on the right, then See flights, Plan this trip and +. Wraps onto
 * more lines on phones.
 */
export function FlightDealRow({ deal: d, dream, points, tag }: { deal: FlightDeal; dream: boolean; points?: boolean; /** A short word after the destination, e.g. "New" on an alert's results. */ tag?: string }) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 640;
  const primary = useButtonStyle('primary', 'sm');
  const secondary = useButtonStyle('secondary', 'sm');
  const items = flightDealItems(d);
  const { busy, plan, error } = usePlanTrip(`${cityOf(d)} trip`, items);
  const idea = points ? awardIdeaFor(resolvePlace(d.from)?.keys, resolvePlace(d.to)?.keys) : undefined;
  const stops = d.stops === 0 ? 'Nonstop' : d.stops === 1 ? '1 stop' : `${d.stops} stops`;
  const nights = tripNights(d);
  const when = `${d.live ? '' : 'e.g. '}${shortDates(d.depart, d.return)}`;
  const off = percentOff(d.price, d.usual);
  const see = () => openPartner(d.link ?? flightSearchUrl(d.from, d.to, d.depart, d.return || undefined), 'flights');
  return (
    <View style={[styles.listRow, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.who}>
        {d.airlineCode ? (
          <Image source={{ uri: airlineLogoUrl(d.airlineCode) }} alt={`${d.airline} logo`} style={styles.bigLogo} contentFit="contain" accessibilityIgnoresInvertColors />
        ) : (
          <View style={styles.bigLogo} />
        )}
        <View style={{ flex: 1, gap: 1 }}>
          <View style={styles.line}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }} numberOfLines={1}>
              {`${d.from} → ${d.to}`}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {[d.toCity, d.country].filter(Boolean).join(', ')}
              {dream ? ' · ★ Dream list' : d.special ? ' · Airline sale' : ''}
            </ThemedText>
            {tag ? (
              <ThemedText type="smallBold" style={{ color: Accent, fontSize: 12 }}>
                {tag}
              </ThemedText>
            ) : null}
          </View>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={narrow ? 2 : 1}>
            {[d.airline, when, nights === null ? 'One way' : `${nights} ${nights === 1 ? 'night' : 'nights'}`, ...(narrow ? [stops] : [])].join(' · ')}
          </ThemedText>
          {idea ? (
            <Link href="/flights/points">
              <ThemedText type="small" numberOfLines={1} style={{ color: Accent }}>
                {`${idea.cabin} class on points too →`}
              </ThemedText>
            </Link>
          ) : null}
          {d.live ? <CompareFlights from={d.from} to={d.to} depart={d.depart} ret={d.return || undefined} /> : null}
        </View>
      </View>
      {narrow ? null : (
        <View style={styles.middle}>
          <ThemedText type="smallBold" style={{ color: d.stops === 0 ? Accent : theme.text }}>
            {stops}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {d.cabin}
          </ThemedText>
        </View>
      )}
      <View
        style={[
          styles.end,
          narrow && {
            flexGrow: 1,
            justifyContent: 'space-between',
            marginLeft: 0,
            flexWrap: 'wrap',
            gap: 10,
          },
        ]}
      >
        <View style={{ alignItems: 'flex-end' }}>
          <ThemedText type="smallBold" style={{ fontSize: 18 }}>
            {money(d.price)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {`${d.return ? 'round trip' : 'one way'}${off >= 10 ? ` · ${off}% off` : ''}`}
          </ThemedText>
        </View>
        <View style={styles.actionsRow}>
          {d.live ? (
            <Pressable accessibilityRole="link" onPress={see} style={({ pressed }) => [primary.container, pressed && { opacity: 0.8 }]}>
              <ThemedText type="smallBold" style={{ color: primary.text }} numberOfLines={1}>
                See flights ↗
              </ThemedText>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={plan}
            style={({ pressed }) => [d.live ? secondary.container : primary.container, (pressed || busy) && { opacity: 0.6 }]}
          >
            <ThemedText type="smallBold" style={{ color: d.live ? secondary.text : primary.text }} numberOfLines={1}>
              {busy ? 'Making…' : 'Plan this trip'}
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add to a trip"
            onPress={() => pickTripFor(flightSave(d))}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.plus,
              {
                borderColor: hovered ? theme.textSecondary : theme.backgroundSelected,
                backgroundColor: theme.background,
              },
              pressed && { opacity: 0.8 },
            ]}
          >
            <LineIcon name="plus" color={theme.text} size={16} />
          </Pressable>
        </View>
        {error ? (
          <ThemedText type="small" style={{ color: '#D93F3F' }}>
            {error}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** Nights between leaving and coming back, or null for a one-way fare. */
export function tripNights(d: FlightDeal): number | null {
  if (!d.return) return null;
  return Math.max(0, Math.round((Date.parse(`${d.return}T00:00:00Z`) - Date.parse(`${d.depart}T00:00:00Z`)) / 864e5));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "Mar 19–21", "Mar 31 – Apr 5", or one date for a one-way fare. */
function shortDates(start: string, end: string): string {
  const [, sm, sd] = start.split('-').map(Number);
  if (!end) return `${MONTHS[sm - 1]} ${sd}`;
  const [, em, ed] = end.split('-').map(Number);
  return sm === em ? `${MONTHS[sm - 1]} ${sd}–${ed}` : `${MONTHS[sm - 1]} ${sd} – ${MONTHS[em - 1]} ${ed}`;
}

/** Left and right groups on one line, like the icon rows on trip cards. */
function IconRow({ left, right }: { left: React.ReactNode; right: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.left}>{left}</View>
      <View style={{ flexShrink: 0 }}>{right}</View>
    </View>
  );
}

function Chip({ icon, label, text, color }: { icon: LineIconName; label: string; text: string; color?: string }) {
  const theme = useTheme();
  return (
    <HoverHint label={label} style={styles.chip}>
      <LineIcon name={icon} color={color ?? theme.textSecondary} size={14} />
      <ThemedText type="small" style={[styles.text, { color: color ?? theme.textSecondary }]} numberOfLines={1}>
        {text}
      </ThemedText>
    </HoverHint>
  );
}

/** A fare to save to a trip: a snapshot of it now, since live prices change. */
export function flightSave(d: FlightDeal): TripSaveable {
  return {
    kind: 'flight',
    key: fareKey(d),
    name: `${d.fromCity} → ${cityOf(d)}`,
    location: cityOf(d),
    fare: { ...d, seenAt: new Date().toISOString() },
  };
}

/** A second name to find a photo by, for cities whose bare name is ambiguous: "Austin, Texas". */
function wherePhoto(d: FlightDeal): string {
  const region = resolvePlace(d.to)?.keys.find((k) => k.startsWith('r:'));
  const regionName = region ? regionNameOf(region.slice(2)) : undefined;
  return `${cityOf(d)}, ${regionName ?? d.country}`;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minWidth: 0,
  },
  left: { flexShrink: 1, minWidth: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  text: { fontSize: 13, fontWeight: '500', flexShrink: 1 },
  logo: { width: 16, height: 16, borderRadius: 3 },
  listRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 24,
    rowGap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexGrow: 1,
    flexBasis: 280,
    minWidth: 240,
  },
  bigLogo: { width: 32, height: 32, borderRadius: 6 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  middle: { gap: 1, minWidth: 80 },
  end: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 16,
    marginLeft: 'auto',
  },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, flexShrink: 1, minWidth: 0 },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
