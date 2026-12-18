import { Image } from '@/components/image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { useIsAdmin } from '@/lib/admin';
import { adminSetPlacePhoto, type PlaceToRemember } from '@/lib/api';
import { AIRPORTS, BUILT_IN_LOUNGES, loungeDetails, newLoungeId, type Lounge, type LoungeEdit } from '@/lib/lounges';
import { contentEdits, pickSitePhoto, resetContent, saveContent } from '@/lib/site-content';
import { exactHotelUrl, isBookingHotelUrl, ticketsUrl } from '@/lib/affiliate';
import { isTiqetsUrl, stayBooking, stayBookingEdit } from '@/lib/place-booking';
import { selectCurrentUser, useStore } from '@/lib/store';
import { adminHidden, checkTravelPlace, HIDDEN_WHY, hiddenReason, type HiddenWhy } from '@/lib/travel-place';
import { NETWORK_NAMES, type Network } from '@/lib/wallet';

import { useSwipeDown } from './swipe-sheet';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Field, Row } from './ui';
import { isFreePhoto } from '@/lib/stored-place-photos';

/** Whether the signed-in person is a site admin (false while checking). */
export function useAdmin() {
  const user = useStore(selectCurrentUser);
  return useIsAdmin(user?.id) === true;
}

/** A small "Edit" pill for public pages. Renders nothing for anyone who isn't an admin. */
export function AdminEditButton({ label = 'Edit', onPress }: { label?: string; onPress: () => void }) {
  const admin = useAdmin();
  const theme = useTheme();
  if (!admin) return null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={6}
      style={[styles.editPill, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <ThemedText type="small" style={{ fontWeight: '600' }}>
        ✎ {label}
      </ThemedText>
    </Pressable>
  );
}

/** A panel that slides over the page: on the right on desktop, full width on phones. */
export function EditSheet({ title, note, onClose, children, kicker = 'ADMIN' }: { title: string; note?: string; onClose: () => void; children: ReactNode; kicker?: string }) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const swipe = useSwipeDown(onClose, !wide);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, wide ? styles.backdropWide : null]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View ref={swipe} style={[styles.sheet, { backgroundColor: theme.background }, wide ? styles.sheetWide : styles.sheetPhone, edge]}>
          <View style={styles.sheetHead}>
            <View style={{ flex: 1 }}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
                {kicker}
              </ThemedText>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                {title}
              </ThemedText>
            </View>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
              <ThemedText style={{ fontSize: 22 }} themeColor="textSecondary">
                ×
              </ThemedText>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>
            {note ? (
              <ThemedText type="small" themeColor="textSecondary">
                {note}
              </ThemedText>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A photo with Upload / paste a link / Remove. `fallback` is what shows when none is set. */
export function PhotoField({
  url,
  onChange,
  folder,
  fallback,
}: {
  url: string;
  onChange: (url: string) => void;
  folder: string;
  fallback?: string;
}) {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = url || fallback;
  const upload = async () => {
    setBusy(true);
    setError(null);
    try {
      const got = await pickSitePhoto(folder);
      if (got) onChange(got);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="smallBold">Photo</ThemedText>
      <View style={[styles.preview, { backgroundColor: theme.backgroundElement }]}>
        {shown ? <Image source={{ uri: shown }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
        {!url ? (
          <View style={styles.previewTag}>
            <ThemedText type="small" style={{ color: '#fff', fontSize: 11 }}>
              {shown ? 'Found automatically' : 'No photo'}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <Row style={{ alignItems: 'center' }}>
        <Button label={busy ? 'Uploading…' : 'Upload photo'} variant="secondary" onPress={upload} disabled={busy} />
        {url ? (
          <Pressable onPress={() => onChange('')} hitSlop={6}>
            <ThemedText type="small" themeColor="textSecondary">
              {fallback ? 'Use the automatic photo' : 'Remove photo'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
      <Field
        label="Or paste a photo link"
        value={url.startsWith('data:') ? '' : url}
        onChangeText={(v) => onChange(v.trim())}
        placeholder="https://…"
        autoCapitalize="none"
      />
      <ErrorText message={error} />
    </View>
  );
}

const ALL_NETWORKS = Object.keys(NETWORK_NAMES) as Network[];

/**
 * Edit a lounge (or add one when `lounge` is null): photo, name, terminal, hours, about, amenities,
 * who gets in, and whether it's shown. Only the fields that differ from the built-in lounge are stored.
 */
export function LoungeEditor({ lounge, autoPhoto, onClose }: { lounge: Lounge | null; autoPhoto?: string; onClose: () => void }) {
  const builtIn = lounge ? BUILT_IN_LOUNGES.find((l) => l.id === lounge.id) : undefined;
  const saved = (lounge ? (contentEdits('lounge')[lounge.id] as LoungeEdit | undefined) : undefined) ?? {};
  const base = builtIn ? loungeDetails(builtIn) : undefined;
  const now = lounge ? loungeDetails(lounge) : undefined;

  const [airport, setAirport] = useState(lounge?.airport ?? AIRPORTS[0].code);
  const [name, setName] = useState(lounge?.name ?? '');
  const [terminal, setTerminal] = useState(lounge?.terminal ?? '');
  const [where, setWhere] = useState(saved.where ?? '');
  const [photo, setPhoto] = useState(saved.photo_url ?? '');
  const [credit, setCredit] = useState(saved.photo_credit ?? '');
  const [hours, setHours] = useState(saved.hours ?? (builtIn ? '' : (now?.hours ?? '')));
  const [about, setAbout] = useState(saved.about ?? (builtIn ? '' : (now?.about ?? '')));
  const [amenities, setAmenities] = useState((saved.amenities ?? (builtIn ? [] : (now?.amenities ?? []))).join(', '));
  const [ticket, setTicket] = useState(lounge?.ticket ?? '');
  const [networks, setNetworks] = useState<Network[]>(lounge?.networks ?? []);
  const [hidden, setHidden] = useState(!!saved.hidden);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isNew = !lounge;
  const added = isNew || !!saved.added;
  const id = lounge?.id ?? newLoungeId(airport, name || 'lounge', terminal || 'terminal');
  const label = `${name || 'Lounge'} (${airport})`;

  const save = async () => {
    if (!name.trim() || !terminal.trim()) return setError('Add a name and terminal.');
    if (photo && !/^(https:\/\/|data:image\/)/.test(photo)) return setError('Photo links must start with https://');
    if (isNew && BUILT_IN_LOUNGES.some((l) => l.id === id)) return setError('That lounge is already on the list.');
    const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const list = amenities
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);
    const edit: LoungeEdit = {};
    if (added) Object.assign(edit, { added: true, airport });
    if (added || name.trim() !== builtIn?.name) edit.name = name.trim();
    if (added || terminal.trim() !== builtIn?.terminal) edit.terminal = terminal.trim();
    if (where.trim()) edit.where = where.trim();
    if (photo) edit.photo_url = photo;
    if (photo && credit.trim()) edit.photo_credit = credit.trim();
    if (hours.trim() && hours.trim() !== base?.hours) edit.hours = hours.trim();
    if (about.trim() && about.trim() !== base?.about) edit.about = about.trim();
    if (list.length && !same(list, base?.amenities)) edit.amenities = list;
    if (added || !same(ticket.trim() || undefined, builtIn?.ticket)) edit.ticket = ticket.trim();
    if (added || !same(networks, builtIn?.networks ?? [])) edit.networks = networks;
    if (hidden) edit.hidden = true;
    setBusy(true);
    setError(null);
    try {
      if (!added && Object.keys(edit).length === 0) await resetContent('lounge', id, label);
      else await saveContent('lounge', id, edit as Record<string, unknown>, label);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      await resetContent('lounge', id, label);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <EditSheet
      title={isNew ? 'Add a lounge' : `Edit ${lounge.name}`}
      note={isNew ? undefined : 'Leave a field blank to keep the standard text. Changes show for everyone as soon as you save.'}
      onClose={onClose}>
      {isNew ? (
        <View style={{ gap: Spacing.one }}>
          <ThemedText type="smallBold">Airport</ThemedText>
          <Row>
            {AIRPORTS.map((a) => (
              <Chip key={a.code} label={a.code} selected={a.code === airport} onPress={() => setAirport(a.code)} />
            ))}
          </Row>
        </View>
      ) : null}
      <PhotoField url={photo} onChange={setPhoto} folder="lounges" fallback={autoPhoto} />
      {photo ? <Field label="Photo credit (optional)" value={credit} onChangeText={setCredit} placeholder="e.g. Photo: Chase" /> : null}
      <Field label="Name" value={name} onChangeText={setName} />
      <Field label="Terminal" value={terminal} onChangeText={setTerminal} placeholder="e.g. Terminal 2" />
      <Field
        label="Exact location (shown as checked)"
        value={where}
        onChangeText={setWhere}
        placeholder={builtIn?.where ?? 'e.g. Past security, upstairs near Gate 45'}
      />
      <Field label="Hours" value={hours} onChangeText={setHours} placeholder={base?.hours ?? 'e.g. 5 AM to 11 PM daily'} />
      <Field label="About" value={about} onChangeText={setAbout} placeholder={base?.about} multiline numberOfLines={4} />
      <Field label="Amenities, separated by commas" value={amenities} onChangeText={setAmenities} placeholder={base?.amenities.join(', ')} />
      <View style={{ gap: Spacing.one }}>
        <ThemedText type="smallBold">Memberships and cards that get you in</ThemedText>
        <Row>
          {ALL_NETWORKS.map((n) => (
            <Chip
              key={n}
              label={NETWORK_NAMES[n]}
              selected={networks.includes(n)}
              onPress={() => setNetworks(networks.includes(n) ? networks.filter((x) => x !== n) : [...networks, n])}
            />
          ))}
        </Row>
      </View>
      <Field label="Who else gets in, by ticket (optional)" value={ticket} onChangeText={setTicket} placeholder="e.g. Business class on a oneworld flight" />
      {!isNew ? (
        <Pressable onPress={() => setHidden(!hidden)} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: hidden }}>
          <ThemedText>{hidden ? '☑' : '☐'}</ThemedText>
          <ThemedText type="small">Hide this lounge from the site</ThemedText>
        </Pressable>
      ) : null}
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Button label={busy ? 'Saving…' : isNew ? 'Add lounge' : 'Save'} onPress={save} disabled={busy} />
        {!isNew && Object.keys(saved).length ? (
          <Pressable onPress={reset} disabled={busy} hitSlop={6}>
            <ThemedText type="small" themeColor="textSecondary">
              {saved.added ? 'Delete this lounge' : 'Undo all my changes'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
    </EditSheet>
  );
}

/** Whether a stored place photo was chosen by an admin rather than found on Wikipedia. */
export const isChosenPhoto = (url: string | undefined) => !!url && !isFreePhoto(url);

/**
 * Change a place's photo (hotels, sights, restaurants). It's stored on the shared place, so it shows on
 * the place page and on every card for it. Clearing it lets the site find one on Wikipedia again.
 */
export function PlacePhotoEditor({
  place,
  current,
  cardKey,
  onClose,
}: {
  place: Omit<PlaceToRemember, 'googlePlaceId'>;
  current?: { url: string; credit?: string };
  cardKey?: string;
  onClose: () => void;
}) {
  const chosen = isChosenPhoto(current?.url);
  const [photo, setPhoto] = useState(chosen ? (current?.url ?? '') : '');
  const [credit, setCredit] = useState(chosen ? (current?.credit ?? '') : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (photo && !/^(https:\/\/|data:image\/)/.test(photo)) return setError('Photo links must start with https://');
    setBusy(true);
    setError(null);
    try {
      await adminSetPlacePhoto(place, photo ? { url: photo, credit: credit.trim() || undefined } : null, cardKey);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <EditSheet
      title={`Photo of ${place.name}`}
      note="This photo shows on the place page and on every card for this place, for everyone."
      onClose={onClose}>
      <PhotoField url={photo} onChange={setPhoto} folder="places" fallback={chosen ? undefined : current?.url} />
      {photo ? <Field label="Photo credit (optional)" value={credit} onChangeText={setCredit} placeholder="e.g. Photo: Hotel del Coronado" /> : null}
      <ErrorText message={error} />
      <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
    </EditSheet>
  );
}

/**
 * Fix a place's booking link, for everyone and everywhere it shows (site_content, kind 'place-booking').
 * - Hotels: Stay22 matches by name, so a renamed hotel can land on a different one. Give the name
 *   booking sites use now, or mark it as not on booking sites (hides See prices, suggests booking direct).
 * - Things to do: paste the exact Tiqets ticket page (adds or replaces a catalog match), or mark it as having no
 *   tickets (hides the link).
 */
export function PlaceBookingEditor({
  kind,
  placeKey,
  name,
  town,
  onClose,
}: {
  kind: 'stay' | 'tickets';
  placeKey: string;
  name: string;
  town?: string;
  onClose: () => void;
}) {
  const stay = kind === 'stay';
  const saved = stayBookingEdit(placeKey);
  const [bookAs, setBookAs] = useState(saved.bookAs ?? '');
  const [hotelPage, setHotelPage] = useState(saved.bookingUrl ?? '');
  const [page, setPage] = useState(saved.ticketsUrl ?? '');
  const [off, setOff] = useState(!!saved.off);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = `${stay ? 'Booking' : 'Tickets'} for ${name}`;
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  const save = () => {
    if (!stay && !off && page.trim() && !isTiqetsUrl(page)) return setError('Paste a Tiqets page link, starting https://www.tiqets.com/');
    if (stay && !off && hotelPage.trim() && !isBookingHotelUrl(hotelPage)) return setError('Paste the hotel’s Booking.com page, like https://www.booking.com/hotel/us/….html');
    return run(async () => {
      const data: Record<string, unknown> = {};
      if (off) data.off = true;
      else if (stay) {
        if (hotelPage.trim()) data.bookingUrl = hotelPage.trim().split('?')[0];
        if (bookAs.trim() && bookAs.trim() !== name) data.bookAs = bookAs.trim();
      }
      else if (!stay && page.trim()) data.ticketsUrl = page.trim();
      if (Object.keys(data).length) await saveContent('place-booking', placeKey, data, label);
      else if (Object.keys(saved).length) await resetContent('place-booking', placeKey, label);
    });
  };
  // What the button would open with what's typed here, to check before saving.
  const test = stay
    ? isBookingHotelUrl(hotelPage)
      ? exactHotelUrl(hotelPage)
      : stayBooking({ name: bookAs.trim() || name, where: town, placeKey: '' })?.url
    : isTiqetsUrl(page)
      ? page.trim()
      : ticketsUrl([name, town].filter(Boolean).join(' '));
  return (
    <EditSheet
      title={label}
      note={
        stay
          ? 'See prices asks Stay22 to find this hotel by name, which can land on a search list or, for a few names, the wrong place. Paste the hotel’s Booking.com page to open exactly that hotel (we still earn through Stay22). It applies everywhere this hotel has a See prices link.'
          : 'A tickets button only shows when this place has a real ticket page: one we matched from Tiqets, or one you paste here. Paste the exact Tiqets ticket page to add or replace it (we still earn the commission). It applies everywhere this place shows.'
      }
      onClose={onClose}>
      {stay ? (
        <>
          <Field
            label="Booking.com hotel page (best: opens exactly this hotel)"
            value={hotelPage}
            onChangeText={setHotelPage}
            placeholder="https://www.booking.com/hotel/us/….html"
            autoCapitalize="none"
            editable={!off}
          />
          <Field label="Or the name on booking sites (optional)" value={bookAs} onChangeText={setBookAs} placeholder={name} editable={!off && !hotelPage.trim()} />
        </>
      ) : (
        <Field
          label="Tiqets ticket page (optional)"
          value={page}
          onChangeText={setPage}
          placeholder="https://www.tiqets.com/en/…"
          autoCapitalize="none"
          editable={!off}
        />
      )}
      {!off && test ? (
        <Pressable onPress={() => Linking.openURL(test)} hitSlop={6} accessibilityRole="link">
          <ThemedText type="small" style={{ fontWeight: '600' }}>
            {stay || isTiqetsUrl(page) ? 'Test the link ↗' : 'Search Tiqets for it ↗'}
          </ThemedText>
        </Pressable>
      ) : null}
      <Pressable onPress={() => setOff(!off)} style={styles.check} accessibilityRole="checkbox" accessibilityState={{ checked: off }}>
        <ThemedText>{off ? '☑' : '☐'}</ThemedText>
        <ThemedText type="small">
          {stay ? 'Not on booking sites: hide See prices and suggest booking direct' : 'No tickets for this place: hide the tickets button'}
        </ThemedText>
      </Pressable>
      <ErrorText message={error} />
      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Button label={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} />
        {Object.keys(saved).length ? (
          <Pressable onPress={() => run(() => resetContent('place-booking', placeKey, label))} disabled={busy} hitSlop={6}>
            <ThemedText type="small" themeColor="textSecondary">
              {stay ? 'Match by its name again' : 'Undo my changes'}
            </ThemedText>
          </Pressable>
        ) : null}
      </Row>
    </EditSheet>
  );
}

/**
 * Admin tools for one place, in a quiet strip under the place's hero: hide it from the site (with a reason,
 * e.g. closed or now condos), change its photo, fix its booking or tickets link, and a link to every hidden
 * place. Renders nothing for anyone who isn't an admin.
 */
export function AdminPlaceBar({
  placeKey,
  name,
  town,
  booking,
  onEditPhoto,
}: {
  placeKey: string;
  name: string;
  town?: string;
  /** Which booking editor fits: hotels get Booking, things to do get Tickets. */
  booking?: 'stay' | 'tickets';
  onEditPhoto?: () => void;
}) {
  const admin = useAdmin();
  const theme = useTheme();
  const [sheet, setSheet] = useState<'hide' | 'booking' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!admin) return null;
  const choice = adminHidden(placeKey);
  const rules = checkTravelPlace(name);
  const hidden = choice ?? !rules.travel;
  const { why, note } = hiddenReason(placeKey);
  const whyLabel = choice ? (HIDDEN_WHY.find((w) => w.id === why)?.label ?? 'hidden by an admin') : choice === undefined ? rules.reason : null;
  const label = `Explore listing for ${name}`;
  // Show again: clear the admin's row when the rules list it anyway, else save "shown".
  const show = async () => {
    setBusy(true);
    setError(null);
    try {
      if (rules.travel) await resetContent('place', placeKey, label);
      else await saveContent('place', placeKey, { hidden: false }, label);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return (
    <View style={[styles.adminBar, { borderColor: hidden ? '#D93F3F' : theme.backgroundSelected, backgroundColor: theme.backgroundElement }]}>
      <View style={styles.adminBarRow}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.kicker}>
          ADMIN
        </ThemedText>
        {hidden ? (
          <ThemedText type="small" style={{ color: '#D93F3F', fontWeight: '600', flexShrink: 1 }}>
            Hidden from the site{whyLabel ? `: ${whyLabel}` : ''}
            {note ? ` (${note})` : ''}. Only admins can open this page.
          </ThemedText>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
            Listed on the site.
          </ThemedText>
        )}
      </View>
      <View style={styles.adminBarRow}>
        {hidden ? (
          <Button size="sm" variant="secondary" label={busy ? 'Saving…' : 'Show on the site'} onPress={() => (busy ? undefined : void show())} />
        ) : (
          <Button size="sm" variant="dangerOutline" label="Hide from the site…" onPress={() => setSheet('hide')} />
        )}
        {hidden && choice ? <Button size="sm" variant="tertiary" label="Change reason" onPress={() => setSheet('hide')} /> : null}
        {onEditPhoto ? <Button size="sm" variant="secondary" icon="✎" label="Change photo" onPress={onEditPhoto} /> : null}
        {booking ? <Button size="sm" variant="secondary" icon="✎" label={booking === 'stay' ? 'Booking link' : 'Tickets link'} onPress={() => setSheet('booking')} /> : null}
        <Pressable onPress={() => router.push('/admin/content')} hitSlop={6} accessibilityRole="link">
          <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }}>
            All hidden places
          </ThemedText>
        </Pressable>
      </View>
      <ErrorText message={error} />
      {sheet === 'hide' ? <HidePlaceSheet placeKey={placeKey} name={name} onClose={() => setSheet(null)} /> : null}
      {sheet === 'booking' && booking ? <PlaceBookingEditor kind={booking} placeKey={placeKey} name={name} town={town} onClose={() => setSheet(null)} /> : null}
    </View>
  );
}

/**
 * Hide a place from the whole site with a reason. It leaves city pages, hotel lists, similar-hotel rows,
 * search, the sitemap and Ask AI; travellers who already have it on a trip keep it there.
 */
function HidePlaceSheet({ placeKey, name, onClose }: { placeKey: string; name: string; onClose: () => void }) {
  const saved = hiddenReason(placeKey);
  const [why, setWhy] = useState<HiddenWhy>(saved.why ?? 'closed');
  const [note, setNote] = useState(saved.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (why === 'other' && !note.trim()) return setError('Say why in the note.');
    setBusy(true);
    setError(null);
    try {
      const data: Record<string, unknown> = { hidden: true, why, hiddenBy: 'admin' };
      if (note.trim()) data.note = note.trim().slice(0, 200);
      await saveContent('place', placeKey, data, `Explore listing for ${name}`);
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <EditSheet
      title={`Hide ${name}`}
      note="It leaves city pages, hotel lists, similar places, search, the sitemap and Ask AI. Travellers who already have it on a trip keep it there. You can show it again from this page or Admin → Content."
      onClose={onClose}>
      <ThemedText type="smallBold">Why?</ThemedText>
      <View style={{ gap: Spacing.two }}>
        {HIDDEN_WHY.map((w) => (
          <Pressable key={w.id} onPress={() => setWhy(w.id)} accessibilityRole="radio" accessibilityState={{ checked: why === w.id }} style={styles.check}>
            <ThemedText style={{ fontSize: 18, width: 22 }}>{why === w.id ? '◉' : '○'}</ThemedText>
            <View style={{ flex: 1 }}>
              <ThemedText type="small" style={{ fontWeight: '600' }}>
                {w.label}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {w.hint}
              </ThemedText>
            </View>
          </Pressable>
        ))}
      </View>
      <Field label="Note (optional)" value={note} onChangeText={setNote} maxLength={200} placeholder="e.g. Now Barclay Condominiums" />
      <ErrorText message={error} />
      <Button label={busy ? 'Saving…' : 'Hide from the site'} variant="danger" onPress={save} disabled={busy} />
    </EditSheet>
  );
}

const styles = StyleSheet.create({
  editPill: { borderWidth: 1, borderRadius: Radius.button, paddingHorizontal: Spacing.three, paddingVertical: 4, alignSelf: 'flex-start' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  backdropWide: { flexDirection: 'row', justifyContent: 'flex-end' },
  sheet: { overflow: 'hidden' },
  sheetWide: { width: 440, height: '100%' },
  sheetPhone: { maxHeight: '92%', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.four, paddingBottom: Spacing.two },
  sheetBody: { padding: Spacing.four, paddingTop: Spacing.two, gap: Spacing.three, paddingBottom: Spacing.six },
  kicker: { fontSize: 11, letterSpacing: 1 },
  preview: { height: 180, borderRadius: 12, overflow: 'hidden' },
  previewTag: { position: 'absolute', left: 8, bottom: 8, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  check: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  adminBar: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: Spacing.two },
  adminBarRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
});
