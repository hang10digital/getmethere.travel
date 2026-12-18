import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AiPlaces } from '@/components/admin-ai-places';
import { AiUsage } from '@/components/admin-ai-usage';
import { AdminNav } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Screen } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AI_MODELS, ASK_CREDITS, DEFAULT_AI_SETTINGS, DRAFT_CREDITS, packMargin, saveAiSettings, useAiSettings, type AiModelId, type AiSettings } from '@/lib/ai-settings';
import { formatCredits } from '@/lib/ai-trip';
import { PLANS } from '@/lib/plans';

const pct = (n: number) => `${Math.round(n * 100)}%`;
const drafts = (credits: number, per: number) => {
  const n = Math.floor(credits / per);
  return `≈ ${n} draft${n === 1 ? '' : 's'}`;
};
const usd = (n: number) => `$${n < 10 ? n.toFixed(2) : n.toFixed(0)}`;

/**
 * Admin → AI: the model behind the AI planner and trip assistant, credits per plan, the welcome trial,
 * credit packs and the custom rate. Saved to site_content (setting 'ai'); live for everyone right away.
 */
export default function AdminAi() {
  const saved = useAiSettings();
  const theme = useTheme();
  const [s, setS] = useState<AiSettings>(saved);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const perDraft = DRAFT_CREDITS[s.model];
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);

  const save = async (next = s) => {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      await saveAiSettings(next);
      setS(next);
      setNote('Saved. It’s live for everyone now.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const setPack = (i: number, key: 'price' | 'credits', v: number) => setS({ ...s, packs: s.packs.map((p, n) => (n === i ? { ...p, [key]: v } : p)) });

  return (
    <Screen>
      <AdminNav
        title="AI"
        intro="The models behind the AI planner and trip assistant, and what Travel credits cost. 1 credit = 1/100 of a cent of what Claude costs us, so these numbers set your margin."
      />

      <AiUsage />

      <Section title="Model for trip drafts" hint="Writes a whole new trip from what they describe.">
        <ModelPicker value={s.model} onChange={(m) => setS({ ...s, model: m })} fallback={DEFAULT_AI_SETTINGS.model} what="draft" />
      </Section>

      <Section title="Model for the assistant and changes" hint="The trip assistant, changing a draft by chat, and the follow-up prompts.">
        <ModelPicker value={s.assistantModel} onChange={(m) => setS({ ...s, assistantModel: m })} fallback={DEFAULT_AI_SETTINGS.assistantModel} what="ask" />
      </Section>

      <Section title="Credits in plans" hint="Given on the 1st; unused credits roll over one month. Most it can cost = every credit used, all year.">
        <View style={styles.table}>
          {PLANS.map((p) => {
            const credits = s.monthly[p.id];
            const yearCost = (credits * 12) / 10000;
            const net = p.pricePerYear * 0.7;
            return (
              <View key={p.id} style={[styles.tr, { borderColor: theme.backgroundSelected }]}>
                <ThemedText type="smallBold" style={styles.name}>
                  {p.name}
                  <ThemedText type="small" themeColor="textSecondary">{p.pricePerYear ? `  $${p.pricePerYear}/yr` : '  free'}</ThemedText>
                </ThemedText>
                <NumberBox value={credits} onChange={(v) => setS({ ...s, monthly: { ...s.monthly, [p.id]: v } })} label={`${p.name} monthly credits`} suffix="/ month" />
                <ThemedText type="small" themeColor="textSecondary" style={styles.math}>
                  {drafts(credits, perDraft)} · most it can cost {usd(yearCost)}/yr
                  {net ? ` · ${pct(yearCost / net)} of what you keep after Apple` : ''}
                </ThemedText>
              </View>
            );
          })}
          <View style={[styles.tr, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={styles.name}>
              Welcome trial
            </ThemedText>
            <NumberBox value={s.trial} onChange={(v) => setS({ ...s, trial: v })} label="Welcome trial credits" suffix="once" />
            <ThemedText type="small" themeColor="textSecondary" style={styles.math}>
              {drafts(s.trial, perDraft)} · costs at most {usd(s.trial / 10000)} per new account
            </ThemedText>
          </View>
        </View>
      </Section>

      <Section title="Credit packs" hint="Margin = what's left after the AI cost if every credit is used. Apple keeps 30%; the web column assumes card fees of 2.9% + 30¢.">
        <View style={styles.table}>
          {s.packs.map((p, i) => {
            const m = packMargin(p);
            return (
              <View key={i} style={[styles.tr, { borderColor: theme.backgroundSelected }]}>
                <NumberBox value={p.price} onChange={(v) => setPack(i, 'price', v)} label={`Pack ${i + 1} price`} prefix="$" width={80} />
                <NumberBox value={p.credits} onChange={(v) => setPack(i, 'credits', v)} label={`Pack ${i + 1} credits`} suffix="credits" />
                <ThemedText type="small" themeColor="textSecondary" style={styles.math}>
                  {drafts(p.credits, perDraft)} · AI cost {usd(m.aiCost)} · margin {pct(m.apple)} on Apple, {pct(m.web)} on the web
                </ThemedText>
                <Pressable onPress={() => setS({ ...s, packs: s.packs.filter((_, n) => n !== i) })} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Remove pack ${i + 1}`}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Remove
                  </ThemedText>
                </Pressable>
              </View>
            );
          })}
        </View>
        {s.packs.length < 6 ? (
          <Pressable onPress={() => setS({ ...s, packs: [...s.packs, { price: 100, credits: 280000 }] })} hitSlop={6} style={{ alignSelf: 'flex-start' }} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
              + Add a pack
            </ThemedText>
          </Pressable>
        ) : null}
      </Section>

      <Section title="Custom amount (web only)">
        <View style={styles.tr}>
          <NumberBox value={s.custom.creditsPerDollar} onChange={(v) => setS({ ...s, custom: { ...s.custom, creditsPerDollar: v } })} label="Credits per dollar" suffix="credits per $1" />
          <NumberBox value={s.custom.minDollars} onChange={(v) => setS({ ...s, custom: { ...s.custom, minDollars: v } })} label="Minimum dollars" prefix="from $" width={80} />
          <ThemedText type="small" themeColor="textSecondary" style={styles.math}>
            margin {pct(packMargin({ price: 10, credits: s.custom.creditsPerDollar * 10 }).web)} at $10 on the web
          </ThemedText>
        </View>
      </Section>

      <Section
        title="Limits"
        hint="Checked before every AI request, for every feature (planner, draft changes, assistant, file reads). They stop scripts and runaway use from running up the Claude bill; normal travellers never get near them. Heavy users show in Admin → Safety.">
        <View style={styles.table}>
          {(
            [
              ['perMinute', 'Requests a minute, per person', 'a minute'],
              ['perDay', 'Requests a day, per person', 'a day'],
              ['draftsPerDay', 'New trip drafts a day, per person', 'drafts a day'],
              ['freeOffTopic', 'Free off-topic asks a day (the AI says no politely; after these they cost credits)', 'free a day'],
              ['dailyBudgetUsd', 'Daily Claude budget for the whole site. AI pauses for everyone until midnight UTC once it’s spent (0 = no cap)', 'a day'],
              ['freeDailyBudgetUsd', 'Daily budget for free use: welcome credits of Free accounts that never paid, plus Free’s monthly flight lookups, live searches and voice clips. Free use pauses until midnight UTC once it’s spent; paying travellers aren’t affected (0 = no cap)', 'a day'],
            ] as const
          ).map(([key, label, suffix]) => (
            <View key={key} style={[styles.tr, { borderColor: theme.backgroundSelected }]}>
              <NumberBox
                value={s.limits[key]}
                onChange={(v) => setS({ ...s, limits: { ...s.limits, [key]: Math.round(v) } })}
                label={label}
                prefix={key === 'dailyBudgetUsd' || key === 'freeDailyBudgetUsd' ? '$' : undefined}
                suffix={suffix}
                width={90}
              />
              <ThemedText type="small" themeColor="textSecondary" style={styles.math}>
                {label}
              </ThemedText>
            </View>
          ))}
        </View>
      </Section>

      <AiPlaces value={s.places} onChange={(places) => setS({ ...s, places })} box={(p) => <NumberBox {...p} />} />

      <ErrorText message={error} />
      {note ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {note}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={() => save()} disabled={busy || !dirty} />
        <Button label="Back to defaults" variant="secondary" onPress={() => setS(DEFAULT_AI_SETTINGS)} disabled={busy} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Credits in plans and the trial need ai-settings.sql in Supabase to take effect on accounts, and the limits need ai-guard.sql; the model, packs and prices work straight away.
      </ThemedText>
    </Screen>
  );
}

function ModelPicker({ value, onChange, fallback, what }: { value: AiModelId; onChange: (m: AiModelId) => void; fallback: AiModelId; what: 'draft' | 'ask' }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {AI_MODELS.map((m) => {
        const on = value === m.id;
        return (
          <Pressable
            key={m.id}
            onPress={() => onChange(m.id)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            style={[styles.choice, { borderColor: on ? Accent : theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={on ? { color: Accent } : undefined}>
              {on ? '● ' : '○ '}
              {m.label}
              {m.id === fallback ? ' (default)' : ''}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {m.note}{' '}
              {what === 'draft'
                ? `A draft uses about ${formatCredits(DRAFT_CREDITS[m.id])} credits.`
                : `An answer uses about ${ASK_CREDITS[m.id].map(formatCredits).join('–')}, a draft change about ${formatCredits(Math.round(DRAFT_CREDITS[m.id] * 1.1))}.`}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {title}
        </ThemedText>
        {hint ? (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

function NumberBox({ value, onChange, label, prefix, suffix, width = 110 }: { value: number; onChange: (v: number) => void; label: string; prefix?: string; suffix?: string; width?: number }) {
  const theme = useTheme();
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  // Follow outside changes (Back to defaults) without fighting the typing.
  if (value !== last) {
    setLast(value);
    setText(String(value));
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.one }}>
      {prefix ? (
        <ThemedText type="small" themeColor="textSecondary">
          {prefix}
        </ThemedText>
      ) : null}
      <TextInput
        value={text}
        onChangeText={(t) => {
          const clean = t.replace(/[^\d.]/g, '');
          setText(clean);
          const n = Number(clean);
          if (clean && Number.isFinite(n)) {
            setLast(n);
            onChange(n);
          }
        }}
        inputMode="decimal"
        accessibilityLabel={label}
        style={[styles.num, { width, color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}
      />
      {suffix ? (
        <ThemedText type="small" themeColor="textSecondary">
          {suffix}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  choice: { flexGrow: 1, flexBasis: 240, borderWidth: 1.5, borderRadius: 12, padding: Spacing.three, gap: 4 },
  table: { gap: 0 },
  tr: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: Spacing.one, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  name: { width: 150 },
  math: { flexGrow: 1, flexShrink: 1, flexBasis: 220 },
  num: { borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two, paddingVertical: 6, fontSize: 15 },
});
