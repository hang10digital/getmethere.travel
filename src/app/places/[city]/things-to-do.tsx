import { Redirect, useLocalSearchParams } from 'expo-router';

/**
 * The old tabbed Things to do page. Each kind has its own page now (See & do, Eat & drink, Experiences;
 * day trips have their own), so old links land on the matching one with their filters kept. Loose ideas
 * (?view=ideas) aren't listed publicly any more and open See & do.
 */
export default function ThingsToDoRedirect() {
  const { view, group, city, ...rest } = useLocalSearchParams<Record<string, string>>();
  const page =
    view === 'experiences' ? 'experiences' : view === 'daytrips' ? 'day-trips' : view === 'eat' || group === 'eat' ? 'eat-and-drink' : 'see-and-do';
  const keep = page === 'see-and-do' || page === 'eat-and-drink' ? rest : page === 'experiences' && rest.type ? { type: rest.type } : {};
  return <Redirect href={{ pathname: `/places/[city]/${page}` as '/places/[city]/see-and-do', params: { city, ...keep } }} />;
}
