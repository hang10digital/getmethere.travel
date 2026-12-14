import { Image } from "expo-image";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button, ErrorText } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { updateProfile } from "@/lib/api";
import { SKINS, skinUnlocked, type Skin } from "@/lib/avatars";
import type { BadgeReport } from "@/lib/badges";

/** What it takes to unlock a skin, naming the actual badge level ("Earn Frequent flyer"). */
function needs(s: Skin, report: BadgeReport | undefined): string {
  const u = s.unlock;
  if (!u) return "Free";
  if ("rank" in u || !report) return u.label;
  const t = report.tracks.find((x) => x.id === u.track);
  const b = t?.badges[Math.min(u.level, t.badges.length) - 1];
  return b ? `Earn ${b.name}` : u.label;
}

/**
 * Every traveller skin: the ones you've unlocked to pick from, the rest greyed with a lock and the badge or
 * rank that unlocks them, so there's always a next one to go for.
 */
export function SkinGrid({
  value,
  report,
  onPick,
  size = 72,
}: {
  value: string;
  report: BadgeReport | undefined;
  onPick: (id: string) => void;
  size?: number;
}) {
  const theme = useTheme();
  const open = SKINS.filter((s) => skinUnlocked(s, report));
  const locked = SKINS.filter((s) => !skinUnlocked(s, report));
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        {open.length} of {SKINS.length} unlocked. Earn badges and ranks to
        unlock the rest.
      </ThemedText>
      <View style={styles.grid}>
        {[...open, ...locked].map((s) => {
          const on = s.id === value;
          const free = skinUnlocked(s, report);
          return (
            <Pressable
              key={s.id}
              onPress={free ? () => onPick(s.id) : undefined}
              disabled={!free}
              accessibilityRole="button"
              accessibilityLabel={
                free ? s.label : `${s.label}, locked. ${needs(s, report)}`
              }
              accessibilityState={{ selected: on, disabled: !free }}
              style={[styles.cell, { width: size + 34 }]}
            >
              <View
                style={[
                  styles.ring,
                  {
                    borderColor: on ? Accent : "transparent",
                    borderRadius: size,
                  },
                ]}
              >
                <Image
                  source={s.source}
                  style={[
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: theme.backgroundSelected,
                    },
                    free ? null : styles.lockedImg,
                  ]}
                  contentFit="cover"
                />
                {!free ? (
                  <View
                    style={[styles.lock, { backgroundColor: theme.background }]}
                  >
                    <ThemedText style={{ fontSize: 12, lineHeight: 16 }}>
                      🔒
                    </ThemedText>
                  </View>
                ) : null}
              </View>
              <ThemedText
                type="smallBold"
                style={styles.label}
                numberOfLines={1}
              >
                {s.label}
              </ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={styles.need}
                numberOfLines={2}
              >
                {free
                  ? on
                    ? "Wearing"
                    : s.unlock
                      ? "Unlocked"
                      : "Free"
                  : needs(s, report)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** A sheet to change your traveller skin; saves to your profile picture right away. */
export function SkinSheet({
  open,
  onClose,
  value,
  report,
}: {
  open: boolean;
  onClose: () => void;
  value: string;
  report: BadgeReport | undefined;
}) {
  const theme = useTheme();
  const [picked, setPicked] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ avatarUrl: picked });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      >
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.background }]}
          onPress={() => {}}
        >
          <View style={styles.head}>
            <ThemedText
              type="subtitle"
              style={{ fontSize: 20, lineHeight: 26, flex: 1 }}
            >
              Pick your traveller
            </ThemedText>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <ThemedText
                style={{ fontSize: 22, lineHeight: 24 }}
                themeColor="textSecondary"
              >
                ×
              </ThemedText>
            </Pressable>
          </View>
          <ScrollView style={{ maxHeight: 520 }}>
            <SkinGrid value={picked} report={report} onPick={setPicked} />
          </ScrollView>
          <ErrorText message={error} />
          <View style={styles.actions}>
            <Button label="Cancel" variant="tertiary" onPress={onClose} />
            <Button
              label={saving ? "Saving…" : "Wear this traveller"}
              onPress={save}
              disabled={saving || !picked || picked === value}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  cell: { alignItems: "center", gap: 2 },
  ring: { borderWidth: 3, padding: 2 },
  lockedImg: { opacity: 0.35 },
  lock: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 12, lineHeight: 16, textAlign: "center", marginTop: 2 },
  need: { fontSize: 11, lineHeight: 14, textAlign: "center" },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.four,
  },
  sheet: {
    width: "100%",
    maxWidth: 620,
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  head: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.two,
  },
});
