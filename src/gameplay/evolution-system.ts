/**
 * Evolution System — weapon + ability pairing produces evolved weapons.
 *
 * When a weapon is at T4 and its paired ability is at T4, the evolution
 * becomes available in the Choice Matrix. Selecting it transforms the
 * weapon in-place with dramatically enhanced stats and effects.
 *
 * @see design/gdd/weapon-system.md (Evolution Handling)
 */

/** Evolution pairing definition */
export interface IEvolutionPair {
  /** Evolution ID */
  readonly id: string;
  /** Weapon that evolves */
  readonly weaponId: string;
  /** Required ability */
  readonly abilityId: string;
  /** Name of the evolved weapon */
  readonly name: string;
  /** Description of the evolution */
  readonly description: string;
  /** Stat overrides for the evolved weapon */
  readonly baseDamage: number;
  readonly baseCooldown: number;
  /** Special behavior flags */
  readonly special: string;
}

/** All 16 evolution pairings — all cross-generational (weapon + ability from different gens) */
export const EVOLUTION_PAIRS: IEvolutionPair[] = [
  // === Boomer weapons ===
  {
    id: 'endless-groove',
    weaponId: 'record-player',
    abilityId: 'doomscrolling',
    name: 'Endless Groove',
    description: 'Aura becomes vortex pulling enemies inward while damaging',
    baseDamage: 40,
    baseCooldown: 0.15,
    special: 'vortex-pull',
  },
  {
    id: 'brunch-cannon',
    weaponId: 'rotary-phone',
    abilityId: 'avocado-toast',
    name: 'Brunch Cannon',
    description: 'Projectiles explode into 6 shards scattering in a circle',
    baseDamage: 55,
    baseCooldown: 0.20,
    special: 'shard-burst',
  },
  {
    id: 'gold-watch-whirlwind',
    weaponId: 'pocket-watch',
    abilityId: 'tiktok-dance',
    name: 'Gold Watch Whirlwind',
    description: 'Frontal arc becomes continuous 360-degree spin attack',
    baseDamage: 65,
    baseCooldown: 0.25,
    special: 'whirlwind-360',
  },
  {
    id: 'market-crash',
    weaponId: 'golf-club',
    abilityId: 'latchkey-kid',
    name: 'Market Crash',
    description: 'Massive knockback pulse that drops gold equal to 5% of damage',
    baseDamage: 60,
    baseCooldown: 1.0,
    special: 'gold-on-pulse',
  },

  // === Gen X weapons ===
  {
    id: 'estranged-fury',
    weaponId: 'house-key',
    abilityId: 'ok-boomer',
    name: 'Estranged Fury',
    description: 'Side strikes chain-lightning to 2 additional enemies per hit',
    baseDamage: 45,
    baseCooldown: 0.25,
    special: 'chain-on-melee',
  },
  {
    id: 'toxic-ledger',
    weaponId: 'cassette-tape',
    abilityId: 'crypto-bro',
    name: 'Toxic Ledger',
    description: 'Projectiles home toward enemies and drop bonus gold on kill',
    baseDamage: 50,
    baseCooldown: 0.30,
    special: 'homing-gold',
  },
  {
    id: 'legacy-drive',
    weaponId: 'floppy-disk',
    abilityId: 'social-security',
    name: 'Legacy Drive',
    description: 'Orbital discs doubled, each hit heals 2% of damage dealt',
    baseDamage: 35,
    baseCooldown: 0.15,
    special: 'orbital-lifesteal',
  },
  {
    id: 'trophy-case-slam',
    weaponId: 'beeper',
    abilityId: 'quiet-quitting',
    name: 'Trophy Case Slam',
    description: 'Detonations create persistent turrets that fire at nearby enemies',
    baseDamage: 55,
    baseCooldown: 0.35,
    special: 'turret-on-explode',
  },

  // === Millennial weapons ===
  {
    id: 'fiber-optic-mower',
    weaponId: 'modem',
    abilityId: 'lawn-maintenance',
    name: 'Fiber Optic Mower',
    description: 'Burst replaced by sweeping beam that cuts through all enemies',
    baseDamage: 60,
    baseCooldown: 0.20,
    special: 'sweep-beam',
  },
  {
    id: 'gig-economy-blitz',
    weaponId: 'selfie-stick',
    abilityId: 'stranger-danger',
    name: 'Gig Economy Blitz',
    description: 'Every 3rd hit dashes through enemies with brief invulnerability',
    baseDamage: 50,
    baseCooldown: 0.30,
    special: 'dash-on-combo',
  },
  {
    id: 'dead-zone',
    weaponId: 'lawn-sprinkler',
    abilityId: 'cancel-culture',
    name: 'Dead Zone',
    description: 'Pulse disables enemy special attacks and deals +30% damage',
    baseDamage: 45,
    baseCooldown: 0.20,
    special: 'silence-pulse',
  },
  {
    id: 'viral-bombardment',
    weaponId: 'ikea-manual',
    abilityId: 'flannel-armor',
    name: 'Viral Bombardment',
    description: 'Killed enemies fire mini-projectiles at nearest enemy, chains 5 times',
    baseDamage: 50,
    baseCooldown: 0.25,
    special: 'death-chain-projectile',
  },

  // === Gen Z weapons ===
  {
    id: 'perpetual-motion',
    weaponId: 'fidget-spinner',
    abilityId: 'bootstraps',
    name: 'Perpetual Motion',
    description: 'Orbit speed doubled, every rotation generates expanding shockwave',
    baseDamage: 35,
    baseCooldown: 0.12,
    special: 'orbital-shockwave',
  },
  {
    id: 'smashed-returns',
    weaponId: 'energy-drink',
    abilityId: 'participation-points',
    name: 'Smashed Returns',
    description: 'Thrown cans bounce between enemies up to 6 times, +10% damage per bounce',
    baseDamage: 40,
    baseCooldown: 0.25,
    special: 'bounce-chain',
  },
  {
    id: 'forbidden-feast',
    weaponId: 'tv-dinner',
    abilityId: 'whatever',
    name: 'Forbidden Feast',
    description: 'Zone radius doubled, killed enemies explode into chain-reaction sub-zones',
    baseDamage: 45,
    baseCooldown: 0.30,
    special: 'chain-reaction-zone',
  },
  {
    id: 'compound-interest',
    weaponId: 'ring-light',
    abilityId: 'woodstock-spirit-ability',
    name: 'Compound Interest',
    description: 'Debuff aura damage ramps exponentially, projectile splits at every 3rd enemy',
    baseDamage: 50,
    baseCooldown: 0.18,
    special: 'exponential-ramp',
  },
];

/**
 * Check which evolutions are available given the hero's current build.
 *
 * @param weaponTiers - Map of weaponId → current tier
 * @param abilityTiers - Map of abilityId → current tier
 * @param evolvedWeapons - Set of weaponIds already evolved
 * @returns List of available evolution pairs
 */
export function getAvailableEvolutions(
  weaponTiers: Record<string, number>,
  abilityTiers: Record<string, number>,
  evolvedWeapons: Set<string>
): IEvolutionPair[] {
  return EVOLUTION_PAIRS.filter((pair) => {
    // Weapon must be at T4 and not already evolved
    const weaponTier = weaponTiers[pair.weaponId] ?? 0;
    if (weaponTier < 4 || evolvedWeapons.has(pair.weaponId)) return false;

    // Paired ability must be at T4
    const abilityTier = abilityTiers[pair.abilityId] ?? 0;
    if (abilityTier < 4) return false;

    return true;
  });
}
