import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { BadgeTile, MetalCounts, trackState } from "@/components/badge-ui";
import { BackLink } from "@/components/hero-top";
import { ThemedText } from "@/components/themed-text";
import { Chip, ErrorText, Grid, Screen } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import { useBadgeReport } from "@/hooks/use-badge-report";
import {
  BADGE_GROUPS,
  progressOf,
  type BadgeGroup,
  type BadgeTrack,
} from "@/lib/badges";
import { canSeeProfile } from "@/lib/profile";
import {
  friendStatus,
  selectCurrentUser,
  selectFriendships,
  useStore,
} from "@/lib/store";

type State = "complete" | "progress" | "new";
const STATES: { value: State; label: string }[] = [
  { value: "complete", label: "Complete" },
  { value: "progress", label: "In progress" },
  { value: "new", label: "Not started" },
];

/** Complete badges by finish then newest, in progress ones closest first, not started ones as listed. */
function sortTracks(list: BadgeTrack[]): BadgeTrack[] {
  const order = { complete: 0, progress: 1, new: 2 };
  return [...list].sort((a, b) => {
    const sa = trackState(a);
    const sb = trackState(b);
    if (sa !== sb) return order[sa] - order[sb];
    if (sa === "complete")
      return (
        b.top!.metal - a.top!.metal ||
        (b.top!.earnedOn ?? "").localeCompare(a.top!.earnedOn ?? "")
      );
    if (sa === "progress")
      return (
        (b.top?.level ?? 0) / b.badges.length +
        progressOf(b) / b.badges.length -
        ((a.top?.level ?? 0) / a.badges.length +
          progressOf(a) / a.badges.length)
      );
    return 0;
  });
}

/**
 * Every badge on one page as small tiles: completed ones first (full colour), then in progress (closest to
 * done first), then not started. Filter by state and by group.
 */
export default function AllBadgesScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useStore(selectCurrentUser);
  const friendships = useStore(selectFriendships);
  const { user, self, report, error } = useBadgeReport(id);
  const [state, setState] = useState<State | "all">("all");
  const [group, setGroup] = useState<BadgeGroup | "all">("all");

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
  const inGroup = report.tracks.filter(
    (t) => group === "all" || t.group === group,
  );
  const sorted = sortTracks(inGroup);
  const sections = STATES.filter(
    (s) => state === "all" || s.value === state,
  ).map((s) => ({
    ...s,
    tracks: sorted.filter((t) => trackState(t) === s.value),
  }));

  return (
    <Screen>
      <BackLink
        parent={{
          label: self ? "Your badges" : `${first}’s badges`,
          href: `/people/${id}/badges`,
        }}
        same={[`/people/${id}/badges`]}
      />
      <View style={styles.head}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <ThemedText type="subtitle" style={styles.title}>
            All badges
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {report.tracks.filter((t) => trackState(t) === "complete").length}{" "}
            complete · {report.badgesEarned} of {report.total} started or earned
            · {report.earned.length} levels
          </ThemedText>
        </View>
        <MetalCounts report={report} />
      </View>

      <View style={{ gap: Spacing.two }}>
        <View style={styles.filters}>
          <Chip
            label={`All ${inGroup.length}`}
            selected={state === "all"}
            onPress={() => setState("all")}
          />
          {STATES.map((s) => (
            <Chip
              key={s.value}
              label={`${s.label} ${inGroup.filter((t) => trackState(t) === s.value).length}`}
              selected={state === s.value}
              onPress={() => setState(s.value)}
            />
          ))}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupRow}
        >
          <Chip
            label="Every group"
            selected={group === "all"}
            onPress={() => setGroup("all")}
          />
          {BADGE_GROUPS.map((g) => (
            <Chip
              key={g.id}
              label={g.title}
              selected={group === g.id}
              onPress={() => setGroup(g.id)}
            />
          ))}
        </ScrollView>
      </View>

      {sections.map((s) =>
        s.tracks.length ? (
          <View key={s.value} style={styles.section}>
            <ThemedText
              type="smallBold"
              themeColor="textSecondary"
              style={styles.sectionTitle}
            >
              {s.label} · {s.tracks.length}
            </ThemedText>
            <Grid
              minWidth={150}
              max={6}
              min={2}
              gap={Spacing.two}
              rowGap={Spacing.two}
            >
              {s.tracks.map((t) => (
                <BadgeTile key={t.id} track={t} />
              ))}
            </Grid>
          </View>
        ) : null,
      )}
      {sections.every((s) => !s.tracks.length) ? (
        <ThemedText themeColor="textSecondary">Nothing here yet.</ThemedText>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.three,
  },
  title: { fontSize: 26, lineHeight: 32 },
  section: { gap: Spacing.two + 4, marginTop: Spacing.two },
  sectionTitle: { textTransform: "uppercase", letterSpacing: 1, fontSize: 12 },
  filters: { flexDirection: "row", gap: Spacing.two, flexWrap: "wrap" },
  groupRow: { flexDirection: "row", gap: Spacing.two },
});
