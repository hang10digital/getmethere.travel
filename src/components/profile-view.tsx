import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag } from '@/lib/countries';
import { travelStats } from '@/lib/profile';
import type { Trip, User } from '@/lib/types';

import { Avatar } from './avatar';
import { ThemedText } from './themed-text';
import { TripCard, TripGrid } from './trip-card';

/**
 * A traveller's profile: photo, home base, travel style, dream destinations, countries visited and
 * their public trips. `own` shows prompts to fill in empty sections instead of hiding them.
 */
export function ProfileView({ user, trips, own, actions }: { user: User; trips: Trip[]; own?: boolean; actions?: ReactNode }) {
  const { countries, continents } = travelStats(user);
  const styles_ = user.travelStyles ?? [];
  const dreams = user.dreamDestinations ?? [];
  const visited = (user.countriesVisited ?? []).map(countryByCode).filter((c) => !!c);
  const home = [user.homeCity, user.homeAirport ? `flies from ${user.homeAirport}` : ''].filter(Boolean).join(' · ');

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Avatar user={user} size={104} />
        <View style={styles.headerText}>
          <ThemedText type="subtitle" style={styles.name}>
            {user.name}
          </ThemedText>
          {home ? (
            <ThemedText type="small" themeColor="textSecondary">
              {home}
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary">
            <Stat n={countries} label={countries === 1 ? 'country' : 'countries'} /> ·{' '}
            <Stat n={continents} label={continents === 1 ? 'continent' : 'continents'} /> ·{' '}
            <Stat n={trips.length} label={trips.length === 1 ? 'public trip' : 'public trips'} />
          </ThemedText>
          {actions ? <View style={styles.actions}>{actions}</View> : null}
        </View>
      </View>

      {user.bio ? <ThemedText style={styles.bio}>{user.bio}</ThemedText> : own ? <Prompt text="Add a short bio" /> : null}

      {(styles_.length > 0 || own) && (
        <Section title="Travel style">
          {styles_.length ? (
            <View style={styles.wrap}>
              {styles_.map((s) => (
                <Pill key={s} label={s} />
              ))}
            </View>
          ) : (
            <Prompt text="Pick your travel style" />
          )}
        </Section>
      )}

      {(dreams.length > 0 || own) && (
        <Section title="Dream destinations">
          {dreams.length ? (
            <View style={styles.wrap}>
              {dreams.map((d) => (
                <Pill key={d} label={d} />
              ))}
            </View>
          ) : (
            <Prompt text="Add places you dream of going" />
          )}
        </Section>
      )}

      {(visited.length > 0 || own) && (
        <Section title={visited.length ? `Been to ${visited.length}` : 'Countries visited'}>
          {visited.length ? (
            <View style={styles.wrap}>
              {visited.map((c) => (
                <Pill key={c!.code} label={`${flag(c!.code)} ${c!.name}`} />
              ))}
            </View>
          ) : (
            <Prompt text="Add the countries you've been to" />
          )}
        </Section>
      )}

      {trips.length > 0 ? (
        <Section title={own ? 'Your public trips' : 'Trips'}>
          <TripGrid>
            {trips.map((t) => (
              <TripCard key={t.id} trip={t} note={`${t.likes} likes · ${t.copies} copies`} />
            ))}
          </TripGrid>
        </Section>
      ) : own ? (
        <Section title="Your public trips">
          <ThemedText type="small" themeColor="textSecondary">
            Trips you make public show up here for other travellers.
          </ThemedText>
        </Section>
      ) : null}
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <ThemedText type="smallBold">
      {n} <ThemedText type="small" themeColor="textSecondary">{label}</ThemedText>
    </ThemedText>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

function Pill({ label }: { label: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="small">{label}</ThemedText>
    </View>
  );
}

/** A quiet link to the profile editor, shown in place of an empty section on your own profile. */
function Prompt({ text }: { text: string }) {
  return (
    <Link href="/profile/edit" asChild>
      <Pressable hitSlop={6} style={{ alignSelf: 'flex-start' }}>
        <ThemedText type="small" style={{ color: Accent }}>
          + {text}
        </ThemedText>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  page: { gap: Spacing.five },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, flexWrap: 'wrap' },
  headerText: { flex: 1, minWidth: 200, gap: Spacing.one },
  name: { lineHeight: 38 },
  actions: { flexDirection: 'row', gap: Spacing.four, marginTop: Spacing.one },
  bio: { maxWidth: 560 },
  section: { gap: Spacing.two + 4 },
  sectionTitle: { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  pill: { paddingVertical: Spacing.one + 2, paddingHorizontal: Spacing.three, borderRadius: 999 },
});
