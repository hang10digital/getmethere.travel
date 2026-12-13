/**
 * AI settings an admin changes in Admin → AI, without a code change: which Claude model runs the planner and
 * the trip assistant, monthly credits per plan, the welcome trial, credit packs and the custom-amount rate.
 * Stored in site_content (kind 'setting', key 'ai'); the database reads the plan credits and trial from the
 * same row (ai-settings.sql), and the server reads the model. Until an admin saves, the defaults below apply.
 */
import { contentEdits, saveContent, useContentVersion } from './site-content';
import type { PlanId } from './types';

export const AI_MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'Fast and good value. About $0.10 a trip draft.', input: 2, output: 10 },
  { id: 'claude-opus-5-5', label: 'Opus 5.5', note: 'Most capable, about twice the cost. About $0.20 a trip draft.', input: 4, output: 20 },
] as const;
export type AiModelId = (typeof AI_MODELS)[number]['id'];

export type AiPack = { price: number; credits: number };

export type AiSettings = {
  model: AiModelId;
  /** Credits each plan gets on the 1st of every month. */
  monthly: Record<PlanId, number>;
  /** One-time welcome credits for every new account. */
  trial: number;
  /** Credit packs for sale (Apple's in-app purchases need fixed prices). */
  packs: AiPack[];
  /** Custom amounts on the website. */
  custom: { creditsPerDollar: number; minDollars: number };
};

/**
 * Credits are cost-based: 1 credit = 1/100 of a US cent of what Claude costs us. With Sonnet 5.5 a trip draft
 * uses about 1,000 and an assistant answer about 150-400. Pack sizes keep the AI cost at most 28% of the price
 * on Opus (60% margin after Apple's 30%); on Sonnet the same packs leave about 80% after Apple.
 */
export const DEFAULT_AI_SETTINGS: AiSettings = {
  model: 'claude-sonnet-5-5',
  monthly: { free: 0, traveller: 1500, explorer: 4000, planner: 10000 },
  trial: 2500,
  packs: [
    { price: 5, credits: 12000 },
    { price: 10, credits: 25000 },
    { price: 20, credits: 52000 },
    { price: 50, credits: 135000 },
  ],
  custom: { creditsPerDollar: 2400, minDollars: 5 },
};

/** About how many credits a trip draft uses on each model (measured from real drafts; tune as usage data comes in). */
export const DRAFT_CREDITS: Record<AiModelId, number> = { 'claude-sonnet-5-5': 1000, 'claude-opus-5-5': 2000 };

const num = (v: unknown, fallback: number, max = 10_000_000) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v * 100) / 100, max) : fallback);

/** The saved settings over the defaults, with anything malformed replaced by its default. */
export function aiSettings(): AiSettings {
  const raw = (contentEdits('setting').ai ?? {}) as Partial<AiSettings>;
  const d = DEFAULT_AI_SETTINGS;
  const monthly = (raw.monthly ?? {}) as Partial<Record<PlanId, unknown>>;
  const packs = Array.isArray(raw.packs) ? raw.packs.filter((p) => p && num(p.price, 0) > 0 && num(p.credits, 0) > 0).slice(0, 6) : d.packs;
  return {
    model: AI_MODELS.some((m) => m.id === raw.model) ? (raw.model as AiModelId) : d.model,
    monthly: {
      free: num(monthly.free, d.monthly.free),
      traveller: num(monthly.traveller, d.monthly.traveller),
      explorer: num(monthly.explorer, d.monthly.explorer),
      planner: num(monthly.planner, d.monthly.planner),
    },
    trial: num(raw.trial, d.trial),
    packs: packs.length ? packs.map((p) => ({ price: num(p.price, 0), credits: Math.round(num(p.credits, 0)) })) : d.packs,
    custom: { creditsPerDollar: num(raw.custom?.creditsPerDollar, d.custom.creditsPerDollar), minDollars: num(raw.custom?.minDollars, d.custom.minDollars) },
  };
}

/** The current AI settings; re-renders when an admin saves new ones. */
export function useAiSettings(): AiSettings {
  useContentVersion();
  return aiSettings();
}

export const draftCredits = (s: AiSettings) => DRAFT_CREDITS[s.model];

export async function saveAiSettings(s: AiSettings) {
  await saveContent('setting', 'ai', s as unknown as Record<string, unknown>, 'AI settings');
}

/** What Claude costs us for a pack if every credit is used, and the margin left after Apple's 30% and on the web. */
export function packMargin(p: AiPack) {
  const aiCost = p.credits / 10000;
  const afterApple = p.price * 0.7;
  const afterCard = p.price * 0.97 - 0.3;
  return { aiCost, apple: afterApple > 0 ? 1 - aiCost / afterApple : 0, web: afterCard > 0 ? 1 - aiCost / afterCard : 0 };
}
