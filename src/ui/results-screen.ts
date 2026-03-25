/**
 * Results Screen — shown on win or lose.
 *
 * Displays run stats: outcome, time survived, kills, cash earned,
 * level reached, and weapons used.
 */

/** Run outcome */
export enum RunOutcome {
  WIN = 'WIN',
  LOSE = 'LOSE',
}

/** Run stats for display */
export interface IRunStats {
  readonly outcome: RunOutcome;
  readonly timeSurvived: number;
  readonly killCount: number;
  readonly cashEarned: number;
  /** Gold after death penalty (50% on loss, 100% on win) */
  readonly goldKept: number;
  readonly levelReached: number;
  readonly weaponsUsed: string[];
}

/** Callback when the player dismisses the results screen */
export type ResultsDismissCallback = () => void;

/**
 * DOM-based results screen overlay.
 */
export class ResultsScreen {
  private _overlay: HTMLDivElement;
  private _active = false;
  private _boundKeyDown: (e: KeyboardEvent) => void;
  private _onDismiss: ResultsDismissCallback | null = null;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'results-overlay';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.8);
      display: none; flex-direction: column;
      align-items: center; justify-content: center;
      z-index: 600; font-family: 'Courier New', monospace;
      gap: 16px;
    `;
    document.body.appendChild(this._overlay);

    this._boundKeyDown = (e: KeyboardEvent) => {
      if (!this._active) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        this.hide();
        if (this._onDismiss) this._onDismiss();
      }
    };
  }

  /** Whether the screen is showing */
  get active(): boolean {
    return this._active;
  }

  /**
   * Show the results screen.
   */
  show(stats: IRunStats, onDismiss: ResultsDismissCallback): void {
    this._active = true;
    this._onDismiss = onDismiss;

    const isWin = stats.outcome === RunOutcome.WIN;
    const minutes = Math.floor(stats.timeSurvived / 60);
    const seconds = Math.floor(stats.timeSurvived % 60);
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    this._overlay.innerHTML = '';

    // Title
    const title = document.createElement('div');
    title.style.cssText = `
      font-size: 40px; font-weight: bold;
      color: ${isWin ? '#ffdd44' : '#ff4444'};
      text-shadow: 3px 3px 6px rgba(0,0,0,0.8);
      letter-spacing: 6px;
    `;
    title.textContent = isWin ? '🏆 VICTORY 🏆' : '💀 DEFEATED 💀';
    this._overlay.appendChild(title);

    // Subtitle
    const sub = document.createElement('div');
    sub.style.cssText = `
      font-size: 14px; color: rgba(255,255,255,0.6);
      margin-bottom: 16px;
    `;
    sub.textContent = isWin
      ? 'You survived the neighborhood!'
      : 'The neighborhood got the best of you.';
    this._overlay.appendChild(sub);

    // Stats box
    const statsBox = document.createElement('div');
    statsBox.style.cssText = `
      background: rgba(20, 20, 40, 0.9);
      border: 2px solid rgba(255,255,255,0.2);
      border-radius: 12px; padding: 24px 40px;
      display: flex; flex-direction: column; gap: 12px;
      min-width: 280px;
    `;

    // Gold penalty calculation
    const goldPenalty = isWin ? 0 : Math.floor(stats.cashEarned * 0.5);
    const goldKept = stats.cashEarned - goldPenalty;

    const statLines: Array<{ label: string; value: string; color: string }> = [
      { label: 'Time Survived', value: timeStr, color: '#ffffff' },
      { label: 'Enemies Slain', value: `${stats.killCount}`, color: '#ff8888' },
      { label: 'Level Reached', value: `${stats.levelReached}`, color: '#44aaff' },
      { label: 'Cash Collected', value: `$${stats.cashEarned}`, color: '#55cc55' },
    ];

    if (!isWin && goldPenalty > 0) {
      statLines.push({ label: 'Death Penalty (−50%)', value: `−$${goldPenalty}`, color: '#ff6666' });
    }

    statLines.push({
      label: isWin ? '💰 Gold Earned' : '💰 Gold Kept',
      value: `$${goldKept}`,
      color: '#ffdd44',
    });
    statLines.push({ label: 'Weapons', value: stats.weaponsUsed.join(', '), color: '#88ccff' });

    for (const stat of statLines) {
      const row = document.createElement('div');
      row.style.cssText = `
        display: flex; justify-content: space-between; gap: 32px;
      `;
      const label = document.createElement('span');
      label.style.cssText = `color: rgba(255,255,255,0.5); font-size: 14px;`;
      label.textContent = stat.label;
      const value = document.createElement('span');
      value.style.cssText = `color: ${stat.color}; font-size: 14px; font-weight: bold;`;
      value.textContent = stat.value;
      row.appendChild(label);
      row.appendChild(value);
      statsBox.appendChild(row);
    }

    this._overlay.appendChild(statsBox);

    // Continue hint
    const hint = document.createElement('div');
    hint.style.cssText = `
      color: rgba(255,255,255,0.4); font-size: 12px; margin-top: 16px;
    `;
    hint.textContent = 'Press Enter or Space to continue';
    this._overlay.appendChild(hint);

    this._overlay.style.display = 'flex';
    window.addEventListener('keydown', this._boundKeyDown);
  }

  /** Hide the results screen */
  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
    window.removeEventListener('keydown', this._boundKeyDown);
  }

  /** Clean up */
  destroy(): void {
    this.hide();
    this._overlay.remove();
  }
}
