/**
 * @file loadout-system.test.ts
 * Unit tests for LoadoutSystem — budget enforcement, slot caps, and buildLoadout shape.
 *
 * Covers:
 *   - Budget enforcement (total cost never exceeds BUDGET_CAP = 20)
 *   - Slot cap enforcement (player cost cannot exceed that slot's cap)
 *   - Validation flags (isValid, isExactSpend, remainingBudget)
 *   - buildLoadout() output shape and kind assignment
 *   - Edge cases: empty slots, zero-cost, slot 0 rejection, boundary indices
 *   - Hero roster: each hero's slot caps sum to >= 20 (totalMaxCapacity)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  LoadoutSystem,
  BUDGET_CAP,
  SLOT_COUNT,
  SLOT_CAPS,
  HERO_SLOT_INDEX,
} from '@/gameplay/loadout-system';
import { HERO_ROSTER } from '@/data/hero-roster';
import type { NflPlayer } from '@/data/nfl-players';

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

/** Make a minimal NflPlayer stub with a given cost. */
function makePlayer(id: string, cost: number): NflPlayer {
  return {
    id,
    name: `Player ${id}`,
    position: 'QB',
    team: 'TST',
    cost,
    byeWeek: 7,
    tier: 'PRO',
    row: 'RANGED',
    game: 'TST vs OPP',
    projectedFp: cost * 3,
  } as NflPlayer;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

describe('LoadoutSystem — constants', () => {
  it('BUDGET_CAP is 20', () => {
    expect(BUDGET_CAP).toBe(20);
  });

  it('SLOT_COUNT is 20', () => {
    expect(SLOT_COUNT).toBe(20);
  });

  it('HERO_SLOT_INDEX is 0', () => {
    expect(HERO_SLOT_INDEX).toBe(0);
  });

  it('SLOT_CAPS has exactly SLOT_COUNT entries', () => {
    expect(SLOT_CAPS.length).toBe(SLOT_COUNT);
  });

  it('slot 0 cap is 0 (hero slot, unused)', () => {
    expect(SLOT_CAPS[0]).toBe(0);
  });

  it('slots 1-2 have cap 6 (elite)', () => {
    expect(SLOT_CAPS[1]).toBe(6);
    expect(SLOT_CAPS[2]).toBe(6);
  });

  it('slots 3-6 have cap 4 (solid)', () => {
    for (let i = 3; i <= 6; i++) {
      expect(SLOT_CAPS[i], `slot ${i}`).toBe(4);
    }
  });

  it('slots 7-12 have cap 3 (mid)', () => {
    for (let i = 7; i <= 12; i++) {
      expect(SLOT_CAPS[i], `slot ${i}`).toBe(3);
    }
  });

  it('slots 13-19 have cap 2 (budget)', () => {
    for (let i = 13; i <= 19; i++) {
      expect(SLOT_CAPS[i], `slot ${i}`).toBe(2);
    }
  });
});

// ---------------------------------------------------------------------------
// Hero selection
// ---------------------------------------------------------------------------

describe('LoadoutSystem — hero selection', () => {
  let system: LoadoutSystem;

  beforeEach(() => {
    system = new LoadoutSystem();
  });

  it('hero is null before selection', () => {
    expect(system.hero).toBeNull();
  });

  it('selectHero sets the hero', () => {
    const warlord = HERO_ROSTER[0]!;
    system.selectHero(warlord);
    expect(system.hero).toBe(warlord);
  });

  it('selectHero replaces a prior selection', () => {
    const warlord = HERO_ROSTER[0]!;
    const paladin = HERO_ROSTER[1]!;
    system.selectHero(warlord);
    system.selectHero(paladin);
    expect(system.hero?.id).toBe('paladin');
  });

  it('isValid is false without a hero selected', () => {
    expect(system.isValid).toBe(false);
  });

  it('isValid is true once a hero is selected (no NFL players needed)', () => {
    system.selectHero(HERO_ROSTER[0]!);
    expect(system.isValid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Budget enforcement
// ---------------------------------------------------------------------------

describe('LoadoutSystem — budget enforcement', () => {
  let system: LoadoutSystem;

  beforeEach(() => {
    system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!); // Warlord
  });

  it('totalCost is 0 with no players assigned', () => {
    expect(system.totalCost).toBe(0);
  });

  it('remainingBudget equals BUDGET_CAP with no players assigned', () => {
    expect(system.remainingBudget).toBe(BUDGET_CAP);
  });

  it('assignPlayer returns true and increases totalCost on valid assignment', () => {
    const player = makePlayer('p1', 4); // slot 3 has cap 4
    const ok = system.assignPlayer(3, player);
    expect(ok).toBe(true);
    expect(system.totalCost).toBe(4);
    expect(system.remainingBudget).toBe(BUDGET_CAP - 4);
  });

  it('budget never exceeds BUDGET_CAP — overspend is rejected', () => {
    // Fill all budget with cost-2 players in budget slots (13-19 = 7 slots × 2 = 14)
    for (let i = 13; i <= 19; i++) {
      system.assignPlayer(i, makePlayer(`p${i}`, 2));
    }
    // Now spend remaining 6 in slot 1 (cap 6)
    system.assignPlayer(1, makePlayer('elite1', 6));
    expect(system.totalCost).toBe(20);
    expect(system.remainingBudget).toBe(0);

    // Attempting to assign another player to any slot with cost > 0 must fail
    const result = system.assignPlayer(2, makePlayer('overflow', 1));
    expect(result).toBe(false);
    expect(system.totalCost).toBe(20); // unchanged
  });

  it('replacing an existing slot player recalculates budget correctly', () => {
    // Assign cost-3 to slot 7 (cap 3)
    system.assignPlayer(7, makePlayer('first', 3));
    expect(system.totalCost).toBe(3);

    // Replace with cost-2 player — budget should drop
    system.assignPlayer(7, makePlayer('second', 2));
    expect(system.totalCost).toBe(2);
    expect(system.remainingBudget).toBe(18);
  });

  it('isExactSpend is false when budget is not fully spent', () => {
    system.assignPlayer(1, makePlayer('p', 4));
    expect(system.isExactSpend).toBe(false);
  });

  it('isExactSpend is true when exactly 20 points are spent', () => {
    // Spend exactly 20: slot 1 (cap 6) = 6, slot 2 (cap 6) = 6, slot 3 (cap 4) = 4, slot 4 (cap 4) = 4
    system.assignPlayer(1, makePlayer('a', 6));
    system.assignPlayer(2, makePlayer('b', 6));
    system.assignPlayer(3, makePlayer('c', 4));
    system.assignPlayer(4, makePlayer('d', 4));
    expect(system.totalCost).toBe(20);
    expect(system.isExactSpend).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Slot cap enforcement
// ---------------------------------------------------------------------------

describe('LoadoutSystem — slot cap enforcement', () => {
  let system: LoadoutSystem;

  beforeEach(() => {
    system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!);
  });

  it('rejects a player whose cost exceeds the slot cap', () => {
    // Slot 13 has cap 2 — cost-3 player must be rejected
    const tooExpensive = makePlayer('toocost', 3);
    const ok = system.assignPlayer(13, tooExpensive);
    expect(ok).toBe(false);
  });

  it('accepts a player whose cost exactly equals the slot cap', () => {
    // Slot 1 has cap 6 — cost-6 player at the cap limit must succeed
    const atCap = makePlayer('atcap', 6);
    const ok = system.assignPlayer(1, atCap);
    expect(ok).toBe(true);
  });

  it('accepts a player whose cost is below the slot cap', () => {
    // Slot 1 has cap 6 — cost-3 player well under cap
    const underCap = makePlayer('under', 3);
    const ok = system.assignPlayer(1, underCap);
    expect(ok).toBe(true);
  });

  it('slot 0 (hero slot) always rejects assignPlayer', () => {
    const player = makePlayer('hero', 0);
    const ok = system.assignPlayer(HERO_SLOT_INDEX, player);
    expect(ok).toBe(false);
  });

  it('slot index 20 (out of bounds) is rejected', () => {
    const ok = system.assignPlayer(SLOT_COUNT, makePlayer('oob', 1));
    expect(ok).toBe(false);
  });

  it('negative slot index is rejected', () => {
    const ok = system.assignPlayer(-1, makePlayer('neg', 1));
    expect(ok).toBe(false);
  });

  it('getSlotCap returns 0 for slot 0', () => {
    expect(system.getSlotCap(0)).toBe(0);
  });

  it('getSlotCap returns the correct cap for each tier', () => {
    expect(system.getSlotCap(1)).toBe(6);
    expect(system.getSlotCap(7)).toBe(3);
    expect(system.getSlotCap(13)).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Slot read-back and clearSlot
// ---------------------------------------------------------------------------

describe('LoadoutSystem — slot read-back and clearSlot', () => {
  let system: LoadoutSystem;

  beforeEach(() => {
    system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!);
  });

  it('getSlotPlayer returns null for an empty slot', () => {
    expect(system.getSlotPlayer(5)).toBeNull();
  });

  it('getSlotPlayer returns null for slot 0 (hero slot)', () => {
    expect(system.getSlotPlayer(HERO_SLOT_INDEX)).toBeNull();
  });

  it('getSlotPlayer returns the assigned player after assignPlayer', () => {
    const player = makePlayer('qb1', 4);
    system.assignPlayer(3, player);
    expect(system.getSlotPlayer(3)).toStrictEqual(player);
  });

  it('clearSlot removes the player and refunds budget', () => {
    system.assignPlayer(3, makePlayer('qb1', 4));
    expect(system.totalCost).toBe(4);
    system.clearSlot(3);
    expect(system.totalCost).toBe(0);
    expect(system.getSlotPlayer(3)).toBeNull();
  });

  it('clearSlot on an empty slot is a no-op', () => {
    expect(() => system.clearSlot(5)).not.toThrow();
    expect(system.totalCost).toBe(0);
  });

  it('clearSlot on slot 0 is a no-op', () => {
    expect(() => system.clearSlot(0)).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// buildLoadout output shape
// ---------------------------------------------------------------------------

describe('LoadoutSystem — buildLoadout()', () => {
  it('throws when no hero is selected', () => {
    const system = new LoadoutSystem();
    expect(() => system.buildLoadout()).toThrow('no hero selected');
  });

  it('returns a valid LoadoutData with hero and empty slots when no players assigned', () => {
    const system = new LoadoutSystem();
    const warlord = HERO_ROSTER[0]!;
    system.selectHero(warlord);

    const loadout = system.buildLoadout();

    expect(loadout.hero).toBe(warlord);
    expect(loadout.slots).toHaveLength(0);
    expect(loadout.totalCost).toBe(0);
  });

  it('totalCost in loadout matches system.totalCost', () => {
    const system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!); // Warlord: 5 weapon slots, 1 quest slot
    system.assignPlayer(1, makePlayer('a', 4));
    system.assignPlayer(2, makePlayer('b', 3));

    const loadout = system.buildLoadout();
    expect(loadout.totalCost).toBe(system.totalCost);
    expect(loadout.totalCost).toBe(7);
  });

  it('slots array contains one entry per filled slot', () => {
    const system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!);
    system.assignPlayer(1, makePlayer('a', 4));
    system.assignPlayer(5, makePlayer('b', 3));
    // Slot 3 left empty

    const loadout = system.buildLoadout();
    expect(loadout.slots).toHaveLength(2);
  });

  it('slot assignments have correct entityId and costPaid', () => {
    const system = new LoadoutSystem();
    system.selectHero(HERO_ROSTER[0]!);
    const player = makePlayer('mahomes', 6);
    system.assignPlayer(1, player);

    const loadout = system.buildLoadout();
    const assignment = loadout.slots[0]!;

    expect(assignment.entityId).toBe('mahomes');
    expect(assignment.costPaid).toBe(6);
  });

  it('Warlord: first 5 AI slots map to weapon kind', () => {
    // Warlord has weapon: [4,4,3,3,3] — 5 weapon slots, 1 quest slot
    const system = new LoadoutSystem();
    const warlord = HERO_ROSTER.find((h) => h.id === 'warlord')!;
    system.selectHero(warlord);

    // Fill AI slots 1-5 (i-1 = 0-4, all within the 5 weapon slots)
    system.assignPlayer(1, makePlayer('w1', 4));
    system.assignPlayer(2, makePlayer('w2', 4));
    system.assignPlayer(3, makePlayer('w3', 3));
    system.assignPlayer(4, makePlayer('w4', 3));
    system.assignPlayer(5, makePlayer('w5', 3));

    const loadout = system.buildLoadout();
    for (const slot of loadout.slots) {
      expect(slot.kind, `slotIndex ${slot.slotIndex}`).toBe('weapon');
    }
  });

  it('Warlord: 6th AI slot (slotIndex 5, i-1=5) maps to quest kind', () => {
    // Warlord weapon has 5 slots (indices 0-4). i-1 = 5 falls into quest.
    const system = new LoadoutSystem();
    const warlord = HERO_ROSTER.find((h) => h.id === 'warlord')!;
    system.selectHero(warlord);
    system.assignPlayer(6, makePlayer('q1', 4)); // AI slot 6, i-1 = 5 >= weapon.length (5)

    const loadout = system.buildLoadout();
    const questSlot = loadout.slots.find((s) => s.entityId === 'q1');
    expect(questSlot?.kind).toBe('quest');
  });

  it('Paladin: 4th AI slot (slotIndex 3, i-1=3) maps to quest kind', () => {
    // Paladin weapon has 3 slots (indices 0-2). i-1 = 3 falls into quest.
    const system = new LoadoutSystem();
    const paladin = HERO_ROSTER.find((h) => h.id === 'paladin')!;
    system.selectHero(paladin);
    system.assignPlayer(4, makePlayer('q1', 4)); // i-1 = 3 >= weapon.length (3)

    const loadout = system.buildLoadout();
    const questSlot = loadout.slots.find((s) => s.entityId === 'q1');
    expect(questSlot?.kind).toBe('quest');
  });
});

// ---------------------------------------------------------------------------
// Hero roster: slot config integrity
// ---------------------------------------------------------------------------

describe('HERO_ROSTER — slot configuration integrity', () => {
  it('every hero has a totalMaxCapacity >= 20', () => {
    for (const hero of HERO_ROSTER) {
      expect(hero.totalMaxCapacity, hero.id).toBeGreaterThanOrEqual(20);
    }
  });

  it('every hero totalMaxCapacity equals the sum of all slot caps', () => {
    for (const hero of HERO_ROSTER) {
      const weaponSum = hero.slotConfig.weapon.reduce((a, b) => a + b, 0);
      const questSum = hero.slotConfig.quest.reduce((a, b) => a + b, 0);
      expect(weaponSum + questSum, hero.id).toBe(hero.totalMaxCapacity);
    }
  });

  it('Warlord slot caps: weapon [4,4,3,3,3] quest [3] sum = 20', () => {
    const warlord = HERO_ROSTER.find((h) => h.id === 'warlord')!;
    expect(warlord.slotConfig.weapon).toEqual([4, 4, 3, 3, 3]);
    expect(warlord.slotConfig.quest).toEqual([3]);
    expect(warlord.totalMaxCapacity).toBe(20);
  });

  it('Paladin slot caps: weapon [5,5,4] quest [3,3] sum = 20', () => {
    const paladin = HERO_ROSTER.find((h) => h.id === 'paladin')!;
    expect(paladin.slotConfig.weapon).toEqual([5, 5, 4]);
    expect(paladin.slotConfig.quest).toEqual([3, 3]);
    expect(paladin.totalMaxCapacity).toBe(20);
  });

  it('Duelist slot caps: weapon [10,5] quest [5] sum = 20', () => {
    const duelist = HERO_ROSTER.find((h) => h.id === 'duelist')!;
    expect(duelist.slotConfig.weapon).toEqual([10, 5]);
    expect(duelist.slotConfig.quest).toEqual([5]);
    expect(duelist.totalMaxCapacity).toBe(20);
  });

  it('Cleric slot caps: weapon [4,4] quest [4,4,4] sum = 20', () => {
    const cleric = HERO_ROSTER.find((h) => h.id === 'cleric')!;
    expect(cleric.slotConfig.weapon).toEqual([4, 4]);
    expect(cleric.slotConfig.quest).toEqual([4, 4, 4]);
    expect(cleric.totalMaxCapacity).toBe(20);
  });

  it('Necromancer slot caps: weapon [4,3,3,3,3] quest [4] sum = 20', () => {
    const necromancer = HERO_ROSTER.find((h) => h.id === 'necromancer')!;
    expect(necromancer.slotConfig.weapon).toEqual([4, 3, 3, 3, 3]);
    expect(necromancer.slotConfig.quest).toEqual([4]);
    expect(necromancer.totalMaxCapacity).toBe(20);
  });

  it('every hero has at least one weapon slot', () => {
    for (const hero of HERO_ROSTER) {
      expect(hero.slotConfig.weapon.length, hero.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('every hero has at least one quest slot', () => {
    for (const hero of HERO_ROSTER) {
      expect(hero.slotConfig.quest.length, hero.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('all 5 hero IDs are unique', () => {
    const ids = HERO_ROSTER.map((h) => h.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(HERO_ROSTER.length);
  });
});
