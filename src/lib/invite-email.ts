import { Linking } from 'react-native';

import { siteUrl } from './share';

/**
 * Email invites go out from the inviter's own email app for now (a mailto: link), so nothing needs setting
 * up and the message comes from someone they know. Sending from the site itself needs an email provider
 * (for example Resend, called from a Supabase Edge Function): see travel-friends.sql's notes in the PR.
 */
export function inviteEmailUrl(opts: { to: string[]; fromName: string; code: string; tripTitle?: string }): string {
  const link = siteUrl(`/invite/${opts.code}`);
  const subject = opts.tripTitle ? `Join me on "${opts.tripTitle}"` : `${opts.fromName} wants to plan trips with you`;
  const body = opts.tripTitle
    ? `Hi! I'm planning "${opts.tripTitle}" on Getmethere and want you there. Join here and we can plan it together:\n\n${link}\n\n${opts.fromName}`
    : `Hi! I'm using Getmethere to plan trips. Join me here and we'll be travel friends, so it's easy to plan trips together:\n\n${link}\n\n${opts.fromName}`;
  return `mailto:${opts.to.map(encodeURIComponent).join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function openInviteEmail(opts: Parameters<typeof inviteEmailUrl>[0]) {
  return Linking.openURL(inviteEmailUrl(opts)).catch(() => undefined);
}

export const looksLikeEmail = (s: string) => /^\S+@\S+\.\S+$/.test(s.trim());

/**
 * Email invites waiting to be sent, by trip id. The New trip page fills this in; the trip page then shows
 * a "Send the invite email" button (browsers only open an email app from a tap, not after a save).
 */
const pending = new Map<string, { emails: string[]; code: string }>();
export const setPendingEmailInvite = (tripId: string, invite: { emails: string[]; code: string }) => pending.set(tripId, invite);
export const takePendingEmailInvite = (tripId: string) => pending.get(tripId);
export const clearPendingEmailInvite = (tripId: string) => pending.delete(tripId);
