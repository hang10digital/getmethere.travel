import { Image } from "expo-image";
import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button, ErrorText, Segmented } from "@/components/ui";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { updateProfile } from "@/lib/api";
import {
  LOOKS,
  parseSkin,
  SKIN_TONES,
  SKINS,
  skinUnlocked,
  skinVariantId,
  skinVariantSource,
  unlockNeeds,
  type Look,
  type Skin,
} from "@/lib/avatars";
import type { BadgeReport } from "@/lib/badges";
import { usePopupEdge } from "@/hooks/use-popup-edge";

/**
 * Every traveller skin: the ones you've unlocked to pick from, the rest greyed with a lock and the badge or
 * rank that unlocks them, so there's always a next one to go for. A look switch and skin tone swatches above
 * the grid redraw every traveller in that look and tone (each skin's looks and tones unlock together).
 */
export function SkinGrid({
  value,
  report,
  onPick,
  size: wanted = 72,
}: {
  value: string;
  report: BadgeReport | undefined;
  onPick: (id: string) => void;
  size?: number;
}) {
  const theme = useTheme();
  // Phones: smaller pictures so three fit a row (47 travellers two to a row is a long scroll).
  const narrow = useWindowDimensions().width < 440;
  const size = narrow ? Math.min(wanted, 56) : wanted;
  const { onLayout, cellWidth } = usePickerColumns(narrow ? 104 : 110);
  const worn = parseSkin(value);
  const wornVariant = worn && value !== worn.skin.id;
  // "as" and 0 mean each traveller as first drawn.
  const [look, setLook] = useState<Look | "as">(wornVariant ? worn.look : "as");
  const [tone, setTone] = useState(wornVariant ? worn.tone : 0);
  const open = SKINS.filter((s) => skinUnlocked(s, report));
  const locked = SKINS.filter((s) => !skinUnlocked(s, report));
  const variantOf = (s: Skin) => {
    const l = look === "as" ? s.look : look;
    const t = tone || s.tone;
    return { id: skinVariantId(s, l, t), source: skinVariantSource(s, l, t) };
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.controls}>
        <Segmented
          small
          accessibilityLabel="Look"
          options={[{ value: "as" as const, label: "As drawn" }, ...LOOKS]}
          value={look}
          onChange={setLook}
        />
        <View
          style={styles.tones}
          accessibilityRole="radiogroup"
          accessibilityLabel="Skin tone"
        >
          {SKIN_TONES.map((c, i) => {
            const on = tone === i + 1;
            return (
              <Pressable
                key={c}
                onPress={() => setTone(on ? 0 : i + 1)}
                hitSlop={4}
                accessibilityRole="radio"
                accessibilityLabel={`Skin tone ${i + 1} of ${SKIN_TONES.length}`}
                accessibilityState={{ checked: on }}
                style={[
                  styles.swatchRing,
                  { borderColor: on ? Accent : "transparent" },
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: c }]} />
              </Pressable>
            );
          })}
        </View>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {open.length} of {SKINS.length} unlocked, each in {LOOKS.length} looks
        and {SKIN_TONES.length} skin tones. Earn badges and ranks to unlock the
        rest.
      </ThemedText>
      <View style={styles.grid} onLayout={onLayout}>
        {[...open, ...locked].map((s) => {
          const v = variantOf(s);
          const on = v.id === value;
          const free = skinUnlocked(s, report);
          return (
            <Pressable
              key={s.id}
              onPress={free ? () => onPick(v.id) : undefined}
              disabled={!free}
              accessibilityRole="button"
              accessibilityLabel={
                free
                  ? s.label
                  : `${s.label}, locked. ${unlockNeeds(s.unlock, report)}`
              }
              accessibilityState={{ selected: on, disabled: !free }}
              style={[styles.cell, { width: cellWidth }]}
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
                  source={v.source}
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
                {!free ? <LockDot /> : null}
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
                numberOfLines={1}
              >
                {free
                  ? on
                    ? "Wearing"
                    : s.unlock
                      ? "Unlocked"
                      : "Free"
                  : unlockNeeds(s.unlock, report)}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Columns for a picture picker grid: as many as fit while each cell stays at least `min` wide, so the
 * unlock line under a picture ("Earn Chasing waterfalls") always fits on one line.
 */
export function usePickerColumns(min: number) {
  const [width, setWidth] = useState(0);
  const gap = Spacing.two;
  const cols = width ? Math.max(1, Math.floor((width + gap) / (min + gap))) : 0;
  return {
    onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width),
    cellWidth: cols ? Math.floor((width - gap * (cols - 1)) / cols) : min,
  };
}

/** The small lock in the corner of a locked picture. */
export function LockDot() {
  const theme = useTheme();
  return (
    <View style={[styles.lock, { backgroundColor: theme.background }]}>
      <ThemedText style={{ fontSize: 12, lineHeight: 16 }}>🔒</ThemedText>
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
  const edge = usePopupEdge();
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
          style={[styles.sheet, { backgroundColor: theme.background }, edge]}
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
  controls: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: Spacing.three,
  },
  tones: { flexDirection: "row", alignItems: "center", gap: 4 },
  swatchRing: { borderWidth: 2, borderRadius: 16, padding: 2 },
  swatch: { width: 22, height: 22, borderRadius: 11 },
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
  need: { fontSize: 10, lineHeight: 13, textAlign: "center" },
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
