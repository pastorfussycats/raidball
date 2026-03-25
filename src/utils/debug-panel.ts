/**
 * Debug Panel — expandable interactive button panel for testing.
 *
 * Positioned to the left of the minimap. Supports toggle buttons
 * (like mute) and action buttons. Scrollable when many buttons.
 */

/** Callback for debug actions */
export type DebugAction = () => void;

/**
 * Interactive debug button panel with toggle support.
 */
export class DebugPanel {
  private _container: HTMLDivElement;
  private _buttons: Map<string, HTMLButtonElement> = new Map();
  private _toggleStates: Map<string, boolean> = new Map();
  private _visible = false;

  constructor() {
    this._container = document.createElement('div');
    this._container.id = 'debug-panel';
    this._container.style.cssText = `
      position: fixed;
      top: 130px;
      left: 0px;
      display: none;
      flex-direction: column;
      gap: 2px;
      z-index: 200;
      pointer-events: auto;
      max-height: calc(100vh - 140px);
      overflow-y: auto;
      scrollbar-width: thin;
      padding: 2px;
    `;
    document.body.appendChild(this._container);

    // Toggle with backtick
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Backquote') {
        this._visible = !this._visible;
        this._container.style.display = this._visible ? 'flex' : 'none';
      }
    });
  }

  /**
   * Add an action button (fires once per click).
   */
  addButton(label: string, color: string, action: DebugAction): void {
    const btn = this._createButton(label, color);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      action();
    });
    this._container.appendChild(btn);
    this._buttons.set(label, btn);
  }

  /**
   * Add a toggle button (on/off state, returns current state).
   */
  addToggle(
    label: string,
    colorOn: string,
    colorOff: string,
    onToggle: (active: boolean) => void,
    startActive = false
  ): void {
    this._toggleStates.set(label, startActive);
    const btn = this._createButton(
      `${startActive ? '●' : '○'} ${label}`,
      startActive ? colorOn : colorOff
    );

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const newState = !this._toggleStates.get(label);
      this._toggleStates.set(label, newState);
      btn.textContent = `${newState ? '●' : '○'} ${label}`;
      btn.style.background = newState ? colorOn : colorOff;
      onToggle(newState);
    });

    this._container.appendChild(btn);
    this._buttons.set(label, btn);
  }

  /**
   * Add a separator line.
   */
  addSeparator(): void {
    const sep = document.createElement('div');
    sep.style.cssText = `
      height: 1px;
      background: rgba(255,255,255,0.15);
      margin: 2px 0;
    `;
    this._container.appendChild(sep);
  }

  /** Create a styled button element */
  private _createButton(label: string, color: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.style.cssText = `
      background: ${color};
      color: #fff;
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 2px;
      padding: 2px 6px;
      font-family: 'Courier New', monospace;
      font-size: 8px;
      font-weight: bold;
      cursor: pointer;
      white-space: nowrap;
      pointer-events: auto;
      text-shadow: 1px 1px 1px rgba(0,0,0,0.5);
      text-align: left;
      min-width: 70px;
    `;
    btn.addEventListener('mouseenter', () => { btn.style.filter = 'brightness(1.3)'; });
    btn.addEventListener('mouseleave', () => { btn.style.filter = ''; });
    return btn;
  }

  /** Clean up */
  destroy(): void {
    this._container.remove();
  }
}
