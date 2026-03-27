/**
 * SimulatedRaiders — generates 8-12 AI raiders with random loadouts
 * and calculates their damage from the same game data.
 */

import heroesData from '../data/heroes.json';
import { DamageSystem } from './DamageSystem.js';

const RAIDER_NAMES = [
  'xShadowBlade', 'DragonSlyr99', 'GridIronGhost', 'BossKiller_X',
  'NightRaider', 'QB_Destroyer', 'LootGoblin42', 'RaidLord',
  'CritMaster', 'PhantomRush', 'EndZoneElite', 'TDHunter',
];

export class SimulatedRaiders {
  /**
   * Generate AI raiders and compute their damage.
   * @param {object} gameData - The game from nfl_week1_2024.json
   * @param {number} count - Number of AI raiders (8-12)
   * @returns {Array} Sorted by damage desc. Each: { name, hero, weapons, quests, damage, questResults }
   */
  static generate(gameData, count = 10) {
    const raiders = [];
    const heroes = heroesData.heroes;
    const players = gameData.players;
    const quests = gameData.quests;

    for (let i = 0; i < count; i++) {
      const hero = heroes[Math.floor(Math.random() * heroes.length)];
      let budget = 20 - hero.point_cost;

      // Pick random weapons
      const shuffledPlayers = [...players].sort(() => Math.random() - 0.5);
      const selectedWeapons = [];
      for (const p of shuffledPlayers) {
        if (selectedWeapons.length >= hero.slots) break;
        if (p.raid_point_cost <= budget) {
          selectedWeapons.push(p);
          budget -= p.raid_point_cost;
        }
      }

      // Pick random quests with remaining budget
      const shuffledQuests = [...quests].sort(() => Math.random() - 0.5);
      const selectedQuests = [];
      for (const q of shuffledQuests) {
        if (q.raid_point_cost <= budget) {
          selectedQuests.push(q);
          budget -= q.raid_point_cost;
        }
      }

      // Calculate damage
      const dmgSys = new DamageSystem();
      const allEvents = [];
      for (const weapon of selectedWeapons) {
        for (const event of weapon.scoring_events) {
          allEvents.push({ event, player: weapon });
        }
      }
      allEvents.sort((a, b) => a.event.time_seconds - b.event.time_seconds);

      for (const { event, player } of allEvents) {
        dmgSys.processEvent(event, player, hero);
      }

      const questResults = dmgSys.processQuests(selectedQuests);

      raiders.push({
        name: RAIDER_NAMES[i] || `Raider_${i + 1}`,
        hero,
        weapons: selectedWeapons,
        quests: selectedQuests,
        damage: dmgSys.getTotalDamage(),
        questResults,
      });
    }

    // Sort by damage descending
    raiders.sort((a, b) => b.damage - a.damage);
    return raiders;
  }
}

export default SimulatedRaiders;
