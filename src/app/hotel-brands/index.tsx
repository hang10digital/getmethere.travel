import { Redirect } from 'expo-router';

/** The hotel brands index moved under Hotels → Brands; old links land there. */
export default function HotelBrandsRedirect() {
  return <Redirect href="/hotels/brands" />;
}
