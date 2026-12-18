import { Link } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Action, DailyBars, ListRow, Stat, StatGrid } from '@/components/admin-ui';
import { Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ChipRow, ErrorText } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { grantAiCredits, loadAiReport, loadAiUser, type AiReport, type AiUser } from '@/lib/admin';
import { loadAiFeedback } from '@/lib/ai-feedback';
import { formatCredits } from '@/lib/ai-trip';

const usd = (credits: number) => `$${(credits / 10000).toFixed(credits < 100000 ? 2 : 0)}`;
const RANGES = [
  { id: '7', label: '7 days', days: 7 },
  { id: '30', label: '30 days', days: 30 },
  { id: '90', label: '90 days', days: 90 },
  { id: 'all', label: 'All time', days: 3650 },
] as const;

/** Admin → AI usage: what AI cost us, who uses it, and credits handed out. Revenue fills in once payments are connected. */
export function AiUsage() {
  const [range, setRange] = useState<(typeof RANGES)[number]['id']>('30');
  const [report, setReport] = useState<AiReport | null>(null);
  const days = RANGES.find((r) => r.id === range)!.days;
  const { error, loading } = useLoad(() => {
    const end = new Date(Date.now() + 60_000);
    return loadAiReport(new Date(end.getTime() - days * 864e5), end).then(setReport);
  }, `ai-report:${range}`);

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Usage and cost
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Cost is what Claude charged us (credits ÷ 10,000). Revenue from credit packs shows here once payments are connected.
        </ThemedText>
      </View>
      <ChipRow>
        {RANGES.map((r) => (
          <Pill key={r.id} label={r.label} selected={range === r.id} onPress={() => setRange(r.id)} />
        ))}
      </ChipRow>
      <ErrorText message={error} />
      {report && !loading ? (
        <>
          <StatGrid>
            <Stat label="Claude cost" value={usd(report.credits_spent)} note={`${formatCredits(report.credits_spent)} credits`} />
            <Stat label="Trip drafts" value={report.drafts} note={report.drafts ? `avg ${formatCredits(Math.round(report.draft_credits / report.drafts))} credits` : undefined} />
            <Stat label="Assistant questions" value={report.questions} note={report.questions ? `avg ${formatCredits(Math.round(report.question_credits / report.questions))} credits` : undefined} />
            <Stat label="People using AI" value={report.active_users} />
            <Stat label="Revenue (packs)" value={usd(0)} note={report.purchased ? `${formatCredits(report.purchased)} credits sold` : 'payments not connected'} />
            <Stat label="Credits given" value={formatCredits(report.trial_given + report.admin_given)} note={`trials ${formatCredits(report.trial_given)} · grants ${formatCredits(report.admin_given)}`} />
            <Stat label="Unused balances" value={formatCredits(report.balance_outstanding)} note={`up to ${usd(report.balance_outstanding)} if all used`} />
          </StatGrid>
          {report.daily.length ? <DailyBars data={report.daily.map((d) => ({ day: d.day, value: d.credits }))} label="credits spent" /> : null}
          {report.top_users.length ? (
            <View>
              <ThemedText type="smallBold">Top users</ThemedText>
              {report.top_users.map((u, n) => (
                <ListRow key={u.user_id} last={n === report.top_users.length - 1}>
                  <Link href={`/admin/users/${u.user_id}`} style={{ flex: 1 }}>
                    <ThemedText type="small">
                      {u.name ?? 'Unknown'}{' '}
                      <ThemedText type="small" themeColor="textSecondary">
                        {u.plan ?? ''}
                      </ThemedText>
                    </ThemedText>
                  </Link>
                  <ThemedText type="small" themeColor="textSecondary">
                    {u.drafts} drafts · {u.questions} questions · {formatCredits(u.credits)} credits · {usd(u.credits)}
                  </ThemedText>
                </ListRow>
              ))}
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              No AI use in this period yet.
            </ThemedText>
          )}
        </>
      ) : null}
      <AiFeedbackList days={days} />
    </Card>
  );
}

const KIND_LABEL = { draft: 'Trip draft', change: 'Draft change', assistant: 'Assistant', ask: 'Ask AI' } as const;
const MODEL_LABEL = (m: string | null) => (m ? m.replace('claude-', '').replace(/-(\d)-(\d)$/, ' $1.$2') : '');

/** An answer as it read: Ask AI's reply and the kinds of cards under it; other kinds as raw JSON. */
function answerText(a: unknown): string {
  const ask = a as { reply?: unknown; cards?: unknown } | null;
  if (ask && typeof ask.reply === 'string') {
    const cards = Array.isArray(ask.cards) ? ask.cards.filter((c) => c !== 'sources') : [];
    return `${ask.reply.slice(0, 3000)}${cards.length ? `\n\nCards: ${cards.join(', ')}` : '\n\nNo cards.'}`;
  }
  return JSON.stringify(a, null, 1).slice(0, 3000);
}

/** 👍 / 👎 on AI answers for the range, and the latest thumbs-down with what was asked and why. */
function AiFeedbackList({ days }: { days: number }) {
  const [data, setData] = useState<Awaited<ReturnType<typeof loadAiFeedback>> | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const { error } = useLoad(() => loadAiFeedback(new Date(Date.now() - days * 864e5)).then(setData), `ai-feedback:${days}`);
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Answer ratings</ThemedText>
      <ErrorText message={error} />
      {data ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            👍 {data.up} · 👎 {data.down}
            {data.up + data.down ? ` · ${Math.round((data.up / (data.up + data.down)) * 100)}% good` : ''} · {data.retries} Try again
          </ThemedText>
          {data.recent.map((f, n) => (
            <ListRow key={f.id} last={n === data.recent.length - 1}>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="small">
                  👎 {KIND_LABEL[f.kind]}
                  {f.regenerated ? ' · tried again' : ''} ·{' '}
                  <ThemedText type="small" themeColor="textSecondary">
                    {[MODEL_LABEL(f.model), new Date(f.createdAt).toLocaleDateString()].filter(Boolean).join(' · ')}
                  </ThemedText>
                </ThemedText>
                {f.prompt ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={open === f.id ? undefined : 2}>
                    Asked: {f.prompt}
                  </ThemedText>
                ) : null}
                {f.reason ? <ThemedText type="small">“{f.reason}”</ThemedText> : null}
                {open === f.id ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {answerText(f.answer)}
                  </ThemedText>
                ) : null}
              </View>
              <Action label={open === f.id ? 'Hide' : 'Answer'} onPress={() => setOpen(open === f.id ? null : f.id)} />
            </ListRow>
          ))}
          {!data.recent.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              No thumbs-down in this period.
            </ThemedText>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** A user's Travel credits on their admin page: balance, recent moves, and giving credits. */
export function AiUserCredits({ userId }: { userId: string }) {
  const theme = useTheme();
  const [data, setData] = useState<AiUser | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const { error } = useLoad(() => loadAiUser(userId).then(setData), `ai-user:${userId}:${version}`);
  const [grantError, setGrantError] = useState<string | null>(null);

  const grant = async () => {
    const n = Math.round(Number(amount));
    if (!n) return setGrantError('Enter a number of credits (negative to take some away).');
    setBusy(true);
    setGrantError(null);
    try {
      await grantAiCredits(userId, n, note.trim() || 'Admin grant');
      setDone(`${n > 0 ? 'Gave' : 'Took'} ${formatCredits(Math.abs(n))} credits.`);
      setAmount('');
      setNote('');
      setVersion((v) => v + 1);
    } catch (e) {
      setGrantError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const b = data?.balance;
  return (
    <Card style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Travel credits</ThemedText>
      <ErrorText message={error} />
      {data ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">
            {b
              ? `${formatCredits(b.monthly_left + b.extra)} left (${formatCredits(b.monthly_left)} plan credits${b.rollover_left ? `, ${formatCredits(b.rollover_left)} rolled over` : ''}, ${formatCredits(b.month_allowance)}/month + ${formatCredits(b.extra)} bought or given)`
              : 'Hasn’t opened the AI planner yet.'}{' '}
            · used {formatCredits(data.spent_30d)} in 30 days ({usd(data.spent_30d)}) · {formatCredits(data.spent_all)} all time ({usd(data.spent_all)})
          </ThemedText>
          {data.log.slice(0, 8).map((l, n) => (
            <ThemedText key={n} type="small" themeColor="textSecondary">
              <ThemedText type="small" style={{ color: l.delta > 0 ? Accent : undefined }}>
                {l.delta > 0 ? '+' : ''}
                {formatCredits(l.delta)}
              </ThemedText>{' '}
              · {l.note ?? l.reason} · {new Date(l.at).toLocaleDateString()}
            </ThemedText>
          ))}
        </>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' }}>
        <TextInput
          value={amount}
          onChangeText={(t) => setAmount(t.replace(/[^\d-]/g, ''))}
          placeholder="Credits, e.g. 5000"
          placeholderTextColor={theme.textSecondary}
          inputMode="numeric"
          accessibilityLabel="Credits to give"
          style={{ borderWidth: 1, borderRadius: 8, borderColor: theme.backgroundSelected, color: theme.text, paddingHorizontal: Spacing.two, paddingVertical: 6, width: 150 }}
        />
        <TextInput
          value={note}
          onChangeText={setNote}
          maxLength={200}
          placeholder="Note (e.g. support comp)"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Note for the credit grant"
          style={{ borderWidth: 1, borderRadius: 8, borderColor: theme.backgroundSelected, color: theme.text, paddingHorizontal: Spacing.two, paddingVertical: 6, flexGrow: 1, minWidth: 180 }}
        />
        <Action label={busy ? 'Saving…' : 'Give credits'} onPress={grant} />
      </View>
      <ErrorText message={grantError} />
      {done ? (
        <ThemedText type="small" style={{ color: Accent }}>
          {done}
        </ThemedText>
      ) : null}
    </Card>
  );
}
