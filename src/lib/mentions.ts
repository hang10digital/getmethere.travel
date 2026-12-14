/**
 * @mentions in trip chat. A message stores a person as `<@user-id>` and a plan on the trip (itinerary
 * item or idea) as `<#item-id>`, so both survive renames; the composer shows `@Name` / `@Plan title`
 * while typing and swaps it for the id when the message is sent.
 */
const MENTION = /<([@#])([0-9a-zA-Z_-]+)>/g;

export type MentionPart = { text: string } | { userId: string } | { itemId: string };

/** Something picked from the @ list: a person or a plan. */
export type Picked = { kind: 'person' | 'plan'; id: string; name: string };

/** The people a message mentions. */
export function mentionsOf(body: string): string[] {
  return [...body.matchAll(MENTION)].filter((m) => m[1] === '@').map((m) => m[2]);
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
    parts.push(m[1] === '@' ? { userId: m[2] } : { itemId: m[2] });
    last = m.index! + m[0].length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  return parts;
}

/** Turns the `@Name` / `@Plan title` mentions picked in the composer into `<@id>` / `<#id>`, longest names first. */
export function encodeMentions(text: string, picked: Picked[]): string {
  let out = text;
  for (const p of [...picked].sort((a, b) => b.name.length - a.name.length))
    out = out.split(`@${p.name}`).join(p.kind === 'plan' ? `<#${p.id}>` : `<@${p.id}>`);
  return out;
}

/** The `@partial` being typed at the end of the draft, if any. */
export function mentionQuery(draft: string): string | null {
  const m = /(?:^|\s)@([^\s@]*)$/.exec(draft);
  return m ? m[1] : null;
}
