import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isIsoDate } from '@/lib/dates';
import type { ItemCost } from '@/lib/budget';
import { airportByCode, airportLabel, findAirport, journey } from '@/lib/flight-times';
import { cleanFlightNumber, lookupFlight, lookupMessage, looksLikeFlightNumber, lookupUseNote, type LookedUpFlight, type LookupEnd } from '@/lib/flights';
import { attachFiles, pickFiles, type Attachment, type PickedFile } from '@/lib/attachments';
import { CATEGORIES, categoryOf, subtypeOf } from '@/lib/item-types';
import type { NewItem } from '@/lib/store';
import { shortName } from '@/lib/profile';
import type { Category, FlightLeg, ItineraryItem, User } from '@/lib/types';

import { AirportField } from './airport-field';
import { DateField } from './date-field';
import { DayChoice } from './plan-inline-edit';
import { FlightTimeline, terminalLabel } from './flight-card';
import { ItemAttachments } from './item-attachments';
import { clip, LIMITS } from '@/lib/limits';
import { formatTime, getPrefs } from '@/lib/prefs';
import { searchHint } from '@/lib/place-fit';
import { osmDetails } from '@/lib/place-info';
import { PlaceNameField, type PickedPlace } from './place-name-field';
import { PlaceNudge, type Venue } from './place-nudge';
import { ThemedText } from './themed-text';
import { Button, Card, Chip, ErrorText, Field, Row } from './ui';
import { SheetGrab, useSwipeDown } from './swipe-sheet';
import { HScroll } from '@/components/hscroll';

type WizFocus = 'travel' | 'stay' | 'activity';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A connecting flight being typed in. */
type LegDraft = {
  from: string;
  to: string;
  day: string;
  time: string;
  endDay: string;
  endTime: string;
  flightNumber: string;
  airline: string;
  fromTerminal?: string;
  toTerminal?: string;
};
const toDraft = (l: FlightLeg): LegDraft => ({
  from: l.from ?? '',
  to: l.to ?? '',
  day: l.day ?? '',
  time: l.time ?? '',
  endDay: l.endDay && l.endDay !== l.day ? l.endDay : '',
  endTime: l.endTime ?? '',
  flightNumber: l.flightNumber ?? '',
  airline: l.airline ?? '',
  fromTerminal: l.fromTerminal,
  toTerminal: l.toTerminal,
});

/** A price as typed into the form, ready to save. Null clears it. */
export type CostDraft = Omit<ItemCost, 'itemId' | 'tripId'> | null;

/**
 * Add or edit one itinerary item. Pick a category, then a subtype, then fill in what you know.
 * Everything except a name (or a destination, for travel) is optional, including the date.
 */
export function ItemForm({
  initial,
  preset,
  defaultDay,
  openNights,
  startType,
  defaultTime,
  onSave,
  onCancel,
  cost,
  defaultCurrency = getPrefs().currency,
  group = [],
  sheet,
  attachments,
  tripId,
  placement,
  contributor,
  heading: headingText,
  defaultCategory,
  defaultSubtype,
  nearFor,
  todoForm,
  linkForm,
  startWithLink,
  findForm,
  onSwipeClose,
}: {
  /**
   * New plans on a trip turn the sheet into a 3-step wizard (Mark, 2026-12-17): 1. what kind (Travel, Stay,
   * Activity, Other, or a link / to-do), 2. "I know what it is" or "Find …" (plus where it goes), 3. the
   * plan fields for that kind, or this finder narrowed to it (components/trip-finder.tsx).
   */
  findForm?: (o: { focus: WizFocus; day: string | null }) => ReactNode;
  /** Phones: the sheet sits at the bottom with a grab bar, and swiping down closes it. */
  onSwipeClose?: () => void;
  /**
   * New plans on a trip: "From a link" beside Itinerary / Ideas / To do: paste a reel, video, blog or Google
   * Maps list and the places in it come in as ideas (components/link-import.tsx). Swaps the plan fields too.
   */
  linkForm?: ReactNode;
  /** Open on "From a link" (the Ideas tab's From a link button). */
  startWithLink?: boolean;
  /**
   * New plans: a third choice beside Itinerary and Ideas, "To do" (a task like travel insurance, not a
   * plan). Picking it swaps the plan fields for this form.
   */
  todoForm?: ReactNode;
  /** The trip's town on a day (or with no day), so place search looks there first. */
  nearFor?: (day: string | null) => string | undefined;
  /** A new plan's title bar, instead of the usual one (e.g. "Another option instead of ..."). */
  heading?: string;
  /** A new plan's starting type, e.g. another option for a hotel starts as a hotel. */
  defaultCategory?: Category;
  defaultSubtype?: string;
  /**
   * The person is a contributor on the trip: they add and change ideas only (no day), with no price or
   * tickets, which are for planners.
   */
  contributor?: boolean;
  initial?: ItineraryItem;
  /** A new plan with fields already filled in (e.g. a rental car from "Need a car?"). Not an edit. */
  preset?: Pick<ItineraryItem, 'category' | 'subtype' | 'title' | 'day' | 'time' | 'details'>;
  /**
   * New plans only: ask up front whether it goes on the itinerary (on a day, picked from the trip's
   * days or any date) or under Ideas (no date). `idea` is where it starts.
   */
  placement?: { days: string[]; idea: boolean };
  defaultDay?: string | null;
  /** The first nights with nowhere to sleep: where a new stay starts (check-in and check-out). */
  openNights?: { day: string; endDay: string } | null;
  /** The wizard skips "what kind?" and starts on this kind (the empty trip's quick-start buttons). */
  startType?: Category;
  /** For a new item: a starting time, e.g. after the day's last plan. */
  defaultTime?: string;
  /** Saves the item; a new item's id comes back so picked tickets can be attached to it. */
  onSave: (item: NewItem, cost: CostDraft) => Promise<string | void>;
  /** The item's tickets and files (planners only). With it, the form offers to attach more. */
  attachments?: Attachment[];
  /** The trip a new item goes in, so picked tickets can be uploaded to it. */
  tripId?: string;
  onCancel?: () => void;
  /** The item's current price, if it has one. */
  cost?: ItemCost;
  /** Currency for a new price: usually the trip's. */
  defaultCurrency?: string;
  /** Everyone on a group trip, to say who's doing this when only some of them are. */
  group?: User[];
  /** In a pop-up: the fields scroll between a fixed title bar and a fixed Save bar. */
  sheet?: boolean;
}) {
  const theme = useTheme();
  // Phones: the where-to switch shows just its labels (the hints wrapped unevenly), and the kind tiles are slimmer.
  const { width: winW, height: winH } = useWindowDimensions();
  // Phone keyboard: the sheet lifts above it and shrinks to what is left, so what you type and the
  // suggestions under it stay in view (iPhone Safari leaves the page behind the keyboard).
  const [kbd, setKbd] = useState({ lift: 0, room: 0 });
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv || !onSwipeClose) return;
    const sync = () => {
      const lift = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKbd((k) => (lift > 80 ? (k.lift === lift && k.room === Math.round(vv.height) ? k : { lift, room: Math.round(vv.height) }) : k.lift ? { lift: 0, room: 0 } : k));
    };
    sync();
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  }, [onSwipeClose]);
  const narrowForm = winW < 560;
  const start = initial ?? preset;
  const [category, setCategory] = useState<Category | null>(start?.category ?? defaultCategory ?? null);
  const [subtype, setSubtype] = useState(start?.subtype ?? defaultSubtype ?? '');
  const d = start?.details ?? {};
  // With connecting flights, the first flight is edited in the main fields and the rest below it.
  const firstLeg = d.legs && d.legs.length > 1 ? d.legs[0] : null;
  const [title, setTitle] = useState(start?.title ?? '');
  const [from, setFrom] = useState(d.from ?? '');
  const [to, setTo] = useState((firstLeg ? firstLeg.to : d.to) ?? '');
  const [location, setLocation] = useState(d.location ?? '');
  const [address, setAddress] = useState(d.address ?? '');
  // Rental cars: where it goes back, when that's not where it was picked up.
  const [dropoff, setDropoff] = useState(d.dropoff ?? '');
  // A venue picked for a plan that reads like an idea ("Dinner in Old Town" at Café Coyote) carries the Google id.
  const [venue, setVenue] = useState<Venue | null>(d.placeName ? { name: d.placeName, googlePlaceId: d.googlePlaceId, everyday: d.everyday } : null);
  const [keepIdea, setKeepIdea] = useState(!!d.idea);
  const [googlePlaceId, setGooglePlaceId] = useState(d.placeName ? '' : (d.googlePlaceId ?? ''));
  // Whether Google's types said the picked place is an everyday stop (a barber, a gym): kept off Explore.
  const [everyday, setEveryday] = useState<boolean | undefined>(d.placeName ? undefined : d.everyday);
  const [day, setDayRaw] = useState(start?.day ?? defaultDay ?? '');
  // A stay or activity tied to a real place (ours or Google's) shows as one card: its name and address.
  // Anything else (a friend's house, "Sunset hike") is the person's own words, with an optional address.
  const [place, setPlace] = useState<{ name: string; town?: string } | null>(() =>
    (start?.category === 'stay' || start?.category === 'activity') && !d.placeName && (d.googlePlaceId || d.address) && start.title
      ? { name: start.title, town: d.location }
      : null,
  );
  const [ownWords, setOwnWords] = useState(() => !!initial && !place && !!(initial.title || d.location));
  const [findingAddress, setFindingAddress] = useState(false);
  const [editAddress, setEditAddress] = useState(false);
  const [searchAgain, setSearchAgain] = useState(false);
  const pickSeq = useRef(0);
  const carRental = category === 'other' && subtype === 'car-rental';
  // The Add wizard with no day to start from: things go to Ideas until a day is picked.
  const [asIdea, setAsIdea] = useState(
    !!placement?.idea || !!contributor || (!!findForm && !!placement && !initial && !preset && !defaultCategory && !(start?.day ?? defaultDay)),
  );
  // An idea can still say which date (or nights) it's for. It stays in Ideas until it's moved.
  const [ideaDay, setIdeaDay] = useState(d.ideaDay ?? '');
  const [ideaEndDay, setIdeaEndDay] = useState(d.ideaEndDay ?? '');
  // An idea has no dates: its date fields are hidden and cleared.
  const dated = !asIdea;
  const [time, setTime] = useState(start?.time ?? defaultTime ?? '');
  const [endDay, setEndDayRaw] = useState((firstLeg ? (firstLeg.endDay !== firstLeg.day ? firstLeg.endDay : '') : d.endDay) ?? '');
  const [endTime, setEndTime] = useState((firstLeg ? firstLeg.endTime : d.endTime) ?? '');
  const [flightNumber, setFlightNumber] = useState((firstLeg ? firstLeg.flightNumber : d.flightNumber) ?? '');
  const [airline, setAirline] = useState((firstLeg ? firstLeg.airline : d.airline) ?? '');
  const [connections, setConnections] = useState<LegDraft[]>(() => (d.legs && d.legs.length > 1 ? d.legs.slice(1).map(toDraft) : []));
  const [fromTerminal, setFromTerminal] = useState((firstLeg ? firstLeg.fromTerminal : d.fromTerminal) ?? '');
  const [toTerminal, setToTerminal] = useState((firstLeg ? firstLeg.toTerminal : d.toTerminal) ?? '');
  // New flights start with just the flight number and date (Look up). A looked-up flight shows as one card;
  // "Enter it yourself" (or Edit on that card) opens every field. Editing a saved flight starts with the fields.
  const [flightStep, setFlightStep] = useState<'lookup' | 'found' | 'manual'>(() =>
    initial || preset?.details?.from || preset?.details?.to ? 'manual' : 'lookup',
  );
  const [lookBusy, setLookBusy] = useState(false);
  const [lookNote, setLookNote] = useState<string | null>(null);
  // This month's free lookups and Travel credits are used up: the note offers a top-up.
  const [lookOut, setLookOut] = useState(false);
  // A quiet line on the found flight about what the lookup used ("2 free lookups left this month").
  const [lookUse, setLookUse] = useState<string | null>(null);
  // One flight number can fly several legs in a day (LAX → HND → BKK): the person picks theirs.
  const [choices, setChoices] = useState<LookedUpFlight[][] | null>(null);
  const [aircraft, setAircraft] = useState('');
  // Airport + terminal as the plan's Departs from / Arrives at (tap for directions), while those airports stay.
  const [airportAddr, setAirportAddr] = useState<{ from: string; to: string; fromAddress: string; toAddress: string } | null>(null);
  const [price, setPrice] = useState(cost ? String(cost.amount) : '');
  // Prices are in the traveller's own currency (profile preferences); one saved in another currency keeps it.
  const [currency] = useState(cost?.currency ?? defaultCurrency);
  const [perPerson, setPerPerson] = useState(cost?.perPerson ?? false);
  const [confirmation, setConfirmation] = useState(d.confirmation ?? '');
  const [notes, setNotes] = useState(d.notes ?? '');
  const [who, setWho] = useState<string[]>(d.who ?? []);
  // Tickets picked here upload on Save, once the item exists.
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Only the essentials show at first; everything else sits behind "More options". It starts open when
  // editing something that already uses those fields, so nothing is hidden by surprise.
  const [more, setMore] = useState(
    () =>
      !!initial &&
      !!(
        (d.legs && d.legs.length > 1) ||
        d.confirmation ||
        d.notes ||
        d.who?.length ||
        cost ||
        attachments?.length ||
        (initial.category === 'travel' && initial.title) ||
        (initial.category !== 'travel' && (initial.category === 'stay' ? initial.time || d.endTime : d.endDay || d.endTime))
      ),
  );

  // Where this plan's trip is that day: place search looks there first.
  const near = nearFor?.(day || null);
  const hint = category === 'stay' || category === 'activity' ? searchHint({ category, subtype }, near) : null;

  const choosePlace = (p: PickedPlace) => {
    const seq = ++pickSeq.current;
    setTitle(clip(p.name, LIMITS.itemTitle));
    setGooglePlaceId(p.googlePlaceId);
    setEveryday(p.everyday);
    setLocation(p.town ? clip(p.town, LIMITS.itemPlace) : '');
    setAddress('');
    setPlace({ name: p.name, town: p.town });
    setOwnWords(false);
    setEditAddress(false);
    setSearchAgain(false);
    setError(null);
    // Google's own address can't be kept (its terms), so the street address saved with the plan comes from
    // OpenStreetMap (free, ours to keep). Google's pick reports its town in a second call; look up then.
    if (!p.town && !p.ours) return;
    setFindingAddress(true);
    void osmDetails([p.name, p.town ?? near].filter(Boolean).join(', ')).then((info) => {
      if (pickSeq.current !== seq) return;
      setFindingAddress(false);
      if (info?.address) setAddress(clip(info.address, LIMITS.itemPlace));
    });
  };
  const unpick = () => {
    pickSeq.current++;
    setPlace(null);
    setGooglePlaceId('');
    setEveryday(undefined);
    setLocation('');
    setAddress('');
    setFindingAddress(false);
    setEditAddress(false);
    setSearchAgain(true);
  };

  const pickCategory = (c: Category) => {
    setCategory(c);
    setOwnWords(false);
    setSubtype(categoryOf(c).subtypes[0].value);
    setError(null);
  };

  // The day the flight leaves: the plan's day, or an idea's date.
  const lookDate = dated ? day : ideaDay;
  const lookUp = async (): Promise<boolean> => {
    const number = cleanFlightNumber(flightNumber);
    setChoices(null);
    if (!number) {
      setLookNote('Type the flight number, like NH105.');
      return false;
    }
    if (!looksLikeFlightNumber(number)) {
      setLookNote(lookupMessage('bad-number', number));
      return false;
    }
    if (!isIsoDate(lookDate)) {
      setLookNote(dated ? 'Add the date it leaves, then Look up.' : 'Pick the date above, then Look up.');
      return false;
    }
    setError(null);
    setLookNote(null);
    setLookBusy(true);
    const r = await lookupFlight(number, lookDate);
    setLookBusy(false);
    if (!r.flights.length) {
      setLookNote(lookupMessage(r.problem ?? 'none', number, r.use));
      // Out of lookups: straight to the fields, number and date kept, so nothing typed is lost.
      if (r.problem === 'allowance-used' || r.problem === 'confirm-email' || r.problem === 'free-paused') {
        setLookOut(true);
        setFlightStep('manual');
      }
      return false;
    }
    setLookOut(false);
    setLookUse(lookupUseNote(r.use));
    const options = flightChoices(r.flights);
    if (options.length === 1) applyFlight(options[0]);
    else setChoices(options);
    return true;
  };

  /** Fills the form from a looked-up flight (one leg, or a whole multi-leg flight) and shows it as a card. */
  const applyFlight = (legs: LookedUpFlight[]) => {
    const first = legs[0];
    const last = legs[legs.length - 1];
    setChoices(null);
    setLookNote(null);
    setError(null);
    setFlightNumber(first.flightNumber);
    setAirline(first.airline);
    setFrom(first.from.code);
    setTo(first.to.code);
    setFromTerminal(first.from.terminal ?? '');
    setToTerminal(first.to.terminal ?? '');
    setTime(first.departTime);
    setEndTime(first.arriveTime);
    if (dated) {
      setDayRaw(first.departDay);
      setEndDayRaw(first.arriveDay !== first.departDay ? first.arriveDay : '');
    } else {
      // Ideas keep their date in ideaDay; an arrival day needs a plan day, so only the time is kept.
      setIdeaDay(first.departDay);
      setEndDayRaw('');
    }
    setConnections(
      legs.slice(1).map((l) => ({
        from: l.from.code,
        to: l.to.code,
        day: l.departDay,
        time: l.departTime,
        endDay: l.arriveDay !== l.departDay ? l.arriveDay : '',
        endTime: l.arriveTime,
        flightNumber: l.flightNumber,
        airline: l.airline,
        fromTerminal: l.from.terminal,
        toTerminal: l.to.terminal,
      })),
    );
    setAircraft(first.aircraft ?? '');
    setAirportAddr({ from: first.from.code, to: last.to.code, fromAddress: airportAddress(first.from), toAddress: airportAddress(last.to) });
    setFlightStep('found');
  };

  /** Back to the flight number and date, keeping them. */
  const changeFlight = () => {
    setFrom('');
    setTo('');
    setFromTerminal('');
    setToTerminal('');
    setTime('');
    setEndDayRaw('');
    setEndTime('');
    setAirline('');
    setConnections([]);
    setAircraft('');
    setAirportAddr(null);
    setFlightStep('lookup');
  };

  const upload = async (itemId: string) => {
    const trip = initial?.tripId ?? tripId;
    if (!trip) return;
    setUploading(true);
    try {
      await attachFiles(trip, itemId, files);
      setFiles([]);
    } finally {
      setUploading(false);
    }
  };

  const addFiles = async () => {
    setError(null);
    try {
      const picked = await pickFiles();
      if (picked.length) setFiles([...files, ...picked]);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Travel times are local at each end, so crossing time zones can make an arrival look earlier than the
  // departure (Tokyo → Honolulu lands "yesterday"). Local clocks differ by at most 26 hours worldwide,
  // so anything inside that is allowed for travel, with a note; beyond it is a typo.
  const travelGap = category === 'travel' && isIsoDate(day) && TIME.test(time) && TIME.test(endTime) ? localMinutes(endDay || day, endTime) - localMinutes(day, time) : null;
  const landsEarlier = travelGap !== null && travelGap <= 0 && travelGap > -MAX_CLOCK_GAP;

  // The end can't come before the start. Flights may land a day "earlier" because of time zones; everything
  // else starts at the same day. Picking a date that breaks this moves it to the earliest allowed day.
  const earliestEnd = (from: string) => (isIsoDate(from) ? (category === 'travel' && subtype === 'flight' ? shiftDay(from, -1) : from) : '');
  const minEnd = earliestEnd(day);
  // Same-day end times can't be earlier than the start time (flights excepted: local clocks differ).
  const minEndTime = time && TIME.test(time) && (!endDay || endDay === day) && !(category === 'travel' && subtype === 'flight') ? time : undefined;
  const setDay = (v: string) => {
    setDayRaw(v);
    // A stay keeps its number of nights when its check-in moves.
    const kept = category === 'stay' ? nightsOf(day, endDay) : 0;
    if (kept && isIsoDate(v)) return setEndDayRaw(shiftDay(v, kept));
    const min = earliestEnd(v);
    if (min && endDay && isIsoDate(endDay) && endDay < min) setEndDayRaw(min);
  };
  const setEndDay = (v: string) => setEndDayRaw(minEnd && isIsoDate(v) && v < minEnd ? minEnd : v);

  const save = async () => {
    if (!category) return;
    setError(null);
    // A new flight still at its number and date: look it up and show it, so they check it before adding.
    if (category === 'travel' && subtype === 'flight' && flightStep === 'lookup') {
      if (choices) return setError('Pick your flight above.');
      if (!flightNumber.trim()) return setError('Look up your flight, or choose “Enter it yourself”.');
      await lookUp();
      return;
    }
    if (placement && !asIdea && !day) return setError('Pick a day, or put it under Ideas.');
    const ideaDated = !day && isIsoDate(ideaDay);
    if (!day && ideaDay && !ideaDated) return setError('Pick a valid date for the idea.');
    if (ideaDated && ideaEndDay && (!isIsoDate(ideaEndDay) || ideaEndDay <= ideaDay)) return setError('Check-out needs to be after check-in.');
    if (day && !isIsoDate(day)) return setError('Pick a valid date.');
    if (endDay && !isIsoDate(endDay)) return setError('Pick a valid end date.');
    if (endDay && day && endDay < day && category !== 'travel') return setError('The end date is before the start date.');
    if (endDay && !day) return setError('Add a start date too.');
    if (time && !TIME.test(time)) return setError('Times look like 09:30.');
    if (endTime && !TIME.test(endTime)) return setError('Times look like 09:30.');
    // If there's an end, it must come after the start. Times are local at each end, as on a ticket.
    if (endTime && !day && !ideaDated) return setError('Add a start date too.');
    if (category === 'travel') {
      if (travelGap !== null && travelGap <= -MAX_CLOCK_GAP) return setError('The arrival is more than a day before the departure. Check the dates.');
      if (endDay && day && !endTime && endDay < day) return setError('Add the arrival time too, so we can check it.');
    } else if (day && endTime && time && (endDay || day) === day && endTime <= time) {
      return setError(
        category === 'stay'
            ? 'Check-out is before check-in.'
            : 'It ends before it starts. If it runs past midnight, set the end date.',
      );
    }
    if (category === 'stay' && day && endDay && endDay === day) return setError('Check-out needs to be at least the next day.');

    const isFlight = category === 'travel' && subtype === 'flight';
    const extra = isFlight ? connections : [];
    for (const [n, c] of extra.entries()) {
      const which = `Flight ${n + 2}`;
      if (!c.to.trim()) return setError(`${which}: where does it land?`);
      if (c.day && !isIsoDate(c.day)) return setError(`${which}: pick a valid date.`);
      if (c.endDay && !isIsoDate(c.endDay)) return setError(`${which}: pick a valid arrival date.`);
      if ((c.time && !TIME.test(c.time)) || (c.endTime && !TIME.test(c.endTime))) return setError(`${which}: times look like 09:30.`);
    }
    const priceText = price.trim().replace(/[, ]/g, '');
    const amount = priceText ? Number(priceText.replace(/^[^0-9.]+/, '')) : null;
    if (amount !== null && (!Number.isFinite(amount) || amount < 0)) return setError('The price should be a number, like 120 or 89.50.');
    const cur = currency.trim().toUpperCase();
    if (amount !== null && !/^[A-Z]{3}$/.test(cur)) return setError('Currency is a three-letter code, like USD or EUR.');

    const sub = subtypeOf(category, subtype);
    let name = title.trim();
    if (category === 'travel') {
      const finalTo = (subtype === 'flight' && connections.length ? connections[connections.length - 1].to : to).trim();
      if (!finalTo && !name) return setError('Where are you going?');
      // A picked airport code names the flight by its city: "Flight to New York", not "Flight to EWR".
      const toName = subtype === 'flight' ? (findAirport(finalTo)?.city ?? finalTo) : finalTo;
      if (!name) name = `${sub.value === 'other' ? 'Travel' : sub.label} to ${toName}`;
    } else if (!name) {
      if (category === 'other' && sub.value !== 'other') name = sub.label;
      else return setError('Give it a name.');
    }

    const clean = (v: string) => v.trim() || undefined;
    const code = (v: string) => (isFlight ? findAirport(v)?.code : undefined);
    // All flights of the journey, first one from the main fields. Each lands on its own day or the day it left.
    const legs: FlightLeg[] = [
      { from, to, day, time, endDay, endTime, flightNumber, airline, fromTerminal, toTerminal },
      ...extra,
    ].map((l, n, all) => {
      const legDay = l.day || (n > 0 ? all[n - 1].endDay || all[n - 1].day : '') || day;
      return {
        from: clean(l.from) ?? (n > 0 ? clean(all[n - 1].to) : undefined),
        to: clean(l.to),
        fromCode: code(l.from || (n > 0 ? all[n - 1].to : '')),
        toCode: code(l.to),
        day: legDay || undefined,
        time: clean(l.time),
        endDay: l.endDay || legDay || undefined,
        endTime: clean(l.endTime),
        airline: clean(l.airline),
        flightNumber: clean(l.flightNumber.toUpperCase()),
        fromTerminal: clean(l.fromTerminal ?? ''),
        toTerminal: clean(l.toTerminal ?? ''),
      };
    });
    const last = legs[legs.length - 1];
    const multi = legs.length > 1;
    // The item's own end is the journey's last landing, so every view reads it as one trip.
    const itemEndDay = multi ? (last.endDay !== day ? last.endDay : undefined) : endDay || undefined;
    setBusy(true);
    try {
      // Editing: attach picked tickets first, so a failed upload shows here before the form closes.
      if (initial && files.length) await upload(initial.id);
      const savedId = await onSave({
        category,
        subtype,
        title: name,
        day: day || null,
        time: time || null,
        details: {
          from: category === 'travel' ? clean(from) : undefined,
          to: category === 'travel' ? (multi ? last.to : clean(to)) : undefined,
          fromCode: isFlight ? legs[0].fromCode : undefined,
          toCode: isFlight ? last.toCode : undefined,
          fromTerminal: isFlight ? legs[0].fromTerminal : undefined,
          toTerminal: isFlight ? last.toTerminal : undefined,
          legs: multi ? legs : undefined,
          // A stay or activity with no address of its own is in the trip's town that day.
          location: category !== 'travel' ? (clean(location) ?? (category === 'stay' || category === 'activity' ? clean(near ?? '') : undefined)) : undefined,
          address: category !== 'travel' && (location.trim() || place) ? clean(address) : undefined,
          dropoff: carRental ? clean(dropoff) : undefined,
          // Street addresses added on the opened plan stay while the towns they're in do.
          // A looked-up flight's airport (and terminal) is where it leaves from, for directions.
          fromAddress:
            isFlight && airportAddr && clean(from) === airportAddr.from
              ? airportAddr.fromAddress
              : category === 'travel' && clean(from) === d.from
                ? d.fromAddress
                : undefined,
          toAddress: isFlight && airportAddr && clean(multi ? (last.to ?? '') : to) === airportAddr.to
            ? airportAddr.toAddress
            : (category === 'travel' && clean(multi ? last.to ?? '' : to) === d.to) || (carRental && (clean(dropoff) ?? null) === (d.dropoff ?? null)) ? d.toAddress : undefined,
          airline: subtype === 'flight' ? clean(airline) : undefined,
          flightNumber: subtype === 'flight' ? clean(flightNumber.toUpperCase()) : undefined,
          endDay: category === 'travel' ? itemEndDay : endDay || undefined,
          endTime: category === 'travel' && multi ? last.endTime : endTime || undefined,
          // A hand-placed spot in the day survives edits until a real time is given.
          sortAt: time ? undefined : d.sortAt,
          confirmation: clean(confirmation),
          notes: clean(notes),
          // Item photos come from the place now; one added before is kept.
          photoUrl: d.photoUrl,
          googlePlaceId:
            category === 'activity' && venue
              ? venue.googlePlaceId
              : (category === 'stay' || category === 'activity') && googlePlaceId
                ? googlePlaceId
                : undefined,
          everyday:
            category === 'activity' && venue
              ? venue.everyday
              : (category === 'stay' || category === 'activity') && googlePlaceId
                ? everyday
                : undefined,
          placeName: category === 'activity' && venue?.name.trim() ? venue.name.trim() : undefined,
          idea: category === 'activity' && keepIdea && !venue ? true : undefined,
          who: who.length && group.length > 1 && who.length < group.length ? who : undefined,
          // Options to choose from: editing a plan keeps it in its set (and its pick).
          choice: d.choice,
          picked: d.picked,
          ideaDay: ideaDated ? ideaDay : undefined,
          ideaEndDay: ideaDated && category === 'stay' && ideaEndDay ? ideaEndDay : undefined,
        },
      }, amount === null ? null : { amount, currency: cur, perPerson });
      if (!initial && files.length && typeof savedId === 'string') await upload(savedId);
      if (!initial) {
        // Ready for the next item in the same category.
        setTitle('');
        setFrom(to);
        setTo('');
        setLocation('');
        setAddress('');
        setPlace(null);
        setOwnWords(false);
        setEditAddress(false);
        setGooglePlaceId('');
        setEveryday(undefined);
        setVenue(null);
        setKeepIdea(false);
        setTime('');
        setEndDay('');
        setIdeaDay('');
        setIdeaEndDay('');
        setEndTime('');
        setFlightNumber('');
        setAirline('');
        setConnections([]);
        setFromTerminal('');
        setToTerminal('');
        setAircraft('');
        setAirportAddr(null);
        setChoices(null);
        setLookNote(null);
        setFlightStep('lookup');
        setPrice('');
        setPerPerson(false);
        setConfirmation('');
        setNotes('');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const swipe = useSwipeDown(onSwipeClose ?? (() => {}), !!onSwipeClose);

  // Another form instead of the plan fields: a to-do, or ideas from a link.
  const [swap, setSwap] = useState<'todo' | 'link' | null>(startWithLink && linkForm ? 'link' : null);
  const asTodo = swap !== null;

  // The Add wizard on trip pages: type → own or find → details or finder.
  const wiz = !!findForm && !!placement && !initial && !preset && !defaultCategory;
  const [step, setStep] = useState<'type' | 'travel' | 'how' | 'own' | 'find'>(startWithLink && linkForm ? 'own' : 'type');
  const canFind = (c: Category) => c === 'stay' || c === 'activity' || (c === 'travel' && !contributor);
  const chooseType = (c: Category) => {
    pickCategory(c);
    setSwap(null);
    // Travel is on a day (the flight's date sets it); others start in Ideas when no day is picked yet.
    if (!contributor && c === 'travel' && asIdea) pickPlace(false);
    else if (!contributor && c !== 'travel' && !asIdea && !day) pickPlace(true);
    // A stay starts on the trip's first nights with nowhere to sleep, check-out included.
    if (!contributor && c === 'stay' && openNights && !initial) {
      if (asIdea) pickPlace(false);
      setDayRaw(openNights.day);
      setEndDayRaw(openNights.endDay);
    }
    // Travel asks one more thing first: a flight (look it up or find fares) or any other way of getting there.
    setStep(c === 'travel' ? 'travel' : canFind(c) ? 'how' : 'own');
  };
  const isFlight = category === 'travel' && subtype === 'flight';
  const chooseTravel = (flight: boolean) => {
    setSubtype(flight ? 'flight' : 'train');
    setStep(flight && !contributor ? 'how' : 'own');
  };
  const goBack = () => {
    setError(null);
    // One step back at a time: find/own → how (or travel for non-flights) → travel → type.
    if (swap || !category || step === 'travel' || step === 'how' && category !== 'travel') {
      setSwap(null);
      setStep('type');
    } else if (step === 'how') setStep('travel');
    else if (step === 'find') setStep('how');
    else if (category === 'travel' && (!isFlight || contributor)) setStep('travel');
    else if (!canFind(category)) setStep('type');
    else setStep('how');
  };
  const finding = wiz && step === 'find';
  const back = wiz && step !== 'type';
  const wizTitle = !wiz
    ? null
    : step === 'type'
      ? 'Add to your trip'
      : step === 'travel'
        ? 'Add travel'
      : swap === 'link'
        ? 'Ideas from a link'
        : swap === 'todo'
          ? 'Add a to-do'
          : step === 'find'
            ? category === 'travel'
              ? 'Find flights'
              : category === 'stay'
                ? 'Find a place to stay'
                : 'Find things to do'
            : category === 'travel'
              ? isFlight
                ? 'Add a flight'
                : 'Add travel'
              : category === 'stay'
                ? 'Add a stay'
                : category === 'activity'
                  ? 'Add an activity'
                  : 'Add something else';

  const heading = (
    <Pressable
      onPress={back ? goBack : undefined}
      disabled={!back}
      accessibilityRole={back ? 'button' : undefined}
      accessibilityLabel={back ? 'Back' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flex: 1, minWidth: 0, minHeight: 40 }}>
      {back ? <ThemedText style={{ fontSize: 28, lineHeight: 30 }}>‹</ThemedText> : null}
      <ThemedText type="smallBold" style={{ fontSize: 18 }} numberOfLines={1}>
        {initial ? 'Edit' : (wizTitle ?? headingText ?? 'Add to your trip')}
      </ThemedText>
    </Pressable>
  );
  const pickPlace = (idea: boolean) => {
    setSwap(null);
    setAsIdea(idea);
    setError(null);
    if (idea) {
      setDay('');
      setEndDay('');
      setEndTime('');
    } else if (!day && defaultDay) setDay(defaultDay);
  };
  // Opened from a quick-start button: straight to that kind's next step.
  const startedType = useRef(false);
  useEffect(() => {
    if (!wiz || !startType || startedType.current) return;
    startedType.current = true;
    chooseType(startType);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);
  const shortDay = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const ideaDateFields = (
    <View style={{ gap: Spacing.two }}>
      <DayChoice
        label={category === 'stay' ? 'Check-in (optional)' : 'Date (optional)'}
        value={ideaDay}
        days={placement?.days}
        none="No date"
        soft
        onChange={(v) => {
          setIdeaDay(v);
          if (!v || (ideaEndDay && ideaEndDay <= v)) setIdeaEndDay('');
        }}
      />
      {category === 'stay' && ideaDay ? <DayChoice soft label="Check-out" value={ideaEndDay} days={placement?.days} after={ideaDay} onChange={setIdeaEndDay} /> : null}
    </View>
  );
  const where = placement && contributor ? (
    <View style={{ gap: Spacing.two }}>
      <ThemedText type="small" themeColor="textSecondary">
        This goes into the trip&apos;s Ideas for everyone to see and vote on. The trip&apos;s planners put ideas on a day.
      </ThemedText>
      {ideaDateFields}
    </View>
  ) : placement ? (
    <View style={{ gap: Spacing.two }}>
      <View style={[styles.placeSeg, { borderColor: theme.backgroundSelected }]}>
        {[
          { idea: false, swap: null, label: 'Itinerary', hint: 'On a day' },
          { idea: true, swap: null, label: 'Ideas', hint: 'Not decided yet' },
          ...(linkForm && !wiz ? [{ idea: true, swap: 'link' as const, label: 'From link', hint: 'Reel or blog' }] : []),
          ...(todoForm && !wiz ? [{ idea: false, swap: 'todo' as const, label: 'To do', hint: 'A task' }] : []),
        ].map((o) => {
          const on = o.swap ? swap === o.swap : !asTodo && asIdea === o.idea;
          return (
            <Pressable
              key={o.label}
              onPress={() => (o.swap ? setSwap(o.swap) : pickPlace(o.idea))}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.placeSegItem, on && { backgroundColor: theme.background, borderColor: theme.textSecondary }]}>
              <ThemedText type="smallBold" style={{ color: on ? theme.text : theme.textSecondary }}>
                {o.label}
              </ThemedText>
              {narrowForm ? null : (
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                  {o.hint}
                </ThemedText>
              )}
            </Pressable>
          );
        })}
      </View>
      {swap === 'todo' ? todoForm : swap === 'link' ? linkForm : null}
      {asIdea && !asTodo ? ideaDateFields : null}
      {!asIdea && !asTodo && placement.days.length ? (
        <HScroll contentContainerStyle={{ gap: Spacing.one }}>
          {placement.days.map((d, n) => (
            <Chip key={d} label={`Day ${n + 1} · ${shortDay(d)}`} selected={d === day} onPress={() => setDay(d)} />
          ))}
        </HScroll>
      ) : null}
    </View>
  ) : null;

  // One flight number flying several legs that day: pick yours.
  const choiceList = choices ? (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{cleanFlightNumber(flightNumber)} flies more than one leg that day. Which is yours?</ThemedText>
      {choices.map((c, n) => {
        const last = c[c.length - 1];
        return (
          <Pressable
            key={n}
            onPress={() => applyFlight(c)}
            accessibilityRole="button"
            style={[styles.choice, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
            <ThemedText type="smallBold">{[...c.map((l) => l.from.code), last.to.code].join(' → ')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatTime(c[0].departTime)} – {formatTime(last.arriveTime)}
              {c.length > 1 ? ' · the whole flight' : ''}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  ) : null;

  // Wizard: where it goes, asked on step 2 (stays and activities on a trip with days).
  const askWhere = wiz && !!placement?.days.length && !contributor;
  const dayRow = useRef<ScrollViewInstance>(null);
  const [otherDate, setOtherDate] = useState(false);
  // Stays: a check-out date box instead of the nights stepper (tap the check-out line).
  const [pickCheckout, setPickCheckout] = useState(false);
  const dayLabel = (d: string) => `Day ${(placement?.days.indexOf(d) ?? -1) + 1} · ${shortDay(d)}`;
  const goesTo = !placement ? null : contributor ? (
    <ThemedText type="small" themeColor="textSecondary">
      It goes into the trip&apos;s Ideas for everyone to see and vote on.
    </ThemedText>
  ) : askWhere ? (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{category === 'stay' ? 'Check-in' : carRental ? 'Pick-up day' : 'Goes to'}</ThemedText>
      <HScroll ref={dayRow} contentContainerStyle={{ gap: Spacing.one }}>
        <Chip label="💡 Ideas" selected={asIdea} onPress={() => pickPlace(true)} />
        {placement.days.map((d) => (
          // The picked day scrolls into view, so a phone never hides which day is on.
          <View key={d} onLayout={!asIdea && d === day ? (e) => dayRow.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 90), animated: false }) : undefined}>
            <Chip
              label={dayLabel(d)}
              selected={!asIdea && !otherDate && d === day}
              onPress={() => {
                pickPlace(false);
                setOtherDate(false);
                setDay(d);
              }}
            />
          </View>
        ))}
        <Chip
          label="📅 Other date"
          selected={!asIdea && otherDate}
          onPress={() => {
            pickPlace(false);
            setOtherDate(true);
          }}
        />
      </HScroll>
    </View>
  ) : null;
  // The day chips above are the start date (Mark, 2026-12-18: chips and a date box said the same thing).
  // The date box only shows for "Other date", or outside the wizard.
  const startDateField = !(askWhere && !otherDate && placement?.days.includes(day));
  // Travel: the date it leaves picks the day, so just Itinerary or Ideas. The date moves across either way.
  const travelGoes = (
    <View style={styles.goesRow}>
      <ThemedText type="smallBold">Goes to</ThemedText>
      <Chip
        label="🗓️ Itinerary"
        selected={!asIdea}
        onPress={() => {
          if (!asIdea) return;
          const was = ideaDay;
          pickPlace(false);
          if (was) setDay(was);
        }}
      />
      <Chip
        label="💡 Ideas"
        selected={asIdea}
        onPress={() => {
          if (asIdea) return;
          const was = day;
          const lands = endTime;
          pickPlace(true);
          if (was) setIdeaDay(was);
          // A looked-up flight keeps its arrival time.
          if (lands) setEndTime(lands);
        }}
      />
    </View>
  );
  const ownWhere = swap
    ? swap === 'todo'
      ? todoForm
      : linkForm
    : askWhere && category !== 'travel'
      ? (
        <>
          {goesTo}
          {asIdea ? ideaDateFields : null}
        </>
      )
      : category === 'travel' && !contributor && placement
        ? (
          <>
            {travelGoes}
            {asIdea ? ideaDateFields : null}
          </>
        )
        : where;

  const wizCard = (icon: string, title: string, line: string, onPress: () => void, label?: string) => (
    <Pressable
      key={title}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      style={({ pressed }) => [styles.wizCard, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundSelected : theme.background }]}>
      <ThemedText style={{ fontSize: 24, lineHeight: 30 }}>{icon}</ThemedText>
      <View style={{ flex: 1, minWidth: 0 }}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {line}
        </ThemedText>
      </View>
      <ThemedText themeColor="textSecondary">›</ThemedText>
    </Pressable>
  );
  const TYPE_HINTS: Record<Category, string> = {
    travel: 'Flights, trains, drives',
    stay: 'Hotels, rentals',
    activity: 'Sights, food, tours',
    other: 'Car hire, notes, more',
  };
  const typeStep = (
    <View style={{ gap: Spacing.three }}>
      <View style={styles.typeGrid}>
        {CATEGORIES.map((c) => (
          <Pressable
            key={c.value}
            onPress={() => chooseType(c.value)}
            accessibilityRole="button"
            accessibilityLabel={c.label}
            style={({ pressed }) => [styles.typeTile, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundSelected : theme.background }]}>
            <ThemedText style={{ fontSize: 28, lineHeight: 34 }}>{c.icon}</ThemedText>
            <ThemedText type="smallBold">{c.label}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {TYPE_HINTS[c.value]}
            </ThemedText>
          </Pressable>
        ))}
      </View>
      {linkForm || todoForm ? (
        <View style={{ gap: Spacing.one }}>
          {linkForm
            ? wizCard('🔗', 'Ideas from a link', 'A reel, video, blog or Maps list', () => {
                setSwap('link');
                setStep('own');
              })
            : null}
          {todoForm
            ? wizCard('☑️', 'A to-do', 'Like booking travel insurance', () => {
                setSwap('todo');
                setStep('own');
              })
            : null}
        </View>
      ) : null}
    </View>
  );
  const howStep = (
    <View style={{ gap: Spacing.three }}>
      <View style={{ gap: Spacing.one }}>
        {wizCard(
          '✏️',
          'I know what it is',
          category === 'travel'
            ? 'Look it up by flight number'
            : category === 'stay'
              ? 'Search for your hotel, or type it in'
              : 'Search for a place, or describe it',
          () => setStep('own'),
        )}
        {wizCard(
          '🔎',
          category === 'travel' ? 'Find flights' : category === 'stay' ? 'Find a place to stay' : 'Find things to do',
          category === 'travel'
            ? 'Fares for this trip'
            : category === 'stay'
              ? 'Hotels and prices for your nights'
              : 'Sights, food, tours and events',
          () => setStep('find'),
        )}
      </View>
    </View>
  );

  const travelStep = (
    <View style={{ gap: Spacing.one }}>
      {wizCard('✈️', 'A flight', contributor ? 'Look it up by flight number' : 'Look it up, or find fares', () => chooseTravel(true), 'A flight')}
      {wizCard('🚆', 'Train, bus, drive or ferry', 'Or any other way of getting there', () => chooseTravel(false), 'Other travel')}
    </View>
  );

  const ownFields = (
    <>
      {wiz ? ownWhere : where}

      {asTodo ? null : (
      <>
      {wiz ? null : (
      <View style={styles.categories}>
        {CATEGORIES.map((c) => {
          const selected = c.value === category;
          return (
            <Pressable
              key={c.value}
              onPress={() => pickCategory(c.value)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.category,
                { borderColor: selected ? Accent : theme.backgroundSelected, backgroundColor: theme.background },
                narrowForm && styles.categoryNarrow,
              ]}>
              <ThemedText style={[styles.categoryIcon, narrowForm && { fontSize: 18, lineHeight: 22 }]}>{c.icon}</ThemedText>
              <ThemedText type="smallBold">{c.label}</ThemedText>
            </Pressable>
          );
        })}
      </View>
      )}

      {category && (
        <>
          {wiz && isFlight ? null : (
          // One sideways row, picked in a quiet outline so it doesn't stack up with the other picks (Mark).
          <HScroll contentContainerStyle={{ gap: Spacing.one }}>
            {categoryOf(category)
              .subtypes.filter((s) => !(wiz && category === 'travel' && (isFlight || s.value === 'flight')))
              .map((s) => (
              <Chip key={s.value} soft label={`${s.icon} ${s.label}`} selected={s.value === subtype} onPress={() => setSubtype(s.value)} />
            ))}
          </HScroll>
          )}

          {category === 'travel' && subtype === 'flight' && flightStep === 'lookup' ? (
            <View style={{ gap: Spacing.two }}>
              <Row>
                <Field
                  label="Flight number"
                  value={flightNumber}
                  onChangeText={(v) => {
                    setFlightNumber(v);
                    setLookNote(null);
                    setChoices(null);
                  }}
                  onSubmitEditing={() => void lookUp()}
                  returnKeyType="search"
                  placeholder="NH105"
                  autoCapitalize="characters"
                  maxLength={LIMITS.flightNumber}
                />
                {dated ? (
                  <DateField
                    label="Date it leaves"
                    value={day}
                    onChange={(v) => {
                      setDay(v);
                      setLookNote(null);
                      setChoices(null);
                    }}
                  />
                ) : null}
                <View style={{ alignSelf: 'flex-end' }}>
                  <Button label={lookBusy ? 'Looking up…' : 'Look up'} variant="secondary" disabled={lookBusy} onPress={() => void lookUp()} />
                </View>
              </Row>
              {choices ? (
                choiceList
              ) : (
                <ThemedText type="small" themeColor="textSecondary">
                  {lookNote ?? 'Type the flight number and the day it leaves. We’ll fill in the airports, terminals and times.'}
                </ThemedText>
              )}
              <Pressable
                onPress={() => {
                  setLookNote(null);
                  setChoices(null);
                  setFlightStep('manual');
                }}
                accessibilityRole="button"
                hitSlop={6}
                style={{ alignSelf: 'flex-start' }}>
                <ThemedText type="small" themeColor="textSecondary">
                  No flight number?{' '}
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    Enter it yourself
                  </ThemedText>
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {category === 'travel' && subtype === 'flight' && flightStep === 'found' ? (
            <FoundFlight
              j={journey({
                id: '',
                tripId: '',
                createdBy: '',
                category: 'travel',
                subtype: 'flight',
                title: '',
                day: lookDate || null,
                time: time || null,
                details: {
                  from,
                  to,
                  endDay: endDay || undefined,
                  endTime: endTime || undefined,
                  airline,
                  flightNumber,
                  fromTerminal,
                  toTerminal,
                  legs: connections.length
                    ? [
                        { from, to, fromCode: from, toCode: to, day: lookDate, time, endDay: endDay || lookDate, endTime, airline, flightNumber, fromTerminal, toTerminal },
                        ...connections.map((c) => ({ ...c, fromCode: c.from, toCode: c.to, endDay: c.endDay || c.day })),
                      ]
                    : undefined,
                },
              })}
              aircraft={aircraft}
              note={lookUse}
              onEdit={() => {
                if (connections.length) setMore(true);
                setFlightStep('manual');
              }}
              onChange={changeFlight}
            />
          ) : null}

          {category === 'travel' && (subtype !== 'flight' || flightStep === 'manual') && (
            <>
              {subtype === 'flight' && !initial ? (
                <Pressable onPress={() => setFlightStep('lookup')} accessibilityRole="button" hitSlop={6} style={{ alignSelf: 'flex-start' }}>
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    ← Look it up by flight number instead
                  </ThemedText>
                </Pressable>
              ) : null}
              {subtype === 'flight' && connections.length > 0 ? (
                <ThemedText type="smallBold" style={styles.legHeading}>
                  Flight 1
                </ThemedText>
              ) : null}
              {subtype === 'flight' && (
                <Row>
                  <Field label="Flight number" value={flightNumber} onChangeText={setFlightNumber} placeholder="NH105" autoCapitalize="characters" maxLength={LIMITS.flightNumber} />
                  <View style={{ alignSelf: 'flex-end' }}>
                    <Button label={lookBusy ? 'Looking up…' : 'Look up'} variant="secondary" disabled={lookBusy} onPress={() => void lookUp()} />
                  </View>
                </Row>
              )}
              {subtype === 'flight' && choices ? choiceList : null}
              {subtype === 'flight' && lookNote && !choices ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {lookNote}
                  {lookOut ? (
                    <>
                      {' '}
                      <ThemedText type="smallBold" style={{ color: Accent }} onPress={() => router.push('/credits')}>
                        Get Travel credits
                      </ThemedText>
                      {' · '}
                      <ThemedText type="smallBold" style={{ color: Accent }} onPress={() => router.push('/pricing')}>
                        See plans
                      </ThemedText>
                    </>
                  ) : null}
                </ThemedText>
              ) : null}
              {subtype === 'flight' ? (
                <Row style={{ alignItems: 'flex-start' }}>
                  <AirportField
                    label="From"
                    value={from}
                    onChange={(v) => {
                      setFrom(v);
                      setFromTerminal('');
                    }}
                    placeholder="City, airport or code"
                  />
                  <AirportField
                    label="To"
                    value={to}
                    onChange={(v) => {
                      setTo(v);
                      setToTerminal('');
                    }}
                    placeholder="City, airport or code"
                  />
                </Row>
              ) : (
                <Row style={{ alignItems: 'flex-start' }}>
                  <PlaceNameField mode="route" label="From" value={from} onChange={setFrom} placeholder={near ?? 'Los Angeles'} />
                  <PlaceNameField mode="route" label="To" value={to} onChange={setTo} placeholder={near ? 'Next town, station or hotel' : 'Hotel del Coronado'} />
                </Row>
              )}
              <Row>
                {dated ? <DateField label="Departure date" value={day} onChange={setDay} /> : null}
                <DateField label="Departs" value={time} onChange={setTime} mode="time" />
              </Row>
              {dated ? (
                <Row>
                  <DateField label="Arrival date (if different)" value={endDay} onChange={setEndDay} min={minEnd} />
                  <DateField label="Arrives" value={endTime} onChange={setEndTime} mode="time" min={minEndTime} />
                </Row>
              ) : null}
              {landsEarlier ? (
                <ThemedText type="small" themeColor="textSecondary">
                  🕒 Lands before it takes off in local time. That&apos;s normal when you cross time zones or the date line. If it
                  actually lands the next day, set the arrival date.
                </ThemedText>
              ) : null}
              {more && subtype === 'flight' &&
                connections.map((c, n) => {
                  const set = (patch: Partial<LegDraft>) => setConnections(connections.map((x, k) => (k === n ? { ...x, ...patch } : x)));
                  return (
                    <View key={n} style={[styles.leg, { borderColor: theme.backgroundSelected }]}>
                      <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <ThemedText type="smallBold" style={styles.legHeading}>
                          Flight {n + 2}
                        </ThemedText>
                        <Pressable onPress={() => setConnections(connections.filter((_, k) => k !== n))} hitSlop={8}>
                          <ThemedText type="small" style={{ color: '#D93F3F' }}>
                            Remove
                          </ThemedText>
                        </Pressable>
                      </Row>
                      <Row>
                        <Field label="Flight number" value={c.flightNumber} onChangeText={(v) => set({ flightNumber: v })} placeholder="LH2034" autoCapitalize="characters" maxLength={LIMITS.flightNumber} />
                        <Field label="Airline (optional)" value={c.airline} onChangeText={(v) => set({ airline: v })} placeholder="Lufthansa" maxLength={LIMITS.itemPlace} />
                      </Row>
                      <Row style={{ alignItems: 'flex-start' }}>
                        <AirportField label="From" value={c.from} onChange={(v) => set({ from: v, fromTerminal: undefined })} placeholder="City, airport or code" />
                        <AirportField label="To" value={c.to} onChange={(v) => set({ to: v, toTerminal: undefined })} placeholder="City, airport or code" />
                      </Row>
                      <Row>
                        <DateField label="Departure date" value={c.day} onChange={(v) => set({ day: v })} />
                        <DateField label="Departs" value={c.time} onChange={(v) => set({ time: v })} mode="time" />
                      </Row>
                      <Row>
                        <DateField label="Arrival date (if different)" value={c.endDay} onChange={(v) => set({ endDay: v })} />
                        <DateField label="Arrives" value={c.endTime} onChange={(v) => set({ endTime: v })} mode="time" />
                      </Row>
                    </View>
                  );
                })}
              {more && subtype === 'flight' ? (
                <Pressable
                  onPress={() => {
                    const prev = connections[connections.length - 1] ?? { to, endDay, day };
                    setConnections([
                      ...connections,
                      { from: prev.to, to: '', day: prev.endDay || prev.day || day, time: '', endDay: '', endTime: '', flightNumber: '', airline: '' },
                    ]);
                  }}
                  hitSlop={6}
                  style={{ alignSelf: 'flex-start' }}>
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    + Add a connecting flight
                  </ThemedText>
                </Pressable>
              ) : null}
            </>
          )}

          {(category === 'stay' || category === 'activity') && hint ? (
            place ? (
              <PlaceCard
                icon={category === 'stay' ? subtypeOf(category, subtype).icon : '📍'}
                label={hint.label}
                name={title || place.name}
                town={place.town}
                address={address}
                finding={findingAddress}
                editing={editAddress}
                onEditAddress={() => setEditAddress(true)}
                onAddress={setAddress}
                onChange={unpick}
              />
            ) : (
              <View style={{ gap: Spacing.two }}>
                <Row>
                  <PlaceNameField
                    label={hint.label}
                    value={title}
                    onChange={(v) => {
                      setTitle(v);
                      setGooglePlaceId('');
                      setEveryday(undefined);
                    }}
                    onPick={choosePlace}
                    onOwn={() => setOwnWords(true)}
                    placeholder={hint.placeholder}
                    category={category}
                    kind={{ category, subtype }}
                    near={near}
                    autoFocus={searchAgain}
                  />
                </Row>
                {ownWords && title.trim() ? (
                  <Row>
                    <PlaceNameField
                      mode="route"
                      label="Address (optional)"
                      value={location}
                      onChange={(v) => {
                        setLocation(v);
                        setAddress('');
                      }}
                      onAddress={setAddress}
                      near={near}
                      placeholder={near ? `Street address, or leave blank for ${near.split(',')[0]}` : 'Street address or town'}
                    />
                  </Row>
                ) : !ownWords && !title.trim() ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {category === 'stay'
                      ? 'Pick it from the list and its address fills in. Somewhere unlisted, like a friend’s place? Type it and choose “Use as your own”.'
                      : 'Pick a place from the list and its address fills in, or type your own plan.'}
                  </ThemedText>
                ) : null}
              </View>
            )
          ) : null}
          {category !== 'travel' && category !== 'stay' && category !== 'activity' && (
            <Row style={{ alignItems: 'flex-start' }}>
              {carRental ? (
                <View style={styles.col}>
                  <Field label="Company (optional)" value={title} onChangeText={setTitle} placeholder="Hertz, Avis, Sixt…" maxLength={LIMITS.itemTitle} />
                </View>
              ) : (
                <View style={styles.col}>
                  <Field label="Name" value={title} onChangeText={setTitle} placeholder={subtypeOf(category, subtype).label} maxLength={LIMITS.itemTitle} />
                </View>
              )}
              <PlaceNameField
                mode="route"
                label={carRental ? 'Pick-up' : 'Where'}
                value={location}
                onChange={(v) => {
                  setLocation(v);
                  setAddress('');
                }}
                onAddress={setAddress}
                placeholder={carRental ? (near ? `${near} airport` : 'Airport or address') : (near ?? 'Lisbon')}
              />
              {carRental ? (
                <View style={styles.col}>
                  <Field label="Drop-off (if different)" value={dropoff} onChangeText={setDropoff} placeholder="Same place" maxLength={LIMITS.itemPlace} />
                </View>
              ) : null}
            </Row>
          )}
          {category === 'activity' && !place && (
            <PlaceNudge title={title} subtype={subtype} venue={venue} keepIdea={keepIdea} onVenue={setVenue} onKeepIdea={setKeepIdea} />
          )}

          {category === 'stay' && (
            <>
              {dated ? (
                <Row>
                  {startDateField ? <DateField label="Check-in date" value={day} onChange={setDay} /> : null}
                  {isIsoDate(day) && !pickCheckout ? (
                    // How many nights, with - and + (Mark, 2026-12-18): faster than a second date box.
                    <View style={{ flex: 1, gap: Spacing.one }}>
                      <ThemedText type="smallBold">Nights</ThemedText>
                      <View style={styles.nightsRow}>
                        {([-1, 1] as const).map((step) => {
                          const n = nightsOf(day, endDay);
                          const off = step < 0 && n <= 1;
                          const btn = (
                            <Pressable
                              key={step}
                              disabled={off}
                              onPress={() => setEndDayRaw(shiftDay(day, Math.max(1, n + step)))}
                              accessibilityRole="button"
                              accessibilityLabel={step < 0 ? 'One night less' : 'One night more'}
                              style={({ pressed }) => [styles.nightsBtn, { borderColor: theme.backgroundSelected, backgroundColor: pressed ? theme.backgroundSelected : theme.background, opacity: off ? 0.4 : 1 }]}>
                              <ThemedText style={{ fontSize: 20, lineHeight: 22 }}>{step < 0 ? '−' : '+'}</ThemedText>
                            </Pressable>
                          );
                          return step < 0 ? (
                            btn
                          ) : (
                            <View key="mid" style={styles.nightsMid}>
                              <ThemedText type="smallBold" style={{ minWidth: 64, textAlign: 'center' }}>
                                {n ? `${n} ${n === 1 ? 'night' : 'nights'}` : 'Pick'}
                              </ThemedText>
                              {btn}
                            </View>
                          );
                        })}
                        {endDay && isIsoDate(endDay) ? (
                          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }} onPress={() => setPickCheckout(true)}>
                            Out {shortDay(endDay)}
                          </ThemedText>
                        ) : null}
                      </View>
                    </View>
                  ) : (
                    <DateField label="Check-out date" value={endDay} onChange={setEndDay} min={minEnd} />
                  )}
                  {startDateField || (isIsoDate(day) && !pickCheckout) ? null : <View style={{ flex: 1 }} />}
                </Row>
              ) : null}
              {more && dated ? (
                <Row>
                  <DateField label="Check-in time" value={time} onChange={setTime} mode="time" />
                  <DateField label="Check-out time" value={endTime} onChange={setEndTime} mode="time" min={minEndTime} />
                </Row>
              ) : null}
            </>
          )}
          {carRental && dated ? (
            <>
              <Row>
                {startDateField ? <DateField label="Pick-up date" value={day} onChange={setDay} /> : null}
                <DateField label="Pick-up time" value={time} onChange={setTime} mode="time" />
                {startDateField ? null : <View style={{ flex: 1 }} />}
              </Row>
              <Row>
                <DateField label="Drop-off date" value={endDay} onChange={setEndDay} min={minEnd} />
                <DateField label="Drop-off time" value={endTime} onChange={setEndTime} mode="time" min={minEndTime} />
              </Row>
            </>
          ) : null}
          {(category === 'activity' || category === 'other') && !(carRental && dated) && (
            <>
              <Row>
                {dated && startDateField ? <DateField label="Date" value={day} onChange={setDay} /> : null}
                <DateField label="Starts" value={time} onChange={setTime} mode="time" />
                {dated && startDateField ? null : <View style={{ flex: 1 }} />}
              </Row>
              {more && dated ? (
                <Row>
                  <DateField label="End date (if not the same day)" value={endDay} onChange={setEndDay} min={minEnd} />
                  <DateField label="Ends" value={endTime} onChange={setEndTime} mode="time" min={minEndTime} />
                </Row>
              ) : null}
            </>
          )}

          <Pressable
            onPress={() => setMore(!more)}
            accessibilityRole="button"
            accessibilityState={{ expanded: more }}
            style={[styles.moreToggle, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={{ color: Accent, flexShrink: 0 }} numberOfLines={1}>
              {more ? '− Fewer options' : '+ More options'}
            </ThemedText>
            {!more ? (
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                {[
                  category === 'travel' && subtype === 'flight' ? 'connecting flights' : '',
                  category === 'stay' ? 'times' : category === 'activity' || (category === 'other' && !carRental) ? 'end time' : '',
                  category === 'travel' ? 'name' : '',
                  category !== 'activity' ? 'confirmation #' : '',
                  'notes',
                  group.length > 1 ? "who's going" : '',
                  contributor ? '' : 'price',
                  attachments || tripId ? 'tickets' : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </ThemedText>
            ) : null}
          </Pressable>
          {more ? (
            <>
          <Row>
            {category === 'travel' && (
              <Field label="Name (optional)" value={title} onChangeText={setTitle} placeholder="Leave blank to auto-fill" maxLength={LIMITS.itemTitle} />
            )}
            {category !== 'activity' && (
              <Field label="Confirmation # (optional)" value={confirmation} onChangeText={setConfirmation} placeholder="ABC123" maxLength={LIMITS.confirmation} />
            )}
            <Field label="Notes (optional)" value={notes} onChangeText={setNotes} placeholder="Anything to remember" maxLength={LIMITS.itemNotes} />
          </Row>

          {group.length > 1 ? (
            <View style={{ gap: Spacing.one }}>
              <ThemedText type="smallBold">Who&apos;s doing this</ThemedText>
              <Row>
                <Chip label="Everyone" selected={!who.length} onPress={() => setWho([])} />
                {group.map((p) => (
                  <Chip
                    key={p.id}
                    user={p}
                    label={shortName(p)}
                    selected={who.includes(p.id)}
                    onPress={() => setWho(who.includes(p.id) ? who.filter((x) => x !== p.id) : [...who, p.id])}
                  />
                ))}
              </Row>
            </View>
          ) : null}

          {contributor ? null : (
          <Row style={{ alignItems: 'flex-end' }}>
            <Field
              label={`Price (${currency})`}
              value={price}
              onChangeText={setPrice}
              placeholder="0"
              keyboardType="decimal-pad"
              style={{ minWidth: 120 }}
            />
            <View style={[styles.segment, { borderColor: theme.backgroundSelected }]} accessibilityRole="radiogroup">
              {[
                { label: 'Total', value: false },
                { label: 'Per person', value: true },
              ].map((o) => (
                <Pressable
                  key={o.label}
                  onPress={() => setPerPerson(o.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: perPerson === o.value }}
                  style={[styles.segmentOption, perPerson === o.value && { backgroundColor: theme.backgroundSelected }]}>
                  <ThemedText type="small" style={{ fontWeight: perPerson === o.value ? '700' : '400' }}>
                    {o.label}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </Row>
          )}

          {attachments || tripId ? (
            <View style={{ gap: Spacing.two }}>
              {attachments ? <ItemAttachments attachments={attachments} /> : null}
              {files.length ? (
                <ThemedText type="small" themeColor="textSecondary">
                  To attach on save: {files.map((f) => f.name).join(', ')}{' '}
                  <ThemedText type="small" themeColor="textSecondary" style={{ textDecorationLine: 'underline' }} onPress={() => setFiles([])}>
                    clear
                  </ThemedText>
                </ThemedText>
              ) : null}
              <Button label="📎 Attach a ticket or booking (PDF or photo)" variant="secondary" onPress={addFiles} />
            </View>
          ) : null}

            </>
          ) : null}

          {placement || contributor ? null : (
            <ThemedText type="small" themeColor="textSecondary">
              No date yet? Leave it blank and it goes under Ideas until you schedule it.
            </ThemedText>
          )}
        </>
      )}
      </>
      )}
    </>
  );
  const fields = !wiz
    ? ownFields
    : step === 'type'
      ? typeStep
      : step === 'travel'
        ? travelStep
        : step === 'how'
        ? howStep
        : step === 'find' && category && category !== 'other'
          ? (findForm?.({ focus: category, day: asIdea || contributor ? null : day || null }) ?? ownFields)
          : ownFields;

  const footer = category && !asTodo && !finding && (!wiz || step === 'own') ? (
    <>
      <ErrorText message={error} />
      <Row>
        <Button label={busy ? 'Saving...' : initial ? 'Save' : 'Add'} disabled={busy || uploading} onPress={save} />
        {onCancel && <Button label="Cancel" variant="secondary" onPress={onCancel} />}
      </Row>
    </>
  ) : null;

  if (sheet) {
    return (
      <View
        ref={swipe}
        style={[
          styles.sheet,
          { backgroundColor: theme.backgroundElement },
          onSwipeClose && styles.sheetPhone,
          // Finding: a steady tall sheet, so it doesn't jump in size between kinds.
          // The wizard keeps one height through its steps, so the sheet doesn't jump around (Mark).
          wiz ? { height: onSwipeClose ? Math.round(winH * 0.9) : Math.min(760, Math.round(winH * 0.85)) } : null,
          onSwipeClose && kbd.lift ? { marginBottom: kbd.lift, ...(wiz ? { height: Math.min(Math.round(winH * 0.9), kbd.room - 12) } : { maxHeight: kbd.room - 12 }) } : null,
        ]}>
        {onSwipeClose ? <SheetGrab onClose={onSwipeClose} style={{ marginBottom: -Spacing.two }} /> : null}
        <View style={[styles.sheetHead, { borderColor: theme.backgroundSelected }]}>
          {heading}
          {onCancel ? (
            <Pressable onPress={onCancel} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <ThemedText style={{ fontSize: 20, lineHeight: 24 }} themeColor="textSecondary">
                ✕
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <ScrollView style={styles.sheetBody} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          {fields}
        </ScrollView>
        {footer ? <View style={[styles.sheetFoot, { borderColor: theme.backgroundSelected }]}>{footer}</View> : null}
      </View>
    );
  }
  return (
    <Card>
      {heading}
      {fields}
      {footer}
    </Card>
  );
}

/**
 * A looked-up flight, as the person will see it on the trip: route, local times, terminals, airline and
 * length. Edit opens every field; Change flight goes back to the number and date.
 */
function FoundFlight({
  j,
  aircraft,
  note,
  onEdit,
  onChange,
}: {
  j: ReturnType<typeof journey>;
  aircraft: string;
  /** What the lookup used, when worth saying ("2 free lookups left this month"). */
  note?: string | null;
  onEdit: () => void;
  onChange: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.placeCard, { flexDirection: 'column', alignItems: 'stretch', borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two }}>
        <ThemedText type="smallBold">✓ Found your flight</ThemedText>
        <View style={{ flexDirection: 'row', gap: Spacing.three }}>
          <Pressable onPress={onEdit} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Edit
            </ThemedText>
          </Pressable>
          <Pressable onPress={onChange} accessibilityRole="button" hitSlop={6}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Change flight
            </ThemedText>
          </Pressable>
        </View>
      </View>
      {j ? <FlightTimeline j={j} /> : null}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
        {[aircraft, 'Scheduled times, local at each airport. Check them against your booking.'].filter(Boolean).join(' · ')}
      </ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/**
 * A flight number's legs that day as choices: one leg alone, or the whole flight when its legs connect
 * (LAX → HND, HND → BKK, or LAX → HND → BKK).
 */
function flightChoices(flights: LookedUpFlight[]): LookedUpFlight[][] {
  const singles = flights.map((f) => [f]);
  const chained = flights.length > 1 && flights.every((f, n) => n === 0 || flights[n - 1].to.code === f.from.code);
  return chained ? [flights, ...singles] : singles;
}

/** "San Diego International (SAN), Terminal 2": where a looked-up flight leaves from, for directions. */
function airportAddress(e: LookupEnd): string {
  const a = airportByCode(e.code);
  return [`${a ? airportLabel(a) : e.name} (${e.code})`, terminalLabel(e.terminal)].filter(Boolean).join(', ');
}

/**
 * The place a stay or activity is at, once picked: its name and street address as one card, with Change
 * to search again. The address comes from OpenStreetMap; when it has none, the person can type it.
 */
function PlaceCard({
  icon,
  label,
  name,
  town,
  address,
  finding,
  editing,
  onEditAddress,
  onAddress,
  onChange,
}: {
  icon: string;
  label: string;
  name: string;
  town?: string;
  address: string;
  finding: boolean;
  editing: boolean;
  onEditAddress: () => void;
  onAddress: (v: string) => void;
  onChange: () => void;
}) {
  const theme = useTheme();
  const shown = address || town;
  return (
    <View style={{ gap: Spacing.one }}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={[styles.placeCard, { borderColor: theme.backgroundSelected, backgroundColor: theme.background }]}>
        <ThemedText style={styles.placeIcon}>{icon}</ThemedText>
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {name}
          </ThemedText>
          {editing ? null : (
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
              {finding && !address ? `${town ? `${town} · ` : ''}Finding the address…` : shown || 'No address yet'}
            </ThemedText>
          )}
          {!editing && !finding ? (
            <Pressable onPress={onEditAddress} hitSlop={6} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
              <ThemedText type="small" style={{ color: Accent }}>
                {address ? 'Edit address' : 'Add the street address'}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={onChange} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Change ${label.toLowerCase()}`}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Change
          </ThemedText>
        </Pressable>
      </View>
      {editing ? (
        <Field label="Address" value={address} onChangeText={onAddress} placeholder={town ? `Street address in ${town}` : 'Street address'} maxLength={LIMITS.itemPlace} autoFocus />
      ) : null}
    </View>
  );
}

/** Which airports the From and To fields were read as, e.g. "SAN San Diego International → MUC Munich Airport". */
const styles = StyleSheet.create({
  // Same share of the row as DateField, so Name / Where line up with the date columns.
  col: { flexGrow: 1, flexBasis: 0, minWidth: 160 },
  placeCard: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, borderWidth: 1, borderRadius: 12, padding: Spacing.three },
  placeIcon: { fontSize: 22, lineHeight: 28 },
  choice: { borderWidth: 1, borderRadius: 10, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, gap: 2 },
  moreToggle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderTopWidth: 1, paddingTop: Spacing.three },
  goesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  typeTile: { flexBasis: '45%', flexGrow: 1, flexShrink: 1, minWidth: 130, borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 2 },
  wizCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 14, paddingVertical: Spacing.three, paddingHorizontal: Spacing.three },
  goes: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
  placeSeg: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, padding: 3, gap: 3 },
  placeSegItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: 'transparent', paddingVertical: Spacing.one + 2 },
  sheet: { borderRadius: 18, overflow: 'hidden', maxHeight: '100%', flexShrink: 1, width: '100%' },
  sheetPhone: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingTop: Spacing.one },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, borderBottomWidth: 1 },
  sheetBody: { flexGrow: 0, flexShrink: 1 },
  sheetContent: { padding: Spacing.three, gap: Spacing.two },
  sheetFoot: { borderTopWidth: 1, paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, gap: Spacing.two },
  legHeading: { fontSize: 13, textTransform: 'uppercase', letterSpacing: 0.6 },
  leg: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  category: {
    flexGrow: 1,
    flexBasis: 70,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    borderWidth: 2,
  },
  categoryIcon: { fontSize: 22, lineHeight: 28 },
  categoryNarrow: { flexBasis: 60, paddingVertical: Spacing.one + 2, borderRadius: 12, borderWidth: 1.5 },
  nightsRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 42 },
  nightsMid: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nightsBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', borderWidth: 1, borderRadius: Spacing.two, padding: 2, alignSelf: 'flex-end' },
  segmentOption: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two - 1, borderRadius: Spacing.two - 2 },
});

/** Largest difference between two local clocks on Earth (UTC+14 vs UTC-12), in minutes. */
/** An ISO date moved by n days (noon UTC, so no daylight-saving slips). */
const shiftDay = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const MAX_CLOCK_GAP = 26 * 60;
/** Nights between check-in and check-out (0 when there's no check-out yet). */
const nightsOf = (from: string, to: string) => (isIsoDate(from) && isIsoDate(to) && to > from ? Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000) : 0);

/** Minutes since 1970 for a local date and time, ignoring time zones. */
function localMinutes(day: string, time: string): number {
  return Date.parse(`${day}T${time}:00Z`) / 60000;
}
