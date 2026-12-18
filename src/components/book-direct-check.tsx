import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Chip, ChipRow, Field, Row } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { directBack, GENIUS, HOTEL_EARN, ONE_KEY, pct } from '@/lib/hotel-booking-sites';

import { LineIcon } from './line-icon';

const num = (s: string) => Math.max(0, Number(s.replace(/[^\d.]/g, '')) || 0);
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;

/**
 * "Book direct or on a booking site?": room rate and nights → what the hotel's points are worth at base earn (our
 * values), against a Booking.com Genius discount and Expedia OneKeyCash. Data: hotel-booking-sites.ts.
 */
export function BookDirectCheck() {
  const theme = useTheme();
  const [rate, setRate] = useState('200');
  const [nights, setNights] = useState('3');
  const [program, setProgram] = useState<string>('marriott');
  const [genius, setGenius] = useState(1);
  const [tier, setTier] = useState('Blue');
  const room = num(rate) * num(nights);
  const back = directBack(program);
  const g = GENIUS.find((x) => x.level === genius) ?? GENIUS[0];
  const k = ONE_KEY.find((x) => x.tier === tier) ?? ONE_KEY[0];
  const p = HOTEL_EARN.find((h) => h.id === program) ?? HOTEL_EARN[0];
  const rows = [
    { icon: 'bed' as const, title: `Book direct with ${p.name}: points worth about ${usd(room * back)}`, text: `${p.perDollar} points a dollar at base earn, about ${pct(back)} back at our point values. Only direct stays count toward elite nights and status perks.` },
    { icon: 'tag' as const, title: `Booking.com Genius level ${g.level}: ${g.low === g.high ? usd(room * g.low) : `${usd(room * g.low)}–${usd(room * g.high)}`} off`, text: `${g.discount} off the room before taxes, on stays that offer it. ${g.perks}.` },
    { icon: 'wallet' as const, title: `Expedia One Key ${k.tier}: ${usd(room * k.back)} in OneKeyCash`, text: `${pct(k.back)} back to spend on a later booking.` },
  ];
  return (
    <View style={[styles.box, { borderColor: theme.backgroundSelected }]}>
      <ThemedText type="smallBold">Book direct or on a booking site?</ThemedText>
      <Row style={{ gap: Spacing.two, flexWrap: 'wrap' }}>
        <Field width={130} label="Room a night ($)" value={rate} onChangeText={setRate} keyboardType="decimal-pad" maxLength={6} />
        <Field width={94} label="Nights" value={nights} onChangeText={setNights} keyboardType="number-pad" maxLength={3} />
      </Row>
      <ChipRow>
        {HOTEL_EARN.map((h) => (
          <Chip key={h.id} label={h.name} selected={program === h.id} onPress={() => setProgram(h.id)} />
        ))}
      </ChipRow>
      <ChipRow>
        {GENIUS.map((x) => (
          <Chip key={x.level} label={`Genius ${x.level}`} selected={genius === x.level} onPress={() => setGenius(x.level)} />
        ))}
      </ChipRow>
      <ChipRow>
        {ONE_KEY.map((x) => (
          <Chip key={x.tier} label={`One Key ${x.tier}`} selected={tier === x.tier} onPress={() => setTier(x.tier)} />
        ))}
      </ChipRow>
      {room > 0
        ? rows.map((r) => (
            <View key={r.title} style={styles.line}>
              <LineIcon name={r.icon} color={theme.textSecondary} size={18} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <ThemedText type="smallBold">{r.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {r.text}
                </ThemedText>
              </View>
            </View>
          ))
        : null}
      <ThemedText type="small" themeColor="textSecondary">
        Compare the price on each site first: a lower rate somewhere can beat all of these.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, padding: Spacing.four, gap: Spacing.three },
  line: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start' },
});
