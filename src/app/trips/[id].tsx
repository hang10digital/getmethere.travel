import { usePageTitle } from '@/lib/nav-trail';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { onPhotoText } from '@/components/photo-scrim';
import { BudgetView } from '@/components/budget-view';
import { CalendarView } from '@/components/calendar-view';
import { type CostDraft, ItemForm } from '@/components/item-form';
import { ItemRow, type PlanVotes } from '@/components/item-row';
import { PlanExtrasContext } from '@/components/plan-line';
import { TakePlanContext } from '@/components/take-plan';
import { takePlan } from '@/lib/take-plan';
import { flightConnections } from '@/lib/connections';
import { withChanges, type InlineEdit, type PayDraft, type PlanGuest, type PriceDraft } from '@/components/plan-inline-edit';
import { IDEAS_FIRST, IdeaGroupTitle, IdeaTools, NO_IDEA_FILTERS, organizeIdeas, ShowMoreIdeas, type IdeaFilters } from '@/components/ideas-tools';
import { LineIcon } from '@/components/line-icon';
import { useNavMode } from '@/components/main-nav';
import { TabPlusTaker } from '@/lib/tab-plus';
import { PlanManage, PlanMoves } from '@/components/plan-actions';
import { JustChanged, useFlashedPlan, useScrollToFlashed } from '@/components/just-changed';
import { CompactRow, DayHeader, dayPlaces, Expander, ItemSheet, PhotoDay, SpanMarkerRow, TypeFilter, type ItineraryView, type TypeFilterValue, useItineraryView, ViewSwitch } from '@/components/itinerary-views';
import { PlannerAvatars, ShareSheet, VisibilityPicker } from '@/components/share-sheet';
import { FamilyFaces } from '@/components/trip-family';
import { PrintTrip } from '@/components/print-trip';
import { isTripOngoing, localToday, TodayView } from '@/components/today-view';
import { openNights } from '@/lib/open-nights';
import { JumpToToday, TodayCard, useTripNow } from '@/components/today-card';
import { heading, ThemedText } from '@/components/themed-text';
import { HeroTop } from '@/components/hero-top';
import { TripCover } from '@/components/trip-cover';
import { TripAuthorBar } from '@/components/trip-author';
import { TripCardsCard } from '@/components/trip-cards';
import { TripFacts, TripOverview } from '@/components/trip-overview';
import { TripStagePill } from '@/components/trip-stage-pill';
import { TripAlbumSetting } from '@/components/trip-album-card';
import { ShareTripSheet, TripTools } from '@/components/trip-tools';
import { siteUrl } from '@/lib/share';
import { TripShareSheet, type ShareMode, type StoryKind } from '@/components/trip-share-sheet';
import { ShareMoment } from '@/components/share-moment';
import { useFriendVotes } from '@/lib/share-polls';
import { TripRecapView } from '@/components/trip-recap';
import { PhotoReel } from '@/components/photo-reel';
import { previewSlides, tripEnded } from '@/lib/trip-recap';
import { CountryEssentials } from '@/components/country-essentials';
import { TripDatesGrid } from '@/components/trip-dates-grid';
import { TripPackingSheet } from '@/components/trip-packing';
import { useTripAlbum } from '@/lib/trip-album';
import { familyReminders, familySummary, useMyFamily, useTripFamily } from '@/lib/family';
import { TripMap } from '@/components/trip-map';
import { TripFiles } from '@/components/trip-files';
import { Button, Card, Chip, ErrorText, Field, Row, Screen, Segmented } from '@/components/ui';
import { autoStage, STAGE_LABEL, tripStage, type TripStageOverride } from '@/lib/trip-stage';
import { fitAroundPlans, TripDatesEditor, whenFields } from '@/components/trip-when';
import { Accent, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { askTripAssistant, useHideAskBubble } from '@/lib/ask-bubble';
import { LIMITS } from '@/lib/limits';
import { daysBetween, daysUntil, formatDay, formatRange } from '@/lib/dates';
import { scheduleOn, suggestDays } from '@/lib/suggest-day';
import { moveClash, type MoveClash } from '@/lib/idea-date';
import { flightDealItems } from '@/lib/deals';
import { DayPicker } from '@/components/day-picker';
import { ResourceSheet } from '@/components/resource-sheet';
import { TripResources } from '@/components/trip-resources-ui';
import { isPro } from '@/lib/pro';
import { useClientsOnTrips } from '@/lib/site-settings';
import { removeTripResource, sampleDaySource, useTripResources, type TripResource } from '@/lib/trip-resources';
import { NotFoundView } from '@/components/not-found-view';
import { ArchivedTripView } from '@/components/archived-trip';
import { MakeItYours } from '@/components/join-sheet';
import { TravelLoading } from '@/components/travel-loading';
import { useLoad } from '@/hooks/use-load';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import {
  addItem,
  copyTrip,
  deleteItem,
  deleteTrip,
  loadTrip,
  PlanLimitError,
  updateItem,
  loadComments,
  loadWallet,
  setRsvp,
  tripCanInvite,
  updateTrip,
  watchComments,
  watchTrip,
  type RoutePlace,
} from '@/lib/api';
import { type SpanMarker, spanMarkers } from '@/lib/essentials';
import { itemInput, moveToDay, moveWithinDay, nextFreeTime, toIdea, type ItemPatch } from '@/lib/reorder';
import { isCarRental, itemTime, tripDates, tripTownOn } from '@/lib/item-types';
import { useTripAttachments } from '@/lib/attachments';
import { attendeesOf, budgetPeople, expenseCost, guestName, expenseItem, formatMoney, setItemCost, summarize, tripCurrency, useRates, useTripBudget } from '@/lib/budget';
import { TripPhotosProvider, useTripPhotos } from '@/lib/place-photos';
import { useTripPhotoOf } from '@/lib/plan-photo';
import { pickAndUploadPhoto } from '@/lib/photos';
import { getPrefs, usePrefs } from '@/lib/prefs';
import { groupSummary, isOnTrip, memberOf, RSVP_CHOICES } from '@/lib/group';
import { clearPendingEmailInvite, openInviteEmail, takePendingEmailInvite } from '@/lib/invite-email';
import { TripChat } from '@/components/trip-chat';
import { TripEvents } from '@/components/trip-events';
import { CarPrompts } from '@/components/car-prompt';
import { PassportNotice } from '@/components/travel-docs-ui';
import { EntryNotice } from '@/components/entry-notice';
import { tripEntry, yellowFeverOn } from '@/lib/entry-check';
import { usePassports, usePrivateFacts } from '@/lib/nationality';
import { entryIssues, permitIssues } from '@/lib/trip-check';
import { idpFor, type IdpAnswer } from '@/lib/driving-rules';
import { countryCodeOf } from '@/lib/place-country';
import { TRUSTED_TRAVELLER } from '@/lib/travel-docs';
import { useTravelDocs } from '@/lib/travel-docs-api';
import { countryPath } from '@/lib/country-guide';
import { tripCountries, tripDestinations } from '@/lib/trip-stats';
import { tripCurrencies } from '@/lib/currency';
import { TripMoney } from '@/components/currency-ui';
import { CheckAction, TripCheckCard, useHiddenCheck, useIgnoredIssues, useTripCheck } from '@/components/trip-check';
import { hotelSearchUrl } from '@/lib/affiliate';
import { EmailImports, EmailInboxCard } from '@/components/email-import';
import { LinkImportForm } from '@/components/link-import';
import { TripFinder } from '@/components/trip-finder';
import { useEmailImports } from '@/lib/email-import';
import { CoverPicker } from '@/components/cover-picker';
import { ClientPanel } from '@/components/client-panel';
import { OptionFooter, OptionsBox, PollCard } from '@/components/option-ui';
import { CompareSheet, PollsUpsell, TitledSheet } from '@/components/compare-sheet';
import { DayOrderSheet } from '@/components/day-order';
import { dayRuns } from '@/lib/day-route';
import { dayUnits, foldedIds, markUndecided, leaderOf, newChoiceId, openSets, pickChanges, pollName, setOf, settled } from '@/lib/options';
import { type NewItem, updateItem as showItemNow, canEditTrip, canSuggestTrip, getState, selectComments, selectUnread, selectUnreadMentions, selectAuthReady, selectCurrentUser, selectItems, selectTrip, selectUser, useStore } from '@/lib/store';
import { shortName } from '@/lib/profile';
import { pollVotes, setTripVote, useTripVotes } from '@/lib/trip-votes';
import { addTodo, bookingWords, isBooked, markItemBooked, needsBooking, removeTodo, setTodoDone, todoIssues, todoLines, updateTodo, useTripTodos, type TodoLine } from '@/lib/trip-todos';
import { personLabel, TodoCard, TodoComposer, type BookingControls, type TodoPowers } from '@/components/trip-todos';
import { carPlanFrom, type CarPrompt } from '@/lib/rental-cars';
import type { ItineraryItem, User } from '@/lib/types';
import { askToJoin } from '@/lib/join-prompt';
import { usePageMeta } from '@/lib/page-meta';

type Tab = 'itinerary' | 'recap' | 'ideas' | 'resources' | 'chat' | 'files' | 'budget' | 'tools' | 'clients' | 'settings';
type Filter = TypeFilterValue;

export default function TripScreen() {
  const clientsOn = useClientsOnTrips();
  const { id, tab: tabParam, item: itemParam } = useLocalSearchParams<{ id: string; tab?: string; item?: string }>();
  const trip = useStore(selectTrip(id), id);
  // The plan the trip assistant (Ask AI panel) last added or changed: ringed and scrolled into view.
  const { itemId: flashedId, n: flashN } = useFlashedPlan(id);
  useScrollToFlashed(flashedId, flashN);
  usePageTitle(trip?.title);
  usePageMeta(
    trip && trip.visibility !== 'private'
      ? {
          title: trip.title,
          description: `${trip.title}: a day-by-day trip plan${trip.destination ? ` for ${trip.destination}` : ''}. Copy it and make it yours on getmethere.travel.`,
          image: trip.coverUrl,
          // Link-only trips are for people with the link, not search results.
          noindex: trip.visibility !== 'public',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Trip',
            name: trip.title,
            ...(trip.destination ? { itinerary: { '@type': 'Place', name: trip.destination } } : {}),
            ...(trip.coverUrl ? { image: trip.coverUrl } : {}),
          },
        }
      : null,
  );
  const items = useStore(selectItems(id), id);
  // Options to choose from count once (the pick, or the first until one is picked) everywhere but the day list.
  const plan = useMemo(() => settled(items), [items]);
  // Flights booked as separate plans that connect (changing planes), for the terminal help on the later one.
  const connections = useMemo(() => flightConnections(items), [items]);
  // On the trip: "now" in the trip's own time zone, for the Today card and the route's You are here.
  const tripNow = useTripNow(plan);
  // The days the dated plans cover: trip settings keeps exact dates around them.
  const planSpan = useMemo(() => {
    const { start, end } = tripDates(plan);
    return start ? { start, end: end ?? start } : null;
  }, [plan]);
  const user = useStore(selectCurrentUser);
  const authReady = useStore(selectAuthReady);
  const owner = useStore(selectUser(trip?.ownerId ?? ''), trip?.ownerId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [chosenTab, setTab] = useState<Tab | null>(null);
  const [sharing, setSharing] = useState(false);
  // The Share button on the cover (Mark, 2026-12-16: too good to keep only in Trip tools).
  const [shareOpen, setShareOpen] = useState(false);
  const [savedView, setView] = useItineraryView();
  const { itineraryView: defaultView, currency: homeCurrency } = usePrefs();
  const moneyCountries = useMemo(() => tripCountries(tripDestinations(items)), [items]);
  const moneyCurrencies = useMemo(() => tripCurrencies(moneyCountries, homeCurrency), [moneyCountries, homeCurrency]);
  const [openId, setOpenId] = useState<string | null>(null);
  // An item opened from a stay's night or check-out line, in any view.
  const [sheetId, setSheetId] = useState<string | null>(null);
  // ?item=<id> (a 🔔 about one plan, e.g. a lower price): open that plan once it has loaded.
  const [itemOpened, setItemOpened] = useState(false);
  if (itemParam && !itemOpened && items.some((i) => i.id === itemParam)) {
    setItemOpened(true);
    setSheetId(itemParam);
  }
  // Trip check: issues they said are fine. "Fix with assistant" asks the trip assistant in the Ask AI panel.
  const [ignoredIssues, ignoreIssue] = useIgnoredIssues(id);
  const planIssues = useTripCheck(plan);
  // "Check my trip" from Trip tools: the check on demand, in a sheet.
  const [checking, setChecking] = useState(false);
  // "Hide for now" on the itinerary's card: the issue ids showing then; the card returns when a new one turns up.
  const [hiddenCheck, hideCheck] = useHiddenCheck(id);
  // To-dos: plans marked To book plus loose ones (insurance...), for the people on the trip.
  const todos = useTripTodos(id, !!trip && isOnTrip(trip, user?.id));
  const album = useTripAlbum(id, !!trip && !!user && isOnTrip(trip, user.id));
  // Kids, grown-ups and pets from people's profiles (family-members.sql): on the trip without being invited.
  const family = useTripFamily(id, !!trip && !!user && isOnTrip(trip, user.id));
  const myFamily = useMyFamily(user?.id);
  const todoList = useMemo(() => todoLines(plan, todos.todos), [plan, todos.todos]);
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const [titleSaved, setTitleSaved] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [confirmingArchive, setConfirmingArchive] = useState(false);
  const [online, setOnline] = useState<string[]>([]);
  const isPlanner = !!trip && canEditTrip(trip, user?.id ?? null);
  // Contributors add ideas (and change their own) and vote, but don't change the itinerary.
  const canSuggest = !!trip && canSuggestTrip(trip, user?.id ?? null);
  const contributor = canSuggest && !isPlanner;
  // Owner or anyone added to the trip (planners and viewers): sees it even when private, and who's going.
  const onTrip = !!trip && isOnTrip(trip, user?.id);
  const myMembership = trip ? memberOf(trip, user?.id) : undefined;
  const [mineOnly, setMineOnly] = useState(false);
  const [emailInvite, setEmailInvite] = useState(() => takePendingEmailInvite(id));
  const people = useStore(
    (s) =>
      trip
        ? [trip.ownerId, ...trip.memberIds].map((uid) => s.users.find((u) => u.id === uid)).filter((u): u is User => !!u)
        : [],
    trip ? [trip.ownerId, ...trip.memberIds].join(',') : '',
  );
  // Co-planners see each other's changes as they happen, and who else has the trip open.
  useEffect(() => (onTrip ? watchTrip(id, setOnline) : undefined), [id, onTrip]);
  // Trip chat: private to the people on the trip. Loaded up front for the unread count and per-plan counts.
  useLoad(() => (onTrip ? loadComments(id) : Promise.resolve()), `${id}:${onTrip}`);
  // Your own Wallet, for "Your cards on this trip" and points or cash on plans (private to you).
  useLoad(() => (user && onTrip ? loadWallet() : Promise.resolve()), `${user?.id ?? ''}:${onTrip}`);
  useEffect(() => (onTrip ? watchComments(id) : undefined), [id, onTrip]);
  const comments = useStore(selectComments(id), id);
  const unread = useStore(selectUnread(id), id);
  const unreadMentions = useStore(selectUnreadMentions(id), id);
  const [chatAbout, setChatAbout] = useState<string | null>(null);
  // 👍 / 👎 on plans: everyone on the trip sees them; planners and contributors vote.
  const tripVotes = useTripVotes(id, onTrip);
  const usersById = useStore((s) => s.users);
  // Trip check also lists to-dos that are overdue, or that nobody has taken on a group trip.
  // Visa and entry for you (your private nationality, or your saved passports): countries on the trip that need
  // a permit or visa show in Trip check and, for anyone on the trip, as a notice on the itinerary.
  const passports = usePassports();
  const passportSig = passports.codes.join(',');
  const entryAnswers = useMemo(() => tripEntry(passportSig ? passportSig.split(',') : [], moneyCountries), [passportSig, moneyCountries]);
  // Rental cars in countries that want an International Driving Permit on your licence (your private licence
  // country, else the country of your home city), and countries that want a yellow fever certificate.
  const { facts: privateFacts } = usePrivateFacts();
  const licence = privateFacts.licence ?? (user?.homeCity ? countryCodeOf(user.homeCity) : undefined);
  const permits = useMemo(() => {
    const carCountries = [...new Set(items.filter((i) => isCarRental(i) && i.details.location).map((i) => countryCodeOf(i.details.location!)).filter((c): c is string => !!c))];
    return {
      idp: licence ? carCountries.map((c) => idpFor(licence, c)).filter((a): a is IdpAnswer => !!a) : [],
      yellowFever: yellowFeverOn(moneyCountries),
    };
  }, [items, licence, moneyCountries]);
  const { docs: myDocs } = useTravelDocs();
  const ktnNotice =
    trip?.endDate && myDocs.ktnExpires && myDocs.ktnExpires < trip.endDate
      ? { label: TRUSTED_TRAVELLER.find((t) => t.id === myDocs.ktnKind)?.label ?? 'trusted traveller membership', expires: myDocs.ktnExpires }
      : null;
  const tripIssues = [
    ...planIssues,
    ...todoIssues(todoList, { group: people.length > 1, today: localToday() }),
    ...entryIssues(entryAnswers, trip?.startDate ?? localToday()),
    ...permitIssues(permits, trip?.startDate ?? localToday()),
  ];
  const openIssues = tripIssues.filter((i) => !ignoredIssues.has(i.id));
  // Tickets and files are private to planners: nothing is fetched for anyone else.
  const attachments = useTripAttachments(id, isPlanner);
  const filesFor = (itemId: string) => (isPlanner ? attachments.filter((a) => a.itemId === itemId) : undefined);
  // Prices are private to planners too.
  const money = useTripBudget(id, isPlanner);
  // Group budgeting (per person, settle up, guests) unlocks with a paid planner on the trip, like invites.
  const [groupTools, setGroupTools] = useState<boolean | null>(null);
  const plannerPlans = useStore(
    (s) => (trip ? [trip.ownerId, ...trip.memberIds].map((uid) => s.users.find((u) => u.id === uid)?.plan ?? '').join(',') : ''),
    trip ? [trip.ownerId, ...trip.memberIds].join(',') : '',
  );
  useEffect(() => {
    if (!isPlanner) return;
    let live = true;
    tripCanInvite(id)
      .then((ok) => live && setGroupTools(ok))
      .catch(() => live && setGroupTools(true));
    return () => {
      live = false;
    };
  }, [id, isPlanner, plannerPlans]);
  // Saved for this trip (guides, neighbourhoods, days, cities): only for the people on it.
  const resources = useTripResources(id, onTrip);
  // Plans from forwarded booking emails, waiting for a planner to add them.
  const emailImports = useEmailImports(id, isPlanner);
  const costFor = (itemId: string) => (isPlanner ? money.costs.find((c) => c.itemId === itemId) : undefined);
  const currency = tripCurrency(money.budget, [...money.costs, ...money.expenses.map(expenseCost)]);
  // New prices: the trip's budget currency if one was set, else the traveller's own (profile preferences).
  const newPriceCurrency = money.budget?.currency ?? getPrefs().currency;
  const saveCost = (itemId: string, cost: CostDraft) => {
    const had = money.costs.some((c) => c.itemId === itemId);
    // Leave things alone when there was no price and none was typed (and before budget.sql is run).
    if (!cost && !had) return Promise.resolve();
    return setItemCost(id, itemId, cost);
  };
  // Costs split across everyone going (and maybes), plus any guests the budget adds.
  const splitPeople = trip ? budgetPeople(trip, money.budget, family.list) : null;
  const rates = useRates(currency, isPlanner && [...money.costs, ...money.expenses].some((c) => c.currency !== currency));
  // One photo per stay and activity across the trip: nothing repeats, and the cover counts.
  const photos = useTripPhotos(items, trip?.coverUrl);
  // The itinerary's photo for a plan, stock stand-ins included (the Preview reel and social cards show the
  // same photos the page shows).
  const tripPhotoOf = useTripPhotoOf(items, photos);
  const photoOf = useCallback((i: ItineraryItem) => tripPhotoOf(i) ?? null, [tripPhotoOf]);
  // Wide screens get a side column with the trip's figures, route and people.
  const { width: winW } = useWindowDimensions();
  const wide = winW >= 1000;
  // Phones: a smaller cover title, so the photo still shows.
  const phone = winW < 640;
  const theme = useTheme();
  const edge = usePopupEdge();
  const [filter, setFilter] = useState<Filter>('all');
  // Photos, Cards and List: days fold by a tap on their header (one shared set, so switching views keeps it).
  // Until someone folds or opens one, days already past are folded while the trip is still going; a trip
  // that is over opens in full, so it reads as a story.
  const [folded, setFolded] = useState<Set<string> | null>(null);
  const [adding, setAdding] = useState(false);
  // How the Ideas tab is filtered and sorted (a long list needs organising).
  const [ideaFilters, setIdeaFiltersRaw] = useState<IdeaFilters>(NO_IDEA_FILTERS);
  // How many ideas each section shows (by section title); a long list stops at a few, then "Show more".
  const [ideasOpen, setIdeasOpen] = useState<Record<string, number>>({});
  const setIdeaFilters = (f: IdeaFilters) => {
    setIdeaFiltersRaw(f);
    setIdeasOpen({});
  };
  // optionOf: adding another option for this plan (the two become a set the client picks from).
  // preset: a rental car from a Need a car? prompt, already filled in.
  const [addDefaults, setAddDefaults] = useState<{
    day: string | null;
    time?: string;
    idea: boolean;
    optionOf?: ItineraryItem;
    preset?: ReturnType<typeof carPlanFrom>;
    /** Opens on "From a link" (ideas from a reel, video, blog or Google Maps list). */
    link?: boolean;
    /** The general + Add (not a day's own +): a new stay starts on the first nights with nowhere to sleep. */
    auto?: boolean;
    /** A quick-start button on an empty trip: the Add wizard opens on this kind. */
    type?: 'travel' | 'stay' | 'activity';
  }>({ day: null, idea: false });
  const [coverBusy, setCoverBusy] = useState(false);
  // Options the group votes on: the plan being compared with another, the upsell when the trip has no
  // paid planner, and the Trip tools sheet that gathers every open poll.
  const [comparingId, setComparingId] = useState<string | null>(null);
  const [pollsUpsell, setPollsUpsell] = useState(false);
  const [pollsOpen, setPollsOpen] = useState(false);
  // Share on social (route video, carousel, story cards); `poll` opens on a "Help us pick" card for that set.
  const [social, setSocial] = useState<{ mode: ShareMode; story?: StoryKind; poll?: string } | null>(null);
  const [friendBump, setFriendBump] = useState(0);
  // The preview reel on an upcoming trip's cover (where in the reel it's playing from).
  const [previewAt, setPreviewAt] = useState<number | null>(null);
  const friendVotes = useFriendVotes(trip?.id, onTrip && !!user, friendBump);
  // Group trip tools: the date grid and the packing lists open in sheets from Trip tools.
  const [datesOpen, setDatesOpen] = useState(false);
  const [packingOpen, setPackingOpen] = useState(false);
  // Moving an idea onto the itinerary: the idea whose day is being picked. Then the last move of any
  // plan (onto a day, a day earlier or later, up or down, back to Ideas), with how things were, for Undo.
  const [schedulingId, setSchedulingId] = useState<string | null>(null);
  // `inline`: a plan changed in place (date, people, price…); more changes to it fold into one Undo.
  // `costs`: prices as they were before, for Undo (null: there was none).
  const [moved, setMoved] = useState<{ before: ItineraryItem[]; what: string; day?: string; inline?: string; costs?: { itemId: string; cost: CostDraft }[] } | null>(
    null,
  );
  // Copying a saved sample day onto a day: its stops once loaded, then what was added (for Undo).
  const [copyLoading, setCopyLoading] = useState<string | null>(null);
  const [copyingDay, setCopyingDay] = useState<{ resource: TripResource; stops: ItineraryItem[] } | null>(null);
  const [copied, setCopied] = useState<{ ids: string[]; day: string; what?: string } | null>(null);
  // A saved guide, neighbourhood, city or sample day opened in a sheet, to add its places without leaving.
  const [openResource, setOpenResource] = useState<TripResource | null>(null);
  useEffect(() => {
    if (!moved && !copied) return;
    const t = setTimeout(() => {
      setMoved(null);
      setCopied(null);
    }, 8000);
    return () => clearTimeout(t);
  }, [moved, copied]);
  // Reload when the signed-in user changes: a private trip only becomes visible once its planner is signed in.
  const { loading } = useLoad(() => loadTrip(id), `${id}:${authReady}:${user?.id ?? ''}`);

  const canView = trip && (trip.visibility !== 'private' || isOnTrip(trip, user?.id));
  // Trip Chat has its own box at the bottom: no Ask AI bubble on top of it. (The trip assistant lives in the
  // bubble's panel now: "This trip".)
  useHideAskBubble(chosenTab === 'chat');
  // The day whose Best order sheet is open (day-order.tsx).
  const [orderingDay, setOrderingDay] = useState<string | null>(null);
  // Phones and tablets: the round + in the bottom tabs adds to this trip (no + Add row on the page).
  const tabsNav = useNavMode() === 'tabs';
  // Only say "not found" once sign-in and the trip fetch have both finished.
  if ((!trip || !canView) && (loading || !authReady)) return <Screen><TravelLoading /></Screen>;
  if (!trip || !canView) {
    return <NotFoundView title="Trip not found" message="It may be private, or it was deleted." />;
  }
  // Archived trips are locked away (trip-archive-lock.sql): the owner gets Unarchive / Delete, everyone else a dead end.
  if (trip.archived) {
    return trip.ownerId === user?.id ? <ArchivedTripView trip={trip} /> : <NotFoundView title="Trip not found" message="It may be private, or it was deleted." />;
  }

  const editable = canEditTrip(trip, user?.id ?? null);
  // Options to vote on are a group tool (Traveller and up): one paid planner on the trip is enough, like
  // invites. Professional planners always can (their client picks). Allowed while that's being checked.
  const canMakeOptions = groupTools !== false || (!!user && isPro(user.plan));
  // ?tab=ideas or ?tab=resources opens that tab (the "Added to …" note after adding something links there).
  // Once a trip is over it gets a Recap (numbers, photo reel, journal). People who went open on it; anyone
  // else opens on the itinerary (the plans are what they came for) unless the link says ?tab=recap.
  const ended = tripEnded(trip, localToday());
  // Before (and during) a trip: its plans' photos as a reel to get excited about, from a pill on the cover.
  const toGo = trip.startDate ? daysUntil(trip.startDate) : null;
  const preview = (ended || trip.archived ? [] : previewSlides(trip, items, photoOf)).map((s) =>
    // The cover counts down: "12 days to go · Lisbon · Porto".
    s.key === 'cover' && toGo !== null && toGo > 0 ? { ...s, caption: [toGo === 1 ? 'Tomorrow' : `${toGo} days to go`, s.caption].filter(Boolean).join(' · ') } : s,
  );
  // Trip tools is a phones-only tab: on a wider window its cards are the side column again.
  const tab: Tab =
    (chosenTab === 'tools' && wide ? null : chosenTab) ??
    (tabParam === 'ideas' || (tabParam === 'resources' && onTrip) || (tabParam === 'recap' && ended)
      ? (tabParam as Tab)
      : ended && onTrip && !tabParam
        ? 'recap'
        : 'itinerary');
  // During the trip, open straight to today's plan unless they picked a view before.
  const hasDays = !!trip.startDate;
  const itineraryView = (savedView === 'day' && !hasDays ? null : savedView) ?? (isTripOngoing(trip) ? 'day' : defaultView === 'day' && !hasDays ? 'photos' : defaultView);
  // Ideas have no dates, so they can't go day by day, on a calendar or on the route map.
  // Signed out, the full map and calendar need a free account (the plans themselves stay readable for everyone).
  const lockedViews: ItineraryView[] = user ? [] : ['map', 'calendar'];
  const view = (tab === 'ideas' && ['day', 'calendar', 'map'].includes(itineraryView)) || lockedViews.includes(itineraryView) ? 'photos' : itineraryView;
  // These views lay out the whole trip themselves, without day headings or filters.
  const ownLayout = view === 'day' || view === 'map';
  const dayLabel = hasDays && tab === 'itinerary' ? (isTripOngoing(trip) ? 'Today' : 'Day by day') : undefined;
  const isOwner = user?.id === trip.ownerId;
  const days = trip.startDate && trip.endDate ? daysBetween(trip.startDate, trip.endDate) : [];
  const foldedDays =
    folded ??
    (() => {
      const past = days.filter((d) => d < (isTripOngoing(trip) ? tripNow.day : localToday()));
      return new Set(past.length < days.length ? past : []);
    })();
  // Group trips: "Just my plans" hides what only other people in the group are doing.
  const isGroup = trip.memberIds.length > 0;
  const hasSplitPlans = items.some((i) => i.details.who?.length);
  const mine = (i: ItineraryItem) => !mineOnly || !i.details.who?.length || (!!user && i.details.who.includes(user.id));
  const shown = items.filter((i) => (filter === 'all' || i.category === filter) && mine(i));
  // Ideas have their own type tabs, search, place / who filters and sorting.
  // Ideas that are options: an undecided set shows as one "Which one?" poll at the top; a decided set shows its pick.
  const foldedOptions = foldedIds(items);
  const ideaPolls = openSets(items.filter((i) => !i.day));
  const inIdeaPoll = new Set(ideaPolls.flat().map((i) => i.id));
  const allIdeas = items.filter((i) => !i.day && mine(i) && !foldedOptions.has(i.id) && !inIdeaPoll.has(i.id));
  // Every open poll on the trip (on a day or in Ideas), and the ones you haven't voted on yet.
  const polls = openSets(items);
  // In a poll only a 👍 counts (a 👎 left from before it was a poll doesn't show there).
  // Someone who said they can't make it can still vote, but isn't nagged to.
  const needsMyVote = (set: ItineraryItem[]) =>
    canSuggest && !!user && myMembership?.rsvp !== 'no' && !set.some((i) => tripVotes.votes.some((v) => v.itemId === i.id && v.userId === user.id && v.vote === 1));
  // Friends outside the trip voting on a shared "Help us pick" poll: "Friends: Fado night 7 · Cruise 3".
  const friendLine = (set: ItineraryItem[]) => {
    const f = friendVotes.get(set[0]?.details.choice ?? '');
    if (!f?.total) return undefined;
    const parts = set
      .map((i) => ({ i, n: f.counts[i.id] ?? 0 }))
      .filter((x) => x.n)
      .sort((x, y) => y.n - x.n)
      .map((x) => `${x.i.details.placeName ?? x.i.title} ${x.n}`);
    return `Friends voted: ${parts.join(' · ')}`;
  };
  const pollsToVote = tripVotes.missingTable || people.length < 2 ? 0 : polls.filter(needsMyVote).length;
  const ideaGroups = organizeIdeas(allIdeas, ideaFilters);
  const ideasShown = ideaGroups.reduce((n, g) => n + g.items.length, 0);
  const ideaCount = items.filter((i) => !i.day).length;
  const byTime = (a: ItineraryItem, b: ItineraryItem) => itemTime(a).localeCompare(itemTime(b));

  // The total counts expenses (gas, groceries...) as well as priced plans.
  const priced =
    isPlanner && (money.costs.length || money.expenses.length) && splitPeople
      ? summarize(
          [...plan, ...money.expenses.map(expenseItem)],
          [...money.costs, ...money.expenses.map(expenseCost)],
          currency,
          splitPeople,
          [trip.ownerId, ...trip.memberIds],
          rates,
        )
      : null;
  const budgetLabel = priced?.total ? formatMoney(priced.total, currency) : null;

  const run = (action: () => Promise<unknown>) => action().catch((e: Error) => setError(e.message));
  const peopleIds = new Set(people.map((u) => u.id));
  const votesFor = (item: ItineraryItem): PlanVotes | undefined => {
    if (!onTrip || tripVotes.missingTable) return undefined;
    // Only the people on the trip now: someone who left (or was removed) keeps no say.
    const on = tripVotes.votes.filter((v) => v.itemId === item.id && peopleIds.has(v.userId));
    // Votes are for a group deciding together: on a trip with only you on it they'd mean nothing.
    if (people.length < 2 && !on.length) return undefined;
    const who = (vote: 1 | -1) =>
      on.filter((v) => v.vote === vote).map((v) => usersById.find((u) => u.id === v.userId)).filter((u): u is User => !!u);
    return { up: who(1), down: who(-1), mine: on.find((v) => v.userId === user?.id)?.vote ?? 0 };
  };
  const voteOn = (item: ItineraryItem) =>
    canSuggest && user && !tripVotes.missingTable ? (vote: 1 | -1 | null) => run(() => setTripVote(trip.id, item.id, user.id, vote)) : undefined;
  // Planners get "Move to itinerary" on each idea.
  const schedule = editable ? (i: ItineraryItem) => setSchedulingId(i.id) : undefined;
  const scheduling = items.find((i) => i.id === schedulingId && !i.day);
  // Saves a move, then offers Undo (which puts every changed plan back as it was).
  // Best order for a day (day-order.tsx): offered when a day has stops worth putting in order.
  const canOrderDay = (day: string, dayItems: ItineraryItem[]) =>
    Platform.OS === 'web' && dayRuns(day, dayItems, items).some((r) => r.stops.length >= 3 || (r.stops.length >= 2 && !!(r.start || r.end)));
  const applyMove = (patches: ItemPatch[], what: string, day?: string) => {
    if (!patches.length) return;
    run(async () => {
      for (const p of patches) await updateItem(trip.id, p.item.id, p.input);
      setCopied(null);
      setMoved({ before: patches.map((p) => p.item), what, day });
    });
  };
  // The patches that put an idea on a day. An idea in a poll takes the whole poll with it, all at the same time.
  const ideaOnDay = (idea: ItineraryItem, day: string): ItemPatch[] => {
    const set = setOf(idea, items);
    if (!set) return [{ item: idea, input: scheduleOn(idea, day) }];
    const time = set.map((i) => i.time).find(Boolean) ?? null;
    return set.map((i) => ({ item: i, input: { ...scheduleOn(i, day), time } }));
  };
  const moveIdea = (idea: ItineraryItem, day: string) => {
    setSchedulingId(null);
    applyMove(ideaOnDay(idea, day), setOf(idea, items) ? 'Moved the poll to' : 'Moved to', day);
  };
  // What's already planned there, if moving this idea onto `day` clashes with it.
  const clashFor = (idea: ItineraryItem) => (day: string) => moveClash(idea, { ...scheduleOn(idea, day), day }, items);
  // The answer to a clash on Move to itinerary. Everything it changes goes back with one Undo.
  const resolveClash = (idea: ItineraryItem, day: string, how: 'poll' | 'replace' | 'both', c: MoveClash) => {
    if (how === 'both') return moveIdea(idea, day);
    if (how === 'poll' && !canMakeOptions) {
      setSchedulingId(null);
      setPollsUpsell(true);
      return;
    }
    setSchedulingId(null);
    if (how === 'replace') {
      applyMove([...c.set.map((i) => ({ item: i, input: toIdea(i) })), ...ideaOnDay(idea, day)], `${idea.title} replaced ${c.set.length > 1 ? 'the poll' : c.other.title} on`, day);
      return;
    }
    // A poll: the idea joins the plan that's there, on its day and time (a stay takes the same nights).
    const other = c.other;
    const group = other.details.choice || newChoiceId();
    const placed = scheduleOn(idea, other.day!);
    const patches: ItemPatch[] = [];
    if (other.details.choice !== group) patches.push({ item: other, input: { ...itemInput(other), details: { ...other.details, choice: group, picked: undefined } } });
    patches.push({
      item: idea,
      input: {
        ...placed,
        time: other.time,
        details: { ...placed.details, choice: group, picked: undefined, ...(idea.category === 'stay' ? { endDay: other.details.endDay, endTime: other.details.endTime } : {}) },
      },
    });
    applyMove(patches, other.details.choice ? `Added ${idea.title} to the poll on` : `${idea.title} and ${other.title} are now a poll on`, other.day!);
  };
  const undoMove = () => {
    if (!moved) return;
    const { before, costs } = moved;
    setMoved(null);
    run(async () => {
      for (const b of before) {
        showItemNow(b.id, itemInput(b));
        await updateItem(trip.id, b.id, itemInput(b));
      }
      for (const c of costs ?? []) await setItemCost(trip.id, c.itemId, c.cost);
    });
  };
  // Changing a plan in place: shows at once, saves, and offers Undo. Several changes to the same plan in a
  // row undo together, back to how it was before the first.
  const lastInline = (itemId: string) => (moved?.inline === itemId ? moved : null);
  const priceBefore = (itemId: string): CostDraft => {
    const c = costFor(itemId);
    return c ? { amount: c.amount, currency: c.currency, perPerson: c.perPerson, paidBy: c.paidBy, payers: c.payers ?? null, oweSplit: c.oweSplit ?? null, paidSplit: c.paidSplit ?? null } : null;
  };
  const saveInline = (item: ItineraryItem, input: NewItem, what: string) => {
    const prev = lastInline(item.id);
    showItemNow(item.id, input);
    setCopied(null);
    setMoved({ before: prev?.before ?? [item], costs: prev?.costs, what, inline: item.id });
    run(() => updateItem(trip.id, item.id, input));
  };
  // A price and how it was paid (points, a free night) save as one change, so one Undo takes both back.
  const savePriceInline = (item: ItineraryItem, price: PriceDraft | undefined, what: string, pay?: PayDraft) => {
    const prev = lastInline(item.id);
    const costs =
      price === undefined || prev?.costs?.some((c) => c.itemId === item.id)
        ? prev?.costs
        : [...(prev?.costs ?? []), { itemId: item.id, cost: priceBefore(item.id) }];
    const input = pay ? withChanges(item, {}, pay) : null;
    if (input) showItemNow(item.id, input);
    setCopied(null);
    setMoved({ before: input && !prev?.before?.length ? [item] : (prev?.before ?? []), costs, what, inline: item.id });
    run(async () => {
      if (input) await updateItem(trip.id, item.id, input);
      if (price !== undefined) await setItemCost(trip.id, item.id, price);
    });
  };
  // What someone can change right on an opened plan: planners everything; contributors the notes and
  // confirmation # of their own ideas; viewers nothing.
  // Days to suggest for an idea's date: the usual best fits, minus any it would clash on (a second hotel that night).
  const ideaDays = (item: ItineraryItem) => suggestDays(item, items, days).filter((d) => !moveClash(item, { ...scheduleOn(item, d), day: d }, items));
  // Budget guests for a plan's Who's going: who they're with and whether they're on it (planners only).
  const personName = (id: string) => {
    const u = usersById.find((x) => x.id === id);
    return u ? (id === user?.id ? 'You' : shortName(u)) : 'Someone';
  };
  const planGuests = (item: ItineraryItem): PlanGuest[] | undefined => {
    if (!isPlanner || !splitPeople?.guestList.length) return undefined;
    const on = attendeesOf(item, splitPeople, new Set([trip.ownerId, ...trip.memberIds]), money.costs.find((c) => c.itemId === item.id)).guestIds;
    return splitPeople.guestList.map((g) => ({ id: g.id, name: guestName(g, personName(g.host)), hostName: personName(g.host), on: on.includes(g.id) }));
  };
  const editFor = (item: ItineraryItem, done?: () => void): InlineEdit | undefined => {
    const full = () => {
      done?.();
      setEditingId(item.id);
    };
    if (editable)
      return {
        full,
        save: (input, what) => saveInline(item, input, what),
        savePrice: (price, what) => savePriceInline(item, price, what),
        currency: newPriceCurrency,
        people: people.length > 1 ? people : undefined,
        guests: planGuests(item),
        when: !!item.day,
        days,
        suggested: item.day ? undefined : ideaDays(item),
      };
    if (contributor && !item.day && item.createdBy === user?.id)
      return { save: (input, what) => saveInline(item, { ...input, day: null }, what), currency: newPriceCurrency, full, days, suggested: ideaDays(item) };
    return undefined;
  };
  // To book on a plan: planners set it (and who's booking), mark it booked or take it off, with Undo like
  // any change in place. The person booking it can mark it booked too, even as a viewer.
  const markBookedNow = (item: ItineraryItem, confirmation?: string) => {
    if (editable)
      return saveInline(
        item,
        withChanges(item, {}, { toBook: undefined, bookBy: undefined, booked: true, ...(confirmation?.trim() ? { confirmation: confirmation.trim() } : {}) }),
        'Marked booked',
      );
    run(() => markItemBooked(item, confirmation));
  };
  const bookingFor = (item: ItineraryItem): BookingControls | undefined => {
    if (!onTrip || !user) return undefined;
    const mine = needsBooking(item) && item.details.bookBy === user.id;
    return {
      people,
      me: user.id,
      set: editable
        ? (who) =>
            saveInline(
              item,
              withChanges(item, {}, who === false ? { toBook: undefined, bookBy: undefined } : { toBook: true, bookBy: who ?? undefined, booked: undefined }),
              who === false ? 'Taken off the to-do list' : who ? `${personLabel(people, who, user.id) ?? 'Someone'} is booking it` : 'Marked to book',
            )
        : undefined,
      markBooked: editable || mine ? (c) => markBookedNow(item, c) : undefined,
      unbook: editable && isBooked(item) && !item.details.confirmation ? () => saveInline(item, withChanges(item, {}, { booked: undefined }), 'Marked not booked') : undefined,
      askConfirmation: !editable,
    };
  };
  const todoPowers: TodoPowers = {
    canAdd: canSuggest && !todos.missingTable,
    canEdit: (t) => editable || (canSuggest && t.createdBy === user?.id),
    canTick: (l: TodoLine) =>
      !!user &&
      (l.kind === 'book'
        ? editable || l.assignee === user.id
        : editable || l.assignee === user.id || (canSuggest && l.todo.createdBy === user.id)),
  };
  const tickTodo = (l: TodoLine, done: boolean) => {
    if (!user) return;
    if (l.kind === 'book') return markBookedNow(l.item);
    run(() => setTodoDone(l.todo, user.id, done));
  };
  // Phones: the card sits at the top of the itinerary, and only once there's something on it.
  const showTodos = onTrip && !!user && (todoList.length > 0 || todoPowers.canAdd);
  const todoCard = showTodos ? (
    <TodoCard
      lines={todoList}
      people={people}
      me={user?.id}
      today={localToday()}
      days={days}
      powers={todoPowers}
      missingTable={todos.missingTable}
      onAdd={async (d) => void (await addTodo(trip.id, user!.id, d))}
      onTick={tickTodo}
      onUpdate={(t, d) => updateTodo(t, { title: d.title, assignee: d.assignee ?? undefined, due: d.due ?? undefined })}
      onRemove={(t) => run(() => removeTodo(t))}
      onOpenPlan={(i) => setSheetId(i.id)}
    />
  ) : null;
  // A saved sample day: load the public trip it came from, then pick which day its stops go on.
  const startCopyDay = (r: TripResource) => {
    const src = sampleDaySource(r.key);
    if (!src) return;
    setCopyLoading(r.key);
    run(async () => {
      try {
        await loadTrip(src.tripId);
        const stops = selectItems(src.tripId)(getState())
          .filter((i) => i.day === src.day && (i.category === 'activity' || i.category === 'other'))
          .sort(byTime);
        if (!stops.length) throw new Error(`${r.name} isn't public any more, so its stops can't be copied.`);
        setCopyingDay({ resource: r, stops });
      } finally {
        setCopyLoading(null);
      }
    });
  };
  const copyDayTo = (day: string) => {
    if (!copyingDay) return;
    const { stops } = copyingDay;
    setCopyingDay(null);
    run(async () => {
      const ids: string[] = [];
      for (const s of stops) {
        const d = s.details;
        ids.push(
          await addItem(trip.id, {
            category: s.category,
            subtype: s.subtype,
            title: s.title,
            day,
            time: s.time,
            // The plan itself, not the other traveller's notes, bookings or group.
            details: {
              location: d.location,
              photoUrl: d.photoUrl,
              googlePlaceId: d.googlePlaceId,
              everyday: d.everyday,
              endTime: d.endTime,
              placeName: d.placeName,
              idea: d.idea,
            },
          }),
        );
      }
      setMoved(null);
      setCopied({ ids, day });
    });
  };
  // A saved fare: its flights (out, and back for a round trip) onto the itinerary on the fare's dates.
  const addFareFlights = (r: TripResource) => {
    if (!r.fare) return;
    const fare = r.fare;
    run(async () => {
      const ids: string[] = [];
      for (const item of flightDealItems(fare)) ids.push(await addItem(trip.id, item));
      setMoved(null);
      setCopied({ ids, day: fare.depart, what: ids.length > 1 ? 'Added the flights, out on' : 'Added the flight on' });
    });
  };
  // A stop along a long drive (drive-stops.tsx) onto the drive's day, timed for when you'd get there.
  const addDriveStop = (drive: ItineraryItem) => (place: RoutePlace, time?: string) => {
    if (!drive.day) return;
    const day = drive.day;
    const subtype = ['hike', 'tour', 'food', 'beach', 'museum', 'nightlife'].includes(place.subtype) ? place.subtype : 'other';
    run(async () => {
      const id = await addItem(trip.id, {
        category: 'activity',
        subtype,
        title: place.name,
        day,
        time: time ?? null,
        details: { location: place.location, placeName: place.name, ...(place.photoUrl ? { photoUrl: place.photoUrl } : {}), ...(time ? {} : { sortAt: drive.time ?? undefined }) },
      });
      setMoved(null);
      setCopied({ ids: [id], day, what: `Added ${place.name} to` });
    });
  };
  const undoCopy = () => {
    if (!copied) return;
    const { ids } = copied;
    setCopied(null);
    run(async () => {
      for (const itemId of ids) await deleteItem(trip.id, itemId);
    });
  };
  const commentsOn = (itemId: string) => comments.filter((c) => c.itemId === itemId).length;
  const commentOn = (itemId: string) => {
    setChatAbout(itemId);
    setTab('chat');
  };

  const changeCover = () =>
    run(async () => {
      setCoverBusy(true);
      try {
        const url = await pickAndUploadPhoto('covers');
        if (url) await updateTrip(trip.id, { coverUrl: url });
      } finally {
        setCoverBusy(false);
      }
    });

  // A planner's controls for one opened plan. `done` runs first, e.g. to close the pop-up it's in.
  const actionsFor = (item: ItineraryItem, done?: () => void) => {
    const then = (f: () => void) => () => {
      done?.();
      f();
    };
    // Contributors can change or remove the ideas they added themselves, and nothing else.
    if (!editable) {
      if (!contributor || item.day || item.createdBy !== user?.id) return undefined;
      // The pencil lives on the plan itself now (it shows every detail to fill in, and a link to the full form).
      return { manage: <PlanManage title={item.title} onDelete={then(() => run(() => deleteItem(trip.id, item.id)))} /> };
    }
    const dayIndex = item.day ? days.indexOf(item.day) : -1;
    const dayList = item.day ? items.filter((i) => i.day === item.day).sort(byTime) : [];
    const pos = dayList.findIndex((i) => i.id === item.id);
    const set = setOf(item, items);
    // A poll moves as one: a day earlier or later, or back to Ideas, every option goes together.
    const group = set && !item.details.picked ? set : [item];
    const byDay = (dir: -1 | 1) => {
      const patches = group.map((i) => ({ item: i, input: moveToDay(i, dir, days) })).filter((p): p is ItemPatch => !!p.input);
      if (patches.length) applyMove(patches, group.length > 1 ? 'Moved the poll to' : 'Moved to', patches[0].input.day ?? undefined);
    };
    // Making options (Add an option) is a group tool: one paid planner on the trip unlocks it.
    const gated = (f: () => void) => (canMakeOptions ? f : () => setPollsUpsell(true));
    return {
      manage: <PlanManage title={item.title} onDelete={then(() => run(() => deleteItem(trip.id, item.id)))} />,
      actions: (
      <PlanMoves
        title={item.title}
        onAddOption={!item.details.picked ? then(gated(() => setComparingId(item.id))) : undefined}
        inPoll={!!set}
        onUnpickOption={set && item.details.picked ? then(() => pickOption(item, set, false)) : undefined}
        onLeaveOptions={set ? then(() => run(() => updateItem(trip.id, item.id, asInput(item, { choice: undefined, picked: undefined })))) : undefined}
        onDayBefore={dayIndex > 0 ? then(() => byDay(-1)) : undefined}
        onDayAfter={dayIndex >= 0 && dayIndex < days.length - 1 ? then(() => byDay(1)) : undefined}
        onEarlier={pos > 0 ? then(() => applyMove(moveWithinDay(item, -1, dayList), 'Moved earlier on')) : undefined}
        onLater={pos >= 0 && pos < dayList.length - 1 ? then(() => applyMove(moveWithinDay(item, 1, dayList), 'Moved later on')) : undefined}
        onToIdeas={item.day ? then(() => applyMove(group.map((i) => ({ item: i, input: toIdea(i) })), group.length > 1 ? 'Moved the poll to Ideas' : 'Moved to Ideas')) : undefined}
      />
      ),
    };
  };

  // `poll`: an option in a poll shows its vote in its own footer instead of the 👍/👎 buttons.
  const renderItem = (
    item: ItineraryItem,
    opts: { open?: boolean; badge?: string; footer?: React.ReactNode; onToggle?: () => void; accent?: boolean; hidePhoto?: boolean } = {},
  ) => (
    <JustChanged key={item.id} itemId={item.id} flashedId={flashedId}>
    <ItemRow
      key={item.id}
      item={item}
      connection={connections.get(item.id)}
      defaultOpen={opts.open}
      expanded={opts.onToggle ? true : undefined}
      onToggle={opts.onToggle}
      accent={opts.accent}
      hidePhoto={opts.hidePhoto}
      badge={opts.badge}
      attachments={filesFor(item.id)}
      cost={costFor(item.id)}
      comments={commentsOn(item.id)}
      onComment={onTrip ? () => commentOn(item.id) : undefined}
      votes={opts.footer ? undefined : votesFor(item)}
      onVote={opts.footer ? undefined : voteOn(item)}
      footer={opts.footer}
      edit={editFor(item)}
      booking={bookingFor(item)}
      addDriveStop={editable && item.day ? addDriveStop(item) : undefined}
      {...actionsFor(item)}
      onSchedule={schedule && !item.day ? () => schedule(item) : undefined}
    />
    </JustChanged>
  );

  // Options to choose from: pick one for the client (or take the pick back to offer them all again).
  const asInput = (i: ItineraryItem, details: Partial<ItineraryItem['details']>) => ({
    category: i.category,
    subtype: i.subtype,
    title: i.title,
    day: i.day,
    time: i.time,
    details: { ...i.details, ...details },
  });
  // Picking folds the other options away; Undo (or "Offer all options again") brings them back.
  const pickOption = (item: ItineraryItem, set: ItineraryItem[], pick: boolean) =>
    applyMove(
      pickChanges(item, set, pick).map((c) => ({ item: c.item, input: asInput(c.item, { picked: c.picked || undefined }) })),
      pick ? `Picked ${item.title}${item.day ? ' for' : ''}` : 'All options are back',
      pick ? (item.day ?? undefined) : undefined,
    );
  // Add an option → from your ideas: the other plan joins this one's set (or they start one). An idea moves to this plan's day
  // and time, so the options sit together where the choice is.
  const comparing = items.find((i) => i.id === comparingId);
  const compareCandidates = comparing
    ? items
        .filter((i) => i.id !== comparing.id && !i.details.picked && (!comparing.details.choice || i.details.choice !== comparing.details.choice))
        .filter((i) => !i.day || (comparing.day && i.day === comparing.day))
        .sort((a, b) => Number(!!a.day) - Number(!!b.day) || a.title.localeCompare(b.title))
    : [];
  const compareWith = (item: ItineraryItem, other: ItineraryItem) => {
    setComparingId(null);
    const group = item.details.choice || newChoiceId();
    const patches: ItemPatch[] = [];
    if (item.details.choice !== group) patches.push({ item, input: asInput(item, { choice: group, picked: undefined }) });
    patches.push({ item: other, input: { ...asInput(other, { choice: group, picked: undefined }), ...(item.day ? { day: item.day, time: item.time } : {}) } });
    const what = item.details.choice ? `Added ${other.title} to the poll` : `${other.title} and ${item.title} are now a poll`;
    applyMove(patches, `${what}${item.day ? ' on' : ''}`, item.day ?? undefined);
  };
  // A set's options, each with 👍/👎 right under it and a planner's Pick this one. Client trips keep their wording.
  const optionsNote = (where: 'day' | 'ideas') =>
    trip.clientId && editable
      ? 'Your client picks one from their link, or open one to pick it yourself.'
      : editable
        ? 'Everyone gets one vote. Pick one when you’re ready.'
        : canSuggest
          ? `Vote for the one you’d like. A planner picks${where === 'day' ? ' on the day' : ''}.`
          : undefined;
  // In a poll a vote is a 👍 on one option; 👎s don't count. One vote each: voting for another option moves it,
  // and someone with 👍s on several options from before they became a poll counts once (their latest).
  const pollOf = (set: ItineraryItem[]) => {
    const byUser = pollVotes(set, tripVotes.votes.filter((v) => peopleIds.has(v.userId)));
    const backers = (i: ItineraryItem) =>
      [...byUser.values()]
        .filter((v) => v.itemId === i.id)
        .map((v) => usersById.find((u) => u.id === v.userId))
        .filter((u): u is User => !!u);
    return { backers, score: (i: ItineraryItem) => backers(i).length, mine: (i: ItineraryItem) => !!user && byUser.get(user.id)?.itemId === i.id };
  };
  const votePoll = (item: ItineraryItem, set: ItineraryItem[]) => {
    if (!user || !canSuggest || tripVotes.missingTable) return undefined;
    return () =>
      run(async () => {
        const mine = pollOf(set).mine(item);
        for (const o of set) if (o.id !== item.id && votesFor(o)?.mine) await setTripVote(trip.id, o.id, user.id, null);
        await setTripVote(trip.id, item.id, user.id, mine ? null : 1);
      });
  };
  // A poll: one row the size of a plan ("Lunch in Mammoth · 4 options") that opens to its options. Client
  // trips keep the framed list their client link mirrors. `open`: start opened (the Trip tools sheet).
  const renameSet = (set: ItineraryItem[], name: string) =>
    run(async () => {
      for (const i of set) await updateItem(trip.id, i.id, asInput(i, { pollName: name }));
    });
  const renderOptions = (set: ItineraryItem[], where: 'day' | 'ideas', key: string, open = false) => {
    const poll = pollOf(set);
    const lead = leaderOf(set, poll.score);
    const options = set.map((i, n) => (
      <Fragment key={i.id}>
        {renderItem(i, {
          badge: i.id === lead ? `Option ${n + 1} · Group favourite` : `Option ${n + 1}`,
          footer: (
            <OptionFooter
              title={i.title}
              voters={votesFor(i) ? poll.backers(i) : undefined}
              mine={poll.mine(i)}
              onVote={votePoll(i, set)}
              onPick={editable ? () => pickOption(i, set, true) : undefined}
            />
          ),
        })}
      </Fragment>
    ));
    if (trip.clientId) {
      return (
        <OptionsBox key={key} count={set.length} note={optionsNote(where)}>
          {options}
        </OptionsBox>
      );
    }
    const shown = set.some((i) => votesFor(i));
    return (
      <PollCard
        key={key}
        name={pollName(set)}
        options={set}
        votes={shown ? set.reduce((n, i) => n + poll.score(i), 0) : undefined}
        leader={set.find((i) => i.id === lead)}
        needsVote={shown && needsMyVote(set)}
        defaultOpen={open}
        note={optionsNote(where)}
        onRename={editable ? (name) => renameSet(set, name) : undefined}
        friends={friendLine(set)}
        onAskFriends={onTrip && user && !trip.archived ? () => setSocial({ mode: 'story', story: 'poll', poll: set[0]?.details.choice }) : undefined}>
        {options}
      </PollCard>
    );
  };
  // A day's plans, with each undecided set of options framed together and a decided set showing its pick.
  const renderDay = (dayItems: ItineraryItem[]) => {
    const out: React.ReactNode[] = [];
    let plain: ItineraryItem[] = [];
    const flush = () => {
      if (plain.length) out.push(<Fragment key={`g-${plain[0].id}`}>{renderGroup(plain)}</Fragment>);
      plain = [];
    };
    for (const u of dayUnits(dayItems, items)) {
      if (u.kind === 'plan' && !u.picked) {
        plain.push(u.item);
        continue;
      }
      flush();
      if (u.kind === 'plan') {
        out.push(
          view === 'photos' || view === 'list' ? (
            <Fragment key={`p-${u.item.id}`}>{renderGroup([u.item])}</Fragment>
          ) : (
            renderItem(u.item, { badge: `✓ Picked from ${u.picked} options` })
          ),
        );
      } else {
        out.push(renderOptions(u.items, 'day', `o-${u.id}`));
      }
    }
    flush();
    return out;
  };

  // Day by day shows one plan per slot (the settled list): an undecided set's stand-in becomes the whole poll
  // there too, and a decided one says what it was picked from, like the other views.
  const dayPlan = (i: ItineraryItem, o: { open?: boolean; badge?: string }) => {
    const set = setOf(i, items);
    if (!set) return renderItem(i, o);
    if (set.some((x) => x.details.picked)) return renderItem(i, { ...o, badge: o.badge ?? `✓ Picked from ${set.length} options` });
    const here = set.filter((x) => x.day === i.day);
    return here.length > 1 ? renderOptions(here, 'day', `o-${i.id}`) : renderItem(i, o);
  };
  // One group of items (a day, or the ideas) in the chosen layout.
  // Photos, List, Calendar and Map open a plan in place, like Cards: the same card, under what was tapped.
  // One at a time; tapping it again (or the card's top) folds it away. `openId` is a plan's id, or for a
  // Tonight / check-out band "day|kind|id", so the same stay opens under the night that was tapped.
  const toggleOpen = (key: string) => setOpenId(openId === key ? null : key);
  // Under a photo or a band the card is outlined like the notch pointing at it (and a photo isn't shown twice).
  const openCard = (item: ItineraryItem, from: 'tile' | 'band' | 'row' = 'row') => {
    const set = setOf(item, items);
    const badge = set?.some((x) => x.details.picked) ? `✓ Picked from ${set.length} options` : undefined;
    return renderItem(item, { badge, onToggle: () => setOpenId(null), accent: from !== 'row', hidePhoto: from === 'tile' });
  };
  const renderGroup = (group: ItineraryItem[]) => {
    if (view === 'photos')
      return <PhotoDay items={group} onOpen={(i) => toggleOpen(i.id)} onSchedule={schedule} openId={openId} renderOpen={openCard} highlight={flashedId ? new Set([flashedId]) : undefined} />;
    if (view === 'list') {
      return (
        <View>
          {group.map((i) =>
            openId === i.id ? (
              <View key={i.id} style={styles.listOpen}>
                {openCard(i)}
              </View>
            ) : (
              <JustChanged key={i.id} itemId={i.id} flashedId={flashedId}>
                <CompactRow item={i} onPress={() => toggleOpen(i.id)} onSchedule={schedule ? () => schedule(i) : undefined} />
              </JustChanged>
            ),
          )}
        </View>
      );
    }
    return group.map((i) => renderItem(i));
  };
  // Still a pop-up from outside the itinerary: Trip check, chat, Files, Budget.
  const openItem = items.find((i) => i.id === sheetId);
  const closeSheet = () => setSheetId(null);
  const markerRows = (markers: SpanMarker[], day: string) =>
    markers.map((m) => {
      const key = `${day}|${m.kind}|${m.item.id}`;
      const band = <SpanMarkerRow key={key} marker={m} onPress={() => toggleOpen(key)} open={openId === key} />;
      if (openId !== key) return band;
      return (
        <Fragment key={key}>
          {band}
          <Expander pointAt={24}>{openCard(m.item, 'band')}</Expander>
        </Fragment>
      );
    });

  const titleValue = titleDraft ?? trip.title;
  const saveTitle = () =>
    run(async () => {
      const title = titleValue.trim();
      if (!title) throw new Error('Give your trip a name.');
      await updateTrip(trip.id, { title });
      setTitleDraft(null);
      setTitleSaved(true);
    });

  const onCopy = async () => {
    if (!user) return askToJoin({ reason: 'copy', name: trip.title, persist: { kind: 'copy-trip', tripId: trip.id } });
    try {
      const copyId = await copyTrip(trip.id);
      router.replace(`/trips/${copyId}`);
    } catch (e) {
      if (e instanceof PlanLimitError) router.push('/pricing');
      else setError((e as Error).message);
    }
  };

  // Reminders for the family on this trip (child passports abroad, car seats, lap infants, pet-friendly stays).
  const familyTips = family.list.length
    ? familyReminders(family.list, {
        abroad: moneyCurrencies.length > 0,
        flights: plan.some((i) => i.category === 'travel' && i.subtype === 'flight'),
        car: plan.some((i) => (i.category === 'other' && i.subtype === 'car-rental') || (i.category === 'travel' && i.subtype === 'car')),
        stays: plan.some((i) => i.category === 'stay'),
      })
    : [];
  const peopleRow = (
    <>
      {!onTrip ? <TripAuthorBar trip={trip} owner={owner} onError={setError} onCopy={onCopy} /> : null}

      {onTrip ? (
        <View style={styles.plannersRow}>
          <Pressable onPress={() => setSharing(true)} style={styles.plannersLeft} accessibilityRole="button">
            <PlannerAvatars people={people} online={online} size={26} max={4} />
            <FamilyFaces family={family.list} size={22} max={4} />
            <ThemedText type="small" themeColor="textSecondary" style={{ flexShrink: 1 }}>
              {family.list.length
                ? `${groupSummary(trip).replace(/^Just you so far$/, 'You')} + ${familySummary(family.list)}`
                : groupSummary(trip)}
              {online.length ? ` · ${online.join(', ')} here now` : ''}
            </ThemedText>
          </Pressable>
          {myFamily.list.length && !myFamily.list.some((m) => family.list.some((f) => f.id === m.id)) ? (
            <Pressable onPress={() => setSharing(true)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Bring your family on this trip">
              <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
                + Family
              </ThemedText>
            </Pressable>
          ) : null}
          <Pressable onPress={() => setSharing(true)} hitSlop={8} accessibilityRole="button">
            <ThemedText type="small" style={{ color: Accent, fontWeight: '600' }}>
              {editable ? 'Invite' : "Who's going"}
            </ThemedText>
          </Pressable>
        </View>
      ) : null}
    </>
  );
  const print = <PrintTrip trip={trip} items={plan} people={people} planner={isPlanner} costs={money.costs} total={budgetLabel} attachments={attachments} />;
  // Trips abroad: the local money against the viewer's own currency (their display preference).
  const moneyCard = moneyCurrencies.length ? <TripMoney currencies={moneyCurrencies} countries={moneyCountries} home={homeCurrency} /> : null;
  const tools = () => (
    <TripTools
      trip={trip}
      items={items}
      planner={isPlanner && onTrip}
      isOwner={isOwner}
      print={print}
      albumUrl={album.url}
      onManageSharing={isOwner ? () => setTab('settings') : undefined}
      onDuplicate={onTrip ? onCopy : undefined}
      onCheck={editable && user && !trip.archived ? () => setChecking(true) : undefined}
      checkCount={upcomingPlanner ? openIssues.length : 0}
      onPolls={onTrip && polls.length ? () => setPollsOpen(true) : undefined}
      pollCount={polls.length}
      voteCount={pollsToVote}
      onShareSocial={() => setSocial({ mode: 'video' })}
      me={onTrip ? user?.id : undefined}
      onDates={onTrip && user && people.length > 1 && !trip.archived ? () => setDatesOpen(true) : undefined}
      onPacking={onTrip && user ? () => setPackingOpen(true) : undefined}
    />
  );
  // On the trip: today's card leads the itinerary, just above the tabs.
  const ongoing = isTripOngoing(trip) && !trip.archived;
  const todayCard =
    ongoing && tab === 'itinerary' && days.length ? (
      <TodayCard
        items={plan.filter(mine)}
        days={days}
        now={tripNow}
        showBookings={isPlanner}
        filesFor={(itemId) => filesFor(itemId)?.length ?? 0}
        onOpen={(i) => setSheetId(i.id)}
      />
    ) : null;
  // Route and who's going lead the side column; the small utilities sit in their own card under it.
  // Phones show the same cards in the Trip tools tab, with the tools first as the tab's name promises.
  const emptyText = editable ? 'Tap + Add for flights, stays and things to do.' : 'Nothing planned yet.';
  const overview = (inTab: boolean) => (
    <View style={{ gap: Spacing.three }}>
      {inTab ? tools() : null}
      <TripOverview
        items={plan}
        today={isTripOngoing(trip) ? tripNow.day : undefined}
        peopleHeading={onTrip ? "Who's going" : 'Planned by'}
        emptyText={emptyText}>
        {peopleRow}
      </TripOverview>
      {todoCard}
      {moneyCard}
      <CountryEssentials countries={moneyCountries} />
      {user && onTrip ? (
        <TripCardsCard items={plan} abroad={moneyCurrencies.length > 0} costFor={isPlanner ? costFor : undefined} people={Math.max(1, people.length)} />
      ) : null}
      {inTab ? null : tools()}
    </View>
  );

  const openAdd = (day: string | null, time?: string, idea = false, optionOf?: ItineraryItem) => {
    setAddDefaults({ day, time, idea, optionOf });
    setAdding(true);
  };
  // "+ Add my rental car" from a Need a car? prompt: the car's pick-up and drop-off are filled in.
  const openAddCar = (p: CarPrompt) => {
    setAddDefaults({ day: p.day, time: p.time, idea: false, preset: carPlanFrom(p) });
    setAdding(true);
  };
  // The one "+ Add": on the Ideas tab it starts as an idea; on the itinerary, on today during the trip.
  const today = new Date().toISOString().slice(0, 10);
  // Today where the trip is (Mark, 2026-12-18: the Today card said Day 4 while Add started on Day 3).
  const addToday = isTripOngoing(trip) ? tripNow.day : localToday();
  // Contributors' Add always makes an idea. With the bottom tabs, their + does this instead of a button here.
  const addNew = () => {
    if (tab === 'ideas' || contributor) return openAdd(null, undefined, true);
    setAddDefaults({ day: days.includes(addToday) ? addToday : null, idea: false, auto: true });
    setAdding(true);
  };
  const addButton = canSuggest && !tabsNav ? (
    <Pressable
      onPress={addNew}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={tab === 'ideas' || contributor ? 'Add an idea' : 'Add a plan'}
      style={({ pressed }) => [styles.addButton, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
      <LineIcon name="plus" color={theme.text} size={15} />
      <ThemedText type="small" style={{ fontWeight: '700', color: theme.text }}>
          {contributor ? 'Add idea' : 'Add'}
      </ThemedText>
    </Pressable>
  ) : null;
  // Ideas from a reel, video, blog or Google Maps list (planners; the places wait on Ideas to be added).
  const linkButton =
    isPlanner && tab === 'ideas' ? (
      <Pressable
        onPress={() => {
          setAddDefaults({ day: null, idea: true, link: true });
          setAdding(true);
        }}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Add ideas from a link"
        style={({ pressed }) => [styles.addButton, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
        <LineIcon name="link" color={theme.text} size={15} />
        <ThemedText type="small" style={{ fontWeight: '700', color: theme.text }}>
          From a link
        </ThemedText>
      </Pressable>
    ) : null;
  // Trip check for planners of a trip that isn't over: shown on its own only once the trip is Booked (no
  // nagging while it's still being planned), and any time from Trip tools → Check my trip.
  const upcomingPlanner = editable && !!user && !trip.archived && (trip.endDate ?? '9999') >= today;
  // `inSheet`: opened from Check my trip, so each fix closes the sheet first and an all-clear line shows.
  // The check card shows on the itinerary by itself once the trip is Booked (it then carries entry issues too).
  const checkShowing = tab === 'itinerary' && upcomingPlanner && tripStage(trip, items, today) === 'booked' && openIssues.some((i) => !hiddenCheck.has(i.id));
  const checkCard = (inSheet: boolean) => {
    const act = (label: string, onPress: () => void) => (
      <CheckAction
        key={label}
        label={label}
        onPress={() => {
          if (inSheet) setChecking(false);
          onPress();
        }}
      />
    );
    return (
      <TripCheckCard
        allClear={inSheet}
        issues={openIssues}
        onHide={inSheet ? undefined : () => hideCheck(openIssues.map((i) => i.id))}
        onDismiss={(i) => ignoreIssue(i.id)}
        actions={(i) => (
          <>
            {(i.kind === 'entry' || i.kind === 'drive' || i.kind === 'health') && i.link
              ? act(i.link.label, () => (i.link!.url.startsWith('/') ? router.push(i.link!.url as never) : void Linking.openURL(i.link!.url)))
              : null}
            {i.kind === 'entry' && i.country ? act('Country guide', () => router.push(countryPath(i.country!) as never)) : null}
            {i.kind === 'todo' ? (i.itemIds.length ? act('Open plan', () => setSheetId(i.itemIds[0])) : null) : null}
            {i.kind === 'stay' ? act('Find a stay', () => void Linking.openURL(hotelSearchUrl(undefined, i.place, i.day, i.endDay))) : null}
            {i.kind === 'todo' || i.kind === 'entry' || i.kind === 'drive' || i.kind === 'health'
              ? null
              : i.kind === 'stay' || i.kind === 'gap'
                ? act(i.kind === 'stay' ? '+ Add a stay' : '+ Add a journey', () => openAdd(i.day))
                : act('Open plan', () => setSheetId(i.itemIds[i.itemIds.length - 1]))}
            {i.kind === 'todo' || i.kind === 'entry' || i.kind === 'drive' || i.kind === 'health'
              ? null
              : act('✨ Fix with assistant', () => askTripAssistant(trip.id, i.ask))}
          </>
        )}
      />
    );
  };
  const editingItem = items.find((i) => i.id === editingId);

  // Phones: the desktop side column (route, people, money, cards, every trip tool) is its own tab, so the itinerary leads.
  const toolsBadge = (upcomingPlanner ? openIssues.length : 0) + (onTrip ? pollsToVote : 0);
  const toolsTab = { value: 'tools' as Tab, label: toolsBadge ? `Trip tools · ${toolsBadge}` : 'Trip tools' };
  const tabs: { value: Tab; label: string }[] = [
    { value: 'itinerary', label: 'Itinerary' },
    ...(ended ? [{ value: 'recap' as Tab, label: 'Recap' }] : []),
    // Ideas: things to put on a day. Resources: what you read while planning (guides, areas, sample days, fares, trips).
    { value: 'ideas', label: ideaCount ? `Ideas (${ideaCount})` : 'Ideas' },
    ...(onTrip ? [{ value: 'resources' as Tab, label: resources.length ? `Resources (${resources.length})` : 'Resources' }] : []),
    ...(onTrip ? [{ value: 'chat' as Tab, label: unreadMentions ? `Chat · @${unreadMentions}` : unread ? `Chat · ${unread}` : 'Chat' }] : []),
    ...(editable
      ? [
          { value: 'files' as Tab, label: attachments.length ? `Files (${attachments.length})` : 'Files' },
          { value: 'budget' as Tab, label: 'Budget' },
          ...(wide ? [] : [toolsTab]),
          // Pro planners share trips with clients; other owners see what the Planner plan adds. Hidden for now (CLIENTS_ON_TRIPS).
          ...(clientsOn && isOwner && user ? [{ value: 'clients' as Tab, label: 'Clients' }] : []),
          { value: 'settings' as Tab, label: 'Trip settings' },
        ]
      : wide
        ? []
        : [toolsTab]),
  ];

  // The note after moving a plan or copying a sample day, with Undo.
  const toast: { what: string; day?: string; undo: () => void } | null = copied
    ? { what: copied.what ?? `Copied ${copied.ids.length} ${copied.ids.length === 1 ? 'stop' : 'stops'} to`, day: copied.day, undo: undoCopy }
    : moved
      ? { what: moved.what, day: moved.inline ? undefined : (moved.day ?? moved.before[0]?.day ?? undefined), undo: undoMove }
      : null;
  // "See it" takes you to where the plan went, when that's the other tab. A change in place stays put.
  const toastTab: Tab = moved?.inline ? tab : moved && !moved.day && ((moved.what === 'Moved to Ideas' || moved.what === 'Moved the poll to Ideas') || moved.before.every((i) => !i.day)) ? 'ideas' : 'itinerary';

  const toastView = toast ? (
          <View style={styles.toastWrap} pointerEvents="box-none">
            <View style={[styles.toast, { backgroundColor: theme.text }]} accessibilityLiveRegion="polite">
              <ThemedText type="small" style={{ color: theme.background, flexShrink: 1 }} numberOfLines={2}>
                {toast.what}
                {toast.day && toastTab === 'itinerary' ? ` ${days.includes(toast.day) ? `Day ${days.indexOf(toast.day) + 1} · ` : ''}${formatDay(toast.day)}` : ''}
              </ThemedText>
              {tab !== toastTab ? (
                <Pressable
                  onPress={() => {
                    setMoved(null);
                    setCopied(null);
                    setTab(toastTab);
                  }}
                  hitSlop={8}
                  accessibilityRole="button">
                  <ThemedText type="small" style={{ color: theme.background, fontWeight: '700' }}>
                    See it
                  </ThemedText>
                </Pressable>
              ) : null}
              <Pressable onPress={toast.undo} hitSlop={8} accessibilityRole="button">
                <ThemedText type="small" style={{ color: theme.background, fontWeight: '700' }}>
                  Undo
                </ThemedText>
              </Pressable>
            </View>
          </View>
  ) : undefined;

  // Every view describes a plan the same way (plan-line.tsx): its price, files, comments and votes come from here.
  const planExtras = (item: ItineraryItem) => {
    const v = votesFor(item);
    const toBook = onTrip && needsBooking(item) ? [bookingWords(item).todo, personLabel(people, item.details.bookBy, user?.id)].filter(Boolean).join(' · ') : undefined;
    return { cost: costFor(item.id), files: filesFor(item.id)?.length, comments: commentsOn(item.id), up: v?.up.length, down: v?.down.length, toBook };
  };
  return (
    <PlanExtrasContext.Provider value={planExtras}>
    {/* Not a trip you plan: each plan and idea gets Save and a + to take just that one into a trip of yours.
        Signed-in viewers only: signed out they'd crowd the cards on phones, so plans look as on your own trips. */}
    <TakePlanContext.Provider value={editable || !user ? null : takePlan}>
    <Screen
      // An opened plan's pop-up shows the toast itself (it sits above the page).
      overlay={
        <>
          {openItem ? null : toastView}
          {todayCard && !openItem ? (
            <JumpToToday
              onJump={() => {
                const today = tripNow.day;
                if (foldedDays.has(today)) {
                  const next = new Set(foldedDays);
                  next.delete(today);
                  setFolded(next);
                }
              }}
            />
          ) : null}
        </>
      }>
      <TripPhotosProvider value={photos}>
      {/* Phones: the cover runs edge to edge right under the header, about square, so the photo gets the room. */}
      <TripCover hero trip={trip} height={phone ? Math.min(winW, 520) : 320} style={phone ? styles.coverPhone : undefined}>
        <HeroTop
          links={[isOwner || (!!user && trip.memberIds.includes(user.id)) ? { label: 'My travel', href: '/trips' } : { label: 'Home', href: '/' }]}>
          {isOwner && !trip.coverUrl ? (
            <Pressable onPress={changeCover} style={styles.pill} accessibilityRole="button">
              <ThemedText type="small" style={styles.pillText}>
                {coverBusy ? 'Uploading...' : '📷 Add a cover photo'}
              </ThemedText>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => setShareOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Share this trip"
            style={[styles.reelPill, styles.sharePill]}>
            <LineIcon name="share" color="#ffffff" size={13} />
            <ThemedText type="small" style={styles.reelPillText}>
              Share
            </ThemedText>
          </Pressable>
          {preview.length >= 3 ? (
            <Pressable
              onPress={() => setPreviewAt(0)}
              accessibilityRole="button"
              accessibilityLabel={`Play the trip preview, ${preview.length} photos`}
              style={styles.reelPill}>
              <ThemedText type="small" style={styles.reelPillText}>
                ▶ Preview
              </ThemedText>
            </Pressable>
          ) : null}
        </HeroTop>
        <View style={[styles.heroBottom, phone && styles.heroBottomPhone]}>
          {trip.startDate && trip.endDate ? (
            <ThemedText style={styles.heroDates}>{formatRange(trip.startDate, trip.endDate)}</ThemedText>
          ) : null}
          <ThemedText {...heading(1)} style={[styles.heroTitle, phone && styles.heroTitlePhone]} numberOfLines={phone ? 2 : undefined}>
            {trip.title}
          </ThemedText>
        </View>
      </TripCover>
      <TripFacts
        trip={trip}
        items={plan}
        today={isTripOngoing(trip) ? tripNow.day : undefined}
        budget={budgetLabel}
        lead={
          onTrip ? (
            <TripStagePill
              trip={trip}
              items={items}
              today={localToday()}
              canChange={isOwner}
              onChange={(stage) => run(() => updateTrip(trip.id, { stage }))}
            />
          ) : null
        }
      />

      <View style={wide ? styles.columns : { gap: Spacing.four }}>
        <View style={wide ? styles.mainCol : { gap: Spacing.four }}>
      {onTrip && (
        <ShareSheet
          trip={trip}
          people={people}
          online={online}
          visible={sharing}
          onClose={() => setSharing(false)}
          family={family}
          familyReminders={familyTips}
        />
      )}

      {myMembership && myMembership.rsvp === 'invited' ? (
        <View style={[styles.invite, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="smallBold" style={{ flex: 1, minWidth: 200 }}>
            {owner ? shortName(owner) : 'Someone'} invited you
            {myMembership.role === 'viewer'
              ? ' to follow along'
              : myMembership.role === 'contributor'
                ? ' to suggest ideas and vote on plans'
                : ' to plan this trip'}
            . Are you coming?
          </ThemedText>
          <Row>
            {RSVP_CHOICES.map((c) => (
              <Chip key={c.value} label={c.label} selected={false} onPress={() => run(() => setRsvp(trip.id, c.value))} />
            ))}
          </Row>
        </View>
      ) : null}

      {emailInvite && user ? (
        <View style={[styles.invite, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="small" style={{ flex: 1, minWidth: 220 }}>
            ✉️ {emailInvite.emails.join(', ')} {emailInvite.emails.length === 1 ? "isn't" : "aren't"} on Getmethere yet. Send the invite: when
            they sign up they join this trip and become your travel friends.
          </ThemedText>
          <Row style={{ alignItems: 'center' }}>
            <Button
              label="Email the invite"
              onPress={() => {
                void openInviteEmail({ to: emailInvite.emails, fromName: user.name, code: emailInvite.code, tripTitle: trip.title });
                clearPendingEmailInvite(trip.id);
                setEmailInvite(undefined);
              }}
            />
            <Pressable
              onPress={() => {
                clearPendingEmailInvite(trip.id);
                setEmailInvite(undefined);
              }}
              hitSlop={8}>
              <ThemedText type="small" themeColor="textSecondary">
                Later
              </ThemedText>
            </Pressable>
          </Row>
        </View>
      ) : null}

      <ErrorText message={error} />

      {/* Someone else's trip (often opened from a post): copy it and plan it yourself. Signed out, that starts with an account. */}
      {!onTrip && authReady ? (
        <MakeItYours
          signedIn={!!user}
          days={days.length || undefined}
          onCopy={onCopy}
          onMap={!user ? () => askToJoin({ reason: 'map', resume: () => setView('map') }) : undefined}
        />
      ) : null}
      {onTrip && !trip.archived && tab === 'itinerary' ? (
        <ShareMoment trip={trip} items={items} today={today} onShare={(mode, story) => setSocial({ mode, story })} />
      ) : null}

      {todayCard}

      <View style={{ gap: Spacing.two, zIndex: 10 }}>
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
        {tabsNav && canSuggest ? <TabPlusTaker label={tab === 'ideas' || contributor ? 'Add an idea' : 'Add a plan'} onPress={addNew} /> : null}
        {(tab === 'itinerary' || tab === 'ideas') && (
          <View style={styles.toolbar}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
              {addButton}
              {linkButton}
            </View>
            <View style={styles.toolbarRight}>
              {isGroup && hasSplitPlans && onTrip ? (
                <Pressable onPress={() => setMineOnly(!mineOnly)} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: mineOnly }}>
                  <ThemedText type="small" style={{ color: mineOnly ? Accent : theme.textSecondary, fontWeight: mineOnly ? '700' : '400' }}>
                    {mineOnly ? '✓ Just my plans' : 'Just my plans'}
                  </ThemedText>
                </Pressable>
              ) : null}
              {tab === 'itinerary' && !ownLayout && view !== 'calendar' && days.length > 1 ? (
                <Pressable
                  onPress={() => setFolded(foldedDays.size ? new Set() : new Set(days))}
                  hitSlop={8}
                  accessibilityRole="button">
                  <ThemedText type="small" themeColor="textSecondary">
                    {foldedDays.size ? 'Expand all' : 'Collapse all'}
                  </ThemedText>
                </Pressable>
              ) : null}
              <ViewSwitch
                value={view}
                onChange={setView}
                dayLabel={dayLabel}
                datedOnly={tab === 'itinerary'}
                locked={lockedViews}
                onLocked={(v) => askToJoin({ reason: v === 'map' ? 'map' : 'calendar', resume: () => setView(v) })}
              />
              {tab === 'itinerary' && !ownLayout ? <TypeFilter items={items.filter((i) => i.day)} value={filter} onChange={setFilter} /> : null}
            </View>
          </View>
        )}
      </View>

      {(tab === 'itinerary' || tab === 'ideas' || tab === 'files') && editable && user ? (
        <EmailImports
          // Places from links wait on Ideas, where they go; bookings show on the itinerary and Files too.
          imports={tab === 'ideas' ? emailImports.imports : emailImports.imports.filter((i) => i.source !== 'link')}
          user={user}
          existing={items}
          onChange={(next, importId) =>
            emailImports.setImports((list) => (next ? list.map((i) => (i.id === importId ? next : i)) : list.filter((i) => i.id !== importId)))
          }
        />
      ) : null}
      {tab === 'itinerary' && onTrip && !trip.archived && trip.endDate && trip.endDate >= today ? (
        <PassportNotice end={trip.endDate} countries={tripCountries(tripDestinations(items))} />
      ) : null}
      {tab === 'itinerary' && onTrip && !trip.archived && trip.endDate && trip.endDate >= today && !checkShowing ? <EntryNotice
          tripId={trip.id}
          start={trip.startDate}
          answers={entryAnswers}
          idp={permits.idp}
          yellowFever={permits.yellowFever}
          ktn={ktnNotice}
          today={today}
          onAddTodo={todoPowers.canAdd && user ? async (title, due) => void (await addTodo(trip.id, user.id, { title, due, assignee: user.id })) : undefined}
        /> : null}
      {checkShowing ? checkCard(false) : null}
      {tab === 'itinerary' && view === 'day' && <TodayView trip={trip} today={isTripOngoing(trip) ? tripNow.day : undefined} items={plan.filter(mine)} renderItem={dayPlan} onOpen={(i) => setSheetId(i.id)} />}
      {tab === 'itinerary' && view === 'map' && <TripMap items={markUndecided(plan.filter(mine), items)} openId={openId} onOpen={(i) => toggleOpen(i.id)} renderOpen={(i) => openCard(i)} />}
      {comparing ? (
        <CompareSheet
          item={comparing}
          candidates={compareCandidates}
          onPick={(o) => compareWith(comparing, o)}
          onNew={() => {
            setComparingId(null);
            openAdd(comparing.day, comparing.time ?? undefined, !comparing.day, comparing);
          }}
          onClose={() => setComparingId(null)}
        />
      ) : null}
      {pollsUpsell ? <PollsUpsell onClose={() => setPollsUpsell(false)} /> : null}
      {previewAt !== null && preview.length ? (
        <PhotoReel
          slides={preview}
          start={previewAt}
          title={trip.title}
          onClose={() => setPreviewAt(null)}
          end={
            <View style={styles.reelEnd}>
              <ThemedText style={styles.reelEndBig}>
                {toGo !== null && toGo > 1 ? `${toGo} days to go` : toGo === 1 ? 'Tomorrow!' : toGo === 0 ? 'Today!' : 'One day soon'}
              </ThemedText>
              <ThemedText style={styles.reelEndSub}>{trip.title}</ThemedText>
              {Platform.OS === 'web' ? (
                <Pressable
                  onPress={() => {
                    setPreviewAt(null);
                    setSocial({ mode: 'reel' });
                  }}
                  accessibilityRole="button"
                  style={styles.reelShare}>
                  <ThemedText type="smallBold" style={{ color: '#0f1a1d' }}>
                    Share as a video
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          }
        />
      ) : null}
      {shareOpen ? (
        <ShareTripSheet
          trip={trip}
          url={siteUrl(`/trips/${trip.id}`)}
          isOwner={isOwner}
          onClose={() => setShareOpen(false)}
          onShareSocial={
            Platform.OS === 'web'
              ? () => {
                  setShareOpen(false);
                  setSocial({ mode: 'video' });
                }
              : undefined
          }
          onManageSharing={
            isOwner
              ? () => {
                  setShareOpen(false);
                  setTab('settings');
                }
              : undefined
          }
        />
      ) : null}
      {social ? (
        <TripShareSheet
          trip={trip}
          items={items}
          photoOf={photoOf}
          people={people}
          polls={onTrip && !trip.clientId ? polls : []}
          onTrip={onTrip}
          signedIn={!!user}
          initial={social.mode}
          initialStory={social.story}
          initialPoll={social.poll}
          onPollShared={() => setFriendBump((n) => n + 1)}
          onClose={() => setSocial(null)}
        />
      ) : null}
      {datesOpen && user ? (
        <TripDatesGrid
          trip={trip}
          people={people}
          me={user.id}
          planner={isOwner}
          onUseDates={(start, end) => updateTrip(trip.id, whenFields(fitAroundPlans({ mode: 'dates', start, end, month: '' }, planSpan)))}
          onClose={() => setDatesOpen(false)}
        />
      ) : null}
      {packingOpen && user ? <TripPackingSheet trip={trip} people={people} me={user.id} onClose={() => setPackingOpen(false)} /> : null}
      {pollsOpen ? (
        <TitledSheet
          title={pollsToVote ? 'Needs your vote' : 'Open polls'}
          intro={
            polls.length
              ? canSuggest
                ? 'Every choice the group hasn’t made yet. You get one vote in each poll.'
                : 'Every choice the group hasn’t made yet.'
              : 'Nothing left to decide. Every poll has a pick.'
          }
          onClose={() => setPollsOpen(false)}>
          {[...polls]
            .sort((a, b) => Number(needsMyVote(b)) - Number(needsMyVote(a)) || (a[0].day ?? '9').localeCompare(b[0].day ?? '9'))
            .map((set) => (
              <View key={set[0].id} style={{ gap: Spacing.one }}>
                <ThemedText type="smallBold">
                  {set[0].day ? `${days.includes(set[0].day) ? `Day ${days.indexOf(set[0].day) + 1} · ` : ''}${formatDay(set[0].day)}` : 'In Ideas'}
                  {needsMyVote(set) ? '  ·  needs your vote' : ''}
                </ThemedText>
                {renderOptions(set, set[0].day ? 'day' : 'ideas', `sp-${set[0].id}`, true)}
              </View>
            ))}
        </TitledSheet>
      ) : null}
      {checking ? (
        <ItemSheet onClose={() => setChecking(false)}>
          <View style={[styles.checkSheet, { backgroundColor: theme.background }, edge]}>
            <View style={styles.checkSheetHead}>
              <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
                Check my trip
              </ThemedText>
              <Pressable onPress={() => setChecking(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                <LineIcon name="x" color={theme.textSecondary} size={18} />
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Looks for nights with nowhere to sleep, no way between two places, plans that clash and tight connections.
            </ThemedText>
            {checkCard(true)}
          </View>
        </ItemSheet>
      ) : null}
      {openItem ? (
        <ItemSheet onClose={closeSheet} overlay={toastView}>
          <ItemRow
            item={openItem}
            connection={connections.get(openItem.id)}
            defaultOpen
            locked
            attachments={filesFor(openItem.id)}
            cost={costFor(openItem.id)}
            comments={commentsOn(openItem.id)}
            onComment={
              onTrip
                ? () => {
                    closeSheet();
                    commentOn(openItem.id);
                  }
                : undefined
            }
            votes={votesFor(openItem)}
            onVote={voteOn(openItem)}
            edit={editFor(openItem, closeSheet)}
            booking={bookingFor(openItem)}
            addDriveStop={editable && openItem.day ? addDriveStop(openItem) : undefined}
            {...actionsFor(openItem, closeSheet)}
            onSchedule={
              schedule && !openItem.day
                ? () => {
                    closeSheet();
                    schedule(openItem);
                  }
                : undefined
            }
          />
        </ItemSheet>
      ) : null}
      {orderingDay ? (
        <DayOrderSheet
          day={orderingDay}
          index={days.indexOf(orderingDay)}
          dayItems={items.filter((i) => i.day === orderingDay)}
          items={items}
          canEdit={editable}
          onApply={(patches, what) => {
            const day = orderingDay;
            setOrderingDay(null);
            applyMove(patches, what, day);
          }}
          onClose={() => setOrderingDay(null)}
        />
      ) : null}
      {copyingDay ? (
        <DayPicker
          idea={{ ...copyingDay.stops[0], id: 'copy', title: copyingDay.resource.name }}
          items={items}
          days={days}
          note={`Copying ${copyingDay.stops.length} stops from ${copyingDay.resource.name}, with their times.`}
          action="Copy to this date"
          onPick={copyDayTo}
          onClose={() => setCopyingDay(null)}
        />
      ) : null}
      {openResource && !copyingDay ? (
        <ResourceSheet
          resource={openResource}
          tripId={trip.id}
          items={items}
          days={days}
          editable={editable}
          by={(() => {
            const p = people.find((x) => x.id === openResource.addedBy);
            return p ? shortName(p) : undefined;
          })()}
          onClose={() => setOpenResource(null)}
          onAddWholeDay={() => {
            const r = openResource;
            setOpenResource(null);
            startCopyDay(r);
          }}
        />
      ) : null}
      {scheduling ? (
        <DayPicker
          idea={scheduling}
          items={items}
          days={days}
          onPick={(day) => moveIdea(scheduling, day)}
          onClose={() => setSchedulingId(null)}
          clashFor={clashFor(scheduling)}
          onResolve={(day, how, c) => resolveClash(scheduling, day, how, c)}
          canPoll={!setOf(scheduling, items)}
        />
      ) : null}

      {tab === 'itinerary' && view === 'calendar' && <CalendarView trip={trip} items={markUndecided(settled(shown), items)} openId={openId} onOpen={toggleOpen} renderOpen={(i) => openCard(i)} />}

      {tab === 'itinerary' && !ownLayout && view !== 'calendar' && (
        <View style={{ gap: Spacing.three }}>
          {editable && !contributor && items.length === 0 ? (
            // An empty trip, with or without dates (Mark, 2026-12-18): one tap to the big pieces.
            <Card style={{ alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.four }}>
              <ThemedText style={{ fontSize: 32, lineHeight: 38 }}>🧳</ThemedText>
              <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                Nothing planned yet
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                Start with the big pieces. Find them here, or add ones you&apos;ve booked.
              </ThemedText>
              <View style={styles.quickStart}>
                {(
                  [
                    ['travel', '✈️ Flights'],
                    ['stay', '🏨 Where to stay'],
                    ['activity', '📍 Things to do'],
                  ] as const
                ).map(([type, label]) => (
                  <Button
                    key={type}
                    label={label}
                    variant="secondary"
                    onPress={() => {
                      setAddDefaults({ day: days.includes(addToday) ? addToday : null, idea: false, auto: true, type });
                      setAdding(true);
                    }}
                  />
                ))}
              </View>
              <Button label="+ Add anything" variant="tertiary" onPress={addNew} style={{ alignSelf: "center" }} />
            </Card>
          ) : days.length === 0 ? (
            editable ? (
              <Card style={{ alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five }}>
                <ThemedText style={{ fontSize: 32, lineHeight: 38 }}>🧳</ThemedText>
                <ThemedText type="smallBold" style={{ fontSize: 18 }}>
                  Nothing planned yet
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
                  Add your first flight, stay or activity, or find things to do.
                </ThemedText>
                <Button label="+ Add to your trip" onPress={() => openAdd(null)} />
              </Card>
            ) : (
              <ThemedText themeColor="textSecondary">Nothing scheduled yet.</ThemedText>
            )
          ) : null}
          {days.map((day, index) => {
            const dayItems = shown.filter((i) => i.day === day).sort(byTime);
            // Items that span days show up on every day they cover: stays each night and at check-out,
            // overnight travel on arrival, multi-day events each day until they end.
            const spans = spanMarkers(settled(shown), day);
            const checkouts = spans.morning;
            const nights = spans.evening;
            const empty = dayItems.length === 0 && checkouts.length === 0 && nights.length === 0;
            if (filter !== 'all' && empty) return null;
            const fold = foldedDays.has(day);
            // Photos and Cards keep air between open days; folded days stack tight, like the List view.
            const tight = view === 'list' || fold || foldedDays.has(days[index - 1]);
            return (
              <View
                key={day}
                // Jump to today scrolls here.
                nativeID={ongoing && day === tripNow.day ? 'trip-today-day' : undefined}
                style={[styles.daySection, index > 0 && { marginTop: tight ? 0 : Spacing.four }]}>
                <DayHeader
                  index={index}
                  day={day}
                  places={dayPlaces(dayItems, nights)}
                  count={dayItems.length}
                  folded={fold}
                  onToggle={() => {
                    const next = new Set(foldedDays);
                    if (next.has(day)) next.delete(day);
                    else next.add(day);
                    setFolded(next);
                  }}
                  action={
                    editable ? (
                      <View style={styles.dayActions}>
                        {dayItems.length ? (
                          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
                            {(() => {
                              const n = dayUnits(dayItems, items).length;
                              return n === 1 ? '1 plan' : `${n} plans`;
                            })()}
                          </ThemedText>
                        ) : null}
                        {canOrderDay(day, dayItems) ? (
                          <Pressable
                            onPress={() => setOrderingDay(day)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Best order for day ${index + 1}`}
                            // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
                            title="Best order for this day, with travel times"
                            style={({ pressed }) => [styles.dayAdd, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
                            <LineIcon name="route" color={theme.textSecondary} size={14} />
                          </Pressable>
                        ) : null}
                        <Pressable
                          onPress={() => openAdd(day, nextFreeTime(dayItems))}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Add a plan on day ${index + 1}`}
                          // @ts-expect-error title is passed through to the element on web (tooltip); ignored on native.
                          title={`Add to day ${index + 1}`}
                          style={({ pressed }) => [styles.dayAdd, { borderColor: theme.backgroundSelected }, pressed && { backgroundColor: theme.backgroundElement }]}>
                          <LineIcon name="plus" color={theme.textSecondary} size={14} />
                        </Pressable>
                      </View>
                    ) : undefined
                  }
                />
                {fold ? null : markerRows(checkouts, day)}
                {!fold && dayItems.length > 0 ? renderDay(dayItems) : null}
                {/* Where you sleep, at the end of each night of a stay (the check-in day shows the stay itself). */}
                {fold ? null : markerRows(nights, day)}
                {empty && !fold ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    Free day. Nothing planned yet.
                  </ThemedText>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {tab === 'ideas' && (
        <View style={{ gap: Spacing.two }}>
          {ideaPolls.length ? (
            <View style={{ gap: Spacing.three, marginBottom: Spacing.two }}>
              {ideaPolls.map((set) => renderOptions(set, 'ideas', `ip-${set[0].id}`))}
            </View>
          ) : null}
          {allIdeas.length === 0 ? (
            ideaPolls.length ? null : (
            <ThemedText themeColor="textSecondary">
              {editable
                ? 'No ideas yet. Tap Add and pick Ideas to save something without a date.'
                : contributor
                  ? 'No ideas yet. Tap Add idea to suggest something for the group to vote on.'
                  : 'No ideas yet.'}
            </ThemedText>
            )
          ) : (
            <>
              <IdeaTools ideas={allIdeas} people={people} value={ideaFilters} onChange={setIdeaFilters} shown={ideasShown} />
              {ideaGroups.map((g) => {
                const key = g.title ?? 'all';
                const first = ideaGroups.length > 1 ? IDEAS_FIRST.section : IDEAS_FIRST.list;
                const limit = ideasOpen[key] ?? first;
                const visible = g.items.slice(0, limit);
                return (
                  <View key={key} style={{ gap: Spacing.two, marginBottom: ideaGroups.length > 1 ? Spacing.three : 0 }}>
                    {g.title ? <IdeaGroupTitle title={g.title} n={g.items.length} /> : null}
                    {visible.length ? renderGroup(visible) : null}
                    <ShowMoreIdeas hidden={g.items.length - visible.length} onPress={() => setIdeasOpen({ ...ideasOpen, [key]: limit + IDEAS_FIRST.list })} />
                  </View>
                );
              })}
            </>
          )}
        </View>
      )}

      {tab === 'resources' && onTrip && (
        <View style={{ gap: Spacing.two }}>
          <TripResources
            resources={resources}
            people={people}
            editable={editable}
            copying={copyLoading}
            onCopyDay={startCopyDay}
            onAddFlights={addFareFlights}
            onRemove={(r) => run(() => removeTripResource(r))}
            onOpen={setOpenResource}
          />
          {/* Quiet suggestions live here, not on the itinerary: a car where you land, and big events on while you're there. */}
          {!trip.archived && (trip.endDate ?? '9999') >= today ? (
            <View style={{ gap: Spacing.two, marginTop: Spacing.four }}>
              {upcomingPlanner ? <CarPrompts items={items} hidden={ignoredIssues} onHide={ignoreIssue} onAdd={openAddCar} /> : null}
              <TripEvents trip={trip} items={items} />
            </View>
          ) : null}
        </View>
      )}

      {tab === 'chat' && onTrip && (
        <TripChat trip={trip} items={items} people={people} aboutId={chatAbout} onClearAbout={() => setChatAbout(null)} onOpenItem={(i) => setSheetId(i.id)} />
      )}


      {tab === 'recap' && (
        <TripRecapView trip={trip} items={items} photoOf={photoOf} user={user ?? null} people={people} onTrip={onTrip} albumUrl={album.url} />
      )}

      {tab === 'files' && editable && (
        <TripFiles
          trip={trip}
          items={items}
          days={days}
          attachments={attachments}
          onOpen={(i) => setSheetId(i.id)}
          imports={emailImports.imports}
          onImportsChanged={() => void emailImports.reload()}
        />
      )}

      {tab === 'budget' && editable && (
        <BudgetView
          trip={trip}
          items={plan}
          costs={money.costs}
          expenses={money.expenses}
          missingExpenses={money.missingExpenses}
          budget={money.budget}
          payments={money.payments}
          people={splitPeople ?? budgetPeople(trip, money.budget, family.list)}
          group={people}
          userId={user?.id ?? null}
          missingTables={money.missingTables}
          missingSettleUp={money.missingSettleUp}
          missingPayers={money.missingPayers}
          missingGuests={money.missingGuests}
          groupTools={groupTools}
          onOpen={(i) => setSheetId(i.id)}
          onSetGuests={(i, ids) => saveInline(i, withChanges(i, {}, { guests: ids }), 'Guests changed')}
          onError={setError}
        />
      )}

      {tab === 'tools' && !wide ? overview(true) : null}

      {tab === 'clients' && clientsOn && isOwner && user ? <ClientPanel trip={trip} items={items} user={user} /> : null}

      {tab === 'settings' && editable && (
        <>
          <Card>
            <Field
              label="Trip name"
              value={titleValue}
              onChangeText={(t) => {
                setTitleDraft(t);
                setTitleSaved(false);
              }}
              onSubmitEditing={saveTitle}
              onBlur={() => {
                if (titleDraft !== null && titleDraft.trim() !== trip.title) saveTitle();
                else if (titleDraft !== null) setTitleDraft(null);
              }}
              maxLength={LIMITS.tripTitle}
              placeholder="Summer in Japan"
            />
            {titleSaved && titleDraft === null ? (
              <ThemedText type="small" themeColor="textSecondary">
                ✓ Saved
              </ThemedText>
            ) : null}
          </Card>
          {isOwner && (
            <Card>
              <CoverPicker trip={trip} items={items} busy={coverBusy} onUpload={changeCover} onError={setError} />
            </Card>
          )}
          {isOwner && (
            <Card>
              <ThemedText type="smallBold">Trip dates</ThemedText>
              <TripDatesEditor
                key={`${trip.plannedStart}|${trip.plannedEnd}|${trip.roughMonth}|${planSpan?.start}|${planSpan?.end}`}
                trip={trip}
                plans={planSpan}
                onSave={(f) => run(() => updateTrip(trip.id, f))}
              />
            </Card>
          )}
          {isOwner && (
            <Card>
              <ThemedText type="smallBold">Trip stage</ThemedText>
              {autoStage(trip, items, today) === 'past' ? (
                <ThemedText type="small" themeColor="textSecondary">
                  Past: the dates are over.
                </ThemedText>
              ) : (
                <>
                  <ThemedText type="small" themeColor="textSecondary">
                    Sets itself: Dreaming with no dates, Planning once it has dates, Booked once a flight or stay is marked ✓ Booked. Pick one to set it yourself. My travel sorts trips by it.{' '}
                    {trip.stage ? `Automatic would be ${STAGE_LABEL[autoStage(trip, items, today)]}.` : `Right now it's ${STAGE_LABEL[autoStage(trip, items, today)]}.`}
                  </ThemedText>
                  <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }}>
                    <Segmented
                      accessibilityLabel="Trip stage"
                      value={trip.stage ?? 'auto'}
                      options={[
                        { value: 'auto', label: 'Automatic' },
                        { value: 'dreaming', label: 'Dreaming' },
                        { value: 'planning', label: 'Planning' },
                        { value: 'booked', label: 'Booked' },
                      ]}
                      onChange={(v) => run(() => updateTrip(trip.id, { stage: v === 'auto' ? undefined : (v as TripStageOverride) }))}
                    />
                  </View>
                </>
              )}
            </Card>
          )}
          <Card>
            <VisibilityPicker trip={trip} canChange={isOwner} onError={setError} />
          </Card>
          {user ? <EmailInboxCard trip={trip} user={user} /> : null}
          {!album.missingTable && !trip.archived ? <TripAlbumSetting url={album.url} onSave={album.save} onRemove={album.remove} onError={setError} /> : null}
          {isOwner && (
            <Card>
              {/* Title + button on one line, the note full width under it (no squeezed two-column text on phones). */}
              <View style={{ gap: 2 }}>
                <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <ThemedText type="smallBold">Archive trip</ThemedText>
                  {confirmingArchive ? (
                    <Row style={{ alignItems: 'center' }}>
                      <Button label="Cancel" size="sm" variant="tertiary" onPress={() => setConfirmingArchive(false)} />
                      <Button label="Archive and lock" size="sm" variant="secondary" onPress={() => run(() => updateTrip(trip.id, { archived: true }))} />
                    </Row>
                  ) : (
                    <Button label="Archive" size="sm" variant="secondary" onPress={() => setConfirmingArchive(true)} />
                  )}
                </Row>
                <ThemedText type="small" themeColor="textSecondary">
                  {confirmingArchive
                    ? `Lock "${trip.title}" away for everyone on it? Nobody can open or change it until you unarchive it from My travel → Archived.`
                    : "Keeps the trip but locks it for everyone: nobody can open or change it, and it stops counting toward your trip limit, profile numbers and badges. Unarchive it any time you have room."}
                </ThemedText>
              </View>
              <View style={[styles.settingsDivider, { backgroundColor: theme.backgroundSelected }]} />
              <View style={{ gap: 2 }}>
                <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <ThemedText type="smallBold">Delete trip</ThemedText>
                  {confirmingDelete ? (
                    <Row style={{ alignItems: 'center' }}>
                      <Button label="Cancel" size="sm" variant="tertiary" onPress={() => setConfirmingDelete(false)} />
                      <Button
                        label="Delete for good"
                        size="sm"
                        variant="danger"
                        onPress={() =>
                          run(async () => {
                            await deleteTrip(trip.id);
                            router.replace('/trips');
                          })
                        }
                      />
                    </Row>
                  ) : (
                    <Button label="Delete" size="sm" variant="dangerOutline" onPress={() => setConfirmingDelete(true)} />
                  )}
                </Row>
                <ThemedText type="small" themeColor="textSecondary">
                  {confirmingDelete ? `Delete "${trip.title}" and everything in it for good? This can't be undone.` : 'Removes the trip and everything in it for everyone.'}
                </ThemedText>
              </View>
            </Card>
          )}
        </>
      )}

        </View>
        {wide ? <View style={styles.sideCol}>{overview(false)}</View> : null}
      </View>

      <Modal visible={adding} transparent animationType={winW < 640 ? 'slide' : 'fade'} onRequestClose={() => setAdding(false)}>
        <Pressable style={styles.backdrop} onPress={() => setAdding(false)} />
        <View style={[styles.sheetWrap, winW < 640 && styles.sheetWrapPhone]} pointerEvents="box-none">
          <View style={[styles.sheet, winW < 640 && styles.sheetPhone]}>
            <ItemForm
              sheet
              onSwipeClose={winW < 640 ? () => setAdding(false) : undefined}
              findForm={
                !addDefaults.optionOf && !addDefaults.preset && !trip.archived
                  ? ({ focus, day }) => (
                      <TripFinder
                        trip={trip}
                        items={items}
                        days={days}
                        ideasOnly={contributor}
                        people={Math.max(1, people.length)}
                        startDay={day}
                        focus={focus}
                        onClose={() => setAdding(false)}
                      />
                    )
                  : undefined
              }
              key={`${addDefaults.type ?? ''}-${addDefaults.day}-${addDefaults.time}-${addDefaults.idea}-${addDefaults.optionOf?.id ?? ''}-${addDefaults.preset ? 'car' : ''}-${addDefaults.link ? 'link' : ''}`}
              startWithLink={addDefaults.link}
              linkForm={
                isPlanner && !addDefaults.optionOf && !addDefaults.preset ? (
                  <LinkImportForm
                    tripFor={async () => trip.id}
                    onCancel={() => setAdding(false)}
                    onDone={() => {
                      setAdding(false);
                      setTab('ideas');
                      void emailImports.reload();
                    }}
                  />
                ) : undefined
              }
              preset={addDefaults.preset}
              heading={addDefaults.optionOf ? `Another option instead of ${addDefaults.optionOf.title}` : undefined}
              defaultCategory={addDefaults.optionOf?.category}
              defaultSubtype={addDefaults.optionOf?.subtype}
              defaultDay={addDefaults.day}
              startType={addDefaults.type}
              openNights={addDefaults.auto ? openNights(items, days, { from: days.includes(addToday) ? addToday : undefined }) : null}
              defaultTime={addDefaults.time}
              defaultCurrency={newPriceCurrency}
              group={people}
              nearFor={(d) => tripTownOn(items, d, trip.destination)}
              tripId={isPlanner ? trip.id : undefined}
              placement={{ days, idea: addDefaults.idea || contributor }}
              contributor={contributor}
              todoForm={
                !contributor && !addDefaults.optionOf && !addDefaults.preset && onTrip && user && !todos.missingTable ? (
                  <TodoComposer
                    people={people}
                    me={user.id}
                    onSave={async (d) => {
                      await addTodo(trip.id, user.id, d);
                      setAdding(false);
                    }}
                    onCancel={() => setAdding(false)}
                  />
                ) : undefined
              }
              onCancel={() => setAdding(false)}
              onSave={async (input, cost) => {
                // Another option: the plan it's an alternative to joins (or starts) the set.
                const of = addDefaults.optionOf;
                if (of && !contributor) {
                  let group = of.details.choice;
                  if (!group) {
                    group = newChoiceId();
                    await updateItem(trip.id, of.id, asInput(of, { choice: group }));
                  }
                  input = { ...input, details: { ...input.details, choice: group, picked: undefined } };
                }
                const newId = await addItem(trip.id, contributor ? { ...input, day: null } : input);
                if (cost && isPlanner) await saveCost(newId, cost);
                setAdding(false);
                if (tab !== 'budget') setTab(input.day ? 'itinerary' : 'ideas');
                return newId;
              }}
            />
          </View>
        </View>
      </Modal>
      <Modal visible={!!editingItem} transparent animationType="fade" onRequestClose={() => setEditingId(null)}>
        <Pressable style={styles.backdrop} onPress={() => setEditingId(null)} />
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <View style={styles.sheet}>
            {editingItem ? (
              <ItemForm
                sheet
                key={editingItem.id}
                initial={editingItem}
                cost={costFor(editingItem.id)}
                defaultCurrency={newPriceCurrency}
                group={people}
                nearFor={(d) => tripTownOn(items.filter((i) => i.id !== editingItem.id), d, trip.destination)}
                attachments={filesFor(editingItem.id)}
                contributor={contributor}
                onCancel={() => setEditingId(null)}
                onSave={async (input, cost) => {
                  await updateItem(trip.id, editingItem.id, contributor ? { ...input, day: null } : input);
                  if (isPlanner) await saveCost(editingItem.id, cost);
                  setEditingId(null);
                }}
              />
            ) : null}
          </View>
        </View>
      </Modal>
      </TripPhotosProvider>
    </Screen>
    </TakePlanContext.Provider>
    </PlanExtrasContext.Provider>
  );
}

function Tabs({ tabs, value, onChange }: { tabs: { value: Tab; label: string }[]; value: Tab; onChange: (t: Tab) => void }) {
  const theme = useTheme();
  // On phones the tabs are wider than the screen, so the row slides sideways instead of cutting off Budget and Trip settings.
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.tabsScroll, { borderColor: theme.backgroundSelected }]}
      contentContainerStyle={styles.tabs}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <Pressable key={t.value} onPress={() => onChange(t.value)} style={[styles.tab, active && { borderColor: Accent }]}>
            <ThemedText type="smallBold" style={{ color: active ? Accent : theme.textSecondary }}>
              {t.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Where a day happens: its plans' places in order, else where you sleep. */

const styles = StyleSheet.create({
  quickStart: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two, marginTop: Spacing.one },
  checkSheet: { gap: Spacing.three, borderRadius: 20, padding: Spacing.four, width: '100%', maxWidth: 560, alignSelf: 'center' },
  checkSheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.five },
  mainCol: { flex: 1, minWidth: 0, gap: Spacing.four },
  // Sticky, and never taller than the window: a long route scrolls inside the column instead of pushing Trip tools off screen.
  sideCol: { width: 330, position: 'sticky' as 'relative', top: Spacing.three, maxHeight: 'calc(100vh - 32px)' as unknown as number, overflowY: 'auto', paddingBottom: Spacing.one } as object,
  settingsDivider: { height: 1, marginVertical: Spacing.one },
  daySection: { gap: Spacing.two },
  listOpen: { marginVertical: Spacing.two },
  plannersRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  invite: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.three, borderRadius: 16, padding: Spacing.three },
  plannersLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1, minWidth: 0 },
  // Same quiet look as the back pill beside it (hero-top.tsx).
  reelPill: {
    backgroundColor: 'rgba(0,0,0,0.32)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' } as object) : null),
  },
  reelPillText: { color: '#ffffff', fontWeight: '600', fontSize: 12, lineHeight: 16 },
  sharePill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 5 },
  coverPhone: { marginHorizontal: -Spacing.four, marginTop: -Spacing.four, borderRadius: 0 },
  heroBottomPhone: { padding: Spacing.three },
  heroTitlePhone: { fontSize: 24, lineHeight: 30 },
  reelEnd: { alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.four },
  reelEndBig: { color: '#ffffff', fontSize: 40, lineHeight: 46, fontWeight: '800', textAlign: 'center' },
  reelEndSub: { color: '#d9e4e1', fontSize: 17, lineHeight: 24, textAlign: 'center' },
  reelShare: { marginTop: Spacing.three, backgroundColor: '#ffffff', borderRadius: 999, paddingHorizontal: Spacing.four, paddingVertical: Spacing.two },
  heroBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.four, gap: Spacing.one },
  heroDates: { color: '#ffffff', fontSize: 15, fontWeight: '600', ...onPhotoText },
  heroTitle: { color: '#ffffff', fontSize: 34, lineHeight: 40, fontWeight: '800', ...onPhotoText },
  pill: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one + 2 },
  pillText: { color: '#11181C', fontWeight: '600' },
  tabsScroll: { flexGrow: 0, borderBottomWidth: 1 },
  tabs: { flexDirection: 'row', gap: Spacing.four },
  tab: { paddingVertical: Spacing.two, borderBottomWidth: 3, borderColor: 'transparent' },
  // Wraps onto a second line on phones instead of running off the right edge.
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: Spacing.three, rowGap: Spacing.two, zIndex: 10 },
  toolbarRight: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', columnGap: Spacing.three, rowGap: Spacing.two, marginLeft: 'auto', flexShrink: 1, zIndex: 10 },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 8, paddingHorizontal: Spacing.two + 4, paddingVertical: 6 },
  dayActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dayAdd: { width: 28, height: 28, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: Spacing.four, alignItems: 'center', paddingHorizontal: Spacing.three },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.four, borderRadius: 14, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, maxWidth: 520, boxShadow: '0 8px 24px rgba(0,0,0,0.2)' },
  sheetWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: MaxContentWidth - 100, maxHeight: '90%', flexShrink: 1 },
  // Phones: the Add sheet slides up from the bottom, full width (swipe down closes it).
  sheetWrapPhone: { justifyContent: 'flex-end', padding: 0 },
  sheetPhone: { maxHeight: '94%' },
});
