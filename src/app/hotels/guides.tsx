import { Redirect } from 'expo-router';

/** Hotels → Guides was split into Brands, Points, Tips and Browse; old links land on Tips. */
export default function HotelGuidesRedirect() {
  return <Redirect href="/rewards/hotels" />;
}
