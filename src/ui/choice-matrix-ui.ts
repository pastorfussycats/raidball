/**
 * Choice Matrix UI — full-screen overlay presenting 3 upgrade cards.
 *
 * CRITICAL: Game is FULLY PAUSED while this overlay is active.
 * The player takes unlimited time to decide. No gameplay updates
 * occur until a selection is made.
 *
 * @see design/gdd/choice-matrix-ui.md
 */
import type { IChoiceOption } from '../gameplay/choice-matrix.js';
import { OptionType } from '../gameplay/choice-matrix.js';
import { WEAPON_GENERATION, ABILITY_GENERATION, getGenColor, getGenIcon } from '../data/generation-identity.js';

/** Evolution pairing: ability → weapon name (for UI display) */
const EVOLUTION_WEAPON_FOR_ABILITY: Record<string, string> = {
  // Boomer weapons pair with cross-gen abilities
  'doomscrolling': 'Record Player',
  'avocado-toast': 'Rotary Phone',
  'tiktok-dance': 'Pocket Watch',
  'latchkey-kid': 'Golf Club',
  // Gen X weapons pair with cross-gen abilities
  'ok-boomer': 'House Key',
  'crypto-bro': 'Cassette Tape',
  'social-security': 'Floppy Disk',
  'quiet-quitting': 'Beeper',
  // Millennial weapons pair with cross-gen abilities
  'lawn-maintenance': 'Modem',
  'stranger-danger': 'Selfie Stick',
  'cancel-culture': 'Lawn Sprinkler',
  'flannel-armor': 'IKEA Manual',
  // Gen Z weapons pair with cross-gen abilities
  'bootstraps': 'Fidget Spinner',
  'participation-points': 'Energy Drink',
  'whatever': 'TV Dinner',
  'woodstock-spirit-ability': 'Ring Light',
};

/** Callback when the player selects an option */
export type ChoiceSelectionCallback = (option: IChoiceOption, index: number) => void;

/** Callback when the player requests a reroll */
export type RerollCallback = () => void;

/**
 * DOM-based Choice Matrix overlay.
 *
 * Renders 3 cards over the game. Handles keyboard (1/2/3, arrows+enter)
 * and mouse/touch selection. Completely blocks gameplay interaction.
 */
export class ChoiceMatrixUI {
  private _overlay: HTMLDivElement;
  private _title: HTMLDivElement;
  private _cardContainer: HTMLDivElement;
  private _cards: HTMLDivElement[] = [];
  private _selectedIndex = 1; // Default to middle card
  private _active = false;
  private _options: IChoiceOption[] = [];
  private _onSelect: ChoiceSelectionCallback | null = null;
  private _onReroll: RerollCallback | null = null;
  private _rerollCharges = 0;

  /** Currently equipped weapon IDs — used for evolution pairing indicators */
  equippedWeaponIds: string[] = [];
  private _rerollButton: HTMLButtonElement | null = null;

  // Bound handlers for cleanup
  private _boundKeyDown: (e: KeyboardEvent) => void;

  constructor() {
    // Overlay — covers entire screen, dims gameplay
    this._overlay = document.createElement('div');
    this._overlay.id = 'choice-matrix-overlay';
    this._overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0, 0, 0, 0.55);
      display: none; flex-direction: column;
      align-items: center; justify-content: center;
      z-index: 500; font-family: 'Courier New', monospace;
      gap: 24px;
    `;

    // Title
    this._title = document.createElement('div');
    this._title.style.cssText = `
      color: #ffdd44; font-size: 32px; font-weight: bold;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
      letter-spacing: 4px;
    `;
    this._title.textContent = '⬆ LEVEL UP! ⬆';
    this._overlay.appendChild(this._title);

    // Card container
    this._cardContainer = document.createElement('div');
    this._cardContainer.style.cssText = `
      display: flex; gap: 20px; justify-content: center;
      align-items: stretch;
    `;
    this._overlay.appendChild(this._cardContainer);

    // Reroll button
    this._rerollButton = document.createElement('button');
    this._rerollButton.style.cssText = `
      background: rgba(60, 60, 80, 0.9);
      color: #aaa; border: 1px solid rgba(255,255,255,0.2);
      border-radius: 6px; padding: 8px 20px;
      font-family: 'Courier New', monospace; font-size: 13px;
      cursor: pointer; pointer-events: auto;
      transition: background 0.15s, color 0.15s;
    `;
    this._rerollButton.textContent = '🔄 Reroll (0)';
    this._rerollButton.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this._rerollCharges > 0 && this._onReroll) {
        this._rerollCharges--;
        this._updateRerollButton();
        this._onReroll();
      }
    });
    this._rerollButton.addEventListener('mouseenter', () => {
      if (this._rerollCharges > 0) {
        this._rerollButton!.style.background = 'rgba(80, 80, 120, 0.95)';
        this._rerollButton!.style.color = '#fff';
      }
    });
    this._rerollButton.addEventListener('mouseleave', () => {
      this._rerollButton!.style.background = 'rgba(60, 60, 80, 0.9)';
      this._rerollButton!.style.color = this._rerollCharges > 0 ? '#ddd' : '#666';
    });
    this._overlay.appendChild(this._rerollButton);

    // Hint text
    const hint = document.createElement('div');
    hint.style.cssText = `
      color: rgba(255,255,255,0.4); font-size: 11px;
      text-align: center;
    `;
    hint.textContent = 'Press 1, 2, or 3 · Arrow keys + Enter · R to reroll';
    this._overlay.appendChild(hint);

    document.body.appendChild(this._overlay);

    // Keyboard handler
    this._boundKeyDown = this._handleKeyDown.bind(this);
  }

  /** Whether the overlay is currently showing */
  get active(): boolean {
    return this._active;
  }

  /** Set reroll charges (called from main game state) */
  set rerollCharges(count: number) {
    this._rerollCharges = count;
  }

  /**
   * Show the Choice Matrix with 3 options. Game must be paused BEFORE calling this.
   *
   * @param options - Exactly 3 options to present
   * @param onSelect - Called when the player makes a selection
   * @param onReroll - Called when the player uses a reroll charge
   */
  show(options: IChoiceOption[], onSelect: ChoiceSelectionCallback, onReroll?: RerollCallback): void {
    this._options = options;
    this._onSelect = onSelect;
    this._onReroll = onReroll ?? null;
    this._selectedIndex = 1;
    this._active = true;
    this._updateRerollButton();

    // Build cards
    this._cardContainer.innerHTML = '';
    this._cards = [];

    for (let i = 0; i < options.length; i++) {
      const card = this._createCard(options[i]!, i);
      this._cardContainer.appendChild(card);
      this._cards.push(card);
    }

    this._updateSelection();
    this._overlay.style.display = 'flex';

    // Listen for keyboard
    window.addEventListener('keydown', this._boundKeyDown);
  }

  /**
   * Hide the overlay. Game resumes AFTER this returns.
   */
  hide(): void {
    this._active = false;
    this._overlay.style.display = 'none';
    this._options = [];
    this._onSelect = null;
    window.removeEventListener('keydown', this._boundKeyDown);
  }

  /** Clean up */
  destroy(): void {
    this.hide();
    this._overlay.remove();
  }

  /** Create a single option card */
  private _createCard(option: IChoiceOption, index: number): HTMLDivElement {
    const card = document.createElement('div');
    const colorHex = `#${option.color.toString(16).padStart(6, '0')}`;
    const isEvolution = option.type === OptionType.EVOLUTION;

    card.style.cssText = `
      width: 200px; padding: 20px 16px;
      background: rgba(20, 20, 40, 0.92);
      border: 2px solid ${colorHex};
      border-radius: 12px;
      cursor: pointer;
      display: flex; flex-direction: column;
      gap: 10px; align-items: center; text-align: center;
      transition: transform 0.15s, box-shadow 0.15s, border-color 0.15s;
      ${isEvolution ? `box-shadow: 0 0 20px ${colorHex}44;` : ''}
    `;

    // Number indicator
    const num = document.createElement('div');
    num.style.cssText = `
      color: rgba(255,255,255,0.35); font-size: 11px;
      position: absolute; margin-top: -14px;
    `;
    num.textContent = `[${index + 1}]`;
    card.style.position = 'relative';
    card.appendChild(num);

    // Tag
    const tag = document.createElement('div');
    tag.style.cssText = `
      color: ${colorHex}; font-size: 10px; font-weight: bold;
      letter-spacing: 1px; text-transform: uppercase;
      padding: 3px 8px; border-radius: 4px;
      background: ${colorHex}22;
    `;
    tag.textContent = option.tagText;
    card.appendChild(tag);

    // Icon placeholder (colored circle)
    const icon = document.createElement('div');
    const iconSize = isEvolution ? 56 : 44;
    icon.style.cssText = `
      width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%;
      background: ${colorHex}44; border: 2px solid ${colorHex};
      display: flex; align-items: center; justify-content: center;
      font-size: ${isEvolution ? 24 : 18}px;
    `;
    icon.textContent = this._getIconEmoji(option);
    card.appendChild(icon);

    // Name
    const name = document.createElement('div');
    name.style.cssText = `
      color: #ffffff; font-size: 16px; font-weight: bold;
    `;
    name.textContent = option.name;
    card.appendChild(name);

    // Tier pips
    if (option.toTier) {
      const pips = document.createElement('div');
      pips.style.cssText = `display: flex; gap: 4px; justify-content: center;`;
      for (let t = 1; t <= 4; t++) {
        const pip = document.createElement('div');
        pip.style.cssText = `
          width: 8px; height: 8px; border-radius: 50%;
          background: ${t <= (option.toTier ?? option.tier) ? colorHex : 'rgba(255,255,255,0.15)'};
          ${t === option.toTier ? 'box-shadow: 0 0 6px ' + colorHex + ';' : ''}
        `;
        pips.appendChild(pip);
      }
      card.appendChild(pips);
    }

    // Description
    const desc = document.createElement('div');
    desc.style.cssText = `
      color: rgba(255,255,255,0.7); font-size: 12px;
      line-height: 1.4; min-height: 36px;
    `;
    desc.textContent = option.description;
    card.appendChild(desc);

    // Generation badge
    const genId = option.type === OptionType.NEW_WEAPON || option.type === OptionType.WEAPON_UPGRADE
      ? WEAPON_GENERATION[option.id]
      : ABILITY_GENERATION[option.id];
    if (genId) {
      const genColor = getGenColor(genId);
      const genIcon = getGenIcon(genId);
      const genBadge = document.createElement('div');
      genBadge.style.cssText = `
        display: inline-flex; align-items: center; gap: 3px;
        background: ${genColor}22; color: ${genColor};
        border: 1px solid ${genColor}44; border-radius: 4px;
        padding: 2px 6px; font-size: 9px; font-weight: bold;
        margin-top: 4px;
      `;
      genBadge.textContent = `${genIcon} ${genId.replace('-', ' ').toUpperCase()}`;
      card.appendChild(genBadge);
    }

    // Evolution pairing indicator — show when player has the paired weapon
    if (option.type === OptionType.NEW_ABILITY || option.type === OptionType.ABILITY_UPGRADE) {
      const pairedWeaponName = EVOLUTION_WEAPON_FOR_ABILITY[option.id];
      if (pairedWeaponName) {
        // Check if player has a weapon with this name
        const hasWeapon = this.equippedWeaponIds.some((wid) =>
          pairedWeaponName.toLowerCase().replace(/ /g, '-') === wid
        );
        if (hasWeapon) {
          const evoBadge = document.createElement('div');
          evoBadge.style.cssText = `
            display: flex; align-items: center; gap: 3px;
            background: rgba(200,180,0,0.15); color: #ffcc00;
            border: 1px solid rgba(200,180,0,0.4); border-radius: 4px;
            padding: 2px 6px; font-size: 8px; font-weight: bold;
            margin-top: 3px;
          `;
          evoBadge.textContent = `★ Evolves ${pairedWeaponName}`;
          card.appendChild(evoBadge);
        }
      }
    }

    // Click handler
    card.addEventListener('click', () => {
      this._selectOption(index);
    });

    // Hover highlight
    card.addEventListener('mouseenter', () => {
      this._selectedIndex = index;
      this._updateSelection();
    });

    return card;
  }

  /** Update which card is visually selected */
  private _updateSelection(): void {
    for (let i = 0; i < this._cards.length; i++) {
      const card = this._cards[i]!;
      if (i === this._selectedIndex) {
        card.style.transform = 'scale(1.06)';
        card.style.boxShadow = `0 0 24px rgba(255,255,255,0.2)`;
        card.style.borderWidth = '3px';
      } else {
        card.style.transform = 'scale(1.0)';
        card.style.boxShadow = 'none';
        card.style.borderWidth = '2px';
      }
    }
  }

  /** Confirm selection of an option */
  private _selectOption(index: number): void {
    if (!this._active || index < 0 || index >= this._options.length) return;
    const option = this._options[index]!;

    if (this._onSelect) {
      this._onSelect(option, index);
    }

    this.hide();
  }

  /** Keyboard navigation */
  /** Update the reroll button text and enabled state */
  private _updateRerollButton(): void {
    if (!this._rerollButton) return;
    this._rerollButton.textContent = `🔄 Reroll (${this._rerollCharges})`;
    if (this._rerollCharges > 0) {
      this._rerollButton.style.color = '#ddd';
      this._rerollButton.style.borderColor = 'rgba(255,255,255,0.4)';
      this._rerollButton.style.cursor = 'pointer';
    } else {
      this._rerollButton.style.color = '#555';
      this._rerollButton.style.borderColor = 'rgba(255,255,255,0.1)';
      this._rerollButton.style.cursor = 'not-allowed';
    }
  }

  private _handleKeyDown(e: KeyboardEvent): void {
    if (!this._active) return;

    switch (e.code) {
      case 'Digit1':
      case 'Numpad1':
        this._selectOption(0);
        break;
      case 'Digit2':
      case 'Numpad2':
        this._selectOption(1);
        break;
      case 'Digit3':
      case 'Numpad3':
        this._selectOption(2);
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this._selectedIndex = Math.max(0, this._selectedIndex - 1);
        this._updateSelection();
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this._selectedIndex = Math.min(this._options.length - 1, this._selectedIndex + 1);
        this._updateSelection();
        e.preventDefault();
        break;
      case 'KeyR':
        if (this._rerollCharges > 0 && this._onReroll) {
          this._rerollCharges--;
          this._updateRerollButton();
          this._onReroll();
        }
        e.preventDefault();
        break;
      case 'Enter':
      case 'Space':
        this._selectOption(this._selectedIndex);
        e.preventDefault();
        break;
    }
  }

  /** Get a placeholder emoji icon for an option */
  private _getIconEmoji(option: IChoiceOption): string {
    switch (option.type) {
      case OptionType.NEW_WEAPON:
      case OptionType.WEAPON_UPGRADE:
        if (option.id.includes('record-player')) return '🎵';
        if (option.id.includes('rotary-phone')) return '☎️';
        if (option.id.includes('pocket-watch')) return '⚔';
        if (option.id.includes('golf-club')) return '🛡';
        if (option.id.includes('floppy-disk')) return '💿';
        if (option.id.includes('house-key')) return '🔑';
        if (option.id.includes('modem')) return '📞';
        if (option.id.includes('fidget')) return '🌀';
        if (option.id.includes('tv-dinner')) return '📺';
        if (option.id.includes('lawn-sprinkler')) return '💦';
        if (option.id.includes('cassette')) return '📼';
        if (option.id.includes('beeper')) return '📟';
        if (option.id.includes('ikea')) return '📄';
        if (option.id.includes('selfie')) return '🤳';
        if (option.id.includes('energy-drink')) return '🥤';
        if (option.id.includes('ring-light')) return '💡';
        return '⚔';
      case OptionType.NEW_ABILITY:
      case OptionType.ABILITY_UPGRADE:
        // Boomer
        if (option.id.includes('lawn-maintenance')) return '🌿';
        if (option.id.includes('side-hustle')) return '💨';
        if (option.id.includes('grill')) return '🔥';
        if (option.id.includes('mixtape-mastery')) return '📼';
        if (option.id.includes('social')) return '❤️';
        if (option.id.includes('bootstrap')) return '👢';
        if (option.id.includes('woodstock')) return '☮️';
        if (option.id.includes('bbq') || option.id.includes('neighborhood')) return '🍖';
        // Gen X
        if (option.id.includes('latchkey')) return '🔑';
        if (option.id.includes('mixtape-side')) return '🎵';
        if (option.id.includes('on-call')) return '📟';
        if (option.id.includes('reality')) return '😤';
        if (option.id.includes('flannel')) return '🧥';
        if (option.id.includes('stranger')) return '🚷';
        if (option.id.includes('slacker')) return '😌';
        if (option.id.includes('whatever')) return '🤷';
        // Millennial
        if (option.id.includes('ok-boomer')) return '💬';
        if (option.id.includes('avocado')) return '🥑';
        if (option.id.includes('hustle-culture')) return '⚡';
        if (option.id.includes('quiet')) return '🖥️';
        if (option.id.includes('student')) return '🎓';
        if (option.id.includes('participation')) return '🏅';
        if (option.id.includes('side-income')) return '💰';
        if (option.id.includes('fomo')) return '📊';
        // Gen Z
        if (option.id.includes('doomscroll')) return '📱';
        if (option.id.includes('tiktok')) return '💃';
        if (option.id.includes('sprinkler')) return '💦';
        if (option.id.includes('energy-rush')) return '🥤';
        if (option.id.includes('ring-light-glow')) return '💡';
        if (option.id.includes('cancel')) return '🚫';
        if (option.id.includes('crypto')) return '📈';
        if (option.id.includes('infinite')) return '♾️';
        return '✨';
      case OptionType.EVOLUTION:
        return '⭐';
      case OptionType.CONSUMABLE:
        if (option.id.includes('gold')) return '💰';
        if (option.id.includes('food')) return '🍔';
        return '📦';
      default:
        return '?';
    }
  }
}
