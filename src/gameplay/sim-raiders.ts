/**
 * @file sim-raiders.ts
 * RaidBall — ISimRaider interface and the NFL-player-backed implementation.
 *
 * A "sim raider" is the object the RaidArenaScene tracks alongside a hero
 * slot. It exposes enough context to build the RaidResults screen after the
 * raid ends: which NFL player (or hero) occupied the slot, their row
 * placement, and the FP/RP they contributed.
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — per-hero tracking)
 *   - design/gdd/raidball-hero-system.md §3.3 (20-Hero Roster)
 *
 * Design contract:
 *   - ZERO PixiJS imports.
 *   - ISimRaider is a pure data interface — no simulation logic here.
 *   - RaidArenaScene owns the array and cross-references with engine.heroes
 *     at raid end to build RaidResults.
 *
 * @example
 * ```ts
 * import type { ISimRaider } from './sim-raiders';
 * import { makeNflSimRaider, makeHeroSimRaider } from './sim-raiders';
 *
 * const raiders: ISimRaider[] = [];
 * raiders.push(makeHeroSimRaider(0, 'WL', hero));
 * raiders.push(makeNflSimRaider(10, player));
 * ```
 */

import type { NflPlayer } from '../data/nfl-players';

// ---------------------------------------------------------------------------
// ISimRaider
// ---------------------------------------------------------------------------

/**
 * Descriptor for one occupant of a raid slot.
 *
 * Implemented by hero slots and NFL-player-backed AI slots alike.
 * At raid end, RaidArenaScene iterates this array and cross-references
 * `heroIndex` with engine.heroes to snapshot FP / RP.
 */
export interface ISimRaider {
  /**
   * The global hero index (0–19) this sim raider maps to in the RaidEngine.
   * 0–9 = melee arc, 10–19 = ranged arc.
   */
  readonly heroIndex: number;

  /** Display label for the slot (1–3 chars, e.g. "QB", "WL", "RB"). */
  readonly label: string;

  /**
   * Human-readable name for the results screen.
   * Hero slots use the hero name; NFL slots use the player's full display name.
   */
  readonly displayName: string;

  /**
   * Row placement in the arena.
   * MELEE occupies arc indices 0–9; RANGED occupies arc indices 10–19.
   */
  readonly row: 'MELEE' | 'RANGED';

  /**
   * True if this is the player-controlled hero (heroIndex === 0 for MELEE or
   * heroIndex === 10 for RANGED per Q4 approved rule).
   */
  readonly isPlayer: boolean;

  /**
   * The NFL player backing this slot, or undefined for the player hero.
   * Used by the results screen to show salary cost alongside performance.
   */
  readonly nflPlayer: NflPlayer | undefined;

  /** Hero class name (e.g., "Warlord", "Cleric"). */
  readonly heroClass?: string;

  /** Full weapon slot loadout (NFL players drafted). */
  readonly weaponSlots?: readonly NflPlayer[];

  /** Full armor slot loadout (prop bets or placeholder). */
  readonly armorSlots?: readonly string[];

  /** Total points spent on loadout. */
  readonly pointsSpent?: number;
}

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

/**
 * Create an ISimRaider for the player-controlled hero slot.
 *
 * Per Q4 approved rule:
 *   MELEE hero → heroIndex 0
 *   RANGED hero → heroIndex 10
 *
 * @param heroIndex  - 0 (MELEE) or 10 (RANGED).
 * @param label      - Short display label (e.g. "WL", "PA").
 * @param heroName   - Full hero name for the results screen.
 * @param row        - Arc row the hero occupies.
 *
 * @example
 * ```ts
 * const playerRaider = makeHeroSimRaider(0, 'WL', 'Warlord', 'MELEE');
 * ```
 */
export function makeHeroSimRaider(
  heroIndex: number,
  label: string,
  heroName: string,
  row: 'MELEE' | 'RANGED',
): ISimRaider {
  return {
    heroIndex,
    label,
    displayName: heroName,
    row,
    isPlayer: true,
    nflPlayer: undefined,
  };
}

/**
 * Create an ISimRaider for an NFL-player-backed AI slot.
 *
 * The heroIndex is assigned sequentially by the arena scene when building
 * the raider array from the loadout.
 *
 * @param heroIndex - Global slot index in the engine (0–19).
 * @param player    - The NflPlayer assigned to this slot.
 *
 * @example
 * ```ts
 * const raider = makeNflSimRaider(1, mahomesPlayer);
 * ```
 */
export function makeNflSimRaider(heroIndex: number, player: NflPlayer): ISimRaider {
  return {
    heroIndex,
    label: player.position,
    displayName: player.name,
    row: player.row,
    isPlayer: false,
    nflPlayer: player,
  };
}
