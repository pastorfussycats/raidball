/**
 * Settings Panel — volume controls and reset progression.
 *
 * Accessible from pause menu and main menu.
 */

/** Settings callbacks */
export interface ISettingsCallbacks {
  onSFXVolumeChange: (vol: number) => void;
  onMusicVolumeChange: (vol: number) => void;
  onResetProgression: () => void;
  onClose: () => void;
}

/**
 * DOM-based settings overlay.
 */
export class SettingsPanel {
  private _overlay: HTMLDivElement;
  private _active = false;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'settings-panel';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.6);
      display: none; align-items: center; justify-content: center;
      z-index: 850; font-family: 'Courier New', monospace;
    `;
    document.body.appendChild(this._overlay);
  }

  get active(): boolean {
    return this._active;
  }

  show(currentSFX: number, currentMusic: number, callbacks: ISettingsCallbacks): void {
    this._active = true;
    this._overlay.innerHTML = '';

    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(20, 20, 40, 0.95);
      border: 2px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px; padding: 28px 40px;
      display: flex; flex-direction: column;
      align-items: center; gap: 16px;
      min-width: 280px;
    `;

    // Title
    const title = document.createElement('div');
    title.style.cssText = `color: #fff; font-size: 20px; font-weight: bold; letter-spacing: 2px;`;
    title.textContent = '⚙ SETTINGS';
    panel.appendChild(title);

    // SFX Volume
    panel.appendChild(this._createSlider('SFX Volume', currentSFX, (v) => callbacks.onSFXVolumeChange(v)));

    // Music Volume
    panel.appendChild(this._createSlider('Music Volume', currentMusic, (v) => callbacks.onMusicVolumeChange(v)));

    // Music credit
    const credit = document.createElement('div');
    credit.style.cssText = `
      text-align: center; padding: 4px 0 2px;
      font-size: 10px; color: rgba(255,255,255,0.4);
    `;
    credit.innerHTML = `MUSIC By <a href="https://pastorfussyc.at/" target="_blank" rel="noopener"
      style="color: #88aadd; text-decoration: none; pointer-events: auto; cursor: pointer;"
      onmouseover="this.style.color='#aaccff';this.style.textDecoration='underline'"
      onmouseout="this.style.color='#88aadd';this.style.textDecoration='none'"
    >Pastor Fussycat</a>`;
    panel.appendChild(credit);

    // Separator
    const sep = document.createElement('div');
    sep.style.cssText = `width: 100%; height: 1px; background: rgba(255,255,255,0.1); margin: 4px 0;`;
    panel.appendChild(sep);

    // Reset Progression
    const resetBtn = document.createElement('button');
    resetBtn.style.cssText = `
      width: 100%; padding: 8px; background: rgba(180,40,40,0.3);
      border: 1px solid rgba(180,40,40,0.6); border-radius: 6px;
      color: #cc6666; font-family: inherit; font-size: 11px;
      cursor: pointer; pointer-events: auto;
    `;
    resetBtn.textContent = '⚠ Reset All Progression';
    resetBtn.addEventListener('click', () => {
      if (confirm('Reset ALL progression? This deletes your gold, unlocks, and stats. Cannot be undone.')) {
        callbacks.onResetProgression();
        this.hide();
      }
    });
    panel.appendChild(resetBtn);

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = `
      width: 100%; padding: 10px; background: rgba(100,100,100,0.3);
      border: 1px solid rgba(255,255,255,0.2); border-radius: 6px;
      color: #ddd; font-family: inherit; font-size: 13px;
      cursor: pointer; pointer-events: auto; margin-top: 4px;
    `;
    closeBtn.textContent = '← Back';
    closeBtn.addEventListener('click', () => {
      this.hide();
      callbacks.onClose();
    });
    panel.appendChild(closeBtn);

    this._overlay.appendChild(panel);
    this._overlay.style.display = 'flex';
  }

  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
  }

  private _createSlider(label: string, value: number, onChange: (v: number) => void): HTMLDivElement {
    const row = document.createElement('div');
    row.style.cssText = `width: 100%; display: flex; flex-direction: column; gap: 4px;`;

    const labelEl = document.createElement('div');
    labelEl.style.cssText = `color: rgba(255,255,255,0.7); font-size: 12px;
      display: flex; justify-content: space-between;`;
    const nameSpan = document.createElement('span');
    nameSpan.textContent = label;
    const valueSpan = document.createElement('span');
    valueSpan.textContent = `${Math.round(value * 100)}%`;
    labelEl.appendChild(nameSpan);
    labelEl.appendChild(valueSpan);
    row.appendChild(labelEl);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(Math.round(value * 100));
    slider.style.cssText = `width: 100%; pointer-events: auto; cursor: pointer;`;
    slider.addEventListener('input', () => {
      const v = parseInt(slider.value) / 100;
      valueSpan.textContent = `${slider.value}%`;
      onChange(v);
    });
    row.appendChild(slider);

    return row;
  }

  destroy(): void {
    this._overlay.remove();
  }
}
