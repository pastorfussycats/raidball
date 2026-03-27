/**
 * @file wave-generator.ts
 * Dynamic Wave Sequence Generator for RaidBall.
 *
 * Reads a week's total FP from the scoring timeline, estimates total hero damage,
 * and generates a wave sequence that fills a 12-hour raid window with escalating
 * mob waves ending in mini-bosses and a boss.
 *
 * The total mob HP pool equals the estimated total hero damage × a difficulty
 * multiplier, so harder raids require more FP to clear.
 *
 * spec: design/gdd/raid-arena.md §3.2 (wave management)
 */

import type { WaveConfig, MobType, RaidEngineConfig } from './raid-engine';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WaveGenConfig {
  /** Total FP expected across all scoring events for this raid. */
  totalExpectedFp: number;
  /** Difficulty multiplier: 0.3 = easy, 0.85 = normal, 0.9 = hard. */
  difficulty: number;
  /** Number of heroes in the raid. */
  heroCount: number;
  /** Base damage per hero per beat (legacy field, kept for compatibility). */
  heroBaseDamage: number;
  /** Average attack multiplier across heroes (legacy field). */
  avgAttackMultiplier: number;
  /** Raid duration in simulated seconds (legacy field). */
  raidDurationSeconds: number;
  /** Beat interval in seconds. */
  beatIntervalSeconds: number;
  /**
   * Multiplier converting FP to damage (must match NflEventGeneratorConfig).
   * Total hero damage = totalExpectedFp × fpToDamageFactor.
   * If omitted, falls back to the legacy heroBaseDamage×beats formula.
   */
  fpToDamageFactor?: number;
  /** Boss name for the final wave label. */
  bossName: string;
  /** Random seed text for variety (e.g., raid ID). */
  seed?: string;
}

// ---------------------------------------------------------------------------
// Mob HP pools from config (must match RaidEngineConfig defaults)
// ---------------------------------------------------------------------------

// These match the RaidEngineConfig values in test-timeline.ts.
// Heroes deal damage exclusively via NFL scoring events (FP × fpToDamageFactor).
// A typical week has ~200 total FP × factor 10 = ~2000 total damage budget.
const MOB_HP: Record<string, number> = {
  SMALL: 50,
  MEDIUM: 100,
  LARGE: 250,
  MINI_BOSS: 600,
};

// ---------------------------------------------------------------------------
// Wave templates — shuffled and cycled to build the sequence
// ---------------------------------------------------------------------------

interface WaveTemplate {
  mobType: MobType;
  count: number;
  hpTotal: number; // count × hp per mob
  phase: 'EARLY' | 'MID' | 'LATE';
}

const EARLY_TEMPLATES: readonly WaveTemplate[] = [
  { mobType: 'SMALL', count: 6,  hpTotal: 6  * MOB_HP['SMALL'],  phase: 'EARLY' },
  { mobType: 'SMALL', count: 8,  hpTotal: 8  * MOB_HP['SMALL'],  phase: 'EARLY' },
  { mobType: 'SMALL', count: 10, hpTotal: 10 * MOB_HP['SMALL'],  phase: 'EARLY' },
  { mobType: 'MEDIUM', count: 4, hpTotal: 4  * MOB_HP['MEDIUM'], phase: 'EARLY' },
  { mobType: 'MEDIUM', count: 6, hpTotal: 6  * MOB_HP['MEDIUM'], phase: 'EARLY' },
];

const MID_TEMPLATES: readonly WaveTemplate[] = [
  { mobType: 'MEDIUM', count: 8,  hpTotal: 8  * MOB_HP['MEDIUM'], phase: 'MID' },
  { mobType: 'MEDIUM', count: 10, hpTotal: 10 * MOB_HP['MEDIUM'], phase: 'MID' },
  { mobType: 'LARGE',  count: 2,  hpTotal: 2  * MOB_HP['LARGE'],  phase: 'MID' },
  { mobType: 'LARGE',  count: 3,  hpTotal: 3  * MOB_HP['LARGE'],  phase: 'MID' },
  { mobType: 'SMALL',  count: 16, hpTotal: 16 * MOB_HP['SMALL'],  phase: 'MID' },
  { mobType: 'MEDIUM', count: 12, hpTotal: 12 * MOB_HP['MEDIUM'], phase: 'MID' },
];

const LATE_TEMPLATES: readonly WaveTemplate[] = [
  { mobType: 'LARGE',     count: 4,  hpTotal: 4  * MOB_HP['LARGE'],     phase: 'LATE' },
  { mobType: 'MEDIUM',    count: 12, hpTotal: 12 * MOB_HP['MEDIUM'],     phase: 'LATE' },
  { mobType: 'MINI_BOSS', count: 1,  hpTotal: 1  * MOB_HP['MINI_BOSS'],  phase: 'LATE' },
  { mobType: 'MINI_BOSS', count: 2,  hpTotal: 2  * MOB_HP['MINI_BOSS'],  phase: 'LATE' },
  { mobType: 'LARGE',     count: 3,  hpTotal: 3  * MOB_HP['LARGE'],      phase: 'LATE' },
];

// ---------------------------------------------------------------------------
// Labels per mob type — rotated for variety
// ---------------------------------------------------------------------------

const LABELS: Record<string, readonly string[]> = {
  SMALL: [
    'Goblins skitter through the gate!',
    'A swarm of rats!',
    'Imp scouts appear!',
    'Cave bats descend!',
    'Goblin horde incoming!',
    'Skeletons shamble forward!',
  ],
  MEDIUM: [
    'Orc warriors charge!',
    'Armored orcs advance!',
    'Elite orc battalion!',
    'Bandit raiders appear!',
    'The King\'s guard!',
    'Undead soldiers march!',
  ],
  LARGE: [
    'Ogres lumber through the gate!',
    'A trio of trolls!',
    'War beasts unleashed!',
    'Stone golems awaken!',
  ],
  MINI_BOSS: [
    'The Pit Champion enters!',
    'Twin Wardens emerge!',
    'The Dark Knight appears!',
    'An Infernal Commander rises!',
  ],
};

// ---------------------------------------------------------------------------
// Simple seeded PRNG for deterministic wave variety
// ---------------------------------------------------------------------------

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

function seededShuffle<T>(arr: readonly T[], seed: number): T[] {
  const result = [...arr];
  let s = seed;
  for (let i = result.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) | 0;
    const j = Math.abs(s) % (i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/**
 * Generate a wave sequence for a raid.
 *
 * Algorithm:
 * 1. Estimate total hero damage over the raid duration.
 * 2. Calculate total mob HP pool = estimated damage × difficulty.
 * 3. Reserve ~15% of HP for boss + mini-bosses (finale).
 * 4. Fill remaining HP with early (30%) → mid (40%) → late (15%) waves.
 * 5. Append mini-boss + boss as the final 2-3 waves.
 */
export function generateWaveSequence(cfg: WaveGenConfig): readonly WaveConfig[] {
  const seed = simpleHash(cfg.seed ?? 'default');

  // Step 1: Estimate total hero damage.
  // When fpToDamageFactor is provided, damage comes exclusively from NFL scoring
  // events (FP × factor). The legacy heroBaseDamage×beats formula massively
  // overestimates damage in the FP-driven system, so we use the FP budget directly.
  let estimatedTotalDamage: number;
  if (cfg.fpToDamageFactor !== undefined && cfg.fpToDamageFactor > 0) {
    // FP-based system: totalFp × factor = total damage budget for the raid
    estimatedTotalDamage = cfg.totalExpectedFp * cfg.fpToDamageFactor;
  } else {
    // Legacy fallback: uniform heroBaseDamage per beat
    const totalBeats = Math.floor(cfg.raidDurationSeconds / cfg.beatIntervalSeconds);
    const damagePerBeat = cfg.heroCount * cfg.heroBaseDamage * cfg.avgAttackMultiplier;
    estimatedTotalDamage = damagePerBeat * totalBeats;
  }

  // Step 2: Total mob HP pool = estimated damage × difficulty.
  // Minimum of 3000 ensures at least 5–8 waves even when FP data is sparse
  // (sim-raiders, early prototype weeks, or zero-match loadouts).
  const totalMobHp = Math.max(3000, estimatedTotalDamage * cfg.difficulty);

  // Step 3: Reserve finale HP
  const finaleHpBudget = totalMobHp * 0.15;
  const bossHp = finaleHpBudget * 0.6;
  const miniBossHp = finaleHpBudget * 0.4;

  // Step 4: Fill waves for early/mid/late
  const earlyBudget = totalMobHp * 0.25;
  const midBudget = totalMobHp * 0.40;
  const lateBudget = totalMobHp * 0.20;

  const waves: WaveConfig[] = [];
  let labelCounters: Record<string, number> = { SMALL: 0, MEDIUM: 0, LARGE: 0, MINI_BOSS: 0 };

  function nextLabel(mobType: string): string {
    const pool = LABELS[mobType] ?? ['A new wave appears!'];
    const idx = (labelCounters[mobType] ?? 0) % pool.length;
    labelCounters[mobType] = (labelCounters[mobType] ?? 0) + 1;
    return pool[idx] ?? 'A new wave appears!';
  }

  function fillPhase(
    templates: readonly WaveTemplate[],
    budget: number,
  ): void {
    const shuffled = seededShuffle(templates, seed + waves.length);
    let remaining = budget;
    let idx = 0;
    while (remaining > 0 && idx < 100) { // safety cap
      const tmpl = shuffled[idx % shuffled.length]!;
      if (tmpl.hpTotal > remaining * 1.5) {
        // Template too big, skip to next
        idx++;
        if (idx >= shuffled.length * 2) break; // prevent infinite
        continue;
      }
      waves.push({
        mobType: tmpl.mobType,
        count: tmpl.count,
        label: nextLabel(tmpl.mobType),
      });
      remaining -= tmpl.hpTotal;
      idx++;
    }
  }

  fillPhase(EARLY_TEMPLATES, earlyBudget);
  fillPhase(MID_TEMPLATES, midBudget);
  fillPhase(LATE_TEMPLATES, lateBudget);

  // Step 5: Finale — 1 mini-boss wave, then the boss
  const mbCount = miniBossHp >= 5000 ? 2 : 1;
  waves.push({
    mobType: 'MINI_BOSS',
    count: mbCount,
    label: nextLabel('MINI_BOSS'),
  });

  waves.push({
    mobType: 'BOSS_MOB',
    count: 1,
    label: `${cfg.bossName} descends!`,
  });

  return waves;
}

/**
 * Calculate total FP from a week's scoring timeline.
 */
export function calculateTotalFp(timeline: ReadonlyMap<number, readonly { fp: number }[]>): number {
  let total = 0;
  for (const events of timeline.values()) {
    for (const e of events) {
      total += e.fp;
    }
  }
  return total;
}
