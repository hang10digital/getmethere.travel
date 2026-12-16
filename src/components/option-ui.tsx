import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { Accent, AccentTint, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { shortName } from "@/lib/profile";
import type { ItineraryItem, User } from "@/lib/types";

import { Avatar } from "./avatar";
import { ItemIcon } from "./item-icon";
import { LineIcon } from "./line-icon";
import { ThemedText } from "./themed-text";

/**
 * A set of options: two or three alternatives for the same slot, framed together so it's clear only one
 * will happen. On a planner's client trip the client picks from their link; on a group trip everyone votes
 * 👍/👎 on each and a trip planner picks. `title` replaces the "2 options · pick one" heading.
 */
export function OptionsBox({
  count,
  title,
  note,
  children,
}: {
  count: number;
  title?: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <View style={[styles.box, { borderColor: Accent + "88" }]}>
      <View style={styles.head}>
        <LineIcon name="sliders" color={Accent} size={14} />
        <ThemedText type="small" style={{ color: Accent, fontWeight: "700" }}>
          {title ?? `${count} options · pick one`}
        </ThemedText>
        {note ? (
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ flexShrink: 1 }}
          >
            {note}
          </ThemedText>
        ) : null}
      </View>
      <View style={{ gap: Spacing.three }}>{children}</View>
    </View>
  );
}

/**
 * The bottom row of each option in a group poll: one Vote chip (you get one vote per poll; voting for
 * another option moves it), who voted for it, and a planner's quiet "Pick this one".
 */
export function OptionFooter({
  title,
  voters,
  mine,
  onVote,
  onPick,
}: {
  title: string;
  /** Who voted for this option. Undefined when votes aren't shown (a trip with one person on it). */
  voters?: User[];
  mine?: boolean;
  onVote?: () => void;
  onPick?: () => void;
}) {
  const theme = useTheme();
  if (!voters && !onPick) return null;
  const n = voters?.length ?? 0;
  return (
    <View style={[styles.footer, { borderTopColor: theme.backgroundSelected }]}>
      {voters && onVote ? (
        <Pressable
          onPress={onVote}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityState={{ selected: !!mine }}
          accessibilityLabel={
            mine ? `Take back your vote for ${title}` : `Vote for ${title}`
          }
          style={({ pressed }) => [
            styles.vote,
            {
              borderColor: mine ? Accent : theme.backgroundSelected,
              backgroundColor: mine ? AccentTint : "transparent",
            },
            pressed && { backgroundColor: theme.backgroundElement },
          ]}
        >
          <LineIcon
            name="check"
            color={mine ? Accent : theme.textSecondary}
            size={13}
          />
          <ThemedText
            type="small"
            style={{
              fontWeight: "700",
              color: mine ? Accent : theme.textSecondary,
            }}
          >
            {mine ? "Your vote" : "Vote"}
          </ThemedText>
        </Pressable>
      ) : null}
      {voters ? (
        <View style={styles.voters}>
          {voters.slice(0, 4).map((u) => (
            <Avatar key={u.id} user={u} size={18} />
          ))}
          <ThemedText
            type="small"
            themeColor="textSecondary"
            numberOfLines={1}
            style={{ flexShrink: 1 }}
          >
            {n
              ? `${n} ${n === 1 ? "vote" : "votes"} · ${voters.map(shortName).join(", ")}`
              : "No votes yet"}
          </ThemedText>
        </View>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      {onPick ? (
        <Pressable
          onPress={onPick}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Pick ${title}`}
        >
          <ThemedText type="small" style={{ color: Accent, fontWeight: "700" }}>
            Pick this one
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * A group poll as one itinerary row, the size of a plan: "Lunch in Mammoth · 4 options", the options'
 * icons and names, where the vote stands. Tap it to open the options (vote, pick, open each one); planners
 * can rename it there. Four lunch spots take one slot, and any mix works (lunch, a hike or a museum).
 */
export function PollCard({
  name,
  options,
  votes,
  leader,
  needsVote,
  defaultOpen = false,
  note,
  onRename,
  friends,
  onAskFriends,
  children,
}: {
  name: string;
  /** Votes from friends outside the trip on the shared poll ("Friends: Fado night 7 · Cruise 3"). */
  friends?: string;
  /** Turns this poll into a "Help us pick" story card with a vote link. */
  onAskFriends?: () => void;
  options: ItineraryItem[];
  /** Votes so far, all options together; undefined when votes aren't shown. */
  votes?: number;
  leader?: ItineraryItem;
  needsVote?: boolean;
  defaultOpen?: boolean;
  note?: string;
  onRename?: (name: string) => void;
  children: ReactNode;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const [draft, setDraft] = useState<string | null>(null);
  const status = needsVote
    ? "Needs your vote"
    : leader
      ? `${leader.title} is ahead`
      : votes
        ? "Tied so far"
        : votes === 0
          ? "No votes yet"
          : "Pick one";
  const save = () => {
    const v = draft?.trim();
    setDraft(null);
    if (v && v !== name) onRename?.(v);
  };
  return (
    <View
      style={[
        styles.poll,
        {
          borderColor: open ? Accent : Accent + "88",
          backgroundColor: theme.background,
        },
      ]}
    >
      <View style={styles.pollMain}>
        <Pressable
          onPress={() => setOpen(!open)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${name}, ${options.length} options, ${open ? "hide" : "show"} them`}
          style={[styles.pollMain, { flex: 1 }]}
        >
          <View style={[styles.pollIcon, { backgroundColor: AccentTint }]}>
            <LineIcon name="sliders" color={Accent} size={18} />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <ThemedText type="small" style={styles.pollLabel}>
              {`Poll · ${options.length} options${votes ? ` · ${votes} ${votes === 1 ? "vote" : "votes"}` : ""}`}
            </ThemedText>
            {draft !== null ? (
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onBlur={save}
                onSubmitEditing={save}
                autoFocus
                maxLength={60}
                accessibilityLabel="Poll name"
                style={[
                  styles.pollInput,
                  { color: theme.text, borderColor: theme.backgroundSelected },
                ]}
              />
            ) : (
              <ThemedText
                type="smallBold"
                style={{ fontSize: 17, lineHeight: 22 }}
                numberOfLines={1}
              >
                {name}
              </ThemedText>
            )}
            <View style={styles.pollOptions}>
              {options.slice(0, 4).map((o) => (
                <ItemIcon key={o.id} item={o} size={13} />
              ))}
              <ThemedText
                type="small"
                themeColor="textSecondary"
                numberOfLines={1}
                style={{ flexShrink: 1 }}
              >
                {options.map((o) => o.title).join(" · ")}
              </ThemedText>
            </View>
            <ThemedText
              type="small"
              style={{
                color: needsVote ? "#B7791F" : theme.textSecondary,
                fontWeight: needsVote ? "700" : "400",
              }}
              numberOfLines={1}
            >
              {status}
            </ThemedText>
            {friends ? (
              <ThemedText type="small" style={{ color: Accent }} numberOfLines={1}>
                {friends}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        <View style={{ alignItems: "flex-end", gap: Spacing.two }}>
          <Pressable
            onPress={() => setOpen(!open)}
            hitSlop={8}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            <ThemedText type="small" themeColor="textSecondary">
              {open ? "▴" : "▾"}
            </ThemedText>
          </Pressable>
          {open && onRename && draft === null ? (
            <Pressable
              onPress={() => setDraft(name)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Rename ${name}`}
            >
              <LineIcon name="pencil" color={theme.textSecondary} size={14} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {open ? (
        <View style={{ gap: Spacing.two }}>
          {note ? (
            <ThemedText type="small" themeColor="textSecondary">
              {note}
            </ThemedText>
          ) : null}
          {children}
          {onAskFriends ? (
            <Pressable
              onPress={onAskFriends}
              hitSlop={8}
              accessibilityRole="button"
              style={styles.askFriends}
            >
              <LineIcon name="share" color={Accent} size={14} />
              <ThemedText type="small" style={{ color: Accent, fontWeight: "600" }}>
                Can’t decide? Ask your friends on social
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  askFriends: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    alignSelf: "flex-start",
    paddingVertical: Spacing.one,
  },
  poll: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: Spacing.three,
  },
  pollMain: {
    flexDirection: "row",
    gap: Spacing.three,
    alignItems: "flex-start",
  },
  pollIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  pollLabel: {
    color: Accent,
    fontWeight: "700",
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  pollOptions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
  pollInput: {
    fontSize: 17,
    fontWeight: "700",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
  },
  box: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderRadius: 16,
    padding: Spacing.two,
    gap: Spacing.two,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    flexWrap: "wrap",
    paddingHorizontal: Spacing.one,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  vote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
  },
  voters: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minWidth: 0,
  },
});
