/**
 * HP Bar — floating health bar rendered above enemies.
 *
 * Boss/miniboss bars are always visible. Regular enemy bars
 * only appear briefly after taking damage, then fade out.
 */
import { Container, Graphics } from 'pixi.js';
import { lerp } from '../utils/math.js';

/** HP bar dimensions */
const BAR_WIDTH_REGULAR = 16;
const BAR_WIDTH_BOSS = 28;
const BAR_WIDTH_MEGA_BOSS = 40;
const BAR_HEIGHT = 3;
const BAR_Y_OFFSET = -4; // pixels above entity head

/** How long regular enemy HP bars stay visible after damage */
const FADE_DELAY = 1.5;
const FADE_DURATION = 0.5;

/**
 * Floating HP bar component — attach to any entity container.
 */
export class HPBar {
  private _container: Container;
  private _bgBar: Graphics;
  private _fillBar: Graphics;
  private _barWidth: number;

  private _displayFill = 1;
  private _visible = false;
  private _alwaysVisible = false;
  private _fadeTimer = 0;

  /**
   * @param size - 'regular' | 'miniboss' | 'boss'
   * @param alwaysVisible - If true, bar is always shown (for bosses)
   */
  constructor(size: 'regular' | 'miniboss' | 'boss', alwaysVisible = false) {
    this._alwaysVisible = alwaysVisible;

    switch (size) {
      case 'boss':
        this._barWidth = BAR_WIDTH_MEGA_BOSS;
        break;
      case 'miniboss':
        this._barWidth = BAR_WIDTH_BOSS;
        break;
      default:
        this._barWidth = BAR_WIDTH_REGULAR;
    }

    this._container = new Container();
    this._container.position.y = BAR_Y_OFFSET;

    // Background (dark)
    this._bgBar = new Graphics();
    this._bgBar.rect(-this._barWidth / 2, 0, this._barWidth, BAR_HEIGHT);
    this._bgBar.fill({ color: 0x000000, alpha: 0.5 });
    this._container.addChild(this._bgBar);

    // Fill (red → green gradient based on HP)
    this._fillBar = new Graphics();
    this._container.addChild(this._fillBar);

    this._container.visible = alwaysVisible;
  }

  /** PixiJS container — add as child of entity container */
  get container(): Container {
    return this._container;
  }

  /**
   * Update the HP bar display.
   *
   * @param ratio - Current HP / Max HP (0-1)
   * @param dt - Delta time
   */
  update(ratio: number, dt: number): void {
    // Smooth fill
    this._displayFill = lerp(this._displayFill, ratio, Math.min(dt * 10, 1));

    // Redraw fill bar
    const fillWidth = this._barWidth * Math.max(0, this._displayFill);
    const color = ratio > 0.6 ? 0x44cc44 : ratio > 0.3 ? 0xcccc44 : 0xcc4444;

    this._fillBar.clear();
    if (fillWidth > 0) {
      this._fillBar.rect(-this._barWidth / 2, 0, fillWidth, BAR_HEIGHT);
      this._fillBar.fill({ color });
    }

    // Fade logic for regular enemies
    if (!this._alwaysVisible) {
      if (this._visible) {
        this._fadeTimer -= dt;
        if (this._fadeTimer <= 0) {
          const fadeProgress = Math.min(-this._fadeTimer / FADE_DURATION, 1);
          this._container.alpha = 1 - fadeProgress;
          if (fadeProgress >= 1) {
            this._visible = false;
            this._container.visible = false;
          }
        }
      }
    }
  }

  /**
   * Call when the entity takes damage — makes the bar visible briefly.
   */
  onDamage(): void {
    this._visible = true;
    this._container.visible = true;
    this._container.alpha = 1;
    this._fadeTimer = FADE_DELAY;
  }

  /** Reset for pool reuse */
  reset(): void {
    this._displayFill = 1;
    this._visible = false;
    this._fadeTimer = 0;
    this._container.visible = this._alwaysVisible;
    this._container.alpha = 1;
  }
}
