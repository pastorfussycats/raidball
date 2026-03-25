/**
 * Pause Menu — in-game overlay triggered by Escape.
 *
 * Pauses the game and presents: Resume, Settings, Quit to Menu.
 * Clean sandwich-style menu centered on screen.
 */

/** Pause menu action callbacks */
export interface IPauseMenuCallbacks {
  onResume: () => void;
  onSettings: () => void;
  onQuit: () => void;
}

/**
 * DOM-based pause menu overlay.
 */
export class PauseMenu {
  private _overlay: HTMLDivElement;
  private _active = false;
  private _callbacks: IPauseMenuCallbacks | null = null;
  private _boundKeyDown: (e: KeyboardEvent) => void;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'pause-menu';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.5);
      display: none; align-items: center; justify-content: center;
      z-index: 450; font-family: 'Courier New', monospace;
    `;

    // Menu panel
    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(20, 20, 40, 0.95);
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px; padding: 32px 48px;
      display: flex; flex-direction: column;
      align-items: center; gap: 12px;
      min-width: 220px;
    `;

    // Title
    const title = document.createElement('div');
    title.style.cssText = `
      color: #ffdd44; font-size: 22px; font-weight: bold;
      letter-spacing: 3px; margin-bottom: 8px;
    `;
    title.textContent = 'PAUSED';
    panel.appendChild(title);

    // Buttons
    const buttons = [
      { label: '▶ Resume', action: 'resume', color: '#44aa44' },
      { label: '⚙ Settings', action: 'settings', color: '#6688aa' },
      { label: '✕ Quit to Menu', action: 'quit', color: '#aa4444' },
    ];

    for (const def of buttons) {
      const btn = document.createElement('button');
      btn.style.cssText = `
        width: 100%; padding: 10px 20px;
        background: ${def.color}33;
        border: 1px solid ${def.color}88;
        border-radius: 6px; color: #ddd;
        font-family: inherit; font-size: 14px;
        cursor: pointer; pointer-events: auto;
        transition: background 0.15s;
      `;
      btn.textContent = def.label;
      btn.addEventListener('click', () => {
        switch (def.action) {
          case 'resume':
            this.hide();
            this._callbacks?.onResume();
            break;
          case 'settings':
            this._callbacks?.onSettings();
            break;
          case 'quit':
            this.hide();
            this._callbacks?.onQuit();
            break;
        }
      });
      btn.addEventListener('mouseenter', () => {
        btn.style.background = `${def.color}66`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = `${def.color}33`;
      });
      panel.appendChild(btn);
    }

    this._overlay.appendChild(panel);
    document.body.appendChild(this._overlay);

    // Escape to resume while paused
    this._boundKeyDown = (e: KeyboardEvent) => {
      if (!this._active) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.hide();
        this._callbacks?.onResume();
      }
    };
  }

  /** Whether the pause menu is active */
  get active(): boolean {
    return this._active;
  }

  /** Show the pause menu */
  show(callbacks: IPauseMenuCallbacks): void {
    this._active = true;
    this._callbacks = callbacks;
    this._overlay.style.display = 'flex';
    window.addEventListener('keydown', this._boundKeyDown, { capture: true });
  }

  /** Hide the pause menu */
  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
    window.removeEventListener('keydown', this._boundKeyDown, { capture: true });
  }

  destroy(): void {
    this.hide();
    this._overlay.remove();
  }
}
