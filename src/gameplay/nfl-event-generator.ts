/**
 * @file nfl-event-generator.ts
 * RaidBall — NFL timeline event generator.
 *
 * Converts the curated NFL_SCORING_TIMELINE (real play-by-play data) into a
 * beat-indexed Map that the RaidArenaScene injects into the engine each beat.
 *
 * Time compression:
 *   Real NFL Sunday = 3600s (4 × 15 min quarters)
 *   Raid duration   = 180s
 *   Compress factor = 0.05  (imported from nfl-scoring-timeline.ts)
 *
 *   raidTimeS = Math.round(realNflTimeS × COMPRESS_FACTOR)
 *   beat      = Math.ceil(raidTimeS / beatIntervalSeconds)
 *
 * Each timeline event is mapped to the raider whose nflPlayer.id matches
 * the play's playerId. If no raider matches (the player is not in the loadout),
 * the event is dropped silently — this is intentional: only drafted players
 * generate FP in the raid.
 *
 * The timeline IS the primary attack source. Fantasy points ARE weapon damage.
 * The existing engine heroBaseDamage provides a small passive background tick;
 * timeline events are the headline damage vector.
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — FP as damage)
 *   - design/gdd/raidball-hero-system.md §3.3 (NFL Player Pool)
 *
 * Design contract:
 *   - ZERO PixiJS imports. Pure TypeScript, no side-effects.
 *   - All tuning values come from NflEventGeneratorConfig (never hardcoded).
 *   - ScoringEvent is defined in raid-engine.ts and imported from there.
 *     Dependency direction: nfl-event-generator → raid-engine (never reverse).
 *   - The generator is stateless after construction; call generate() once.
 *   - Unmatched player ids are silently dropped (graceful degradation).
 *
 * @example
 * ```ts
 * import { NflEventGenerator } from './nfl-event-generator';
 *
 * const gen = new NflEventGenerator({ totalBeats: 60, fpToDamageFactor: 10, beatIntervalSeconds: 3 });
 * const timeline = gen.generate(raiders);
 * // timeline.get(3) → NflTimelineEvent[] for beat 3
 * ```
 */

import type { ISimRaider } from './sim-raiders';
import type { ScoreEvent } from './raid-engine';
import {
  NFL_SCORING_TIMELINE,
  sundayTimeToBeat,
} from '../data/nfl-scoring-timeline';

// ---------------------------------------------------------------------------
// Re-export ScoreEvent so callers can import it from one place if needed
// ---------------------------------------------------------------------------

export type { ScoreEvent };

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * A single NFL play that occurred during a beat.
 *
 * FP is the fight-point value of the play (e.g. 6 for a TD, 1 for a PAT).
 * Damage = Math.floor(fp * fpToDamageFactor).
 */
export interface NflTimelineEvent {
  /** Beat number this event fires on (1-based). */
  readonly beat: number;
  /** Hero index the FP is awarded to. */
  readonly heroIndex: number;
  /** Human-readable player name for the event feed. */
  readonly playerName: string;
  /** NFL position abbreviation. */
  readonly position: string;
  /** FP value of the play. */
  readonly fp: number;
  /** Damage dealt to the current target (mob or boss). */
  readonly damage: number;
  /** Short description for the ScoreEvent feed (e.g. "Mahomes TD pass +6 FP"). */
  readonly description: string;
  /** Whether the play targets the boss directly (vs. current mob). */
  readonly targetsBoss: boolean;
}

/** Configuration for the event generator. */
export interface NflEventGeneratorConfig {
  /**
   * Total number of beats in the raid (used to clamp events that compress past
   * the end of the raid). Must match beatIntervalSeconds × raid duration.
   */
  readonly totalBeats: number;

  /**
   * Multiplier applied to FP to produce damage: damage = Math.floor(fp * factor).
   * Approved value: 10 (i.e. 6 FP TD = 60 damage).
   */
  readonly fpToDamageFactor: number;

  /**
   * Seconds per beat — used to convert compressed raid time to beat number.
   * Must match RaidEngineConfig.beatIntervalSeconds (default: 3).
   */
  readonly beatIntervalSeconds: number;

  /**
   * Optional scoring timeline override. When provided, this is used instead
   * of the default NFL_SCORING_TIMELINE (Week 1). Pass the correct week's
   * timeline data here.
   */
  readonly scoringTimeline?: readonly import('../data/nfl-scoring-timeline').NflScoringPlay[];
}

// ---------------------------------------------------------------------------
// NflEventGenerator
// ---------------------------------------------------------------------------

/**
 * Generates a deterministic raid timeline from the real NFL_SCORING_TIMELINE.
 *
 * Each play in the curated timeline is:
 *   1. Compressed from real NFL game time (0–3600s) to raid time (0–180s).
 *   2. Mapped to a beat number (beat = ceil(raidTimeS / beatIntervalSeconds)).
 *   3. Matched to a raider by nflPlayer.id === play.playerId.
 *   4. Converted to NflTimelineEvent with damage = floor(fp × fpToDamageFactor).
 *
 * Events whose playerId is not in the current loadout are dropped silently.
 * Events whose beat exceeds totalBeats are clamped to totalBeats.
 *
 * @example
 * ```ts
 * const gen = new NflEventGenerator({ totalBeats: 60, fpToDamageFactor: 10, beatIntervalSeconds: 3 });
 * const timeline = gen.generate(raiders);
 * // In scene update when engine fires onBeat:
 * const events = timeline.get(beatNumber) ?? [];
 * for (const e of events) engine.applyTimelineEvent(e);
 * ```
 */
export class NflEventGenerator {
  private readonly _cfg: NflEventGeneratorConfig;

  /**
   * @param config - All tuning values. No gameplay values hardcoded.
   */
  constructor(config: NflEventGeneratorConfig) {
    this._cfg = config;
  }

  /**
   * Generate the full raid timeline from the real NFL scoring data.
   *
   * @param raiders - The array of ISimRaider for this raid. Only raiders whose
   *                  nflPlayer.id appears in NFL_SCORING_TIMELINE will produce
   *                  timeline events. The player hero slot never generates
   *                  timeline events (isPlayer = true slots are skipped).
   * @returns A Map from beat number (1-based) to the list of events that beat.
   *
   * @example
   * ```ts
   * const timeline = gen.generate(raiders);
   * const beat3Events = timeline.get(3) ?? [];
   * ```
   */
  generate(raiders: readonly ISimRaider[]): Map<number, NflTimelineEvent[]> {
    const timeline = new Map<number, NflTimelineEvent[]>();

    // Build a fast lookup: nflPlayer.id → raider
    // Maps ALL drafted players (from weaponSlots) to their raider, not just the primary
    const raidersById = new Map<string, ISimRaider>();
    for (const raider of raiders) {
      // Map all weapon slot players to this raider
      if (raider.weaponSlots !== undefined) {
        for (const wp of raider.weaponSlots) {
          raidersById.set(wp.id, raider);
        }
      }
      // Also map the primary nflPlayer (for the player hero who doesn't use weaponSlots)
      if (raider.nflPlayer !== undefined && !raidersById.has(raider.nflPlayer.id)) {
        raidersById.set(raider.nflPlayer.id, raider);
      }
    }

    // Nothing to do if no NFL-player-backed slots are in the loadout
    if (raidersById.size === 0) return timeline;

    const { totalBeats, fpToDamageFactor, beatIntervalSeconds } = this._cfg;

    const scoringData = this._cfg.scoringTimeline ?? NFL_SCORING_TIMELINE;
    for (const play of scoringData) {
      // Look up the raider for this play's player
      const raider = raidersById.get(play.playerId);
      if (raider === undefined) {
        // This player is not in the current loadout — drop silently
        continue;
      }

      // Convert real game time → beat number (with game slot offset for Sunday schedule)
      const rawBeat = sundayTimeToBeat(play.realNflTimeS, beatIntervalSeconds, play.gameId);
      // Clamp to raid length (late Q4 events all land on the final beat)
      const beat = Math.min(rawBeat, totalBeats);

      const damage = Math.floor(play.fp * fpToDamageFactor);

      const event: NflTimelineEvent = {
        beat,
        heroIndex: raider.heroIndex,
        playerName: raider.nflPlayer?.name ?? raider.displayName,
        position: raider.label,
        fp: play.fp,
        damage,
        description: `${raider.displayName} — ${play.description} (+${play.fp} FP, ${damage} dmg)`,
        targetsBoss: play.targetsBoss,
      };

      // Append to the beat bucket
      let bucket = timeline.get(beat);
      if (bucket === undefined) {
        bucket = [];
        timeline.set(beat, bucket);
      }
      bucket.push(event);
    }

    return timeline;
  }
}

// ---------------------------------------------------------------------------
// Default generator config
// ---------------------------------------------------------------------------

/**
 * Default NflEventGeneratorConfig values.
 *
 * fpToDamageFactor:   10  (6 FP TD = 60 damage, approved Q3)
 * beatIntervalSeconds: 3  (must match RaidEngineConfig.beatIntervalSeconds)
 * totalBeats:         60  (180s raid / 3s per beat)
 */
/**
 * Default config for a 12-hour NFL Sunday raid.
 * 43,200 NFL-seconds / 30s per beat = 1,440 total beats.
 */
export const DEFAULT_NFL_GENERATOR_CONFIG: NflEventGeneratorConfig = {
  totalBeats: 1440,
  fpToDamageFactor: 10,
  beatIntervalSeconds: 30,
};
