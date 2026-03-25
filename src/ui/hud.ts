/**
 * HUD — redesigned gameplay UI layer.
 *
 * Layout:
 * - Top-left: Compact HP + XP bars with level badge
 * - Top-right: Minimap (external), timer, announcer area
 * - Bottom-center: 4x weapon slots + 4x ability slots grid
 * - Bottom-right: Kill count + cash
 *
 * @see design/gdd/hud.md
 */
import { lerp } from '../utils/math.js';

/** HUD state snapshot updated each frame */
export interface IHUDState {
  currentHP: number;
  maxHP: number;
  currentXP: number;
  xpToNextLevel: number;
  level: number;
  elapsedTime: number;
  killCount: number;
  cash: number;
  weaponSlots: Array<{ id: string; tier: number; evolved: boolean } | null>;
  abilitySlots: Array<{ id: string; tier: number } | null>;
  donutCount: number;
}

/**
 * DOM-based HUD with compact layout.
 */
export class HUD {
  private _element: HTMLDivElement;

  // Top-left bars
  private _hpFill: HTMLDivElement;
  private _hpText: HTMLSpanElement;
  private _xpFill: HTMLDivElement;
  private _levelBadge: HTMLSpanElement;

  // Top-right
  private _timer: HTMLSpanElement;
  private _announcerBubble: HTMLDivElement;
  private _announcerText: HTMLSpanElement;

  // Bottom-center weapon/ability grid
  private _weaponSlots: HTMLDivElement[] = [];
  private _abilitySlots: HTMLDivElement[] = [];

  // Bottom-right
  private _killCount: HTMLSpanElement;
  private _cashDisplay: HTMLSpanElement;
  private _donutDisplay: HTMLSpanElement;

  // Smooth fill
  private _displayHPFill = 1;
  private _displayXPFill = 0;

  // Announcer state
  private _announcerTimer = 0;

  constructor() {
    this._element = document.createElement('div');
    this._element.id = 'game-hud';
    this._element.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      pointer-events: none; z-index: 100; font-family: 'Courier New', monospace;
    `;

    // === TOP-LEFT: HP + XP bars (compact) ===
    const topLeft = document.createElement('div');
    topLeft.style.cssText = `
      position: absolute; top: 6px; left: 6px;
      display: flex; flex-direction: column; gap: 2px;
    `;

    // HP Bar
    const hpBar = this._createBar('hp', 180, 14);
    this._hpFill = hpBar.querySelector('.bar-fill') as HTMLDivElement;
    this._hpText = hpBar.querySelector('.bar-text') as HTMLSpanElement;

    // XP Bar + Level
    const xpRow = document.createElement('div');
    xpRow.style.cssText = 'display: flex; align-items: center; gap: 4px;';
    const xpBar = this._createBar('xp', 140, 10);
    this._xpFill = xpBar.querySelector('.bar-fill') as HTMLDivElement;
    this._levelBadge = document.createElement('span');
    this._levelBadge.style.cssText = `
      color: #fff; font-size: 10px; font-weight: bold;
      background: rgba(0,100,200,0.7); padding: 1px 6px;
      border-radius: 3px;
    `;
    this._levelBadge.textContent = 'LV1';
    xpRow.appendChild(xpBar);
    xpRow.appendChild(this._levelBadge);

    topLeft.appendChild(hpBar);
    topLeft.appendChild(xpRow);
    this._element.appendChild(topLeft);

    // === TOP-RIGHT: Timer + Announcer ===
    const topRight = document.createElement('div');
    topRight.style.cssText = `
      position: absolute; top: 154px; right: 6px;
      display: flex; flex-direction: column; align-items: flex-end; gap: 6px;
    `;

    this._timer = document.createElement('span');
    this._timer.style.cssText = `
      color: #fff; font-size: 16px; font-weight: bold;
      background: rgba(0,0,0,0.6); padding: 3px 10px; border-radius: 3px;
      display: none;
    `;

    // Announcer bubble
    this._announcerBubble = document.createElement('div');
    this._announcerBubble.style.cssText = `
      display: none; max-width: 160px;
      background: rgba(20,20,40,0.85); border: 1px solid rgba(255,255,255,0.2);
      border-radius: 8px; padding: 6px 10px;
    `;
    this._announcerText = document.createElement('span');
    this._announcerText.style.cssText = `color: rgba(255,255,255,0.8); font-size: 9px; line-height: 1.3;`;
    this._announcerBubble.appendChild(this._announcerText);

    topRight.appendChild(this._timer);
    topRight.appendChild(this._announcerBubble);
    this._element.appendChild(topRight);

    // === BOTTOM-CENTER: Weapon + Ability grid ===
    const bottomCenter = document.createElement('div');
    bottomCenter.style.cssText = `
      position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 3px; align-items: flex-end;
    `;

    // 4 weapon slots
    const weaponGroup = document.createElement('div');
    weaponGroup.style.cssText = `display: flex; gap: 2px;`;
    for (let i = 0; i < 4; i++) {
      const slot = this._createSlot(false);
      this._weaponSlots.push(slot);
      weaponGroup.appendChild(slot);
    }

    // Divider
    const divider = document.createElement('div');
    divider.style.cssText = `width: 1px; height: 28px; background: rgba(255,255,255,0.15); margin: 0 4px;`;

    // 4 ability slots
    const abilityGroup = document.createElement('div');
    abilityGroup.style.cssText = `display: flex; gap: 2px;`;
    for (let i = 0; i < 4; i++) {
      const slot = this._createSlot(true);
      this._abilitySlots.push(slot);
      abilityGroup.appendChild(slot);
    }

    bottomCenter.appendChild(weaponGroup);
    bottomCenter.appendChild(divider);
    bottomCenter.appendChild(abilityGroup);
    this._element.appendChild(bottomCenter);

    // === BOTTOM-RIGHT: Kills + Cash ===
    const bottomRight = document.createElement('div');
    bottomRight.style.cssText = `
      position: absolute; bottom: 8px; right: 8px;
      display: flex; gap: 8px; align-items: center;
    `;

    this._killCount = document.createElement('span');
    this._killCount.style.cssText = `
      color: #ff8888; font-size: 11px;
      background: rgba(0,0,0,0.5); padding: 3px 6px; border-radius: 3px;
    `;

    this._cashDisplay = document.createElement('span');
    this._cashDisplay.style.cssText = `
      color: #ffcc00; font-size: 11px;
      background: rgba(0,0,0,0.5); padding: 3px 6px; border-radius: 3px;
    `;

    this._donutDisplay = document.createElement('span');
    this._donutDisplay.style.cssText = `
      color: #ffaa66; font-size: 11px;
      background: rgba(0,0,0,0.5); padding: 3px 6px; border-radius: 3px;
      display: none;
    `;

    bottomRight.appendChild(this._killCount);
    bottomRight.appendChild(this._cashDisplay);
    bottomRight.appendChild(this._donutDisplay);
    this._element.appendChild(bottomRight);

    document.body.appendChild(this._element);
  }

  /**
   * Update HUD each frame.
   */
  update(state: IHUDState, dt: number): void {
    // HP
    const targetHP = state.maxHP > 0 ? state.currentHP / state.maxHP : 0;
    this._displayHPFill = lerp(this._displayHPFill, targetHP, Math.min(dt * 8, 1));
    this._hpFill.style.width = `${this._displayHPFill * 100}%`;
    this._hpFill.style.backgroundColor =
      targetHP < 0.3 ? '#ff3333' : targetHP < 0.6 ? '#ff8833' : '#44cc44';
    this._hpText.textContent = `${Math.ceil(state.currentHP)}/${state.maxHP}`;

    // XP
    const targetXP = state.xpToNextLevel > 0 ? state.currentXP / state.xpToNextLevel : 0;
    this._displayXPFill = lerp(this._displayXPFill, targetXP, Math.min(dt * 8, 1));
    this._xpFill.style.width = `${this._displayXPFill * 100}%`;

    // Level
    this._levelBadge.textContent = `LV${state.level}`;

    // Timer
    const minutes = Math.floor(state.elapsedTime / 60);
    const seconds = Math.floor(state.elapsedTime % 60);
    this._timer.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Kills + Cash
    this._killCount.textContent = `☠ ${state.killCount}`;
    this._cashDisplay.textContent = `$ ${state.cash}`;

    // Donut counter (only show when > 0)
    if (state.donutCount > 0) {
      this._donutDisplay.style.display = 'inline';
      this._donutDisplay.textContent = `🍩 ${state.donutCount}`;
    } else {
      this._donutDisplay.style.display = 'none';
    }

    // Weapon slots
    for (let i = 0; i < 4; i++) {
      const wpn = state.weaponSlots[i];
      const slot = this._weaponSlots[i]!;
      if (wpn) {
        const tierBadge = slot.querySelector('.tier-badge') as HTMLDivElement;
        const icon = slot.querySelector('.slot-icon') as HTMLDivElement;
        icon.textContent = this._getWeaponIcon(wpn.id);
        icon.style.opacity = '1';
        tierBadge.textContent = wpn.evolved ? '★' : `T${wpn.tier}`;
        tierBadge.style.display = 'block';
        tierBadge.style.background = wpn.evolved ? 'rgba(200,180,0,0.8)' : 'rgba(100,100,100,0.7)';
        slot.style.borderColor = wpn.evolved ? '#ffcc00' : 'rgba(100,150,255,0.5)';
      } else {
        const icon = slot.querySelector('.slot-icon') as HTMLDivElement;
        const tierBadge = slot.querySelector('.tier-badge') as HTMLDivElement;
        icon.textContent = '';
        icon.style.opacity = '0.3';
        tierBadge.style.display = 'none';
        slot.style.borderColor = 'rgba(255,255,255,0.1)';
      }
    }

    // Ability slots
    for (let i = 0; i < 4; i++) {
      const abl = state.abilitySlots[i];
      const slot = this._abilitySlots[i]!;
      if (abl) {
        const tierBadge = slot.querySelector('.tier-badge') as HTMLDivElement;
        const icon = slot.querySelector('.slot-icon') as HTMLDivElement;
        icon.textContent = this._getAbilityIcon(abl.id);
        icon.style.opacity = '1';
        tierBadge.textContent = `T${abl.tier}`;
        tierBadge.style.display = 'block';
        slot.style.borderColor = 'rgba(100,200,100,0.5)';
      } else {
        const icon = slot.querySelector('.slot-icon') as HTMLDivElement;
        const tierBadge = slot.querySelector('.tier-badge') as HTMLDivElement;
        icon.textContent = '';
        icon.style.opacity = '0.3';
        tierBadge.style.display = 'none';
        slot.style.borderColor = 'rgba(255,255,255,0.1)';
      }
    }

    // Announcer fade
    if (this._announcerTimer > 0) {
      this._announcerTimer -= dt;
      if (this._announcerTimer <= 0) {
        this._announcerBubble.style.display = 'none';
      }
    }
  }

  /** Show announcer message */
  announce(text: string, duration = 4): void {
    this._announcerText.textContent = text;
    this._announcerBubble.style.display = 'block';
    this._announcerTimer = duration;
  }

  /** Flash XP bar on level-up */
  flashLevelUp(): void {
    this._xpFill.style.backgroundColor = '#ffdd44';
    this._levelBadge.style.backgroundColor = 'rgba(200,180,0,0.9)';
    this._displayXPFill = 0;
    setTimeout(() => {
      this._xpFill.style.backgroundColor = '#4488ff';
      this._levelBadge.style.backgroundColor = 'rgba(0,100,200,0.7)';
    }, 400);
  }

  destroy(): void {
    this._element.remove();
  }

  /** Create a bar element */
  private _createBar(type: 'hp' | 'xp', width: number, height: number): HTMLDivElement {
    const bar = document.createElement('div');
    bar.style.cssText = `
      width: ${width}px; height: ${height}px; background: rgba(0,0,0,0.6);
      border-radius: 2px; overflow: hidden; position: relative;
    `;
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.cssText = `
      height: 100%; width: ${type === 'hp' ? '100%' : '0%'};
      background: ${type === 'hp' ? '#44cc44' : '#4488ff'};
      border-radius: 2px; transition: background-color 0.2s;
    `;
    const text = document.createElement('span');
    text.className = 'bar-text';
    text.style.cssText = `
      position: absolute; top: 0; left: 0; right: 0; bottom: 0;
      display: flex; align-items: center; justify-content: center;
      color: #fff; font-size: ${height > 12 ? 9 : 7}px; text-shadow: 1px 1px 1px #000;
    `;
    bar.appendChild(fill);
    bar.appendChild(text);
    return bar;
  }

  /** Create a weapon/ability slot */
  private _createSlot(isAbility: boolean): HTMLDivElement {
    const slot = document.createElement('div');
    slot.style.cssText = `
      width: 30px; height: 30px; position: relative;
      background: rgba(0,0,0,0.5);
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 4px;
      display: flex; align-items: center; justify-content: center;
    `;

    const icon = document.createElement('div');
    icon.className = 'slot-icon';
    icon.style.cssText = `font-size: 14px; opacity: 0.3;`;
    slot.appendChild(icon);

    const tierBadge = document.createElement('div');
    tierBadge.className = 'tier-badge';
    tierBadge.style.cssText = `
      position: absolute; bottom: -2px; right: -2px;
      font-size: 7px; font-weight: bold; color: #fff;
      background: rgba(100,100,100,0.7);
      padding: 0px 3px; border-radius: 2px; display: none;
    `;
    slot.appendChild(tierBadge);

    return slot;
  }

  /** Get icon for weapon ID */
  private _getWeaponIcon(id: string): string {
    if (id.includes('record-player')) return '🎵';
    if (id.includes('rotary-phone')) return '☎️';
    if (id.includes('pocket-watch')) return '⚔';
    if (id.includes('golf-club')) return '🛡';
    if (id.includes('floppy-disk')) return '💿';
    if (id.includes('house-key')) return '🔑';
    if (id.includes('modem')) return '📞';
    if (id.includes('fidget')) return '🌀';
    if (id.includes('tv-dinner')) return '📺';
    if (id.includes('lawn-sprinkler')) return '💦';
    if (id.includes('cassette')) return '📼';
    if (id.includes('beeper')) return '📟';
    if (id.includes('ikea')) return '📄';
    if (id.includes('selfie')) return '🤳';
    if (id.includes('energy-drink')) return '🥤';
    if (id.includes('ring-light')) return '💡';
    return '⚔';
  }

  /** Get icon for ability ID */
  private _getAbilityIcon(id: string): string {
    // Boomer
    if (id.includes('lawn')) return '🌿';
    if (id.includes('side-hustle')) return '💨';
    if (id.includes('grill')) return '🔥';
    if (id.includes('mixtape-mastery')) return '📼';
    if (id.includes('social')) return '❤️';
    if (id.includes('bootstrap')) return '👢';
    if (id.includes('woodstock')) return '☮️';
    if (id.includes('bbq')) return '🍖';
    // Gen X
    if (id.includes('latchkey')) return '🔑';
    if (id.includes('mixtape-side')) return '🎵';
    if (id.includes('on-call')) return '📟';
    if (id.includes('reality')) return '😤';
    if (id.includes('flannel')) return '🧥';
    if (id.includes('stranger')) return '🚷';
    if (id.includes('slacker')) return '😌';
    if (id.includes('whatever')) return '🤷';
    // Millennial
    if (id.includes('ok-boomer')) return '💬';
    if (id.includes('avocado')) return '🥑';
    if (id.includes('hustle-culture')) return '⚡';
    if (id.includes('quiet')) return '🖥️';
    if (id.includes('student')) return '🎓';
    if (id.includes('participation')) return '🏅';
    if (id.includes('side-income')) return '💰';
    if (id.includes('fomo')) return '📊';
    // Gen Z
    if (id.includes('doomscroll')) return '📱';
    if (id.includes('tiktok')) return '💃';
    if (id.includes('sprinkler')) return '💦';
    if (id.includes('energy-rush')) return '🥤';
    if (id.includes('ring-light-glow')) return '💡';
    if (id.includes('cancel')) return '🚫';
    if (id.includes('crypto')) return '📈';
    if (id.includes('infinite')) return '♾️';
    return '✨';
  }
}
