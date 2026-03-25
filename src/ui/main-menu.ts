/**
 * Main Menu — polished layout with banner art and clean visual hierarchy.
 *
 * Layout (top to bottom):
 * - Banner image in a styled frame
 * - Currency bar (gold, diamonds, runs, best)
 * - Hero + Level selector row
 * - PLAY button
 * - Nav doors row (Upgrades, Armory, Achievements, Settings)
 *
 * Hero/Level selection opens scrollable overlays.
 */
import type { HeroId } from '../core/save-system.js';
import type { ISaveState } from '../core/save-system.js';
import { HERO_REGISTRY, getAllHeroIds, type IHeroDef } from '../data/hero-registry.js';

export type StartRunCallback = (heroId: HeroId, levelId: string) => void;

/** Level definition */
interface ILevelDef {
  id: string;
  name: string;
  gen: string;
  color: string;
  description: string;
}

const LEVELS: ILevelDef[] = [
  { id: 'boomer-suburb', name: 'The Suburb', gen: 'Boomer', color: '#aa8844', description: 'Sprawling 60s-70s neighborhood. Green lawns, ranch houses, cul-de-sacs.' },
  { id: 'genx-stripmall', name: 'The Strip Mall', gen: 'Gen X', color: '#6688aa', description: 'Decaying 80s-90s commercial district. Parking lots, shuttered stores.' },
  { id: 'millennial-office', name: 'Open Office Space', gen: 'Millennial', color: '#cc6688', description: 'Millennial pink open office. Standing desks, exposed brick, cold brew.' },
  { id: 'genz-feed', name: 'The Infinite Feed', gen: 'Gen Z', color: '#8866cc', description: 'Digital void of scrolling content. Neon, emoji, floating screens.' },
];

export class MainMenu {
  private _overlay: HTMLDivElement;
  private _heroOverlay: HTMLDivElement;
  private _levelOverlay: HTMLDivElement;
  private _onStartRun: StartRunCallback | null = null;
  private _selectedHero: HeroId = 'earl';
  private _selectedLevel = 'boomer-suburb';
  private _saveState: ISaveState | null = null;

  // Selector display elements (updated when selection changes)
  private _heroDisplay: HTMLDivElement | null = null;
  private _levelDisplay: HTMLDivElement | null = null;

  /** Diamond display element for live updates */
  private _diamondChip: HTMLDivElement | null = null;

  /** External callbacks */
  onSettings: (() => void) | null = null;
  onUpgrades: (() => void) | null = null;
  onArmory: (() => void) | null = null;
  onAchievements: (() => void) | null = null;

  constructor() {
    this._overlay = document.createElement('div');
    this._overlay.id = 'main-menu';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: #181420;
      background-image:
        linear-gradient(rgba(40, 30, 50, 0.4) 1px, transparent 1px),
        linear-gradient(90deg, rgba(40, 30, 50, 0.4) 1px, transparent 1px);
      background-size: 8px 8px;
      display: none; flex-direction: column;
      align-items: center; justify-content: center;
      z-index: 800; font-family: 'Courier New', monospace;
      gap: 0; overflow: hidden;
      image-rendering: pixelated;
    `;
    document.body.appendChild(this._overlay);

    // Hero select overlay (hidden by default)
    this._heroOverlay = this._createSelectOverlay();
    document.body.appendChild(this._heroOverlay);

    // Level select overlay (hidden by default)
    this._levelOverlay = this._createSelectOverlay();
    document.body.appendChild(this._levelOverlay);
  }

  /** Format gold with commas */
  private _formatGold(n: number): string {
    return n.toLocaleString();
  }

  show(saveState: ISaveState, onStartRun: StartRunCallback): void {
    this._onStartRun = onStartRun;
    this._saveState = saveState;
    this._overlay.innerHTML = '';

    // === CONTENT WRAPPER — centers everything with max width ===
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      display: flex; flex-direction: column; align-items: center;
      gap: 14px; max-width: 660px; width: 100%; padding: 0 20px;
    `;

    // === BANNER IMAGE — framed and prominent ===
    const bannerFrame = document.createElement('div');
    bannerFrame.style.cssText = `
      position: relative; width: 100%; max-width: 580px;
      padding: 4px; border-radius: 2px;
      background: #2a2030;
      border: 3px solid #4a3860;
      box-shadow:
        0 0 0 1px #1a1018,
        0 6px 24px rgba(0, 0, 0, 0.7),
        inset 0 1px 0 rgba(255, 200, 80, 0.1);
    `;

    const bannerInner = document.createElement('div');
    bannerInner.style.cssText = `
      border-radius: 1px; overflow: hidden;
      background: #0a0a12;
      position: relative;
    `;

    const bannerImg = document.createElement('img');
    bannerImg.src = './sprites/banner.png';
    bannerImg.alt = 'Generational Wealth';
    bannerImg.style.cssText = `
      width: 100%; height: auto; display: block;
      image-rendering: auto;
    `;

    // Fallback text title if image fails
    const titleFallback = document.createElement('div');
    titleFallback.style.cssText = `
      padding: 32px 20px; text-align: center; display: none;
    `;
    titleFallback.innerHTML = `
      <div style="font-size: 36px; font-weight: bold; color: #ffdd44;
        text-shadow: 2px 2px 8px rgba(0,0,0,0.9), 0 0 20px rgba(255,200,0,0.3);
        letter-spacing: 5px;">GENERATIONAL WEALTH</div>
      <div style="font-size: 11px; color: rgba(255,255,255,0.35); margin-top: 6px;
        letter-spacing: 3px;">A BULLET HEAVEN</div>
    `;

    bannerImg.addEventListener('load', () => { titleFallback.style.display = 'none'; bannerImg.style.display = 'block'; });
    bannerImg.addEventListener('error', () => { bannerImg.style.display = 'none'; titleFallback.style.display = 'block'; });

    bannerInner.appendChild(bannerImg);
    bannerInner.appendChild(titleFallback);
    bannerFrame.appendChild(bannerInner);

    wrapper.appendChild(bannerFrame);

    // === CURRENCY BAR — sleek horizontal strip ===
    const currencyBar = document.createElement('div');
    currencyBar.style.cssText = `
      display: flex; justify-content: center; gap: 6px;
      width: 100%; max-width: 480px;
      padding: 8px 12px;
      background: #1a1520;
      border: 2px solid #2a2438;
      border-radius: 2px;
    `;
    currencyBar.appendChild(this._currencyChip('💵', `$${this._formatGold(saveState.gold)}`, '#55cc55'));
    currencyBar.appendChild(this._currencyDivider());
    this._diamondChip = this._currencyChip('💎', `${saveState.diamonds ?? 0}`, '#6aacee');
    currencyBar.appendChild(this._diamondChip);
    currencyBar.appendChild(this._currencyDivider());
    currencyBar.appendChild(this._currencyChip('🏃', `${saveState.totalRuns}`, '#8899aa'));
    currencyBar.appendChild(this._currencyDivider());
    currencyBar.appendChild(this._currencyChip('☠', `${saveState.bestRunKills} best`, '#cc7766'));
    wrapper.appendChild(currencyBar);

    // === HERO + LEVEL SELECTORS — side by side, polished ===
    const selectorsRow = document.createElement('div');
    selectorsRow.style.cssText = `
      display: flex; gap: 12px; align-items: stretch;
      width: 100%; max-width: 480px;
    `;

    const heroDef = HERO_REGISTRY[this._selectedHero];
    this._heroDisplay = this._createSelectorCard(
      '>> CHOOSE HERO <<',
      heroDef?.name ?? '???',
      heroDef ? `${heroDef.generation}` : '',
      heroDef ? `HP ${heroDef.maxHP} · SPD ${heroDef.moveSpeed}` : '',
      heroDef ? `#${heroDef.bodyColor.toString(16).padStart(6, '0')}` : '#555',
      () => this._showHeroOverlay()
    );
    selectorsRow.appendChild(this._heroDisplay);

    const levelDef = LEVELS.find((l) => l.id === this._selectedLevel);
    this._levelDisplay = this._createSelectorCard(
      '>> CHOOSE MAP <<',
      levelDef?.name ?? '???',
      levelDef?.gen ?? '',
      '',
      levelDef?.color ?? '#555',
      () => this._showLevelOverlay()
    );
    selectorsRow.appendChild(this._levelDisplay);

    wrapper.appendChild(selectorsRow);

    // === PLAY BUTTON — big, glowing, centered ===
    const playBtn = document.createElement('button');
    playBtn.style.cssText = `
      background: #2a8a2a;
      color: #e0ffe0; border: 3px solid #40cc40;
      border-radius: 2px; padding: 16px 80px;
      font-family: inherit; font-size: 22px; font-weight: bold;
      cursor: pointer; pointer-events: auto; letter-spacing: 5px;
      text-shadow: 0 2px 0 #1a5a1a;
      box-shadow: 0 4px 0 #1a5a1a, 0 6px 16px rgba(0, 0, 0, 0.5);
      transition: transform 0.08s, box-shadow 0.08s;
    `;
    playBtn.textContent = 'PLAY';
    playBtn.addEventListener('click', () => {
      if (this._onStartRun) this._onStartRun(this._selectedHero, this._selectedLevel);
    });
    playBtn.addEventListener('mouseenter', () => {
      playBtn.style.transform = 'translateY(2px)';
      playBtn.style.boxShadow = '0 2px 0 #1a5a1a, 0 4px 8px rgba(0, 0, 0, 0.5)';
      playBtn.style.background = '#34a434';
    });
    playBtn.addEventListener('mouseleave', () => {
      playBtn.style.transform = 'translateY(0)';
      playBtn.style.boxShadow = '0 4px 0 #1a5a1a, 0 6px 16px rgba(0, 0, 0, 0.5)';
      playBtn.style.background = '#2a8a2a';
    });
    wrapper.appendChild(playBtn);

    // === TUTORIAL TEXT — separator between play and nav ===
    const tutorial = document.createElement('div');
    tutorial.style.cssText = `
      color: #5a5068; font-size: 10px; letter-spacing: 1px;
      text-align: center;
      border: 1px solid #2a2438; border-radius: 2px;
      padding: 5px 16px; background: #14101c;
      width: 100%; max-width: 480px;
    `;
    tutorial.textContent = 'TUTORIAL: Move around and don\'t die.';
    wrapper.appendChild(tutorial);

    // === NAV DOORS — bottom row, subtle ===
    const navRow = document.createElement('div');
    navRow.style.cssText = `
      display: flex; gap: 8px; margin-top: 6px;
      width: 100%; max-width: 480px;
    `;

    const doors = [
      { label: 'Upgrades', icon: '🏋️', color: '#5a7a3a', cb: () => this.onUpgrades?.() ?? console.log('[Menu] Upgrades') },
      { label: 'Armory', icon: '📦', color: '#3a5a7a', cb: () => this.onArmory?.() ?? console.log('[Menu] Armory') },
      { label: 'Achievements', icon: '🏆', color: '#7a5a3a', cb: () => this.onAchievements?.() ?? console.log('[Menu] Achievements') },
      { label: 'Settings', icon: '⚙', color: '#555560', cb: () => this.onSettings?.() },
    ];

    for (const door of doors) {
      const btn = document.createElement('button');
      btn.style.cssText = `
        flex: 1;
        background: #1e1828;
        color: #999; border: 2px solid #2a2438;
        border-radius: 2px; padding: 14px 10px;
        font-family: inherit; font-size: 12px; font-weight: bold;
        cursor: pointer; pointer-events: auto;
        transition: all 0.12s;
        display: flex; flex-direction: column; align-items: center; gap: 4px;
      `;
      btn.innerHTML = `<span style="font-size: 22px;">${door.icon}</span><span>${door.label}</span>`;
      btn.addEventListener('click', door.cb);
      btn.addEventListener('mouseenter', () => {
        btn.style.background = door.color;
        btn.style.borderColor = `${door.color}`;
        btn.style.color = '#fff';
        btn.style.transform = 'translateY(-1px)';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = '#1e1828';
        btn.style.borderColor = '#2a2438';
        btn.style.color = '#999';
        btn.style.transform = 'translateY(0)';
      });
      navRow.appendChild(btn);
    }
    wrapper.appendChild(navRow);

    this._overlay.appendChild(wrapper);
    this._overlay.style.display = 'flex';
  }

  /** Update diamond count with a pop animation */
  flashDiamonds(newCount: number): void {
    if (!this._diamondChip) return;
    const valueSpan = this._diamondChip.querySelector('span:last-child') as HTMLSpanElement;
    if (valueSpan) {
      valueSpan.textContent = `${newCount}`;
    }
    // Pop/shake animation
    this._diamondChip.style.transition = 'transform 0.1s';
    this._diamondChip.style.transform = 'scale(1.4)';
    this._diamondChip.style.color = '#ffffff';
    setTimeout(() => {
      if (!this._diamondChip) return;
      this._diamondChip.style.transform = 'scale(1.0)';
      this._diamondChip.style.color = '';
    }, 200);
    // Second bounce
    setTimeout(() => {
      if (!this._diamondChip) return;
      this._diamondChip.style.transform = 'scale(1.15)';
    }, 300);
    setTimeout(() => {
      if (!this._diamondChip) return;
      this._diamondChip.style.transform = 'scale(1.0)';
    }, 450);
  }

  hide(): void {
    this._overlay.style.display = 'none';
    this._heroOverlay.style.display = 'none';
    this._levelOverlay.style.display = 'none';
  }

  // === Selector card (polished, shows current choice) ===
  private _createSelectorCard(
    label: string, name: string, genText: string, statsText: string,
    accentColor: string, onClick: () => void
  ): HTMLDivElement {
    const card = document.createElement('div');
    card.style.cssText = `
      flex: 1;
      background: #1e1828;
      border: 2px solid #3a3050;
      border-radius: 2px; padding: 12px 16px;
      cursor: pointer; pointer-events: auto; text-align: left;
      transition: border-color 0.15s, background 0.15s;
      position: relative; overflow: hidden;
    `;
    card.addEventListener('click', onClick);
    card.addEventListener('mouseenter', () => {
      card.style.borderColor = accentColor;
      card.style.background = '#242030';
    });
    card.addEventListener('mouseleave', () => {
      card.style.borderColor = '#3a3050';
      card.style.background = '#1e1828';
    });

    // Accent stripe on left
    const stripe = document.createElement('div');
    stripe.style.cssText = `
      position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
      background: ${accentColor};
    `;
    card.appendChild(stripe);

    // Content
    const content = document.createElement('div');
    content.style.cssText = 'padding-left: 8px;';

    const labelEl = document.createElement('div');
    labelEl.style.cssText = `font-size: 10px; color: #e8c840; letter-spacing: 1px; margin-bottom: 6px; font-weight: bold;`;
    labelEl.textContent = label;
    content.appendChild(labelEl);

    const nameEl = document.createElement('div');
    nameEl.style.cssText = `font-size: 16px; font-weight: bold; color: #eee;`;
    nameEl.textContent = name;
    content.appendChild(nameEl);

    if (genText) {
      const genEl = document.createElement('div');
      genEl.style.cssText = `font-size: 10px; color: ${accentColor}; margin-top: 2px;`;
      genEl.textContent = genText;
      content.appendChild(genEl);
    }

    if (statsText) {
      const statsEl = document.createElement('div');
      statsEl.style.cssText = `font-size: 9px; color: rgba(255,255,255,0.4); margin-top: 3px;`;
      statsEl.textContent = statsText;
      content.appendChild(statsEl);
    }

    // Change indicator
    const changeEl = document.createElement('div');
    changeEl.style.cssText = `font-size: 8px; color: #5a5068; margin-top: 6px;`;
    changeEl.textContent = '[ click to change ]';
    content.appendChild(changeEl);

    card.appendChild(content);
    return card;
  }

  // === Hero overlay (4 per row, scrollable) ===
  private _showHeroOverlay(): void {
    const content = this._heroOverlay.querySelector('.overlay-content') as HTMLDivElement;
    content.innerHTML = '';

    const title = this._el('div', `
      font-size: 16px; font-weight: bold; color: #ffdd44; letter-spacing: 3px; margin-bottom: 16px;
    `, 'CHOOSE YOUR HERO');
    content.appendChild(title);

    const grid = document.createElement('div');
    grid.style.cssText = `
      display: grid; grid-template-columns: repeat(4, 130px);
      gap: 10px; justify-content: center; max-height: 60vh;
      overflow-y: auto; padding: 4px;
    `;

    const heroIds = getAllHeroIds();
    const totalSlots = 20;

    for (let i = 0; i < totalSlots; i++) {
      const heroId = heroIds[i];
      if (heroId) {
        const def = HERO_REGISTRY[heroId];
        const unlocked = this._saveState?.unlockedHeroes.includes(heroId) ?? false;
        const colorHex = `#${def.bodyColor.toString(16).padStart(6, '0')}`;
        const isSelected = heroId === this._selectedHero;

        const card = document.createElement('div');
        card.style.cssText = `
          background: ${unlocked ? 'rgba(16, 18, 30, 0.95)' : 'rgba(10, 10, 15, 0.6)'};
          border: ${isSelected ? '2px' : '1px'} solid ${unlocked ? (isSelected ? colorHex : 'rgba(255,255,255,0.08)') : 'rgba(30,30,30,0.3)'};
          border-radius: 8px; padding: 12px; text-align: center;
          cursor: ${unlocked ? 'pointer' : 'default'}; pointer-events: auto;
          transition: border-color 0.15s, transform 0.1s;
          ${isSelected ? `box-shadow: 0 0 16px ${colorHex}33;` : ''}
        `;

        if (unlocked) {
          card.addEventListener('mouseenter', () => {
            if (!isSelected) card.style.borderColor = `${colorHex}66`;
            card.style.transform = 'scale(1.03)';
          });
          card.addEventListener('mouseleave', () => {
            if (!isSelected) card.style.borderColor = 'rgba(255,255,255,0.08)';
            card.style.transform = 'scale(1.0)';
          });
        }

        const icon = document.createElement('div');
        icon.style.cssText = `
          width: 40px; height: 40px; border-radius: 50%;
          background: ${unlocked ? `${colorHex}33` : '#151515'};
          border: 2px solid ${unlocked ? colorHex : '#252525'};
          margin: 0 auto 8px;
        `;
        card.appendChild(icon);

        card.appendChild(this._el('div', `color: ${unlocked ? '#eee' : '#333'}; font-size: 13px; font-weight: bold;`, unlocked ? def.name : '🔒'));
        card.appendChild(this._el('div', `color: ${unlocked ? colorHex : '#222'}; font-size: 9px; margin-top: 2px;`, def.generation));

        if (unlocked) {
          card.appendChild(this._el('div', `color: rgba(255,255,255,0.4); font-size: 8px; margin-top: 4px;`,
            `HP ${def.maxHP} · SPD ${def.moveSpeed}`));
          card.appendChild(this._el('div', `color: rgba(255,255,255,0.25); font-size: 7px; font-style: italic; margin-top: 2px;`,
            def.passiveName));

          card.addEventListener('click', () => {
            this._selectedHero = heroId;
            this._heroOverlay.style.display = 'none';
            if (this._saveState && this._onStartRun) this.show(this._saveState, this._onStartRun);
          });
        }

        grid.appendChild(card);
      } else {
        const slot = document.createElement('div');
        slot.style.cssText = `
          background: rgba(8, 8, 12, 0.3); border: 1px dashed rgba(30,30,30,0.3);
          border-radius: 8px; min-height: 110px;
          display: flex; align-items: center; justify-content: center;
        `;
        slot.appendChild(this._el('div', 'color: rgba(255,255,255,0.04); font-size: 24px;', '?'));
        grid.appendChild(slot);
      }
    }

    content.appendChild(grid);

    const closeBtn = this._createCloseButton(() => { this._heroOverlay.style.display = 'none'; });
    content.appendChild(closeBtn);

    this._heroOverlay.style.display = 'flex';
  }

  // === Level overlay (1 per row, scrollable, with colored backgrounds) ===
  private _showLevelOverlay(): void {
    const content = this._levelOverlay.querySelector('.overlay-content') as HTMLDivElement;
    content.innerHTML = '';

    const title = this._el('div', `
      font-size: 16px; font-weight: bold; color: #ffdd44; letter-spacing: 3px; margin-bottom: 16px;
    `, 'SELECT LEVEL');
    content.appendChild(title);

    const list = document.createElement('div');
    list.style.cssText = `
      display: flex; flex-direction: column; gap: 8px;
      max-height: 60vh; overflow-y: auto; padding: 4px;
      min-width: 420px;
    `;

    const totalSlots = 8;
    for (let i = 0; i < totalSlots; i++) {
      const level = LEVELS[i];
      if (level) {
        const unlocked = i < 4;
        const isSelected = level.id === this._selectedLevel;

        const row = document.createElement('div');
        row.style.cssText = `
          background: ${unlocked ? `linear-gradient(135deg, ${level.color}18, rgba(14,16,28,0.95))` : 'rgba(10,10,15,0.5)'};
          border: ${isSelected ? '2px' : '1px'} solid ${unlocked ? (isSelected ? level.color : 'rgba(255,255,255,0.06)') : 'rgba(30,30,30,0.2)'};
          border-radius: 8px; padding: 14px 18px;
          cursor: ${unlocked ? 'pointer' : 'default'}; pointer-events: auto;
          display: flex; align-items: center; gap: 14px;
          transition: border-color 0.15s, transform 0.1s;
          ${isSelected ? `box-shadow: 0 0 16px ${level.color}22;` : ''}
        `;

        if (unlocked) {
          row.addEventListener('mouseenter', () => {
            if (!isSelected) row.style.borderColor = `${level.color}55`;
            row.style.transform = 'scale(1.01)';
          });
          row.addEventListener('mouseleave', () => {
            if (!isSelected) row.style.borderColor = 'rgba(255,255,255,0.06)';
            row.style.transform = 'scale(1.0)';
          });
        }

        // Color stripe
        const stripe = document.createElement('div');
        stripe.style.cssText = `
          width: 4px; height: 40px; border-radius: 2px; flex-shrink: 0;
          background: ${unlocked ? level.color : '#252525'};
        `;
        row.appendChild(stripe);

        // Info
        const info = document.createElement('div');
        info.style.cssText = 'flex: 1;';
        info.appendChild(this._el('div', `color: ${unlocked ? '#eee' : '#333'}; font-size: 14px; font-weight: bold;`,
          unlocked ? level.name : `🔒 ${level.name}`));
        info.appendChild(this._el('div', `color: ${unlocked ? level.color : '#222'}; font-size: 10px; margin-top: 2px;`, level.gen));
        if (unlocked) {
          info.appendChild(this._el('div', `color: rgba(255,255,255,0.35); font-size: 9px; margin-top: 3px; line-height: 1.3;`, level.description));
        }
        row.appendChild(info);

        if (unlocked) {
          row.addEventListener('click', () => {
            this._selectedLevel = level.id;
            this._levelOverlay.style.display = 'none';
            if (this._saveState && this._onStartRun) this.show(this._saveState, this._onStartRun);
          });
        }

        list.appendChild(row);
      } else {
        const slot = document.createElement('div');
        slot.style.cssText = `
          background: rgba(8, 8, 12, 0.2); border: 1px dashed rgba(30,30,30,0.15);
          border-radius: 8px; padding: 14px 18px; min-height: 50px;
          display: flex; align-items: center; justify-content: center;
        `;
        slot.appendChild(this._el('div', 'color: rgba(255,255,255,0.04); font-size: 12px;', 'Coming Soon'));
        list.appendChild(slot);
      }
    }

    content.appendChild(list);

    const closeBtn = this._createCloseButton(() => { this._levelOverlay.style.display = 'none'; });
    content.appendChild(closeBtn);

    this._levelOverlay.style.display = 'flex';
  }

  // === Helpers ===

  private _createSelectOverlay(): HTMLDivElement {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: none; align-items: center; justify-content: center;
      z-index: 810; font-family: 'Courier New', monospace;
    `;
    const content = document.createElement('div');
    content.className = 'overlay-content';
    content.style.cssText = `
      background: rgba(12, 14, 24, 0.97);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px; padding: 28px;
      display: flex; flex-direction: column; align-items: center;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
    `;
    overlay.appendChild(content);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.style.display = 'none';
    });

    return overlay;
  }

  private _createCloseButton(onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.style.cssText = `
      margin-top: 16px; padding: 8px 28px;
      background: rgba(40, 42, 55, 0.8); border: 1px solid rgba(255,255,255,0.1);
      border-radius: 6px; color: #888; font-family: inherit; font-size: 11px;
      cursor: pointer; pointer-events: auto;
      transition: color 0.15s, border-color 0.15s;
    `;
    btn.textContent = 'Back';
    btn.addEventListener('click', onClick);
    btn.addEventListener('mouseenter', () => { btn.style.color = '#ccc'; btn.style.borderColor = 'rgba(255,255,255,0.2)'; });
    btn.addEventListener('mouseleave', () => { btn.style.color = '#888'; btn.style.borderColor = 'rgba(255,255,255,0.1)'; });
    return btn;
  }

  /** Currency chip for the currency bar */
  private _currencyChip(icon: string, text: string, color: string): HTMLDivElement {
    const chip = document.createElement('div');
    chip.style.cssText = `
      display: flex; align-items: center; gap: 5px;
      padding: 2px 8px;
    `;
    chip.innerHTML = `<span style="font-size: 14px;">${icon}</span><span style="color: ${color}; font-size: 13px; font-weight: bold;">${text}</span>`;
    return chip;
  }

  /** Thin vertical divider for currency bar */
  private _currencyDivider(): HTMLDivElement {
    const div = document.createElement('div');
    div.style.cssText = `width: 1px; height: 16px; background: rgba(255,255,255,0.06); align-self: center;`;
    return div;
  }

  private _statBadge(icon: string, text: string, color: string): HTMLDivElement {
    const badge = document.createElement('div');
    badge.style.cssText = `
      display: flex; align-items: center; gap: 4px;
      color: ${color}; font-size: 13px; font-weight: bold;
    `;
    badge.innerHTML = `<span>${icon}</span><span>${text}</span>`;
    return badge;
  }

  private _el(tag: string, css: string, text: string): HTMLElement {
    const el = document.createElement(tag);
    el.style.cssText = css;
    el.textContent = text;
    return el;
  }

  destroy(): void {
    this._overlay.remove();
    this._heroOverlay.remove();
    this._levelOverlay.remove();
  }
}
