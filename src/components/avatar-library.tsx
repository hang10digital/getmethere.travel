import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Segmented } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { LockDot, SkinGrid, usePickerColumns } from "@/components/skin-picker";
import {
  ILLUSTRATIONS,
  isSkin,
  LOCKED_ILLUSTRATIONS,
  TRAVEL_PHOTOS,
  unlockMet,
  unlockNeeds,
  type Unlock,
} from "@/lib/avatars";
import type { BadgeReport } from "@/lib/badges";

type LibraryItem = { id: string; label: string; source?: number };

/**
 * A grid of the built-in profile pictures: traveller skins (unlocked with badges), our travel illustrations
 * and a set of destination photos.
 */
export function AvatarLibrary({
  value,
  onPick,
  report,
  bare,
}: {
  value: string;
  onPick: (id: string) => void;
  report?: BadgeReport;
  /** Already inside a card: no box of its own. */
  bare?: boolean;
}) {
  const theme = useTheme();
  const { onLayout, cellWidth } = usePickerColumns(110);
  const [tab, setTab] = useState<"skins" | "art" | "photos">(
    TRAVEL_PHOTOS.some((p) => p.id === value)
      ? "photos"
      : value && !isSkin(value)
        ? "art"
        : "skins",
  );
  // Earned illustrations come after the free ones: unlocked first, then the ones still to earn.
  const list: (LibraryItem & { unlock?: Unlock })[] =
    tab === "art"
      ? [
          ...ILLUSTRATIONS,
          ...LOCKED_ILLUSTRATIONS.filter((a) => unlockMet(a.unlock, report)),
          ...LOCKED_ILLUSTRATIONS.filter((a) => !unlockMet(a.unlock, report)),
        ]
      : TRAVEL_PHOTOS;
  return (
    <View style={bare ? styles.bare : [styles.panel, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.tabs}>
        <Segmented
          options={[
            { value: "skins", label: "Travellers" },
            { value: "art", label: "Illustrations" },
            { value: "photos", label: "Travel photos" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === "skins" ? (
        <SkinGrid value={value} report={report} onPick={onPick} size={64} />
      ) : null}
      {tab === "skins" ? null : (
        <View style={styles.grid} onLayout={onLayout}>
          {list.map((a) => {
            const on = a.id === value;
            const free = !a.unlock || unlockMet(a.unlock, report);
            return (
              <Pressable
                key={a.id}
                onPress={free ? () => onPick(a.id) : undefined}
                disabled={!free}
                accessibilityRole="button"
                accessibilityLabel={
                  free
                    ? a.label
                    : `${a.label}, locked. ${unlockNeeds(a.unlock!, report)}`
                }
                accessibilityState={{ selected: on, disabled: !free }}
                style={[styles.cell, { width: cellWidth }]}
              >
                <View
                  style={[
                    styles.ring,
                    { borderColor: on ? Accent : "transparent" },
                  ]}
                >
                  <Image
                    source={a.source ?? { uri: a.id }}
                    style={[
                      styles.thumb,
                      { backgroundColor: theme.backgroundSelected },
                      free ? null : { opacity: 0.35 },
                    ]}
                    contentFit="cover"
                    transition={150}
                  />
                  {free ? null : <LockDot />}
                </View>
                <ThemedText
                  type="small"
                  themeColor={on ? undefined : "textSecondary"}
                  numberOfLines={1}
                  style={styles.label}
                >
                  {a.label}
                </ThemedText>
                {a.unlock ? (
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    numberOfLines={1}
                    style={styles.need}
                  >
                    {free ? "Unlocked" : unlockNeeds(a.unlock, report)}
                  </ThemedText>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}
      {tab === "photos" ? (
        <ThemedText type="small" themeColor="textSecondary">
          Photos from Unsplash.
        </ThemedText>
      ) : null}
    </View>
  );
}

const SIZE = 64;
const styles = StyleSheet.create({
  panel: {
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  bare: { gap: Spacing.three },
  tabs: { flexDirection: "row", gap: Spacing.two },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  cell: { alignItems: "center", gap: 4 },
  ring: { borderWidth: 3, borderRadius: SIZE, padding: 2 },
  thumb: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
  label: { fontSize: 11, textAlign: "center" },
  need: { fontSize: 10, lineHeight: 13, textAlign: "center" },
});
