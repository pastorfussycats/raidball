/**
 * DamageSystem — converts scoring events into damage values,
 * applies hero bonuses (Warrior RB boost, Mage QB boost, Rogue crit).
 */

export class DamageSystem {
  constructor() {
    this.totalDamage = 0;
    this.eventLog = [];
    this.eventIndex = 0; // For Rogue crit tracking
  }

  reset() {
    this.totalDamage = 0;
    this.eventLog = [];
    this.eventIndex = 0;
  }

  /**
   * Calculate damage for a single scoring event.
   * @param {object} event - The scoring event from data
   * @param {object} player - The NFL player (weapon) data
   * @param {object} hero - The hero class data
   * @returns {object} { damage, isCrit, isCurse, description }
   */
  processEvent(event, player, hero) {
    let damage = event.damage;
    let isCrit = false;
    let isCurse = damage < 0;

    // Hero bonuses
    if (!isCurse && hero) {
      // Warrior: +10% from RB weapons
      if (hero.id === 'warrior' && player.position === 'RB') {
        damage = Math.ceil(damage * 1.10);
      }
      // Mage: +15% from QB weapons
      if (hero.id === 'mage' && player.position === 'QB') {
        damage = Math.ceil(damage * 1.15);
      }
      // Rogue: every 3rd event crits (x2)
      if (hero.id === 'rogue') {
        this.eventIndex++;
        if (this.eventIndex % 3 === 0) {
          damage *= 2;
          isCrit = true;
        }
      }
    }

    this.totalDamage += damage;

    const logEntry = {
      damage,
      isCrit,
      isCurse,
      playerName: player.name,
      description: event.description,
      time_seconds: event.time_seconds,
      type: event.type,
    };

    this.eventLog.push(logEntry);
    return logEntry;
  }

  /**
   * Calculate quest bonus damage for completed quests.
   * @param {Array} quests - Selected quests
   * @returns {Array} Array of { quest, hit, bonusDamage }
   */
  processQuests(quests) {
    const results = [];
    for (const quest of quests) {
      const hit = quest.result === true;
      const bonusDamage = hit ? quest.bonus_damage : 0;
      this.totalDamage += bonusDamage;
      results.push({ quest, hit, bonusDamage });
    }
    return results;
  }

  getTotalDamage() {
    return this.totalDamage;
  }

  getEventLog() {
    return [...this.eventLog];
  }
}

export default DamageSystem;
