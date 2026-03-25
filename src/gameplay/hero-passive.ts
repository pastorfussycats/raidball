/**
 * Hero Passive System — unique inherent abilities per hero.
 *
 * Each hero has a signature passive that auto-activates and defines
 * their playstyle. These are NOT selectable in the Choice Matrix —
 * they're always active from the start of the run.
 *
 * Earl (Boomer): "Neighborhood Watch" — nearby enemies take +15% damage
 * Karen (Gen X): "Manager Call" — every 8s, nearby enemies flee for 1s
 * Chad (Millennial): "Crypto Surge" — crit chance ramps as HP drops
 * Zoe (Gen Z): "Viral Moment" — kill streaks grant speed boost
 */

/** Hero passive type identifier */
export enum HeroPassiveType {
  NEIGHBORHOOD_WATCH = 'NEIGHBORHOOD_WATCH',
  MANAGER_CALL = 'MANAGER_CALL',
  CRYPTO_SURGE = 'CRYPTO_SURGE',
  VIRAL_MOMENT = 'VIRAL_MOMENT',
}

/** Passive configuration */
export interface IHeroPassiveConfig {
  readonly type: HeroPassiveType;
  readonly name: string;
  readonly description: string;
  readonly baseRadius: number;
  readonly radiusPerLevel: number;
  readonly effectValue: number;
}

/** Earl's passive: enemies within radius take +15% damage */
export const EARL_PASSIVE: IHeroPassiveConfig = {
  type: HeroPassiveType.NEIGHBORHOOD_WATCH,
  name: 'Neighborhood Watch',
  description: 'Nearby enemies take +15% damage from all sources',
  baseRadius: 3.0,
  radiusPerLevel: 0.15,
  effectValue: 0.15,
};

/** Karen's passive: every 8s, nearby enemies flee for 1s */
export const KAREN_PASSIVE: IHeroPassiveConfig = {
  type: HeroPassiveType.MANAGER_CALL,
  name: 'Manager Call',
  description: 'Every 8s, nearby enemies are feared for 1s',
  baseRadius: 3.5,
  radiusPerLevel: 0.1,
  effectValue: 1.0, // Fear duration in seconds
};

/** Chad's passive: crit chance that ramps as HP drops */
export const CHAD_PASSIVE: IHeroPassiveConfig = {
  type: HeroPassiveType.CRYPTO_SURGE,
  name: 'Crypto Surge',
  description: '8% crit chance that ramps to 20% as HP drops below 50%',
  baseRadius: 0,
  radiusPerLevel: 0,
  effectValue: 0.08, // Base crit chance
};

/** Zoe's passive: kill streaks of 5+ grant speed boost */
export const ZOE_PASSIVE: IHeroPassiveConfig = {
  type: HeroPassiveType.VIRAL_MOMENT,
  name: 'Viral Moment',
  description: 'Kill streaks of 5+ grant +30% speed for 3s',
  baseRadius: 0,
  radiusPerLevel: 0,
  effectValue: 0.30, // Speed boost multiplier
};

/** Map hero IDs to their passive configs */
export const HERO_PASSIVE_MAP: Record<string, IHeroPassiveConfig> = {
  'earl': EARL_PASSIVE,
  'karen': KAREN_PASSIVE,
  'chad': CHAD_PASSIVE,
  'zoe': ZOE_PASSIVE,
};

/**
 * Hero Passive — manages the active passive effect.
 */
export class HeroPassive {
  private _config: IHeroPassiveConfig;
  private _level = 1;

  // Manager Call timer (Karen)
  private _fearTimer = 0;
  private _fearCooldown = 8.0;
  fearActive = false;
  fearRadius = 0;

  // Crypto Surge state (Chad)
  private _currentHPPercent = 1.0;

  // Viral Moment state (Zoe)
  private _killStreak = 0;
  private _killStreakTimer = 0;
  private _speedBoostTimer = 0;
  speedBoostActive = false;

  constructor(config: IHeroPassiveConfig) {
    this._config = config;
  }

  /** Reconfigure for a different hero */
  setConfig(config: IHeroPassiveConfig): void {
    this._config = config;
    this._fearTimer = 0;
    this.fearActive = false;
    this._killStreak = 0;
    this._speedBoostTimer = 0;
    this.speedBoostActive = false;
  }

  /** Passive name */
  get name(): string {
    return this._config.name;
  }

  /** Passive description */
  get description(): string {
    return this._config.description;
  }

  /** Current effective radius */
  get radius(): number {
    return this._config.baseRadius + (this._level - 1) * this._config.radiusPerLevel;
  }

  /** Effect value */
  get effectValue(): number {
    return this._config.effectValue;
  }

  /** Passive type */
  get type(): HeroPassiveType {
    return this._config.type;
  }

  /** Update level */
  set level(lvl: number) {
    this._level = lvl;
  }

  /** Update HP percent for Crypto Surge */
  set hpPercent(pct: number) {
    this._currentHPPercent = pct;
  }

  /**
   * Update passive timers. Call every frame.
   */
  update(dt: number): void {
    switch (this._config.type) {
      case HeroPassiveType.MANAGER_CALL:
        this._fearTimer += dt;
        if (this._fearTimer >= this._fearCooldown) {
          this._fearTimer = 0;
          this.fearActive = true;
          this.fearRadius = this.radius;
          // Fear lasts 1 frame of activation — main.ts reads fearActive and applies
          // It resets after being consumed
        } else {
          this.fearActive = false;
        }
        break;

      case HeroPassiveType.VIRAL_MOMENT:
        // Kill streak decay — resets if no kill in 2s
        if (this._killStreakTimer > 0) {
          this._killStreakTimer -= dt;
          if (this._killStreakTimer <= 0) {
            this._killStreak = 0;
          }
        }
        // Speed boost timer
        if (this._speedBoostTimer > 0) {
          this._speedBoostTimer -= dt;
          if (this._speedBoostTimer <= 0) {
            this.speedBoostActive = false;
          }
        }
        break;
    }
  }

  /** Record a kill (for Viral Moment streak tracking) */
  recordKill(): void {
    if (this._config.type !== HeroPassiveType.VIRAL_MOMENT) return;
    this._killStreak++;
    this._killStreakTimer = 2.0; // 2s to maintain streak

    if (this._killStreak >= 5) {
      this.speedBoostActive = true;
      this._speedBoostTimer = 3.0; // 3s speed boost
    }
  }

  /**
   * Check if entity is in range of passive.
   */
  isInRange(heroX: number, heroY: number, worldX: number, worldY: number): boolean {
    const dx = worldX - heroX;
    const dy = worldY - heroY;
    const r = this.radius;
    return (dx * dx + dy * dy) < r * r;
  }

  /**
   * Get the damage multiplier for a target.
   * Neighborhood Watch: +15% in radius
   * Crypto Surge: crit multiplier based on HP
   */
  getDamageMultiplier(heroX: number, heroY: number, targetX: number, targetY: number): number {
    switch (this._config.type) {
      case HeroPassiveType.NEIGHBORHOOD_WATCH:
        if (this.isInRange(heroX, heroY, targetX, targetY)) {
          return 1.0 + this._config.effectValue;
        }
        return 1.0;

      default:
        return 1.0;
    }
  }

  /**
   * Get current crit chance (Crypto Surge passive).
   * Ramps from 8% at full HP to 20% at 0 HP.
   */
  getCritChance(): number {
    if (this._config.type !== HeroPassiveType.CRYPTO_SURGE) return 0;
    const baseCrit = this._config.effectValue; // 0.08
    const maxCrit = 0.20;
    // Ramp: below 50% HP, crit scales linearly to max
    if (this._currentHPPercent >= 0.5) return baseCrit;
    const rampFactor = 1.0 - (this._currentHPPercent / 0.5); // 0 at 50%, 1 at 0%
    return baseCrit + (maxCrit - baseCrit) * rampFactor;
  }
}
