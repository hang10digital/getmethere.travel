import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadAllPlaces, type PlaceListing } from '@/lib/api';
import { contentEdits, resetContent, useContentVersion } from '@/lib/site-content';
import { adminHidden, checkTravelPlace, HIDDEN_WHY, hiddenReason } from '@/lib/travel-place';

import { placeHref } from './place-card';
import { ThemedText } from './themed-text';
import { Button, Card, ErrorText } from './ui';

type Row = { key: string; name: string; why: string; hidden: boolean; admin: boolean };

const hrefOf = (key: string) => placeHref({ cityKey: key.split('/')[0], key: key.split('/').slice(1).join('/') });

/**
 * Everyday stops kept out of Explore (a barber, the gym, a friend's house): the places our rules hide,
 * and every place an admin hid or chose to show anyway. Hide or show a place from its own page.
 */
export function HiddenPlacesTool() {
  useContentVersion();
  const theme = useTheme();
  const [places, setPlaces] = useState<PlaceListing[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { loading } = useLoad(async () => setPlaces(await loadAllPlaces()), 'hidden-places');

  const edits = contentEdits('place');
  const rows = useMemo<Row[]>(() => {
    const out = new Map<string, Row>();
    for (const p of places) {
      const c = checkTravelPlace(p.title);
      if (!c.travel) out.set(p.key, { key: p.key, name: p.title, why: c.reason ?? '', hidden: true, admin: false });
    }
    for (const key of Object.keys(edits)) {
      const hidden = adminHidden(key);
      if (hidden === undefined) continue;
      const name = places.find((p) => p.key === key)?.title ?? key.split('/').slice(1).join('/');
      const { why, note } = hiddenReason(key);
      const reason = HIDDEN_WHY.find((w) => w.id === why)?.label.toLowerCase();
      const by = edits[key].hiddenBy === 'auto' ? 'hidden by the closed-place check' : 'hidden by an admin';
      out.set(key, { key, name, why: hidden ? `${reason ?? by}${note ? ` (${note})` : ''}` : 'shown by an admin', hidden, admin: true });
    }
    return [...out.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [places, edits]);

  const hiddenCount = rows.filter((r) => r.hidden).length;
  const undo = async (r: Row) => {
    setError(null);
    try {
      await resetContent('place', r.key, `Explore listing for ${r.name}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Card>
      <ThemedText type="smallBold">Hidden places</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Places that closed, stopped being a hotel, or are everyday stops (barbers, gyms, friends&apos; houses) stay on travellers&apos; own
        trips but don&apos;t show on city pages, hotel lists, search, the sitemap or Ask AI. Our rules spot everyday stops by Google&apos;s
        place type and by name. To hide or show one yourself, open its page and use the Admin strip under the photo.
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {loading ? 'Checking places…' : `${hiddenCount} hidden${rows.length > hiddenCount ? ` · ${rows.length - hiddenCount} shown by an admin` : ''}.`}
      </ThemedText>
      {rows.length ? <Button label={open ? 'Hide the list' : 'See the list'} variant="secondary" onPress={() => setOpen(!open)} /> : null}
      <ErrorText message={error} />
      {open ? (
        <View style={{ gap: Spacing.one }}>
          {rows.map((r) => (
            <View key={r.key} style={[styles.row, { borderColor: theme.backgroundSelected }]}>
              <View style={{ flex: 1 }}>
                <Link href={hrefOf(r.key)}>
                  <ThemedText type="small" style={{ fontWeight: '600' }}>
                    {r.name}
                  </ThemedText>
                </Link>
                <ThemedText type="small" themeColor="textSecondary">
                  {r.key.split('/')[0]} · {r.hidden ? 'Hidden' : 'Shown'}: {r.why}
                </ThemedText>
              </View>
              {r.admin ? <Button label="Use the rules" variant="secondary" onPress={() => void undo(r)} /> : null}
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.one },
});
