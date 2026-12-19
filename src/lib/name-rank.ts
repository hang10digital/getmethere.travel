/**
 * How closely a name matches a search, for putting the best matches first in Explore's searches
 * ("lima" shows Lima before Mexico City, which only came up through its Licorería Limantour).
 * 0 the whole name, 1 the name starts with it, 2 a word in the name starts with it, 3 somewhere inside it,
 * 4 not in the name at all. The same tiers as list_cities() in search-ranking.sql.
 */
export type NameTier = 0 | 1 | 2 | 3 | 4;

export const foldText = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

export function nameTier(name: string, query: string): NameTier {
  const n = foldText(name);
  const q = foldText(query);
  if (!q) return 4;
  if (n === q) return 0;
  if (n.startsWith(q)) return 1;
  if (` ${n}`.includes(` ${q}`)) return 2;
  if (n.includes(q)) return 3;
  return 4;
}
