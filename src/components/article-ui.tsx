import { Link, usePathname, type Href } from 'expo-router';
import { createContext, Fragment, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { Accent, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { autoLink, type LinkClaims } from '@/lib/auto-links';

import { Contents } from './guide-contents';
import { JumpMenu } from './jump-menu';
import { LineIcon, type LineIconName } from './line-icon';
import { heading, HeadingLevel, ThemedText } from './themed-text';
import { Grid } from './ui';

/**
 * The pieces of a written guide page that isn't about a city: the rewards how-tos and program guides.
 * Same reading layout as the city guides (guide-ui.tsx): a ~720px text column, and on wide screens a
 * right-hand column with At a glance and a sticky "In this guide". Plus the visual blocks that keep a
 * guide from being a wall of text: callouts, numbered steps, icon cards, small tables, good/poor lists,
 * checklists and links into our own tools.
 */

export type ArticleSection = { id: string; heading: string; body: ReactNode };
export type GlanceFact = { icon: LineIconName; label: string; value: ReactNode };

export const sectionId = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The reading layout: intro, sections and an end, with the facts and contents beside them on wide screens. */
/** `rail`: extra boxes for the side column on wide screens (after the sections elsewhere). */
/** Inside an article, Rich links the first mention of airlines, airports and programs we have pages for. */
const AutoLinks = createContext<{ claims: LinkClaims; self: string } | null>(null);

/** Turns on automatic links (lib/auto-links.ts) for the Rich text inside it. ArticleColumns does this. */
export function AutoLinkScope({ children }: { children: ReactNode }) {
  const self = usePathname();
  const value = useMemo(() => ({ claims: new Map() as LinkClaims, self }), [self]);
  return <AutoLinks.Provider value={value}>{children}</AutoLinks.Provider>;
}

export function ArticleColumns(props: { intro?: ReactNode; glance?: GlanceFact[]; sections: ArticleSection[]; end?: ReactNode; rail?: ReactNode }) {
  return (
    <AutoLinkScope>
      <Columns {...props} />
    </AutoLinkScope>
  );
}

function Columns({ intro, glance, sections, end, rail }: { intro?: ReactNode; glance?: GlanceFact[]; sections: ArticleSection[]; end?: ReactNode; rail?: ReactNode }) {
  const wide = useWindowDimensions().width >= 1000;
  const box = glance?.length ? <GlanceBox facts={glance} twoUp={!wide} /> : null;
  const contents = sections.filter((s) => s.heading);
  const body = sections.map((s) => (
    <View key={s.id} nativeID={s.id} style={styles.section} {...(s.heading ? ({ dataSet: { jump: s.heading } } as object) : null)}>
      {s.heading ? (
        <ThemedText type="subtitle" style={styles.heading} {...heading(2)}>
          {s.heading}
        </ThemedText>
      ) : null}
      <HeadingLevel level={s.heading ? 3 : 2}>{s.body}</HeadingLevel>
    </View>
  ));
  if (wide) {
    return (
      <View style={styles.columns}>
        <View style={[styles.measure, styles.main]}>
          {intro}
          {body}
          {end}
        </View>
        <View style={styles.rail}>
          {box}
          {rail}
          {contents.length > 2 ? (
            <View style={Platform.OS === 'web' ? (styles.sticky as object) : null}>
              <Contents sections={contents} vertical />
            </View>
          ) : null}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.main}>
      <JumpMenu />
      {intro}
      {box}
      {contents.length > 2 ? <Contents sections={contents} /> : null}
      {body}
      {rail}
      {end}
    </View>
  );
}

/** At a glance: an icon and a few words per fact. One a line in the side column, two a line elsewhere. */
export function GlanceBox({ facts, twoUp, title = 'At a glance' }: { facts: GlanceFact[]; twoUp?: boolean; title?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.boxTitle}>
        {title}
      </ThemedText>
      <View style={styles.factGrid}>
        {facts.map((f) => (
          <View key={f.label} style={[styles.fact, twoUp && styles.half]}>
            <LineIcon name={f.icon} color={theme.textSecondary} size={16} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <ThemedText type="small" themeColor="textSecondary" style={styles.factLabel}>
                {f.label}
              </ThemedText>
              {typeof f.value === 'string' ? <ThemedText style={styles.factValue}>{f.value}</ThemedText> : f.value}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Plain text with **bold** and [label](/path) links. */
export function Rich({ text: given, style, small }: { text: string; style?: object; small?: boolean }) {
  const base = small ? styles.smallBody : styles.body;
  const scope = useContext(AutoLinks);
  const text = scope ? autoLink(given, scope.claims, scope.self) : given;
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return (
    <ThemedText style={[base, style]}>
      {parts.map((p, i) => {
        const bold = /^\*\*(.+)\*\*$/.exec(p);
        if (bold) return <ThemedText key={i} style={[base, style, styles.bold]}>{bold[1]}</ThemedText>;
        const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(p);
        if (link)
          return (
            <Link key={i} href={link[2] as Href}>
              <ThemedText style={[base, style, styles.link]}>{link[1]}</ThemedText>
            </Link>
          );
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </ThemedText>
  );
}

const CALLOUT: Record<'tip' | 'warn' | 'note', { icon: LineIconName; light: string; dark: string; edge: string }> = {
  tip: { icon: 'lightbulb', light: '#E2F4F1', dark: 'rgba(14,159,139,0.18)', edge: Accent },
  warn: { icon: 'info', light: '#FDF3E1', dark: 'rgba(245,158,11,0.16)', edge: '#E09A1A' },
  note: { icon: 'info', light: '', dark: '', edge: '' },
};

/** A tip, a warning or a note: an icon, a short bold title and a line or two. */
export function Callout({ kind, title, text, label: own }: { kind: 'tip' | 'warn' | 'note'; title: string; text: string; label?: string }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const c = CALLOUT[kind];
  const bg = kind === 'note' ? theme.backgroundElement : dark ? c.dark : c.light;
  const edge = kind === 'note' ? theme.backgroundSelected : c.edge;
  const label = own ?? (kind === 'tip' ? 'Tip' : kind === 'warn' ? 'Watch out' : 'Good to know');
  return (
    <View style={[styles.callout, { backgroundColor: bg, borderLeftColor: edge }]}>
      <LineIcon name={c.icon} color={kind === 'note' ? theme.textSecondary : c.edge} size={20} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <ThemedText type="smallBold" style={{ fontSize: 15 }}>
          <ThemedText type="smallBold" style={{ fontSize: 15, color: kind === 'note' ? theme.textSecondary : c.edge }}>
            {title ? `${label} · ` : label}
          </ThemedText>
          {title}
        </ThemedText>
        <Rich text={text} small />
      </View>
    </View>
  );
}

/** Numbered steps, each its own small card, joined by a line. */
export function Steps({ items }: { items: { title: string; text: string }[] }) {
  const theme = useTheme();
  return (
    <View>
      {items.map((s, i) => (
        <View key={s.title} style={styles.step}>
          <View style={styles.stepRail}>
            <View style={[styles.stepDot, { backgroundColor: Accent }]}>
              <ThemedText style={styles.stepNum}>{i + 1}</ThemedText>
            </View>
            {i < items.length - 1 ? <View style={[styles.stepLine, { backgroundColor: theme.backgroundSelected }]} /> : null}
          </View>
          <View style={[styles.stepCard, { borderColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold" style={{ fontSize: 16 }} {...heading(3)}>
              {s.title}
            </ThemedText>
            <Rich text={s.text} small />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Two to four cards side by side, each with an icon, a title, an optional tag and a short line. */
export function IconCards({ items }: { items: { icon: LineIconName; title: string; text: string; tag?: string }[] }) {
  const theme = useTheme();
  return (
    <Grid minWidth={200} max={items.length === 4 ? 2 : Math.min(3, items.length)} rowGap={Spacing.three}>
      {items.map((c) => (
        <View key={c.title} style={[styles.iconCard, { backgroundColor: theme.backgroundElement }]}>
          <View style={styles.iconCardHead}>
            <View style={[styles.iconDisc, { backgroundColor: theme.background }]}>
              <LineIcon name={c.icon} color={Accent} size={18} />
            </View>
            {c.tag ? (
              <View style={[styles.tag, { borderColor: theme.backgroundSelected }]}>
                <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12, lineHeight: 16 }}>
                  {c.tag}
                </ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} {...heading(3)}>
            {c.title}
          </ThemedText>
          <Rich text={c.text} small />
        </View>
      ))}
    </Grid>
  );
}

/**
 * A small table. On narrow screens a table of three or more columns turns into one card per row, the
 * first cell as its title, so nothing gets squeezed.
 */
/** `flex`: a width weight per column, when some need more room than others. */
/** Cell text as read: [label](link) → label, no ** marks. */
/** Sizes and amounts never split across lines in a table: "55 × 40 × 23", "23 kg", "18 May". */
const keepTogether = (s: string) =>
  s.replace(/ × /g, '\u00a0×\u00a0').replace(/(\d) (kg|lb|cm|in|L|hours?|days?|min)\b/g, '$1\u00a0$2');
const plainCell = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '');

// A cell's side padding in px, plus a little slack so a word that just fits never wraps.
const CELL_PAD = Spacing.three * 2 + 6;
const FONT = '500 15px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
let measureCtx: { measureText: (t: string) => { width: number } } | null | undefined;
/** Width of `text` in table type: measured by the browser on the web, estimated elsewhere. */
function textPx(text: string): number {
  if (measureCtx === undefined) {
    measureCtx = null;
    if (typeof document !== 'undefined') {
      const ctx = document.createElement('canvas').getContext('2d');
      if (ctx) {
        ctx.font = FONT;
        measureCtx = ctx;
      }
    }
  }
  return measureCtx ? measureCtx.measureText(text).width * 1.02 : text.length * 8.8;
}

/**
 * Column widths in px for a table `width` wide (Mark, 2026-12-18: columns as wide as what's in them, as few line
 * breaks as possible, nothing broken mid-word). Each column starts at its longest word, headings included. Short
 * columns then get room for two lines, then one, when that makes the table no taller; the long-text columns
 * split whatever is left.
 */
export function columnWidths(head: string[], rows: string[][], width: number): number[] {
  const cells = head.map((_, i) => rows.map((r) => textPx(plainCell(r[i] ?? ''))));
  // A short column still needs room for its header's longest word ("Countries" over "41").
  const want = cells.map((c, i) => CELL_PAD + Math.max(0, ...c, ...plainCell(head[i]).split(/[ \t\n]+/).map(textPx)));
  const min = head.map((h, i) =>
    Math.min(want[i], CELL_PAD + Math.max(textPx('$00'), ...[plainCell(h), ...rows.map((r) => plainCell(r[i] ?? ''))].flatMap((c) => c.split(/[ \t\n]+/)).map(textPx))),
  );
  const sum = (xs: number[]) => xs.reduce((x, y) => x + y, 0);
  if (sum(want) <= width) return want.map((w) => w + ((width - sum(want)) * w) / sum(want));
  // Each cell as its words' widths, to wrap the way the browser does.
  const space = textPx(' ');
  const words = head.map((_, i) => rows.map((r) => plainCell(r[i] ?? '').split(/[ \t\n]+/).filter(Boolean).map(textPx)));
  const wrap = (ws: number[], room: number) => {
    let n = 1;
    let at = 0;
    for (const x of ws) {
      if (at > 0 && at + space + x > room) {
        n++;
        at = x;
      } else at += (at > 0 ? space : 0) + x;
    }
    return n;
  };
  const fits = (i: number, k: number) => {
    let lo = min[i];
    let hi = want[i];
    while (hi - lo > 2) {
      const mid = (lo + hi) / 2;
      if (words[i].every((c) => wrap(c, mid - CELL_PAD) <= k)) hi = mid;
      else lo = mid;
    }
    return Math.ceil(hi);
  };
  // Short columns (names, figures) try two lines, then one, smallest first; a change stays only if the table
  // as a whole gets no taller, counting each row at its tallest cell plus a little for every extra line.
  const big = want.indexOf(Math.max(...want));
  const long = want.map((x, i) => i === big || x > width * 0.3);
  const finish = (ws: number[]) => {
    const left = width - sum(ws);
    const grow = ws.map((x, i) => (long[i] ? Math.max(1, want[i] - x) : 0));
    return ws.map((x, i) => x + (left * grow[i]) / sum(grow));
  };
  const cost = (ws: number[]) => {
    if (sum(ws) > width) return Infinity;
    const done = finish(ws);
    return rows.reduce((t, _, r) => {
      const n = words.map((c, i) => wrap(c[r], done[i] - CELL_PAD));
      return t + Math.max(1, ...n) + 0.5 * n.reduce((x, y) => x + y - 1, 0);
    }, 0);
  };
  let ws = [...min];
  let now = cost(ws);
  const order = want.map((_, i) => i).filter((i) => !long[i]).sort((x, y) => want[x] - want[y]);
  for (const k of [2, 1]) {
    for (const i of order) {
      const next = [...ws];
      next[i] = Math.max(ws[i], k === 1 ? want[i] : fits(i, 2));
      const c = cost(next);
      if (c <= now) {
        ws = next;
        now = c;
      }
    }
  }
  return finish(ws);
}

export function InfoTable({ head, rows: given, note, flex: flexProp }: { head: string[]; rows: string[][]; note?: string; flex?: number[] }) {
  const rows = useMemo(() => given.map((r) => r.map(keepTogether)), [given]);
  // Columns are as wide as what's in them (Mark, 2026-12-18): long text gets the room, short figures don't.
  const [width, setWidth] = useState(0);
  const px = useMemo(() => (!flexProp && width ? columnWidths(head, rows, width) : null), [flexProp, width, head, rows]);
  // The last column takes whatever rounding leaves; before the table is measured, columns share evenly.
  const cols: ViewStyle[] = head.map((_, i) =>
    flexProp
      ? { flexGrow: flexProp[i], flexShrink: 1, flexBasis: 0 }
      : px
        ? i === head.length - 1
          ? { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }
          : { flexGrow: 0, flexShrink: 0, flexBasis: px[i], width: px[i] }
        : { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  );
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 600;
  const line = theme.backgroundSelected;
  // Two columns with long values (airport terminals and their airlines) squeeze into a tall thin
  // column on phones, so they stack as cards too: the name, then the text under it at full width.
  // Labels on phone cards are as wide as the longest heading, up to 130 px; the value gets the rest.
  const labelW = Math.min(130, Math.ceil(Math.max(40, ...head.slice(1).map(textPx)) + 4));
  const longPairs = head.length === 2 && rows.some((r) => (r[1] ?? '').length > 60);
  const body =
    // Three short columns (plugs: here vs there) still fit a phone as a table; more, or long cells, stack.
    narrow && (head.length > 3 || longPairs || (head.length === 3 && rows.some((r) => r.some((c) => c.length > 40)))) ? (
      <View style={{ gap: Spacing.two }}>
        {rows.map((r) => (
          <View key={r.join('|')} style={[styles.rowCard, { borderColor: line }]}>
            <Rich text={r[0]} small style={styles.bold} />
            {r.slice(1).map((cell, i) => longPairs ? (
              <Rich key={i} text={cell} small />
            ) : (
              <View key={i} style={styles.rowCardLine}>
                <ThemedText type="small" themeColor="textSecondary" style={{ width: labelW, flexShrink: 0 }}>
                  {head[i + 1]}
                </ThemedText>
                <View style={{ flex: 1 }}>
                  <Rich text={cell} small />
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>
    ) : (
      <View style={[styles.table, { borderColor: line }]} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        {/* A table of label / value rows passes empty headings: no header row then. */}
        {head.some(Boolean) ? (
        <View style={[styles.tr, { backgroundColor: theme.backgroundElement }]}>
          {head.map((h, i) => (
            <ThemedText key={`${i}:${h}`} type="smallBold" themeColor="textSecondary" style={[styles.th, cols[i]]}>
              {h}
            </ThemedText>
          ))}
        </View>
        ) : null}
        {rows.map((r) => (
          <View key={r.join('|')} style={[styles.tr, { borderTopColor: line, borderTopWidth: StyleSheet.hairlineWidth }]}>
            {r.map((cell, i) => (
              <View key={i} style={[styles.td, cols[i]]}>
                <Rich text={cell} small />
              </View>
            ))}
          </View>
        ))}
      </View>
    );
  return (
    <View style={{ gap: Spacing.two }}>
      {body}
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Good uses against poor ones, as two cards with ticks and crosses. */
export function Compare({ good, poor }: { good: { title: string; items: string[] }; poor: { title: string; items: string[] } }) {
  const theme = useTheme();
  const side = (s: { title: string; items: string[] }, ok: boolean) => (
    <View style={[styles.compare, { borderColor: theme.backgroundSelected, borderTopColor: ok ? Accent : '#D93F3F' }]}>
      <ThemedText type="smallBold" style={{ fontSize: 16 }}>
        {s.title}
      </ThemedText>
      {s.items.map((it) => (
        <View key={it} style={styles.checkRow}>
          <LineIcon name={ok ? 'check' : 'x'} color={ok ? Accent : '#D93F3F'} size={16} />
          <View style={{ flex: 1 }}>
            <Rich text={it} small />
          </View>
        </View>
      ))}
    </View>
  );
  return (
    <Grid minWidth={260} max={2} rowGap={Spacing.three}>
      {side(good, true)}
      {side(poor, false)}
    </Grid>
  );
}

/** A short checklist of things to have done, in a box. */
export function Checklist({ items }: { items: string[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: theme.backgroundElement, gap: Spacing.two }]}>
      {items.map((it) => (
        <View key={it} style={styles.checkRow}>
          <View style={[styles.tick, { borderColor: Accent }]}>
            <LineIcon name="check" color={Accent} size={12} />
          </View>
          <View style={{ flex: 1 }}>
            <Rich text={it} small />
          </View>
        </View>
      ))}
    </View>
  );
}

export type ToolLink = { href: string; icon: LineIconName; title: string; note: string; soon?: boolean };

/** Our own tools as link cards: an icon, a name and what it does. */
export function ToolCards({ items, max = 3 }: { items: ToolLink[]; max?: number }) {
  const theme = useTheme();
  return (
    <Grid minWidth={200} max={max} rowGap={Spacing.three}>
      {items.map((t) => (
        <Link key={t.title} href={t.href as Href} asChild>
          <Pressable style={StyleSheet.flatten([styles.tool, { borderColor: theme.backgroundSelected }])}>
            <View style={[styles.iconDisc, { backgroundColor: theme.backgroundElement }]}>
              <LineIcon name={t.icon} color={Accent} size={18} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                {t.title}
                {t.soon ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {' '}
                    · Soon
                  </ThemedText>
                ) : (
                  <ThemedText type="smallBold" style={{ color: Accent }}>
                    {' '}
                    →
                  </ThemedText>
                )}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.note}
              </ThemedText>
            </View>
          </Pressable>
        </Link>
      ))}
    </Grid>
  );
}

/** "Put it to use": the end card of a guide, with its tools. */
export function ToolsEnd({ title = 'Put it to use', items }: { title?: string; items: ToolLink[] }) {
  const theme = useTheme();
  return (
    <View style={[styles.end, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText type="subtitle" style={{ fontSize: 22, lineHeight: 28 }} {...heading(2)}>
        {title}
      </ThemedText>
      <View style={[styles.endInner]}>
        <ToolCardsOnTint items={items} />
      </View>
    </View>
  );
}

function ToolCardsOnTint({ items }: { items: ToolLink[] }) {
  const theme = useTheme();
  return (
    <Grid minWidth={220} max={2} rowGap={Spacing.three}>
      {items.map((t) => (
        <Link key={t.title} href={t.href as Href} asChild>
          <Pressable style={StyleSheet.flatten([styles.tool, { borderColor: 'transparent', backgroundColor: theme.background }])}>
            <LineIcon name={t.icon} color={Accent} size={20} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <ThemedText type="smallBold" style={{ fontSize: 15 }}>
                {t.title}
                {t.soon ? <ThemedText type="small" themeColor="textSecondary">{' · Soon'}</ThemedText> : <ThemedText type="smallBold" style={{ color: Accent }}>{' →'}</ThemedText>}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.note}
              </ThemedText>
            </View>
          </Pressable>
        </Link>
      ))}
    </Grid>
  );
}

export const articleStyles = StyleSheet.create({
  dek: { fontSize: 18, lineHeight: 29 },
  body: { fontSize: 17, lineHeight: 28 },
});

const styles = StyleSheet.create({
  // About 75 characters a line at 17px.
  measure: { maxWidth: 720, width: '100%', gap: Spacing.three },
  main: { flex: 1, minWidth: 0, gap: Spacing.three },
  columns: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.six },
  rail: { width: 280, gap: Spacing.four, alignSelf: 'stretch' },
  sticky: { position: 'sticky' as 'relative', top: Spacing.four },
  section: { gap: Spacing.three, marginTop: Spacing.four },
  heading: { fontSize: 24, lineHeight: 30 },
  body: { fontSize: 17, lineHeight: 28 },
  smallBody: { fontSize: 15, lineHeight: 22 },
  bold: { fontWeight: '700' },
  link: { color: Accent },
  box: { borderRadius: 14, padding: Spacing.three, gap: Spacing.three },
  boxTitle: { fontSize: 12, letterSpacing: 0.4, textTransform: 'uppercase' },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  fact: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two, width: '100%' },
  half: { width: '50%', paddingRight: Spacing.two },
  factLabel: { fontSize: 12, lineHeight: 15 },
  factValue: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  callout: { flexDirection: 'row', gap: Spacing.three, borderRadius: 12, borderLeftWidth: 3, padding: Spacing.three, alignItems: 'flex-start' },
  step: { flexDirection: 'row', gap: Spacing.three },
  stepRail: { width: 28, alignItems: 'center' },
  stepDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.three },
  stepNum: { color: '#ffffff', fontSize: 14, lineHeight: 18, fontWeight: '700' },
  stepLine: { flex: 1, width: 2, marginTop: 4, marginBottom: -Spacing.three - 4 },
  stepCard: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 14, padding: Spacing.three, gap: 4, marginBottom: Spacing.two },
  iconCard: { borderRadius: 16, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  iconCardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  iconDisc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tag: { borderWidth: 1, borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: 2 },
  table: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, overflow: 'hidden' },
  tr: { flexDirection: 'row' },
  th: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 13 },
  td: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two + 2, minWidth: 0 },
  rowCard: { borderWidth: 1, borderRadius: 12, padding: Spacing.three, gap: 6 },
  rowCardLine: { flexDirection: 'row', gap: Spacing.two },
  compare: { borderWidth: 1, borderTopWidth: 3, borderRadius: 14, padding: Spacing.three, gap: Spacing.two, height: '100%' },
  checkRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'flex-start', paddingTop: 2 },
  tick: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  tool: { flexDirection: 'row', gap: Spacing.three, alignItems: 'flex-start', borderWidth: 1, borderRadius: 14, padding: Spacing.three, height: '100%' },
  end: { borderRadius: 18, padding: Spacing.four, gap: Spacing.three, marginTop: Spacing.five },
  endInner: { gap: Spacing.three },
});

/** A list of short lines in one quiet box, each with an icon: lighter than bullets, calmer than cards. */
export function PointList({ items, icon = 'check' }: { items: string[]; icon?: LineIconName }) {
  const theme = useTheme();
  return (
    <View style={[listStyles.box, { borderColor: theme.backgroundSelected }]}>
      {items.map((it, i) => (
        <View key={it} style={[listStyles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
          <View style={[listStyles.disc, { backgroundColor: theme.backgroundElement }]}>
            <LineIcon name={icon} color={Accent} size={14} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Rich text={it} small />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Short texts as cards in a grid, each with the same icon (good uses, ideas). */
export function TextCards({ items, icon = 'lightbulb' }: { items: string[]; icon?: LineIconName }) {
  const theme = useTheme();
  return (
    <Grid minWidth={240} max={2} rowGap={Spacing.three}>
      {items.map((it) => (
        <View key={it} style={[styles.iconCard, { backgroundColor: theme.backgroundElement }]}>
          <View style={[styles.iconDisc, { backgroundColor: theme.background }]}>
            <LineIcon name={icon} color={Accent} size={18} />
          </View>
          <Rich text={it} small />
        </View>
      ))}
    </Grid>
  );
}

const listStyles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: Spacing.three, padding: Spacing.three, alignItems: 'flex-start' },
  disc: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});

/** Questions and answers, each a quiet row: the question in bold, the answer under it. */
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const theme = useTheme();
  return (
    <View style={[listStyles.box, { borderColor: theme.backgroundSelected }]}>
      {items.map((it, i) => (
        <View key={it.q} style={[faqStyles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }} {...heading(3)}>
            {it.q}
          </ThemedText>
          <Rich text={it.a} small />
        </View>
      ))}
    </View>
  );
}

/** A big number with a line under it: "50,000 points ≈ $800". */
export function StatBox({ big, small, note }: { big: string; small: string; note?: string }) {
  const theme = useTheme();
  return (
    <View style={[faqStyles.stat, { backgroundColor: theme.backgroundElement }]}>
      <ThemedText style={faqStyles.statBig}>{big}</ThemedText>
      <ThemedText type="smallBold">{small}</ThemedText>
      {note ? (
        <ThemedText type="small" themeColor="textSecondary">
          {note}
        </ThemedText>
      ) : null}
    </View>
  );
}

const faqStyles = StyleSheet.create({
  row: { padding: Spacing.three, gap: 4 },
  stat: { borderRadius: 14, padding: Spacing.three, gap: 2 },
  statBig: { fontSize: 28, lineHeight: 34, fontWeight: '800', color: Accent },
});
