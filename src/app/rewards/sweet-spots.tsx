import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Rich } from '@/components/article-ui';
import { LineIcon, type LineIconName } from '@/components/line-icon';
import { SelectField } from '@/components/select-field';
import { RewardsTabs } from '@/components/rewards-tabs';
import { ThemedText } from '@/components/themed-text';
import { Grid, Screen, Segmented } from '@/components/ui';
import { MarkLogo } from '@/components/wallet-ui';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePageMeta } from '@/lib/page-meta';
import { fullName, rewardsById, rewardsHref, rewardsIcon, rewardsMark } from '@/lib/rewards';
import { BANK_SHORT, banksInto } from '@/lib/rewards-overviews';
import { REGION_LABELS, SWEET_SPOTS, SWEET_SPOTS_READ, TERMS, type Region, type SweetSpot } from '@/lib/sweet-spots';

const READ_DAY = new Date(`${SWEET_SPOTS_READ}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

type Kind = 'all' | 'flight' | 'hotel';
const REGIONS: Region[] = ['europe', 'asia', 'middle-east', 'hawaii', 'us', 'latin-america', 'africa'];

/**
 * Explore → Rewards → Sweet spots: awards where points go much further than usual, filterable by
 * flights or hotels and by region, each with the program, the price, the catch and which bank points
 * reach it.
 */
export default function SweetSpotsScreen() {
  usePageMeta({
    title: 'Points sweet spots',
    description: 'Award sweet spots where points and miles go furthest: business class to Japan and Europe, cheap domestic flights, Hawaii and hotel free nights, with prices and which points get you there.',
  });
  const theme = useTheme();
  const [kind, setKind] = useState<Kind>('all');
  const [region, setRegion] = useState<Region | null>(null);
  const shown = useMemo(() => SWEET_SPOTS.filter((s) => (kind === 'all' || s.kind === kind) && (!region || s.regions.includes(region) || s.regions.includes('anywhere'))), [kind, region]);

  return (
    <Screen>
      <RewardsTabs active="sweet-spots" intro={`${SWEET_SPOTS.length} awards where points go much further than usual. Every price was read on the pages listed under each one on ${READ_DAY}. Seats come and go, so treat them as ideas to search for.`} />
      <View style={[styles.toolbar, { backgroundColor: theme.backgroundElement }]}>
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="small" themeColor="textSecondary">
            Show
          </ThemedText>
          <Segmented
            accessibilityLabel="Flights or hotels"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'all', label: 'All' },
              { value: 'flight', label: 'Flights' },
              { value: 'hotel', label: 'Hotels' },
            ]}
          />
        </View>
        <SelectField<Region | 'any'>
          label="Going to"
          value={region ?? 'any'}
          onChange={(v) => setRegion(v === 'any' ? null : v)}
          options={[{ value: 'any', label: 'Anywhere' }, ...REGIONS.map((r) => ({ value: r, label: REGION_LABELS[r] }))]}
          width={180}
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.count}>
          {shown.length} sweet spot{shown.length === 1 ? '' : 's'}
        </ThemedText>
      </View>
      <Grid minWidth={320} max={2} rowGap={Spacing.three}>
        {shown.map((s) => (
          <SpotCard key={s.id} s={s} />
        ))}
      </Grid>
      {shown.length === 0 ? <ThemedText themeColor="textSecondary">Nothing here for that region yet.</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">
        To find the seats, use an award search tool or the program’s own calendar. Our{' '}
        <Link href="/flights/points">
          <ThemedText type="small" style={{ color: Accent }}>points deals</ThemedText>
        </Link>{' '}
        page links to the best ones.
      </ThemedText>
    </Screen>
  );
}

function SpotCard({ s }: { s: SweetSpot }) {
  const theme = useTheme();
  const r = rewardsById(s.program);
  const banks = banksInto(s.program);
  return (
    <View style={[styles.card, { borderColor: theme.backgroundSelected }]}>
      <View style={styles.head}>
        {r ? <MarkLogo mark={rewardsIcon(r)} size={40} /> : null}
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <ThemedText type="smallBold" style={{ fontSize: 17, lineHeight: 22 }}>
            {s.title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[r ? `Book with ${fullName(r)}` : '', s.kind === 'flight' && s.cabin !== 'Any' ? s.cabin : '', ...s.regions.filter((x) => x !== 'anywhere').map((x) => REGION_LABELS[x])].filter(Boolean).join(' · ')}
          </ThemedText>
        </View>
      </View>
      <View style={[styles.price, { backgroundColor: `${Accent}14` }]}>
        <ThemedText type="smallBold" style={{ color: Accent, fontSize: 18, lineHeight: 24 }}>
          {s.price}
        </ThemedText>
        {s.terms?.map((t) => (
          <ThemedText key={t} type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
            ⓘ {TERMS[t]}
          </ThemedText>
        ))}
      </View>
      <Rich text={s.why} small />
      {s.tip ? <Line icon="lightbulb" color={Accent} label="Tip" text={s.tip} /> : null}
      {s.watch ? <Line icon="info" color="#C7791A" label="Watch for" text={s.watch} /> : null}
      <SpotSources spot={s} />
      <View style={[styles.foot, { borderTopColor: theme.backgroundSelected }]}>
        <View style={styles.banks}>
          {banks.length ? (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              Move points from
            </ThemedText>
          ) : null}
          {banks.length ? (
            banks.map((b) => {
              const bank = rewardsById(b.bank);
              return (
                <View key={b.bank} style={styles.bank}>
                  {bank ? <MarkLogo mark={rewardsMark(bank)} size={18} /> : null}
                  <ThemedText type="small" style={{ fontSize: 12 }}>
                    {BANK_SHORT[b.bank]} {b.ratio}
                  </ThemedText>
                </View>
              );
            })
          ) : (
            <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
              No bank points move here
            </ThemedText>
          )}
        </View>
        {r ? (
          <Link href={rewardsHref(r.id)} style={{ flexShrink: 0 }}>
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }} numberOfLines={1}>
              Guide →
            </ThemedText>
          </Link>
        ) : null}
      </View>
    </View>
  );
}

function SpotSources({ spot }: { spot: SweetSpot }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
          {open ? '▾' : '▸'} Sources ({spot.sources.length}), read {READ_DAY}
        </ThemedText>
      </Pressable>
      {open
        ? spot.sources.map((src) => (
            <Pressable key={src.url} onPress={() => Linking.openURL(src.url)} accessibilityRole="link">
              <ThemedText type="small" style={{ color: Accent, fontSize: 12 }}>
                {src.label}
              </ThemedText>
            </Pressable>
          ))
        : null}
    </View>
  );
}

function Line({ icon, color, label, text }: { icon: LineIconName; color: string; label: string; text: string }) {
  return (
    <View style={styles.line}>
      <LineIcon name={icon} color={color} size={16} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Rich text={`**${label}:** ${text}`} small />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: Spacing.three, borderRadius: 16, padding: Spacing.three },
  count: { marginLeft: 'auto', paddingBottom: 12 },
  card: { borderWidth: 1, borderRadius: 16, padding: Spacing.four, gap: Spacing.three, height: '100%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  price: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
  foot: { borderTopWidth: 1, paddingTop: Spacing.three, marginTop: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  banks: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.three, rowGap: 6, flexShrink: 1 },
  bank: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
