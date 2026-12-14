import { Link, Redirect } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { DateField } from '@/components/date-field';
import { ThemedText } from '@/components/themed-text';
import { NumberInput, SecretValue, TextAction } from '@/components/travel-docs-ui';
import { Button, Chip, ErrorText, Row, Screen, Segmented } from '@/components/ui';
import { UpgradeCard } from '@/components/upgrade-card';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Danger, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { countryByCode, flag, searchCountries } from '@/lib/countries';
import { formatDay } from '@/lib/dates';
import { selectAuthReady, selectCurrentUser, selectMyWallet, useStore } from '@/lib/store';
import {
  expiryStatus,
  hasAnyDocs,
  MEALS,
  SEAT_PREFS,
  TRUSTED_TRAVELLER,
  type Passport,
  type TravelDocs,
} from '@/lib/travel-docs';
import { deleteTravelDocs, saveTravelDocs, useDocsAccess, useTravelDocs } from '@/lib/travel-docs-api';
import { MEMBERSHIPS, PROGRAMS } from '@/lib/wallet';
import { membershipMark, programMark } from '@/lib/wallet-art';

const Warning = '#B45309';
const today = () => new Date().toISOString().slice(0, 10);
const longDate = (iso: string) => `${formatDay(iso)}, ${iso.slice(0, 4)}`;

type MemberGroup = 'airlines' | 'hotels' | 'lounges' | 'travel';
const GROUP_TITLES: { id: MemberGroup; title: string }[] = [
  { id: 'airlines', title: 'Airlines' },
  { id: 'hotels', title: 'Hotels' },
  { id: 'lounges', title: 'Lounges' },
  { id: 'travel', title: 'Airport security and travel' },
];

/** Every program and membership a member number can belong to, in group order. Memberships without lounge perks are PreCheck, Global Entry, CLEAR. */
const MEMBER_PROGRAMS = [
  ...PROGRAMS.map((p) => ({ id: p.id, name: p.name, mark: programMark(p), group: (p.kind === 'airline' ? 'airlines' : 'hotels') as MemberGroup })),
  ...MEMBERSHIPS.map((m) => ({ id: m.id, name: m.name, mark: membershipMark(m), group: (m.perks.length ? 'lounges' : 'travel') as MemberGroup })),
].sort((a, b) => GROUP_TITLES.findIndex((g) => g.id === a.group) - GROUP_TITLES.findIndex((g) => g.id === b.group));

/**
 * Travel documents: passport expiry, Known Traveler and Redress numbers, seat and meal preferences, and
 * member numbers. Text only (no scans), encrypted, and private to you. Saving needs a paid plan.
 */
export default function DocumentsScreen() {
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const access = useDocsAccess();
  const { docs, loaded, error: loadError } = useTravelDocs();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!authReady) return null;
  if (!user) return <Redirect href="/sign-in" />;

  const canEdit = access === true;
  const save = async (next: TravelDocs) => {
    setError(null);
    try {
      await saveTravelDocs(next);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  return (
    <Screen>
      <View style={styles.head}>
        <View style={{ gap: Spacing.one, flex: 1, minWidth: 260 }}>
          <ThemedText type="subtitle">Travel documents</ThemedText>
          <ThemedText themeColor="textSecondary">
            The numbers you look up every time you book or check in. Only you can see them: they&apos;re encrypted, never on your profile and never
            shared with a trip. We never ask for photos or scans of your passport or ID.
          </ThemedText>
        </View>
        <Link href="/settings">
          <ThemedText type="small" style={{ color: Accent }}>
            Back to settings
          </ThemedText>
        </Link>
      </View>

      {access === false ? (
        <UpgradeCard
          icon="🛂"
          plans="Every paid plan"
          title="Keep your travel numbers in one place"
          text="Passport expiry, Known Traveler and Redress numbers, seat and meal preferences, and your airline and hotel member numbers. Private and encrypted."
          perks={['Copy any number in one tap when you book', 'A heads-up when your passport runs short for a trip', 'Member numbers right on your wallet cards']}
          compact={hasAnyDocs(docs)}
        />
      ) : null}

      <ErrorText message={loadError ?? error} />

      {!loaded ? null : canEdit || hasAnyDocs(docs) ? (
        <View style={styles.columns}>
          <View style={styles.main}>
            <PassportsSection docs={docs} canEdit={canEdit} save={save} />
            <TrustedSection docs={docs} canEdit={canEdit} save={save} />
            <MembersSection docs={docs} canEdit={canEdit} save={save} />
          </View>
          <View style={styles.side}>
            <FlyingSection docs={docs} canEdit={canEdit} save={save} />
            <Card title="Your data">
              <ThemedText type="small" themeColor="textSecondary">
                {docs.updatedAt ? `Last saved ${longDate(docs.updatedAt.slice(0, 10))}. ` : ''}
                Stored encrypted with a key kept apart from the database. Our team can&apos;t open it from the admin pages.
                {canEdit ? '' : ' You can still see and delete what you saved before; adding or changing needs a paid plan.'}
              </ThemedText>
              {hasAnyDocs(docs) ? (
                confirmDelete ? (
                  <Row style={{ alignItems: 'center' }}>
                    <Button
                      label="Delete everything"
                      variant="danger"
                      size="sm"
                      onPress={async () => {
                        setError(null);
                        try {
                          await deleteTravelDocs();
                        } catch (e) {
                          setError((e as Error).message);
                        }
                        setConfirmDelete(false);
                      }}
                    />
                    <Button label="Keep them" variant="secondary" size="sm" onPress={() => setConfirmDelete(false)} />
                  </Row>
                ) : (
                  <TextAction label="Delete all travel documents" color={Danger} onPress={() => setConfirmDelete(true)} />
                )
              ) : null}
            </Card>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

type SectionProps = { docs: TravelDocs; canEdit: boolean; save: (next: TravelDocs) => Promise<boolean> };

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.cardHead}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        {aside}
      </View>
      {children}
    </View>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <ThemedText type="small" themeColor="textSecondary" style={{ width: 130 }}>
        {label}
      </ThemedText>
      <View style={{ flex: 1, minWidth: 160 }}>{children}</View>
    </View>
  );
}

// ---------- Passports ----------

function PassportsSection({ docs, canEdit, save }: SectionProps) {
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  return (
    <Card
      title="Passports"
      aside={canEdit && editing === null && docs.passports.length < 4 ? <TextAction label="+ Add a passport" onPress={() => setEditing('new')} /> : null}>
      <ThemedText type="small" themeColor="textSecondary">
        Add the country and expiry date and we&apos;ll warn you on any trip abroad where your passport has less than 6 months left. The number is
        optional.
      </ThemedText>
      {docs.passports.map((p, i) =>
        editing === i ? (
          <PassportForm
            key={i}
            initial={p}
            onCancel={() => setEditing(null)}
            onRemove={async () => {
              if (await save({ ...docs, passports: docs.passports.filter((_, j) => j !== i) })) setEditing(null);
            }}
            onSave={async (next) => {
              if (await save({ ...docs, passports: docs.passports.map((x, j) => (j === i ? next : x)) })) setEditing(null);
            }}
          />
        ) : (
          <PassportRow key={i} passport={p} onEdit={canEdit && editing === null ? () => setEditing(i) : undefined} />
        ),
      )}
      {editing === 'new' ? (
        <PassportForm
          initial={{ country: '' }}
          onCancel={() => setEditing(null)}
          onSave={async (next) => {
            if (await save({ ...docs, passports: [...docs.passports, next] })) setEditing(null);
          }}
        />
      ) : null}
      {!docs.passports.length && editing === null ? (
        <ThemedText type="small" themeColor="textSecondary">
          No passports yet.
        </ThemedText>
      ) : null}
    </Card>
  );
}

function PassportRow({ passport: p, onEdit }: { passport: Passport; onEdit?: () => void }) {
  const theme = useTheme();
  const status = expiryStatus(p.expires, today());
  const tone = status?.tone === 'ok' ? Accent : status?.tone === 'expired' ? Danger : Warning;
  return (
    <View style={[styles.item, { borderColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: 28, lineHeight: 34 }}>{flag(p.country)}</ThemedText>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.itemHead}>
          <ThemedText type="smallBold">{countryByCode(p.country)?.name ?? p.country} passport</ThemedText>
          {onEdit ? <TextAction label="Edit" onPress={onEdit} /> : null}
        </View>
        {p.expires ? (
          <ThemedText type="small">
            Expires {longDate(p.expires)}
            {status ? (
              <ThemedText type="small" style={{ color: tone, fontWeight: '600' }}>
                {'  ·  '}
                {status.text}
              </ThemedText>
            ) : null}
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            Add the expiry date to get reminders
          </ThemedText>
        )}
        {p.number ? <SecretValue value={p.number} label="Passport number" /> : null}
      </View>
    </View>
  );
}

function PassportForm({
  initial,
  onSave,
  onCancel,
  onRemove,
}: {
  initial: Passport;
  onSave: (p: Passport) => void;
  onCancel: () => void;
  onRemove?: () => void;
}) {
  const theme = useTheme();
  const [country, setCountry] = useState(initial.country);
  const [query, setQuery] = useState('');
  const [expires, setExpires] = useState(initial.expires ?? '');
  const [number, setNumber] = useState(initial.number ?? '');
  const matches = query.trim() ? searchCountries(query, 6) : [];
  const picked = country ? countryByCode(country) : undefined;
  return (
    <View style={[styles.form, { borderColor: theme.backgroundSelected }]}>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Country</ThemedText>
        {picked ? (
          <Row style={{ alignItems: 'center' }}>
            <Chip label={`${flag(picked.code)} ${picked.name}`} selected onPress={() => setCountry('')} />
            <TextAction label="Change" onPress={() => setCountry('')} />
          </Row>
        ) : (
          <>
            <CountrySearch value={query} onChangeText={setQuery} />
            <View style={styles.wrap}>
              {matches.map((c) => (
                <Chip
                  key={c.code}
                  label={`${flag(c.code)} ${c.name}`}
                  onPress={() => {
                    setCountry(c.code);
                    setQuery('');
                  }}
                />
              ))}
            </View>
          </>
        )}
      </View>
      <View style={styles.fieldRow}>
        <DateField label="Expiry date" value={expires} onChange={setExpires} />
      </View>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Passport number (optional)</ThemedText>
        <NumberInput label="Passport number" value={number} onChangeText={setNumber} maxLength={20} />
      </View>
      <Row style={{ alignItems: 'center' }}>
        <Button
          label="Save"
          size="sm"
          disabled={!country}
          onPress={() => onSave({ country, expires: expires || undefined, number: number.trim() || undefined })}
        />
        <Button label="Cancel" variant="secondary" size="sm" onPress={onCancel} />
        {onRemove ? <TextAction label="Remove passport" color={Danger} onPress={onRemove} /> : null}
      </Row>
    </View>
  );
}

/** A plain text box for searching countries. */
function CountrySearch({ value, onChangeText }: { value: string; onChangeText: (t: string) => void }) {
  const theme = useTheme();
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder="Type a country"
      placeholderTextColor={theme.textSecondary}
      autoCorrect={false}
      maxLength={60}
      accessibilityLabel="Passport country"
      style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
    />
  );
}

// ---------- Known Traveler / Redress ----------

function TrustedSection({ docs, canEdit, save }: SectionProps) {
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState(docs.ktnKind);
  const [ktn, setKtn] = useState(docs.ktn ?? '');
  const [ktnExpires, setKtnExpires] = useState(docs.ktnExpires ?? '');
  const [redress, setRedress] = useState(docs.redress ?? '');
  const start = () => {
    setKind(docs.ktnKind);
    setKtn(docs.ktn ?? '');
    setKtnExpires(docs.ktnExpires ?? '');
    setRedress(docs.redress ?? '');
    setEditing(true);
  };
  const kindLabel = TRUSTED_TRAVELLER.find((t) => t.id === docs.ktnKind)?.label;
  const ktnStatus = expiryStatus(docs.ktnExpires, today());
  return (
    <Card title="Known Traveler and Redress" aside={canEdit && !editing ? <TextAction label={docs.ktn || docs.redress ? 'Edit' : '+ Add'} onPress={start} /> : null}>
      <ThemedText type="small" themeColor="textSecondary">
        Your Known Traveler Number comes with TSA PreCheck, Global Entry, NEXUS or SENTRI. Add it to every booking so PreCheck shows on your
        boarding pass.
      </ThemedText>
      {editing ? (
        <View style={{ gap: Spacing.three }}>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Program</ThemedText>
            <View style={styles.wrap}>
              {TRUSTED_TRAVELLER.map((t) => (
                <Chip key={t.id} label={t.label} selected={kind === t.id} onPress={() => setKind(kind === t.id ? undefined : t.id)} />
              ))}
            </View>
          </View>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Known Traveler Number</ThemedText>
            <NumberInput label="Known Traveler Number" value={ktn} onChangeText={setKtn} maxLength={20} placeholder="e.g. 98XXXXXXX" />
          </View>
          <View style={styles.fieldRow}>
            <DateField label="Membership expires (optional)" value={ktnExpires} onChange={setKtnExpires} />
          </View>
          <View style={{ gap: Spacing.one }}>
            <ThemedText type="smallBold">Redress number (optional)</ThemedText>
            <NumberInput label="Redress number" value={redress} onChangeText={setRedress} maxLength={20} />
          </View>
          <Row>
            <Button
              label="Save"
              size="sm"
              onPress={async () => {
                const ok = await save({
                  ...docs,
                  ktnKind: kind,
                  ktn: ktn.trim() || undefined,
                  ktnExpires: ktnExpires || undefined,
                  redress: redress.trim() || undefined,
                });
                if (ok) setEditing(false);
              }}
            />
            <Button label="Cancel" variant="secondary" size="sm" onPress={() => setEditing(false)} />
          </Row>
        </View>
      ) : docs.ktn || docs.redress ? (
        <View style={{ gap: Spacing.two }}>
          {docs.ktn ? (
            <Line label={kindLabel ? `${kindLabel} KTN` : 'Known Traveler'}>
              <SecretValue value={docs.ktn} label="Known Traveler Number" />
            </Line>
          ) : null}
          {docs.ktnExpires ? (
            <Line label="Expires">
              <ThemedText type="small">
                {longDate(docs.ktnExpires)}
                {ktnStatus && ktnStatus.tone !== 'ok' ? (
                  <ThemedText type="small" style={{ color: ktnStatus.tone === 'expired' ? Danger : Warning, fontWeight: '600' }}>
                    {'  ·  '}
                    {ktnStatus.tone === 'expired' ? 'Expired' : 'Renew soon'}
                  </ThemedText>
                ) : null}
              </ThemedText>
            </Line>
          ) : null}
          {docs.redress ? (
            <Line label="Redress">
              <SecretValue value={docs.redress} label="Redress number" />
            </Line>
          ) : null}
        </View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing added yet.
        </ThemedText>
      )}
    </Card>
  );
}

// ---------- Seat and meal ----------

function FlyingSection({ docs, canEdit, save }: SectionProps) {
  return (
    <Card title="When you fly">
      <ThemedText type="small" themeColor="textSecondary">
        Your go-to picks, so they&apos;re handy when you book or check in.
      </ThemedText>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Seat</ThemedText>
        {canEdit ? (
          <Segmented options={SEAT_PREFS} value={docs.seat ?? 'any'} onChange={(v) => void save({ ...docs, seat: v })} />
        ) : (
          <ThemedText type="small">{SEAT_PREFS.find((s) => s.value === docs.seat)?.label ?? 'No preference'}</ThemedText>
        )}
      </View>
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Special meal</ThemedText>
        {canEdit ? (
          <View style={styles.wrap}>
            <Chip label="None" selected={!docs.meal} onPress={() => void save({ ...docs, meal: undefined })} />
            {MEALS.map((m) => (
              <Chip key={m} label={m} selected={docs.meal === m} onPress={() => void save({ ...docs, meal: docs.meal === m ? undefined : m })} />
            ))}
          </View>
        ) : (
          <ThemedText type="small">{docs.meal ?? 'None'}</ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          We can&apos;t set these with the airline for you. On a flight in your trips we remind you of them, and special meals need requesting with the airline at least 24 to 48 hours before you fly.
        </ThemedText>
      </View>
    </Card>
  );
}

// ---------- Member numbers ----------

function MembersSection({ docs, canEdit, save }: SectionProps) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  const [adding, setAdding] = useState(false);
  const [pickId, setPickId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const saved = MEMBER_PROGRAMS.filter((p) => docs.members[p.id]);
  // Programs you hold in your wallet but haven't added a number for come first in the picker.
  const held = new Set([...(wallet?.programs.map((p) => p.id) ?? []), ...(wallet?.memberships ?? [])]);
  const choices = MEMBER_PROGRAMS.filter((p) => !docs.members[p.id]).sort((a, b) => Number(held.has(b.id)) - Number(held.has(a.id)));

  const setNumber = async (id: string, value: string) => {
    const members = { ...docs.members };
    if (value.trim()) members[id] = value.trim();
    else delete members[id];
    return save({ ...docs, members });
  };

  return (
    <Card
      title="Frequent flyer and hotel numbers"
      aside={canEdit && !adding && choices.length ? <TextAction label="+ Add a number" onPress={() => setAdding(true)} /> : null}>
      <ThemedText type="small" themeColor="textSecondary">
        Copy them straight into a booking. They also show on your{' '}
        <Link href="/wallet">
          <ThemedText type="small" style={{ color: Accent }}>
            wallet
          </ThemedText>
        </Link>{' '}
        cards.
      </ThemedText>

      {saved.map((p) => (
        <View key={p.id} style={[styles.memberRow, { borderColor: theme.backgroundSelected }]}>
          <MarkLogo mark={p.mark} size={32} />
          <View style={{ flex: 1, gap: 2, minWidth: 180 }}>
            <View style={styles.itemHead}>
              <ThemedText type="smallBold">{p.name}</ThemedText>
              {canEdit && editId !== p.id ? (
                <TextAction
                  label="Edit"
                  onPress={() => {
                    setEditId(p.id);
                    setDraft(docs.members[p.id]);
                  }}
                />
              ) : null}
            </View>
            {editId === p.id ? (
              <View style={styles.editRow}>
                <View style={{ flex: 1 }}>
                  <NumberInput label={`${p.name} member number`} value={draft} onChangeText={setDraft} />
                </View>
                <TextAction label="Save" onPress={async () => (await setNumber(p.id, draft)) && setEditId(null)} />
                <TextAction label="Remove" color={Danger} onPress={async () => (await setNumber(p.id, '')) && setEditId(null)} />
                <TextAction label="Cancel" onPress={() => setEditId(null)} />
              </View>
            ) : (
              <SecretValue value={docs.members[p.id]} label={`${p.name} member number`} />
            )}
          </View>
        </View>
      ))}
      {!saved.length && !adding ? (
        <ThemedText type="small" themeColor="textSecondary">
          No member numbers yet.
        </ThemedText>
      ) : null}

      {adding ? (
        <View style={[styles.form, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold">{pickId ? MEMBER_PROGRAMS.find((p) => p.id === pickId)?.name : 'Which program?'}</ThemedText>
          {pickId ? (
            <View style={styles.editRow}>
              <View style={{ flex: 1 }}>
                <NumberInput label="Member number" value={draft} onChangeText={setDraft} placeholder="Member number" />
              </View>
            </View>
          ) : (
            <View style={{ gap: Spacing.three }}>
              {GROUP_TITLES.map((g) => {
                const list = choices.filter((p) => p.group === g.id);
                if (!list.length) return null;
                return (
                  <View key={g.id} style={{ gap: Spacing.two }}>
                    <ThemedText type="small" themeColor="textSecondary" style={styles.groupTitle}>
                      {g.title}
                    </ThemedText>
                    <View style={styles.wrap}>
                      {list.map((p) => (
                        <Pressable
                          key={p.id}
                          onPress={() => {
                            setPickId(p.id);
                            setDraft('');
                          }}
                          style={[styles.pick, { borderColor: theme.backgroundSelected }]}>
                          <MarkLogo mark={p.mark} size={22} />
                          <ThemedText type="small">{p.name}</ThemedText>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
          <Row>
            {pickId ? (
              <Button
                label="Save"
                size="sm"
                disabled={!draft.trim()}
                onPress={async () => {
                  if (await setNumber(pickId, draft)) {
                    setAdding(false);
                    setPickId(null);
                  }
                }}
              />
            ) : null}
            <Button
              label="Cancel"
              variant="secondary"
              size="sm"
              onPress={() => {
                setAdding(false);
                setPickId(null);
              }}
            />
          </Row>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: Spacing.two },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four, alignItems: 'flex-start' },
  main: { flexGrow: 2, flexShrink: 1, flexBasis: 480, gap: Spacing.four, minWidth: 280 },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: 300, gap: Spacing.four, minWidth: 260 },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  item: { flexDirection: 'row', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.three, alignItems: 'flex-start' },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  memberRow: { flexDirection: 'row', gap: Spacing.three, borderTopWidth: 1, paddingTop: Spacing.three, alignItems: 'center', flexWrap: 'wrap' },
  form: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.three },
  editRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  // DateField grows by flex-basis 0, which collapses to no height inside a column; a row wrapper gives it its width instead.
  fieldRow: { flexDirection: 'row' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  groupTitle: { fontWeight: '700', fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
  pick: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
});
