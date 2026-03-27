/**
 * @file loadout-system.ts
 * RaidBall — Pure loadout validation and budget management.
 *
 * Zero PixiJS imports. Pure TypeScript simulation of loadout rules.
 * The LoadoutScene calls these helpers and does NOT own the business logic.
 *
 * Rules (from approved architecture):
 *   - Budget cap: 20 points total.
 *   - Hero slot (slot 0) is always the player's chosen hero and is FREE.
 *   - AI slots 1–19 each have a slot cap that filters available players.
 *   - Clicking a player assigns them at their fixed cost.
 *   - Hero + at least 0 NFL players = valid (hero alone is fine).
 *   - Unspent budget is fine — shown as "X points remaining".
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3.2 (Budget / Salary Cap)
 *
 * @example
 * ```ts
 * import { LoadoutSystem } from '../gameplay/loadout-system';
 *
 * const system = new LoadoutSystem();
 * system.selectHero(HERO_ROSTER[0]);
 * system.assignPlayer(1, nflPlayerById('mahomes')!);
 * system.assignPlayer(2, nflPlayerById('henry')!);
 * const loadout = system.buildLoadout();
 * ```
 */

import type { HeroDefinition, LoadoutData, SlotAssignment, SlotKind } from '../data/hero-roster';
import type { NflPlayer } from '../data/nfl-players';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Total budget points available per loadout. */
export const BUDGET_CAP = 20;

/** Total number of slots (hero + AI). */
export const SLOT_COUNT = 20;

/** Slot index reserved for the player hero. */
export const HERO_SLOT_INDEX = 0;

/**
 * Slot cost caps indexed by slot position (0-based).
 * Slot 0 is the player hero — cap is irrelevant (it's always free).
 * Caps graduate from 6 (elite slots) down to 2 (budget slots).
 *
 * Distribution (19 AI slots):
 *   Slots  1– 2 : cap 6  (elite)
 *   Slots  3– 6 : cap 4  (solid)
 *   Slots  7–12 : cap 3  (mid)
 *   Slots 13–19 : cap 2  (budget)
 */
export const SLOT_CAPS: readonly number[] = [
  0, // slot 0: hero (free, cap unused)
  6, 6,           // slots 1–2
  4, 4, 4, 4,     // slots 3–6
  3, 3, 3, 3, 3, 3, // slots 7–12
  2, 2, 2, 2, 2, 2, 2, // slots 13–19
];

// ---------------------------------------------------------------------------
// Mutable state
// ---------------------------------------------------------------------------

/** Internal mutable record for one AI slot. */
interface SlotState {
  nflPlayer: NflPlayer | null;
}

// ---------------------------------------------------------------------------
// LoadoutSystem
// ---------------------------------------------------------------------------

/**
 * Manages the player's in-progress loadout.
 *
 * Mutating methods return `void` — call `getSnapshot()` to read state.
 * This class is instantiated once per loadout screen visit and discarded.
 */
export class LoadoutSystem {
  private _hero: HeroDefinition | null = null;
  private readonly _slots: SlotState[];

  constructor() {
    this._slots = Array.from({ length: SLOT_COUNT }, () => ({ nflPlayer: null }));
  }

  // -------------------------------------------------------------------------
  // Mutations
  // -------------------------------------------------------------------------

  /**
   * Set the player hero. Replaces any prior selection.
   *
   * @param hero - Hero definition from HERO_ROSTER.
   */
  selectHero(hero: HeroDefinition): void {
    this._hero = hero;
  }

  /**
   * Assign an NFL player to a slot.
   *
   * Validates:
   *   - slotIndex must be 1–19.
   *   - Player cost must be within the slot's cap.
   *   - Assigning must not push totalCost above BUDGET_CAP.
   *
   * Returns `true` on success, `false` if any constraint is violated.
   *
   * @param slotIndex - Target slot index (1–19).
   * @param player - The NflPlayer to assign.
   *
   * @example
   * ```ts
   * const ok = system.assignPlayer(1, mahomes); // false if too expensive
   * ```
   */
  assignPlayer(slotIndex: number, player: NflPlayer): boolean {
    if (slotIndex < 1 || slotIndex >= SLOT_COUNT) return false;

    const cap = SLOT_CAPS[slotIndex] ?? 0;
    if (player.cost > cap) return false;

    // Cost budget check: subtract existing assignment's cost first
    const currentSlot = this._slots[slotIndex];
    const existingCost = currentSlot?.nflPlayer?.cost ?? 0;
    const newTotal = this._totalNflCost() - existingCost + player.cost;
    if (newTotal > BUDGET_CAP) return false;

    if (currentSlot !== undefined) {
      currentSlot.nflPlayer = player;
    }
    return true;
  }

  /**
   * Remove the NFL player from a slot, freeing that budget.
   *
   * @param slotIndex - Target slot index (1–19).
   */
  clearSlot(slotIndex: number): void {
    if (slotIndex < 1 || slotIndex >= SLOT_COUNT) return;
    const slot = this._slots[slotIndex];
    if (slot !== undefined) {
      slot.nflPlayer = null;
    }
  }

  // -------------------------------------------------------------------------
  // Read-only queries
  // -------------------------------------------------------------------------

  /** Currently selected hero, or null if none chosen yet. */
  get hero(): HeroDefinition | null {
    return this._hero;
  }

  /** Total cost spent on NFL player slots (hero is free). */
  get totalCost(): number {
    return this._totalNflCost();
  }

  /** Remaining budget (BUDGET_CAP − totalCost). Always >= 0 after validation. */
  get remainingBudget(): number {
    return BUDGET_CAP - this._totalNflCost();
  }

  /**
   * True when budget exactly equals zero (spent it all).
   * Controls the gold "0 points remaining" display.
   */
  get isExactSpend(): boolean {
    return this.remainingBudget === 0;
  }

  /**
   * True when the loadout is valid and a raid can begin.
   * Valid = hero selected + budget not exceeded (NFL slots may be empty).
   */
  get isValid(): boolean {
    return this._hero !== null && this._totalNflCost() <= BUDGET_CAP;
  }

  /**
   * Return the NflPlayer assigned to `slotIndex`, or null if empty.
   *
   * @param slotIndex - Slot 0–19.
   */
  getSlotPlayer(slotIndex: number): NflPlayer | null {
    if (slotIndex === HERO_SLOT_INDEX) return null; // hero slot, not an NFL slot
    return this._slots[slotIndex]?.nflPlayer ?? null;
  }

  /**
   * Return the cap for a given slot (0 for slot 0 hero slot).
   *
   * @param slotIndex - Slot 0–19.
   */
  getSlotCap(slotIndex: number): number {
    return SLOT_CAPS[slotIndex] ?? 0;
  }

  // -------------------------------------------------------------------------
  // Build final loadout
  // -------------------------------------------------------------------------

  /**
   * Assemble a validated LoadoutData bag from current state.
   * Throws if `isValid` is false (caller must check first).
   *
   * @returns Immutable LoadoutData ready for RaidArenaScene.
   *
   * @example
   * ```ts
   * if (system.isValid) {
   *   const loadout = system.buildLoadout();
   *   manager.replace(new RaidArenaScene(app, loadout));
   * }
   * ```
   */
  buildLoadout(): LoadoutData {
    if (this._hero === null) {
      throw new Error('LoadoutSystem.buildLoadout: no hero selected');
    }

    const assignments: SlotAssignment[] = [];
    for (let i = 1; i < SLOT_COUNT; i++) {
      const slot = this._slots[i];
      if (slot?.nflPlayer !== null && slot?.nflPlayer !== undefined) {
        const weaponSlotCount = this._hero?.slotConfig.weapon.length ?? 0;
        const kind: SlotKind = (i - 1) < weaponSlotCount ? 'weapon' : 'quest';
        assignments.push({
          kind,
          slotIndex: i - 1,
          entityId: slot.nflPlayer.id,
          costPaid: slot.nflPlayer.cost,
        });
      }
    }

    return {
      hero: this._hero,
      slots: assignments,
      totalCost: this._totalNflCost(),
    };
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private _totalNflCost(): number {
    let total = 0;
    for (const slot of this._slots) {
      total += slot.nflPlayer?.cost ?? 0;
    }
    return total;
  }
}
