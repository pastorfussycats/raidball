/**
 * Unlock Notification — overlay shown on main menu when new items
 * are unlocked via diamond progression.
 *
 * Shows the item icon, name, type, and a "Continue" button.
 * Multiple unlocks queue and show sequentially.
 */
import type { IUnlockMilestone } from '../systems/progression-path.js';

/**
 * Unlock notification overlay.
 */
export class UnlockNotification {
  private _overlay: HTMLDivElement;
  private _queue: IUnlockMilestone[] = [];
  private _active = false;
  private _onDone: (() => void) | null = null;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'unlock-notification';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.7);
      display: none; align-items: center; justify-content: center;
      z-index: 900; font-family: 'Courier New', monospace;
    `;
    document.body.appendChild(this._overlay);
  }

  get active(): boolean {
    return this._active;
  }

  /**
   * Show unlock notifications for newly unlocked items.
   */
  showUnlocks(unlocks: IUnlockMilestone[], onDone: () => void): void {
    if (unlocks.length === 0) {
      onDone();
      return;
    }

    this._queue = [...unlocks];
    this._onDone = onDone;
    this._showNext();
  }

  private _showNext(): void {
    const unlock = this._queue.shift();
    if (!unlock) {
      this._active = false;
      this._overlay.style.display = 'none';
      if (this._onDone) this._onDone();
      return;
    }

    this._active = true;
    this._overlay.innerHTML = '';

    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(15,20,35,0.95);
      border: 2px solid rgba(200,180,0,0.5);
      border-radius: 16px; padding: 32px 48px;
      text-align: center;
      box-shadow: 0 0 30px rgba(200,180,0,0.2);
      animation: unlockPop 0.3s ease-out;
    `;

    // "NEW UNLOCK" header
    const header = document.createElement('div');
    header.style.cssText = `
      font-size: 12px; color: rgba(200,180,0,0.7);
      letter-spacing: 4px; margin-bottom: 12px;
    `;
    header.textContent = '✨ NEW UNLOCK ✨';
    panel.appendChild(header);

    // Icon
    const icon = document.createElement('div');
    icon.style.cssText = `font-size: 48px; margin-bottom: 8px;`;
    icon.textContent = unlock.icon;
    panel.appendChild(icon);

    // Name
    const name = document.createElement('div');
    name.style.cssText = `
      font-size: 22px; font-weight: bold; color: #ffdd44;
      margin-bottom: 4px;
    `;
    name.textContent = unlock.name;
    panel.appendChild(name);

    // Type badge
    const typeBadge = document.createElement('div');
    typeBadge.style.cssText = `
      display: inline-block;
      background: rgba(100,100,255,0.2); color: #88aaff;
      border: 1px solid rgba(100,100,255,0.4);
      border-radius: 4px; padding: 2px 8px;
      font-size: 10px; margin-bottom: 8px;
    `;
    typeBadge.textContent = unlock.type;
    panel.appendChild(typeBadge);

    // Description
    const desc = document.createElement('div');
    desc.style.cssText = `
      color: rgba(255,255,255,0.7); font-size: 12px;
      margin-bottom: 16px;
    `;
    desc.textContent = unlock.description;
    panel.appendChild(desc);

    // Diamond cost shown
    const cost = document.createElement('div');
    cost.style.cssText = `
      color: #88ccff; font-size: 11px; margin-bottom: 16px;
    `;
    cost.textContent = `Unlocked at ${unlock.diamondsRequired} 💎`;
    panel.appendChild(cost);

    // Continue button
    const btn = document.createElement('button');
    btn.style.cssText = `
      background: rgba(200,180,0,0.3); color: #ffdd44;
      border: 1px solid rgba(200,180,0,0.5); border-radius: 8px;
      padding: 10px 32px; font-family: inherit; font-size: 14px;
      cursor: pointer; pointer-events: auto;
    `;
    btn.textContent = this._queue.length > 0
      ? `Continue (${this._queue.length} more)`
      : 'Continue';
    btn.addEventListener('click', () => this._showNext());
    panel.appendChild(btn);

    this._overlay.appendChild(panel);
    this._overlay.style.display = 'flex';
  }

  destroy(): void {
    this._overlay.remove();
  }
}
