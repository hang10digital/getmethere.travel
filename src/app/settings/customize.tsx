import { Image } from 'expo-image';
import { Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { AvatarLibrary } from '@/components/avatar-library';
import { BadgeMedal, metalColor } from '@/components/badge-ui';
import { SettingsCard, SettingsShell } from '@/components/settings-shell';
import { LockDot, usePickerColumns } from '@/components/skin-picker';
import { ThemedText } from '@/components/themed-text';
import { Chip, ErrorText } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useBadgeReport } from '@/hooks/use-badge-report';
import { useTheme } from '@/hooks/use-theme';
import { updateProfile } from '@/lib/api';
import { unlockNeeds } from '@/lib/avatars';
import type { BadgeReport } from '@/lib/badges';
import { COVERS, MAP_COLORS, PIN_STYLES, RINGS, shownTitle, titleChoices, unlocked, type ProfileStyle } from '@/lib/profile-style';
import { selectAuthReady, selectCurrentUser, useStore } from '@/lib/store';
import type { User } from '@/lib/types';

/**
 * Settings → Customize profile: the fun extras you unlock with badges and ranks (picture, ring, title,
 * pinned badges, map pins), kept off Edit profile so the important details stay easy to find. Every pick
 * saves straight away.
 */
export default function CustomizeScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;
  return (
    <SettingsShell tab="profile" intro="Show off what you've earned. Picks save straight away.">
      <Customize user={user} />
    </SettingsShell>
  );
}

function Customize({ user }: { user: User }) {
  const report = useBadgeReport(user.id).report;
  const [error, setError] = useState<string | null>(null);
  const style = user.profileStyle ?? {};
  const save = (patch: Partial<ProfileStyle> | { avatarUrl: string }) => {
    setError(null);
    const p = 'avatarUrl' in patch ? patch : { profileStyle: { ...style, ...patch } };
    updateProfile(p).catch((e: Error) => setError(e.message));
  };
  const title = shownTitle(style, report);
  return (
    <View style={{ maxWidth: 760, gap: Spacing.four }}>
      <Preview user={user} titleName={title?.name} titleColor={title ? metalColor(title.metal) : undefined} />
      <ErrorText message={error} />

      <SettingsCard title="Picture ring" hint="A ring around your picture wherever it shows: your profile, trips, chat.">
        <Picks
          items={[
            { id: '', label: 'No ring', need: 'Free', open: true },
            ...RINGS.map((r) => ({
              id: r.id,
              label: r.label,
              need: unlockNeeds(r.unlock, report),
              open: unlocked(r.unlock, report),
            })),
          ]}
          value={style.ring ?? ''}
          onPick={(id) => save({ ring: id || undefined })}
          art={(id) => <Avatar user={user} size={56} ring={RINGS.find((r) => r.id === id) ?? null} />}
        />
      </SettingsCard>

      <SettingsCard title="Cover art" hint="An illustrated banner for the top of your profile, in place of your cover photo.">
        <Picks
          min={170}
          items={[
            { id: '', label: 'Your photos', need: 'Free', open: true },
            ...COVERS.map((c) => ({
              id: c.id,
              label: c.label,
              need: unlockNeeds(c.unlock, report),
              open: unlocked(c.unlock, report),
            })),
          ]}
          value={style.cover ?? ''}
          onPick={(id) => save({ cover: id || undefined })}
          art={(id) => <CoverThumb id={id} />}
        />
      </SettingsCard>

      <SettingsCard title="Trip stickers" hint="A stamp on each past trip for the badges you earned on it, on your profile.">
        <StickerSample on={!!style.stickers} />
        <View style={styles.chips}>
          <Chip label="Off" selected={!style.stickers} onPress={() => save({ stickers: undefined })} />
          <Chip label="Show stickers" selected={!!style.stickers} onPress={() => save({ stickers: true })} />
        </View>
      </SettingsCard>

      <SettingsCard title="Title" hint="One badge you've finished (every level earned), shown under your name.">
        <Titles report={report} value={style.title} onPick={(key) => save({ title: key })} />
      </SettingsCard>

      <SettingsCard title="Badge showcase" hint="Pin up to three finished badges to the front of your profile's badge row.">
        <Showcase report={report} value={style.showcase ?? []} onChange={(ids) => save({ showcase: ids })} />
      </SettingsCard>

      <SettingsCard title="Map colour" hint="The colour of the countries you've been to on your profile map. A new one opens with every rank.">
        <Picks
          items={MAP_COLORS.map((m) => ({
            id: m.id,
            label: m.label,
            need: m.unlock ? unlockNeeds(m.unlock, report) : 'Free',
            open: unlocked(m.unlock, report),
          }))}
          value={style.mapColor ?? 'green'}
          onPick={(id) => save({ mapColor: id === 'green' ? undefined : id })}
          art={(id) => <MapColorPreview color={MAP_COLORS.find((m) => m.id === id)?.color ?? Accent} />}
        />
      </SettingsCard>

      <SettingsCard title="Map pins" hint="How the cities you've been to look on your profile map.">
        <Picks
          items={PIN_STYLES.map((p) => ({
            id: p.id,
            label: p.label,
            need: p.unlock ? unlockNeeds(p.unlock, report) : 'Free',
            open: unlocked(p.unlock, report),
          }))}
          value={style.pins ?? 'dot'}
          onPick={(id) => save({ pins: id })}
          art={(id) => <PinPreview id={id} />}
        />
      </SettingsCard>

      <SettingsCard title="Picture" hint="Travellers and illustrations. Locked ones unlock with badges and ranks.">
        <AvatarLibrary bare value={user.avatarUrl ?? ''} onPick={(id) => save({ avatarUrl: id })} report={report} />
      </SettingsCard>

      <SettingsCard title="Coming next" hint="Colour themes for the whole app, earned with ranks.">
        <View />
      </SettingsCard>
    </View>
  );
}

/** How you look to others with your picks: picture, ring and title. */
function Preview({ user, titleName, titleColor }: { user: User; titleName?: string; titleColor?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.preview, { borderColor: theme.backgroundSelected }]}>
      <Avatar user={user} size={72} />
      <View style={{ flexShrink: 1 }}>
        <ThemedText type="smallBold" style={{ fontSize: 18 }}>
          {user.name}
        </ThemedText>
        {titleName ? (
          <ThemedText type="smallBold" style={{ color: titleColor }}>
            {titleName}
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            No title yet
          </ThemedText>
        )}
      </View>
    </View>
  );
}

type Pick = { id: string; label: string; need: string; open: boolean };

/** A grid of pickable things with a picture, a name and one line on how to unlock it. */
function Picks({
  items,
  value,
  onPick,
  art,
  min = 110,
}: {
  items: Pick[];
  value: string;
  onPick: (id: string) => void;
  art: (id: string) => ReactNode;
  min?: number;
}) {
  const { onLayout, cellWidth } = usePickerColumns(min);
  // Unlocked first, then locked; the "none" choice stays at the front. Order is otherwise kept.
  const sorted = [...items].sort((a, b) => Number(!!b.open) - Number(!!a.open));
  return (
    <View style={styles.grid} onLayout={onLayout}>
      {sorted.map((it) => {
        const on = it.id === value;
        return (
          <Pressable
            key={it.id || 'none'}
            onPress={it.open ? () => onPick(it.id) : undefined}
            disabled={!it.open}
            accessibilityRole="button"
            accessibilityLabel={it.open ? it.label : `${it.label}, locked. ${it.need}`}
            accessibilityState={{ selected: on, disabled: !it.open }}
            style={[styles.cell, { width: cellWidth }]}
          >
            <View style={[styles.ring, min > 150 && { borderRadius: 12 }, { borderColor: on ? Accent : 'transparent' }]}>
              <View style={{ opacity: it.open ? 1 : 0.4 }}>{art(it.id)}</View>
              {it.open ? null : <LockDot />}
            </View>
            <ThemedText type="smallBold" numberOfLines={1} style={styles.label}>
              {it.label}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.need}>
              {it.open ? (on ? 'Using' : it.id ? 'Unlocked' : 'Free') : it.need}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

function Titles({ report, value, onPick }: { report?: BadgeReport; value?: string; onPick: (key: string | undefined) => void }) {
  const [all, setAll] = useState(false);
  if (!report) return null;
  const choices = titleChoices(report);
  if (!choices.length) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Finish a badge's last level to pick it as a title.
      </ThemedText>
    );
  }
  const shown = all ? choices : choices.slice(0, 24);
  return (
    <View style={styles.chips}>
      <Chip label="None" selected={!value} onPress={() => onPick(undefined)} />
      {shown.map((b) => (
        <Chip
          key={b.key}
          label={b.name}
          selected={b.key === value}
          onPress={() => onPick(b.key)}
          leading={<BadgeMedal icon={b.icon} metal={b.metal} size={18} />}
        />
      ))}
      {choices.length > shown.length ? <Chip label={`Show all ${choices.length}`} soft onPress={() => setAll(true)} /> : null}
    </View>
  );
}

function Showcase({ report, value, onChange }: { report?: BadgeReport; value: string[]; onChange: (ids: string[]) => void }) {
  const { onLayout, cellWidth } = usePickerColumns(96);
  const [all, setAll] = useState(false);
  if (!report) return null;
  const tops = report.tracks.filter((t) => t.top && !t.next).sort((a, b) => b.top!.metal - a.top!.metal);
  if (!tops.length) {
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Finish a badge's last level to pin it here.
      </ThemedText>
    );
  }
  const shown = all ? tops : tops.slice(0, 18);
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id].slice(-3));
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        {value.length} of 3 pinned
        {value.length === 3 ? '. Picking another swaps out the oldest.' : ''}
      </ThemedText>
      <View style={styles.grid} onLayout={onLayout}>
        {shown.map((t) => {
          const on = value.includes(t.id);
          const b = t.top!;
          return (
            <Pressable
              key={t.id}
              onPress={() => toggle(t.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={b.name}
              style={[styles.cell, { width: cellWidth }]}
            >
              <View style={[styles.ring, { borderColor: on ? Accent : 'transparent' }]}>
                <BadgeMedal icon={b.icon} metal={b.metal} size={52} />
              </View>
              <ThemedText type="small" numberOfLines={1} style={styles.label}>
                {on ? `📌 ${b.name}` : b.name}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {tops.length > shown.length ? <Chip label={`Show all ${tops.length}`} soft onPress={() => setAll(true)} /> : null}
    </View>
  );
}

const PIN_SVG: Record<string, string> = {
  dot: '<circle cx="28" cy="30" r="5" fill="#2b2b33" stroke="#fff" stroke-width="2"/>',
  heart:
    '<path transform="translate(28 30) scale(7)" d="M0 1.1 L-1.1 0 Q-1.5 -0.9 -0.7 -1.1 Q-0.2 -1.2 0 -0.6 Q0.2 -1.2 0.7 -1.1 Q1.5 -0.9 1.1 0Z" fill="#e5484d" stroke="#fff" stroke-width="0.2"/>',
  star: '<path transform="translate(28 30) scale(7)" d="M0 -1.3 L0.38 -0.42 L1.24 -0.4 L0.6 0.2 L0.8 1.1 L0 0.6 L-0.8 1.1 L-0.6 0.2 L-1.24 -0.4 L-0.38 -0.42Z" fill="#f2b705" stroke="#fff" stroke-width="0.2"/>',
  flag: '<path transform="translate(28 30) scale(7)" d="M-0.7 1.4 L-0.7 -1.3 L1.1 -0.8 L-0.5 -0.2 L-0.5 1.4Z" fill="#e5484d" stroke="#fff" stroke-width="0.2"/>',
  plane:
    '<path transform="translate(28 30) scale(7)" d="M0 -1.4 Q0.25 -1.4 0.25 -0.8 L0.25 -0.3 L1.4 0.3 L1.4 0.6 L0.25 0.3 L0.2 0.95 L0.55 1.2 L0.55 1.4 L0 1.25 L-0.55 1.4 L-0.55 1.2 L-0.2 0.95 L-0.25 0.3 L-1.4 0.6 L-1.4 0.3 L-0.25 -0.3 L-0.25 -0.8 Q-0.25 -1.4 0 -1.4Z" fill="#2f6fd6" stroke="#fff" stroke-width="0.2"/>',
  sun: '<path transform="translate(28 30) scale(7)" d="M0 -1.4 L0.3 -0.6 L1 -1 L0.6 -0.3 L1.4 0 L0.6 0.3 L1 1 L0.3 0.6 L0 1.4 L-0.3 0.6 L-1 1 L-0.6 0.3 L-1.4 0 L-0.6 -0.3 L-1 -1 L-0.3 -0.6Z" fill="#ffb703" stroke="#fff" stroke-width="0.2"/>',
  tree: '<path transform="translate(28 30) scale(7)" d="M0 -1.4 L0.9 0.2 L0.35 0.2 L1.1 1 L0.2 1 L0.2 1.5 L-0.2 1.5 L-0.2 1 L-1.1 1 L-0.35 0.2 L-0.9 0.2Z" fill="#2d9d5b" stroke="#fff" stroke-width="0.2"/>',
  peak: '<path transform="translate(28 30) scale(7)" d="M-1.5 1.1 L-0.4 -1.2 L0.2 -0.2 L0.7 -0.9 L1.5 1.1Z" fill="#6b7a99" stroke="#fff" stroke-width="0.2"/>',
  gem: '<path transform="translate(28 30) scale(7)" d="M0 -1.4 L1.1 0 L0 1.4 L-1.1 0Z" fill="#3bb3e0" stroke="#fff" stroke-width="0.2"/>',
  sail: '<path transform="translate(28 30) scale(7)" d="M-0.1 -1.4 L-0.1 0.6 L-1.2 0.6Z M0.2 -1 L0.2 0.6 L1.1 0.6Z M-1.3 0.9 L1.3 0.9 L0.9 1.4 L-0.9 1.4Z" fill="#1d7fb8" stroke="#fff" stroke-width="0.2"/>',
};

/** A small sample trip card, so it's clear what stickers look like: stamps on the photo for badges earned on that trip. */
function StickerSample({ on }: { on: boolean }) {
  const stamps = [
    { icon: 'castle', metal: 3, rot: -10 },
    { icon: 'droplets', metal: 2, rot: 8 },
    { icon: 'mountain', metal: 4, rot: -4 },
  ] as const;
  return (
    <View style={{ gap: Spacing.two }}>
      <View style={styles.sample}>
        <Image source={require('@/assets/covers/lagoon.png')} style={StyleSheet.absoluteFill} contentFit="cover" />
        {on ? (
          <View style={styles.sampleStamps}>
            {stamps.map((t) => (
              <View
                key={t.icon}
                style={[
                  styles.stamp,
                  {
                    borderColor: metalColor(t.metal),
                    transform: [{ rotate: `${t.rot}deg` }],
                  },
                ]}
              >
                <BadgeMedal icon={t.icon} metal={t.metal} size={34} />
              </View>
            ))}
          </View>
        ) : null}
        <ThemedText style={styles.sampleTitle}>Santorini, Greece</ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {on
          ? 'Sample trip card: badges you earned on a trip show as stickers on its photo.'
          : 'Sample trip card: with stickers off, the photo stays clean.'}
      </ThemedText>
    </View>
  );
}

/** A cover in a small wide frame; no cover shows a plain tile standing in for your photos. */
function CoverThumb({ id }: { id: string }) {
  const c = COVERS.find((x) => x.id === id);
  return c ? (
    <Image source={c.source} style={styles.coverThumb} contentFit="cover" />
  ) : (
    <View
      style={[
        styles.coverThumb,
        {
          backgroundColor: '#d9dde3',
          alignItems: 'center',
          justifyContent: 'center',
        },
      ]}
    >
      <ThemedText type="small">📷</ThemedText>
    </View>
  );
}

/** A little map tile with one pin in the style. */
function MapColorPreview({ color }: { color: string }) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">' +
    '<circle cx="28" cy="28" r="28" fill="#2b2f33"/>' +
    '<path d="M8 34 Q14 20 26 24 Q36 14 48 22 Q52 32 44 40 Q32 46 20 42 Q10 44 8 34Z" fill="' + color + '"/>' +
    '</svg>';
  return <Image source={{ uri: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) }} style={{ width: 56, height: 56 }} />;
}

function PinPreview({ id }: { id: string }) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56">' +
    '<circle cx="28" cy="28" r="28" fill="#dbeafe"/>' +
    '<path d="M6 34 Q14 20 26 24 Q36 14 48 22 Q54 32 46 40 Q32 46 20 42 Q8 44 6 34Z" fill="#a7c7e7"/>' +
    (PIN_SVG[id] ?? PIN_SVG.dot) +
    '</svg>';
  return <Image source={{ uri: 'data:image/svg+xml;utf8,' + encodeURIComponent(svg) }} style={{ width: 56, height: 56 }} />;
}

const styles = StyleSheet.create({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Spacing.three,
    padding: Spacing.three,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  cell: { alignItems: 'center', gap: 2 },
  ring: { borderWidth: 3, borderRadius: 40, padding: 2 },
  label: { fontSize: 12, lineHeight: 16, textAlign: 'center', marginTop: 2 },
  need: { fontSize: 10, lineHeight: 13, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  sample: {
    height: 150,
    borderRadius: 14,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: Spacing.three,
    maxWidth: 360,
  },
  sampleStamps: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    gap: 4,
  },
  stamp: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: 'dashed',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleTitle: {
    color: '#ffffff',
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  coverThumb: { width: 150, height: 50, borderRadius: 8 },
});
