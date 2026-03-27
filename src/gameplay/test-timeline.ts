/**
 * @file test-timeline.ts
 * RaidBall — Default test configuration for the RaidEngine prototype.
 *
 * Provides a concrete RaidEngineConfig suitable for visual testing in the
 * RaidArenaScene. All values are sourced from the design documents:
 *
 *   - HP values: design/gdd/raid-arena.md §3.2, §3.5
 *   - RP awards: design/gdd/raid-arena.md §3.4
 *   - Beat interval: BEAT_INTERVAL_S = 3 (design/gdd/raid-arena.md §7)
 *   - Hero roster: design/gdd/raidball-hero-system.md §3.3
 *
 * Prototype HP values from task spec:
 *   - Hero HP:  300 (survivable with mob attack cadence at every 3 beats)
 *   - Small mob HP: 200
 *   - Boss HP: 2000
 *
 * To use with the real spec HP values or different waves, copy this object
 * and override the fields you need. Do NOT hardcode values directly in scene code.
 *
 * @example
 * ```ts
 * import { DEFAULT_RAID_CONFIG } from './test-timeline';
 * const engine = new RaidEngine(DEFAULT_RAID_CONFIG);
 * ```
 */

import type { RaidEngineConfig, HeroConfig, WaveConfig } from './raid-engine';

// ---------------------------------------------------------------------------
// Hero colors + labels (mirrors raid-arena-scene.ts visual palette)
// Indices 0–9 = melee (front row), 10–19 = ranged (back row)
// ---------------------------------------------------------------------------

const HERO_LABELS: readonly string[] = [
  'K', 'W', 'P', 'A', 'B', 'C', 'D', 'E', 'F', 'G', // melee 0–9
  'H', 'I', 'J', 'L', 'M', 'N', 'O', 'Q', 'R', 'S', // ranged 10–19
];

/**
 * Build the 20-hero config array.
 * Slot 0 = player-controlled hero (melee, index 0).
 * Slots 1–9 = AI melee heroes.
 * Slots 10–19 = AI ranged heroes.
 *
 * All heroes use HP of 300 for survivable gameplay with 90s mob attack interval.
 * Attack multipliers: melee = 1.2 (front-line bonus), ranged = 1.0 baseline.
 */
function buildHeroes(): HeroConfig[] {
  const heroes: HeroConfig[] = [];
  for (let i = 0; i < 20; i++) {
    const isMelee = i < 10;
    heroes.push({
      index: i,
      label: HERO_LABELS[i] ?? '?',
      maxHp: 300,
      attackMultiplier: isMelee ? 1.2 : 1.0,
      isPlayer: i === 0,
    });
  }
  return heroes;
}

// ---------------------------------------------------------------------------
// Wave sequence
// Prototype: 5 waves escalating from small to mixed mobs.
// design/gdd/raid-arena.md §3.2
// ---------------------------------------------------------------------------

const PROTOTYPE_WAVES: readonly WaveConfig[] = [
  // --- Early waves: small creatures warm up ---
  { mobType: 'SMALL', count: 6, label: 'Goblins skitter through the gate!' },
  { mobType: 'SMALL', count: 10, label: 'More goblins pour in!' },
  { mobType: 'MEDIUM', count: 6, label: 'Orc warriors charge!' },
  { mobType: 'SMALL', count: 12, label: 'A swarm of rats!' },
  // --- Mid waves: escalation ---
  { mobType: 'MEDIUM', count: 8, label: 'Armored orcs advance!' },
  { mobType: 'LARGE', count: 2, label: 'Ogres lumber through the gate!' },
  { mobType: 'MEDIUM', count: 10, label: 'Elite orc battalion!' },
  { mobType: 'LARGE', count: 3, label: 'A trio of trolls!' },
  // --- Late waves: getting serious ---
  { mobType: 'SMALL', count: 16, label: 'Goblin horde!' },
  { mobType: 'LARGE', count: 4, label: 'War beasts unleashed!' },
  { mobType: 'MINI_BOSS', count: 1, label: 'The Pit Champion enters!' },
  { mobType: 'MEDIUM', count: 12, label: 'The King\'s guard!' },
  // --- Finale ---
  { mobType: 'MINI_BOSS', count: 2, label: 'Twin Wardens emerge!' },
  { mobType: 'BOSS_MOB', count: 1, label: 'THE WARDEN descends!' },
];

// ---------------------------------------------------------------------------
// DEFAULT_RAID_CONFIG
// ---------------------------------------------------------------------------

/**
 * Default configuration for the prototype raid.
 *
 * HP values from task spec for visual testing:
 *   heroMaxHp = 50 (per hero)
 *   smallMobHp = 200
 *   mediumMobHp = 500 (not specified in task; scaled from design ratio)
 *   bossMaxHp  = 2000
 *
 * Beat interval: 3 seconds at 1x speed.
 */
export const DEFAULT_RAID_CONFIG: RaidEngineConfig = {
  heroes: buildHeroes(),
  waves: PROTOTYPE_WAVES,

  // Boss HP — ~15% of FP damage budget (~300 dmg); boss should fall on a solid FP week
  bossMaxHp: 1500,

  // Beat interval: 30 NFL-seconds per beat. 43200 / 30 = 1440 total beats.
  // At 1x: one beat every 30 real seconds. At 20x: one beat every 1.5 real seconds.
  beatIntervalSeconds: 30,

  // Mob attack tick: every 150 NFL-seconds (every 5 beats) — deliberate, punchy attacks
  mobAttackIntervalSeconds: 150,

  // Hero base damage per beat — tuned so 20 heroes clear a 200 HP small mob
  // in roughly 2 beats for snappy visual feedback.
  // Formula: heroBaseDamage * avgMultiplier * heroCount / mobHp ≈ beats to clear
  // 5 * 1.1 * 20 / 200 ≈ 0.55 waves cleared per beat → ~2 beats
  heroBaseDamage: 5,

  // Mob HP — calibrated for FP-driven damage (heroes attack via NFL scoring only).
  // Typical week: ~200 total FP × factor 10 = ~2,000 total damage budget.
  // Waves absorb ~75% (~1,500), boss ~15% (~300), overhead 10%.
  // Scale: 1 PAT (1 FP = 10 dmg) kills a SMALL, 1 TD (6 FP = 60 dmg) kills a MEDIUM.
  smallMobHp: 50,
  mediumMobHp: 100,
  largeMobHp: 250,
  miniBossHp: 600,

  // Mob attack damage per tick — heroes have 300 HP, attacks every 150 NFL-seconds.
  // A mini-boss needs ~6 attacks to threaten a hero; death is avoidable via good weeks.
  smallMobDamage: 5,
  mediumDamage: 12,
  largeDamage: 25,
  miniBossDamage: 50,

  // Boss rage damage per tick
  bossDamagePerTick: 20,

  // RP awards per kill
  rpKillSmall: 5,
  rpKillMedium: 12,
  rpKillLarge: 25,
  rpKillMiniBoss: 50,
  rpKillStreak: 10,
  rpSurvivalPerBeat: 1,
  rpBossLowHpBonus: 2,

  // Death / respawn (design/gdd/raid-arena.md §3.5)
  respawnBeatsFirst: 2,
  respawnBeatsSubsequent: 3,
  respawnHpFraction: 0.5,
};
