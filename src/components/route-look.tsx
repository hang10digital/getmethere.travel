import { lazy, Suspense, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { LineIcon } from "@/components/line-icon";
import { useLookPush } from "@/components/look-push";

import { ThemedText } from "@/components/themed-text";
import { Accent, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { AskCard } from "@/lib/ask-cards";
import { MODE_ICON, MODE_LABEL, routeKey, type RouteMode } from "@/lib/route-facts";
import { routeName } from "@/lib/route-name";
import {
  routePoints,
  legTimeLine,
  legTimes,
  type LegTimes,
} from "@/lib/route-points";

const RouteMap = lazy(() =>
  import("@/components/route-map").then((m) => ({ default: m.RouteMap })),
);

type RouteCardData = Extract<AskCard, { kind: "route" }>;

/**
 * A route's quick look (the fly-out from a route card, or an Ask AI route card): its map, then each stop with
 * typical nights and each hop with how people went and roughly how long it takes.
 */
export function RouteLook({
  card,
  big,
  inSheet,
}: {
  card: RouteCardData;
  big?: boolean;
  /** In a trip's resource sheet, whose head already names the route: no title, shorter note. */
  inSheet?: boolean;
}) {
  const mapH = big ? 360 : 220;
  const theme = useTheme();
  // Inside a quick look, each stop opens its city's quick look in the same fly-out (back arrow returns).
  const push = useLookPush();
  const countries = card.countries ?? [];
  const stops = card.names.map((name, i) => ({
    key: card.stops?.[i] ?? name.toLowerCase(),
    name,
    country: countries[i] || undefined,
  }));
  const rkey = card.stops?.length === card.names.length ? routeKey(card.stops) : undefined;
  const modes = card.names
    .slice(1)
    .map((_, i) => (card.modes[i] ?? "") as RouteMode);
  const keys = stops.map((s) => `${s.name}|${s.country ?? ""}`).join(">");
  const [legs, setLegs] = useState<{ keys: string; legs: (LegTimes | null)[] }>(
    { keys: "", legs: [] },
  );
  useEffect(() => {
    let live = true;
    void (async () => {
      const points = await routePoints(stops, rkey, rkey ? modes : []).catch(() =>
        stops.map(() => null),
      );
      const got = await legTimes(points).catch(() => []);
      if (live) setLegs({ keys, legs: got });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys]);
  const times = legs.keys === keys ? legs.legs : [];
  const total = card.nights.reduce((a, b) => a + (b || 0), 0);
  const sub = [
    `${card.travellers} ${card.travellers === 1 ? "traveller" : "travellers"}`,
    total ? `about ${total} nights` : "",
    card.months ? `usually ${card.months}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <View style={styles.map}>
        <Suspense
          fallback={
            <View
              style={{ height: mapH, backgroundColor: theme.backgroundElement }}
            />
          }
        >
          <RouteMap stops={stops} modes={modes} height={mapH} routeKey={rkey} />
        </Suspense>
      </View>
      <View style={{ gap: 4 }}>
        {inSheet ? null : (
          <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
            {routeName(card.names)}
          </ThemedText>
        )}
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      </View>
      <View>
        {stops.map((s, i) => (
          <View key={`${s.key}-${i}`}>
            {i > 0 ? (
              <View style={styles.leg}>
                <View
                  style={[
                    styles.legBar,
                    { backgroundColor: theme.backgroundSelected },
                  ]}
                />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <ThemedText type="small" themeColor="textSecondary">
                    {modes[i - 1]
                      ? `${MODE_ICON[modes[i - 1] as Exclude<RouteMode, "">]} ${MODE_LABEL[modes[i - 1] as Exclude<RouteMode, "">]}`
                      : "How people went varies"}
                  </ThemedText>
                  {times[i - 1] ? (
                    <ThemedText type="small" style={{ fontWeight: "700" }}>
                      ⏱ {legTimeLine(times[i - 1], modes[i - 1])}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            ) : null}
            <Pressable
              disabled={!push}
              onPress={() =>
                push?.({
                  kind: "city",
                  key: s.key,
                  name: s.name,
                  country: s.country,
                  trips: 0,
                  things: 0,
                  styles: [],
                })
              }
              accessibilityRole={push ? "button" : undefined}
              accessibilityLabel={push ? `Open ${s.name}` : undefined}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.stop,
                { backgroundColor: theme.backgroundElement },
                push && hovered && { backgroundColor: theme.backgroundSelected },
              ]}
            >
              <View style={styles.num}>
                <ThemedText style={styles.numText}>{i + 1}</ThemedText>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {s.name}
                  {s.country ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {" "}
                      · {s.country}
                    </ThemedText>
                  ) : null}
                </ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {card.nights[i]
                  ? `${card.nights[i]} ${card.nights[i] === 1 ? "night" : "nights"}`
                  : "short stop"}
              </ThemedText>
              {push ? (
                <LineIcon
                  name="chevronRight"
                  color={theme.textSecondary}
                  size={14}
                />
              ) : null}
            </Pressable>
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Times are rough: road time from the map, or a typical flight.
        {inSheet ? "" : " View details for the trips that took it."}
      </ThemedText>
    </>
  );
}

const styles = StyleSheet.create({
  map: { borderRadius: 14, overflow: "hidden" },
  stop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    borderRadius: 12,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
  },
  num: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Accent,
    alignItems: "center",
    justifyContent: "center",
  },
  numText: {
    color: "#ffffff",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "800",
  },
  leg: {
    flexDirection: "row",
    gap: Spacing.two,
    paddingLeft: 18,
    paddingVertical: 6,
  },
  legBar: { width: 2, borderRadius: 1 },
});
