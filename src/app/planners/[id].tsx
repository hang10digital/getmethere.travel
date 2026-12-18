import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { HeroTop, heroUp } from "@/components/hero-top";
import {
  HiddenUnlessPro,
  PlannerCover,
  PlannerFace,
  PlannerLogo,
  priceLabel,
  Tags,
} from "@/components/planner-ui";
import { ThemedText } from "@/components/themed-text";
import { TripCover } from "@/components/trip-cover";
import { WorldMap } from "@/components/world-map";
import {
  Button,
  Card,
  Chip,
  ErrorText,
  Field,
  Grid,
  Row,
  Screen,
} from "@/components/ui";
import { Accent, AccentTint, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useLoad } from "@/hooks/use-load";
import { countryByName, flag } from "@/lib/countries";
import { formatRange } from "@/lib/dates";
import { usePageTitle } from "@/lib/nav-trail";
import {
  askPlanner,
  type InquiryInput,
  loadPlannerPage,
  type PlannerPage,
  PRICE_LEVELS,
  type SampleTrip,
  websiteHref,
  websiteLabel,
} from "@/lib/pro";
import { formatPhone, phoneHref } from "@/lib/phone";
import { selectCurrentUser, useStore } from "@/lib/store";
import { usePopupEdge } from '@/hooks/use-popup-edge';

/**
 * A listed pro planner's page: a photo-led hero with their face and logo, quick facts, what they plan,
 * trips they've made, what clients say, and a "Plan my trip" request form that needs no account.
 */
export default function PlannerRoute() {
  return (
    <HiddenUnlessPro elsewhere="/">
      <PlannerScreen />
    </HiddenUnlessPro>
  );
}

function PlannerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [page, setPage] = useState<PlannerPage | null>(null);
  const { loading, error } = useLoad(
    () => loadPlannerPage(id ?? "").then(setPage),
    id ?? "",
  );
  usePageTitle(page ? page.businessName || page.name : undefined);
  if (loading) return null;
  if (!page)
    return (
      <Screen>
        <ThemedText themeColor="textSecondary">
          {error ?? "This planner isn't listed right now."}
        </ThemedText>
        <Pressable onPress={() => router.push("/planners")}>
          <ThemedText style={{ color: Accent }}>
            See all travel planners
          </ThemedText>
        </Pressable>
      </Screen>
    );
  return <PlannerView page={page} />;
}

function PlannerView({ page }: { page: PlannerPage }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const phone = width < 700;
  const brand = page.businessName || page.name;
  const first = page.name.split(" ")[0];
  const price = priceLabel(page.priceLevel);
  const [asking, setAsking] = useState(false);

  const countries = page.countries
    .map((n) => countryByName(n))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const plural = (n: number, one: string, many: string) =>
    `${n === 1 ? one : many}`;
  // Only numbers worth showing: zeros and thin counts stay hidden, and we keep the strip to six.
  const stats = [
    page.yearsPlanning
      ? {
          n: `${page.yearsPlanning}`,
          label: plural(page.yearsPlanning, "year planning", "years planning"),
        }
      : null,
    page.stats.trips >= 5
      ? { n: `${page.stats.trips}`, label: "trips planned" }
      : null,
    page.stats.clientTrips >= 3
      ? { n: `${page.stats.clientTrips}`, label: "client trips" }
      : null,
    countries.length >= 2
      ? { n: `${countries.length}`, label: "countries" }
      : null,
    page.stats.cities >= 3
      ? { n: `${page.stats.cities}`, label: "cities" }
      : null,
    countries.length < 2 && page.destinations.length >= 3
      ? { n: `${page.destinations.length}`, label: "destinations" }
      : null,
    page.stats.reviews >= 1
      ? {
          n: `${page.stats.reviews}`,
          label: plural(page.stats.reviews, "client review", "client reviews"),
        }
      : null,
    page.stats.replyHours != null
      ? { n: replyLabel(page.stats.replyHours), label: "typical reply" }
      : null,
    page.languages.length >= 2
      ? { n: `${page.languages.length}`, label: "languages" }
      : null,
    price ? { n: price.label, label: price.hint } : null,
  ]
    .filter((x): x is { n: string; label: string } => !!x)
    .slice(0, 6);
  const [featured, ...moreTrips] = page.samples;
  const phoneLabel = formatPhone(page.phone);

  const socials = [
    page.instagram
      ? { label: "Instagram", url: `https://instagram.com/${page.instagram}` }
      : null,
    page.tiktok
      ? { label: "TikTok", url: `https://tiktok.com/@${page.tiktok}` }
      : null,
    page.facebook
      ? { label: "Facebook", url: websiteHref(page.facebook)! }
      : null,
    page.website
      ? { label: websiteLabel(page.website)!, url: websiteHref(page.website)! }
      : null,
  ].filter((x): x is { label: string; url: string } => !!x);

  const cta = (
    <Row style={{ alignItems: "center" }}>
      <Button
        label={`Plan my trip with ${first}`}
        onPress={() => setAsking(true)}
      />
      {page.contactEmail ? (
        <Button
          label="Email"
          variant="secondary"
          onPress={() =>
            Linking.openURL(
              `mailto:${page.contactEmail}?subject=${encodeURIComponent("Planning a trip")}`,
            )
          }
        />
      ) : null}
    </Row>
  );

  return (
    <Screen>
      <View style={heroUp}>
        <PlannerCover planner={page} height={phone ? 200 : 340}>
          <HeroTop
            links={[{ label: "← All travel planners", href: "/planners" }]}
          >
            {page.logoUrl ? (
              <PlannerLogo planner={page} size={phone ? 40 : 56} />
            ) : null}
          </HeroTop>
        </PlannerCover>
        <View style={[styles.idRow, phone && styles.idRowPhone]}>
          <View style={{ marginTop: phone ? -56 : -72 }}>
            <PlannerFace planner={page} size={phone ? 104 : 136} />
          </View>
          <View style={styles.idText}>
            <ThemedText
              type="subtitle"
              style={{ fontSize: phone ? 28 : 36, lineHeight: phone ? 34 : 42 }}
            >
              {brand}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {[
                page.businessName ? page.name : "",
                page.basedIn ? `📍 ${page.basedIn}` : "",
              ]
                .filter(Boolean)
                .join("  ·  ")}
            </ThemedText>
            {page.tagline ? (
              <ThemedText style={{ fontSize: 18, marginTop: 4 }}>
                {page.tagline}
              </ThemedText>
            ) : null}
            {page.credentials ? (
              <ThemedText
                type="small"
                themeColor="textSecondary"
                style={{ marginTop: 4 }}
              >
                ✓ {page.credentials}
              </ThemedText>
            ) : null}
          </View>
          {phone ? null : (
            <View style={{ paddingTop: Spacing.three }}>{cta}</View>
          )}
        </View>
        {phone ? <View style={{ marginTop: Spacing.three }}>{cta}</View> : null}
      </View>

      {stats.length ? (
        <View style={[styles.stats, { borderColor: theme.backgroundSelected }]}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat}>
              <ThemedText style={styles.statN}>{s.n}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {s.label}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.columns}>
        <View style={styles.main}>
          {page.bio ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="subtitle" style={styles.h2}>
                About {first}
              </ThemedText>
              <ThemedText style={{ fontSize: 17, lineHeight: 27 }}>
                {page.bio}
              </ThemedText>
            </View>
          ) : null}

          {featured ? (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="subtitle" style={styles.h2}>
                Trips by {first}
              </ThemedText>
              <TripCard trip={featured} height={phone ? 260 : 360} featured />
              {moreTrips.length ? (
                <Grid minWidth={240} max={3}>
                  {moreTrips.map((t) => (
                    <TripCard key={t.id} trip={t} height={220} />
                  ))}
                </Grid>
              ) : null}
            </View>
          ) : null}

          <View style={{ gap: Spacing.three }}>
            <ThemedText type="subtitle" style={styles.h2}>
              How it works
            </ThemedText>
            <Grid minWidth={200} max={3}>
              {[
                {
                  icon: "💬",
                  title: "Tell " + first + " about your trip",
                  body: "Where, when, who's coming and what you love. No account needed.",
                },
                {
                  icon: "👍",
                  title: "Get a plan to react to",
                  body: "A private link to your trip. Give each plan a 👍 or 👎 and leave comments.",
                },
                {
                  icon: "🧳",
                  title: "Travel with it all in one place",
                  body: "Day by day plans, bookings and tickets, on your phone or printed.",
                },
              ].map((step, i) => (
                <View
                  key={step.title}
                  style={[
                    styles.step,
                    { backgroundColor: theme.backgroundElement },
                  ]}
                >
                  <ThemedText style={{ fontSize: 28 }}>{step.icon}</ThemedText>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {i + 1}. {step.title}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {step.body}
                  </ThemedText>
                </View>
              ))}
            </Grid>
          </View>

          {countries.length >= 2 ? (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="subtitle" style={styles.h2}>
                Where {first} plans trips
              </ThemedText>
              <WorldMap visited={countries.map((c) => c.code)} />
              <View style={styles.flags}>
                {countries.map((c) => (
                  <ThemedText key={c.code} type="small">
                    {flag(c.code)} {c.name}
                  </ThemedText>
                ))}
              </View>
            </View>
          ) : null}

          {page.reviews.length ? (
            <View style={{ gap: Spacing.three }}>
              <ThemedText type="subtitle" style={styles.h2}>
                What clients say
              </ThemedText>
              <Grid minWidth={260} max={2}>
                {page.reviews.map((r) => (
                  <View
                    key={r.id}
                    style={[
                      styles.review,
                      { backgroundColor: theme.backgroundElement },
                    ]}
                  >
                    <ThemedText
                      style={{ fontSize: 40, lineHeight: 40, color: Accent }}
                    >
                      “
                    </ThemedText>
                    <ThemedText style={{ fontSize: 16, lineHeight: 24 }}>
                      {r.comment}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      <ThemedText type="smallBold">
                        {r.authorName || "A client"}
                      </ThemedText>
                      {r.tripTitle ? ` · ${r.tripTitle}` : ""}
                    </ThemedText>
                  </View>
                ))}
              </Grid>
            </View>
          ) : null}
        </View>

        <View style={styles.side}>
          <Card>
            <ThemedText type="smallBold" style={{ fontSize: 17 }}>
              Plan a trip with {first}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Tell {first} where you&apos;d like to go. They&apos;ll get back to
              you by email, no account needed.
            </ThemedText>
            {page.feeNote ? (
              <View style={[styles.fee, { backgroundColor: AccentTint }]}>
                <ThemedText type="small" style={{ color: "#0b3d36" }}>
                  💳 {page.feeNote}
                </ThemedText>
              </View>
            ) : null}
            <Button label="Start a request" onPress={() => setAsking(true)} />
            <View style={styles.links}>
              {phoneLabel ? (
                <TextLink
                  label={phoneLabel}
                  url={phoneHref(page.phone) ?? `tel:${page.phone}`}
                />
              ) : null}
              {page.contactEmail ? (
                <TextLink
                  label={page.contactEmail}
                  url={`mailto:${page.contactEmail}`}
                />
              ) : null}
              {socials.map((s) => (
                <TextLink key={s.label} label={s.label} url={s.url} />
              ))}
            </View>
          </Card>
          {page.specialties.length ? (
            <Card>
              <ThemedText type="smallBold">Specialties</ThemedText>
              <Tags items={page.specialties} />
            </Card>
          ) : null}
          {page.destinations.length ? (
            <Card>
              <ThemedText type="smallBold">Destinations</ThemedText>
              <Tags items={page.destinations} />
            </Card>
          ) : null}
          {page.languages.length ? (
            <Card>
              <ThemedText type="smallBold">Speaks</ThemedText>
              <Tags items={page.languages} />
            </Card>
          ) : null}
        </View>
      </View>

      {asking ? (
        <AskSheet page={page} onClose={() => setAsking(false)} />
      ) : null}
    </Screen>
  );
}

function replyLabel(hours: number): string {
  if (hours < 1) return "< 1 hr";
  if (hours < 24) return `${Math.round(hours)} hr`;
  const days = Math.round(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

function TripCard({
  trip: t,
  height,
  featured,
}: {
  trip: SampleTrip;
  height: number;
  featured?: boolean;
}) {
  const days =
    t.startDate && t.endDate
      ? Math.round(
          (Date.parse(t.endDate) - Date.parse(t.startDate)) / 86400000,
        ) + 1
      : 0;
  const badge = featured
    ? "FEATURED TRIP"
    : t.template
      ? "SAMPLE ITINERARY"
      : "";
  const meta = [
    t.startDate && t.endDate ? formatRange(t.startDate, t.endDate) : "",
    days > 0 ? `${days} ${days === 1 ? "day" : "days"}` : "",
  ]
    .filter(Boolean)
    .join("  ·  ");
  return (
    <Pressable
      onPress={() => router.push(`/trips/${t.id}`)}
      accessibilityRole="link"
    >
      <TripCover
        trip={{ id: t.id, coverUrl: t.coverUrl, coverEmoji: t.coverEmoji }}
        height={height}
      >
        <View style={[styles.tripText, featured && { padding: Spacing.four }]}>
          {badge ? (
            <View style={styles.tripBadge}>
              <ThemedText
                type="small"
                style={{ color: "#0b3d36", fontWeight: "700", fontSize: 11 }}
              >
                {badge}
              </ThemedText>
            </View>
          ) : null}
          <ThemedText
            style={[
              styles.tripTitle,
              featured && { fontSize: 28, lineHeight: 34 },
            ]}
            numberOfLines={2}
          >
            {t.title}
          </ThemedText>
          {meta ? (
            <ThemedText style={styles.tripDates}>{meta}</ThemedText>
          ) : null}
          {featured && t.cities.length ? (
            <ThemedText style={styles.tripDates} numberOfLines={2}>
              📍 {t.cities.slice(0, 8).join(" → ")}
              {t.cities.length > 8 ? ` +${t.cities.length - 8} more` : ""}
            </ThemedText>
          ) : null}
        </View>
      </TripCover>
    </Pressable>
  );
}

function TextLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      hitSlop={6}
      accessibilityRole="link"
    >
      <ThemedText type="small" style={{ color: Accent, fontWeight: "600" }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** The "Plan my trip" request: where, when, who, budget and a note, sent to the planner's Trip requests. */
function AskSheet({
  page,
  onClose,
}: {
  page: PlannerPage;
  onClose: () => void;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const user = useStore(selectCurrentUser);
  const first = page.name.split(" ")[0];
  const [form, setForm] = useState<InquiryInput>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    destination: page.destinations[0] ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<InquiryInput>) =>
    setForm((f) => ({ ...f, ...patch }));

  const send = async () => {
    setError(null);
    setBusy(true);
    try {
      await askPlanner(page.userId, form);
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        accessibilityLabel="Close"
      />
      <View style={styles.overlay} pointerEvents="box-none">
        <ScrollView
          style={[styles.sheet, { backgroundColor: theme.background }, edge]}
          contentContainerStyle={{ padding: Spacing.four }}
        >
          {sent ? (
            <View style={{ gap: Spacing.three, alignItems: "flex-start" }}>
              <ThemedText type="subtitle" style={{ fontSize: 24 }}>
                Sent to {first} ✈️
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                {first} will reply to {form.email}. Keep an eye on your inbox
                (and your spam folder, just in case).
              </ThemedText>
              <Button label="Done" onPress={onClose} />
            </View>
          ) : (
            <View style={{ gap: Spacing.three }}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <ThemedText type="subtitle" style={{ fontSize: 24, flex: 1 }}>
                  Plan my trip with {first}
                </ThemedText>
                <Pressable
                  onPress={onClose}
                  hitSlop={10}
                  accessibilityLabel="Close"
                >
                  <ThemedText
                    themeColor="textSecondary"
                    style={{ fontSize: 22 }}
                  >
                    ✕
                  </ThemedText>
                </Pressable>
              </View>
              <Row>
                <View style={styles.half}>
                  <Field
                    label="Your name"
                    value={form.name}
                    onChangeText={(t) => set({ name: t })}
                    maxLength={80}
                  />
                </View>
                <View style={styles.half}>
                  <Field
                    label="Email"
                    value={form.email}
                    onChangeText={(t) => set({ email: t })}
                    maxLength={200}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </Row>
              <Field
                label="Where to?"
                value={form.destination ?? ""}
                onChangeText={(t) => set({ destination: t })}
                maxLength={120}
                placeholder="Japan, or somewhere warm in March"
              />
              <Row>
                <View style={styles.half}>
                  <Field
                    label="When, and for how long?"
                    value={form.dates ?? ""}
                    onChangeText={(t) => set({ dates: t })}
                    maxLength={80}
                    placeholder="Two weeks in April"
                  />
                </View>
                <View style={styles.half}>
                  <Field
                    label="Who's going?"
                    value={form.travellers ?? ""}
                    onChangeText={(t) => set({ travellers: t })}
                    maxLength={80}
                    placeholder="2 adults, 1 child"
                  />
                </View>
              </Row>
              <View style={{ gap: Spacing.one }}>
                <ThemedText type="smallBold">Budget</ThemedText>
                <Row>
                  {PRICE_LEVELS.map((l) => {
                    const label = `${l.label} ${l.hint}`;
                    return (
                      <Chip
                        key={l.value}
                        label={label}
                        selected={form.budget === label}
                        onPress={() =>
                          set({
                            budget: form.budget === label ? undefined : label,
                          })
                        }
                      />
                    );
                  })}
                </Row>
              </View>
              <Field
                label="Anything else?"
                value={form.message ?? ""}
                onChangeText={(t) => set({ message: t })}
                maxLength={2000}
                multiline
                numberOfLines={4}
                placeholder="What you love doing, must-sees, how you like to travel..."
              />
              <ErrorText message={error} />
              <Row style={{ alignItems: "center" }}>
                <Button
                  label={busy ? "Sending..." : "Send request"}
                  disabled={busy}
                  onPress={() => void send()}
                />
                <ThemedText
                  type="small"
                  themeColor="textSecondary"
                  style={{ flexShrink: 1 }}
                >
                  Only {first} sees this.
                </ThemedText>
              </Row>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  idRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  idRowPhone: {
    flexDirection: "column",
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  idText: { flex: 1, minWidth: 0, gap: 2, paddingTop: Spacing.three },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: Spacing.three,
    rowGap: Spacing.three,
  },
  stat: { flexGrow: 1, flexBasis: 120, alignItems: "center", gap: 2 },
  statN: { fontSize: 28, lineHeight: 34, fontWeight: "800" },
  columns: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.five,
    alignItems: "flex-start",
  },
  main: {
    flexGrow: 3,
    flexShrink: 1,
    flexBasis: 440,
    gap: Spacing.five,
    minWidth: 0,
  },
  side: {
    flexGrow: 2,
    flexShrink: 1,
    flexBasis: 300,
    gap: Spacing.three,
    minWidth: 0,
  },
  h2: { fontSize: 26, lineHeight: 32 },
  tripText: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.three,
    gap: 4,
  },
  tripBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#E2F4F1",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tripTitle: {
    color: "#ffffff",
    fontSize: 19,
    lineHeight: 24,
    fontWeight: "800",
  },
  tripDates: { color: "#ffffff", fontSize: 13, opacity: 0.9 },
  review: {
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.two,
    height: "100%",
  },
  step: {
    borderRadius: 18,
    padding: Spacing.four,
    gap: Spacing.two,
    height: "100%",
  },
  flags: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: Spacing.three,
    rowGap: Spacing.one,
  },
  fee: { borderRadius: 12, padding: Spacing.two + 2 },
  links: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.three,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    width: "100%",
    maxWidth: 620,
    maxHeight: "92%",
    flexGrow: 0,
    borderRadius: 20,
  },
  half: { flexGrow: 1, flexBasis: 220 },
});
