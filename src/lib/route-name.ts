// Tiny on purpose: cards and the Ask AI panel import it without pulling in the routes data layer.

/**
 * Short route name, so titles never run long (the stops are always listed under it):
 * "Rome → Florence → Venice" for up to 3 short stops, else first to last ("Kathmandu to Jhinu Danda"),
 * and "Lisbon round trip" when it ends where it began.
 */
export function routeName(names: string[]): string {
  if (names.length < 2) return names[0] ?? 'Route';
  const first = names[0];
  const last = names[names.length - 1];
  if (first === last) return `${first} round trip`;
  const arrows = names.join(' → ');
  return names.length <= 3 && arrows.length <= 34 ? arrows : `${first} to ${last}`;
}
