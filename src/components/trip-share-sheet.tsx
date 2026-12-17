import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { Image } from '@/components/image';
import { Accent, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { usePopupEdge } from '@/hooks/use-popup-edge';
import { lookCards } from '@/lib/card-looks';
import { CARD_STYLE_LIST, CARD_STYLES, saveCardStyle, savedCardStyle, type CardStyle, type CardStyleId } from '@/lib/card-styles';
import { leadOf, pollName } from '@/lib/options';
import { localToday } from '@/lib/ai-trip';
import { buildReelScene, drawReelFrame, REEL_MAX, type ReelScene } from '@/lib/reel-video';
import { buildRouteScene, canRecordVideo, drawRouteFrame, recordCanvasVideo, recordRouteVideo, recordsMp4, routeStill, VIDEO_SECONDS, type RouteScene } from '@/lib/route-video';
import { canNativeShare, copyText, siteUrl } from '@/lib/share';
import { canMakeShareImage, makeShareImage, saveOrShareFiles, svgToPng } from '@/lib/share-image';
import { makeSharePoll, pickLabel, pickUrl, sharePollInput } from '@/lib/share-polls';
import { tripEnded, tripReel, type ReelSlide } from '@/lib/trip-recap';
import {
  countdownCard,
  coverSlide,
  daysToGo,
  goingCard,
  loadPhotos,
  momentsSlide,
  placeTrip,
  POST,
  pollCard,
  statsSlide,
  staysSlide,
  STORY,
  tripShareData,
  whereLabel,
  type TripShareData,
} from '@/lib/trip-share';
import type { ItineraryItem, Trip, User } from '@/lib/types';

import { LineIcon } from './line-icon';
import { ThemedText } from './themed-text';
import { Button, Chip, ErrorText, Segmented } from './ui';

/**
 * Share a trip on social: a 10-second route video (Reels, TikTok), a photo reel video (the plans' photos one
 * after another: a countdown before the trip, the recap after), a five-picture Instagram carousel, and
 * Story cards (the trip, "We're going!", a countdown, "Help us pick"). Everything is drawn on this device
 * from what the trip page already shows and nothing is stored; the only thing saved is a poll's options
 * when someone shares it for friends to vote on (share-polls.sql).
 */

export type ShareMode = 'video' | 'reel' | 'post' | 'story';
export type StoryKind = 'trip' | 'going' | 'countdown' | 'poll';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'trip';

export function TripShareSheet({
  trip,
  items,
  photoOf,
  people,
  polls,
  onTrip,
  signedIn,
  initial = 'video',
  initialStory = 'trip',
  initialPoll,
  onPollShared,
  onClose,
}: {
  trip: Trip;
  items: ItineraryItem[];
  photoOf: (item: ItineraryItem) => string | null | undefined;
  /** Everyone on the trip (faces on "We're going"). */
  people: User[];
  /** Open polls on the trip (option sets nobody has picked from). */
  polls: ItineraryItem[][];
  onTrip: boolean;
  signedIn: boolean;
  initial?: ShareMode;
  initialStory?: StoryKind;
  /** The option set to open on (its details.choice). */
  initialPoll?: string;
  /** A poll was shared: the trip page reloads friends' votes. */
  onPollShared?: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const edge = usePopupEdge();
  const canDraw = canMakeShareImage();
  const data = useMemo(() => tripShareData(trip, items, photoOf, people), [trip, items, photoOf, people]);
  const left = daysToGo(data);
  const today = localToday();
  const ended = tripEnded(trip, today);
  const reel = useMemo(() => tripReel(trip, items, photoOf, today), [trip, items, photoOf, today]);
  const storyKinds: { value: StoryKind; label: string }[] = [
    { value: 'trip', label: 'Our trip' },
    ...(onTrip && left !== null ? [{ value: 'going' as StoryKind, label: "We're going!" }] : []),
    ...(onTrip && left !== null ? [{ value: 'countdown' as StoryKind, label: 'Countdown' }] : []),
    ...(onTrip && signedIn && polls.length ? [{ value: 'poll' as StoryKind, label: 'Help us pick' }] : []),
  ];
  const [mode, setMode] = useState<ShareMode>(initial);
  const [story, setStory] = useState<StoryKind>(storyKinds.some((k) => k.value === initialStory) ? initialStory : 'trip');
  const [pollChoice, setPollChoice] = useState<string | undefined>(initialPoll ?? polls[0]?.[0]?.details.choice);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [styleId, setStyleId] = useState<CardStyleId>(savedCardStyle);
  const looksRow = useRef<ScrollViewInstance>(null);
  const look = CARD_STYLES[styleId];

  // Photos as data: URLs, loaded once for every card.
  const [photos, setPhotos] = useState<Map<string, string> | null>(null);
  const pollSets = polls.map((s) => ({ choice: s[0]?.details.choice ?? '', set: s }));
  useEffect(() => {
    if (!canDraw) return;
    let live = true;
    const urls = [
      data.cover,
      ...data.moments.map((m) => m.photo),
      ...data.stays.map((s) => s.photo),
      ...data.faces.map((f) => f.photo),
      ...pollSets.flatMap((p) => p.set.map((i) => photoOf(i))),
    ];
    loadPhotos(urls).then((m) => live && setPhotos(m));
    return () => {
      live = false;
    };
    // Loaded once per open sheet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canDraw]);

  const where = whereLabel(data, trip.destination);
  const file = slug(trip.title);
  const link = data.open ? siteUrl(`/trips/${trip.id}`) : null;

  const finish = (how: 'shared' | 'saved' | 'cancelled', what: string) => {
    if (how !== 'cancelled') setDone(how === 'shared' ? 'Shared ✓' : `Saved ✓ Check your downloads for the ${what}.`);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.background }, edge]} onPress={(e) => e.stopPropagation()}>
          <ScrollView contentContainerStyle={{ gap: Spacing.three }}>
            <View style={styles.head}>
              <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }}>
                Share on social
              </ThemedText>
              <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
                <LineIcon name="x" color={theme.textSecondary} size={18} />
              </Pressable>
            </View>

            {!canDraw ? (
              <ThemedText type="small" themeColor="textSecondary">
                Making pictures and videos works on the website for now. Open getmethere.travel in your browser to make them.
              </ThemedText>
            ) : (
              <>
                <Segmented
                  options={[
                    { value: 'video' as ShareMode, label: 'Route video' },
                    ...(reel.length >= 2 ? [{ value: 'reel' as ShareMode, label: 'Photo reel' }] : []),
                    { value: 'post' as ShareMode, label: 'Carousel' },
                    { value: 'story' as ShareMode, label: 'Story' },
                  ]}
                  value={mode}
                  onChange={(m) => {
                    setMode(m);
                    setDone(null);
                    setError(null);
                  }}
                  accessibilityLabel="What to make"
                />
                <View style={{ gap: Spacing.one }}>
                  <ScrollView
                    ref={looksRow}
                    horizontal
                    showsHorizontalScrollIndicator={Platform.OS === 'web'}
                    contentContainerStyle={styles.looks}
                    style={{ flexGrow: 0 }}
                    // The remembered look may be far along the row: bring it into view when the sheet opens.
                    onLayout={() => looksRow.current?.scrollTo({ x: Math.max(0, CARD_STYLE_LIST.findIndex((st) => st.id === styleId) - 1) * (LOOK_TILE + Spacing.two), animated: false })}
                  >
                    {CARD_STYLE_LIST.map((st) => (
                      <LookTile
                        key={st.id}
                        look={st}
                        selected={styleId === st.id}
                        onPress={() => {
                          setStyleId(st.id);
                          saveCardStyle(st.id);
                          setDone(null);
                          setError(null);
                        }}
                      />
                    ))}
                  </ScrollView>
                  <ThemedText type="small" themeColor="textSecondary">
                    {look.hint}
                  </ThemedText>
                </View>
                {mode === 'video' ? <VideoMaker key={styleId} data={data} look={look} file={file} onDone={finish} onError={setError} /> : null}
                {mode === 'reel' ? (
                  <ReelMaker key={styleId} slides={reel} data={data} left={ended ? null : left} look={look} file={file} onDone={finish} onError={setError} />
                ) : null}
                {mode === 'post' ? <CarouselMaker data={data} look={look} photos={photos} file={file} onDone={finish} onError={setError} /> : null}
                {mode === 'story' ? (
                  <>
                    {storyKinds.length > 1 ? (
                      <View style={styles.chips}>
                        {storyKinds.map((k) => (
                          <Chip
                            key={k.value}
                            label={k.label}
                            selected={story === k.value}
                            onPress={() => {
                              setStory(k.value);
                              setDone(null);
                              setError(null);
                            }}
                          />
                        ))}
                      </View>
                    ) : null}
                    {story === 'poll' && pollSets.length > 1 ? (
                      <View style={styles.chips}>
                        {pollSets.map((p) => (
                          <Chip key={p.choice} label={pollName(p.set)} selected={pollChoice === p.choice} onPress={() => setPollChoice(p.choice)} />
                        ))}
                      </View>
                    ) : null}
                    <StoryMaker
                      kind={story}
                      data={data}
                      look={look}
                      where={where}
                      left={left}
                      photos={photos}
                      trip={trip}
                      poll={pollSets.find((p) => p.choice === pollChoice)?.set ?? pollSets[0]?.set}
                      photoOf={photoOf}
                      file={file}
                      onDone={finish}
                      onError={setError}
                      onPollShared={onPollShared}
                    />
                  </>
                ) : null}
                <ErrorText message={error} />
                {done ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {done}
                  </ThemedText>
                ) : null}
              </>
            )}

            {link ? (
              <View style={[styles.linkBox, { borderColor: theme.backgroundSelected }]}>
                <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
                  {link.replace(/^https?:\/\//, '')}
                </ThemedText>
                <Pressable
                  onPress={async () => {
                    if (await copyText(link)) {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }
                  }}
                  hitSlop={8}
                  accessibilityRole="button">
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    {copied ? 'Copied ✓' : 'Copy link'}
                  </ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                This trip is private, so its link only opens for people on it. The pictures are yours to post; they say getmethere.travel, not the trip link.
              </ThemedText>
            )}
            {link ? (
              <ThemedText type="small" themeColor="textSecondary">
                Put the link in your bio or story so friends can see every day and copy the trip.
              </ThemedText>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type Done = (how: 'shared' | 'saved' | 'cancelled', what: string) => void;

/** A canvas on the page (web): a video (route or photo reel) plays here in a loop before it's recorded. */
function LiveCanvas({
  size,
  seconds,
  draw,
  height,
}: {
  size: { width: number; height: number } | null;
  seconds: number;
  draw: ((ctx: CanvasRenderingContext2D, t: number) => void) | null;
  height: number;
}) {
  const host = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    const el = host.current as unknown as HTMLElement | null;
    if (!el || !size || !draw || Platform.OS !== 'web') return;
    const c = document.createElement('canvas');
    c.width = size.width;
    c.height = size.height;
    c.style.width = '100%';
    c.style.height = '100%';
    c.style.display = 'block';
    el.appendChild(c);
    const ctx = c.getContext('2d')!;
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      // Loop with a short pause on the end card.
      const t = ((performance.now() - t0) / 1000) % (seconds + 1.2);
      draw(ctx, Math.min(t, seconds));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      c.remove();
    };
  }, [size, seconds, draw]);
  return (
    <View ref={host} style={[styles.preview, { height, aspectRatio: 9 / 16 }]}>
      {draw ? null : <ActivityIndicator color={Accent} />}
    </View>
  );
}

const LOOK_TILE = 96;

/** One look in the picker: a tiny card in the look's own paper, ink, accent and font, its name under it. */
function LookTile({ look, selected, onPress }: { look: CardStyle; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${look.label} look`} style={styles.lookTile}>
      <View style={[styles.lookRing, { borderColor: selected ? theme.text : 'transparent' }]}>
        <View style={[styles.lookCard, { backgroundColor: look.bg, borderRadius: 4 + look.round * 6 }]}>
          <View style={{ height: 14, backgroundColor: look.accent }} />
          <ThemedText
            numberOfLines={1}
            style={{ fontFamily: look.font, fontWeight: String(look.titleWeight) as '400', color: look.ink, fontSize: 20, lineHeight: 24, paddingHorizontal: 6, marginTop: 8 }}
          >
            {look.upper ? 'AA' : 'Aa'}
          </ThemedText>
          <View style={{ height: 4, width: 26, marginLeft: 6, marginTop: 6, backgroundColor: look.sub, opacity: 0.6, borderRadius: 2 }} />
        </View>
      </View>
      <ThemedText type="small" numberOfLines={1} style={{ fontWeight: selected ? '700' : '400', textAlign: 'center' }} themeColor={selected ? 'text' : 'textSecondary'}>
        {look.label}
      </ThemedText>
    </Pressable>
  );
}

function VideoMaker({ data, look, file, onDone, onError }: { data: TripShareData; look: CardStyle; file: string; onDone: Done; onError: (m: string | null) => void }) {
  const { height: winH } = useWindowDimensions();
  const previewHeight = () => Math.min(460, Math.round(winH * 0.42));
  const [scene, setScene] = useState<RouteScene | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [video, setVideo] = useState<{ blob: Blob; ext: string } | null>(null);
  const canRecord = canRecordVideo();
  const routeDraw = useMemo(() => (scene ? (ctx: CanvasRenderingContext2D, t: number) => drawRouteFrame(ctx, scene, t) : null), [scene]);
  useEffect(() => {
    let live = true;
    buildRouteScene(data, STORY, look)
      .then((s) => live && setScene(s))
      .catch((e: Error) => live && onError(e.message));
    return () => {
      live = false;
    };
    // Built once per open tab and style (the parent remounts this on a new style).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const make = async () => {
    if (!scene) return;
    onError(null);
    setProgress(0);
    try {
      setVideo(await recordRouteVideo(scene, setProgress));
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };
  const save = async () => {
    if (!video) return;
    onDone(await saveOrShareFiles([{ blob: video.blob, name: `${file}-route-${look.id}.${video.ext}` }], data.title), 'video');
  };
  return (
    <>
      <LiveCanvas size={scene?.size ?? null} seconds={VIDEO_SECONDS} draw={routeDraw} height={previewHeight()} />
      {!canRecord ? (
        <ThemedText type="small" themeColor="textSecondary">
          This browser can’t record video. Open the trip in Chrome or Safari to make it.
        </ThemedText>
      ) : video ? (
        <View style={styles.buttons}>
          <Button label={canNativeShare() ? 'Save or share video' : 'Save video'} onPress={save} />
          <Button label="Make it again" variant="secondary" onPress={make} />
        </View>
      ) : (
        <View style={styles.buttons}>
          <Button
            label={progress !== null ? `Recording… ${Math.ceil(VIDEO_SECONDS * (1 - progress))}s` : 'Make the video'}
            onPress={make}
            disabled={!scene || progress !== null}
          />
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        A 10-second vertical video of your route for Reels, TikTok and Stories.
        {canRecord && !recordsMp4() ? ' This browser saves it as WebM; Safari or Chrome make an MP4 that Instagram takes directly.' : ''}
      </ThemedText>
    </>
  );
}

/** The photo reel as a video: a countdown before the trip, the recap after (lib/reel-video.ts). */
function ReelMaker({
  slides,
  data,
  left,
  look,
  file,
  onDone,
  onError,
}: {
  slides: ReelSlide[];
  data: TripShareData;
  /** Days until the trip (null once it's over or undated). */
  left: number | null;
  look: CardStyle;
  file: string;
  onDone: Done;
  onError: (m: string | null) => void;
}) {
  const { height: winH } = useWindowDimensions();
  const [scene, setScene] = useState<ReelScene | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [video, setVideo] = useState<{ blob: Blob; ext: string } | null>(null);
  const canRecord = canRecordVideo();
  const upcoming = left !== null && left >= 0;
  useEffect(() => {
    let live = true;
    const kicker = upcoming ? (left === 0 ? 'Today!' : left === 1 ? 'Tomorrow!' : `${left} days to go`) : data.start ? 'Trip recap' : 'Dream trip';
    const endLine = upcoming
      ? left! <= 1
        ? 'Here we go!'
        : `See you in ${left} days`
      : data.start
        ? 'What a trip.'
        : 'One day soon.';
    buildReelScene(slides, { title: data.title, kicker, when: data.when, endLine }, STORY, look, data)
      .then((s) => live && setScene(s))
      .catch((e: Error) => live && onError(e.message));
    return () => {
      live = false;
    };
    // Built once per open tab and style (the parent remounts this on a new style).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const draw = useMemo(() => (scene ? (ctx: CanvasRenderingContext2D, t: number) => drawReelFrame(ctx, scene, t) : null), [scene]);
  const seconds = scene?.seconds ?? 0;
  const make = async () => {
    if (!scene) return;
    onError(null);
    setProgress(0);
    try {
      setVideo(await recordCanvasVideo(scene.size, scene.seconds, (ctx, t) => drawReelFrame(ctx, scene, t), setProgress));
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };
  const save = async () => {
    if (!video) return;
    onDone(await saveOrShareFiles([{ blob: video.blob, name: `${file}-reel-${look.id}.${video.ext}` }], data.title), 'video');
  };
  return (
    <>
      <LiveCanvas size={scene?.size ?? null} seconds={seconds} draw={draw} height={Math.min(460, Math.round(winH * 0.42))} />
      {!canRecord ? (
        <ThemedText type="small" themeColor="textSecondary">
          This browser can’t record video. Open the trip in Chrome or Safari to make it.
        </ThemedText>
      ) : video ? (
        <View style={styles.buttons}>
          <Button label={canNativeShare() ? 'Save or share video' : 'Save video'} onPress={save} />
          <Button label="Make it again" variant="secondary" onPress={make} />
        </View>
      ) : (
        <View style={styles.buttons}>
          <Button
            label={progress !== null ? `Recording… ${Math.ceil(seconds * (1 - progress))}s` : 'Make the video'}
            onPress={make}
            disabled={!scene || progress !== null}
          />
        </View>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {upcoming ? 'A countdown reel of what’s ahead, made from the photos on your plans' : 'Your trip’s photo reel'}, about {Math.round(seconds) || 20} seconds
        for Reels, TikTok and Stories.{slides.length > REEL_MAX + 1 ? ` It uses the first ${REEL_MAX} photos.` : ''}
        {canRecord && !recordsMp4() ? ' This browser saves it as WebM; Safari or Chrome make an MP4 that Instagram takes directly.' : ''}
      </ThemedText>
    </>
  );
}

function CarouselMaker({
  data,
  look,
  photos,
  file,
  onDone,
  onError,
}: {
  data: TripShareData;
  look: CardStyle;
  photos: Map<string, string> | null;
  file: string;
  onDone: Done;
  onError: (m: string | null) => void;
}) {
  const [slides, setSlides] = useState<{ name: string; blob: Blob; url: string }[] | null>(null);
  const slideW = Math.min(240, Math.round(useWindowDimensions().width * 0.6));
  useEffect(() => {
    if (!photos) return;
    let live = true;
    (async () => {
      // Every look but Classic has its own layouts (lib/card-looks.ts, lib/looks/); Classic is drawn by trip-share.ts.
      // Minimal draws a real map, so it needs the stops' places first.
      const shown = look.plainMap ? await placeTrip(data) : data;
      const own = lookCards(look);
      const png = (svg: string) => svgToPng(svg, POST.width, POST.height);
      const cover = (n: number) => png(own ? own.cover(shown, photos, n) : coverSlide(data, photos, n, look));
      const moments = (i: number, n: number) => png(own ? own.moments(shown, photos, i, n) : momentsSlide(data, photos, i, n, look));
      const stays = (i: number, n: number) => png(own ? own.stays(shown, photos, i, n) : staysSlide(data, photos, i, n, look));
      const numbers = (i: number, n: number) => png(own ? own.stats(shown, photos, i, n) : statsSlide(data, photos, i, n, look));
      const list: { name: string; make: () => Promise<Blob> }[] = [{ name: 'cover', make: () => cover(0) }];
      list.push({ name: 'route', make: async () => routeStill(await buildRouteScene(data, POST, look)) });
      if (data.moments.length) list.push({ name: 'moments', make: () => moments(2, 5) });
      if (data.stays.length) list.push({ name: 'stays', make: () => stays(3, 5) });
      list.push({ name: 'numbers', make: () => numbers(4, 5) });
      // Slide dots need the real count, so redraw with it.
      const n = list.length;
      list[0].make = () => cover(n);
      const at = (name: string) => list.findIndex((s) => s.name === name);
      if (at('moments') > 0) list[at('moments')].make = () => moments(at('moments'), n);
      if (at('stays') > 0) list[at('stays')].make = () => stays(at('stays'), n);
      list[at('numbers')].make = () => numbers(at('numbers'), n);
      const made = await Promise.all(list.map(async (s, i) => ({ name: `${file}-${i + 1}-${s.name}-${look.id}.png`, blob: await s.make() })));
      if (live) setSlides(made.map((m) => ({ ...m, url: URL.createObjectURL(m.blob) })));
    })().catch((e: Error) => live && onError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, look]);
  useEffect(() => () => slides?.forEach((s) => URL.revokeObjectURL(s.url)), [slides]);
  return (
    <>
      <ScrollView horizontal contentContainerStyle={{ gap: Spacing.two }} style={{ flexGrow: 0 }}>
        {slides
          ? slides.map((s, i) => (
              <View key={s.name} style={[styles.slide, { width: slideW, aspectRatio: 4 / 5 }]}>
                <Image source={{ uri: s.url }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Slide ${i + 1}`} />
              </View>
            ))
          : [0, 1, 2].map((k) => (
              <View key={k} style={[styles.slide, styles.preview, { width: slideW, aspectRatio: 4 / 5 }]}>
                {k === 0 ? <ActivityIndicator color={Accent} /> : null}
              </View>
            ))}
      </ScrollView>
      <View style={styles.buttons}>
        <Button
          label={canNativeShare() ? `Save or share all ${slides?.length ?? 5}` : `Save all ${slides?.length ?? 5} pictures`}
          disabled={!slides}
          onPress={async () => slides && onDone(await saveOrShareFiles(slides.map((s) => ({ blob: s.blob, name: s.name })), data.title), 'pictures')}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        An Instagram carousel: cover, route, best moments, where you stayed and the numbers. On a phone, pick Instagram and they go in as one post.
      </ThemedText>
    </>
  );
}

function StoryMaker({
  kind,
  data,
  look,
  where,
  left,
  photos,
  trip,
  poll,
  photoOf,
  file,
  onDone,
  onError,
  onPollShared,
}: {
  kind: StoryKind;
  data: TripShareData;
  look: CardStyle;
  where: string;
  left: number | null;
  photos: Map<string, string> | null;
  trip: Trip;
  poll?: ItineraryItem[];
  photoOf: (item: ItineraryItem) => string | null | undefined;
  file: string;
  onDone: Done;
  onError: (m: string | null) => void;
  onPollShared?: () => void;
}) {
  const theme = useTheme();
  const [card, setCard] = useState<{ key: string; blob: Blob; url: string } | null>(null);
  const [pollId, setPollId] = useState<{ choice: string; id: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const choice = poll?.[0]?.details.choice ?? '';
  const key = `${kind}|${choice}|${look.id}`;

  useEffect(() => {
    if (!photos) return;
    let live = true;
    (async () => {
      let blob: Blob;
      const shown = look.plainMap ? await placeTrip(data) : data;
      const own = lookCards(look);
      const png = (svg: string) => svgToPng(svg, STORY.width, STORY.height);
      if (kind === 'going') blob = await png(own ? own.going(shown, where, photos) : goingCard(data, where, photos, look));
      else if (kind === 'countdown') blob = await png(own ? own.countdown(shown, where, left ?? 0, photos) : countdownCard(data, where, left ?? 0, photos, look));
      else if (kind === 'poll' && poll) {
        // The poll needs its link before the card can say where to vote.
        const input = sharePollInput(poll, photoOf);
        const id = pollId?.choice === choice ? pollId.id : await makeSharePoll(trip.id, choice, input.question, input.options);
        if (!live) return;
        if (pollId?.choice !== choice) {
          setPollId({ choice, id });
          onPollShared?.();
        }
        const opts = input.options.map((o) => ({ title: o.title, sub: o.sub, photo: o.photo }));
        blob = await png(own ? own.poll(pollName(poll), opts, pickLabel(id), photos) : pollCard(pollName(poll), opts, pickLabel(id), photos, look));
      } else if (own) {
        blob = await png(own.trip(shown, photos, left !== null));
      } else {
        blob = await makeShareImage(
          {
            kicker: left !== null ? 'Our next trip' : 'Our trip',
            title: data.title,
            subtitle: [data.when, data.cities.join(' · ')].filter(Boolean).join('  ·  '),
            stats: data.stats.slice(0, 6),
            photos: [data.cover, ...data.moments.map((m) => m.photo)].filter((u): u is string => !!u).slice(0, 4),
            map: { visited: data.countries, pins: [] },
            footer: data.link.replace('…', ''),
          },
          'story',
          look,
        );
      }
      if (live) setCard((old) => (old && URL.revokeObjectURL(old.url), { key, blob, url: URL.createObjectURL(blob) }));
    })().catch((e: Error) => live && onError(e.message));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, photos]);

  const ready = card?.key === key ? card : null;
  const previewH = Math.min(460, Math.round(useWindowDimensions().height * 0.42));
  const voteLink = kind === 'poll' && pollId?.choice === choice ? pickUrl(pollId.id) : null;
  const lead = poll ? leadOf(poll) : null;
  return (
    <>
      <View style={[styles.preview, { height: previewH, aspectRatio: 9 / 16 }]}>
        {ready ? <Image source={{ uri: ready.url }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel="The story card" /> : <ActivityIndicator color={Accent} />}
      </View>
      <View style={styles.buttons}>
        <Button
          label={canNativeShare() ? 'Save or share' : 'Save picture'}
          disabled={!ready}
          onPress={async () => ready && onDone(await saveOrShareFiles([{ blob: ready.blob, name: `${file}-${kind}-${look.id}.png` }], data.title), 'picture')}
        />
      </View>
      {voteLink ? (
        <>
          <View style={[styles.linkBox, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="small" numberOfLines={1} style={{ flex: 1 }}>
              {voteLink.replace(/^https?:\/\//, '')}
            </ThemedText>
            <Pressable
              onPress={async () => {
                if (await copyText(voteLink)) {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }
              }}
              hitSlop={8}
              accessibilityRole="button">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                {copied ? 'Copied ✓' : 'Copy vote link'}
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Add the vote link as a link sticker on your story. Friends see only this question and the options, not the rest of the trip. Their votes show up on the
            poll here{lead ? ` beside “${lead.details.placeName ?? lead.title}”` : ''}.
          </ThemedText>
        </>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {kind === 'countdown'
            ? 'Post it as a story. Instagram’s own countdown sticker goes nicely on top.'
            : kind === 'going'
              ? 'Tell everyone. Post it as a story, or send it to the group chat.'
              : 'A story-size picture of the trip with its numbers.'}
        </ThemedText>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: Spacing.three },
  sheet: { width: '100%', maxWidth: 520, maxHeight: '94%', borderRadius: 20, padding: Spacing.four },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  preview: { maxWidth: '100%', alignSelf: 'center', borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f1a1d' },
  slide: { borderRadius: 12, overflow: 'hidden' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  looks: { gap: Spacing.two, paddingVertical: 2 },
  lookTile: { width: LOOK_TILE, alignItems: 'center', gap: 4 },
  lookRing: { borderWidth: 2, borderRadius: 12, padding: 3 },
  lookCard: { width: 66, height: 82, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(127,127,127,0.35)' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'center' },
  linkBox: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderWidth: 1, borderRadius: 12, paddingVertical: Spacing.two, paddingHorizontal: Spacing.three },
});
