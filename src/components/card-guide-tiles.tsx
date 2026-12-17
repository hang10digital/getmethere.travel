import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cardGuideHref, cardName, type CardGuide } from '@/lib/card-guides';
import { currentOffer, shortDate } from '@/lib/card-offers';
import { openApply } from '@/lib/card-links';
import { selectMyWallet, useStore } from '@/lib/store';
import { CARDS } from '@/lib/wallet';

import { LookLink } from './look-group';
import { ThemedText } from './themed-text';
import { Button, Grid } from './ui';
import { CardTile } from './wallet-ui';

const DAY = 86_400_000;

/** Whole days left until the end of an ISO date. */
function daysUntil(iso: string) {
  return Math.max(0, Math.floor((Date.parse(`${iso}T23:59:59`) - Date.now()) / DAY));
}

/**
 * Card guides as tiles: the card art, its name, the yearly fee, today's welcome offer and who it suits.
 * `offers` makes bigger tiles for offers with a deadline: the full offer, what it takes, the end date
 * and an Apply button, with nothing cut off.
 */
export function CardGuideTiles({ guides, offers }: { guides: CardGuide[]; offers?: boolean }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  if (offers) return <OfferTiles guides={guides} />;
  return (
    <Grid minWidth={260} max={3} rowGap={Spacing.three}>
      {guides.map((g) => {
        const card = CARDS.find((c) => c.id === g.id);
        if (!card) return null;
        const offer = currentOffer(g.id);
        return (
          <LookLink key={g.id} href={cardGuideHref(g.id)} look={{ kind: 'card', id: g.id, name: cardName(card), fee: g.fee, bestFor: g.bestFor, offer: offer ? `${offer.upTo ? 'Up to ' : ''}${offer.bonus}` : undefined, pros: g.pros.slice(0, 3), cons: g.cons.slice(0, 2) }}>
            <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
              <CardTile card={card} width={96} held={!!wallet?.cards.includes(g.id)} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <ThemedText type="smallBold" style={{ fontSize: 15 }} numberOfLines={2}>
                  {cardName(card)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {g.fee}
                  {offer ? (
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                      {` · ${offer.upTo ? 'Up to ' : ''}${offer.bonus}`}
                    </ThemedText>
                  ) : null}
                </ThemedText>
                <ThemedText type="small">
                  {g.bestFor}
                </ThemedText>
              </View>
            </Pressable>
          </LookLink>
        );
      })}
    </Grid>
  );
}

function OfferTiles({ guides }: { guides: CardGuide[] }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  return (
    <Grid minWidth={330} max={3} rowGap={Spacing.three}>
      {guides.map((g) => {
        const card = CARDS.find((c) => c.id === g.id);
        const offer = currentOffer(g.id);
        if (!card || !offer) return null;
        const left = offer.ends ? daysUntil(offer.ends) : null;
        return (
          <View key={g.id} style={[styles.offer, { borderColor: theme.backgroundSelected }]}>
            <Link href={cardGuideHref(g.id)} asChild>
              <Pressable style={styles.offerTop} accessibilityRole="link">
                <CardTile card={card} width={96} held={!!wallet?.cards.includes(g.id)} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                    {cardName(card)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {g.fee}
                  </ThemedText>
                </View>
              </Pressable>
            </Link>
            <View style={[styles.offerBox, { backgroundColor: `${Accent}1a` }]}>
              <ThemedText type="smallBold" style={{ color: Accent, fontSize: 16 }}>
                {offer.upTo ? 'Up to ' : ''}
                {offer.bonus}
              </ThemedText>
              <ThemedText type="small">{offer.spend}</ThemedText>
              {offer.ends ? (
                <ThemedText type="smallBold" style={{ fontSize: 13, marginTop: 2 }}>
                  Ends {shortDate(offer.ends)}
                  {left !== null ? ` · ${left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'} left`}` : ''}
                </ThemedText>
              ) : null}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Best for: {g.bestFor}
            </ThemedText>
            <View style={styles.offerActions}>
              <Button label="Apply ↗" size="sm" onPress={() => openApply(g.id, g.site)} />
              <Link href={cardGuideHref(g.id)} asChild>
                <Pressable accessibilityRole="link">
                  <ThemedText type="small" style={{ color: Accent }}>
                    Read the guide →
                  </ThemedText>
                </Pressable>
              </Link>
            </View>
          </View>
        );
      })}
    </Grid>
  );
}

const styles = StyleSheet.create({
  offer: { borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  offerTop: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center' },
  offerBox: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, gap: 2 },
  offerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, marginTop: 'auto' },
  tile: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: Spacing.three, height: '100%' },
});
