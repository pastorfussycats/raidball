/**
 * Tests for the Damage System.
 * @see design/gdd/damage-system.md
 */
import { describe, it, expect } from 'vitest';
import {
  calculateDamage,
  calculateContactDamage,
  DamageType,
} from '../../src/systems/damage-system.js';

describe('Damage System', () => {
  it('should apply formula chain in correct order', () => {
    const result = calculateDamage({
      weaponBaseDamage: 8,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: 1.0,
      abilityMultiplier: 1.0,
      isCritical: false,
      critMultiplier: 1.0,
      targetVulnerability: 1.0,
    });

    expect(result.finalDamage).toBe(8);
    expect(result.isCritical).toBe(false);
  });

  it('should apply flat bonuses additively before multipliers', () => {
    const result = calculateDamage({
      weaponBaseDamage: 8,
      damageType: DamageType.WEAPON,
      flatBonuses: 10,
      heroDamageMult: 2.0,
      abilityMultiplier: 1.0,
      isCritical: false,
      critMultiplier: 1.0,
      targetVulnerability: 1.0,
    });

    // (8 + 10) * 2.0 = 36
    expect(result.finalDamage).toBe(36);
  });

  it('should apply critical hit multiplier', () => {
    const result = calculateDamage({
      weaponBaseDamage: 10,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: 1.0,
      abilityMultiplier: 1.0,
      isCritical: true,
      critMultiplier: 2.0,
      targetVulnerability: 1.0,
    });

    expect(result.finalDamage).toBe(20);
    expect(result.isCritical).toBe(true);
  });

  it('should apply vulnerability debuff', () => {
    const result = calculateDamage({
      weaponBaseDamage: 10,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: 1.0,
      abilityMultiplier: 1.0,
      isCritical: false,
      critMultiplier: 1.0,
      targetVulnerability: 1.25,
    });

    expect(result.finalDamage).toBe(12); // floor(10 * 1.25) = 12
  });

  it('should enforce minimum damage of 1', () => {
    const result = calculateDamage({
      weaponBaseDamage: 0,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: 1.0,
      abilityMultiplier: 1.0,
      isCritical: false,
      critMultiplier: 1.0,
      targetVulnerability: 1.0,
    });

    expect(result.finalDamage).toBe(1);
  });

  it('should floor to integer', () => {
    const result = calculateDamage({
      weaponBaseDamage: 7,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: 1.15,
      abilityMultiplier: 1.0,
      isCritical: false,
      critMultiplier: 1.0,
      targetVulnerability: 1.0,
    });

    // 7 * 1.15 = 8.05 → floor = 8
    expect(result.finalDamage).toBe(8);
  });

  describe('Contact Damage', () => {
    it('should subtract armor from raw damage', () => {
      expect(calculateContactDamage(8, 3)).toBe(5);
    });

    it('should enforce minimum of 1', () => {
      expect(calculateContactDamage(3, 10)).toBe(1);
    });

    it('should return exact difference when damage > armor', () => {
      expect(calculateContactDamage(15, 5)).toBe(10);
    });
  });
});
