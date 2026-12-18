import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Accent, Spacing } from '@/constants/theme';
import { openPartner, type LinkSource } from '@/lib/affiliate';
import { kkdayLink, passLink, storageLink, transferLinks, type PartnerLink } from '@/lib/partner-links';

/**
 * Small pieces for the partner links in partner-links.ts: rides from the airport, luggage storage, city passes
 * and tours. All quiet on purpose: one secondary button at most, the rest plain links, never the first thing
 * on a page.
 */

/** "Book a ride into Lisbon": Welcome Pickups where they drive, then Kiwitaxi and GetTransfer. */
export function AirportRides({ city, country, source = 'airport' }: { city: string; country?: string; source?: LinkSource }) {
  const links = transferLinks(city, country);
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        <ThemedText type="small" style={{ fontWeight: '700' }}>
          Rather be met at arrivals?{' '}
        </ThemedText>
        Book a private ride into {city} ahead, at a fixed price. Worth it late at night, with kids or lots of bags.
      </ThemedText>
      <View style={styles.buttons}>
        {links.map((l, i) => (
          <Button key={l.partner} size="sm" variant={i ? 'tertiary' : 'secondary'} label={`${i ? l.label : `Book a ride · ${l.label}`} ↗`} onPress={() => openPartner(l.url, source)} />
        ))}
      </View>
    </View>
  );
}

/** One quiet line with a partner link at the end, e.g. "🧳 Early flight home? Leave your bags in Lisbon ↗". */
export function PartnerLine({ icon, lead, link, source }: { icon: string; lead: string; link: PartnerLink; source: LinkSource }) {
  return (
    <Pressable onPress={() => openPartner(link.url, source)} accessibilityRole="link" style={{ alignSelf: 'flex-start' }}>
      <ThemedText type="small" themeColor="textSecondary">
        {icon} {lead}{' '}
        <ThemedText type="smallBold" style={{ color: Accent }}>
          {link.label.includes(link.partner) ? link.label : `${link.label} with ${link.partner}`} ↗
        </ThemedText>
      </ThemedText>
    </Pressable>
  );
}

/** "🧳 Checked out but flying later? Luggage storage with Radical Storage ↗", only where they have bag drops. */
export function StorageLine({ city, country, source, airport }: { city: string; country?: string; source: LinkSource; airport?: boolean }) {
  const link = storageLink(city, country);
  if (!link) return null;
  const lead = airport ? `Long layover or early arrival? Leave your bags in ${city} and see the town.` : `Checked out but flying later? Leave your bags in ${city} for the day.`;
  return <PartnerLine icon="🧳" lead={lead} link={link} source={source} />;
}

/** "🎟️ Seeing a lot? Go City pass ↗" where Go City sells one, then KKday tours anywhere. */
export function PassAndToursLines({ city, country, source }: { city: string; country?: string; source: LinkSource }) {
  const pass = passLink(city, country);
  return (
    <View style={{ gap: Spacing.one }}>
      {pass ? <PartnerLine icon="🎟️" lead={`Seeing a lot of ${city}? One pass gets you into the top sights.`} link={pass} source={source} /> : null}
      <PartnerLine icon="🧭" lead="Day trips, food tours and classes:" link={kkdayLink(city)} source={source} />
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
