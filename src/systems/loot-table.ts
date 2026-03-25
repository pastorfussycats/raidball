/**
 * Loot Table — unified roll system for breakable and boss drops.
 *
 * On breakable destruction, rolls a d100 to determine loot quality.
 * Lower rolls = small gold. Higher rolls = more gold + food + boosters.
 *
 * Bosses and minibosses have fixed drop rules.
 */
import { PickupType } from '../entities/pickup-entity.js';
import { randomRange, weightedRandom } from '../utils/math.js';

/** Pick a random booster type */
function randomBooster(): PickupType {
  return weightedRandom(
    [PickupType.BOOSTER_SPEED, PickupType.BOOSTER_MAGNET, PickupType.BOOSTER_TRUFFLE, PickupType.BOOSTER_POISON],
    [30, 30, 25, 15] // Speed and magnet most common, poison rarest
  );
}

/** A single drop from the loot table */
export interface ILootDrop {
  readonly type: PickupType;
  readonly value: number;
}

/** Booster type (for future expansion) */
export enum BoosterType {
  MAGNET = 'MAGNET', // Increases pickup range temporarily
}

/**
 * Roll the breakable loot table.
 *
 * Roll 0-100:
 * 0-30:   Small gold (10-39)
 * 31-55:  Medium gold (30-69)
 * 56-75:  Large gold (50-109)
 * 76-85:  Gold (30-69) + Food
 * 86-95:  Gold (50-89) + Food + chance of booster
 * 96-100: Jackpot — big gold (80-129) + Food + Booster guaranteed
 */
export function rollBreakableLoot(): ILootDrop[] {
  const drops: ILootDrop[] = [];
  const roll = Math.random() * 100;

  if (roll < 30) {
    // Small gold
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(10, 40)) });
  } else if (roll < 55) {
    // Medium gold
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(30, 70)) });
  } else if (roll < 75) {
    // Large gold
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(50, 110)) });
  } else if (roll < 85) {
    // Gold + Food
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(30, 70)) });
    drops.push({ type: PickupType.FOOD_SMALL, value: 15 });
  } else if (roll < 95) {
    // Gold + Food + maybe booster
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(50, 90)) });
    drops.push({ type: PickupType.FOOD_SMALL, value: 20 });
    // 40% chance of booster at this tier
    if (Math.random() < 0.4) {
      drops.push({ type: randomBooster(), value: 1 });
    }
  } else {
    // Jackpot! Gold + food + guaranteed booster
    drops.push({ type: PickupType.CASH_COIN, value: Math.floor(randomRange(80, 130)) });
    drops.push({ type: PickupType.FOOD_SMALL, value: 25 });
    drops.push({ type: randomBooster(), value: 1 });
  }

  return drops;
}

/**
 * Miniboss drops: moderate gold + food for resupply.
 */
export function rollMinibossLoot(): ILootDrop[] {
  return [
    { type: PickupType.CASH_COIN, value: Math.floor(randomRange(100, 200)) },
    { type: PickupType.CASH_COIN, value: Math.floor(randomRange(50, 100)) },
    { type: PickupType.FOOD_SMALL, value: 30 },
    { type: randomBooster(), value: 1 }, // Miniboss always drops a booster
    { type: PickupType.DNA_SMALL, value: 10 },
  ];
}

/**
 * Boss drops: large gold only (auto-collected on win).
 */
export function rollBossLoot(): ILootDrop[] {
  return [
    { type: PickupType.CASH_COIN, value: 500 },
    { type: PickupType.CASH_COIN, value: 300 },
    { type: PickupType.CASH_COIN, value: 200 },
  ];
}
