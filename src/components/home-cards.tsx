import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { cityKeyOf, type City } from '@/lib/discover';
import { useCityCover } from '@/lib/city-photos';
import { BUDGETS, mainStyle, STYLE_ICONS, tripFacts, type TripFacts } from '@/lib/explore';
import { rsvpCounts } from '@/lib/group';
import { subtypeOf } from '@/lib/item-types';
import { useStockPhoto } from '@/lib/stock-photos';
import type { ItineraryItem, Trip } from '@/lib/types';

import { HoverHint } from './hover-hint';
import { LineIcon, type LineIconName } from './line-icon';
import { ThemedText } from './themed-text';
import { TripCover } from './trip-cover';
import '@/lib/geo-now';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec 18–22", "Dec 28 – Jan 3", with the year only when it isn't this year or the trip crosses one. */
function shortDates(start: string, end: string): string {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const thisYear = new Date().getFullYear();
  const year = sy !== ey ? '' : sy === thisYear ? '' : `, ${sy}`;
  if (sy === ey && sm === em) return `${MONTHS[sm - 1]} ${sd}–${ed}${year}`;
  return `${MONTHS[sm - 1]} ${sd}${sy !== ey ? `, ${sy}` : ''} – ${MONTHS[em - 1]} ${ed}${sy !== ey ? `, ${ey}` : year}`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Chip({ icon, label, text }: { icon: LineIconName | null; label: string; text: string }) {
  const theme = useTheme();
  return (
    <HoverHint label={label} style={styles.chip}>
      {icon ? <LineIcon name={icon} color={theme.textSecondary} size={14} /> : null}
      <ThemedText type="small" themeColor="textSecondary" style={styles.num} numberOfLines={1}>
        {text}
      </ThemedText>
    </HoverHint>
  );
}

/** The quiet icon row under a trip on Home: dates, days, places, who's going, flights, stays, budget. */
export function TripIconRow({ trip, items, part = 'all' }: { trip: Trip; items: ItineraryItem[]; part?: 'when' | 'rest' | 'all' | 'rest-days' }) {
  const mine = items.filter((i) => i.tripId === trip.id);
  const facts: TripFacts = tripFacts(trip, mine);
  const dated = !!(trip.startDate && trip.endDate);
  const days = dated ? Math.round((Date.parse(`${trip.endDate}T00:00:00Z`) - Date.parse(`${trip.startDate}T00:00:00Z`)) / 86400000) + 1 : 0;
  const people = Math.max(1, rsvpCounts(trip).going);
  const flights = mine.filter((i) => i.category === 'travel' && i.subtype === 'flight').length;
  const stays = mine.filter((i) => i.category === 'stay').length;
  const budget = BUDGETS.find((b) => b.value === facts.budget);
  const style = mainStyle(facts.styles);
  const when = (
    <>
      {dated ? (
        <Chip icon="calendar" label={`${trip.startDate} to ${trip.endDate}`} text={shortDates(trip.startDate!, trip.endDate!)} />
      ) : (
        <Chip icon="calendar" label="Dates not set yet" text="No dates" />
      )}
      {days > 0 ? <Chip icon="clock" label={plural(days, 'day')} text={plural(days, 'day')} /> : null}
    </>
  );
  // Left and right groups so the two rows read as one symmetrical box. If nothing belongs on the right
  // (no style or budget), the last item moves there instead.
  const left: React.ReactNode[] = [];
  const right: React.ReactNode[] = [];
  if (part === 'rest-days' && days > 0) left.push(<Chip key="days" icon="clock" label={plural(days, 'day')} text={plural(days, 'day')} />);
  if (facts.places.length)
    left.push(
      <Chip
        key="places"
        icon="pin"
        label={`${plural(facts.places.length, 'place')}: ${facts.places.slice(0, 4).join(', ')}${facts.places.length > 4 ? ' and more' : ''}`}
        text={`${facts.places.length}`}
      />,
    );
  left.push(<Chip key="people" icon="users" label={`${people} going`} text={`${people}`} />);
  if (flights) left.push(<Chip key="flights" icon="plane" label={plural(flights, 'flight')} text={`${flights}`} />);
  if (stays) left.push(<Chip key="stays" icon="bed" label={plural(stays, 'stay')} text={`${stays}`} />);
  if (style)
    right.push(
      <HoverHint key="style" label={`${style} trip`} style={styles.chip}>
        <ThemedText style={styles.styleIcon}>{STYLE_ICONS[style]}</ThemedText>
      </HoverHint>,
    );
  if (budget) right.push(<Chip key="budget" icon={null} label={`Budget: ${budget.label} · ${budget.hint.toLowerCase()}`} text={budget.label} />);
  if (!right.length && left.length > 2) right.push(left.pop()!);
  const rest = (
    <View style={styles.split}>
      <View style={styles.group}>{left}</View>
      <View style={[styles.group, { flexShrink: 0 }]}>{right}</View>
    </View>
  );
  return (
    <View style={styles.row}>
      {part !== 'rest' && part !== 'rest-days' ? when : null}
      {part !== 'when' ? rest : null}
    </View>
  );
}

/** The icon row under a saved idea: what kind of thing it is, where, and which trip holds it. */
export function IdeaIconRow({ item, trip }: { item: ItineraryItem; trip: Trip }) {
  const type = subtypeOf(item.category, item.subtype);
  const where = (item.details.location ?? item.details.to)?.split(',')[0].trim();
  return (
    <View style={styles.row}>
      <HoverHint label={type.label} style={styles.chip}>
        <ThemedText style={styles.styleIcon}>{type.icon}</ThemedText>
      </HoverHint>
      {where ? <Chip icon="pin" label={`In ${where}`} text={where} /> : null}
      <Chip icon="luggage" label={`In your trip "${trip.title}"`} text={trip.title} />
    </View>
  );
}

/**
 * A trip's cover for Home: its own photo, else a photo of where it goes (the city's cover, then a stock
 * photo of the city), never an emoji tile. Where it goes comes from the trip's destination or its plans.
 */
export function HomeTripCover({ trip, items, height, children }: { trip: Trip; items: ItineraryItem[]; height: number; children?: React.ReactNode }) {
  const own = !!trip.coverUrl;
  const place = trip.destination?.trim() || tripFacts(trip, items.filter((i) => i.tripId === trip.id)).places[0] || '';
  const key = cityKeyOf(place);
  const name = place.split(',')[0].trim();
  const city = !own && key ? ({ key, name, country: place.split(',')[1]?.trim(), trips: [], places: [], ideas: [], experiences: [], dayTrips: [], stays: [], nights: [] } as unknown as City) : null;
  const cover = useCityCover(city);
  // No known place (or its cover is still loading): a stock photo of the city, or of travel in general.
  const stock = useStockPhoto(own || cover ? null : name ? `${name} city` : 'travel destination landscape');
  const url = trip.coverUrl || cover?.url || stock?.url;
  return (
    <TripCover trip={{ id: trip.id, coverUrl: url, coverEmoji: '' }} height={height}>
      {children}
    </TripCover>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 12, minWidth: 0, flexShrink: 1, overflow: 'hidden' },
  split: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: 12, minWidth: 0, overflow: 'hidden' },
  group: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 12, minWidth: 0, flexShrink: 1, overflow: 'hidden' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, minWidth: 0 },
  num: { fontSize: 13, fontWeight: '600' },
  styleIcon: { fontSize: 13, lineHeight: 18, filter: 'grayscale(1)', opacity: 0.75 } as object,
});
