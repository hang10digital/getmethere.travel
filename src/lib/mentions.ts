/**
 * @mentions in trip chat. A message stores a mention as `<@user-id>` so it survives name changes;
 * the composer shows `@Name` while typing and swaps it for the id when the message is sent.
 */
const MENTION = /<@([0-9a-zA-Z-]+)>/g;

export type MentionPart = { text: string } | { userId: string };

/** The people a message mentions. */
export function mentionsOf(body: string): string[] {
  return [...body.matchAll(MENTION)].map((m) => m[1]);
}

export function mentions(body: string, userId: string | null | undefined): boolean {
  return !!userId && body.includes(`<@${userId}>`);
}

/** A message split into plain text and mentions, for showing it. */
export function splitMentions(body: string): MentionPart[] {
  const parts: MentionPart[] = [];
  let last = 0;
  for (const m of body.matchAll(MENTION)) {
    if (m.index! > last) parts.push({ text: body.slice(last, m.index) });
    parts.push({ userId: m[1] });
    last = m.index! + m[0].length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  return parts;
}

/** Turns the `@Name` mentions picked in the composer into `<@id>`, longest names first. */
export function encodeMentions(text: string, picked: { id: string; name: string }[]): string {
  let out = text;
  for (const p of [...picked].sort((a, b) => b.name.length - a.name.length)) out = out.split(`@${p.name}`).join(`<@${p.id}>`);
  return out;
}

/** The `@partial` being typed at the end of the draft, if any. */
export function mentionQuery(draft: string): string | null {
  const m = /(?:^|\s)@([^\s@]*)$/.exec(draft);
  return m ? m[1] : null;
}
