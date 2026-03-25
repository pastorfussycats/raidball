/**
 * Save System — persists player progression to localStorage.
 *
 * Stores: total gold, unlocked heroes/weapons/abilities, meta upgrades,
 * purchased reroll charges, run statistics, and settings.
 *
 * Uses a single JSON blob with versioning for migration.
 */

const SAVE_KEY = 'generational-wealth-save';
const SAVE_VERSION = 4;

/** Hero ID type */
export type HeroId = 'earl' | 'karen' | 'chad' | 'zoe';

/** Complete save state */
export interface ISaveState {
  version: number;

  // Currency
  gold: number;
  totalGoldEarned: number;

  // Unlocks
  unlockedHeroes: HeroId[];
  unlockedWeapons: string[];
  unlockedAbilities: string[];

  // Meta upgrades (permanent between-run buffs)
  metaUpgrades: Record<string, number>; // upgradeId → level

  // Achievements & Diamonds
  unlockedAchievements: string[];
  diamonds: number;

  // Purchased items
  rerollCharges: number;

  // Statistics
  totalRuns: number;
  totalKills: number;
  totalTimePlayed: number;
  bestRunTime: number;
  bestRunKills: number;
  highestLevel: number;

  // Settings
  sfxVolume: number;
  musicVolume: number;
}

/** Default save state for new players */
function defaultSave(): ISaveState {
  return {
    version: SAVE_VERSION,
    gold: 0,
    totalGoldEarned: 0,
    unlockedHeroes: ['earl', 'karen', 'chad', 'zoe'], // All 4 starter heroes
    unlockedWeapons: [
      // All starter weapons + Boomer pool
      'record-player', 'rotary-phone', 'pocket-watch', 'golf-club', 'floppy-disk',
      'house-key', 'modem', 'fidget-spinner',
    ],
    unlockedAbilities: [
      // Boomer abilities (unlocked by default)
      'lawn-maintenance', 'grill-master', 'mixtape-mastery', 'social-security',
      'side-hustle', 'bootstraps', 'woodstock-spirit-ability', 'neighborhood-bbq',
    ],
    metaUpgrades: {},
    unlockedAchievements: [],
    diamonds: 0,
    rerollCharges: 1,
    totalRuns: 0,
    totalKills: 0,
    totalTimePlayed: 0,
    bestRunTime: 0,
    bestRunKills: 0,
    highestLevel: 0,
    sfxVolume: 0.3,
    musicVolume: 0.5,
  };
}

/**
 * Save System — load, save, and modify persistent player data.
 */
export class SaveSystem {
  private _state: ISaveState;

  constructor() {
    this._state = this._load();
  }

  /** Current save state (read-only access) */
  get state(): Readonly<ISaveState> {
    return this._state;
  }

  /** Gold balance */
  get gold(): number {
    return this._state.gold;
  }

  /** Available reroll charges */
  get rerollCharges(): number {
    return this._state.rerollCharges;
  }

  // --- Currency ---

  addGold(amount: number): void {
    this._state.gold += amount;
    this._state.totalGoldEarned += amount;
    this._save();
  }

  spendGold(amount: number): boolean {
    if (this._state.gold < amount) return false;
    this._state.gold -= amount;
    this._save();
    return true;
  }

  // --- Unlocks ---

  unlockHero(heroId: HeroId): boolean {
    if (this._state.unlockedHeroes.includes(heroId)) return false;
    this._state.unlockedHeroes.push(heroId);
    this._save();
    return true;
  }

  unlockWeapon(weaponId: string): boolean {
    if (this._state.unlockedWeapons.includes(weaponId)) return false;
    this._state.unlockedWeapons.push(weaponId);
    this._save();
    return true;
  }

  unlockAbility(abilityId: string): boolean {
    if (this._state.unlockedAbilities.includes(abilityId)) return false;
    this._state.unlockedAbilities.push(abilityId);
    this._save();
    return true;
  }

  isHeroUnlocked(heroId: HeroId): boolean {
    return this._state.unlockedHeroes.includes(heroId);
  }

  isWeaponUnlocked(weaponId: string): boolean {
    return this._state.unlockedWeapons.includes(weaponId);
  }

  // --- Rerolls ---

  purchaseRerolls(count: number, costPerReroll: number): boolean {
    const totalCost = count * costPerReroll;
    if (!this.spendGold(totalCost)) return false;
    this._state.rerollCharges += count;
    this._save();
    return true;
  }

  useReroll(): boolean {
    if (this._state.rerollCharges <= 0) return false;
    this._state.rerollCharges--;
    this._save();
    return true;
  }

  // --- Meta Upgrades ---

  getMetaLevel(upgradeId: string): number {
    return this._state.metaUpgrades[upgradeId] ?? 0;
  }

  purchaseMetaUpgrade(upgradeId: string, cost: number, maxLevel: number): boolean {
    const currentLevel = this.getMetaLevel(upgradeId);
    if (currentLevel >= maxLevel) return false;
    if (!this.spendGold(cost)) return false;
    this._state.metaUpgrades[upgradeId] = currentLevel + 1;
    this._save();
    return true;
  }

  // --- Run Stats ---

  recordRunEnd(kills: number, time: number, level: number, goldEarned: number): void {
    this._state.totalRuns++;
    this._state.totalKills += kills;
    this._state.totalTimePlayed += time;
    if (time > this._state.bestRunTime) this._state.bestRunTime = time;
    if (kills > this._state.bestRunKills) this._state.bestRunKills = kills;
    if (level > this._state.highestLevel) this._state.highestLevel = level;
    this.addGold(goldEarned);
  }

  // --- Achievements & Diamonds ---

  get diamonds(): number {
    return this._state.diamonds;
  }

  get unlockedAchievements(): string[] {
    return this._state.unlockedAchievements;
  }

  unlockAchievement(id: string, diamondReward: number): boolean {
    if (this._state.unlockedAchievements.includes(id)) return false;
    this._state.unlockedAchievements.push(id);
    this._state.diamonds += diamondReward;
    this._save();
    return true;
  }

  isAchievementUnlocked(id: string): boolean {
    return this._state.unlockedAchievements.includes(id);
  }

  // --- Settings ---

  setSFXVolume(vol: number): void {
    this._state.sfxVolume = vol;
    this._save();
  }

  setMusicVolume(vol: number): void {
    this._state.musicVolume = vol;
    this._save();
  }

  // --- Reset ---

  resetAll(): void {
    this._state = defaultSave();
    this._save();
  }

  // --- Persistence ---

  private _load(): ISaveState {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultSave();

      const parsed = JSON.parse(raw) as ISaveState;
      if (parsed.version !== SAVE_VERSION) {
        // Future: migrate save versions here
        console.log('[SaveSystem] Save version mismatch, using defaults');
        return defaultSave();
      }
      return parsed;
    } catch {
      console.warn('[SaveSystem] Failed to load save, using defaults');
      return defaultSave();
    }
  }

  private _save(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this._state));
    } catch {
      console.warn('[SaveSystem] Failed to save');
    }
  }
}
