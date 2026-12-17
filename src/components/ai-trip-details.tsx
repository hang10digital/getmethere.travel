import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { AirportField } from '@/components/airport-field';
import { DateField } from '@/components/date-field';
import { FamilyFace } from '@/components/family-face';
import { SelectField } from '@/components/select-field';
import { DreamField } from '@/components/dream-field';
import { ThemedText } from '@/components/themed-text';
import { Chip, Row } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { BUDGETS, CABINS, LENGTHS, STOPS, nextMonths, PACES, SEASONS, TRIP_TYPES, WHENS, whenSummary, type TripDetails } from '@/lib/ai-trip';
import { familyLabel, useMyFamily, type FamilyMember } from '@/lib/family';
import { MAX_STYLES, shortName, TRAVEL_STYLES } from '@/lib/profile';
import { loadFriends, searchCatalog, type CatalogPlace } from '@/lib/api';
import { friendLists, selectCurrentUser, selectFriendships, selectUsers, useStore } from '@/lib/store';

/** One-line summary of what's set, shown beside Draft my trip. */
export function detailsSummary(d: TripDetails) {
  const people = d.adults + d.kids;
  return [
    d.destinations.length ? d.destinations.map((p) => p.split(',')[0]).join(', ') : '',
    d.mustDo.length ? `${d.mustDo.length} must-do${d.mustDo.length === 1 ? '' : 's'}` : '',
    d.from && `from ${d.from}`,
    d.friends?.length ? `with ${d.friends.length} friend${d.friends.length === 1 ? '' : 's'}` : '',
    d.family?.length ? `${d.family.length} from your family` : '',
    people > 1 || d.kids ? `${d.adults} adult${d.adults === 1 ? '' : 's'}${d.kids ? ` + ${d.kids} kid${d.kids === 1 ? '' : 's'}` : ''}` : '',
    TRIP_TYPES.find((t) => t.value === d.tripType)?.label,
    BUDGETS.find((b) => b.value === d.budget)?.label,
    d.pace !== 'balanced' && PACES.find((p) => p.value === d.pace)?.label,
    whenSummary(d),
    STOPS.find((x) => x.value && x.value === d.stops)?.label.toLowerCase(),
    CABINS.find((x) => x.value === d.cabin)?.label,
    d.airline?.trim(),
    d.styles.slice(0, 3).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * The Trip details panel on the AI page: hard options the planner follows (home airport, who's going, trip
 * type, budget, pace, styles, dates). Home airport and styles start from the traveller's profile.
 */
export function AiTripDetails({ value, onChange }: { value: TripDetails; onChange: (d: TripDetails) => void }) {
  const theme = useTheme();
  const wide = useWindowDimensions().width >= 760;
  const set = <K extends keyof TripDetails>(key: K, v: TripDetails[K]) => onChange({ ...value, [key]: v });
  const toggle = <K extends 'tripType' | 'budget'>(key: K, v: TripDetails[K]) => set(key, (value[key] === v ? '' : v) as TripDetails[K]);
  const styleOn = (s: string) => value.styles.includes(s);
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const users = useStore(selectUsers);
  const friendIds = friendLists(friendships, me?.id ?? null).friends.slice(0, 20);
  useEffect(() => {
    void loadFriends();
  }, []);
  // A friend coming along counts as an adult (one less when they're taken off, never below 1).
  const toggleFriend = (id: string) => {
    const on = value.friends.includes(id);
    const friends = on ? value.friends.filter((x) => x !== id) : [...value.friends, id].slice(0, 8);
    onChange({ ...value, friends, adults: on ? Math.max(1, value.adults - 1) : Math.max(value.adults + 1, 1 + friends.length) });
  };
  // Family members coming along: a kid adds to Kids, a grown-up to Adults (pets to neither).
  const family = useMyFamily(me?.id);
  const toggleFamily = (m: FamilyMember) => {
    const on = value.family.includes(m.id);
    const next = on ? value.family.filter((x) => x !== m.id) : [...value.family, m.id];
    const step = on ? -1 : 1;
    onChange({
      ...value,
      family: next,
      kids: m.kind === 'kid' ? Math.max(0, value.kids + step) : value.kids,
      adults: m.kind === 'adult' ? Math.max(1, value.adults + step) : value.adults,
      tripType: !on && m.kind === 'kid' && !value.tripType ? 'family' : value.tripType,
    });
  };
  const [months] = useState(() => nextMonths());
  const line = (label: string, hint: string | undefined, body: React.ReactNode, last = false) => (
    <View style={[styles.line, wide && styles.lineWide, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.backgroundSelected }]}>
      <View style={wide ? styles.labelWide : undefined}>
        <ThemedText type="smallBold">{label}</ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: Spacing.two, minWidth: 0 }}>{body}</View>
    </View>
  );

  return (
    <View style={wide ? [styles.panel, { borderColor: theme.backgroundSelected }] : null /* phones: no box in a box */}>
      {line(
        'Where to',
        wide ? 'Up to 8' : undefined,
        <>
          <Tags items={value.destinations} onRemove={(t) => set('destinations', value.destinations.filter((x) => x !== t))} />
          <DreamField
            taken={value.destinations}
            disabled={value.destinations.length >= MAX_DESTINATIONS}
            onAdd={(t) => set('destinations', [...value.destinations, t].slice(0, MAX_DESTINATIONS))}
          />
        </>,
      )}
      {line(
        'Must do or see',
        wide ? 'Places, food, hikes, shows' : undefined,
        <>
          <Tags items={value.mustDo} onRemove={(t) => set('mustDo', value.mustDo.filter((x) => x !== t))} />
          <MustDoField
            taken={value.mustDo}
            near={value.destinations[0]?.split(',')[0]}
            disabled={value.mustDo.length >= MAX_MUST_DO}
            onAdd={(t) => set('mustDo', [...value.mustDo, t].slice(0, MAX_MUST_DO))}
          />
        </>,
      )}
      {line(
        'When',
        undefined,
        <View style={styles.cols}>
          <SelectField label="Going" value={value.when} options={WHENS} onChange={(w) => set('when', w)} width={170} />
          {value.when === 'date' ? (
            <View style={{ flexDirection: 'row', width: 220 }}>
              <DateField label="Leaving on" value={value.startDate} onChange={(v) => set('startDate', v.slice(0, 10))} />
            </View>
          ) : value.when === 'month' ? (
            <SelectField label="Month" value={value.month} options={[{ value: '', label: 'Pick a month' }, ...months]} onChange={(m) => set('month', m)} width={170} />
          ) : value.when === 'season' ? (
            <SelectField
              label="Season"
              value={value.season}
              options={[{ value: '' as const, label: 'Pick a season' }, ...SEASONS]}
              onChange={(x) => set('season', x)}
              width={170}
            />
          ) : null}
        </View>,
      )}
      {line(
        'How long',
        undefined,
        <>
          <Row>
            {LENGTHS.map((l) => (
              <Chip
                key={l.value || 'flexible'}
                label={l.label}
                selected={value.length === l.value}
                onPress={() => onChange({ ...value, length: l.value, days: l.value === 'exact' ? value.days || 7 : value.days })}
              />
            ))}
          </Row>
          {value.length === 'exact' ? <Stepper label="Days" value={value.days} min={1} max={30} onChange={(n) => set('days', n)} /> : null}
        </>,
      )}
      {line(
        'From and who',
        undefined,
        <View style={styles.cols}>
          <AirportField label="Leaving from" value={value.from} onChange={(v) => set('from', v)} placeholder="SAN, San Diego..." style={{ flexGrow: 1, flexBasis: 200, maxWidth: 320 }} />
          <Stepper label="Adults" value={value.adults} min={1} max={20} onChange={(n) => set('adults', n)} />
          <Stepper label="Kids" value={value.kids} min={0} max={20} onChange={(n) => set('kids', n)} />
        </View>,
      )}
      {line(
        'Travelling with',
        wide ? 'Their travel styles count too' : undefined,
        friendIds.length ? (
          <Row>
            {friendIds.map((id) => {
              const u = users.find((x) => x.id === id);
              if (!u) return null;
              const on = value.friends.includes(id);
              return <Chip key={id} user={u} label={shortName(u)} selected={on} onPress={() => toggleFriend(id)} />;
            })}
          </Row>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Add <Link href="/people?tab=friends" style={{ color: Accent }}>travel friends</Link> and you can plan with what they love too.
          </ThemedText>
        ),
      )}
      {line(
        'Your family',
        wide ? 'Ages, pets and needs shape the plan' : undefined,
        family.list.length ? (
          <Row>
            {family.list.map((m) => (
              <Chip
                key={m.id}
                label={familyLabel(m)}
                selected={value.family.includes(m.id)}
                leading={<FamilyFace member={m} size={20} />}
                onPress={() => toggleFamily(m)}
              />
            ))}
          </Row>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Travelling with kids or a pet? <Link href="/settings/travel" style={{ color: Accent }}>Add your family</Link> once and the planner plans around them.
          </ThemedText>
        ),
      )}
      {line(
        'Flights',
        undefined,
        <View style={styles.cols}>
          <Mini label="Stops">
            {STOPS.map((x) => (
              <Chip key={x.value || 'any'} label={x.label} selected={value.stops === x.value} onPress={() => set('stops', x.value)} />
            ))}
          </Mini>
          <Mini label="Cabin">
            {CABINS.map((x) => (
              <Chip key={x.value} label={x.label} selected={value.cabin === x.value} onPress={() => set('cabin', value.cabin === x.value ? '' : x.value)} />
            ))}
          </Mini>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="small" themeColor="textSecondary">
              Airline or alliance
            </ThemedText>
            <TextInput
              value={value.airline}
              onChangeText={(v) => set('airline', v.slice(0, 60))}
              placeholder="e.g. United, Star Alliance"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Preferred airline or alliance"
              style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, width: 220 }]}
            />
          </View>
        </View>,
      )}
      {line(
        'Trip style',
        undefined,
        <View style={styles.cols}>
          <Mini label="Type">
            {TRIP_TYPES.map((t) => (
              <Chip key={t.value} label={t.label} selected={value.tripType === t.value} onPress={() => toggle('tripType', t.value)} />
            ))}
          </Mini>
          <Mini label={`Budget${value.budget ? ` · ${BUDGETS.find((b) => b.value === value.budget)?.hint}` : ''}`}>
            {BUDGETS.map((b) => (
              <Chip key={b.value} label={b.label} selected={value.budget === b.value} onPress={() => toggle('budget', b.value)} />
            ))}
          </Mini>
          <Mini label="Pace">
            {PACES.map((p) => (
              <Chip key={p.value} label={p.label} selected={value.pace === p.value} onPress={() => set('pace', p.value)} />
            ))}
          </Mini>
        </View>,
      )}
      {line(
        'What you love',
        wide ? 'From your profile' : undefined,
        <Row>
          {TRAVEL_STYLES.map((s) => (
            <Chip
              key={s}
              label={s}
              selected={styleOn(s)}
              onPress={() => set('styles', styleOn(s) ? value.styles.filter((x) => x !== s) : value.styles.length >= MAX_STYLES ? value.styles : [...value.styles, s])}
            />
          ))}
        </Row>,
        true,
      )}
    </View>
  );
}

/** A small labelled group of chips inside a line. */
function Mini({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Spacing.one, flexShrink: 1, maxWidth: '100%' }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <Row>{children}</Row>
    </View>
  );
}

const MAX_DESTINATIONS = 8;
const MAX_MUST_DO = 12;

/** What's been added, as removable pills. */
function Tags({ items, onRemove }: { items: string[]; onRemove: (t: string) => void }) {
  if (!items.length) return null;
  return (
    <Row>
      {items.map((t) => (
        <Chip key={t} label={`${t}  ✕`} selected onPress={() => onRemove(t)} />
      ))}
    </Row>
  );
}

/**
 * Must-dos: search places in our catalog (sights, restaurants, hotels people have added to trips), near the
 * first destination when there is one. Anything else can be added as typed ("See the northern lights").
 */
function MustDoField({ taken, near, onAdd, disabled }: { taken: string[]; near?: string; onAdd: (t: string) => void; disabled?: boolean }) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [hints, setHints] = useState<CatalogPlace[]>([]);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = query.trim();

  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    const t = setTimeout(() => {
      searchCatalog(q, { near, limit: 6 }).then((r) => {
        if (!live) return;
        const have = new Set(taken.map((x) => x.toLowerCase()));
        setHints(r.filter((p) => !have.has(p.name.toLowerCase())));
      });
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, near, taken]);

  const add = (t: string) => {
    if (!t.trim()) return;
    onAdd(t.trim());
    setQuery('');
    setHints([]);
  };
  const shown = focused && q.length >= 2 ? hints : [];

  return (
    <View style={{ gap: Spacing.one }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={() => add(q)}
        editable={!disabled}
        maxLength={100}
        placeholder={disabled ? 'That’s the most you can add' : 'Search a place, or type anything'}
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="done"
        onFocus={() => {
          if (blurTimer.current) clearTimeout(blurTimer.current);
          setFocused(true);
        }}
        onBlur={() => {
          blurTimer.current = setTimeout(() => setFocused(false), 200);
        }}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
        accessibilityLabel="Search must-do places"
      />
      {shown.length ? (
        <View style={[styles.list, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
          {shown.map((p) => (
            <Pressable
              key={p.placeKey}
              onPress={() => add(p.name)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${p.name}`}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                {p.name}
                {p.location ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {'  '}
                    {p.location}
                  </ThemedText>
                ) : null}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                + Add
              </ThemedText>
            </Pressable>
          ))}
        </View>
      ) : null}
      {focused && q.length > 1 && !hints.some((h) => h.name.toLowerCase() === q.toLowerCase()) ? (
        <Pressable onPress={() => add(q)} hitSlop={6} style={{ alignSelf: 'flex-start' }}>
          <ThemedText type="small" themeColor="textSecondary">
            Add “{q}”
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Stepper({
  label,
  value,
  min,
  max,
  zeroLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  zeroLabel?: string;
  onChange: (n: number) => void;
}) {
  const theme = useTheme();
  const btn = (text: string, next: number, disabled: boolean) => (
    <Pressable
      onPress={() => onChange(next)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${text === '−' ? 'Fewer' : 'More'} ${label.toLowerCase()}`}
      style={[styles.step, { borderColor: theme.backgroundSelected, opacity: disabled ? 0.35 : 1 }]}>
      <ThemedText style={{ color: Accent, fontSize: 18, lineHeight: 20 }}>{text}</ThemedText>
    </Pressable>
  );
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.stepper}>
        {btn('−', value - 1, value <= min)}
        <ThemedText style={{ minWidth: 30, textAlign: 'center' }} accessibilityLabel={`${label}: ${value || zeroLabel}`}>
          {value === 0 && zeroLabel ? zeroLabel : value}
        </ThemedText>
        {btn('+', value + 1, value >= max)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  panel: { borderWidth: 1, borderRadius: 14, paddingHorizontal: Spacing.three },
  line: { paddingVertical: Spacing.three, gap: Spacing.two },
  lineWide: { flexDirection: 'row', gap: Spacing.four },
  labelWide: { width: 150, paddingTop: 2, gap: 2 },
  cols: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.four, rowGap: Spacing.three, alignItems: 'flex-start' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: 10, fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, height: 40 },
  step: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
