/**
 * Achievement Screen — view all achievements + diamond unlock progression.
 *
 * Two sections:
 * 1. Achievement grid — shows unlocked (with details) and locked (hidden)
 * 2. Diamond progression chart — linear unlock path with milestones
 */
import { ACHIEVEMENTS, MENU_ACHIEVEMENTS, type IAchievement, AchievementTier } from '../systems/achievement-system.js';
import { PROGRESSION_PATH, type IUnlockMilestone } from '../systems/progression-path.js';

const TIER_LABELS: Record<AchievementTier, { label: string; color: string }> = {
  [AchievementTier.BRONZE]: { label: '🥉', color: '#cc8844' },
  [AchievementTier.SILVER]: { label: '🥈', color: '#aaaacc' },
  [AchievementTier.GOLD]: { label: '🥇', color: '#ffcc44' },
  [AchievementTier.PLATINUM]: { label: '💠', color: '#44ccdd' },
  [AchievementTier.DIAMOND]: { label: '💎', color: '#88bbff' },
};

export class AchievementScreen {
  private _overlay: HTMLDivElement;
  private _active = false;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'achievement-screen';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.8);
      display: none; align-items: center; justify-content: center;
      z-index: 810; font-family: 'Courier New', monospace;
    `;
    this._overlay.addEventListener('click', (e) => {
      if (e.target === this._overlay) this.hide();
    });
    document.body.appendChild(this._overlay);
  }

  get active(): boolean { return this._active; }

  show(unlockedIds: string[], totalDiamonds: number, onClose: () => void): void {
    this._active = true;
    this._overlay.innerHTML = '';
    const unlockedSet = new Set(unlockedIds);

    const panel = document.createElement('div');
    panel.style.cssText = `
      background: rgba(12,16,28,0.97); border: 1px solid rgba(255,255,255,0.12);
      border-radius: 12px; padding: 16px;
      max-height: 85vh; max-width: 750px; width: 92%;
      overflow-y: auto; display: flex; flex-direction: column; gap: 12px;
    `;

    // Title + diamond count
    const header = document.createElement('div');
    header.style.cssText = `display: flex; justify-content: space-between; align-items: center;`;
    header.innerHTML = `
      <div style="font-size: 18px; font-weight: bold; color: #ffdd44; letter-spacing: 2px;">🏆 ACHIEVEMENTS</div>
      <div style="font-size: 14px; color: #88ccff;">💎 ${totalDiamonds} Diamonds · ${unlockedIds.length}/${ACHIEVEMENTS.length} Unlocked</div>
    `;
    panel.appendChild(header);

    // === DIAMOND PROGRESSION CHART ===
    panel.appendChild(this._sectionTitle('💎 DIAMOND UNLOCK PATH'));
    const chart = document.createElement('div');
    chart.style.cssText = `
      display: flex; flex-wrap: wrap; gap: 4px; padding: 8px;
      background: rgba(0,0,0,0.3); border-radius: 6px;
    `;

    for (const milestone of PROGRESSION_PATH) {
      const unlocked = totalDiamonds >= milestone.diamondsRequired;
      const isNext = !unlocked && (PROGRESSION_PATH.indexOf(milestone) === 0 ||
        totalDiamonds >= PROGRESSION_PATH[PROGRESSION_PATH.indexOf(milestone) - 1]?.diamondsRequired!);

      const item = document.createElement('div');
      item.style.cssText = `
        min-width: 80px; padding: 4px 6px;
        background: ${unlocked ? 'rgba(200,180,0,0.15)' : isNext ? 'rgba(100,100,255,0.15)' : 'rgba(30,30,30,0.5)'};
        border: 1px solid ${unlocked ? 'rgba(200,180,0,0.4)' : isNext ? 'rgba(100,100,255,0.4)' : 'rgba(40,40,40,0.3)'};
        border-radius: 4px; text-align: center; font-size: 8px;
      `;
      item.innerHTML = `
        <div style="font-size: 14px;">${milestone.icon}</div>
        <div style="color: ${unlocked ? '#ffdd44' : '#666'}; font-size: 8px; font-weight: bold;">${milestone.name}</div>
        <div style="color: ${unlocked ? '#88ccff' : '#444'}; font-size: 7px;">${milestone.diamondsRequired}💎</div>
      `;
      chart.appendChild(item);
    }
    panel.appendChild(chart);

    // === ACHIEVEMENTS BY CATEGORY ===
    const categories = [...new Set(ACHIEVEMENTS.map((a) => a.category))];

    for (const category of categories) {
      const categoryAchs = ACHIEVEMENTS.filter((a) => a.category === category);
      const unlockedCount = categoryAchs.filter((a) => unlockedSet.has(a.id)).length;

      panel.appendChild(this._sectionTitle(`${category} (${unlockedCount}/${categoryAchs.length})`));

      const grid = document.createElement('div');
      grid.style.cssText = `
        display: grid; grid-template-columns: repeat(auto-fill, 180px);
        gap: 4px; justify-content: center;
      `;

      for (const ach of categoryAchs) {
        const isUnlocked = unlockedSet.has(ach.id);
        const tierInfo = TIER_LABELS[ach.tier];

        const card = document.createElement('div');
        card.style.cssText = `
          background: ${isUnlocked ? 'rgba(25,30,45,0.9)' : 'rgba(15,15,15,0.5)'};
          border: 1px solid ${isUnlocked ? tierInfo.color + '55' : 'rgba(30,30,30,0.3)'};
          border-radius: 6px; padding: 6px 8px;
        `;

        if (isUnlocked) {
          card.innerHTML = `
            <div style="display:flex;align-items:center;gap:4px;margin-bottom:2px;">
              <span style="font-size:14px;">${ach.icon}</span>
              <span style="color:#fff;font-size:10px;font-weight:bold;">${ach.name}</span>
              <span style="font-size:10px;">${tierInfo.label}</span>
            </div>
            <div style="color:rgba(255,255,255,0.5);font-size:8px;">${ach.description}</div>
            <div style="color:${tierInfo.color};font-size:8px;margin-top:2px;">+${ach.tier}💎</div>
          `;
        } else {
          card.innerHTML = `
            <div style="color:#444;font-size:10px;text-align:center;">🔒</div>
            <div style="color:#333;font-size:8px;text-align:center;">???</div>
          `;
        }

        grid.appendChild(card);
      }
      panel.appendChild(grid);
    }

    // === SPECIAL / MENU ACHIEVEMENTS ===
    const menuUnlockedCount = MENU_ACHIEVEMENTS.filter((a) => unlockedSet.has(a.id)).length;
    panel.appendChild(this._sectionTitle(`Menu (${menuUnlockedCount}/${MENU_ACHIEVEMENTS.length})`));

    const menuGrid = document.createElement('div');
    menuGrid.style.cssText = `
      display: grid; grid-template-columns: repeat(auto-fill, 180px);
      gap: 4px; justify-content: center;
    `;

    for (const ach of MENU_ACHIEVEMENTS) {
      const isUnlocked = unlockedSet.has(ach.id);
      const tierInfo = TIER_LABELS[ach.tier];

      const card = document.createElement('div');
      card.style.cssText = `
        background: ${isUnlocked ? 'rgba(25,30,45,0.9)' : 'rgba(15,15,15,0.5)'};
        border: 1px solid ${isUnlocked ? tierInfo.color + '55' : 'rgba(30,30,30,0.3)'};
        border-radius: 6px; padding: 6px 8px;
      `;

      if (isUnlocked) {
        card.innerHTML = `
          <div style="display:flex;align-items:center;gap:4px;margin-bottom:2px;">
            <span style="font-size:14px;">${ach.icon}</span>
            <span style="color:#fff;font-size:10px;font-weight:bold;">${ach.name}</span>
            <span style="font-size:10px;">${tierInfo.label}</span>
          </div>
          <div style="color:rgba(255,255,255,0.5);font-size:8px;">${ach.description}</div>
          <div style="color:${tierInfo.color};font-size:8px;margin-top:2px;">+${ach.tier}💎</div>
        `;
      } else {
        card.innerHTML = `
          <div style="color:#444;font-size:10px;text-align:center;">🔒</div>
          <div style="color:#333;font-size:8px;text-align:center;">???</div>
        `;
      }

      menuGrid.appendChild(card);
    }
    panel.appendChild(menuGrid);

    // Also update total count in header
    const totalAchCount = ACHIEVEMENTS.length + MENU_ACHIEVEMENTS.length;
    const totalUnlocked = unlockedIds.length;
    header.innerHTML = `
      <div style="font-size: 18px; font-weight: bold; color: #ffdd44; letter-spacing: 2px;">🏆 ACHIEVEMENTS</div>
      <div style="font-size: 14px; color: #88ccff;">💎 ${totalDiamonds} Diamonds · ${totalUnlocked}/${totalAchCount} Unlocked</div>
    `;

    // Close
    const closeBtn = document.createElement('button');
    closeBtn.style.cssText = `
      align-self: center; padding: 8px 28px; margin-top: 8px;
      background: rgba(80,80,80,0.5); border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px; color: #aaa; font-family: inherit; font-size: 12px;
      cursor: pointer; pointer-events: auto;
    `;
    closeBtn.textContent = '← Back';
    closeBtn.addEventListener('click', () => { this.hide(); onClose(); });
    panel.appendChild(closeBtn);

    this._overlay.appendChild(panel);
    this._overlay.style.display = 'flex';
  }

  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
  }

  private _sectionTitle(text: string): HTMLDivElement {
    const el = document.createElement('div');
    el.style.cssText = `font-size: 11px; color: rgba(255,255,255,0.5); letter-spacing: 1px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 3px;`;
    el.textContent = text;
    return el;
  }

  destroy(): void { this._overlay.remove(); }
}
