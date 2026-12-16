/**
 * Sources added by the weekly re-check, for records whose data file has no place of its own for a link
 * (an airline's one-line summary, a hotel brand's blurb, a starter lounge, a how-to). One line per record:
 *
 *   'airline:AY': { url: 'https://www.finnair.com/…/about', checked: '2026-12-19' },
 *
 * The link's tier (source-tiers.ts) sets the record's confidence: an official page makes it verified, a
 * reference sourced. Only add a line after reading the page that day and correcting the record to match it
 * (never from memory). A record nothing confirms is deleted from its file instead.
 */
export type RecordSource = { url: string; checked: string; note?: string };

export const RECORD_SOURCES: Record<string, RecordSource> = {};
