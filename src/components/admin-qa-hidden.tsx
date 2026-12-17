import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Action, ListRow, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago } from '@/lib/admin';
import { supabase } from '@/lib/supabase';

type Hidden = {
  kind: 'question' | 'answer';
  id: string;
  question_id: string;
  user_id: string;
  author: string | null;
  body: string;
  city_name: string;
  hidden_at: string;
  reports: number;
  reasons: string[] | null;
  author_hidden: number;
};

/**
 * Admin → Safety "Hidden Q&A": traveller questions and answers that readers' reports hid on their own (3
 * trusted reporters). Nothing needs doing: they stay hidden. Restore one that was reported unfairly, or
 * Keep hidden to close its reports. Writers with 2+ hidden posts can't post for a while anyway.
 */
export function AdminQaHidden() {
  const [rows, setRows] = useState<Hidden[]>([]);
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const { loading, error } = useLoad(async () => {
    if (!supabase) return;
    const { data, error: e } = await supabase.rpc('admin_qa_hidden');
    if (e) throw new Error(/admin_qa_hidden|schema cache/i.test(e.message) ? 'Run traveller-qa.sql to see hidden Q&A posts.' : e.message);
    setRows((data ?? []) as Hidden[]);
  }, `qa-hidden:${version}`);

  const decide = (r: Hidden, restore: boolean) => async () => {
    if (!supabase) return;
    const { error: e } = await supabase.rpc('admin_qa_decide', { p_kind: r.kind, p_id: r.id, p_restore: restore });
    setNote(e ? e.message : restore ? 'Restored: it shows again.' : 'Kept hidden and its reports closed.');
    setVersion((v) => v + 1);
  };

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Hidden Q&A posts
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Questions and answers hidden on their own after 3 trusted travellers reported them. Nothing to do unless one looks unfair.
        </ThemedText>
      </View>
      <ErrorText message={error ?? note} />
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : rows.length ? `${rows.length} hidden in the last 60 days` : 'Nothing hidden in the last 60 days.'}
      </ThemedText>
      <View>
        {rows.map((r, i) => (
          <ListRow key={`${r.kind}:${r.id}`} last={i === rows.length - 1}>
            <View style={{ flex: 1, gap: Spacing.half }}>
              <Row style={{ alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                <Link href={`/admin/users/${r.user_id}` as Href}>
                  <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                    {r.author || 'A traveller'}
                  </ThemedText>
                </Link>
                <Tag label={r.kind === 'question' ? 'Question' : 'Answer'} />
                {(r.reasons ?? []).map((why) => (
                  <Tag key={why} label={why} tone="danger" />
                ))}
                {r.author_hidden > 1 ? <Tag label={`${r.author_hidden} hidden posts`} tone="danger" /> : null}
              </Row>
              <ThemedText type="small" numberOfLines={3}>
                {r.body}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {`${r.city_name} · ${r.reports} ${r.reports === 1 ? 'report' : 'reports'} · hidden ${ago(r.hidden_at)}`}
              </ThemedText>
            </View>
            <Row style={{ gap: Spacing.three, alignItems: 'center' }}>
              <Action label="Restore" tone="accent" onPress={decide(r, true)} />
              <Action label="Keep hidden" onPress={decide(r, false)} />
            </Row>
          </ListRow>
        ))}
      </View>
    </Card>
  );
}
