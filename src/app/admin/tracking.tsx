import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { AdminNav, Tag } from '@/components/admin-ui';
import { Pill } from '@/components/explore-ui';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, ErrorText, Row, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { useTheme } from '@/hooks/use-theme';
import { loadSiteSettings, setSiteSetting, useSiteSetting, type SiteTracking } from '@/lib/site-settings';
import { GA4_ID, getSelfMark, GTM_ID, parseSearchConsole, PIXEL_ID, setTrackSelf } from '@/lib/tracking';

const HEAD_MAX = 20000;

function useInput(multiline = false) {
  const theme = useTheme();
  return {
    style: {
      borderWidth: 1,
      borderRadius: 8,
      borderColor: theme.backgroundSelected,
      backgroundColor: theme.background,
      color: theme.text,
      paddingHorizontal: Spacing.two,
      paddingVertical: 8,
      fontSize: multiline ? 13 : 15,
      ...(multiline ? { minHeight: 140, textAlignVertical: 'top' as const, fontFamily: 'monospace' } : {}),
    },
    placeholderTextColor: theme.textSecondary,
  };
}

/**
 * Admin → Tracking: Google Analytics 4, Tag Manager, Meta Pixel, Search Console, and any code for <head> or
 * <body>. Saved in site_switches ('tracking'); every page of the website loads it (src/lib/tracking.ts).
 */
export default function AdminTracking() {
  const { error: loadError, loading } = useLoad(() => loadSiteSettings(true), 'tracking');
  const current = useSiteSetting('tracking');
  return (
    <Screen>
      <AdminNav
        title="Tracking"
        intro="Analytics and ad tags for the website: paste the IDs from Google and Meta, or any code a tool asks you to put in the <head> or <body>. Changes reach visitors on their next page load."
      />
      <ErrorText message={loadError} />
      {loading && !current ? null : <TrackingForm key={current ? JSON.stringify(current) : 'none'} current={current} />}
    </Screen>
  );
}

function TrackingForm({ current }: { current: SiteTracking | null }) {
  const input = useInput();
  const code = useInput(true);
  const [on, setOn] = useState(current?.on ?? false);
  const [ga4, setGa4] = useState(current?.ga4 ?? '');
  const [gtm, setGtm] = useState(current?.gtm ?? '');
  const [pixel, setPixel] = useState(current?.meta_pixel ?? '');
  const [gsc, setGsc] = useState(current?.gsc ?? '');
  const [head, setHead] = useState(current?.head ?? '');
  const [body, setBody] = useState(current?.body ?? '');
  const [ask, setAsk] = useState(current?.ask_consent !== false);
  const [self, setSelf] = useState(getSelfMark() === 'test');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const gscParsed = parseSearchConsole(gsc);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://getmethere.travel';

  const save = async () => {
    setError(null);
    setSaved(null);
    const next: SiteTracking = {
      on,
      ga4: ga4.trim().toUpperCase() || undefined,
      gtm: gtm.trim().toUpperCase() || undefined,
      meta_pixel: pixel.trim() || undefined,
      gsc: gsc.trim() || undefined,
      head: head.trim() || undefined,
      body: body.trim() || undefined,
      ask_consent: ask,
    };
    if (next.ga4 && !GA4_ID.test(next.ga4)) return setError('The Google Analytics ID looks like G-ABC123XYZ (Admin → Data streams in GA4).');
    if (next.gtm && !GTM_ID.test(next.gtm)) return setError('The Tag Manager ID looks like GTM-ABC1234 (top of your container in Tag Manager).');
    if (next.meta_pixel && !PIXEL_ID.test(next.meta_pixel)) return setError('The Meta Pixel ID is a long number (Events Manager → Data sources).');
    if (next.gsc && !gscParsed.file && !gscParsed.token)
      return setError('For Search Console, paste the HTML file name (google…html) or the whole meta tag it gives you.');
    if ((next.head?.length ?? 0) > HEAD_MAX || (next.body?.length ?? 0) > HEAD_MAX) return setError(`Keep each code box under ${HEAD_MAX.toLocaleString('en-US')} characters.`);
    try {
      await setSiteSetting('tracking', next);
      setSaved(on ? 'Saved and live. Visitors get it on their next page load.' : 'Saved. Tracking is off, so nothing loads yet.');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <Card style={{ gap: Spacing.two }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.two }}>
          <ThemedText type="smallBold">Tracking</ThemedText>
          {current?.on ? <Tag label="On" tone="accent" /> : <Tag label="Off" />}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          The master switch. Fill everything in with it off, save, then turn it on when you&apos;re ready. Website only: the iPhone app never loads these.
        </ThemedText>
        <Row>
          <Pill label="On" selected={on} onPress={() => setOn(true)} />
          <Pill label="Off" selected={!on} onPress={() => setOn(false)} />
        </Row>
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Google and Meta</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Just the IDs: we add each tool&apos;s standard code for you. If you use Tag Manager to run Analytics or the Pixel, leave those boxes empty so
          visits aren&apos;t counted twice.
        </ThemedText>
        <Field label="Google Analytics 4 measurement ID" note="GA4 → Admin → Data streams → your web stream. Page changes are counted by GA4's enhanced measurement (on by default).">
          <TextInput value={ga4} onChangeText={setGa4} placeholder="G-ABC123XYZ" autoCapitalize="characters" maxLength={24} accessibilityLabel="Google Analytics 4 ID" {...input} />
        </Field>
        <Field label="Google Tag Manager container ID" note="Each page change sends a 'page_change' event to the dataLayer, for a Custom Event or History Change trigger.">
          <TextInput value={gtm} onChangeText={setGtm} placeholder="GTM-ABC1234" autoCapitalize="characters" maxLength={16} accessibilityLabel="Google Tag Manager ID" {...input} />
        </Field>
        <Field label="Meta (Facebook) Pixel ID" note="Events Manager → Data sources → your pixel. Counts page views and these events: sign up (CompleteRegistration), booking link tap (Lead), create_trip.">
          <TextInput value={pixel} onChangeText={setPixel} placeholder="123456789012345" keyboardType="number-pad" maxLength={20} accessibilityLabel="Meta Pixel ID" {...input} />
        </Field>
        <Field
          label="Google Search Console"
          note={
            gscParsed.file
              ? `Served at ${origin}/${gscParsed.file}. Save, then press Verify in Search Console.`
              : gscParsed.token
                ? 'Added as a meta tag by the page code. Google may not see tags added by code, so the HTML file (or a DNS record for a Domain property) is the surer way.'
                : 'Best: a Domain property, verified with a DNS record at your domain host (nothing here). Or pick "HTML file" in Search Console and paste the file name (google….html): we serve it for you.'
          }>
          <TextInput value={gsc} onChangeText={setGsc} placeholder="google1a2b3c4d5e6f7g8h.html" autoCapitalize="none" maxLength={300} accessibilityLabel="Search Console" {...input} />
        </Field>
        {gsc.trim() && !gscParsed.file && !gscParsed.token ? <ErrorText message="That doesn't look like a Search Console file name or meta tag." /> : null}
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Your own code</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Anything else a tool asks you to paste: TikTok or LinkedIn pixels, Hotjar, Microsoft Clarity, Bing or Pinterest verification tags. Paste it
          exactly as given, &lt;script&gt; tags and all. Only admins can change this, and it runs on every page, so only paste code from tools you trust.
        </ThemedText>
        <Field label="In the <head>" note="Added at the end of the <head>.">
          <TextInput value={head} onChangeText={setHead} placeholder={'<script>\n  // code from the tool\n</script>'} multiline autoCapitalize="none" autoCorrect={false} maxLength={HEAD_MAX} accessibilityLabel="Head code" {...code} />
        </Field>
        <Field label="At the top of the <body>" note='For code a tool wants "right after the opening <body> tag". <noscript> parts are skipped: they only matter in browsers without JavaScript, which this site needs anyway.'>
          <TextInput value={body} onChangeText={setBody} placeholder={'<noscript>…</noscript>'} multiline autoCapitalize="none" autoCorrect={false} maxLength={HEAD_MAX} accessibilityLabel="Body code" {...code} />
        </Field>
      </Card>

      <Card style={{ gap: Spacing.two }}>
        <ThemedText type="smallBold">Visitors and privacy</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Analytics and ad pixels set cookies. With &quot;Ask first&quot;, a small banner asks each visitor and nothing loads until they press Accept
          (needed for visitors in Europe and the UK). People can change their answer from &quot;Cookie choices&quot; at the bottom of every page.
        </ThemedText>
        <Row>
          <Pill label="Ask first (cookie banner)" selected={ask} onPress={() => setAsk(true)} />
          <Pill label="Load for everyone" selected={!ask} onPress={() => setAsk(false)} />
        </Row>
        <ThemedText type="small" themeColor="textSecondary">
          Admins&apos; own visits aren&apos;t tracked: this browser was marked when you opened Admin. Turn it on here to check your tags (with Tag
          Assistant or Meta Pixel Helper), then turn it off again.
        </ThemedText>
        <Row>
          <Pill
            label={self ? 'Tracking this browser (reload to load tags)' : "Don't track this browser"}
            selected={self}
            onPress={() => {
              setTrackSelf(!self);
              setSelf(!self);
            }}
          />
        </Row>
      </Card>

      <View style={{ flexDirection: 'row', gap: Spacing.two, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button label="Save" onPress={() => void save()} />
        {saved ? (
          <ThemedText type="small" themeColor="textSecondary">
            {saved}
          </ThemedText>
        ) : null}
      </View>
      <ErrorText message={error} />
    </>
  );
}

function Field({ label, note, children }: { label: string; note: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <ThemedText type="small">{label}</ThemedText>
      {children}
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 13 }}>
        {note}
      </ThemedText>
    </View>
  );
}
