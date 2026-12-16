/**
 * Database rows → app trips and plans. Pure (no Supabase client), so api/explore-index.ts builds Explore's
 * index from exactly what the app would see. api.ts uses these too.
 */
import type { Category, ItemDetails, ItineraryItem, Rsvp, Trip, TripRole } from './types';

export type TripRowBase = {
  id: string;
  owner_id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  cover_emoji: string;
  cover_url: string | null;
  visibility: Trip['visibility'];
  copied_from_id: string | null;
  like_count: number;
  copy_count: number;
  created_at: string;
  featured_at?: string | null;
  is_template?: boolean;
  archived_at?: string | null;
  stage?: 'dreaming' | 'planning' | 'booked' | null;
  planned_start?: string | null;
  planned_end?: string | null;
  rough_month?: string | null;
  client_id?: string | null;
  trip_members?: { user_id: string; role?: TripRole; rsvp?: Rsvp; invited_by?: string | null }[];
  destination?: string | null;
};

export type ItemRow = {
  id: string;
  trip_id: string;
  category: Category;
  subtype: string;
  day: string | null;
  sort_time: string | null; // HH:MM:SS
  title: string;
  details: ItemDetails;
  created_by: string | null;
  created_at?: string;
};

/** The plan columns the app reads (not place_key, which the database works out). */
export const ITEM_SELECT = 'id, trip_id, category, subtype, day, sort_time, title, details, created_by, created_at';

export const tripFromRow = (r: TripRowBase): Trip => ({
  id: r.id,
  ownerId: r.owner_id,
  title: r.title,
  startDate: r.start_date,
  endDate: r.end_date,
  coverEmoji: r.cover_emoji,
  coverUrl: r.cover_url ?? undefined,
  visibility: r.visibility,
  memberIds: (r.trip_members ?? []).map((m) => m.user_id),
  members: (r.trip_members ?? []).map((m) => ({
    userId: m.user_id,
    role: m.role ?? 'planner',
    rsvp: m.rsvp ?? 'going',
    invitedBy: m.invited_by ?? undefined,
  })),
  destination: r.destination ?? undefined,
  copiedFromId: r.copied_from_id ?? undefined,
  likes: r.like_count,
  copies: r.copy_count,
  createdAt: r.created_at,
  featured: !!r.featured_at,
  isTemplate: !!r.is_template,
  archived: !!r.archived_at,
  stage: r.stage ?? undefined,
  plannedStart: r.planned_start ?? undefined,
  plannedEnd: r.planned_end ?? undefined,
  roughMonth: r.rough_month ?? undefined,
  clientId: r.client_id ?? undefined,
});

export const itemFromRow = (r: ItemRow): ItineraryItem => ({
  id: r.id,
  tripId: r.trip_id,
  category: r.category,
  subtype: r.subtype,
  day: r.day,
  time: r.sort_time ? r.sort_time.slice(0, 5) : null,
  title: r.title,
  details: r.details ?? {},
  createdBy: r.created_by ?? '',
  createdAt: r.created_at,
});
