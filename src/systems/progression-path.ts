/**
 * Progression Path — linear diamond-gated unlock system.
 *
 * As players earn diamonds from achievements, they unlock items
 * in a fixed order. This ensures pacing — early unlocks are easy
 * to reach, late unlocks require mastery.
 *
 * Unlock types: heroes, weapons, abilities, meta upgrades, cosmetics.
 */

/** Types of things that can be unlocked */
export enum UnlockType {
  HERO = 'HERO',
  WEAPON = 'WEAPON',
  ABILITY = 'ABILITY',
  META_UPGRADE = 'META_UPGRADE',
  REROLL_CHARGE = 'REROLL_CHARGE',
  COSMETIC = 'COSMETIC',
}

/** A single unlock milestone */
export interface IUnlockMilestone {
  readonly diamondsRequired: number;
  readonly type: UnlockType;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
}

/**
 * The progression path — ordered list of unlocks.
 * Players unlock items as they accumulate diamonds.
 *
 * Design pacing:
 * - 0-20 diamonds: Easy early unlocks (abilities, basic weapons)
 * - 20-50 diamonds: Heroes + more weapons
 * - 50-100 diamonds: Advanced weapons + abilities
 * - 100-200: Elite unlocks + cosmetics
 * - 200+: Completionist rewards
 */
export const PROGRESSION_PATH: IUnlockMilestone[] = [
  // === EARLY GAME (0-20 diamonds) ===
  { diamondsRequired: 3, type: UnlockType.ABILITY, id: 'latchkey-kid', name: 'Latchkey Kid', description: 'Gen X armor ability', icon: '🔑' },
  { diamondsRequired: 5, type: UnlockType.WEAPON, id: 'cassette-tape', name: 'Cassette Tape', description: 'Boomerang projectile weapon', icon: '📼' },
  { diamondsRequired: 8, type: UnlockType.ABILITY, id: 'ok-boomer', name: 'OK Boomer', description: 'Chain lightning on kill', icon: '💬' },
  { diamondsRequired: 10, type: UnlockType.REROLL_CHARGE, id: 'reroll-2', name: 'Extra Reroll', description: '+1 reroll charge per run', icon: '🔄' },
  { diamondsRequired: 12, type: UnlockType.ABILITY, id: 'doomscrolling', name: 'Doomscrolling', description: 'Pickup range + enemy pull', icon: '📱' },
  { diamondsRequired: 15, type: UnlockType.WEAPON, id: 'beeper', name: 'Beeper', description: 'Delayed detonation projectile', icon: '📟' },
  { diamondsRequired: 18, type: UnlockType.ABILITY, id: 'reality-bites', name: 'Reality Bites', description: 'Flat damage from cynicism', icon: '😤' },
  { diamondsRequired: 20, type: UnlockType.ABILITY, id: 'quiet-quitting', name: 'Quiet Quitting', description: 'Global cooldown reduction', icon: '🖥️' },

  // === MID GAME (20-50 diamonds) ===
  { diamondsRequired: 25, type: UnlockType.WEAPON, id: 'tv-dinner', name: 'TV Dinner', description: 'Drop zone with slow effect', icon: '📺' },
  { diamondsRequired: 28, type: UnlockType.ABILITY, id: 'avocado-toast', name: 'Avocado Toast', description: 'Slow enemies on hit', icon: '🥑' },
  { diamondsRequired: 32, type: UnlockType.WEAPON, id: 'lawn-sprinkler', name: 'Lawn Sprinkler', description: 'Random spray projectiles', icon: '💦' },
  { diamondsRequired: 35, type: UnlockType.ABILITY, id: 'crypto-bro', name: 'Crypto Bro', description: 'Critical hit chance + damage', icon: '📈' },
  { diamondsRequired: 38, type: UnlockType.WEAPON, id: 'selfie-stick', name: 'Selfie Stick', description: 'Extended melee with stun', icon: '🤳' },
  { diamondsRequired: 42, type: UnlockType.ABILITY, id: 'hustle-culture', name: 'Hustle Culture', description: 'Speed burst on kill', icon: '⚡' },
  { diamondsRequired: 45, type: UnlockType.ABILITY, id: 'cancel-culture', name: 'Cancel Culture', description: 'Vulnerability on hit', icon: '🚫' },
  { diamondsRequired: 50, type: UnlockType.WEAPON, id: 'energy-drink', name: 'Energy Drink', description: 'Chaotic area melee', icon: '🥤' },

  // === LATE GAME (50-100 diamonds) ===
  { diamondsRequired: 55, type: UnlockType.ABILITY, id: 'tiktok-dance', name: 'TikTok Dance', description: 'Periodic AoE damage burst', icon: '💃' },
  { diamondsRequired: 60, type: UnlockType.WEAPON, id: 'ikea-manual', name: 'IKEA Manual', description: 'Cardinal direction projectiles', icon: '📄' },
  { diamondsRequired: 65, type: UnlockType.ABILITY, id: 'ring-light-glow', name: 'Ring Light Glow', description: 'Global damage multiplier', icon: '💡' },
  { diamondsRequired: 70, type: UnlockType.WEAPON, id: 'ring-light', name: 'Ring Light', description: 'Debuff aura — slows enemies', icon: '💡' },
  { diamondsRequired: 75, type: UnlockType.ABILITY, id: 'infinite-loop', name: 'Infinite Loop', description: 'Pierce + area + re-fire', icon: '♾️' },
  { diamondsRequired: 80, type: UnlockType.ABILITY, id: 'student-debt', name: 'Student Debt', description: 'Heavy flat damage', icon: '🎓' },
  { diamondsRequired: 85, type: UnlockType.ABILITY, id: 'energy-rush', name: 'Energy Rush', description: 'Heal + speed on kill', icon: '🥤' },
  { diamondsRequired: 90, type: UnlockType.ABILITY, id: 'sprinkler-run', name: 'Sprinkler Run', description: 'Wet debuff for bonus damage', icon: '💦' },
  { diamondsRequired: 95, type: UnlockType.REROLL_CHARGE, id: 'reroll-3', name: 'Another Reroll', description: '+1 more reroll per run', icon: '🔄' },
  { diamondsRequired: 100, type: UnlockType.ABILITY, id: 'fomo', name: 'FOMO', description: '+Luck for better offerings', icon: '📊' },

  // === ENDGAME (100+ diamonds) ===
  { diamondsRequired: 110, type: UnlockType.ABILITY, id: 'on-call', name: 'On Call', description: 'CD reset on kill', icon: '📟' },
  { diamondsRequired: 120, type: UnlockType.ABILITY, id: 'mixtape-side-a', name: 'Mixtape Side A', description: 'Cooldown Reduction per weapon equipped', icon: '🎵' },
  { diamondsRequired: 130, type: UnlockType.ABILITY, id: 'flannel-armor', name: 'Flannel Armor', description: 'HP regeneration', icon: '🧥' },
  { diamondsRequired: 140, type: UnlockType.ABILITY, id: 'stranger-danger', name: 'Stranger Danger', description: 'Nearby enemy vulnerability', icon: '🚷' },
  { diamondsRequired: 150, type: UnlockType.ABILITY, id: 'whatever', name: 'Whatever', description: 'Periodic shield bubble', icon: '🤷' },
  { diamondsRequired: 160, type: UnlockType.ABILITY, id: 'slacker-dividend', name: 'Slacker Dividend', description: 'Pickup range boost', icon: '😌' },
  { diamondsRequired: 170, type: UnlockType.ABILITY, id: 'participation-points', name: 'Participation Points', description: 'Stacking vulnerability', icon: '🏅' },
  { diamondsRequired: 180, type: UnlockType.ABILITY, id: 'side-income', name: 'Side Income', description: 'Auto-collect drops', icon: '💰' },
  { diamondsRequired: 200, type: UnlockType.REROLL_CHARGE, id: 'reroll-4', name: 'Max Rerolls', description: '+1 more reroll per run', icon: '🔄' },
];

/**
 * Get all unlocks the player has earned based on diamond count.
 */
export function getUnlockedItems(totalDiamonds: number): IUnlockMilestone[] {
  return PROGRESSION_PATH.filter((m) => m.diamondsRequired <= totalDiamonds);
}

/**
 * Get the next unlock milestone.
 */
export function getNextMilestone(totalDiamonds: number): IUnlockMilestone | null {
  return PROGRESSION_PATH.find((m) => m.diamondsRequired > totalDiamonds) ?? null;
}
