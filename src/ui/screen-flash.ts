/**
 * Screen Flash — full-screen color flash for impact moments.
 *
 * Brief color overlay that fades quickly. Used for level-up,
 * boss spawn, evolution, and hero death.
 */

/**
 * DOM-based screen flash overlay.
 */
export class ScreenFlash {
  private _element: HTMLDivElement;
  private _timer = 0;
  private _duration = 0;
  private _active = false;

  constructor() {
    this._element = document.createElement('div');
    this._element.id = 'screen-flash';
    this._element.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 400;
      display: none;
    `;
    document.body.appendChild(this._element);
  }

  /**
   * Trigger a flash.
   *
   * @param color - CSS color string
   * @param duration - Duration in seconds
   * @param maxAlpha - Peak alpha (0-1)
   */
  flash(color: string, duration = 0.3, maxAlpha = 0.3): void {
    this._element.style.backgroundColor = color;
    this._element.style.opacity = String(maxAlpha);
    this._element.style.display = 'block';
    this._timer = 0;
    this._duration = duration;
    this._active = true;
  }

  /** Pre-built flash types */
  levelUp(): void {
    this.flash('#ffdd44', 0.35, 0.25);
  }

  bossSpawn(): void {
    this.flash('#ff0000', 0.5, 0.2);
  }

  evolution(): void {
    this.flash('#ffcc00', 0.6, 0.35);
  }

  heroDeath(): void {
    this.flash('#ff0000', 0.8, 0.4);
  }

  /**
   * Update — fade out the flash.
   */
  update(dt: number): void {
    if (!this._active) return;
    this._timer += dt;
    const t = this._timer / this._duration;
    if (t >= 1) {
      this._active = false;
      this._element.style.display = 'none';
    } else {
      // Exponential fade
      const alpha = (1 - t * t) * parseFloat(this._element.style.opacity || '0.3');
      this._element.style.opacity = String(Math.max(0, alpha));
    }
  }

  destroy(): void {
    this._element.remove();
  }
}
