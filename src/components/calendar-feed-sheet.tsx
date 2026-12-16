import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { feedUrl, googleSubscribeUrl, useCalendarFeed, webcalUrl } from '@/lib/calendar-feed';
import { copyText } from '@/lib/share';

import { TitledSheet } from './compare-sheet';
import { ThemedText } from './themed-text';
import { Button } from './ui';

/**
 * The live calendar link: subscribe once in Google, Apple or Outlook Calendar and every change to the trip shows
 * up there by itself. The link is secret and yours; resetting it turns the old one off.
 */
export function CalendarFeedSheet({ tripId, me, onDownload, onClose }: { tripId: string; me: string | undefined; onDownload?: () => void; onClose: () => void }) {
  const feed = useCalendarFeed(tripId, me, true);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [confirm, setConfirm] = useState(false);
  const copy = async () => {
    if (!feed.token) return;
    const ok = await copyText(feedUrl(feed.token));
    setCopied(ok);
    setTimeout(() => setCopied(null), 2000);
  };
  return (
    <TitledSheet
      title="Live calendar"
      intro="Subscribe once and every change to this trip shows up in your calendar by itself. Calendars refresh every few hours, sometimes up to a day."
      onClose={onClose}>
      {feed.error ? (
        <ThemedText type="small" style={{ color: '#D93F3F' }}>
          {feed.error}
        </ThemedText>
      ) : null}
      {feed.token ? (
        <View style={{ gap: Spacing.three }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two }}>
            <Button label="Google Calendar" onPress={() => Linking.openURL(googleSubscribeUrl(feed.token!))} />
            <Button label="Apple or Outlook" variant="secondary" onPress={() => Linking.openURL(webcalUrl(feed.token!))} />
            <Button label={copied ? 'Copied!' : 'Copy link'} variant="secondary" onPress={copy} />
          </View>
          {copied === false ? (
            <ThemedText type="small" themeColor="textSecondary" selectable>
              Couldn’t copy. Here’s the link: {feedUrl(feed.token)}
            </ThemedText>
          ) : null}
          <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
            This link is just for you: anyone who has it can see the trip’s plans in their calendar, so don’t post it. It stops working if you leave the trip.
          </ThemedText>
          {confirm ? (
            <View style={{ gap: Spacing.two }}>
              <ThemedText type="small">Make a new link? Calendars using the old one stop updating until you subscribe again.</ThemedText>
              <View style={{ flexDirection: 'row', gap: Spacing.two }}>
                <Button
                  label="Make a new link"
                  size="sm"
                  disabled={feed.busy}
                  onPress={() => {
                    setConfirm(false);
                    void feed.make(true);
                  }}
                />
                <Button label="Keep it" size="sm" variant="tertiary" onPress={() => setConfirm(false)} />
              </View>
            </View>
          ) : (
            <Button label="Reset link" size="sm" variant="tertiary" onPress={() => setConfirm(true)} />
          )}
        </View>
      ) : (
        <Button label={feed.busy ? 'Making your link…' : 'Make my calendar link'} disabled={feed.busy || !!feed.error} onPress={() => void feed.make()} />
      )}
      {onDownload && Platform.OS === 'web' ? <Button label="Or download a one-time file" variant="tertiary" size="sm" onPress={onDownload} /> : null}
    </TitledSheet>
  );
}
