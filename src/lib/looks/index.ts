import type { CardStyleId } from '../card-styles';
import { flap } from './flap';
import type { LookCards } from './kit';
import { magazine } from './magazine';
import { minimal } from './minimal';
import { pass } from './pass';
import { postcard } from './postcard';
import { poster } from './poster';
import { stamps } from './stamps';

/** The looks added after Bold, Soft and Film, each in its own file. */
export const LOOKS_2: Record<Exclude<CardStyleId, 'classic' | 'bold' | 'soft' | 'film'>, LookCards> = { pass, postcard, stamps, poster, minimal, magazine, flap };
