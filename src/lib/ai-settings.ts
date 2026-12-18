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
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'Cheapest by far (1/20 of Sonnet). Quick and good for questions and small changes.', input: 0.1, output: 0.5 },
] as const;
export type AiModelId = (typeof AI_MODELS)[number]['id'];

export type AiPack = { price: number; credits: number };

export type AiSettings = {
  /** Whole new trip drafts. */
  model: AiModelId;
  /** The trip assistant, changes to a draft by chat, and follow-up prompts. */
  assistantModel: AiModelId;
  /** Credits each plan gets on the 1st of every month. */
  monthly: Record<PlanId, number>;
  /** One-time welcome credits for every new account. */
  trial: number;
  /** Credit packs for sale (Apple's in-app purchases need fixed prices). */
  packs: AiPack[];
  /** Custom amounts on the website. */
  custom: { creditsPerDollar: number; minDollars: number };
  /** Adding AI-suggested places to the catalog (api/promote-places.ts, place-candidates.sql). */
  places: {
    /** Most the job may spend on Google lookups each month, in US dollars (whole dollars). */
    googleCapUsd: number;
    /** Added once suggested to this many different people... */
    minPeople: number;
    /** ...or once it's in this many real trips. */
    minTrips: number;
  };
  /** Abuse and cost limits, enforced by the database before every AI call (ai-guard.sql). */
  limits: AiLimits;
};

export type AiLimits = {
  /** AI requests one person can start in a minute (all AI features together). */
  perMinute: number;
  /** ...and in a day (UTC). */
  perDay: number;
  /** New trip drafts one person can make in a day. */
  draftsPerDay: number;
  /** When the day's total Claude cost for the whole site reaches this, AI pauses until midnight UTC. 0 = no cap. */
  dailyBudgetUsd: number;
  /**
   * Daily cap on what free use costs us: AI by Free accounts that never bought credits (their welcome credits)
   * plus Free plan's monthly flight lookups, live searches and voice clips. Once spent, free use pauses until
   * midnight UTC; paying travellers are never affected. 0 = no cap (free-credit-guard.sql).
   */
  freeDailyBudgetUsd: number;
  /** Off-topic asks the AI turns down that are free each day; after that they're charged like any other. */
  freeOffTopic: number;
};

/**
 * Credits are cost-based: 1 credit = 1/100 of a US cent of what Claude costs us. With Sonnet 5.5 a trip draft
 * uses about 1,000; on Haiku 5.5 (the assistant default) an answer uses about 10-40 and a draft change about 60. Pack sizes keep the AI cost at most 28% of the price
 * on Opus (60% margin after Apple's 30%); on Sonnet the same packs leave about 80% after Apple.
 */
export const DEFAULT_AI_SETTINGS: AiSettings = {
  model: 'claude-sonnet-5-5',
  assistantModel: 'claude-haiku-5-5',
  monthly: { free: 0, traveller: 2500, explorer: 5000, jetsetter: 12500, planner: 25000 },
  trial: 1500,
  packs: [
    { price: 5, credits: 12000 },
    { price: 10, credits: 25000 },
    { price: 20, credits: 55000 },
    { price: 50, credits: 150000 },
  ],
  custom: { creditsPerDollar: 2400, minDollars: 5 },
  places: { googleCapUsd: 10, minPeople: 3, minTrips: 2 },
  // Keep in step with the fallbacks in ai-guard.sql (ai_begin, ai_finish).
  limits: { perMinute: 6, perDay: 100, draftsPerDay: 20, dailyBudgetUsd: 50, freeDailyBudgetUsd: 10, freeOffTopic: 5 },
};

/** About how many credits a trip draft uses on each model (measured from real drafts; tune as usage data comes in). */
export const DRAFT_CREDITS: Record<AiModelId, number> = { 'claude-sonnet-5-5': 1000, 'claude-opus-5-5': 2000, 'claude-haiku-5-5': 60 };
/** About how many credits an assistant answer uses on each model (low to high). */
export const ASK_CREDITS: Record<AiModelId, [number, number]> = {
  'claude-sonnet-5-5': [150, 400],
  'claude-opus-5-5': [300, 800],
  'claude-haiku-5-5': [10, 40],
};
/** A credit amount in plain terms: "about 2 trip drafts or 100 questions". */
export function creditsInPlainTerms(credits: number, s: AiSettings): string {
  const drafts = Math.floor(credits / DRAFT_CREDITS[s.model]);
  const [lo, hi] = ASK_CREDITS[s.assistantModel];
  const questions = Math.round(credits / ((lo + hi) / 2) / 10) * 10;
  const q = questions.toLocaleString('en-US');
  return drafts >= 1 ? `about ${drafts} trip draft${drafts === 1 ? '' : 's'} or ${q} questions` : `about ${q} questions`;
}

/** Credits needed to ask the assistant (keep in step with minAskCredits in api/_ai.ts). */
export const minAskCredits = (s: AiSettings) => ({ 'claude-sonnet-5-5': 200, 'claude-opus-5-5': 400, 'claude-haiku-5-5': 20 })[s.assistantModel];

const num = (v: unknown, fallback: number, max = 10_000_000) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v * 100) / 100, max) : fallback);

/** The saved settings over the defaults, with anything malformed replaced by its default. */
export function aiSettings(): AiSettings {
  const raw = (contentEdits('setting').ai ?? {}) as Partial<AiSettings>;
  const d = DEFAULT_AI_SETTINGS;
  const monthly = (raw.monthly ?? {}) as Partial<Record<PlanId, unknown>>;
  const packs = Array.isArray(raw.packs) ? raw.packs.filter((p) => p && num(p.price, 0) > 0 && num(p.credits, 0) > 0).slice(0, 6) : d.packs;
  return {
    model: AI_MODELS.some((m) => m.id === raw.model) ? (raw.model as AiModelId) : d.model,
    assistantModel: AI_MODELS.some((m) => m.id === raw.assistantModel) ? (raw.assistantModel as AiModelId) : d.assistantModel,
    monthly: {
      free: num(monthly.free, d.monthly.free),
      traveller: num(monthly.traveller, d.monthly.traveller),
      explorer: num(monthly.explorer, d.monthly.explorer),
      jetsetter: num(monthly.jetsetter, d.monthly.jetsetter),
      planner: num(monthly.planner, d.monthly.planner),
    },
    trial: num(raw.trial, d.trial),
    packs: packs.length ? packs.map((p) => ({ price: num(p.price, 0), credits: Math.round(num(p.credits, 0)) })) : d.packs,
    custom: { creditsPerDollar: num(raw.custom?.creditsPerDollar, d.custom.creditsPerDollar), minDollars: num(raw.custom?.minDollars, d.custom.minDollars) },
    places: {
      googleCapUsd: Math.round(num(raw.places?.googleCapUsd, d.places.googleCapUsd, 10000)),
      minPeople: Math.max(1, Math.round(num(raw.places?.minPeople, d.places.minPeople, 1000))),
      minTrips: Math.max(1, Math.round(num(raw.places?.minTrips, d.places.minTrips, 1000))),
    },
    limits: {
      perMinute: Math.max(1, Math.round(num(raw.limits?.perMinute, d.limits.perMinute, 1000))),
      perDay: Math.max(1, Math.round(num(raw.limits?.perDay, d.limits.perDay, 100000))),
      draftsPerDay: Math.max(1, Math.round(num(raw.limits?.draftsPerDay, d.limits.draftsPerDay, 10000))),
      dailyBudgetUsd: Math.round(num(raw.limits?.dailyBudgetUsd, d.limits.dailyBudgetUsd, 1000000)),
      freeDailyBudgetUsd: Math.round(num(raw.limits?.freeDailyBudgetUsd, d.limits.freeDailyBudgetUsd, 1000000)),
      freeOffTopic: Math.round(num(raw.limits?.freeOffTopic, d.limits.freeOffTopic, 1000)),
    },
  };
}

/** The current AI settings; re-renders when an admin saves new ones. */
export function useAiSettings(): AiSettings {
  useContentVersion();
  return aiSettings();
}

export const draftCredits = (s: AiSettings) => DRAFT_CREDITS[s.model];
/** A change to a draft by chat: the whole trip again, on the assistant model. */
export const changeCredits = (s: AiSettings) => Math.round(DRAFT_CREDITS[s.assistantModel] * 1.1);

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
