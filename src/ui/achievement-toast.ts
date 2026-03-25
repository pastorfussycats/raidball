/**
 * Achievement Toast — bottom-left drawer that slides up when
 * an achievement is unlocked during gameplay.
 *
 * Shows: icon, title, diamond reward, brief description.
 * Auto-hides after a few seconds. Queue system for multiple unlocks.
 */

/** Achievement display data */
export interface IAchievementToast {
  readonly name: string;
  readonly description: string;
  readonly icon: string;
  readonly diamonds: number;
}

/** Display duration in seconds */
const TOAST_DURATION = 4.0;

/** Slide animation duration */
const SLIDE_DURATION = 0.3;

/**
 * Bottom-left achievement toast drawer.
 */
export class AchievementToast {
  private _container: HTMLDivElement;
  private _titleEl: HTMLDivElement;
  private _descEl: HTMLDivElement;
  private _iconEl: HTMLDivElement;
  private _diamondEl: HTMLDivElement;

  private _queue: IAchievementToast[] = [];
  private _showing = false;
  private _timer = 0;
  private _slideIn = false;

  constructor() {
    this._container = document.createElement('div');
    this._container.id = 'achievement-toast';
    this._container.style.cssText = `
      position: fixed;
      bottom: -80px;
      left: 8px;
      background: rgba(15, 20, 35, 0.95);
      border: 1px solid rgba(200, 180, 0, 0.5);
      border-radius: 8px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      gap: 10px;
      z-index: 900;
      pointer-events: none;
      min-width: 260px;
      max-width: 340px;
      transition: bottom ${SLIDE_DURATION}s ease-out;
      font-family: 'Courier New', monospace;
      box-shadow: 0 -2px 12px rgba(200, 180, 0, 0.15);
    `;

    // Icon
    this._iconEl = document.createElement('div');
    this._iconEl.style.cssText = `
      font-size: 24px; min-width: 32px; text-align: center;
    `;
    this._container.appendChild(this._iconEl);

    // Text area
    const textArea = document.createElement('div');
    textArea.style.cssText = `flex: 1;`;

    // "ACHIEVEMENT" label
    const label = document.createElement('div');
    label.style.cssText = `
      font-size: 8px; color: rgba(200, 180, 0, 0.7);
      letter-spacing: 2px; margin-bottom: 2px;
    `;
    label.textContent = 'ACHIEVEMENT';
    textArea.appendChild(label);

    this._titleEl = document.createElement('div');
    this._titleEl.style.cssText = `
      color: #ffdd44; font-size: 12px; font-weight: bold;
    `;
    textArea.appendChild(this._titleEl);

    this._descEl = document.createElement('div');
    this._descEl.style.cssText = `
      color: rgba(255,255,255,0.6); font-size: 9px; margin-top: 1px;
    `;
    textArea.appendChild(this._descEl);
    this._container.appendChild(textArea);

    // Diamond reward
    this._diamondEl = document.createElement('div');
    this._diamondEl.style.cssText = `
      color: #88ccff; font-size: 14px; font-weight: bold;
      display: flex; align-items: center; gap: 3px;
    `;
    this._container.appendChild(this._diamondEl);

    document.body.appendChild(this._container);
  }

  /**
   * Queue an achievement to display.
   */
  show(toast: IAchievementToast): void {
    this._queue.push(toast);
    if (!this._showing) {
      this._showNext();
    }
  }

  /**
   * Update timer. Call every frame.
   */
  update(dt: number): void {
    if (!this._showing) return;

    this._timer -= dt;
    if (this._timer <= 0) {
      // Slide out
      this._container.style.bottom = '-80px';
      this._showing = false;

      // Show next in queue after slide-out animation
      setTimeout(() => {
        if (this._queue.length > 0) {
          this._showNext();
        }
      }, SLIDE_DURATION * 1000);
    }
  }

  /** Show the next queued achievement */
  private _showNext(): void {
    const toast = this._queue.shift();
    if (!toast) return;

    this._iconEl.textContent = toast.icon;
    this._titleEl.textContent = toast.name;
    this._descEl.textContent = toast.description;
    this._diamondEl.innerHTML = `+${toast.diamonds} 💎`;

    this._showing = true;
    this._timer = TOAST_DURATION;

    // Slide in
    requestAnimationFrame(() => {
      this._container.style.bottom = '50px';
    });
  }

  destroy(): void {
    this._container.remove();
  }
}
