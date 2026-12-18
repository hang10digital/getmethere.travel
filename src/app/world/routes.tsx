import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";

import {
  AiAnswer,
  AiPicksHead,
  AiSearchBar,
  PickWhy,
  useAiSearch,
} from "@/components/ai-search";
import {
  FilterBar,
  MultiSelect,
  SearchBox,
  SearchDrop,
  ShowMore,
} from "@/components/explore-ui";
import { usePagedSearch } from "@/components/library-ui";
import { CardGrid } from "@/components/place-card";
import {
  BuildRouteLink,
  RouteCard,
  routeCovers,
  useRouteLook,
} from "@/components/route-ui";
import { ThemedText } from "@/components/themed-text";
import { ErrorText, Screen } from "@/components/ui";
import { WorldTabs } from "@/components/world-tabs";
import { Accent, Spacing } from "@/constants/theme";
import { useDebounced } from "@/hooks/use-debounced";
import { useLoad } from "@/hooks/use-load";
import { AI_JUDGE_MAX, type AiField } from "@/lib/discover-ai";
import { MONTH_ORDER } from "@/lib/explore";
import { usePageMeta } from "@/lib/page-meta";
import {
  routeCountries,
  ROUTE_LENGTHS,
  ROUTE_MODE_OPTIONS,
  ROUTE_STOP_COUNTS,
  routeStopsLine,
  searchRoutes,
  type Route,
  type RouteLength,
  type RouteSearch,
  type RouteSort,
} from "@/lib/routes";
import { MODE_LABEL, type RouteMode } from "@/lib/route-facts";

const SORTS: { value: RouteSort; label: string }[] = [
  { value: "popular", label: "Most travellers" },
  { value: "stops", label: "Most cities" },
  { value: "longest", label: "Longest" },
  { value: "shortest", label: "Shortest" },
  { value: "az", label: "A to Z" },
];
const MONTH_OPTIONS = MONTH_ORDER.map((m, i) => ({
  value: String(i),
  label: m,
}));
const ANY = "";

/**
 * Explore → Routes: the city routes travellers take ("Rome → Florence → Venice"), from real trips, most
 * travellers first. Only routes of 3 or more stops: single A to B legs show on city pages under "How people get
 * here" (Mark, 2026-12-18). Each opens its own page with nights per stop, how people got between stops, best months and
 * the trips that took it. ?country=Italy or ?city=rome (from country and city pages) start filtered.
 */
export default function RoutesScreen() {
  usePageMeta({
    title: "Popular travel routes",
    description:
      "The city-to-city routes travellers really take, with how many nights they spend in each stop, how they get between them and the best months to go.",
  });
  const params = useLocalSearchParams<{ country?: string; city?: string }>();
  const [words, setWords] = useState("");
  const [country, setCountry] = useState(params.country ?? ANY);
  const [city, setCity] = useState(params.city ?? "");
  const [stops, setStops] = useState<string[]>([]);
  const [lengths, setLengths] = useState<RouteLength[]>([]);
  const [months, setMonths] = useState<string[]>([]);
  const [modes, setModes] = useState<RouteMode[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<RouteSort>("popular");
  const [countries, setCountries] = useState<
    { country: string; routes: number }[]
  >([]);
  useLoad(async () => setCountries(await routeCountries()), "route-countries");

  const q = useDebounced(words);
  const fromQ = useDebounced(from);
  const toQ = useDebounced(to);
  const search: RouteSearch = {
    words: q.trim(),
    country: country || undefined,
    city: city || undefined,
    stops,
    lengths,
    months: months.map(Number),
    modes,
    from: fromQ.trim(),
    to: toQ.trim(),
    sort,
  };
  const found = usePagedSearch<Route>(
    JSON.stringify(search),
    async (offset, limit) => {
      const r = await searchRoutes(search, offset, limit);
      return { rows: r.routes, total: r.total };
    },
  );
  // From / To found nothing: few routes start or end in a traveller's home town (a trip's home is left off its
  // route), so offer the routes that pass through it instead (Mark, 2026-12-18: "san diego returned zero").
  const endWord = (fromQ || toQ).trim();
  const [through, setThrough] = useState<{ word: string; total: number } | null>(null);
  const noneFound = !found.loading && found.total === 0 && !found.error;
  useEffect(() => {
    if (!noneFound || !endWord) return;
    let live = true;
    searchRoutes({ ...search, words: [search.words, endWord].filter(Boolean).join(" "), from: "", to: "" }, 0, 1)
      .then((r) => live && setThrough({ word: endWord, total: r.total }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noneFound, endWord, JSON.stringify(search)]);
  const throughCount = noneFound && through?.word === endWord ? through.total : 0;

  const filtered = !!(
    words ||
    country ||
    city ||
    stops.length ||
    lengths.length ||
    months.length ||
    modes.length ||
    from ||
    to
  );

  const aiFields: AiField[] = [
    {
      key: "words",
      label: "Search",
      kind: "text",
      hint: "A city, state or country name that must be on the route. One word or name only",
      get: () => words,
      set: setWords,
    },
    {
      key: "country",
      label: "Country",
      kind: "multi",
      hint: "At most one country",
      options: countries.map((c) => ({ value: c.country, label: c.country })),
      get: () => (country ? [country] : []),
      set: (v) => setCountry(v[0] ?? ANY),
    },
    {
      key: "from",
      label: "From",
      kind: "text",
      hint: "City, state, country or continent the route starts in. Usually empty",
      get: () => from,
      set: setFrom,
    },
    {
      key: "to",
      label: "To",
      kind: "text",
      hint: "City, state, country or continent the route ends in. Usually empty",
      get: () => to,
      set: setTo,
    },
    {
      key: "stops",
      label: "Stops (cities on the route)",
      kind: "multi",
      options: ROUTE_STOP_COUNTS,
      get: () => stops,
      set: setStops,
    },
    {
      key: "travel",
      label: "Travel",
      kind: "multi",
      options: ROUTE_MODE_OPTIONS,
      hint: "How travellers got between stops (any hop)",
      get: () => modes,
      set: (v) => setModes(v as RouteMode[]),
    },
    {
      key: "length",
      label: "Length",
      kind: "multi",
      options: ROUTE_LENGTHS,
      hint: "Total nights",
      get: () => lengths,
      set: (v) => setLengths(v as RouteLength[]),
    },
    {
      key: "month",
      label: "Month",
      kind: "multi",
      options: MONTH_OPTIONS,
      hint: "Months travellers took it",
      get: () => months,
      set: setMonths,
    },
  ];
  const ai = useAiSearch<RouteSort, Route>({
    page: "routes",
    fields: aiFields,
    sorts: SORTS,
    sort,
    setSort,
    judge: {
      noun: "routes",
      load: async (v, s) => {
        const arr = (k: string) =>
          Array.isArray(v[k]) ? (v[k] as string[]) : [];
        const r = await searchRoutes(
          {
            words: typeof v.words === "string" ? v.words.trim() : "",
            country: arr("country")[0] || undefined,
            stops: arr("stops"),
            lengths: arr("length") as RouteLength[],
            months: arr("month").map(Number),
            modes: arr("travel") as RouteMode[],
            from: typeof v.from === "string" ? v.from.trim() : "",
            to: typeof v.to === "string" ? v.to.trim() : "",
            sort: s as RouteSort,
          },
          0,
          AI_JUDGE_MAX,
        );
        return r.routes;
      },
      id: (r) => r.key,
      label: (r) =>
        [
          routeStopsLine(r),
          r.nights.some((n) => n > 0)
            ? `nights ${r.names.map((n, i) => `${n} ${r.nights[i]}`).join(", ")}`
            : "",
          r.modes.some(Boolean)
            ? `by ${[...new Set(r.modes.filter(Boolean))].map((m) => MODE_LABEL[m as keyof typeof MODE_LABEL].toLowerCase()).join(", ")}`
            : "",
          `${r.travellers} travellers`,
        ]
          .filter(Boolean)
          .join(" · "),
    },
  });
  const fit = ai.matchedItems;
  const shown = fit ?? found.rows;
  const covers = routeCovers(shown);
  const { open: openLook, look } = useRouteLook(shown);

  return (
    <Screen>
      <WorldTabs active="routes" />
      <FilterBar
        search={
          <AiSearchBar
            ai={ai}
            placeholder="Ask: 10 days in Italy by train"
            ideas={[
              "10 days in Italy by train",
              "A week in Japan, first time",
              "A road trip in the US West",
              "Two weeks in Southeast Asia",
            ]}
            renderOff={(toggle) => (
              <>
                <SearchDrop
                  label="Search"
                  value={words}
                  onClear={() => setWords("")}
                >
                  {(close) => (
                    <SearchBox
                      compact
                      autoFocus
                      value={words}
                      onChange={setWords}
                      placeholder="A city, state or country on the route"
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                <SearchDrop
                  label="From"
                  value={from}
                  onClear={() => setFrom("")}
                >
                  {(close) => (
                    <SearchBox
                      compact
                      autoFocus
                      value={from}
                      onChange={setFrom}
                      placeholder="Starts in a city, state, country or continent"
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                <SearchDrop label="To" value={to} onClear={() => setTo("")}>
                  {(close) => (
                    <SearchBox
                      compact
                      autoFocus
                      value={to}
                      onChange={setTo}
                      placeholder="Ends in a city, state, country or continent"
                      onSubmit={close}
                    />
                  )}
                </SearchDrop>
                {toggle}
              </>
            )}
          />
        }
        count={fit ? fit.length : found.total}
        noun={["route", "routes"]}
        onClear={
          filtered
            ? () => {
                setWords("");
                setCountry(ANY);
                setCity("");
                setStops([]);
                setLengths([]);
                setMonths([]);
                setModes([]);
                setFrom("");
                setTo("");
              }
            : undefined
        }
        sorts={SORTS}
        sort={sort}
        onSort={setSort}
      >
        <MultiSelect
          label="Stops"
          values={stops}
          options={ROUTE_STOP_COUNTS}
          onChange={setStops}
        />
        <MultiSelect
          label="Travel"
          values={modes}
          options={ROUTE_MODE_OPTIONS}
          onChange={(v) => setModes(v as RouteMode[])}
        />
        <MultiSelect
          label="Length"
          values={lengths}
          options={ROUTE_LENGTHS}
          onChange={(v) => setLengths(v as RouteLength[])}
        />
        <MultiSelect
          label="Month"
          values={months}
          options={MONTH_OPTIONS}
          onChange={setMonths}
        />
      </FilterBar>
      <AiAnswer ai={ai} />
      <ErrorText message={found.error} />
      {/* No Country dropdown (From / To and Search cover it, Mark 2026-12-17); a country page's "View all" still
          arrives with ?country=. */}
      {country ? (
        <ThemedText type="small" themeColor="textSecondary">
          Routes in {country}.{" "}
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ textDecorationLine: "underline" }}
            onPress={() => setCountry(ANY)}
          >
            Show all
          </ThemedText>
        </ThemedText>
      ) : null}
      {city ? (
        <ThemedText type="small" themeColor="textSecondary">
          Routes through{" "}
          {found.rows[0]?.names[found.rows[0].stops.indexOf(city)] ?? city}.{" "}
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={{ textDecorationLine: "underline" }}
            onPress={() => setCity("")}
          >
            Show all
          </ThemedText>
        </ThemedText>
      ) : null}
      {!fit && !found.loading && found.total === 0 ? (
        <ThemedText themeColor="textSecondary">
          {filtered
            ? "No routes like that yet. Try fewer filters."
            : "No routes yet. They appear as travellers share trips with three or more stops."}
          {throughCount > 0 ? (
            <>
              {" "}
              <ThemedText
                style={{ color: Accent, fontWeight: "600" }}
                onPress={() => {
                  setWords([words.trim(), endWord].filter(Boolean).join(" "));
                  setFrom("");
                  setTo("");
                }}
              >
                {throughCount === 1 ? "1 route goes" : `${throughCount} routes go`}{" "}
                through {endWord} →
              </ThemedText>
            </>
          ) : null}
        </ThemedText>
      ) : null}
      {fit ? <AiPicksHead ai={ai} noun="routes" /> : null}
      <CardGrid>
        {shown.map((r, i) => (
          <View key={r.key} style={{ flex: 1, gap: Spacing.one }}>
            {fit && ai.whyOf(r.key) ? <PickWhy why={ai.whyOf(r.key)!} /> : null}
            <RouteCard
              route={r}
              cover={covers.get(r.key)}
              onOpen={() => openLook(i)}
            />
          </View>
        ))}
      </CardGrid>
      {look}
      {fit ? (
        !fit.length ? (
          <ThemedText themeColor="textSecondary">
            Nothing here fits that question. Try asking it another way.
          </ThemedText>
        ) : null
      ) : (
        <ShowMore
          shown={found.rows.length}
          total={found.total}
          noun="routes"
          onPress={found.more}
        />
      )}
      <BuildRouteLink />
    </Screen>
  );
}
