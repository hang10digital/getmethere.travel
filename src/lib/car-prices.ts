// Its own file so booking links can use it without loading the airport guide (rental-cars.ts).

/** Car prices at an airport (IATA code), or around a city when there's no airport. */
export function carPricesUrl(where: { code?: string; city?: string }) {
  if (where.code && /^[A-Za-z]{3}$/.test(where.code)) return `https://www.economybookings.com/en?idpickval=${where.code.toLowerCase()}`;
  if (where.city) return `https://www.economybookings.com/en?idpick=${encodeURIComponent(where.city)}`;
  return 'https://www.economybookings.com/en';
}
