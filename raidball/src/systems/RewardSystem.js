/**
 * RewardSystem — calculates XP, gear drops, and pot payouts.
 */

import gearTableData from '../data/gear_table.json';

const BASE_XP = 100;
const QUEST_HIT_XP = 50;
const BOSS_DEFEATED_XP = 200;
const GEAR_DROP_CHANCE = 0.20;
const POT_TOTAL = 10000; // Simulated pot in "gold"

export class RewardSystem {
  /**
   * Calculate all rewards for the player.
   * @param {object} params
   * @param {boolean} params.bossDefeated
   * @param {Array} params.questResults - Array of { quest, hit }
   * @param {number} params.playerRank - 1-based rank among all raiders
   * @param {number} params.totalRaiders
   * @param {object} params.hero - Hero data for level tracking
   * @returns {object} { xp, gearDrop, potPayout, breakdown }
   */
  static calculate({ bossDefeated, questResults, playerRank, totalRaiders, hero }) {
    const breakdown = [];

    // Base XP
    let xp = BASE_XP;
    breakdown.push({ label: 'Participation', value: `+${BASE_XP} XP` });

    // Quest XP
    let questsHit = 0;
    for (const qr of questResults) {
      if (qr.hit) {
        xp += QUEST_HIT_XP;
        questsHit++;
      }
    }
    if (questsHit > 0) {
      breakdown.push({ label: `Quests Completed (${questsHit})`, value: `+${questsHit * QUEST_HIT_XP} XP` });
    }

    // Boss defeated bonus
    if (bossDefeated) {
      xp += BOSS_DEFEATED_XP;
      breakdown.push({ label: 'Boss Defeated', value: `+${BOSS_DEFEATED_XP} XP` });
    }

    // Gear drop
    let gearDrop = null;
    if (Math.random() < GEAR_DROP_CHANCE) {
      gearDrop = RewardSystem.rollGear();
      breakdown.push({ label: 'Gear Drop!', value: gearDrop.name, rarity: gearDrop.rarity });
    }

    // Pot payout (top 3 get shares)
    let potPayout = 0;
    if (playerRank === 1) {
      potPayout = Math.floor(POT_TOTAL * 0.50);
    } else if (playerRank === 2) {
      potPayout = Math.floor(POT_TOTAL * 0.30);
    } else if (playerRank === 3) {
      potPayout = Math.floor(POT_TOTAL * 0.20);
    }
    if (potPayout > 0) {
      breakdown.push({ label: `Rank #${playerRank} Payout`, value: `${potPayout} Gold` });
    }

    return { xp, gearDrop, potPayout, breakdown, questsHit, bossDefeated };
  }

  /** Roll a gear piece based on rarity drop rates. */
  static rollGear() {
    const { gear, drop_rates } = gearTableData;
    const roll = Math.random();
    let rarity;

    if (roll < drop_rates.legendary) rarity = 'legendary';
    else if (roll < drop_rates.legendary + drop_rates.epic) rarity = 'epic';
    else if (roll < drop_rates.legendary + drop_rates.epic + drop_rates.rare) rarity = 'rare';
    else if (roll < drop_rates.legendary + drop_rates.epic + drop_rates.rare + drop_rates.uncommon) rarity = 'uncommon';
    else rarity = 'common';

    const pool = gear.filter(g => g.rarity === rarity);
    return pool[Math.floor(Math.random() * pool.length)];
  }
}

export default RewardSystem;
