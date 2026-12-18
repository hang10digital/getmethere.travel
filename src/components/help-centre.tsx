import { Link, router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ListRow } from '@/components/admin-ui';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { StatusTag, UnreadDot } from '@/components/support-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Field, Grid } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { ago } from '@/lib/admin';
import { APP_HELP, helpArticlePath, HELP_GROUPS, helpTopicPath, matchAppHelp, syncProHelp, type AppHelp, type HelpGroup } from '@/lib/app-help';
import { siteSettings } from '@/lib/site-settings';
import { askInBubble } from '@/lib/ask-bubble';
import { myTickets, unreadForUser, type SupportTicket } from '@/lib/support';

/**
 * Pieces of the Help centre (/support): help articles come from the app help map (lib/app-help.ts, the same lines
 * Ask AI answers from), grouped into topics. The contact form lives on its own page, /support/contact.
 */

export const HELP_ICONS: Record<HelpGroup, LineIconName> = {
  trips: 'route',
  together: 'users',
  ai: 'lightbulb',
  profile: 'user',
  account: 'settings',
  flights: 'plane',
  points: 'wallet',
  alerts: 'bell',
  explore: 'compass',
  pros: 'tag',
};

export const helpGroup = (id: HelpGroup) => HELP_GROUPS.find((g) => g.id === id)!;
export const articlesIn = (id: HelpGroup) => {
  syncProHelp(siteSettings().pro_visible);
  return APP_HELP.filter((h) => h.group === id);
};

/** A help topic's icon in a soft disc. */
export function TopicIcon({ group, size = 18 }: { group: HelpGroup; size?: number }) {
  const theme = useTheme();
  const d = size + 18;
  return (
    <View style={[styles.disc, { width: d, height: d, borderRadius: d / 2, backgroundColor: theme.backgroundElement }]}>
      <LineIcon name={HELP_ICONS[group]} color={Accent} size={size} />
    </View>
  );
}

/** Every topic as a card: icon, name, what's in it, how many articles. */
export function TopicCards({ skip }: { skip?: HelpGroup }) {
  const theme = useTheme();
  const groups = HELP_GROUPS.filter((g) => g.id !== skip && articlesIn(g.id).length);
  return (
    <Grid minWidth={240} max={3} rowGap={Spacing.three}>
      {groups.map((g) => (
        <Link key={g.id} href={helpTopicPath(g.id) as Href} asChild>
          <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.topic, { borderColor: theme.backgroundSelected }])}>
            <TopicIcon group={g.id} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                {g.label.replace(/^✨ /, '')}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {g.note}
              </ThemedText>
              <ThemedText type="small" style={{ color: Accent, marginTop: 2 }}>
                {articlesIn(g.id).length} articles →
              </ThemedText>
            </View>
          </Pressable>
        </Link>
      ))}
    </Grid>
  );
}

/** One help article as a row: the question, and (optionally) the first line of the answer. */
export function ArticleRow({ help, preview, last }: { help: AppHelp; preview?: boolean; last?: boolean }) {
  const theme = useTheme();
  return (
    <Link href={helpArticlePath(help) as Href} asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([styles.article, !last && { borderBottomWidth: 1, borderColor: theme.backgroundSelected }])}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 15 }}>
            {help.ask}
          </ThemedText>
          {preview ? (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {help.how}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          →
        </ThemedText>
      </Pressable>
    </Link>
  );
}

/** A list of article rows. */
export function ArticleList({ items, preview }: { items: AppHelp[]; preview?: boolean }) {
  return (
    <View>
      {items.map((h, i) => (
        <ArticleRow key={h.id} help={h} preview={preview} last={i === items.length - 1} />
      ))}
    </View>
  );
}

const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '');

/**
 * Help centre search: the Ask AI matcher first (keyword phrases), then any article whose words contain every word
 * typed ("passport" finds Travel documents), so a search rarely comes back empty.
 */
export function searchHelp(q: string, max = 10): AppHelp[] {
  syncProHelp(siteSettings().pro_visible);
  const out = matchAppHelp(q, max).map((m) => m.help);
  const words = fold(q).split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (words.length) {
    for (const h of APP_HELP) {
      if (out.length >= max) break;
      if (out.includes(h)) continue;
      const text = fold([h.ask, h.title, h.how, h.where, ...h.keywords].join(' '));
      if (words.every((w) => text.includes(w))) out.push(h);
    }
  }
  return out;
}

/** Search box over every help article. Shows results once they type; `children` shows while it's empty. */
export function HelpSearch({ signedIn, children }: { signedIn: boolean; children?: React.ReactNode }) {
  const [query, setQuery] = useState('');
  const q = query.trim();
  const found = q ? searchHelp(q) : [];
  return (
    <View style={{ gap: Spacing.four }}>
      <Field label="Search help articles" value={query} onChangeText={setQuery} placeholder="e.g. share a trip, Known Traveler Number, delete account" maxLength={100} />
      {!q ? (
        children
      ) : found.length ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            {found.length === 1 ? '1 article' : `${found.length} articles`} for “{q}”
          </ThemedText>
          <ArticleList items={found} preview />
        </View>
      ) : (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">No articles for “{q}”</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Try other words, browse the topics{signedIn ? ', ' : ' or '}
            {signedIn ? (
              <>
                <ThemedText type="small" style={{ color: Accent }} onPress={() => askInBubble(q)}>
                  ask ✨ AI
                </ThemedText>{' '}
                (questions about the app are free) or{' '}
              </>
            ) : null}
            <Link href={`/support/contact?about=${encodeURIComponent(q)}` as Href}>
              <ThemedText type="small" style={{ color: Accent }}>
                contact support
              </ThemedText>
            </Link>
            .
          </ThemedText>
          <View style={{ marginTop: Spacing.three }}>
            <TopicCards />
          </View>
        </View>
      )}
    </View>
  );
}

/** "Still need help?": the way to a real person, at the end of help pages. */
export function ContactBand({ title = 'Still need help?', about }: { title?: string; about?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.band, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.disc, { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.background }]}>
        <LineIcon name="chat" color={Accent} size={20} />
      </View>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 240, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 17 }}>
          {title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Send us a question, a problem or an idea and a real person will get back to you.
        </ThemedText>
      </View>
      <Button label="Contact support" onPress={() => router.push((about ? `/support/contact?about=${encodeURIComponent(about)}` : '/support/contact') as Href)} />
    </View>
  );
}

/** Your support requests, newest first, each opening its conversation. Signed-in only. */
export function YourRequests({ userId, reloadKey = 0, max, onCount }: { userId: string; reloadKey?: number; max?: number; onCount?: (n: number) => void }) {
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const { error } = useLoad(async () => {
    const t = await myTickets(userId);
    setTickets(t);
    onCount?.(t.length);
  }, `${userId}-${reloadKey}`);
  const shown = max ? (tickets ?? []).slice(0, max) : (tickets ?? []);
  return (
    <View style={{ gap: Spacing.one }}>
      <ErrorText message={error} />
      {tickets && !tickets.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          Nothing yet. Anything you send shows up here with our replies.
        </ThemedText>
      ) : (
        <View>
          {shown.map((t, i) => (
            <Link key={t.id} href={`/support/${t.id}`} asChild>
              <Pressable>
                <ListRow last={i === shown.length - 1}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={styles.titleRow}>
                      {unreadForUser(t) ? <UnreadDot /> : null}
                      <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
                        {t.subject}
                      </ThemedText>
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      #{t.number} · {ago(t.last_message_at)}
                    </ThemedText>
                  </View>
                  <StatusTag status={t.status} />
                </ListRow>
              </Pressable>
            </Link>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  disc: { alignItems: 'center', justifyContent: 'center' },
  topic: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, borderWidth: 1, borderRadius: 14, height: '100%', alignItems: 'flex-start' },
  article: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.three },
  band: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.three, padding: Spacing.four, borderRadius: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
