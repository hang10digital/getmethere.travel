import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { FamilyFace } from '@/components/family-face';
import { Image } from '@/components/image';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Row, Segmented } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  FAMILY_AVATARS,
  FAMILY_KINDS,
  FAMILY_MAX,
  FAMILY_NAME_MAX,
  FAMILY_NEEDS_MAX,
  familyAge,
  familyLabel,
  useMyFamily,
  type FamilyDraft,
  type FamilyKind,
  type FamilyMember,
} from '@/lib/family';

const NEEDS_IDEAS: Record<FamilyKind, string> = {
  kid: 'e.g. needs a car seat, naps after lunch, nut allergy',
  adult: 'e.g. uses a wheelchair, no long hikes',
  pet: 'e.g. 30 lb dog, nervous on planes',
};

/**
 * Your family on your profile: kids, grown-ups who aren't on Getmethere, and pets. Each saves on its own
 * (no Save button for the page). Private: only you see this list.
 */
export function FamilyEditor({ userId }: { userId: string }) {
  const theme = useTheme();
  const family = useMyFamily(userId);
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (family.missingTable)
    return (
      <ThemedText type="small" themeColor="textSecondary">
        Family needs a database update first: run family-members.sql in the Supabase SQL Editor.
      </ThemedText>
    );

  return (
    <View style={{ gap: Spacing.two }}>
      {family.list.map((m) =>
        editing === m.id ? (
          <MemberForm
            key={m.id}
            start={m}
            onCancel={() => setEditing(null)}
            onSave={async (d) => {
              await family.update(m.id, d);
              setEditing(null);
            }}
            onRemove={async () => {
              await family.remove(m.id);
              setEditing(null);
            }}
          />
        ) : (
          <Pressable
            key={m.id}
            onPress={() => setEditing(m.id)}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${m.name}`}
            style={({ pressed }) => [styles.row, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
            <FamilyFace member={m} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <ThemedText type="smallBold">{familyLabel(m)}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {[FAMILY_KINDS.find((k) => k.value === m.kind)?.label, m.birthYear && m.kind !== 'pet' ? `born ${m.birthYear}` : '', m.needs ?? '']
                  .filter(Boolean)
                  .join(' · ')}
              </ThemedText>
            </View>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              Edit
            </ThemedText>
          </Pressable>
        ),
      )}
      {editing === 'new' ? (
        <MemberForm
          onCancel={() => setEditing(null)}
          onSave={async (d) => {
            await family.add(d);
            setEditing(null);
          }}
        />
      ) : family.list.length < FAMILY_MAX ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button
            label={family.list.length ? 'Add someone else' : 'Add a family member'}
            icon="+"
            variant="secondary"
            size="sm"
            onPress={() => {
              setError(null);
              setEditing('new');
            }}
          />
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          That’s the most family members ({FAMILY_MAX}).
        </ThemedText>
      )}
      <ErrorText message={error} />
    </View>
  );
}

function MemberForm({
  start,
  onSave,
  onCancel,
  onRemove,
}: {
  start?: FamilyMember;
  onSave: (d: FamilyDraft) => Promise<void>;
  onCancel: () => void;
  onRemove?: () => Promise<void>;
}) {
  const theme = useTheme();
  const [kind, setKind] = useState<FamilyKind>(start?.kind ?? 'kid');
  const [name, setName] = useState(start?.name ?? '');
  const [year, setYear] = useState(start?.birthYear ? String(start.birthYear) : '');
  const [avatar, setAvatar] = useState<string | null>(start?.avatar ?? null);
  const [needs, setNeeds] = useState(start?.needs ?? '');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const faces = FAMILY_AVATARS.filter((a) => a.kind === kind);
  const shownAvatar = avatar && faces.some((a) => a.id === avatar) ? avatar : null;
  const age = /^\d{4}$/.test(year) ? familyAge({ birthYear: Number(year) }) : null;

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const save = () =>
    run(() => {
      if (year && !/^\d{4}$/.test(year)) throw new Error('Birth year is four digits, like 2019.');
      return onSave({ name, kind, birthYear: year ? Number(year) : null, avatar: shownAvatar, needs: needs || null });
    });
  const input = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected }];

  return (
    <View style={[styles.form, { borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
      <Segmented
        value={kind}
        onChange={(k) => setKind(k)}
        accessibilityLabel="Who they are"
        options={FAMILY_KINDS.map((k) => ({ value: k.value, label: k.label, accessibilityLabel: k.hint }))}
      />
      <View style={styles.fields}>
        <View style={{ gap: 4, flexGrow: 1, flexBasis: 200 }}>
          <ThemedText type="small" themeColor="textSecondary">
            {kind === 'pet' ? 'Their name' : 'First name or nickname'}
          </ThemedText>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={FAMILY_NAME_MAX}
            placeholder={kind === 'pet' ? 'Biscuit' : kind === 'kid' ? 'Lily' : 'Grandma'}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel="Name"
            style={input}
          />
        </View>
        {kind !== 'adult' ? (
          <View style={{ gap: 4, width: 130 }}>
            <ThemedText type="small" themeColor="textSecondary">
              Birth year{age !== null ? ` · ${age < 2 && kind === 'kid' ? 'baby' : `${age}`}` : ''}
            </ThemedText>
            <TextInput
              value={year}
              onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              placeholder="2019"
              placeholderTextColor={theme.textSecondary}
              accessibilityLabel="Birth year"
              style={input}
            />
          </View>
        ) : null}
      </View>
      <View style={{ gap: 4 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Picture
        </ThemedText>
        <Row>
          {faces.map((a) => {
            const on = shownAvatar === a.id;
            return (
              <Pressable
                key={a.id}
                onPress={() => setAvatar(on ? null : a.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={a.label}
                style={[styles.face, { borderColor: on ? Accent : 'transparent' }]}>
                <Image source={a.source} style={{ width: 44, height: 44, borderRadius: 22 }} contentFit="cover" />
              </Pressable>
            );
          })}
        </Row>
      </View>
      <View style={{ gap: 4 }}>
        <ThemedText type="small" themeColor="textSecondary">
          Anything to plan around (only you and your AI planner see this)
        </ThemedText>
        <TextInput
          value={needs}
          onChangeText={setNeeds}
          maxLength={FAMILY_NEEDS_MAX}
          placeholder={NEEDS_IDEAS[kind]}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Anything to plan around"
          style={input}
        />
      </View>
      <ErrorText message={error} />
      <Row>
        <Button label={start ? 'Save' : 'Add'} onPress={() => void save()} disabled={busy || !name.trim()} size="sm" />
        <Button label="Cancel" variant="tertiary" onPress={onCancel} size="sm" />
        {onRemove ? (
          confirmRemove ? (
            <Button label={`Remove ${start?.name ?? ''} from every trip`} variant="danger" size="sm" onPress={() => void run(onRemove)} disabled={busy} />
          ) : (
            <Button label="Remove" variant="tertiary" size="sm" onPress={() => setConfirmRemove(true)} />
          )
        ) : null}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.two },
  form: { gap: Spacing.three, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 15 },
  face: { borderWidth: 2, borderRadius: 26, padding: 2 },
});
