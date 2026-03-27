/**
 * LoadoutSystem — manages hero selection, weapon/quest slots, and point budget.
 * Total budget: 20 Raid Points. Hero cost is subtracted first.
 */

const TOTAL_RAID_POINTS = 20;

export class LoadoutSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.hero = null;
    this.weapons = [];    // Array of player objects
    this.quests = [];     // Array of quest objects
    this.totalPoints = TOTAL_RAID_POINTS;
  }

  /** Select a hero class. Returns remaining points or -1 if invalid. */
  selectHero(heroData) {
    if (heroData.point_cost > this.totalPoints) return -1;
    this.hero = heroData;
    this.weapons = [];
    this.quests = [];
    return this.getRemainingPoints();
  }

  /** Get points currently spent. */
  getSpentPoints() {
    let spent = this.hero ? this.hero.point_cost : 0;
    for (const w of this.weapons) spent += w.raid_point_cost;
    for (const q of this.quests) spent += q.raid_point_cost;
    return spent;
  }

  /** Get remaining budget. */
  getRemainingPoints() {
    return this.totalPoints - this.getSpentPoints();
  }

  /** Max weapon slots from hero. */
  getMaxWeaponSlots() {
    return this.hero ? this.hero.slots : 0;
  }

  /** Can we add this weapon? */
  canAddWeapon(playerData) {
    if (!this.hero) return false;
    if (this.weapons.length >= this.hero.slots) return false;
    if (playerData.raid_point_cost > this.getRemainingPoints()) return false;
    if (this.weapons.find(w => w.id === playerData.id)) return false;
    return true;
  }

  /** Add a weapon (NFL player). Returns true on success. */
  addWeapon(playerData) {
    if (!this.canAddWeapon(playerData)) return false;
    this.weapons.push(playerData);
    return true;
  }

  /** Remove a weapon by id. */
  removeWeapon(playerId) {
    this.weapons = this.weapons.filter(w => w.id !== playerId);
  }

  /** Can we add this quest? */
  canAddQuest(questData) {
    if (questData.raid_point_cost > this.getRemainingPoints()) return false;
    if (this.quests.find(q => q.id === questData.id)) return false;
    return true;
  }

  /** Add a quest (prop bet). Returns true on success. */
  addQuest(questData) {
    if (!this.canAddQuest(questData)) return false;
    this.quests.push(questData);
    return true;
  }

  /** Remove a quest by id. */
  removeQuest(questId) {
    this.quests = this.quests.filter(q => q.id !== questId);
  }

  /** Is the loadout valid for entering a raid? Need hero + at least 1 weapon or quest. */
  isValid() {
    return this.hero !== null && (this.weapons.length > 0 || this.quests.length > 0);
  }

  /** Export loadout for raid processing. */
  export() {
    return {
      hero: this.hero,
      weapons: [...this.weapons],
      quests: [...this.quests],
      spentPoints: this.getSpentPoints(),
      remainingPoints: this.getRemainingPoints(),
    };
  }
}

export default LoadoutSystem;
