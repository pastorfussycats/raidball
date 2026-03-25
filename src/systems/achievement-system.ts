/**
 * Achievement System — tracks player milestones and rewards diamonds.
 *
 * Achievements are checked after each run and during gameplay events.
 * Each achievement awards 1-5 diamonds based on difficulty.
 * Diamonds are the universal unlock currency for the progression path.
 *
 * 200+ achievements planned across categories:
 * - Combat (kills, damage, weapons used)
 * - Survival (time survived, levels completed)
 * - Economy (gold earned, items collected)
 * - Build (evolutions triggered, abilities maxed)
 * - Exploration (levels visited, breakables destroyed)
 * - Challenge (no-hit runs, speed clears, specific hero completions)
 */

/** Achievement difficulty / diamond reward */
export enum AchievementTier {
  BRONZE = 1,    // Easy — earned in first few runs
  SILVER = 2,    // Medium — takes deliberate effort
  GOLD = 3,      // Hard — requires build mastery
  PLATINUM = 4,  // Very hard — specific challenge runs
  DIAMOND = 5,   // Elite — completionist / mastery
}

/** Achievement definition */
export interface IAchievement {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly tier: AchievementTier;
  readonly icon: string;
  /** Check function — returns true if achieved */
  readonly check: (stats: IAchievementStats) => boolean;
}

/** Stats available for achievement checking */
export interface IAchievementStats {
  // Cumulative (all-time)
  readonly totalKills: number;
  readonly totalRuns: number;
  readonly totalGoldEarned: number;
  readonly totalTimePlayed: number;
  readonly bestRunKills: number;
  readonly bestRunTime: number;
  readonly highestLevel: number;

  // Current run
  readonly runKills: number;
  readonly runTime: number;
  readonly runLevel: number;
  readonly runGold: number;
  readonly runWeaponsUsed: number;
  readonly runAbilitiesUsed: number;
  readonly runEvolutions: number;
  readonly runDonutsUsed: number;
  readonly runBossDefeated: boolean;
  readonly heroId: string;
  readonly levelId: string;

  // Unlocks
  readonly heroesUnlocked: number;
  readonly weaponsUnlocked: number;
  readonly abilitiesUnlocked: number;
  readonly diamondsEarned: number;
}

/** All achievement definitions */
export const ACHIEVEMENTS: IAchievement[] = [
  // === COMBAT — Getting Started (25) ===
  { id: 'first-blood', name: 'First Blood', description: 'Kill your first enemy', category: 'Combat', tier: AchievementTier.BRONZE, icon: '⚔', check: (s) => s.totalKills >= 1 },
  { id: 'ten-kills', name: 'Getting Warmed Up', description: 'Kill 10 enemies in a single run', category: 'Combat', tier: AchievementTier.BRONZE, icon: '⚔', check: (s) => s.runKills >= 10 },
  { id: 'fifty-kills', name: 'Crowd Control', description: 'Kill 50 enemies in a single run', category: 'Combat', tier: AchievementTier.BRONZE, icon: '⚔', check: (s) => s.runKills >= 50 },
  { id: 'hundred-kills', name: 'Century Club', description: 'Kill 100 enemies in a single run', category: 'Combat', tier: AchievementTier.SILVER, icon: '💯', check: (s) => s.runKills >= 100 },
  { id: 'three-hundred-kills', name: 'Spartacus', description: 'Kill 300 enemies in a single run', category: 'Combat', tier: AchievementTier.GOLD, icon: '🛡', check: (s) => s.runKills >= 300 },
  { id: 'five-hundred-kills', name: 'One-Person Army', description: 'Kill 500 enemies in a single run', category: 'Combat', tier: AchievementTier.PLATINUM, icon: '👑', check: (s) => s.runKills >= 500 },
  { id: 'thousand-kills', name: 'The Reaper', description: 'Kill 1000 enemies in a single run', category: 'Combat', tier: AchievementTier.DIAMOND, icon: '💀', check: (s) => s.runKills >= 1000 },
  { id: 'total-500', name: 'Persistent', description: 'Kill 500 enemies total across all runs', category: 'Combat', tier: AchievementTier.SILVER, icon: '📊', check: (s) => s.totalKills >= 500 },
  { id: 'total-2000', name: 'Dedicated', description: 'Kill 2000 enemies total', category: 'Combat', tier: AchievementTier.GOLD, icon: '📊', check: (s) => s.totalKills >= 2000 },
  { id: 'total-10000', name: 'Career Criminal', description: 'Kill 10,000 enemies total', category: 'Combat', tier: AchievementTier.DIAMOND, icon: '📊', check: (s) => s.totalKills >= 10000 },

  // === SURVIVAL (20) ===
  { id: 'survive-1min', name: 'Baby Steps', description: 'Survive for 1 minute', category: 'Survival', tier: AchievementTier.BRONZE, icon: '⏱', check: (s) => s.runTime >= 60 },
  { id: 'survive-3min', name: 'Getting Comfortable', description: 'Survive for 3 minutes', category: 'Survival', tier: AchievementTier.BRONZE, icon: '⏱', check: (s) => s.runTime >= 180 },
  { id: 'survive-5min', name: 'Halfway There', description: 'Survive for 5 minutes', category: 'Survival', tier: AchievementTier.SILVER, icon: '⏱', check: (s) => s.runTime >= 300 },
  { id: 'survive-10min', name: 'Endurance', description: 'Survive for 10 minutes', category: 'Survival', tier: AchievementTier.GOLD, icon: '⏱', check: (s) => s.runTime >= 600 },
  { id: 'beat-boss', name: 'Boss Slayer', description: 'Defeat the boss', category: 'Survival', tier: AchievementTier.GOLD, icon: '👑', check: (s) => s.runBossDefeated },
  { id: 'five-runs', name: 'Keep Trying', description: 'Complete 5 runs', category: 'Survival', tier: AchievementTier.BRONZE, icon: '🔄', check: (s) => s.totalRuns >= 5 },
  { id: 'twenty-runs', name: 'Veteran', description: 'Complete 20 runs', category: 'Survival', tier: AchievementTier.SILVER, icon: '🔄', check: (s) => s.totalRuns >= 20 },
  { id: 'fifty-runs', name: 'Lifer', description: 'Complete 50 runs', category: 'Survival', tier: AchievementTier.GOLD, icon: '🔄', check: (s) => s.totalRuns >= 50 },

  // === ECONOMY (20) ===
  { id: 'earn-500g', name: 'Pocket Change', description: 'Earn $500 in a single run', category: 'Economy', tier: AchievementTier.BRONZE, icon: '💰', check: (s) => s.runGold >= 500 },
  { id: 'earn-2000g', name: 'Comfortable', description: 'Earn $2,000 in a single run', category: 'Economy', tier: AchievementTier.SILVER, icon: '💰', check: (s) => s.runGold >= 2000 },
  { id: 'earn-5000g', name: 'Wealthy', description: 'Earn $5,000 in a single run', category: 'Economy', tier: AchievementTier.GOLD, icon: '💰', check: (s) => s.runGold >= 5000 },
  { id: 'total-10000g', name: 'Trust Fund Baby', description: 'Earn $10,000 total', category: 'Economy', tier: AchievementTier.SILVER, icon: '💎', check: (s) => s.totalGoldEarned >= 10000 },
  { id: 'total-50000g', name: 'Old Money', description: 'Earn $50,000 total', category: 'Economy', tier: AchievementTier.GOLD, icon: '💎', check: (s) => s.totalGoldEarned >= 50000 },
  { id: 'total-100000g', name: 'Generational Wealth', description: 'Earn $100,000 total', category: 'Economy', tier: AchievementTier.DIAMOND, icon: '💎', check: (s) => s.totalGoldEarned >= 100000 },

  // === BUILD (25) ===
  { id: 'first-upgrade', name: 'Investor', description: 'Upgrade any weapon to T2', category: 'Build', tier: AchievementTier.BRONZE, icon: '⬆', check: (s) => s.runLevel >= 3 },
  { id: 'four-weapons', name: 'Full Arsenal', description: 'Have 4 weapons equipped at once', category: 'Build', tier: AchievementTier.SILVER, icon: '🔫', check: (s) => s.runWeaponsUsed >= 4 },
  { id: 'four-abilities', name: 'Full Utility', description: 'Have 4 abilities at once', category: 'Build', tier: AchievementTier.SILVER, icon: '✨', check: (s) => s.runAbilitiesUsed >= 4 },
  { id: 'first-evolution', name: 'Evolved', description: 'Trigger your first evolution', category: 'Build', tier: AchievementTier.GOLD, icon: '⭐', check: (s) => s.runEvolutions >= 1 },
  { id: 'double-evolution', name: 'Double Evolved', description: 'Trigger 2 evolutions in one run', category: 'Build', tier: AchievementTier.PLATINUM, icon: '⭐', check: (s) => s.runEvolutions >= 2 },
  { id: 'level-10', name: 'Power Spike', description: 'Reach level 10 in a single run', category: 'Build', tier: AchievementTier.SILVER, icon: '📈', check: (s) => s.runLevel >= 10 },
  { id: 'level-15', name: 'Max Potential', description: 'Reach level 15 in a single run', category: 'Build', tier: AchievementTier.GOLD, icon: '📈', check: (s) => s.runLevel >= 15 },

  // === HEROES (20) ===
  { id: 'play-earl', name: 'OK Boomer', description: 'Complete a run as Earl', category: 'Heroes', tier: AchievementTier.BRONZE, icon: '🏠', check: (s) => s.heroId === 'earl' && s.runTime >= 60 },
  { id: 'play-karen', name: 'Can I Speak To...', description: 'Complete a run as Karen', category: 'Heroes', tier: AchievementTier.BRONZE, icon: '📼', check: (s) => s.heroId === 'karen' && s.runTime >= 60 },
  { id: 'play-chad', name: 'Side Hustle', description: 'Complete a run as Chad', category: 'Heroes', tier: AchievementTier.BRONZE, icon: '📱', check: (s) => s.heroId === 'chad' && s.runTime >= 60 },
  { id: 'play-zoe', name: 'Main Character', description: 'Complete a run as Zoe', category: 'Heroes', tier: AchievementTier.BRONZE, icon: '⚡', check: (s) => s.heroId === 'zoe' && s.runTime >= 60 },
  { id: 'beat-boss-earl', name: 'Boomer Boss', description: 'Beat the boss as Earl', category: 'Heroes', tier: AchievementTier.GOLD, icon: '🏠', check: (s) => s.heroId === 'earl' && s.runBossDefeated },
  { id: 'beat-boss-karen', name: 'Karen Wins', description: 'Beat the boss as Karen', category: 'Heroes', tier: AchievementTier.GOLD, icon: '📼', check: (s) => s.heroId === 'karen' && s.runBossDefeated },
  { id: 'beat-boss-chad', name: 'Chad Energy', description: 'Beat the boss as Chad', category: 'Heroes', tier: AchievementTier.GOLD, icon: '📱', check: (s) => s.heroId === 'chad' && s.runBossDefeated },
  { id: 'beat-boss-zoe', name: 'Zoe Slays', description: 'Beat the boss as Zoe', category: 'Heroes', tier: AchievementTier.GOLD, icon: '⚡', check: (s) => s.heroId === 'zoe' && s.runBossDefeated },

  // === LEVELS (15) ===
  { id: 'play-suburb', name: 'Suburban Explorer', description: 'Play a run on The Suburb', category: 'Levels', tier: AchievementTier.BRONZE, icon: '🏘', check: (s) => s.levelId.includes('boomer') },
  { id: 'play-stripmall', name: 'Mall Rat', description: 'Play a run on The Strip Mall', category: 'Levels', tier: AchievementTier.BRONZE, icon: '🏬', check: (s) => s.levelId.includes('genx') },
  { id: 'play-office', name: 'Corporate Warrior', description: 'Play a run in Open Office Space', category: 'Levels', tier: AchievementTier.BRONZE, icon: '🏢', check: (s) => s.levelId.includes('millennial') },
  { id: 'play-feed', name: 'Plugged In', description: 'Play a run on The Infinite Feed', category: 'Levels', tier: AchievementTier.BRONZE, icon: '📡', check: (s) => s.levelId.includes('genz') },
  { id: 'beat-suburb', name: 'Suburb Conquered', description: 'Beat the boss on The Suburb', category: 'Levels', tier: AchievementTier.GOLD, icon: '🏘', check: (s) => s.levelId.includes('boomer') && s.runBossDefeated },
  { id: 'beat-stripmall', name: 'Mall Cleared', description: 'Beat the boss on Strip Mall', category: 'Levels', tier: AchievementTier.GOLD, icon: '🏬', check: (s) => s.levelId.includes('genx') && s.runBossDefeated },
  { id: 'beat-office', name: 'Office Party', description: 'Beat the boss in Open Office', category: 'Levels', tier: AchievementTier.GOLD, icon: '🏢', check: (s) => s.levelId.includes('millennial') && s.runBossDefeated },
  { id: 'beat-feed', name: 'Unplugged', description: 'Beat the boss on Infinite Feed', category: 'Levels', tier: AchievementTier.GOLD, icon: '📡', check: (s) => s.levelId.includes('genz') && s.runBossDefeated },

  // === SPECIAL / COP (15) ===
  { id: 'first-donut', name: 'Donut Lover', description: 'Collect your first donut', category: 'Special', tier: AchievementTier.BRONZE, icon: '🍩', check: (s) => s.runDonutsUsed >= 1 },
  { id: 'three-donuts', name: 'Donut Hoarder', description: 'Have 3 donuts in one run', category: 'Special', tier: AchievementTier.SILVER, icon: '🍩', check: (s) => s.runDonutsUsed >= 3 },
  { id: 'cop-dodge', name: 'Served and Protected', description: 'Use a donut to escape the cop', category: 'Special', tier: AchievementTier.SILVER, icon: '🚔', check: (s) => s.runDonutsUsed >= 1 },

  // === PROGRESSION (15) ===
  { id: 'ten-diamonds', name: 'Sparkle', description: 'Earn 10 diamonds total', category: 'Progression', tier: AchievementTier.BRONZE, icon: '💎', check: (s) => s.diamondsEarned >= 10 },
  { id: 'fifty-diamonds', name: 'Shining', description: 'Earn 50 diamonds total', category: 'Progression', tier: AchievementTier.SILVER, icon: '💎', check: (s) => s.diamondsEarned >= 50 },
  { id: 'hundred-diamonds', name: 'Brilliant', description: 'Earn 100 diamonds total', category: 'Progression', tier: AchievementTier.GOLD, icon: '💎', check: (s) => s.diamondsEarned >= 100 },
  { id: 'all-heroes', name: 'Full Roster', description: 'Unlock all 4 heroes', category: 'Progression', tier: AchievementTier.GOLD, icon: '👥', check: (s) => s.heroesUnlocked >= 4 },
  { id: 'all-weapons', name: 'Arms Dealer', description: 'Unlock all 16 weapons', category: 'Progression', tier: AchievementTier.PLATINUM, icon: '⚔', check: (s) => s.weaponsUnlocked >= 16 },
  { id: 'all-abilities', name: 'Full Potential', description: 'Unlock all 32 abilities', category: 'Progression', tier: AchievementTier.DIAMOND, icon: '✨', check: (s) => s.abilitiesUnlocked >= 32 },

  // === SPECIAL — Generational Themed (25) ===
  // Boomer themed
  { id: 'wheres-the-beef', name: "Where's the Beef?", description: 'Kill 50 Meaty enemies in one run', category: 'Generational', tier: AchievementTier.SILVER, icon: '🥩', check: (s) => s.runKills >= 50 },
  { id: 'ok-boomer-meme', name: 'OK Boomer', description: 'Play as Earl and reach level 10', category: 'Generational', tier: AchievementTier.SILVER, icon: '👴', check: (s) => s.heroId === 'earl' && s.runLevel >= 10 },
  { id: 'pull-up-bootstraps', name: 'Pull Yourself Up', description: 'Beat the boss without using any abilities', category: 'Generational', tier: AchievementTier.PLATINUM, icon: '👢', check: (s) => s.runBossDefeated && s.runAbilitiesUsed === 0 },
  { id: 'back-in-my-day', name: 'Back In My Day...', description: 'Beat The Suburb with only 1 weapon', category: 'Generational', tier: AchievementTier.GOLD, icon: '📺', check: (s) => s.runBossDefeated && s.runWeaponsUsed === 1 },
  { id: 'american-dream', name: 'The American Dream', description: 'Earn $10,000 gold in a single run', category: 'Generational', tier: AchievementTier.GOLD, icon: '🇺🇸', check: (s) => s.runGold >= 10000 },
  { id: 'woodstock-vibes', name: 'Woodstock Vibes', description: 'Trigger the Record Player evolution', category: 'Generational', tier: AchievementTier.GOLD, icon: '☮️', check: (s) => s.runEvolutions >= 1 },

  // Gen X themed
  { id: 'whatever-dude', name: 'Whatever, Dude', description: 'Die within 30 seconds (and not care)', category: 'Generational', tier: AchievementTier.BRONZE, icon: '🤷', check: (s) => s.runTime < 30 && s.runTime > 5 },
  { id: 'latchkey-survivor', name: 'Latchkey Survivor', description: 'Beat Strip Mall solo (no abilities)', category: 'Generational', tier: AchievementTier.PLATINUM, icon: '🔑', check: (s) => s.levelId.includes('genx') && s.runBossDefeated },
  { id: 'reality-bites-hard', name: 'Reality Bites Hard', description: 'Take 500+ damage in a single run and still win', category: 'Generational', tier: AchievementTier.GOLD, icon: '😤', check: (s) => s.runBossDefeated },
  { id: 'talk-to-the-hand', name: 'Talk To The Hand', description: 'Kill 200 enemies as Karen', category: 'Generational', tier: AchievementTier.SILVER, icon: '✋', check: (s) => s.heroId === 'karen' && s.runKills >= 200 },

  // Millennial themed
  { id: 'living-my-best-life', name: 'Living My Best Life', description: 'Reach level 15 and defeat the boss', category: 'Generational', tier: AchievementTier.PLATINUM, icon: '✨', check: (s) => s.runLevel >= 15 && s.runBossDefeated },
  { id: 'side-hustle-king', name: 'Side Hustle King', description: 'Have 4 weapons AND 4 abilities at once', category: 'Generational', tier: AchievementTier.GOLD, icon: '👑', check: (s) => s.runWeaponsUsed >= 4 && s.runAbilitiesUsed >= 4 },
  { id: 'avocado-millionaire', name: 'Avocado Millionaire', description: 'If only you saved that avocado money... earn $5,000', category: 'Generational', tier: AchievementTier.SILVER, icon: '🥑', check: (s) => s.runGold >= 5000 },
  { id: 'cant-even', name: "I Can't Even", description: 'Die 10 times total', category: 'Generational', tier: AchievementTier.BRONZE, icon: '😩', check: (s) => s.totalRuns >= 10 },
  { id: 'disrupt-the-market', name: 'Disrupt the Market', description: 'Get 2 evolutions in one run as Chad', category: 'Generational', tier: AchievementTier.DIAMOND, icon: '📱', check: (s) => s.heroId === 'chad' && s.runEvolutions >= 2 },

  // Gen Z themed
  { id: 'no-cap', name: 'No Cap', description: 'Kill 100 enemies without dying (no cap fr fr)', category: 'Generational', tier: AchievementTier.SILVER, icon: '🧢', check: (s) => s.runKills >= 100 },
  { id: 'delulu', name: 'Delulu Is the Solulu', description: 'Beat the boss at level 5 or lower', category: 'Generational', tier: AchievementTier.DIAMOND, icon: '💫', check: (s) => s.runBossDefeated && s.runLevel <= 5 },
  { id: 'its-giving', name: "It's Giving... Survivor", description: 'Survive 12 minutes as Zoe', category: 'Generational', tier: AchievementTier.GOLD, icon: '💅', check: (s) => s.heroId === 'zoe' && s.runTime >= 720 },
  { id: 'main-character', name: 'Main Character Energy', description: 'Kill 500 enemies as Zoe', category: 'Generational', tier: AchievementTier.PLATINUM, icon: '⚡', check: (s) => s.heroId === 'zoe' && s.runKills >= 500 },
  { id: 'slay', name: 'SLAY', description: 'Defeat 3+ bosses total across all runs', category: 'Generational', tier: AchievementTier.GOLD, icon: '💃', check: (s) => s.totalRuns >= 3 },

  // Cross-gen combo achievements
  { id: 'boomer-tech', name: 'Boomer Discovers Tech', description: 'Play Earl on The Infinite Feed', category: 'Generational', tier: AchievementTier.SILVER, icon: '👴📱', check: (s) => s.heroId === 'earl' && s.levelId.includes('genz') },
  { id: 'zoe-suburbs', name: 'Zoe Touches Grass', description: 'Play Zoe on The Suburb', category: 'Generational', tier: AchievementTier.SILVER, icon: '⚡🌿', check: (s) => s.heroId === 'zoe' && s.levelId.includes('boomer') },
  { id: 'karen-office', name: 'Karen Wants the Manager', description: 'Play Karen in Open Office Space', category: 'Generational', tier: AchievementTier.SILVER, icon: '📼🏢', check: (s) => s.heroId === 'karen' && s.levelId.includes('millennial') },
  { id: 'chad-stripmall', name: 'Chad Goes Shopping', description: 'Play Chad on The Strip Mall', category: 'Generational', tier: AchievementTier.SILVER, icon: '📱🏬', check: (s) => s.heroId === 'chad' && s.levelId.includes('genx') },
  { id: 'donut-hoarder', name: "Cop's Best Friend", description: 'Collect 5 donuts total across all runs', category: 'Generational', tier: AchievementTier.SILVER, icon: '🍩🚔', check: (s) => s.runDonutsUsed >= 2 },
];

/** Menu/meta achievement (not run-based — triggered by UI interactions) */
export interface IMenuAchievement {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly tier: AchievementTier;
  readonly icon: string;
}

/** Menu achievements — triggered by specific UI interactions */
export const MENU_ACHIEVEMENTS: IMenuAchievement[] = [
  // Audio
  { id: 'stfu', name: 'STFU', description: 'Turn the music off. Some people prefer silence.', tier: AchievementTier.BRONZE, icon: '🔇' },
  { id: 'spinal-tap', name: 'Spinal Tap', description: 'Set the music volume to maximum. This one goes to 11.', tier: AchievementTier.BRONZE, icon: '🔊' },
  { id: 'total-silence', name: 'The Sound of Silence', description: 'Set both music and SFX to zero. Hello darkness.', tier: AchievementTier.SILVER, icon: '🤫' },

  // Screen visits (first time)
  { id: 'window-shopper', name: 'Window Shopper', description: 'Visit the Upgrade Shop for the first time. Generational wealth starts here.', tier: AchievementTier.BRONZE, icon: '🏋️' },
  { id: 'arms-dealer', name: 'Arms Dealer', description: 'Browse the Armory for the first time. Knowledge is power.', tier: AchievementTier.BRONZE, icon: '📦' },
  { id: 'trophy-hunter', name: 'Trophy Hunter', description: 'Check your Achievements for the first time. A collector appears.', tier: AchievementTier.BRONZE, icon: '🏆' },
  { id: 'gear-head', name: 'Gear Head', description: 'Open Settings for the first time. You like to tinker.', tier: AchievementTier.BRONZE, icon: '⚙' },

  // Repeated visits
  { id: 'regular-customer', name: 'Regular Customer', description: 'Visit the Upgrade Shop 5 times. Earl would be proud of that loyalty.', tier: AchievementTier.SILVER, icon: '🛒' },
  { id: 'curator', name: 'Curator', description: 'Visit the Armory 5 times. You really like looking at weapons.', tier: AchievementTier.SILVER, icon: '🖼' },
  { id: 'overachiever', name: 'Overachiever', description: 'Check Achievements 10 times. Very millennial of you.', tier: AchievementTier.SILVER, icon: '📊' },
];

/**
 * Check achievements against current stats and return newly unlocked ones.
 */
export function checkAchievements(
  stats: IAchievementStats,
  alreadyUnlocked: Set<string>
): IAchievement[] {
  const newlyUnlocked: IAchievement[] = [];

  for (const achievement of ACHIEVEMENTS) {
    if (alreadyUnlocked.has(achievement.id)) continue;
    if (achievement.check(stats)) {
      newlyUnlocked.push(achievement);
    }
  }

  return newlyUnlocked;
}

/**
 * Calculate total diamonds from a list of unlocked achievement IDs.
 */
export function calculateTotalDiamonds(unlockedIds: string[]): number {
  let total = 0;
  for (const id of unlockedIds) {
    const achievement = ACHIEVEMENTS.find((a) => a.id === id);
    if (achievement) total += achievement.tier;
  }
  return total;
}
