/**
 * @file quest-pool.ts
 * RaidBall — Loadout quest / challenge pool.
 *
 * Quests are optional draft challenges shown on the loadout screen. Completing
 * a quest during the raid awards bonus RP. They are purely informational at
 * loadout time; evaluation happens in the raid engine (Phase 5+).
 *
 * For Phase 4 (loadout screen), this file provides:
 *   - The quest data pool to display as flavour / goals.
 *   - A helper to pick a random subset for display.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §4 (Meta Objectives / Quest Hooks)
 *
 * @example
 * ```ts
 * import { pickRandomQuests } from '../data/quest-pool';
 *
 * const quests = pickRandomQuests(3); // pick 3 for the current loadout screen
 * ```
 */

// ---------------------------------------------------------------------------
// Quest definition
// ---------------------------------------------------------------------------

/** Quest difficulty tier — controls how large the RP reward is. */
export type QuestDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

/** A single optional raid challenge. */
export interface QuestDefinition {
  /** Unique identifier. */
  readonly id: string;
  /** Short challenge label shown in the loadout UI. */
  readonly title: string;
  /** One-sentence description of the win condition. */
  readonly description: string;
  /** RP bonus awarded on completion. */
  readonly rpReward: number;
  /** Difficulty tier for visual emphasis. */
  readonly difficulty: QuestDifficulty;
}

// ---------------------------------------------------------------------------
// Quest pool
// ---------------------------------------------------------------------------

/**
 * Full pool of optional raid quests.
 *
 * A random subset of 3 is surfaced on each loadout screen visit.
 * RP rewards are calibrated to design/gdd/raid-arena.md §3.4 (Dual Point System).
 */
export const QUEST_POOL: readonly QuestDefinition[] = [
  // ── EASY ─────────────────────────────────────────────────────────────────
  {
    id: 'survive_wave1',
    title: 'Wave 1 Clear',
    description: 'Survive the first wave without losing a hero.',
    rpReward: 10,
    difficulty: 'EASY',
  },
  {
    id: 'kill_streak_3',
    title: 'Triple Threat',
    description: 'Kill 3 mobs in a single beat.',
    rpReward: 12,
    difficulty: 'EASY',
  },
  {
    id: 'full_team',
    title: 'Full Roster',
    description: 'Enter the raid with all 20 slots filled.',
    rpReward: 8,
    difficulty: 'EASY',
  },
  {
    id: 'budget_20',
    title: 'Exact Change',
    description: 'Spend exactly 20 budget points on your roster.',
    rpReward: 15,
    difficulty: 'EASY',
  },

  // ── MEDIUM ───────────────────────────────────────────────────────────────
  {
    id: 'no_deaths_wave2',
    title: 'Iron Raiders',
    description: 'Reach Wave 3 with zero hero deaths.',
    rpReward: 25,
    difficulty: 'MEDIUM',
  },
  {
    id: 'boss_half_hp',
    title: 'Boss Buster',
    description: 'Reduce the boss to 50% HP before Wave 3 ends.',
    rpReward: 30,
    difficulty: 'MEDIUM',
  },
  {
    id: 'five_stars',
    title: 'Star Power',
    description: 'Field at least two STAR-tier players.',
    rpReward: 20,
    difficulty: 'MEDIUM',
  },
  {
    id: 'mixed_roster',
    title: 'Balanced Attack',
    description: 'Fill at least 4 melee slots and 4 ranged slots.',
    rpReward: 18,
    difficulty: 'MEDIUM',
  },
  {
    id: 'no_rookies',
    title: 'Veterans Only',
    description: 'Use zero ROOKIE-tier players.',
    rpReward: 22,
    difficulty: 'MEDIUM',
  },

  // ── HARD ─────────────────────────────────────────────────────────────────
  {
    id: 'speed_run',
    title: 'Speed Demon',
    description: 'Defeat the boss in under 3 minutes.',
    rpReward: 50,
    difficulty: 'HARD',
  },
  {
    id: 'no_respawn',
    title: 'Permadeath',
    description: 'Complete the raid with no hero respawning.',
    rpReward: 60,
    difficulty: 'HARD',
  },
  {
    id: 'budget_run',
    title: 'Budget Raid',
    description: 'Complete the raid spending 10 or fewer budget points.',
    rpReward: 55,
    difficulty: 'HARD',
  },
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Return `count` quests picked at random from the pool (without replacement).
 * If `count` exceeds the pool size, returns the entire pool shuffled.
 *
 * Uses a Fisher-Yates partial shuffle so selection is unbiased.
 *
 * @param count - Number of quests to return.
 * @returns Array of randomly selected QuestDefinition objects.
 *
 * @example
 * ```ts
 * const selected = pickRandomQuests(3);
 * ```
 */
export function pickRandomQuests(count: number): readonly QuestDefinition[] {
  const pool = [...QUEST_POOL];
  const n = Math.min(count, pool.length);

  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    // Swap pool[i] and pool[j]
    const tmp = pool[i];
    if (tmp === undefined || pool[j] === undefined) continue;
    pool[i] = pool[j] as QuestDefinition;
    pool[j] = tmp;
  }

  return pool.slice(0, n);
}
