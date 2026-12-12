/**
 * Explore → Trips filters as search_trips() parameters (explore_index.sql), matching explore.ts's
 * matches(): a place we know matches by key or by its name; anything else by all of its words.
 */
import { compile, norm, type Filters } from './explore';

export type SearchParams = {
  p_to_key: string | null;
  p_to_words: string[] | null;
  p_from_key: string | null;
  p_from_text: string | null;
  p_lengths: string[] | null;
  p_months: string[] | null;
  p_styles: string[] | null;
  p_budgets: number[] | null;
  p_stops: string[] | null;
};

const list = <T,>(values: T[]) => (values.length ? values : null);

export function searchParams(filters: Filters): SearchParams {
  const q = compile(filters);
  return {
    p_to_key: q.to ? q.to.key : null,
    p_to_words: q.to ? [norm(q.to.name)] : q.toWords.length ? q.toWords : null,
    p_from_key: q.from ? q.from.key : null,
    p_from_text: !q.from && q.fromText ? q.fromText.split(',')[0].trim() : null,
    p_lengths: list(filters.length),
    p_months: list(filters.month),
    p_styles: list(filters.style),
    p_budgets: list(filters.budget),
    p_stops: list(filters.stops),
  };
}
