/**
 * Weapon System — auto-fire weapons with cooldown tracking.
 *
 * Supports 3 archetypes: Proximity Aura, Projectile Gun, Orbital.
 *
 * @see design/gdd/weapon-system.md
 */
import {
  SpatialHash,
  CollisionLayer,
  ShapeType,
} from '../core/spatial-hash.js';
import { calculateDamage, DamageType, type IDamageContext } from '../systems/damage-system.js';
import { TWO_PI } from '../utils/math.js';

/** Weapon archetype */
export enum WeaponArchetype {
  PROXIMITY_AURA = 'PROXIMITY_AURA',
  PROJECTILE_GUN = 'PROJECTILE_GUN',
  MELEE_FRONT = 'MELEE_FRONT',
  MELEE_SIDES = 'MELEE_SIDES',
  DROP_ZONE = 'DROP_ZONE',
  ORBITAL = 'ORBITAL',
}

/** Weapon slot state */
export interface IWeaponSlot {
  weaponId: string;
  tier: number;
  archetype: WeaponArchetype;
  cooldownTimer: number;
  baseCooldown: number;
  effectiveCooldown: number;
  baseDamage: number;
  /** Aura radius (PROXIMITY_AURA only) */
  auraRadius: number;
  /** Projectile speed (PROJECTILE_GUN only) */
  projectileSpeed: number;
  /** Number of projectiles per burst (PROJECTILE_GUN only) */
  projectileCount: number;
  /** Pierce count (PROJECTILE_GUN only) */
  pierce: number;
  /** Number of orbiting discs (ORBITAL only) */
  orbitalCount: number;
  /** Orbit radius in world units (ORBITAL only) */
  orbitalRadius: number;
  /** Orbit rotation speed in radians/sec (ORBITAL only) */
  orbitalSpeed: number;
  /** Melee attack range in world units (MELEE_FRONT only) */
  meleeRange: number;
  /** Melee arc half-width in radians (MELEE_FRONT only) */
  meleeArc: number;
  evolved: boolean;
  evolutionId: string | null;
}

/**
 * Per-tier stat scaling for each weapon.
 * Each tier array index = tier-1 (0=T1, 1=T2, 2=T3, 3=T4).
 */
interface ITierStats {
  baseDamage: number;
  baseCooldown: number;
  auraRadius: number;
  projectileSpeed: number;
  projectileCount: number;
  pierce: number;
  orbitalCount: number;
  orbitalRadius: number;
  orbitalSpeed: number;
  meleeRange: number;
  meleeArc: number;
}

const TIER_SCALING: Record<string, ITierStats[]> = {
  'record-player': [
    { baseDamage: 6,  baseCooldown: 0.35, auraRadius: 1.5, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 12, baseCooldown: 0.28, auraRadius: 1.8, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 18, baseCooldown: 0.25, auraRadius: 2.2, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 25, baseCooldown: 0.20, auraRadius: 2.8, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'rotary-phone': [
    { baseDamage: 15, baseCooldown: 0.80, auraRadius: 0, projectileSpeed: 8,  projectileCount: 1, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 22, baseCooldown: 0.70, auraRadius: 0, projectileSpeed: 9,  projectileCount: 1, pierce: 1, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 30, baseCooldown: 0.55, auraRadius: 0, projectileSpeed: 10, projectileCount: 2, pierce: 1, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 42, baseCooldown: 0.45, auraRadius: 0, projectileSpeed: 11, projectileCount: 3, pierce: 2, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'golf-club': [
    // Heavy melee front — big slow swing with knockback feel
    { baseDamage: 25, baseCooldown: 1.20, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.2, meleeArc: 1.2 },
    { baseDamage: 38, baseCooldown: 1.00, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.5, meleeArc: 1.4 },
    { baseDamage: 52, baseCooldown: 0.85, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.8, meleeArc: 1.6 },
    { baseDamage: 70, baseCooldown: 0.70, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 3.2, meleeArc: 1.8 },
  ],
  'pocket-watch': [
    { baseDamage: 18, baseCooldown: 0.80, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 1.8, meleeArc: 1.0 },
    { baseDamage: 28, baseCooldown: 0.70, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.0, meleeArc: 1.2 },
    { baseDamage: 40, baseCooldown: 0.55, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.3, meleeArc: 1.5 },
    { baseDamage: 55, baseCooldown: 0.45, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.8, meleeArc: 1.8 },
  ],
  'house-key': [
    { baseDamage: 12, baseCooldown: 0.70, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 1.8, meleeArc: 0.9 },
    { baseDamage: 18, baseCooldown: 0.60, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.0, meleeArc: 1.1 },
    { baseDamage: 26, baseCooldown: 0.50, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.3, meleeArc: 1.3 },
    { baseDamage: 36, baseCooldown: 0.40, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.8, meleeArc: 1.5 },
  ],
  'modem': [
    { baseDamage: 10, baseCooldown: 1.00, auraRadius: 0, projectileSpeed: 7,  projectileCount: 3, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 14, baseCooldown: 0.85, auraRadius: 0, projectileSpeed: 8,  projectileCount: 4, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 20, baseCooldown: 0.70, auraRadius: 0, projectileSpeed: 9,  projectileCount: 5, pierce: 1, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 28, baseCooldown: 0.55, auraRadius: 0, projectileSpeed: 10, projectileCount: 6, pierce: 2, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'fidget-spinner': [
    { baseDamage: 7,  baseCooldown: 0.25, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 2, orbitalRadius: 1.5, orbitalSpeed: 4.0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 8,  baseCooldown: 0.22, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 3, orbitalRadius: 1.7, orbitalSpeed: 4.5, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 12, baseCooldown: 0.20, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 4, orbitalRadius: 2.0, orbitalSpeed: 5.0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 18, baseCooldown: 0.18, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 5, orbitalRadius: 2.3, orbitalSpeed: 5.5, meleeRange: 0, meleeArc: 0 },
  ],
  'floppy-disk': [
    { baseDamage: 6,  baseCooldown: 0.30, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 3, orbitalRadius: 1.8, orbitalSpeed: 3.0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 9,  baseCooldown: 0.28, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 4, orbitalRadius: 2.0, orbitalSpeed: 3.5, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 14, baseCooldown: 0.25, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 5, orbitalRadius: 2.3, orbitalSpeed: 4.0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 20, baseCooldown: 0.20, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 6, orbitalRadius: 2.6, orbitalSpeed: 4.5, meleeRange: 0, meleeArc: 0 },
  ],
  // --- NEW WEAPONS (8) ---
  'tv-dinner': [
    { baseDamage: 10, baseCooldown: 4.00, auraRadius: 2.0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 16, baseCooldown: 3.50, auraRadius: 2.4, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 24, baseCooldown: 3.00, auraRadius: 2.8, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 35, baseCooldown: 2.50, auraRadius: 3.2, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'lawn-sprinkler': [
    // Random spray — low damage per hit, needs multiple hits to kill. Scales well.
    { baseDamage: 3,  baseCooldown: 0.50, auraRadius: 0, projectileSpeed: 5, projectileCount: 1, pierce: 1, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 4,  baseCooldown: 0.45, auraRadius: 0, projectileSpeed: 5, projectileCount: 1, pierce: 2, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 6,  baseCooldown: 0.35, auraRadius: 0, projectileSpeed: 6, projectileCount: 2, pierce: 2, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 9,  baseCooldown: 0.25, auraRadius: 0, projectileSpeed: 7, projectileCount: 3, pierce: 3, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'cassette-tape': [
    { baseDamage: 12, baseCooldown: 1.20, auraRadius: 0, projectileSpeed: 6, projectileCount: 1, pierce: 3, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 18, baseCooldown: 1.00, auraRadius: 0, projectileSpeed: 7, projectileCount: 1, pierce: 5, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 26, baseCooldown: 0.80, auraRadius: 0, projectileSpeed: 8, projectileCount: 2, pierce: 5, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 38, baseCooldown: 0.65, auraRadius: 0, projectileSpeed: 9, projectileCount: 3, pierce: 8, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'beeper': [
    { baseDamage: 20, baseCooldown: 1.50, auraRadius: 0, projectileSpeed: 10, projectileCount: 1, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 30, baseCooldown: 1.20, auraRadius: 0, projectileSpeed: 11, projectileCount: 1, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 42, baseCooldown: 1.00, auraRadius: 0, projectileSpeed: 12, projectileCount: 2, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 58, baseCooldown: 0.80, auraRadius: 0, projectileSpeed: 12, projectileCount: 2, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'ikea-manual': [
    // Cardinal direction projectile — fires pages N/S/E/W
    { baseDamage: 8,  baseCooldown: 1.50, auraRadius: 0, projectileSpeed: 4, projectileCount: 4, pierce: 2, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 12, baseCooldown: 1.20, auraRadius: 0, projectileSpeed: 5, projectileCount: 4, pierce: 3, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 18, baseCooldown: 1.00, auraRadius: 0, projectileSpeed: 6, projectileCount: 8, pierce: 4, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 25, baseCooldown: 0.80, auraRadius: 0, projectileSpeed: 7, projectileCount: 8, pierce: 6, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
  'selfie-stick': [
    { baseDamage: 15, baseCooldown: 0.90, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.0, meleeArc: 0.8 },
    { baseDamage: 22, baseCooldown: 0.75, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.3, meleeArc: 1.0 },
    { baseDamage: 32, baseCooldown: 0.60, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.6, meleeArc: 1.2 },
    { baseDamage: 45, baseCooldown: 0.50, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 3.0, meleeArc: 1.5 },
  ],
  'energy-drink': [
    { baseDamage: 10, baseCooldown: 0.60, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 1.6, meleeArc: 0.9 },
    { baseDamage: 15, baseCooldown: 0.50, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 1.9, meleeArc: 1.1 },
    { baseDamage: 22, baseCooldown: 0.40, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.2, meleeArc: 1.3 },
    { baseDamage: 32, baseCooldown: 0.35, auraRadius: 0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 2.6, meleeArc: 1.5 },
  ],
  'ring-light': [
    // Big debuff aura — low damage but huge radius for slowing enemies into melee range
    { baseDamage: 3,  baseCooldown: 0.50, auraRadius: 4.0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 4,  baseCooldown: 0.45, auraRadius: 5.0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 5,  baseCooldown: 0.40, auraRadius: 6.0, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
    { baseDamage: 7,  baseCooldown: 0.35, auraRadius: 7.5, projectileSpeed: 0, projectileCount: 0, pierce: 0, orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0, meleeRange: 0, meleeArc: 0 },
  ],
};

/** Weapon config templates (T1 base) */
const WEAPON_TEMPLATES: Record<string, IWeaponSlot> = {
  'record-player': {
    weaponId: 'record-player', tier: 1,
    archetype: WeaponArchetype.PROXIMITY_AURA,
    cooldownTimer: 0, baseCooldown: 0.35, effectiveCooldown: 0.35,
    baseDamage: 6, auraRadius: 1.5,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0,
    evolved: false, evolutionId: null,
  },
  'rotary-phone': {
    weaponId: 'rotary-phone', tier: 1,
    archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 0.8, effectiveCooldown: 0.8,
    baseDamage: 15, auraRadius: 0,
    projectileSpeed: 8.0, projectileCount: 1, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0,
    evolved: false, evolutionId: null,
  },
  'golf-club': {
    weaponId: 'golf-club', tier: 1,
    archetype: WeaponArchetype.MELEE_FRONT,
    cooldownTimer: 0, baseCooldown: 1.2, effectiveCooldown: 1.2,
    baseDamage: 25, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 2.2, meleeArc: 1.2,
    evolved: false, evolutionId: null,
  },
  'pocket-watch': {
    weaponId: 'pocket-watch', tier: 1,
    archetype: WeaponArchetype.MELEE_FRONT,
    cooldownTimer: 0, baseCooldown: 0.8, effectiveCooldown: 0.8,
    baseDamage: 18, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 1.8, meleeArc: 1.0,
    evolved: false, evolutionId: null,
  },
  'house-key': {
    weaponId: 'house-key', tier: 1,
    archetype: WeaponArchetype.MELEE_SIDES,
    cooldownTimer: 0, baseCooldown: 0.7, effectiveCooldown: 0.7,
    baseDamage: 12, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 1.8, meleeArc: 0.9,
    evolved: false, evolutionId: null,
  },
  'modem': {
    weaponId: 'modem', tier: 1,
    archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 1.0, effectiveCooldown: 1.0,
    baseDamage: 10, auraRadius: 0,
    projectileSpeed: 7.0, projectileCount: 3, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0,
    evolved: false, evolutionId: null,
  },
  'fidget-spinner': {
    weaponId: 'fidget-spinner', tier: 1,
    archetype: WeaponArchetype.ORBITAL,
    cooldownTimer: 0, baseCooldown: 0.25, effectiveCooldown: 0.25,
    baseDamage: 7, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 2, orbitalRadius: 1.5, orbitalSpeed: 4.0,
    meleeRange: 0, meleeArc: 0,
    evolved: false, evolutionId: null,
  },
  'floppy-disk': {
    weaponId: 'floppy-disk', tier: 1,
    archetype: WeaponArchetype.ORBITAL,
    cooldownTimer: 0, baseCooldown: 0.3, effectiveCooldown: 0.3,
    baseDamage: 6, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 3, orbitalRadius: 1.8, orbitalSpeed: 3.0,
    meleeRange: 0, meleeArc: 0,
    evolved: false, evolutionId: null,
  },
  // --- NEW WEAPONS (8) ---
  'tv-dinner': {
    weaponId: 'tv-dinner', tier: 1, archetype: WeaponArchetype.DROP_ZONE,
    cooldownTimer: 0, baseCooldown: 4.0, effectiveCooldown: 4.0,
    baseDamage: 10, auraRadius: 2.0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
  'lawn-sprinkler': {
    weaponId: 'lawn-sprinkler', tier: 1, archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 0.5, effectiveCooldown: 0.5,
    baseDamage: 3, auraRadius: 0,
    projectileSpeed: 5, projectileCount: 1, pierce: 1,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
  'cassette-tape': {
    weaponId: 'cassette-tape', tier: 1, archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 1.2, effectiveCooldown: 1.2,
    baseDamage: 12, auraRadius: 0,
    projectileSpeed: 6, projectileCount: 1, pierce: 3,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
  'beeper': {
    weaponId: 'beeper', tier: 1, archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 1.5, effectiveCooldown: 1.5,
    baseDamage: 20, auraRadius: 0,
    projectileSpeed: 10, projectileCount: 1, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
  'ikea-manual': {
    weaponId: 'ikea-manual', tier: 1, archetype: WeaponArchetype.PROJECTILE_GUN,
    cooldownTimer: 0, baseCooldown: 1.5, effectiveCooldown: 1.5,
    baseDamage: 8, auraRadius: 0,
    projectileSpeed: 4, projectileCount: 4, pierce: 2,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
  'selfie-stick': {
    weaponId: 'selfie-stick', tier: 1, archetype: WeaponArchetype.MELEE_FRONT,
    cooldownTimer: 0, baseCooldown: 0.9, effectiveCooldown: 0.9,
    baseDamage: 15, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 2.0, meleeArc: 0.8, evolved: false, evolutionId: null,
  },
  'energy-drink': {
    weaponId: 'energy-drink', tier: 1, archetype: WeaponArchetype.MELEE_SIDES,
    cooldownTimer: 0, baseCooldown: 0.6, effectiveCooldown: 0.6,
    baseDamage: 10, auraRadius: 0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 1.6, meleeArc: 0.9, evolved: false, evolutionId: null,
  },
  'ring-light': {
    weaponId: 'ring-light', tier: 1, archetype: WeaponArchetype.PROXIMITY_AURA,
    cooldownTimer: 0, baseCooldown: 0.5, effectiveCooldown: 0.5,
    baseDamage: 3, auraRadius: 4.0,
    projectileSpeed: 0, projectileCount: 0, pierce: 0,
    orbitalCount: 0, orbitalRadius: 0, orbitalSpeed: 0,
    meleeRange: 0, meleeArc: 0, evolved: false, evolutionId: null,
  },
};

/** Result of a weapon fire event (instant hit) */
export interface IWeaponHit {
  readonly enemyEntityId: number;
  readonly damage: number;
  readonly isCritical: boolean;
  /** If true, apply slow debuff to the hit enemy (ring-light) */
  readonly applySlow?: boolean;
  /** Knockback force away from hero (golf-club burst pulse) */
  readonly knockback?: number;
}

/** Request to spawn a projectile */
export interface IProjectileRequest {
  readonly x: number;
  readonly y: number;
  readonly dirX: number;
  readonly dirY: number;
  readonly speed: number;
  readonly damage: number;
  readonly pierce: number;
  readonly color: number;
  readonly style: 'bullet' | 'burst' | 'tape' | 'heavy' | 'zone';
  readonly boomerang: boolean;
}

/** Orbital disc state (managed internally) */
interface IOrbitalDisc {
  readonly weaponIndex: number;
  readonly discIndex: number;
  worldX: number;
  worldY: number;
  /** Per-enemy-per-disc hit cooldown tracking */
  hitCooldowns: Map<number, number>;
}

/** Per-enemy-per-disc hit cooldown in seconds */
const ORBITAL_HIT_COOLDOWN = 0.3;

/**
 * Weapon System — manages weapon slots and auto-fire logic.
 */
export class WeaponSystem {
  private _weapons: IWeaponSlot[] = [];
  private _heroX = 0;
  private _heroY = 0;
  private _heroFacingAngle = 0;
  private _heroDamageMult = 1.0;
  private _heroAreaMult = 1.0;
  private _heroCdr = 0;

  /** Orbital disc states */
  private _orbitalDiscs: IOrbitalDisc[] = [];

  /** Elapsed time for orbital rotation */
  private _elapsed = 0;

  /** Last auto-aim angle (used for VFX sync) */
  private _lastAimAngle = 0;

  /** External crit chance (from hero passive — Crypto Surge) */
  critChance = 0;
  critMultiplier = 1.5;

  /** Selfie Stick swing counter for flash effect */
  private _selfieSwingCount = 0;

  /** Timestamp of last selfie stick flash (for main.ts to read) */
  private _lastFlashTime = -999;

  /** All equipped weapons */
  get weapons(): readonly IWeaponSlot[] {
    return this._weapons;
  }

  /** Number of equipped weapons */
  get weaponCount(): number {
    return this._weapons.length;
  }

  /** Orbital disc positions (for rendering) */
  get orbitalDiscs(): readonly IOrbitalDisc[] {
    return this._orbitalDiscs;
  }

  /** Last flash time from selfie stick (for screen flash VFX in main.ts) */
  get lastFlashTime(): number {
    return this._lastFlashTime;
  }

  /** Equip a starting weapon by ID (defaults to record-player) */
  equipStartingWeapon(weaponId = 'record-player'): void {
    const template = WEAPON_TEMPLATES[weaponId] ?? WEAPON_TEMPLATES['record-player']!;
    this._weapons = [{ ...template }];
    this._rebuildOrbitalDiscs();
  }

  /**
   * Add a weapon by ID. Returns false if full (max 4).
   */
  addWeapon(weaponId: string): boolean {
    if (this._weapons.length >= 4) return false;
    const template = WEAPON_TEMPLATES[weaponId];
    if (!template) return false;
    this._weapons.push({ ...template });
    this._rebuildOrbitalDiscs();
    return true;
  }

  /**
   * Upgrade a weapon to the next tier. Returns the new tier, or 0 if not found / already max.
   */
  upgradeWeapon(weaponId: string): number {
    const weapon = this._weapons.find((w) => w.weaponId === weaponId);
    if (!weapon || weapon.tier >= 4) return 0;

    const tiers = TIER_SCALING[weaponId];
    if (!tiers) return 0;

    weapon.tier++;
    const stats = tiers[weapon.tier - 1];
    if (!stats) return weapon.tier;

    // Apply tier stats
    weapon.baseDamage = stats.baseDamage;
    weapon.baseCooldown = stats.baseCooldown;
    weapon.auraRadius = stats.auraRadius;
    weapon.projectileSpeed = stats.projectileSpeed;
    weapon.projectileCount = stats.projectileCount;
    weapon.pierce = stats.pierce;
    weapon.orbitalCount = stats.orbitalCount;
    weapon.orbitalRadius = stats.orbitalRadius;
    weapon.orbitalSpeed = stats.orbitalSpeed;
    weapon.meleeRange = stats.meleeRange;
    weapon.meleeArc = stats.meleeArc;

    // Rebuild orbital discs if count changed
    if (weapon.archetype === WeaponArchetype.ORBITAL) {
      this._rebuildOrbitalDiscs();
    }

    console.log(
      `[WeaponSystem] ${weaponId} → T${weapon.tier}: ` +
      `dmg=${weapon.baseDamage} cd=${weapon.baseCooldown.toFixed(2)}s`
    );

    return weapon.tier;
  }

  /** Update hero stats */
  setHeroStats(
    x: number, y: number, facingAngle: number,
    damageMult: number, areaMult: number, cdr: number
  ): void {
    this._heroX = x;
    this._heroY = y;
    this._heroFacingAngle = facingAngle;
    this._heroDamageMult = damageMult;
    this._heroAreaMult = areaMult;
    this._heroCdr = Math.min(cdr, 0.6);
  }

  /**
   * Update all weapons.
   *
   * @param dt - Delta time
   * @param spatialHash - For enemy queries (aura + orbital)
   * @param onHit - Callback for instant hits (aura + orbital)
   * @param onProjectile - Callback for projectile spawn requests
   */
  update(
    dt: number,
    spatialHash: SpatialHash,
    onHit: (hit: IWeaponHit) => void,
    onProjectile?: (req: IProjectileRequest) => void,
    onMeleeSwing?: (x: number, y: number, angle: number, range: number, arc: number) => void
  ): void {
    this._elapsed += dt;

    for (const weapon of this._weapons) {
      weapon.effectiveCooldown = weapon.baseCooldown * (1 - this._heroCdr);
      weapon.cooldownTimer -= dt;

      if (weapon.cooldownTimer <= 0) {
        weapon.cooldownTimer = weapon.effectiveCooldown;

        switch (weapon.archetype) {
          case WeaponArchetype.PROXIMITY_AURA:
            this._fireAura(weapon, spatialHash, onHit);
            break;
          case WeaponArchetype.PROJECTILE_GUN:
            if (onProjectile) this._fireProjectile(weapon, spatialHash, onProjectile);
            break;
          case WeaponArchetype.MELEE_FRONT: {
            // Selfie Stick: every 5th swing does a big cleave (2x range & arc)
            let isBigCleave = false;
            if (weapon.weaponId === 'selfie-stick') {
              this._selfieSwingCount++;
              isBigCleave = this._selfieSwingCount % 5 === 0;
            }
            if (isBigCleave) {
              // Temporarily double range and arc for this swing
              const origRange = weapon.meleeRange;
              const origArc = weapon.meleeArc;
              weapon.meleeRange *= 2;
              weapon.meleeArc *= 2;
              this._fireMelee(weapon, spatialHash, onHit);
              if (onMeleeSwing) {
                onMeleeSwing(
                  this._heroX, this._heroY, this._lastAimAngle,
                  weapon.meleeRange * this._heroAreaMult, weapon.meleeArc
                );
              }
              weapon.meleeRange = origRange;
              weapon.meleeArc = origArc;
              this._lastFlashTime = this._elapsed;
            } else {
              this._fireMelee(weapon, spatialHash, onHit);
              if (onMeleeSwing) {
                onMeleeSwing(
                  this._heroX, this._heroY, this._lastAimAngle,
                  weapon.meleeRange * this._heroAreaMult, weapon.meleeArc
                );
              }
            }
            break;
          }
          case WeaponArchetype.MELEE_SIDES:
            this._fireMeleeSides(weapon, spatialHash, onHit);
            if (onMeleeSwing) {
              const range = weapon.meleeRange * this._heroAreaMult;
              const arc = weapon.meleeArc;
              onMeleeSwing(this._heroX, this._heroY, this._lastAimAngle + Math.PI / 2, range, arc);
              onMeleeSwing(this._heroX, this._heroY, this._lastAimAngle - Math.PI / 2, range, arc);
            }
            // Energy Drink: also fire thrown cans as side projectiles
            if (weapon.weaponId === 'energy-drink' && onProjectile) {
              const edRange = weapon.meleeRange * this._heroAreaMult;
              const edDmg = this._calcDamage(Math.floor(weapon.baseDamage * 0.5));
              const leftAngle = this._lastAimAngle + Math.PI / 2 + (Math.random() - 0.5) * 0.3;
              const rightAngle = this._lastAimAngle - Math.PI / 2 + (Math.random() - 0.5) * 0.3;
              for (const a of [leftAngle, rightAngle]) {
                onProjectile({
                  x: this._heroX, y: this._heroY,
                  dirX: Math.cos(a), dirY: Math.sin(a),
                  speed: 6, damage: edDmg.finalDamage, pierce: 2,
                  color: 0x44dd44, style: 'burst',
                  boomerang: false,
                });
              }
            }
            break;
          case WeaponArchetype.DROP_ZONE:
            if (onProjectile) this._fireDropZone(weapon, onProjectile);
            break;
          default:
            break;
        }
      }
    }

    // Update orbital discs (continuous — hit on contact)
    this._updateOrbitals(dt, spatialHash, onHit);
  }

  /** Fire proximity aura — hit all enemies in radius */
  private _fireAura(
    weapon: IWeaponSlot,
    spatialHash: SpatialHash,
    onHit: (hit: IWeaponHit) => void
  ): void {
    const radius = weapon.auraRadius * this._heroAreaMult;
    const results = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius },
      CollisionLayer.ENEMY
    );

    const isGolfClub = weapon.weaponId === 'golf-club';
    for (const r of results) {
      const dmg = this._calcDamage(weapon.baseDamage);
      onHit({
        enemyEntityId: r.entity.entityId,
        damage: dmg.finalDamage,
        isCritical: false,
        applySlow: weapon.weaponId === 'ring-light',
        knockback: isGolfClub ? 4.0 : undefined,
      });
    }
  }

  /** Auto-aim range for projectile/melee weapons (world units) */
  private static readonly AUTO_AIM_RANGE = 12;

  /** Get auto-aim angle toward nearest enemy, or fall back to facing angle */
  private _getAutoAimAngle(spatialHash: SpatialHash, maxRange: number): number {
    const nearby = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: maxRange },
      CollisionLayer.ENEMY
    );
    if (nearby.length > 0) {
      let closestDistSq = Infinity;
      let closestDx = 0;
      let closestDy = 0;
      for (const r of nearby) {
        const dx = r.entity.worldX - this._heroX;
        const dy = r.entity.worldY - this._heroY;
        const dSq = dx * dx + dy * dy;
        if (dSq < closestDistSq) {
          closestDistSq = dSq;
          closestDx = dx;
          closestDy = dy;
        }
      }
      if (closestDistSq > 0) {
        return Math.atan2(closestDy, closestDx);
      }
    }
    return this._heroFacingAngle;
  }

  /** Fire projectile — auto-aims at nearest enemy, falls back to facing direction */
  private _fireProjectile(
    weapon: IWeaponSlot,
    spatialHash: SpatialHash,
    onProjectile: (req: IProjectileRequest) => void
  ): void {
    // Auto-aim: find nearest enemy within range
    let aimAngle = this._heroFacingAngle;
    const nearby = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: WeaponSystem.AUTO_AIM_RANGE },
      CollisionLayer.ENEMY
    );

    if (nearby.length > 0) {
      // Find closest
      let closestDistSq = Infinity;
      let closestDx = 0;
      let closestDy = 0;
      for (const r of nearby) {
        const dx = r.entity.worldX - this._heroX;
        const dy = r.entity.worldY - this._heroY;
        const dSq = dx * dx + dy * dy;
        if (dSq < closestDistSq) {
          closestDistSq = dSq;
          closestDx = dx;
          closestDy = dy;
        }
      }
      if (closestDistSq > 0) {
        aimAngle = Math.atan2(closestDy, closestDx);
      }
    }

    const count = weapon.projectileCount;

    // Special behavior per weapon
    const isRandomSpray = weapon.weaponId === 'lawn-sprinkler';
    const isCardinal = weapon.weaponId === 'ikea-manual'; // Fires in 4 cardinal directions
    const spreadAngle = count > 1 && !isRandomSpray && !isCardinal ? 0.3 : 0;

    for (let i = 0; i < count; i++) {
      let angle: number;

      if (isRandomSpray) {
        // Sprinkler: random directions
        angle = Math.random() * TWO_PI;
      } else if (isCardinal) {
        // Cardinal: fire in fixed N/S/E/W directions
        angle = (i / count) * TWO_PI;
      } else {
        const angleOffset = count > 1
          ? (i / (count - 1) - 0.5) * spreadAngle
          : 0;
        angle = aimAngle + angleOffset;
      }
      const dirX = Math.cos(angle);
      const dirY = Math.sin(angle);

      // Determine visual style and color based on weapon
      const projStyle = (() => {
        switch (weapon.weaponId) {
          case 'modem': return { color: 0x44aaff, style: 'burst' as const };
          case 'cassette-tape': return { color: 0x8866aa, style: 'tape' as const };
          case 'beeper': return { color: 0x44cc44, style: 'heavy' as const };
          case 'rotary-phone': return { color: 0xcc8833, style: 'heavy' as const };
          case 'lawn-sprinkler': return { color: 0x44dd88, style: 'burst' as const };
          case 'ikea-manual': return { color: 0xddcc88, style: 'tape' as const };
          default: return { color: 0xffaa33, style: 'bullet' as const };
        }
      })();

      onProjectile({
        x: this._heroX,
        y: this._heroY,
        dirX, dirY,
        speed: weapon.projectileSpeed,
        damage: this._calcDamage(weapon.baseDamage).finalDamage,
        pierce: weapon.pierce,
        color: projStyle.color,
        style: projStyle.style,
        boomerang: weapon.weaponId === 'cassette-tape',
      });
    }
  }

  /** Fire melee — instant arc damage in front of hero, auto-aimed at nearest enemy */
  private _fireMelee(
    weapon: IWeaponSlot,
    spatialHash: SpatialHash,
    onHit: (hit: IWeaponHit) => void
  ): void {
    const range = weapon.meleeRange * this._heroAreaMult;
    const arcHalf = weapon.meleeArc;

    // Auto-aim toward nearest enemy for melee swing direction
    const aimAngle = this._getAutoAimAngle(spatialHash, range + 2);
    this._lastAimAngle = aimAngle;

    // Query all enemies in melee range circle
    const results = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: range },
      CollisionLayer.ENEMY
    );

    // Filter by arc angle — only enemies within the aimed arc
    for (const r of results) {
      const dx = r.entity.worldX - this._heroX;
      const dy = r.entity.worldY - this._heroY;
      const enemyAngle = Math.atan2(dy, dx);

      let angleDiff = enemyAngle - aimAngle;
      while (angleDiff > Math.PI) angleDiff -= TWO_PI;
      while (angleDiff < -Math.PI) angleDiff += TWO_PI;

      if (Math.abs(angleDiff) < arcHalf) {
        const dmg = this._calcDamage(weapon.baseDamage);
        onHit({ enemyEntityId: r.entity.entityId, damage: dmg.finalDamage, isCritical: false });
      }
    }

    // Also hit breakables in the arc
    const brkResults = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: range },
      CollisionLayer.BREAKABLE
    );
    for (const r of brkResults) {
      const dx = r.entity.worldX - this._heroX;
      const dy = r.entity.worldY - this._heroY;
      const angle = Math.atan2(dy, dx);
      let diff = angle - this._heroFacingAngle;
      while (diff > Math.PI) diff -= TWO_PI;
      while (diff < -Math.PI) diff += TWO_PI;
      if (Math.abs(diff) < arcHalf) {
        // Breakable damage handled by onHit — main.ts resolves entity type
        onHit({ enemyEntityId: r.entity.entityId, damage: weapon.baseDamage, isCritical: false });
      }
    }
  }

  /**
   * Fire melee sides — hits ALL enemies within range.
   *
   * The "sides" archetype is a fast dual-slash that hits everything
   * in range. At low tiers the arc coverage is partial (misses directly
   * in front/behind). At high tiers it approaches 360° coverage.
   * This is simpler and more effective than directional arc filtering
   * which caused missed connections.
   */
  private _fireMeleeSides(
    weapon: IWeaponSlot,
    spatialHash: SpatialHash,
    onHit: (hit: IWeaponHit) => void
  ): void {
    const range = weapon.meleeRange * this._heroAreaMult;

    // Query all enemies in melee range — hit everything in range
    // The "sides" archetype trades focused damage for coverage
    const results = spatialHash.query(
      this._heroX, this._heroY,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: range },
      CollisionLayer.ENEMY | CollisionLayer.BREAKABLE
    );

    // Store aim angle for VFX
    this._lastAimAngle = this._getAutoAimAngle(spatialHash, range + 2);

    for (const r of results) {
      const dmg = this._calcDamage(weapon.baseDamage);
      onHit({ enemyEntityId: r.entity.entityId, damage: dmg.finalDamage, isCritical: false });
    }
  }

  /** Update orbital discs — position + damage on contact */
  private _updateOrbitals(
    dt: number,
    spatialHash: SpatialHash,
    onHit: (hit: IWeaponHit) => void
  ): void {
    for (const disc of this._orbitalDiscs) {
      const weapon = this._weapons[disc.weaponIndex];
      if (!weapon || weapon.archetype !== WeaponArchetype.ORBITAL) continue;

      // Calculate orbital position
      const angle = (disc.discIndex / weapon.orbitalCount) * TWO_PI
        + weapon.orbitalSpeed * this._elapsed;
      const radius = weapon.orbitalRadius * this._heroAreaMult;
      disc.worldX = this._heroX + Math.cos(angle) * radius;
      disc.worldY = this._heroY + Math.sin(angle) * radius;

      // Decrement hit cooldowns
      for (const [enemyId, timer] of disc.hitCooldowns) {
        const newTimer = timer - dt;
        if (newTimer <= 0) {
          disc.hitCooldowns.delete(enemyId);
        } else {
          disc.hitCooldowns.set(enemyId, newTimer);
        }
      }

      // Query enemies at disc position
      const results = spatialHash.query(
        disc.worldX, disc.worldY,
        { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.3 },
        CollisionLayer.ENEMY
      );

      for (const r of results) {
        if (disc.hitCooldowns.has(r.entity.entityId)) continue; // on cooldown

        const dmg = this._calcDamage(weapon.baseDamage);
        onHit({ enemyEntityId: r.entity.entityId, damage: dmg.finalDamage, isCritical: false });
        disc.hitCooldowns.set(r.entity.entityId, ORBITAL_HIT_COOLDOWN);
      }
    }
  }

  /** Rebuild orbital disc state array from weapon list */
  private _rebuildOrbitalDiscs(): void {
    this._orbitalDiscs = [];
    for (let wi = 0; wi < this._weapons.length; wi++) {
      const weapon = this._weapons[wi]!;
      if (weapon.archetype !== WeaponArchetype.ORBITAL) continue;
      for (let di = 0; di < weapon.orbitalCount; di++) {
        this._orbitalDiscs.push({
          weaponIndex: wi,
          discIndex: di,
          worldX: 0,
          worldY: 0,
          hitCooldowns: new Map(),
        });
      }
    }
  }

  /**
   * Fire drop zone — places a stationary zone projectile at a random nearby position.
   * Main.ts detects speed=0 projectiles and treats them as zones that explode after a delay.
   */
  private _fireDropZone(
    weapon: IWeaponSlot,
    onProjectile: (req: IProjectileRequest) => void
  ): void {
    const angle = Math.random() * TWO_PI;
    const dist = 2 + Math.random() * 2; // 2-4u from hero
    const dropX = this._heroX + Math.cos(angle) * dist;
    const dropY = this._heroY + Math.sin(angle) * dist;

    const dmg = this._calcDamage(weapon.baseDamage);
    onProjectile({
      x: dropX, y: dropY,
      dirX: 0, dirY: 0,
      speed: 0,
      damage: dmg.finalDamage,
      pierce: 99, // hits all in radius
      color: weapon.weaponId === 'tv-dinner' ? 0x88ccff : 0xddcc88,
      style: 'zone',
      boomerang: false,
    });
  }

  /** Calculate damage through the formula chain */
  private _calcDamage(baseDamage: number) {
    const isCrit = this.critChance > 0 && Math.random() < this.critChance;
    return calculateDamage({
      weaponBaseDamage: baseDamage,
      damageType: DamageType.WEAPON,
      flatBonuses: 0,
      heroDamageMult: this._heroDamageMult,
      abilityMultiplier: 1.0,
      isCritical: isCrit,
      critMultiplier: isCrit ? this.critMultiplier : 1.0,
      targetVulnerability: 1.0,
    });
  }
}
