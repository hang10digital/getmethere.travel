import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { cardGuideHref, cardName, type CardGuide } from '@/lib/card-guides';
import { currentOffer } from '@/lib/card-offers';
import { selectMyWallet, useStore } from '@/lib/store';
import { CARDS } from '@/lib/wallet';

import { ThemedText } from './themed-text';
import { Grid } from './ui';
import { CardTile } from './wallet-ui';

/** Card guides as tiles: the card art, its name, the yearly fee, today's welcome offer and who it suits. */
export function CardGuideTiles({ guides }: { guides: CardGuide[] }) {
  const theme = useTheme();
  const wallet = useStore(selectMyWallet);
  return (
    <Grid minWidth={260} max={3} rowGap={Spacing.three}>
      {guides.map((g) => {
        const card = CARDS.find((c) => c.id === g.id);
        if (!card) return null;
        const offer = currentOffer(g.id);
        return (
          <Link key={g.id} href={cardGuideHref(g.id)} asChild>
            <Pressable style={StyleSheet.flatten([styles.tile, { borderColor: theme.backgroundSelected }])}>
              <CardTile card={card} width={96} held={!!wallet?.cards.includes(g.id)} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <ThemedText type="smallBold" style={{ fontSize: 15 }} numberOfLines={1}>
                  {cardName(card)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                  {g.fee}
                  {offer ? (
                    <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                      {` · ${offer.upTo ? 'Up to ' : ''}${offer.bonus}`}
                    </ThemedText>
                  ) : null}
                </ThemedText>
                <ThemedText type="small" numberOfLines={2}>
                  {g.bestFor}
                </ThemedText>
              </View>
            </Pressable>
          </Link>
        );
      })}
    </Grid>
  );
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', gap: Spacing.three, alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: Spacing.three, height: '100%' },
});
