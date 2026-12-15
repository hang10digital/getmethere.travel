/** A card under an Ask AI answer (api/ask.ts builds them, components/ask-ai.tsx draws them). */
export type AskCard =
  | { kind: 'trip'; id: string; title: string; destination?: string; cover?: string; saves: number; days?: number; places: string[]; styles: string[]; from?: string }
  | { kind: 'place'; name: string; cityKey: string; slug: string; category: string; subtype?: string; location?: string; photo?: string; saves?: number }
  | { kind: 'experience'; title: string; url: string; provider: string; label: string; city: string }
  | { kind: 'guide'; cityKey: string; areaKey?: string; title: string; dek: string }
  | { kind: 'airport'; code: string; name: string; place: string; toTown?: string }
  | { kind: 'flights'; from: string; to: string; depart: string; return?: string; adults?: number; cabin?: string }
  | { kind: 'hotels'; where: string; checkin: string; checkout: string; adults: number }
  | { kind: 'directions'; from: string; to: string; mode: 'transit' | 'driving' | 'walking' };
