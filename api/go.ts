/**
 * GET /api/go?u=<brand url>[&s=<sub id>]
 *
 * Sends the visitor to a travel brand through our Travelpayouts partner link, so bookings earn a
 * commission. The partner link is made by the Travelpayouts links API with the secret token, which is
 * why this runs on the server. Only known brands are allowed, so this can't be used as an open
 * redirect. If anything fails, the visitor still goes straight to the brand.
 * Redirects are cached on Vercel's CDN for a day, so each link is made at most once a day.
 */
import { API, json, MARKER, PROJECT_ID, TOKEN } from './_travelpayouts';

/** Brands joined in Travelpayouts. Add a host here after joining its program. */
const BRANDS = [
  'aviasales.com',
  // Flights: Compare links next to Aviasales fares (Kiwi.com joined in Travelpayouts by Dec 2026).
  // Add 'trip.com' after joining its program.
  'kiwi.com',
  'booking.com',
  'stay22.com',
  'tiqets.com',
  'wegotrip.com',
  'getyourguide.com',
  'viator.com',
  'airalo.com',
  // More eSIMs (joined Dec 2026)
  'saily.com',
  'yesim.app',
  'gigsky.com',
  'drimsim.com',
  // Flight-delay claims (joined Dec 2026)
  'airhelp.com',
  'compensair.com',
  'intui.travel',
  'welcomepickups.com',
  // Airport transfers
  'kiwitaxi.com',
  'gettransfer.com',
  // Luggage storage
  'radicalstorage.com',
  // City passes and tours
  'gocity.com',
  'kkday.com',
  // Rental cars
  'economybookings.com',
  'localrent.com',
  'getrentacar.com',
  'qeeq.com',
  'autoeurope.eu',
];

const allowed = (url: URL) =>
  url.protocol === 'https:' && BRANDS.some((b) => url.hostname === b || url.hostname.endsWith(`.${b}`));

const redirect = (to: string, seconds: number) =>
  new Response(null, {
    status: 302,
    headers: { location: to, 'cache-control': seconds ? `public, s-maxage=${seconds}` : 'no-store', 'referrer-policy': 'no-referrer-when-downgrade' },
  });

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  let target: URL;
  try {
    target = new URL(params.get('u') ?? '');
  } catch {
    return json({ error: 'bad-url' }, 0, 400);
  }
  if (!allowed(target)) return json({ error: 'not-a-partner' }, 0, 400);
  if (!TOKEN || !MARKER || !PROJECT_ID) return redirect(target.toString(), 0);

  const sub = (params.get('s') ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  try {
    const res = await fetch(`${API}/links/v1/create`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'X-Access-Token': TOKEN },
      body: JSON.stringify({
        trs: Number(PROJECT_ID),
        marker: Number(MARKER),
        shorten: false,
        links: [{ url: target.toString(), ...(sub ? { sub_id: sub } : {}) }],
      }),
    });
    const body = (await res.json()) as { result?: { links?: { partner_url?: string; code?: string }[] } };
    const partner = body.result?.links?.[0]?.partner_url;
    if (partner) return redirect(partner, 86400);
  } catch {
    // Fall through to the brand's own page.
  }
  return redirect(target.toString(), 0);
}
