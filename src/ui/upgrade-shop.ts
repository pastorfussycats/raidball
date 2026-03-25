/**
 * Meta Upgrade Shop — spend gold on permanent between-run buffs.
 *
 * Accessible from the main menu. Upgrades persist across all runs.
 * Each upgrade has multiple levels with increasing costs.
 */
import type { SaveSystem } from '../core/save-system.js';

/** Meta upgrade definition */
interface IMetaUpgrade {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly description: string;
  readonly maxLevel: number;
  readonly costs: number[];
  readonly effectPerLevel: string[];
}

/** All available meta upgrades */
const META_UPGRADES: IMetaUpgrade[] = [
  {
    id: 'max-hp', name: 'Cosmetic Surgery', icon: '❤️',
    description: 'The ultimate investment in yourself',
    maxLevel: 5, costs: [500, 1000, 2000, 4000, 8000],
    effectPerLevel: ['+10 HP — minor touchup', '+20 HP — full facelift', '+35 HP — premium package', '+50 HP — celebrity tier', '+75 HP — ageless perfection'],
  },
  {
    id: 'move-speed', name: 'Sports Car Collection', icon: '🏎️',
    description: 'Money can buy speed',
    maxLevel: 5, costs: [500, 1000, 2000, 4000, 8000],
    effectPerLevel: ['+3% — used Porsche', '+6% — new BMW', '+10% — Lamborghini', '+15% — Bugatti', '+20% — custom hypercar'],
  },
  {
    id: 'damage', name: 'Corner Office', icon: '💼',
    description: 'With a view comes power',
    maxLevel: 5, costs: [750, 1500, 3000, 6000, 12000],
    effectPerLevel: ['+3% — cubicle upgrade', '+6% — window office', '+10% — executive suite', '+15% — penthouse floor', '+20% — the entire building'],
  },
  {
    id: 'armor', name: 'Gated Community', icon: '🏘️',
    description: 'The best defense money can buy',
    maxLevel: 3, costs: [1000, 2500, 5000],
    effectPerLevel: ['+1 Armor — picket fence', '+2 Armor — security cameras', '+3 Armor — armed patrol'],
  },
  {
    id: 'pickup-range', name: 'Trophy Collection', icon: '🏆',
    description: 'Everything gravitates toward wealth',
    maxLevel: 5, costs: [400, 800, 1600, 3200, 6400],
    effectPerLevel: ['+10% — starter shelf', '+20% — display case', '+30% — trophy room', '+45% — private gallery', '+60% — museum wing'],
  },
  {
    id: 'xp-gain', name: 'Ivy League Degree', icon: '🎓',
    description: 'Knowledge compounds like interest',
    maxLevel: 5, costs: [600, 1200, 2400, 4800, 9600],
    effectPerLevel: ['+5% — community college', '+10% — state university', '+18% — private institution', '+25% — Ivy League', '+35% — honorary doctorate'],
  },
  {
    id: 'rerolls', name: 'Country Club Membership', icon: '🎰',
    description: 'Better odds for the well-connected',
    maxLevel: 4, costs: [1000, 2000, 4000, 8000],
    effectPerLevel: ['+1 Reroll — guest pass', '+2 Rerolls — silver member', '+3 Rerolls — gold member', '+4 Rerolls — lifetime platinum'],
  },
  {
    id: 'revival', name: 'Trust Fund', icon: '💎',
    description: 'A safety net woven from generational wealth',
    maxLevel: 3, costs: [5000, 10000, 20000],
    effectPerLevel: ['Revive 25% HP — modest inheritance', 'Revive 40% HP — family fortune', 'Revive 60% HP — dynasty wealth'],
  },
];

/**
 * DOM-based meta upgrade shop overlay.
 */
export class UpgradeShop {
  private _overlay: HTMLDivElement;
  private _active = false;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'upgrade-shop';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.7);
      display: none; align-items: center; justify-content: center;
      z-index: 810; font-family: 'Courier New', monospace;
    `;
    this._overlay.addEventListener('click', (e) => {
      if (e.target === this._overlay) this.hide();
    });
    document.body.appendChild(this._overlay);
  }

  get active(): boolean {
    return this._active;
  }

  show(saveSystem: SaveSystem, onClose: () => void): void {
    this._active = true;
    this._overlay.innerHTML = '';

    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(15,20,35,0.95); border: 1px solid rgba(255,255,255,0.15);
      border-radius: 12px; padding: 20px 24px;
      max-height: 80vh; overflow-y: auto; min-width: 380px;
      display: flex; flex-direction: column; gap: 8px;
    `;

    // Title + gold
    const header = document.createElement('div');
    header.style.cssText = `display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;`;
    const title = document.createElement('div');
    title.style.cssText = `font-size: 18px; font-weight: bold; color: #ffdd44; letter-spacing: 2px;`;
    title.textContent = '🏋️ META UPGRADES';
    const goldDisplay = document.createElement('div');
    goldDisplay.style.cssText = `font-size: 14px; color: #55cc55;`;
    goldDisplay.textContent = `💵 $${saveSystem.gold}`;
    header.appendChild(title);
    header.appendChild(goldDisplay);
    panel.appendChild(header);

    // Upgrade rows
    for (const upgrade of META_UPGRADES) {
      const currentLevel = saveSystem.getMetaLevel(upgrade.id);
      const isMaxed = currentLevel >= upgrade.maxLevel;
      const nextCost = isMaxed ? 0 : (upgrade.costs[currentLevel] ?? 999999);
      const canAfford = saveSystem.gold >= nextCost;

      const row = document.createElement('div');
      row.style.cssText = `
        display: flex; align-items: center; gap: 10px;
        background: rgba(30,30,50,0.6); border: 1px solid rgba(255,255,255,0.08);
        border-radius: 6px; padding: 8px 12px;
      `;

      // Icon
      const icon = document.createElement('div');
      icon.style.cssText = `font-size: 20px; min-width: 28px; text-align: center;`;
      icon.textContent = upgrade.icon;
      row.appendChild(icon);

      // Info
      const info = document.createElement('div');
      info.style.cssText = `flex: 1;`;
      info.innerHTML = `
        <div style="color: #fff; font-size: 12px; font-weight: bold;">${upgrade.name}</div>
        <div style="color: rgba(255,255,255,0.5); font-size: 9px;">${upgrade.description}</div>
        <div style="display: flex; gap: 3px; margin-top: 3px;">
          ${Array.from({ length: upgrade.maxLevel }, (_, i) => `
            <div style="width: 8px; height: 8px; border-radius: 50%;
              background: ${i < currentLevel ? '#ffdd44' : 'rgba(255,255,255,0.15)'};
            "></div>
          `).join('')}
        </div>
      `;
      row.appendChild(info);

      // Next effect
      const effect = document.createElement('div');
      effect.style.cssText = `font-size: 9px; color: ${isMaxed ? '#888' : '#88ccff'}; min-width: 70px; text-align: right;`;
      effect.textContent = isMaxed ? 'MAXED' : (upgrade.effectPerLevel[currentLevel] ?? '');
      row.appendChild(effect);

      // Buy button
      const btn = document.createElement('button');
      btn.style.cssText = `
        padding: 4px 10px; border-radius: 4px; font-family: inherit; font-size: 10px;
        cursor: ${canAfford && !isMaxed ? 'pointer' : 'not-allowed'};
        pointer-events: auto;
        background: ${isMaxed ? 'rgba(60,60,60,0.5)' : canAfford ? 'rgba(50,120,50,0.7)' : 'rgba(60,60,60,0.5)'};
        border: 1px solid ${isMaxed ? 'rgba(60,60,60,0.3)' : canAfford ? 'rgba(80,180,80,0.5)' : 'rgba(60,60,60,0.3)'};
        color: ${isMaxed ? '#555' : canAfford ? '#fff' : '#666'};
      `;
      btn.textContent = isMaxed ? '✓' : `$${nextCost}`;

      if (!isMaxed && canAfford) {
        btn.addEventListener('click', () => {
          saveSystem.purchaseMetaUpgrade(upgrade.id, nextCost, upgrade.maxLevel);
          // Refresh the shop
          this.show(saveSystem, onClose);
        });
      }
      row.appendChild(btn);

      panel.appendChild(row);
    }

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = `
      margin-top: 12px; padding: 8px 24px; align-self: center;
      background: rgba(80,80,80,0.5); border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px; color: #aaa; font-family: inherit; font-size: 12px;
      cursor: pointer; pointer-events: auto;
    `;
    closeBtn.textContent = '← Back';
    closeBtn.addEventListener('click', () => {
      this.hide();
      onClose();
    });
    panel.appendChild(closeBtn);

    this._overlay.appendChild(panel);
    this._overlay.style.display = 'flex';
  }

  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
  }

  destroy(): void {
    this._overlay.remove();
  }
}

/** Get meta upgrade effects to apply to hero at run start */
export function getMetaUpgradeEffects(saveSystem: SaveSystem): {
  bonusHP: number;
  speedMult: number;
  damageMult: number;
  bonusArmor: number;
  pickupRangeMult: number;
  xpMult: number;
  bonusRerolls: number;
  revivalHP: number;
} {
  const hpLevels = [0, 10, 20, 35, 50, 75];
  const speedLevels = [0, 0.03, 0.06, 0.10, 0.15, 0.20];
  const dmgLevels = [0, 0.03, 0.06, 0.10, 0.15, 0.20];
  const armorLevels = [0, 1, 2, 3];
  const rangeLevels = [0, 0.10, 0.20, 0.30, 0.45, 0.60];
  const xpLevels = [0, 0.05, 0.10, 0.18, 0.25, 0.35];
  const rerollLevels = [0, 1, 2, 3, 4];
  const revivalLevels = [0, 0.25, 0.40, 0.60];

  return {
    bonusHP: hpLevels[saveSystem.getMetaLevel('max-hp')] ?? 0,
    speedMult: 1 + (speedLevels[saveSystem.getMetaLevel('move-speed')] ?? 0),
    damageMult: 1 + (dmgLevels[saveSystem.getMetaLevel('damage')] ?? 0),
    bonusArmor: armorLevels[saveSystem.getMetaLevel('armor')] ?? 0,
    pickupRangeMult: 1 + (rangeLevels[saveSystem.getMetaLevel('pickup-range')] ?? 0),
    xpMult: 1 + (xpLevels[saveSystem.getMetaLevel('xp-gain')] ?? 0),
    bonusRerolls: rerollLevels[saveSystem.getMetaLevel('rerolls')] ?? 0,
    revivalHP: revivalLevels[saveSystem.getMetaLevel('revival')] ?? 0,
  };
}
