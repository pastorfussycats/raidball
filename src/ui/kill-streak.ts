/**
 * Kill Streak Tracker — internal counter for rapid kills.
 *
 * NO UI display. This is a silent data system that other mechanics
 * can read from (hero passives, charge abilities, score multipliers).
 * Tracks current streak count and best streak per run.
 */

/** Time window to maintain streak (seconds) */
const STREAK_WINDOW = 2.0;

/**
 * Internal kill streak tracker — no visual display.
 * Systems read .count and .bestStreak for mechanic triggers.
 */
export class KillStreak {
  private _count = 0;
  private _timer = 0;
  private _bestStreak = 0;
  private _totalKillsInStreaks = 0;

  /** Current active streak count */
  get count(): number {
    return this._count;
  }

  /** Best streak this run */
  get bestStreak(): number {
    return this._bestStreak;
  }

  /** Total kills that were part of any streak (3+) */
  get totalStreakKills(): number {
    return this._totalKillsInStreaks;
  }

  /** Whether a streak is currently active (3+) */
  get isActive(): boolean {
    return this._count >= 3;
  }

  /** Record a kill */
  recordKill(): void {
    this._count++;
    this._timer = STREAK_WINDOW;

    if (this._count > this._bestStreak) {
      this._bestStreak = this._count;
    }
    if (this._count >= 3) {
      this._totalKillsInStreaks++;
    }
  }

  /** Update timers — call every frame */
  update(dt: number): void {
    if (this._timer > 0) {
      this._timer -= dt;
      if (this._timer <= 0) {
        this._count = 0;
      }
    }
  }

  /** Reset for new run */
  reset(): void {
    this._count = 0;
    this._timer = 0;
    this._bestStreak = 0;
    this._totalKillsInStreaks = 0;
  }

  destroy(): void {
    // No DOM to clean up
  }
}
