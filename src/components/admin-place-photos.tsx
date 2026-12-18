import { Link } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Spacing } from "@/constants/theme";
import { useLoad } from "@/hooks/use-load";
import { useTheme } from "@/hooks/use-theme";
import {
  loadAllPlaces,
  loadPhotoChecks,
  loadWikiChecks,
  notePhotoChecks,
  noteWikiChecks,
  savePlacePhoto,
  type PlaceListing,
} from "@/lib/api";
import { useStore } from "@/lib/store";
import {
  canUpgrade,
  checkOwnWikiPhoto,
  checkPlacePhoto,
  ensurePlacePhotos,
  openverseLimitReached,
} from "@/lib/stored-place-photos";

import { Photo, placeHref } from "./place-card";
import { ThemedText } from "./themed-text";
import { Button, Card, ErrorText } from "./ui";

type Row = { key: string; place: PlaceListing };
type Saved = {
  key: string;
  title: string;
  location: string;
  url: string;
  credit?: string;
  was?: string;
};
type Mode = "new" | "recheck" | "upgrade" | "upgrade-recheck";
type Run = {
  mode: Mode;
  done: number;
  total: number;
  found: number;
  saved: Saved[];
  failed: string[];
  error: string | null;
  running: boolean;
  rejected?: number;
  lastRejected?: string;
  /** Looked up, but not fully (a site didn't answer, or Openverse's daily limit): left as they were. */
  partial?: number;
  /** How many places had been checked when Openverse said "enough for today". */
  openverseAt?: number;
};
type Checks = Record<string, { at: string; count: number }>;

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

/**
 * Fills in photos for every hotel, sight and restaurant in public trips at once, so visitors don't wait
 * for each card to look its photo up. Runs in this browser (Wikipedia, Wikimedia Commons, then Creative
 * Commons photos on Flickr through Openverse), stores what it finds so no page pays Google for a photo,
 * shows what it saved to check by eye, and lists the places still without one to add by hand.
 */
export function PlacePhotosTool() {
  const theme = useTheme();
  const [places, setPlaces] = useState<PlaceListing[]>([]);
  // When each place without a photo was last looked up; null until place-photo-checks.sql has been run.
  const [checks, setChecks] = useState<Checks | null>(null);
  // When each place with a photo was last checked for its own Wikipedia article's photo; null until wiki-photo-checks.sql.
  const [wikiChecks, setWikiChecks] = useState<Checks | null>(null);
  const { loading } = useLoad(async () => {
    // Load the saved photos too: nothing else on this page does, and the button waits for them.
    const [list, , done, wikiDone] = await Promise.all([
      loadAllPlaces(),
      ensurePlacePhotos(),
      loadPhotoChecks(),
      loadWikiChecks(),
    ]);
    setPlaces(list);
    setChecks(done);
    setWikiChecks(wikiDone);
  }, "places");
  const stored = useStore((s) => s.placePhotos);
  const ready = useStore((s) => s.placePhotosLoaded ?? false);
  const [run, setRun] = useState<Run | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const stop = useRef(false);

  // Every place once, keyed as the shared places table keys it.
  const rows = useMemo<Row[]>(
    () => places.map((p) => ({ key: p.key, place: p })),
    [places],
  );
  const missing = rows.filter((r) => !r.place.photoUrl && !stored?.[r.key]);
  const withPhoto = rows.length - missing.length;
  // Never looked up yet vs looked up before with nothing found (oldest check first), so a run on new places
  // doesn't spend the day's lookups on places that came back empty last time.
  const fresh = missing.filter((r) => !checks?.[r.key]);
  const recheck = missing
    .filter((r) => checks?.[r.key])
    .sort((a, b) => checks![a.key].at.localeCompare(checks![b.key].at));
  // Places with a Commons or Flickr photo the site found itself (or another article's Wikipedia photo),
  // which their own Wikipedia article's lead photo should replace. Admin picks are never touched.
  const upgradable = rows.filter(
    (r) =>
      !r.place.photoUrl &&
      canUpgrade(
        stored?.[r.key],
        r.place.title,
        r.place.location.split(",")[0].trim(),
      ),
  );
  // Same split: never checked on Wikipedia vs checked before with no own-article photo (oldest first).
  const upgradeFresh = upgradable.filter((r) => !wikiChecks?.[r.key]);
  const upgradeRecheck = upgradable
    .filter((r) => wikiChecks?.[r.key])
    .sort((a, b) => wikiChecks![a.key].at.localeCompare(wikiChecks![b.key].at));

  const start = async (mode: Mode) => {
    await ensurePlacePhotos();
    stop.current = false;
    const upgrade = mode === "upgrade" || mode === "upgrade-recheck";
    const todo = [
      ...{
        new: fresh,
        recheck,
        upgrade: upgradeFresh,
        "upgrade-recheck": upgradeRecheck,
      }[mode],
    ];
    const known = upgrade ? wikiChecks : checks;
    const setKnown = upgrade ? setWikiChecks : setChecks;
    const state: Run = {
      mode,
      done: 0,
      total: todo.length,
      found: 0,
      saved: [],
      failed: [],
      error: null,
      running: true,
    };
    setRun({ ...state });
    // Places fully looked up this run, written to the database in batches.
    let toNote: string[] = [];
    // Find photos tries each place's own Wikipedia article first, so a place it saved a photo for has had
    // its Wikipedia check too: noted as such, it doesn't come back under "Use Wikipedia photos for new places".
    let toNoteWiki: string[] = [];
    const bump = (keys: string[]) => (c: Checks | null) => {
      const at = new Date().toISOString();
      const next = { ...(c ?? {}) };
      for (const k of keys) next[k] = { at, count: (next[k]?.count ?? 0) + 1 };
      return next;
    };
    const note = async () => {
      const keys = known ? toNote : [];
      const wikiKeys = !upgrade && wikiChecks ? toNoteWiki : [];
      toNote = [];
      toNoteWiki = [];
      try {
        if (keys.length) {
          await (upgrade ? noteWikiChecks : notePhotoChecks)(keys);
          setKnown(bump(keys));
        }
        if (wikiKeys.length) {
          await noteWikiChecks(wikiKeys);
          setWikiChecks(bump(wikiKeys));
        }
      } catch (e) {
        state.error = (e as Error).message;
      }
    };
    // Three at a time, so Stop takes effect quickly and Wikipedia isn't flooded.
    const worker = async () => {
      for (
        let next = todo.shift();
        next && !stop.current;
        next = todo.shift()
      ) {
        const { key, place } = next;
        const town = place.location.split(",")[0].trim();
        const was = stored?.[key]?.url;
        const looked = upgrade
          ? await checkOwnWikiPhoto(place.title, town, place.category)
          : await checkPlacePhoto(place.title, town, place.category);
        const photo = looked.photo;
        if (looked.full && !stop.current) toNote.push(key);
        else if (!looked.full) state.partial = (state.partial ?? 0) + 1;
        if (photo && !stop.current && (!upgrade || photo.url !== was)) {
          try {
            await savePlacePhoto(
              {
                placeKey: key,
                name: place.title,
                category: place.category,
                subtype: place.subtype,
                location: town,
              },
              photo,
              { upgrade },
            );
            if (!upgrade && looked.full) toNoteWiki.push(key);
            state.found++;
            state.saved.push({
              key,
              title: place.title,
              location: place.location,
              url: photo.url,
              credit: photo.credit,
              was: upgrade ? was : undefined,
            });
          } catch (e) {
            const message = (e as Error).message;
            if (/^Run .*\.sql/.test(message)) {
              state.error = message;
              stop.current = true; // Saving is broken (SQL not run): no point carrying on.
            } else {
              // One photo the database won't take: skip it and keep going.
              state.failed.push(key);
              state.rejected = (state.rejected ?? 0) + 1;
              state.lastRejected = `${message} (${photo.url.slice(0, 80)})`;
            }
          }
        } else if (!photo) {
          state.failed.push(key);
        }
        state.done++;
        if (!upgrade && state.openverseAt == null && openverseLimitReached())
          state.openverseAt = state.done;
        if (toNote.length >= 50) await note();
        setRun({
          ...state,
          failed: [...state.failed],
          saved: [...state.saved],
        });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    await note();
    setRun({
      ...state,
      failed: [...state.failed],
      saved: [...state.saved],
      running: false,
    });
  };

  // New places first; the ones already looked up show when they last were.
  const stillMissing = [...fresh, ...recheck].slice(0, 60);

  return (
    <Card>
      <ThemedText type="smallBold">Place photos</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {loading && !rows.length
          ? "Counting places…"
          : checks
            ? `${rows.length} hotels, sights and restaurants in public trips · ${withPhoto} have a photo · ${fresh.length} new, never looked up · ${recheck.length} looked up before with no photo found.`
            : `${rows.length} hotels, sights and restaurants in public trips · ${withPhoto} have a photo · ${missing.length} don't yet.`}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Find photos looks each one up on Wikipedia, Wikimedia Commons, then
        free-licence Flickr photos (Openverse), checks the name and town, and
        saves it with its photographer credit for everyone. Saved photos cost
        nothing per view, unlike Google&apos;s. It can take a while; keep this
        page open. Openverse allows about 1,000 searches a day per browser, so a
        big run may need finishing the next day. Check the photos it saved
        below; for a wrong one, or anything it can&apos;t find, open the place
        and use ✎ Edit photo.
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Find photos for new places only looks up places that have never been
        looked up. Re-check places with no photo tries the ones that came back
        empty before, oldest check first; run it now and then, as Wikipedia and
        Flickr gain photos. A place only counts as looked up when every source
        answered, so places skipped after Openverse&apos;s daily limit stay new
        for the next run.
      </ThemedText>
      {!loading && rows.length && !checks ? (
        <ThemedText type="small">
          Run place-photo-checks.sql in Supabase to split new places from ones
          already looked up. Until then Find photos goes through every place
          without a photo.
        </ThemedText>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        Use Wikipedia photos swaps in the lead photo of each place&apos;s own
        Wikipedia article (Balboa Park&apos;s, say) wherever the stored photo
        came from Commons or Flickr, or from a different article. Photos you
        picked or approved are never replaced. It works the same way: new places
        first, and Re-check Wikipedia for the ones checked before with no
        own-article photo.
      </ThemedText>
      {!loading && rows.length && !wikiChecks ? (
        <ThemedText type="small">
          Run wiki-photo-checks.sql in Supabase to split Use Wikipedia photos
          the same way. Until then it goes through every place it could improve.
        </ThemedText>
      ) : null}
      {run ? (
        <View style={{ gap: 4 }}>
          <View
            style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}
          >
            <View
              style={[
                styles.fill,
                {
                  width: `${run.total ? Math.round((run.done / run.total) * 100) : 100}%`,
                },
              ]}
            />
          </View>
          <ThemedText type="small">
            {run.running ? "Looking… " : "Done. "}
            {
              {
                new: "New places: ",
                recheck: "Re-check: ",
                upgrade: "Wikipedia photos: ",
                "upgrade-recheck": "Re-check Wikipedia: ",
              }[run.mode]
            }
            {run.done} of {run.total} checked · {run.found}{" "}
            {run.found === 1 ? "photo" : "photos"} saved · {run.failed.length}{" "}
            not found
            {run.rejected
              ? ` (${run.rejected} turned down by the database)`
              : ""}
          </ThemedText>
          {run.openverseAt != null ? (
            <ThemedText type="small">
              Openverse&apos;s daily limit was reached after {run.openverseAt}{" "}
              places. From there only Wikipedia and Commons were asked: places
              they found a photo for are done, the rest stay{" "}
              {run.mode === "new" ? "new" : "where they were"} so Flickr can be
              tried tomorrow.
            </ThemedText>
          ) : null}
          {run.partial ? (
            <ThemedText type="small" themeColor="textSecondary">
              {run.partial} not fully looked up (a site didn&apos;t answer or
              Openverse&apos;s daily limit was reached), so they stay{" "}
              {run.mode === "new" || run.mode === "upgrade"
                ? "new"
                : "where they were"}{" "}
              for next time.
            </ThemedText>
          ) : null}
          {run.lastRejected && !run.running ? (
            <ThemedText type="small">
              Last one turned down: {run.lastRejected}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
      <ErrorText message={run?.error ?? null} />
      <View
        style={{ flexDirection: "row", gap: Spacing.two, flexWrap: "wrap" }}
      >
        {run?.running ? (
          <Button
            label="Stop"
            variant="secondary"
            onPress={() => (stop.current = true)}
          />
        ) : (
          <>
            <Button
              label={
                fresh.length
                  ? `Find photos for ${fresh.length} new places`
                  : missing.length
                    ? "No new places to look up"
                    : "All places have photos"
              }
              onPress={() => start("new")}
              disabled={!fresh.length || !ready}
            />
            {recheck.length ? (
              <Button
                label={`Re-check ${recheck.length} places with no photo`}
                variant="secondary"
                onPress={() => start("recheck")}
                disabled={!ready}
              />
            ) : null}
            {upgradeFresh.length ? (
              <Button
                label={`Use Wikipedia photos for ${upgradeFresh.length} ${wikiChecks ? "new " : ""}places`}
                variant="secondary"
                onPress={() => start("upgrade")}
                disabled={!ready}
              />
            ) : null}
            {upgradeRecheck.length ? (
              <Button
                label={`Re-check Wikipedia for ${upgradeRecheck.length} places`}
                variant="secondary"
                onPress={() => start("upgrade-recheck")}
                disabled={!ready}
              />
            ) : null}
          </>
        )}
      </View>
      {run?.saved.length ? (
        <View style={{ gap: Spacing.two }}>
          <ThemedText type="small" themeColor="textSecondary">
            Saved this run{run.saved.length > 60 ? " (last 60)" : ""}. Tap one
            that looks wrong to change it:
          </ThemedText>
          <View style={styles.grid}>
            {run.saved.slice(-60).map((p) => (
              <Link
                key={p.key}
                href={placeHref({
                  cityKey: p.key.split("/")[0],
                  key: p.key.split("/").slice(1).join("/"),
                })}
                style={styles.found}
              >
                <View style={{ gap: 4 }}>
                  <Photo id={p.key} url={p.url} icon="📷" height={110} />
                  {p.was ? (
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 6,
                        alignItems: "center",
                      }}
                    >
                      <View style={{ width: 48, opacity: 0.7 }}>
                        <Photo
                          id={`${p.key}#was`}
                          url={p.was}
                          icon="📷"
                          height={32}
                        />
                      </View>
                      <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        style={{ fontSize: 12 }}
                      >
                        was this
                      </ThemedText>
                    </View>
                  ) : null}
                  <ThemedText type="small" numberOfLines={1}>
                    {p.title}
                  </ThemedText>
                  <ThemedText
                    type="small"
                    themeColor="textSecondary"
                    numberOfLines={1}
                    style={{ fontSize: 12 }}
                  >
                    {[p.location, p.credit].filter(Boolean).join(" · ")}
                  </ThemedText>
                </View>
              </Link>
            ))}
          </View>
        </View>
      ) : null}
      {stillMissing.length > 0 && !run?.running ? (
        <View style={{ gap: Spacing.two }}>
          <Button
            label={
              listOpen
                ? "Hide the list"
                : `See places ${run ? "still " : ""}without a photo`
            }
            variant="tertiary"
            onPress={() => setListOpen(!listOpen)}
          />
          {listOpen ? (
            <ThemedText type="small" themeColor="textSecondary">
              {run ? "Still without a photo" : "Without a photo"}
              {missing.length > stillMissing.length
                ? ` (first ${stillMissing.length})`
                : ""}
              :
            </ThemedText>
          ) : null}
          {listOpen ? (
            <View style={styles.grid}>
              {stillMissing.map(({ key, place }) => (
                <Link
                  key={key}
                  href={placeHref({
                    cityKey: key.split("/")[0],
                    key: key.split("/").slice(1).join("/"),
                  })}
                  style={styles.item}
                >
                  <View style={styles.itemInner}>
                    <View style={styles.thumb}>
                      <Photo id={key} url={undefined} icon="📷" height={40} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <ThemedText type="small" numberOfLines={1}>
                        {place.title}
                      </ThemedText>
                      <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        numberOfLines={1}
                        style={{ fontSize: 12 }}
                      >
                        {[
                          place.location,
                          checks?.[key]
                            ? `looked up ${checks[key].count > 1 ? `${checks[key].count}× · last ` : ""}${shortDate(checks[key].at)}`
                            : checks
                              ? "new"
                              : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </ThemedText>
                    </View>
                  </View>
                </Link>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  bar: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: "#0E9F8B" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.two },
  item: { flexBasis: 240, flexGrow: 1 },
  itemInner: { flexDirection: "row", gap: Spacing.two, alignItems: "center" },
  thumb: { width: 40 },
  found: { flexBasis: 180, flexGrow: 0, width: 180 },
});
