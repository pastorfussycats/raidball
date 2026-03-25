/**
 * Hero Registry — defines all 4 playable heroes with their
 * starter weapons, paired abilities, stats, and visual config.
 */
import type { HeroId } from '../core/save-system.js';

/** Hero definition */
export interface IHeroDef {
  readonly id: HeroId;
  readonly name: string;
  readonly generation: string;
  readonly title: string;
  readonly description: string;
  readonly starterWeapon: string;
  readonly passiveName: string;
  readonly passiveDescription: string;

  // Base stats
  readonly maxHP: number;
  readonly moveSpeed: number;
  readonly armor: number;
  readonly hpRegen: number;
  readonly pickupRange: number;
  readonly damageMult: number;
  readonly areaMult: number;
  readonly cdr: number;

  // Visual
  readonly bodyColor: number;
  readonly headColor: number;
  readonly bodyWidth: number;
  readonly bodyHeight: number;
  readonly headRadius: number;
}

/** All hero definitions */
export const HERO_REGISTRY: Record<HeroId, IHeroDef> = {
  earl: {
    id: 'earl',
    name: 'Earl',
    generation: 'Boomer',
    title: 'The Neighborhood Dad',
    description: 'Steady, tanky, aura-based. Built for players who like passive farming.',
    starterWeapon: 'record-player',
    passiveName: 'Neighborhood Watch',
    passiveDescription: 'Enemies near Earl take +15% damage from all sources',
    maxHP: 120,
    moveSpeed: 3.5,
    armor: 1,
    hpRegen: 0.5,
    pickupRange: 1.5,
    damageMult: 1.0,
    areaMult: 1.0,
    cdr: 0,
    bodyColor: 0x3366aa,
    headColor: 0xeebb88,
    bodyWidth: 14,
    bodyHeight: 18,
    headRadius: 8,
  },
  karen: {
    id: 'karen',
    name: 'Karen',
    generation: 'Gen X',
    title: 'The Mall Warrior',
    description: 'Fast, side-slashing rogue. Weave through mobs with dual melee.',
    starterWeapon: 'house-key',
    passiveName: 'Manager Call',
    passiveDescription: 'Every 8s, nearby enemies are feared for 1s (flee away)',
    maxHP: 95,
    moveSpeed: 4.2,
    armor: 0,
    hpRegen: 0.3,
    pickupRange: 1.8,
    damageMult: 1.1,
    areaMult: 0.9,
    cdr: 0.05,
    bodyColor: 0xcc44aa,
    headColor: 0xeebb88,
    bodyWidth: 12,
    bodyHeight: 16,
    headRadius: 7,
  },
  chad: {
    id: 'chad',
    name: 'Chad',
    generation: 'Millennial',
    title: 'The Startup Gunner',
    description: 'Ranged burst specialist. High damage, low HP. Kite and shoot.',
    starterWeapon: 'modem',
    passiveName: 'Crypto Surge',
    passiveDescription: '8% crit chance that ramps to 20% as HP drops below 50%',
    maxHP: 85,
    moveSpeed: 3.8,
    armor: 0,
    hpRegen: 0.2,
    pickupRange: 1.3,
    damageMult: 1.15,
    areaMult: 1.0,
    cdr: 0,
    bodyColor: 0x44aa44,
    headColor: 0xeebb88,
    bodyWidth: 13,
    bodyHeight: 17,
    headRadius: 7,
  },
  zoe: {
    id: 'zoe',
    name: 'Zoe',
    generation: 'Gen Z',
    title: 'The Content Creator',
    description: 'Orbital defense + speed. Dive into enemies with spinning shield.',
    starterWeapon: 'fidget-spinner',
    passiveName: 'Viral Moment',
    passiveDescription: 'Kill streaks of 5+ grant +30% speed for 3s',
    maxHP: 90,
    moveSpeed: 4.0,
    armor: 0,
    hpRegen: 0.4,
    pickupRange: 1.6,
    damageMult: 1.0,
    areaMult: 1.1,
    cdr: 0.03,
    bodyColor: 0xaa44dd,
    headColor: 0xeebb88,
    bodyWidth: 11,
    bodyHeight: 15,
    headRadius: 7,
  },
};

/** Get all hero IDs */
export function getAllHeroIds(): HeroId[] {
  return ['earl', 'karen', 'chad', 'zoe'];
}
