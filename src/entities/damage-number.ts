/**
 * Damage Number — floating text that pops up from hit entities.
 *
 * Poolable. Rises upward, fades out, returns to pool.
 * White for normal hits, yellow for crits, green for heals.
 */
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { worldToScreen } from '../core/isometric-renderer.js';
import type { IPoolable } from '../core/object-pool.js';

/** How long the number floats before despawning (seconds) */
const FLOAT_DURATION = 0.8;

/** Rise speed in pixels per second */
const RISE_SPEED = 40;

/** Scale pop on spawn */
const POP_SCALE = 1.4;

/** Text styles for damage numbers — small for regular mobs, current size for bosses */
const NORMAL_STYLE = new TextStyle({
  fontFamily: 'Courier New',
  fontSize: 9,
  fontWeight: 'bold',
  fill: 0xffffff,
  stroke: { color: 0x000000, width: 2 },
});

const CRIT_STYLE = new TextStyle({
  fontFamily: 'Courier New',
  fontSize: 12,
  fontWeight: 'bold',
  fill: 0xffdd44,
  stroke: { color: 0x000000, width: 2 },
});

const HEAL_STYLE = new TextStyle({
  fontFamily: 'Courier New',
  fontSize: 9,
  fontWeight: 'bold',
  fill: 0x44ff44,
  stroke: { color: 0x000000, width: 2 },
});

/** Boss-scale styles — larger, used for miniboss/boss hits */
const BOSS_NORMAL_STYLE = new TextStyle({
  fontFamily: 'Courier New',
  fontSize: 14,
  fontWeight: 'bold',
  fill: 0xffffff,
  stroke: { color: 0x000000, width: 3 },
});

const BOSS_CRIT_STYLE = new TextStyle({
  fontFamily: 'Courier New',
  fontSize: 18,
  fontWeight: 'bold',
  fill: 0xffdd44,
  stroke: { color: 0x000000, width: 3 },
});

/**
 * Floating damage number entity.
 */
export class DamageNumber implements IPoolable {
  active = false;

  private _container: Container;
  private _text: Text;
  private _timer = 0;
  private _startScreenX = 0;
  private _startScreenY = 0;

  constructor() {
    this._container = new Container();
    this._container.label = 'dmg-number';

    this._text = new Text({ text: '0', style: NORMAL_STYLE });
    this._text.anchor.set(0.5, 0.5);
    this._container.addChild(this._text);
  }

  /** PixiJS container */
  get displayContainer(): Container {
    return this._container;
  }

  /** Whether this number has expired */
  get expired(): boolean {
    return this._timer >= FLOAT_DURATION;
  }

  // --- IPoolable ---

  onSpawn(): void {
    this._container.visible = true;
    this._container.alpha = 1;
    this._container.scale.set(POP_SCALE);
    this._timer = 0;
  }

  onDespawn(): void {
    this._container.visible = false;
  }

  reset(): void {
    this._timer = 0;
    this._startScreenX = 0;
    this._startScreenY = 0;
  }

  /**
   * Configure this damage number.
   *
   * @param value - The number to display
   * @param worldX - World X position of the hit entity
   * @param worldY - World Y position of the hit entity
   * @param isCrit - Whether this is a critical hit (larger, yellow)
   * @param isHeal - Whether this is a heal (green, positive)
   * @param bossScale - Use larger text for miniboss/boss hits
   */
  configure(
    value: number,
    worldX: number,
    worldY: number,
    isCrit = false,
    isHeal = false,
    bossScale = false
  ): void {
    const screen = worldToScreen(worldX, worldY);
    // Slight random horizontal offset to prevent stacking
    this._startScreenX = screen.x + (Math.random() - 0.5) * 12;
    this._startScreenY = screen.y - 16;

    this._text.text = isHeal ? `+${value}` : `${value}`;

    if (isHeal) {
      this._text.style = HEAL_STYLE;
    } else if (bossScale) {
      this._text.style = isCrit ? BOSS_CRIT_STYLE : BOSS_NORMAL_STYLE;
    } else {
      this._text.style = isCrit ? CRIT_STYLE : NORMAL_STYLE;
    }

    this._container.position.set(this._startScreenX, this._startScreenY);
    // Semi-transparent — don't dominate the scene
    this._container.alpha = bossScale ? 0.9 : 0.7;
  }

  /**
   * Update — float upward and fade out.
   * @returns true if expired (should release)
   */
  update(dt: number): boolean {
    this._timer += dt;
    const t = this._timer / FLOAT_DURATION;

    // Rise
    this._container.position.y = this._startScreenY - RISE_SPEED * this._timer;

    // Scale: pop in then shrink slightly
    const scale = t < 0.15
      ? POP_SCALE - (POP_SCALE - 1.0) * (t / 0.15)
      : 1.0;
    this._container.scale.set(scale);

    // Fade out in last 40% (from starting alpha)
    const baseAlpha = this._container.alpha > 0.8 ? 0.9 : 0.7;
    this._container.alpha = t < 0.6 ? baseAlpha : baseAlpha * (1.0 - (t - 0.6) / 0.4);

    return this._timer >= FLOAT_DURATION;
  }
}
