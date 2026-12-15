import { Link } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ListRow, Tag } from '@/components/admin-ui';
import { ThemedText } from '@/components/themed-text';
import { Card, ErrorText, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { ago, loadSharedInboxes, type SharedInboxAccount } from '@/lib/admin';

/**
 * Admin → Safety "Shared inboxes": accounts made before email-aliases.sql that use the same inbox as another
 * account (mark@… and mark+1@…, or j.o.e@gmail.com and joe@gmail.com). Nothing is changed for them: they keep
 * signing in. New accounts like these are refused at sign-up. Suspend from the user page if one is abuse.
 */
export function AdminSharedInboxes() {
  const [rows, setRows] = useState<SharedInboxAccount[]>([]);
  const { loading, error } = useLoad(() => loadSharedInboxes().then(setRows), 'shared-inboxes');
  const groups = new Set(rows.map((r) => r.email_key)).size;

  return (
    <Card style={{ gap: Spacing.three }}>
      <View style={{ gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          Shared inboxes
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          One account per inbox: sign-ups with a “+” variant (you+1@…) or a dotted Gmail spelling of an existing account are turned away. These accounts were made before that rule and still work; the oldest in each group is the main one.
        </ThemedText>
      </View>
      <ErrorText message={error} />
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Loading…' : rows.length ? `${rows.length} accounts sharing ${groups} ${groups === 1 ? 'inbox' : 'inboxes'}` : 'No accounts share an inbox.'}
      </ThemedText>
      <View>
        {rows.map((r, i) => (
          <ListRow key={r.user_id} last={i === rows.length - 1}>
            <View style={{ flex: 1, gap: Spacing.half }}>
              <Row style={{ alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' }}>
                <Link href={`/admin/users/${r.user_id}`}>
                  <ThemedText type="smallBold" style={{ textDecorationLine: 'underline' }}>
                    {r.name || r.email}
                  </ThemedText>
                </Link>
                {r.grandfathered ? <Tag label="Extra account" tone="danger" /> : <Tag label="Main account" tone="accent" />}
              </Row>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                {`${r.email} · inbox ${r.email_key} · joined ${ago(r.created_at)}${r.last_sign_in_at ? ` · last signed in ${ago(r.last_sign_in_at)}` : ''}`}
              </ThemedText>
            </View>
          </ListRow>
        ))}
      </View>
    </Card>
  );
}
