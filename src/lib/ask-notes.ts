/*
 * What Ask AI remembers about a traveller (ai_traveller_notes): short notes like "Vegetarian". The model
 * words the same fact differently from one answer to the next ("Interested in Greek islands honeymoon" /
 * "Interested in a Greek islands honeymoon"), so notes are compared by a loose key, here and in api/ask.ts.
 */

const FILLER = new Set(['a', 'an', 'the', 'in', 'on', 'for', 'to', 'of', 'and', 'with', 'their', 'they', 'is', 'are', 'likes', 'like', 'loves', 'love', 'interested', 'prefers', 'prefer', 'wants', 'want']);

/** "Interested in a Greek islands honeymoon" → "greek honeymoon island". */
export function noteKey(note: string): string {
  return note
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .sort()
    .join(' ');
}

/** The notes with near-duplicates dropped (the newest wording of each kept, in the original order). */
export function dedupeNotes(notes: string[]): string[] {
  const last = new Map<string, number>();
  notes.forEach((n, i) => last.set(noteKey(n) || n.toLowerCase(), i));
  return notes.filter((n, i) => last.get(noteKey(n) || n.toLowerCase()) === i);
}
