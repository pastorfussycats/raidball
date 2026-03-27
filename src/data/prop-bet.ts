/**
 * @file prop-bet.ts
 * RaidBall — Shared prop-bet interface used across all NFL week data files.
 *
 * A PropBet is a pre-game over/under or yes/no wager on a specific player
 * performance stat. Prop bets are displayed on the loadout screen as optional
 * side challenges. Completing them during the raid awards bonus RP.
 *
 * This file defines the interface and helpers ONLY. Actual bet pools live in
 * the per-week data files (nfl-week2-prop-bets.ts, etc.) which import from here.
 *
 * Design contract:
 *   - ZERO PixiJS imports. Pure data, no side-effects.
 *   - All bet values are pre-computed from real game results — no runtime math.
 *   - Evaluation logic lives in the raid engine (Phase 5+); this file is data only.
 *   - Player ids must match the ids in the corresponding week's players file.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Prop Bets)
 *
 * @example
 * ```ts
 * import { pickRandomPropBets } from '../data/prop-bet';
 * import { NFL_WEEK2_PROP_BETS } from '../data/nfl-week2-prop-bets';
 *
 * const bets = pickRandomPropBets(NFL_WEEK2_PROP_BETS, 3);
 * ```
 */

// ---------------------------------------------------------------------------
// Prop bet definition
// ---------------------------------------------------------------------------

/** The type of prop bet wager. */
export type PropBetType =
  | 'PASSING_YARDS_OVER'    // QB passes for more than N yards
  | 'PASSING_YARDS_UNDER'   // QB passes for fewer than N yards
  | 'PASSING_TDS_OVER'      // QB throws more than N TDs
  | 'RUSHING_YARDS_OVER'    // RB/QB rushes for more than N yards
  | 'RECEIVING_YARDS_OVER'  // WR/TE records more than N receiving yards
  | 'RECEIVING_TDS_OVER'    // WR/TE scores more than N receiving TDs
  | 'RECEPTIONS_OVER'       // Player records more than N receptions
  | 'ANYTIME_TD'            // Player scores a TD at any point
  | 'MULTI_TD'              // Player scores 2+ TDs
  | 'FP_THRESHOLD';         // Player exceeds N fantasy points total

/** Difficulty tier — controls RP reward magnitude. */
export type PropBetDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

/**
 * A single pre-game prop bet on a specific player's performance.
 *
 * The `line` field is the over/under threshold (e.g. 249.5 yards).
 * For yes/no bets (ANYTIME_TD, MULTI_TD) the line is 0.5.
 * `actualResult` is the real-world outcome used to resolve the bet.
 * `hit` is true if the bet resolves in the player's favour.
 */
export interface PropBet {
  /** Unique identifier. */
  readonly id: string;
  /** NFL player id — must match a player in the corresponding week's file. */
  readonly playerId: string;
  /** Short display label (e.g. "Allen 250+ pass yds"). */
  readonly title: string;
  /** One-sentence description of the wager condition. */
  readonly description: string;
  /** The stat threshold (over/under line). Use 0.5 for yes/no props. */
  readonly line: number;
  /** What type of stat this bet covers. */
  readonly type: PropBetType;
  /** Real-world result value from the completed game. */
  readonly actualResult: number;
  /** Whether this prop bet hit (true = player covered / yes event occurred). */
  readonly hit: boolean;
  /** RP bonus awarded on completion during the raid. */
  readonly rpReward: number;
  /** Difficulty tier for visual emphasis in the UI. */
  readonly difficulty: PropBetDifficulty;
  /** Short week slug, e.g. 'nfl-week2-players'. Metadata only — no dynamic import. */
  readonly weekSlug: string;
  /** Loadout cost in Raid Points (1-4). Used for the armor slot budget. */
  readonly cost: number;
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

/**
 * Return `count` prop bets picked at random from a pool (without replacement).
 * Uses a Fisher-Yates partial shuffle for unbiased selection.
 *
 * If `count` exceeds the pool size, returns the entire pool shuffled.
 * Optionally filter to only bets that `hit` (for positive-reinforcement display).
 *
 * @param pool       - The full array of PropBet for this week.
 * @param count      - How many bets to return.
 * @param hitsOnly   - When true, only return bets where `hit === true`.
 * @returns A randomly-selected subset of PropBet objects.
 *
 * @example
 * ```ts
 * const bets = pickRandomPropBets(NFL_WEEK2_PROP_BETS, 3);
 * const winning = pickRandomPropBets(NFL_WEEK2_PROP_BETS, 3, true);
 * ```
 */
export function pickRandomPropBets(
  pool: readonly PropBet[],
  count: number,
  hitsOnly: boolean = false,
): readonly PropBet[] {
  const source = hitsOnly ? pool.filter((b) => b.hit) : [...pool];
  const copy = [...source];
  const n = Math.min(count, copy.length);

  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    const tmp = copy[i];
    if (tmp === undefined || copy[j] === undefined) continue;
    copy[i] = copy[j] as PropBet;
    copy[j] = tmp;
  }

  return copy.slice(0, n);
}
