/**
 * XP & Level System — converts DNA into experience, triggers level-ups.
 *
 * XP curve designed for ~14 level-ups in a 15-minute run.
 * Each level-up triggers the Choice Matrix.
 *
 * @see design/gdd/xp-level-system.md
 */

/** Callback for level-up events */
export type LevelUpCallback = (level: number) => void;

/**
 * Calculate XP needed for a given level.
 *
 * Designed for ~25 levels in a 15-minute run:
 * - Level 1: 5 XP (nearly instant — get your second weapon ASAP)
 * - Level 2: 10 XP
 * - Level 3: 18 XP
 * - Level 5: 40 XP
 * - Level 10: 120 XP
 * - Level 15: 240 XP
 * - Level 20: 400 XP
 * - Level 25: 600 XP
 */
export function xpNeeded(level: number): number {
  if (level <= 1) return 5; // Almost instant first level-up
  const l = level - 1;
  return Math.floor(5 + l * 6 + Math.pow(l, 1.7) * 1.2);
}

/**
 * XP & Level tracking system.
 */
export class XPLevelSystem {
  private _currentLevel = 1;
  private _currentXP = 0;
  private _xpToNextLevel: number;
  private _totalXPEarned = 0;
  private _onLevelUp: LevelUpCallback | null = null;

  /** XP multiplier (from Mixtape Mastery ability) */
  xpMultiplier = 1.0;

  constructor() {
    this._xpToNextLevel = xpNeeded(this._currentLevel);
  }

  /** Current hero level */
  get level(): number {
    return this._currentLevel;
  }

  /** Current XP toward next level */
  get currentXP(): number {
    return this._currentXP;
  }

  /** XP required for next level */
  get xpToNextLevel(): number {
    return this._xpToNextLevel;
  }

  /** Fill ratio 0-1 for the XP bar */
  get fillRatio(): number {
    return this._xpToNextLevel > 0
      ? this._currentXP / this._xpToNextLevel
      : 0;
  }

  /** Total XP earned this run */
  get totalXPEarned(): number {
    return this._totalXPEarned;
  }

  /** Set the level-up callback */
  set onLevelUp(callback: LevelUpCallback | null) {
    this._onLevelUp = callback;
  }

  /**
   * Add XP from collecting a DNA gem.
   * Handles overflow (multi-level-up from large XP source).
   */
  addXP(rawXP: number): void {
    const effectiveXP = Math.floor(rawXP * this.xpMultiplier);
    this._currentXP += effectiveXP;
    this._totalXPEarned += effectiveXP;

    // Level up loop (handles overflow)
    while (this._currentXP >= this._xpToNextLevel) {
      this._currentXP -= this._xpToNextLevel;
      this._currentLevel++;
      this._xpToNextLevel = xpNeeded(this._currentLevel);

      if (this._onLevelUp) {
        this._onLevelUp(this._currentLevel);
      }
    }
  }

  /** Reset for a new run */
  reset(): void {
    this._currentLevel = 1;
    this._currentXP = 0;
    this._xpToNextLevel = xpNeeded(1);
    this._totalXPEarned = 0;
    this.xpMultiplier = 1.0;
  }
}
