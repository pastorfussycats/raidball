/**
 * @file raid-definitions.ts
 * RaidBall — Raid roster data.
 *
 * Defines the selectable raids as real NFL scheduled contests. Each
 * RaidDefinition carries league metadata, schedule info, entry fee, pot size,
 * and current raider count — the information displayed on the raid card.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §2 (Raid Selection)
 *
 * @example
 * ```ts
 * import { AVAILABLE_RAIDS, type RaidDefinition } from '../data/raid-definitions';
 *
 * const nflWeek1 = AVAILABLE_RAIDS[0];
 * // { id: 'nfl-2025-week1-sunday', league: 'NFL', name: 'SUNDAY ALL DAY', ... }
 * ```
 */

// ---------------------------------------------------------------------------
// Raid definition
// ---------------------------------------------------------------------------

/** Unique identifier for a raid. */
export type RaidId =
  | 'nfl-2025-week1-sunday'
  | 'nfl-2025-week2-sunday'
  | 'nfl-2025-week3-sunday'
  | 'nfl-2025-week4-sunday';

/** Sports league a raid belongs to. */
export type RaidLeague = 'NFL' | 'NBA' | 'NHL' | 'MLB';

/**
 * Static descriptor for a selectable raid.
 *
 * Modeled after real daily-fantasy-style contests: a slate of games from a
 * specific sport, week, and day window with a fixed entry fee and pot.
 */
export interface RaidDefinition {
  /** Unique identifier used for keying and save state. */
  readonly id: RaidId;
  /** Sports league this raid belongs to. */
  readonly league: RaidLeague;
  /** Display name shown prominently on the raid card. */
  readonly name: string;
  /** NFL/NBA/etc. week number (1-based). */
  readonly week: number;
  /** Calendar year of the season. */
  readonly season: number;
  /** Human-readable date string shown on the card. */
  readonly date: string;
  /** Number of real-world games in this slate. */
  readonly gameCount: number;
  /**
   * Window string shown on the card, e.g. "10:00 AM — 11:00 PM PST".
   * Purely display — no timezone parsing done at runtime.
   */
  readonly timeWindow: string;
  /** Entry fee in dollars deducted from the player's balance on raid start. */
  readonly entryFee: number;
  /** Total prize pot in dollars shown on the raid card. */
  readonly potSize: number;
  /** Maximum number of raiders allowed in this contest. */
  readonly maxRaiders: number;
  /** How many raiders have already entered (prototype: static value). */
  readonly currentRaiders: number;
  /** All game matchups included in this raid slate (e.g., ["TB@ATL", "CIN@CLE"]). */
  readonly games: readonly string[];
}

// ---------------------------------------------------------------------------
// Available raids
// ---------------------------------------------------------------------------

/**
 * All raids currently open for entry.
 *
 * NFL 2025 — Weeks 1 through 4. Each week is a distinct Sunday slate
 * with its own player pool and scoring timeline.
 */
export const AVAILABLE_RAIDS: readonly RaidDefinition[] = [
  // ── NFL 2025 — Week 1, Sunday All Day ────────────────────────────────────
  {
    id: 'nfl-2025-week1-sunday',
    league: 'NFL',
    name: 'SUNDAY ALL DAY',
    week: 1,
    season: 2025,
    date: 'Sunday, Sep 7, 2025',
    gameCount: 13,
    timeWindow: '10:00 AM — 11:00 PM PST',
    entryFee: 10,
    potSize: 200,
    maxRaiders: 20,
    currentRaiders: 14,
    games: ['TB@ATL', 'CIN@CLE', 'IND@MIA', 'LV@NE', 'ARI@NO', 'PIT@NYJ', 'WAS@NYG', 'JAX@CAR', 'DEN@TEN', 'SF@SEA', 'GB@DET', 'LAR@HOU', 'BAL@BUF'],
  },
  // ── NFL 2025 — Week 2, Sunday All Day + SNF ──────────────────────────────
  {
    id: 'nfl-2025-week2-sunday',
    league: 'NFL',
    name: 'WEEK 2 SUNDAY',
    week: 2,
    season: 2025,
    date: 'Sunday, Sep 14, 2025',
    gameCount: 13,
    timeWindow: '10:00 AM — 11:30 PM PST',
    entryFee: 15,
    potSize: 300,
    maxRaiders: 20,
    currentRaiders: 11,
    games: ['BAL@CLE', 'JAX@CIN', 'DET@CHI', 'DAL@NYG', 'PHI@KC', 'BUF@NYJ', 'NE@MIA', 'IND@DEN', 'CAR@ARI', 'LAR@TEN', 'SF@NO', 'SEA@PIT', 'ATL@MIN'],
  },
  // ── NFL 2025 — Week 3, Sunday All Day ───────────────────────────────────
  {
    id: 'nfl-2025-week3-sunday',
    league: 'NFL',
    name: 'WEEK 3 SUNDAY',
    week: 3,
    season: 2025,
    date: 'Sunday, Sep 21, 2025',
    gameCount: 14,
    timeWindow: '10:00 AM — 10:00 PM PST',
    entryFee: 15,
    potSize: 300,
    maxRaiders: 20,
    currentRaiders: 8,
    games: ['GB@CLE', 'IND@TEN', 'CIN@MIN', 'PIT@NE', 'PHI@LAR', 'TB@NYJ', 'WAS@LV', 'CAR@ATL', 'JAX@HOU', 'LAC@DEN', 'SEA@NO', 'CHI@DAL', 'SF@ARI', 'KC@NYG'],
  },
  // ── NFL 2025 — Week 4, Sunday All Day + Dublin ───────────────────────────
  {
    id: 'nfl-2025-week4-sunday',
    league: 'NFL',
    name: 'WEEK 4 SUNDAY',
    week: 4,
    season: 2025,
    date: 'Sunday, Sep 28, 2025',
    gameCount: 12,
    timeWindow: '6:30 AM — 10:00 PM PST',
    entryFee: 20,
    potSize: 400,
    maxRaiders: 20,
    currentRaiders: 6,
    games: ['MIN@PIT', 'WAS@ATL', 'NO@BUF', 'CLE@DET', 'CAR@NE', 'LAC@NYG', 'PHI@TB', 'TEN@HOU', 'IND@LAR', 'JAX@SF', 'BAL@KC', 'CHI@LV', 'GB@DAL'],
  },
] as const;
