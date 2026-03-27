/**
 * BossSystem — manages Boss HP, rage phase, and defeat detection.
 */

const RAGE_THRESHOLD = 0.30; // 30% HP remaining

export class BossSystem {
  constructor(bossData) {
    this.name = bossData.boss_name;
    this.color = bossData.boss_color;
    this.maxHp = bossData.boss_hp || 1000;
    this.currentHp = this.maxHp;
    this.isRaging = false;
    this.isDefeated = false;
  }

  /** Apply damage to the boss. Returns current state. */
  takeDamage(amount) {
    this.currentHp = Math.max(0, this.currentHp - amount);

    // Check rage phase
    if (!this.isRaging && this.currentHp <= this.maxHp * RAGE_THRESHOLD && this.currentHp > 0) {
      this.isRaging = true;
    }

    // Check defeat
    if (this.currentHp <= 0) {
      this.isDefeated = true;
      this.currentHp = 0;
    }

    return this.getState();
  }

  /** Get HP as a fraction (0-1). */
  getHpPercent() {
    return this.currentHp / this.maxHp;
  }

  /** Get full state snapshot. */
  getState() {
    return {
      name: this.name,
      color: this.color,
      currentHp: this.currentHp,
      maxHp: this.maxHp,
      hpPercent: this.getHpPercent(),
      isRaging: this.isRaging,
      isDefeated: this.isDefeated,
    };
  }
}

export default BossSystem;
