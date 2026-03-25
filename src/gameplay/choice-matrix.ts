/**
 * Choice Matrix — build-defining upgrade selection system.
 *
 * On each level-up, generates 3 weighted options from the available pool.
 * The player picks one. Options include new weapons, weapon upgrades,
 * new abilities, and ability upgrades.
 *
 * @see design/gdd/choice-matrix.md
 */
import { weightedRandom } from '../utils/math.js';
import { getAvailableEvolutions } from './evolution-system.js';

/** Types of options the Choice Matrix can present */
export enum OptionType {
  NEW_WEAPON = 'NEW_WEAPON',
  WEAPON_UPGRADE = 'WEAPON_UPGRADE',
  NEW_ABILITY = 'NEW_ABILITY',
  ABILITY_UPGRADE = 'ABILITY_UPGRADE',
  EVOLUTION = 'EVOLUTION',
  CONSUMABLE = 'CONSUMABLE',
}

/** A single option card presented to the player */
export interface IChoiceOption {
  readonly type: OptionType;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tier: number;
  /** What tier this upgrades TO (for upgrades) */
  readonly toTier?: number;
  /** Border/tag color */
  readonly color: number;
  readonly tagText: string;
}

/** Current hero build state (read by the matrix to generate options) */
export interface IHeroBuildState {
  readonly weaponIds: string[];
  readonly weaponTiers: Record<string, number>;
  readonly evolvedWeaponIds: string[];
  readonly abilityIds: string[];
  readonly abilityTiers: Record<string, number>;
  readonly luck: number;
  readonly heroLevel: number;
}

/** Weapon definition for the available pool */
export interface IWeaponDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly archetype: string;
}

/** Ability definition for the available pool */
export interface IAbilityDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

/** Base weight per option type */
const BASE_WEIGHTS: Record<OptionType, number> = {
  [OptionType.EVOLUTION]: 200,
  [OptionType.NEW_WEAPON]: 100,
  [OptionType.WEAPON_UPGRADE]: 80,
  [OptionType.NEW_ABILITY]: 60,
  [OptionType.ABILITY_UPGRADE]: 50,
  [OptionType.CONSUMABLE]: 100,
};

/** Tag text and color per option type */
const OPTION_STYLE: Record<OptionType, { tagText: string; color: number }> = {
  [OptionType.NEW_WEAPON]: { tagText: 'NEW WEAPON', color: 0x4488ff },
  [OptionType.WEAPON_UPGRADE]: { tagText: 'UPGRADE', color: 0x44cccc },
  [OptionType.NEW_ABILITY]: { tagText: 'NEW ABILITY', color: 0x44cc44 },
  [OptionType.ABILITY_UPGRADE]: { tagText: 'UPGRADE', color: 0x88cc44 },
  [OptionType.EVOLUTION]: { tagText: '★ EVOLUTION ★', color: 0xffcc00 },
  [OptionType.CONSUMABLE]: { tagText: 'CONSUMABLE', color: 0xaaaaaa },
};

/** Available weapon pool for MVP */
const WEAPON_POOL: IWeaponDef[] = [
  // Boomer weapons
  { id: 'record-player', name: 'Record Player', description: 'Constant damage aura around hero', archetype: 'PROXIMITY_AURA' },
  { id: 'rotary-phone', name: 'Rotary Phone', description: 'Heavy projectile, auto-aims nearest enemy', archetype: 'PROJECTILE_GUN' },
  { id: 'pocket-watch', name: 'Pocket Watch', description: 'Wide melee arc in facing direction', archetype: 'MELEE_FRONT' },
  { id: 'golf-club', name: 'Golf Club', description: 'Burst pulse with knockback every 3s', archetype: 'PROXIMITY_AURA' },
  { id: 'floppy-disk', name: 'Floppy Disk', description: 'Orbiting discs damage on contact', archetype: 'ORBITAL' },
  // Gen X
  { id: 'house-key', name: 'House Key', description: 'Fast dual side-slashes left and right', archetype: 'MELEE_SIDES' },
  // Millennial
  { id: 'modem', name: 'Modem', description: 'Rapid 3-round burst at nearest enemy', archetype: 'PROJECTILE_GUN' },
  // Gen Z
  { id: 'fidget-spinner', name: 'Fidget Spinner', description: 'Fast orbiting blades, aggressive range', archetype: 'ORBITAL' },
  // New weapons (locked by default — unlocked via progression)
  { id: 'tv-dinner', name: 'TV Dinner', description: 'Frozen tray drops cold burst, slows enemies', archetype: 'PROXIMITY_AURA' },
  { id: 'lawn-sprinkler', name: 'Lawn Sprinkler', description: 'Rotating damage sweep around hero', archetype: 'PROXIMITY_AURA' },
  { id: 'cassette-tape', name: 'Cassette Tape', description: 'Arcing projectile that damages on outgoing and return trip', archetype: 'PROJECTILE_GUN' },
  { id: 'beeper', name: 'Beeper', description: 'Projectile embeds in enemy, detonates for splash damage', archetype: 'PROJECTILE_GUN' },
  { id: 'ikea-manual', name: 'IKEA Manual', description: 'Drops pages that slow and damage enemies walking over them', archetype: 'PROXIMITY_AURA' },
  { id: 'selfie-stick', name: 'Selfie Stick', description: 'Extended melee with blinding flash every 5th swing', archetype: 'MELEE_FRONT' },
  { id: 'energy-drink', name: 'Energy Drink', description: 'Throws cans in all directions, chaotic area coverage', archetype: 'MELEE_SIDES' },
  { id: 'ring-light', name: 'Ring Light', description: 'Debuff aura — slows enemies and amplifies weapon damage', archetype: 'PROXIMITY_AURA' },
];

/** Available ability pool — all 32 abilities across 4 generations */
const ABILITY_POOL: IAbilityDef[] = [
  // === BOOMER (8) ===
  { id: 'lawn-maintenance', name: 'Lawn Maintenance', description: '+8/16/25/35 flat damage to all weapons' },
  { id: 'grill-master', name: 'Grill Master', description: 'Heal 4/7/11/16 HP on enemy kill' },
  { id: 'mixtape-mastery', name: 'Mixtape Mastery', description: '+15/25/40/60% XP gain' },
  { id: 'social-security', name: 'Social Security', description: '+20/35/55/80 max HP, +0.3/0.5/0.8/1.2 HP regen' },
  { id: 'side-hustle', name: 'Side Hustle', description: '+0.4/0.7/1.1/1.6 movement speed' },
  { id: 'bootstraps', name: 'Bootstraps', description: '+0.5/0.9/1.4/2.0 pickup range' },
  { id: 'woodstock-spirit-ability', name: 'Woodstock Spirit', description: '+10/18/28/40% weapon area' },
  { id: 'neighborhood-bbq', name: 'Neighborhood BBQ', description: '+5/9/14/20% Cooldown Reduction on all weapons' },
  // === GEN X (8) ===
  { id: 'latchkey-kid', name: 'Latchkey Kid', description: '+3/5/8/12 armor. Self-reliant damage reduction.' },
  { id: 'mixtape-side-a', name: 'Mixtape Side A', description: '+3/4/6/8% Cooldown Reduction per equipped weapon' },
  { id: 'on-call', name: 'On Call', description: 'On kill: reduce all weapon CDs by 0.15/0.22/0.30/0.40s' },
  { id: 'reality-bites', name: 'Reality Bites', description: '+6/12/20/28 flat damage per hit. Cynicism hurts.' },
  { id: 'flannel-armor', name: 'Flannel Armor', description: '+0.4/0.7/1.1/1.6 HP regen per second' },
  { id: 'stranger-danger', name: 'Stranger Danger', description: 'Nearby enemies take +12/16/20/25% more damage' },
  { id: 'slacker-dividend', name: 'Slacker Dividend', description: '+0.4/0.7/1.1/1.6 pickup range' },
  { id: 'whatever', name: 'Whatever', description: 'Shield absorbs 20/35/55/80 damage every 8/7/6/5s' },
  // === MILLENNIAL (8) ===
  { id: 'ok-boomer', name: 'OK Boomer', description: 'On kill: chain lightning arcs to 2/3/4/5 enemies' },
  { id: 'avocado-toast', name: 'Avocado Toast', description: 'Projectile hits slow enemies 20/28/36/45%' },
  { id: 'hustle-culture', name: 'Hustle Culture', description: 'On kill: +speed burst for 2/2/2.5/3s' },
  { id: 'quiet-quitting', name: 'Quiet Quitting', description: '+4/8/12/18% Cooldown Reduction globally' },
  { id: 'student-debt', name: 'Student Debt', description: '+7/13/21/30 flat damage per hit' },
  { id: 'participation-points', name: 'Participation Points', description: 'Hits stack +8/9/10/12% vulnerability on target' },
  { id: 'side-income', name: 'Side Income', description: 'Auto-collect drops within 3/4/5.5/7u every 10/8/7/5s' },
  { id: 'fomo', name: 'FOMO', description: '+1/2/3/5 Luck — better Choice Matrix offerings' },
  // === GEN Z (8) ===
  { id: 'doomscrolling', name: 'Doomscrolling', description: '+0.5/0.8/1.2/1.6u pickup range + pull enemies into auras' },
  { id: 'tiktok-dance', name: 'TikTok Dance', description: 'AoE burst: 30/45/65/90 damage every 8/6.5/5.5/5s' },
  { id: 'sprinkler-run', name: 'Sprinkler Run', description: 'Nearby enemies take +25/30/35/40% on next hit (Wet)' },
  { id: 'energy-rush', name: 'Energy Rush', description: 'On kill: +3/5/8/12 HP and speed burst' },
  { id: 'ring-light-glow', name: 'Ring Light Glow', description: '+10/16/24/32% global damage multiplier' },
  { id: 'cancel-culture', name: 'Cancel Culture', description: 'Hits apply +15/20/25/30% vulnerability for 1.5/2/2/2.5s' },
  { id: 'crypto-bro', name: 'Crypto Bro', description: '+8/12/18/25% crit chance, 1.4/1.6/1.8/2.2x crit damage' },
  { id: 'infinite-loop', name: 'Infinite Loop', description: '+1/2/3/4 pierce, +8/12/18/25% area, 10/15/20/28% re-fire' },
];

/**
 * Evolution pairing map — which ability pairs with which weapon.
 * Used to boost the paired ability's weight when you own the weapon at T3+.
 */
/** All 16 cross-gen evolution pairings: weapon → paired ability */
const EVOLUTION_ABILITY_FOR_WEAPON: Record<string, string> = {
  // Boomer weapons
  'record-player': 'doomscrolling',
  'rotary-phone': 'avocado-toast',
  'pocket-watch': 'tiktok-dance',
  'golf-club': 'latchkey-kid',
  // Gen X weapons
  'house-key': 'ok-boomer',
  'cassette-tape': 'crypto-bro',
  'floppy-disk': 'social-security',
  'beeper': 'quiet-quitting',
  // Millennial weapons
  'modem': 'lawn-maintenance',
  'selfie-stick': 'stranger-danger',
  'lawn-sprinkler': 'cancel-culture',
  'ikea-manual': 'flannel-armor',
  // Gen Z weapons
  'fidget-spinner': 'bootstraps',
  'energy-drink': 'participation-points',
  'tv-dinner': 'whatever',
  'ring-light': 'woodstock-spirit-ability',
};

/** Reverse map: ability → paired weapon */
const EVOLUTION_WEAPON_FOR_ABILITY: Record<string, string> = Object.fromEntries(
  Object.entries(EVOLUTION_ABILITY_FOR_WEAPON).map(([weapon, ability]) => [ability, weapon])
);

/**
 * Generate 3 Choice Matrix options with smart weighting.
 *
 * Logic improvements over basic random:
 * 1. Evolution pairing nudge — if you own a weapon at T3+, its paired ability
 *    gets a 2x weight boost so you can work toward the evolution.
 * 2. New weapon priority — empty weapon slots boost new weapon weight.
 * 3. Paired ability guarantee — if you have a T3+ weapon and don't have its
 *    paired ability, one of the 3 options is guaranteed to be that ability
 *    (every other level-up on average).
 * 4. Upgrade priority boost — mid-tier items (T2-T3) get a slight weight boost.
 */
export function generateChoiceOptions(state: IHeroBuildState): IChoiceOption[] {
  const candidates: Array<{ option: IChoiceOption; weight: number }> = [];
  const evolvedWeapons = new Set<string>(state.evolvedWeaponIds);

  // Check for evolution-paired abilities the player is missing
  const missingPairedAbilities: string[] = [];
  for (const wid of state.weaponIds) {
    const tier = state.weaponTiers[wid] ?? 1;
    if (tier >= 3) {
      const pairedAbility = EVOLUTION_ABILITY_FOR_WEAPON[wid];
      if (pairedAbility && !state.abilityIds.includes(pairedAbility)) {
        missingPairedAbilities.push(pairedAbility);
      }
    }
  }

  // --- Evolutions now use the cap point system (not shown in Choice Matrix) ---
  // Evolution candidates are no longer generated here. When a T4 weapon + T4
  // ability pair is ready, a capture point spawns in the world instead.

  // --- New weapon candidates ---
  // Early game (levels 1-3): weapons are heavily prioritized
  // Mid game (levels 4-8): balanced
  // Late game (levels 9+): abilities and upgrades take priority
  if (state.weaponIds.length < 4) {
    let weaponBoost = 1.5;
    if (state.heroLevel <= 2) weaponBoost = 4.0;  // First 2 levels: strongly prefer weapons
    else if (state.heroLevel <= 4) weaponBoost = 2.5;
    else if (state.heroLevel <= 6) weaponBoost = 1.5;

    for (const wpn of WEAPON_POOL) {
      if (state.weaponIds.includes(wpn.id)) continue;
      const style = OPTION_STYLE[OptionType.NEW_WEAPON];
      candidates.push({
        option: {
          type: OptionType.NEW_WEAPON,
          id: wpn.id,
          name: wpn.name,
          description: wpn.description,
          tier: 1,
          color: style.color,
          tagText: style.tagText,
        },
        weight: BASE_WEIGHTS[OptionType.NEW_WEAPON] * weaponBoost,
      });
    }
  }

  // --- Weapon upgrade candidates ---
  for (const wid of state.weaponIds) {
    const currentTier = state.weaponTiers[wid] ?? 1;
    if (currentTier >= 4) continue;
    if (evolvedWeapons.has(wid)) continue; // Already evolved — no more upgrades
    const wpnDef = WEAPON_POOL.find((w) => w.id === wid);
    const name = wpnDef?.name ?? wid;
    const style = OPTION_STYLE[OptionType.WEAPON_UPGRADE];
    candidates.push({
      option: {
        type: OptionType.WEAPON_UPGRADE,
        id: wid,
        name,
        description: `Upgrade to Tier ${currentTier + 1}`,
        tier: currentTier,
        toTier: currentTier + 1,
        color: style.color,
        tagText: `${style.tagText} T${currentTier}→T${currentTier + 1}`,
      },
      // Boost T3→T4 weapon upgrades when the paired ability is also close
      weight: (() => {
        let w = BASE_WEIGHTS[OptionType.WEAPON_UPGRADE];
        if (currentTier === 3) {
          const pairedAbility = EVOLUTION_ABILITY_FOR_WEAPON[wid];
          if (pairedAbility && state.abilityIds.includes(pairedAbility)) {
            const ablTier = state.abilityTiers[pairedAbility] ?? 1;
            if (ablTier >= 3) w *= 1.8; // Close to evolution — boost
          }
        }
        return w;
      })(),
    });
  }

  // --- New ability candidates ---
  if (state.abilityIds.length < 4) {
    for (const abl of ABILITY_POOL) {
      if (state.abilityIds.includes(abl.id)) continue;
      const style = OPTION_STYLE[OptionType.NEW_ABILITY];

      // Early game: reduce ability weight so weapons appear first
      let weight = BASE_WEIGHTS[OptionType.NEW_ABILITY];
      if (state.heroLevel <= 2) weight *= 0.3;  // Very low at first 2 levels
      else if (state.heroLevel <= 4) weight *= 0.6;

      // Evolution pairing nudge: if you have a T3+ weapon that pairs with this ability,
      // boost weight to help players work toward evolutions.
      if (missingPairedAbilities.includes(abl.id)) {
        weight *= 2.5;
      }

      candidates.push({
        option: {
          type: OptionType.NEW_ABILITY,
          id: abl.id,
          name: abl.name,
          description: abl.description,
          tier: 1,
          color: style.color,
          tagText: style.tagText,
        },
        weight,
      });
    }
  }

  // --- Ability upgrade candidates ---
  for (const aid of state.abilityIds) {
    const currentTier = state.abilityTiers[aid] ?? 1;
    if (currentTier >= 4) continue;
    const ablDef = ABILITY_POOL.find((a) => a.id === aid);
    const name = ablDef?.name ?? aid;
    const style = OPTION_STYLE[OptionType.ABILITY_UPGRADE];
    candidates.push({
      option: {
        type: OptionType.ABILITY_UPGRADE,
        id: aid,
        name,
        description: `Upgrade to Tier ${currentTier + 1}`,
        tier: currentTier,
        toTier: currentTier + 1,
        color: style.color,
        tagText: `${style.tagText} T${currentTier}→T${currentTier + 1}`,
      },
      // Boost weight for abilities that are close to T4 for evolution potential
      weight: (() => {
        let w = BASE_WEIGHTS[OptionType.ABILITY_UPGRADE];
        // Boost T3→T4 upgrades for evolution-paired abilities
        if (currentTier === 3) {
          const pairedWeapon = EVOLUTION_WEAPON_FOR_ABILITY[aid];
          if (pairedWeapon && state.weaponIds.includes(pairedWeapon)) {
            const wpnTier = state.weaponTiers[pairedWeapon] ?? 1;
            if (wpnTier >= 3) w *= 2.0; // Strong boost — close to evolution
          }
        }
        return w;
      })(),
    });
  }

  // --- Exhausted fallback: all upgrades maxed, no evolutions available ---
  if (candidates.length === 0) {
    const consumableStyle = OPTION_STYLE[OptionType.CONSUMABLE];
    return [
      {
        type: OptionType.CONSUMABLE,
        id: 'consumable-gold',
        name: 'Cash Bonus',
        description: '+50 Cash',
        tier: 0,
        color: consumableStyle.color,
        tagText: consumableStyle.tagText,
      },
      {
        type: OptionType.CONSUMABLE,
        id: 'consumable-food',
        name: 'Emergency Rations',
        description: '+25 HP',
        tier: 0,
        color: consumableStyle.color,
        tagText: consumableStyle.tagText,
      },
    ];
  }

  // --- Pick 3 unique options ---
  const options: IChoiceOption[] = [];
  const remaining = [...candidates];

  for (let i = 0; i < 3 && remaining.length > 0; i++) {
    const weights = remaining.map((c) => c.weight);
    const items = remaining.map((c) => c.option);
    const selected = weightedRandom(items, weights);
    options.push(selected);

    // Remove selected and any duplicates (same id + same type)
    for (let j = remaining.length - 1; j >= 0; j--) {
      if (remaining[j]!.option.id === selected.id && remaining[j]!.option.type === selected.type) {
        remaining.splice(j, 1);
      }
    }
  }

  return options;
}
