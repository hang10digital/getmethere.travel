import { Redirect, useLocalSearchParams } from 'expo-router';

import { countryHref } from '@/lib/country-links';
import { countryByCode } from '@/lib/countries';

/** A country's facts now live on its country page (/countries/<slug>); old /resources/countries/jp links go there. */
export default function CountryRedirect() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const c = code ? countryByCode(code) : undefined;
  return <Redirect href={c ? countryHref(c.code) : '/resources/countries'} />;
}
