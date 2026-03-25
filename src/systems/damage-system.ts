/**
 * Damage System — pure calculation module for all damage in the game.
 *
 * Stateless: takes input context, returns damage result.
 * Every point of damage flows through calculateDamage().
 *
 * @see design/gdd/damage-system.md
 */

/** Damage type enum */
export enum DamageType {
  WEAPON = 'WEAPON',
  CONTACT = 'CONTACT',
  ABILITY = 'ABILITY',
  EVOLUTION = 'EVOLUTION',
  PROJECTILE = 'PROJECTILE',
}

/** Input context for the damage formula chain */
export interface IDamageContext {
  /** Base weapon damage from tier table */
  readonly weaponBaseDamage: number;
  /** Damage type for VFX/sound selection */
  readonly damageType: DamageType;
  /** Sum of all flat ability bonuses */
  readonly flatBonuses: number;
  /** Hero's global damage multiplier (base + meta) */
  readonly heroDamageMult: number;
  /** Product of all % ability multipliers */
  readonly abilityMultiplier: number;
  /** Whether this hit is a critical */
  readonly isCritical: boolean;
  /** Crit multiplier (from Crypto Bro ability) */
  readonly critMultiplier: number;
  /** Target vulnerability multiplier (from debuffs) */
  readonly targetVulnerability: number;
}

/** Output of damage calculation */
export interface IDamageResult {
  /** Final integer damage (min 1) */
  readonly finalDamage: number;
  /** Whether this was a critical hit */
  readonly isCritical: boolean;
  /** Damage type for VFX selection */
  readonly damageType: DamageType;
}

/**
 * Calculate weapon damage through the full formula chain.
 *
 * Order: base → flat bonuses → heroMult → abilityMult → vulnerability → crit
 */
export function calculateDamage(context: IDamageContext): IDamageResult {
  // Step 1: Base weapon damage
  let damage = context.weaponBaseDamage;

  // Step 2: Flat ability bonuses (additive)
  damage += context.flatBonuses;

  // Step 3: Hero damage multiplier
  damage *= context.heroDamageMult;

  // Step 4: Ability percentage multipliers
  damage *= context.abilityMultiplier;

  // Step 5: Target vulnerability
  damage *= context.targetVulnerability;

  // Step 6: Critical hit
  if (context.isCritical) {
    damage *= context.critMultiplier;
  }

  // Step 7: Floor to integer
  damage = Math.floor(damage);

  // Step 8: Minimum damage
  damage = Math.max(damage, 1);

  return {
    finalDamage: damage,
    isCritical: context.isCritical,
    damageType: context.damageType,
  };
}

/**
 * Calculate contact damage (simplified path).
 * Used for enemy collision with hero.
 */
export function calculateContactDamage(rawDamage: number, heroArmor: number): number {
  return Math.max(rawDamage - heroArmor, 1);
}
