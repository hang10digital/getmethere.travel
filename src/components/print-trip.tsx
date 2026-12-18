import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Attachment, attachmentUrl } from '@/lib/attachments';
import { costLabel, type ItemCost } from '@/lib/budget';
import { membersOf, RSVP_LABEL } from '@/lib/group';
import { osmDetails } from '@/lib/place-info';
import { printHtml } from '@/lib/print-html';
import { siteUrl } from '@/lib/share';
import { isPro, loadMyPlannerProfile, websiteLabel } from '@/lib/pro';
import { formatPhone } from '@/lib/phone';
import { type PrintBrand, type PrintFile, type PrintOptions, type PrintPlace, tripPrintHtml } from '@/lib/trip-print';
import type { ItineraryItem, Trip, User } from '@/lib/types';
import { useIsAdmin } from '@/lib/admin';
import { PRINT_PLANS } from '@/lib/plans';
import { selectCurrentUser, useStore } from '@/lib/store';

import { ItemSheet } from './item-sheet';
import { UpgradeCard } from './upgrade-card';
import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button, ErrorText } from './ui';

// Formats browsers can draw on paper (HEIC photos from iPhones can't be shown in most browsers).
const PRINTABLE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const withTimeout = <T,>(job: Promise<T>, ms: number): Promise<T | null> =>
  Promise.race([job.catch(() => null), new Promise<null>((done) => setTimeout(() => done(null), ms))]);

/** A typed location that's already a street address ("1500 Orange Ave, Coronado"), not just a town. */
const looksLikeAddress = (s: string | undefined) => !!s && /\d/.test(s) && s.includes(',');

/** Street address, phone and website for each stay, from OpenStreetMap (free), best effort and quick. */
async function lookUpStays(items: ItineraryItem[]): Promise<Record<string, PrintPlace>> {
  const stays = items.filter((i) => i.category === 'stay' && i.day).slice(0, 12);
  const found = await Promise.all(
    stays.map(async (s) => {
      const where = s.details.location?.trim();
      // An address saved on the plan wins; the lookup still fills in the phone and website.
      const own = s.details.address?.trim();
      if (looksLikeAddress(where)) return [s.id, { address: where }] as const;
      const info = await withTimeout(osmDetails([s.title, where].filter(Boolean).join(', ')), 5000);
      return [s.id, info ? { address: own || info.address, phone: info.phone, website: info.website } : own ? { address: own } : {}] as const;
    }),
  );
  return Object.fromEntries(found);
}

/** A pro planner's trip prints with their business name, logo and contact instead of ours. */
async function plannerBrand(trip: Trip, people: User[]): Promise<PrintBrand | undefined> {
  const owner = people.find((p) => p.id === trip.ownerId);
  if (!owner || !isPro(owner.plan)) return undefined;
  const pp = await withTimeout(loadMyPlannerProfile(owner.id), 4000);
  if (!pp?.businessName) return undefined;
  return { name: pp.businessName, logoUrl: pp.logoUrl, contact: [pp.contactEmail, formatPhone(pp.phone), websiteLabel(pp.website)].filter((x): x is string => !!x) };
}

/**
 * "Print or save as PDF" for a trip: a quiet link that opens a few choices, then builds a document from
 * the trip's data (not a print of the screen) and hands it to the browser's or phone's print dialog.
 * Prices and tickets are only offered to planners, as everywhere else.
 */
export function PrintTrip({
  trip,
  items,
  people,
  planner,
  costs,
  total,
  attachments,
}: {
  trip: Trip;
  items: ItineraryItem[];
  people: User[];
  planner: boolean;
  costs: ItemCost[];
  total: string | null;
  attachments: Attachment[];
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ideaCount = items.filter((i) => !i.day).length;
  const hasNotes = items.some((i) => i.details.notes?.trim());
  const myFiles = planner ? attachments : [];
  const ticketPhotos = myFiles.filter((a) => PRINTABLE.includes(a.mimeType)).length;
  const hasPrices = planner && costs.length > 0;
  const [options, setOptions] = useState<PrintOptions>({ ideas: false, prices: false, notes: true, emergency: true, ticketImages: true });
  const toggle = (k: keyof PrintOptions) => setOptions((o) => ({ ...o, [k]: !o[k] }));
  // Printing is paid (PRINT_PLANS). Like invites, one paid person is enough: you, or the trip's owner.
  const me = useStore(selectCurrentUser);
  const admin = useIsAdmin(me?.id);
  const owner = people.find((p) => p.id === trip.ownerId);
  const canPrint = !!admin || (!!me && PRINT_PLANS.includes(me.plan)) || (!!owner?.plan && PRINT_PLANS.includes(owner.plan));

  if (!items.length) return null;

  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      const members = membersOf(trip);
      const travellers = people
        .map((p) => {
          const m = members.find((x) => x.userId === p.id);
          return { p, rsvp: p.id === trip.ownerId ? 'going' : (m?.rsvp ?? 'going') };
        })
        .filter((x) => x.rsvp !== 'no')
        .map(({ p, rsvp }) => ({ id: p.id, name: p.name, note: rsvp === 'going' ? undefined : RSVP_LABEL[rsvp] }));
      const files: Record<string, PrintFile[]> = {};
      await Promise.all(
        myFiles.map(async (a) => {
          // Files kept on the trip itself (not on a plan) have no plan to print under.
          if (!a.itemId) return;
          const image = PRINTABLE.includes(a.mimeType);
          const url = image && options.ticketImages ? ((await withTimeout(attachmentUrl(a), 8000)) ?? undefined) : undefined;
          (files[a.itemId] ??= []).push({ name: a.name, image, url });
        }),
      );
      const prices: Record<string, string> = {};
      if (planner) for (const c of costs) prices[c.itemId] = costLabel(c);
      const places = await lookUpStays(items);
      const brand = await plannerBrand(trip, people);
      const html = tripPrintHtml({
        trip,
        items,
        travellers,
        options: { ...options, prices: hasPrices && options.prices, ticketImages: ticketPhotos > 0 && options.ticketImages, ideas: ideaCount > 0 && options.ideas },
        prices,
        total,
        files,
        places,
        link: siteUrl(`/trips/${trip.id}`).replace(/^https?:\/\//, ''),
        brand,
      });
      await printHtml(html, `${trip.title} itinerary`);
      setOpen(false);
    } catch (e) {
      setError((e as Error).message || "Couldn't make the printout. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const choices: { key: keyof PrintOptions; label: string; hint: string; show: boolean }[] = [
    { key: 'emergency', label: 'Emergency page', hint: 'Local emergency numbers, plus lines to write in contacts, insurance and passport numbers.', show: true },
    { key: 'notes', label: 'Notes', hint: 'The notes on each plan.', show: hasNotes },
    { key: 'ticketImages', label: 'Ticket photos', hint: `${ticketPhotos} ${ticketPhotos === 1 ? 'photo' : 'photos'} of tickets and boarding passes, one per page at the end.`, show: ticketPhotos > 0 },
    { key: 'ideas', label: 'Ideas', hint: `${ideaCount} ${ideaCount === 1 ? 'idea' : 'ideas'} not on a day yet.`, show: ideaCount > 0 },
    { key: 'prices', label: 'Prices', hint: "What each plan costs, and the total so far. Leave off if you're handing it to someone.", show: hasPrices },
  ];

  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={8} accessibilityRole="button" style={styles.link}>
        <LineIcon name="printer" color={theme.textSecondary} size={16} />
        <ThemedText type="small" themeColor="textSecondary">
          Print or save as PDF
        </ThemedText>
      </Pressable>
      {open ? (
        <ItemSheet onClose={() => !busy && setOpen(false)}>
          {!canPrint ? (
            <View style={[styles.card, { backgroundColor: theme.background }]}>
              <UpgradeCard
                icon="🖨️"
                plans="Traveller and up"
                title="Print or save this trip as a PDF"
                text="A paper copy in case your phone goes missing, ready to hand to family or keep offline."
                perks={['Every flight, stay and confirmation code on page one', 'The trip day by day, with addresses', 'Emergency numbers and ticket photos']}
              />
              <View style={styles.actions}>
                <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button">
                  <ThemedText type="small" themeColor="textSecondary">
                    Not now
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          ) : (
          <View style={[styles.card, { backgroundColor: theme.background }]}>
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
                Print this trip
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                A paper copy in case your phone goes missing: every flight, stay and confirmation code on the first page, then the trip day by
                day. Choose Save as PDF in the print window to keep a file.
              </ThemedText>
            </View>
            <View style={{ gap: Spacing.one }}>
              {choices
                .filter((c) => c.show)
                .map((c) => {
                  const on = options[c.key];
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => toggle(c.key)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      style={[styles.choice, { borderColor: theme.backgroundSelected }]}>
                      <View style={[styles.box, { borderColor: on ? Accent : theme.textSecondary, backgroundColor: on ? Accent : 'transparent' }]}>
                        {on ? <ThemedText style={styles.tick}>✓</ThemedText> : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <ThemedText type="smallBold">{c.label}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {c.hint}
                        </ThemedText>
                      </View>
                    </Pressable>
                  );
                })}
            </View>
            <ErrorText message={error} />
            <View style={styles.actions}>
              <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button" disabled={busy}>
                <ThemedText type="small" themeColor="textSecondary">
                  Cancel
                </ThemedText>
              </Pressable>
              <Button label={busy ? 'Getting it ready…' : 'Print or save as PDF'} onPress={go} disabled={busy} />
            </View>
          </View>
          )}
        </ItemSheet>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three, borderRadius: 20, padding: Spacing.four, width: '100%', maxWidth: 520, alignSelf: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, alignSelf: 'flex-start', paddingVertical: Spacing.one },
  choice: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', paddingVertical: Spacing.two, borderBottomWidth: 1 },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  tick: { color: '#ffffff', fontSize: 13, lineHeight: 16, fontWeight: '800' },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: Spacing.four },
});
