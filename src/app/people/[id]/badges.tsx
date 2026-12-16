import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  BadgeChip,
  BadgeTile,
  RankCard,
  TrackCard,
  trackState,
  sortByDone,
} from "@/components/badge-ui";
import { BackLink } from "@/components/hero-top";
import { SkinSheet } from "@/components/skin-picker";
import { ThemedText } from "@/components/themed-text";
import { Button, Chip, ErrorText, Grid, Screen } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useBadgeReport } from "@/hooks/use-badge-report";
import { BADGE_GROUPS, type BadgeTrack } from "@/lib/badges";
import { canSeeProfile, profilePath } from "@/lib/profile";
import {
  friendStatus,
  selectCurrentUser,
  selectFriendships,
  useStore,
} from "@/lib/store";

type Filter = "all" | "earned" | "progress" | "new";
/** Earned: every level done. In progress: started, with a level still to go. Not started: nothing yet. */
const matches = (t: BadgeTrack, f: Filter) =>
  f === "all" || (f === "earned" ? "complete" : f) === trackState(t);

/** Cards shown per section before "Show all". */
const PER_SECTION = 6;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "earned", label: "Earned" },
  { value: "progress", label: "In progress" },
  { value: "new", label: "Not started" },
];

/**
 * Every badge for a traveller, by group: a rank card on top (picture, rank, medal counts), each track's
 * level, what the next one needs, and tap for every level. The same trips as their profile count: all of
 * yours on your own, public ones for anyone else.
 */
export default function BadgesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const { user, self, report, error } = useBadgeReport(id);
  const [filter, setFilter] = useState<Filter>("all");
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [skins, setSkins] = useState(false);

  if (!user || !report)
    return <Screen>{error ? <ErrorText message={error} /> : null}</Screen>;
  const isFriend =
    friendStatus(friendships, me?.id ?? null, user.id) === "friends";
  if (!canSeeProfile(user, me?.id ?? null, isFriend)) {
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">
          {user.name.split(" ")[0]}&apos;s badges are private.
        </ThemedText>
      </Screen>
    );
  }

  const first = user.name.split(" ")[0];
  const recent = report.recent.filter((b) => b.earnedOn).slice(0, 6);

  return (
    <Screen>
      <BackLink
        parent={{
          label: self ? "Your profile" : `${first}’s profile`,
          href: self ? "/account" : `/people/${id}`,
        }}
        same={[profilePath(user), `/people/${id}`, "/account"]}
      />
      <View style={styles.head}>
        <Pressable
          onPress={() => router.push(self ? "/account" : `/people/${id}`)}
          style={{ flexShrink: 1 }}
        >
          <ThemedText type="subtitle" style={styles.title}>
            {self ? "Your badges" : `${first}’s badges`}
          </ThemedText>
        </Pressable>
        <Button
          label="View all badges"
          variant="secondary"
          size="sm"
          onPress={() => router.push(`/people/${id}/all-badges`)}
        />
      </View>

      <RankCard
        report={report}
        user={user}
        onChangeSkin={self ? () => setSkins(true) : undefined}
      />
      {self ? (
        <SkinSheet
          key={`${skins}`}
          open={skins}
          onClose={() => setSkins(false)}
          value={user.avatarUrl ?? ""}
          report={report}
        />
      ) : null}

      {recent.length ? (
        <View style={styles.section}>
          <ThemedText
            type="smallBold"
            themeColor="textSecondary"
            style={styles.sectionTitle}
          >
            Recently earned
          </ThemedText>
          <Grid
            minWidth={104}
            max={6}
            min={3}
            gap={Spacing.two}
            rowGap={Spacing.three}
          >
            {recent.map((b) => (
              <BadgeChip key={b.key} badge={b} />
            ))}
          </Grid>
        </View>
      ) : null}

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Chip
            key={f.value}
            label={`${f.label} ${report.tracks.filter((t) => matches(t, f.value)).length}`}
            selected={f.value === filter}
            onPress={() => setFilter(f.value)}
          />
        ))}
      </View>

      {filter === "earned" &&
      !report.tracks.some((t) => matches(t, "earned")) ? (
        <ThemedText themeColor="textSecondary">
          No badge has every level done yet. Keep going!
        </ThemedText>
      ) : null}

      {BADGE_GROUPS.map((g) => {
        // Done first, then the most complete, down to not started.
        const tracks = sortByDone(
          report.tracks.filter((t) => t.group === g.id && matches(t, filter)),
        );
        if (!tracks.length) return null;
        const all = report.tracks.filter((t) => t.group === g.id);
        const levels = all.flatMap((t) => t.badges);
        const done = all.filter((t) => !t.next).length;
        // Earned badges are centred tiles, the same size as the cards on the other tabs, all shown.
        const compact = filter === "earned";
        const showAll = compact || !!openGroups[g.id];
        const shown = showAll ? tracks : tracks.slice(0, PER_SECTION);
        return (
          <View key={g.id} style={styles.section}>
            <View style={styles.groupHead}>
              <ThemedText
                type="smallBold"
                themeColor="textSecondary"
                style={styles.sectionTitle}
              >
                {g.title}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {done} of {all.length} complete ·{" "}
                {levels.filter((b) => b.earned).length} of {levels.length}{" "}
                levels
              </ThemedText>
            </View>
            {compact ? (
              <Grid
                minWidth={300}
                max={3}
                gap={Spacing.three}
                rowGap={Spacing.three}
              >
                {shown.map((t) => (
                  <BadgeTile key={t.id} track={t} large />
                ))}
              </Grid>
            ) : (
              <Grid
                minWidth={300}
                max={3}
                gap={Spacing.three}
                rowGap={Spacing.three}
              >
                {shown.map((t) => (
                  <TrackCard key={t.id} track={t} />
                ))}
              </Grid>
            )}
            {!compact && tracks.length > PER_SECTION ? (
              <Pressable
                onPress={() =>
                  setOpenGroups((o) => ({ ...o, [g.id]: !showAll }))
                }
                hitSlop={6}
                accessibilityRole="button"
                style={{ alignSelf: "flex-start" }}
              >
                <ThemedText type="small" style={{ color: Accent }}>
                  {showAll ? "Show fewer" : `Show all ${tracks.length}`}
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        );
      })}

      <ThemedText
        type="small"
        themeColor="textSecondary"
        style={styles.footnote}
      >
        {[
          "Travel badges come from trips that have ended, plus countries added to the profile; Community badges from public trips, lists, followers and plans added to friends’ trips. Things you’ve done are spotted from the names of your plans. Road and rail distances are about: the straight line between stops plus a fifth. Tap a card to see every level. Earned means every level done. Points: bronze levels are worth 1, silver 2, gold 3, platinum 5, diamond 8. Points lift your traveller level, from 1 to 50 across ten ranks.",
          self
            ? "Others see badges from your public trips only. Earn badges and ranks to unlock more travellers to wear as your picture."
            : "",
        ]
          .filter(Boolean)
          .join(" ")}
      </ThemedText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  title: { fontSize: 26, lineHeight: 32 },
  section: { gap: Spacing.two + 4, marginTop: Spacing.two },
  sectionTitle: { textTransform: "uppercase", letterSpacing: 1, fontSize: 12 },
  groupHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  filters: {
    flexDirection: "row",
    gap: Spacing.two,
    flexWrap: "wrap",
    marginTop: Spacing.two,
  },
  footnote: { fontSize: 12, lineHeight: 17, marginTop: Spacing.two },
});
