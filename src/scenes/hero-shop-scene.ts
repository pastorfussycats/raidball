/**
 * @file hero-shop-scene.ts
 * RaidBall — Hero Shop Scene.
 *
 * Displays 9 locked purchasable hero classes in a 3-column scrollable grid.
 * These are heroes you DON'T own yet — the 5 starter heroes are not shown.
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { Toast } from '../ui/toast';
import { getGold, spendGold } from '../data/gold';
import { getUnlockedShopHeroes, unlockShopHero } from '../data/hero-progression';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

const BG_COLOR = 0x0a0a0f;
const CARD_BG = 0x1a1a2e;
const CARD_BORDER = 0x2a2a3e;
const CARD_BORDER_HOVER = 0x4a4a6e;
const GOLD = 0xffd700;
const TITLE_BAR_H = 56;
const CARD_W = 155;
const CARD_H = 260;
const CARD_GAP = 10;
const COLS = 3;
const CARD_RADIUS = 8;

const ELEMENT_COLORS: Record<string, number> = {
  FIRE: 0xff4422,
  ICE: 0x44aaff,
  EARTH: 0x88aa44,
  DARK: 0x8844aa,
};

// ---------------------------------------------------------------------------
// Locked hero data
// ---------------------------------------------------------------------------

interface LockedHero {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly element: string;
  readonly type: 'MELEE' | 'RANGED';
  readonly weaponSlots: number;
  readonly armorSlots: number;
  readonly ability: string;
  readonly price: number;
}

const LOCKED_HEROES: readonly LockedHero[] = [
  { id: 'berserker',    name: 'Berserker',    icon: '🔥', element: 'FIRE',  type: 'MELEE',  weaponSlots: 6, armorSlots: 2, ability: 'Rage: +50% dmg below 30% HP',     price: 200 },
  { id: 'assassin',    name: 'Assassin',     icon: '🗡️', element: 'DARK',  type: 'MELEE',  weaponSlots: 3, armorSlots: 5, ability: 'Shadow Strike: 3x crit on kills', price: 350 },
  { id: 'monk',        name: 'Monk',         icon: '🥊', element: 'ICE',   type: 'MELEE',  weaponSlots: 4, armorSlots: 4, ability: 'Evasion: 25% dodge chance',        price: 250 },
  { id: 'druid',       name: 'Druid',        icon: '🌿', element: 'EARTH', type: 'RANGED', weaponSlots: 5, armorSlots: 3, ability: 'Nature regen aura for allies',     price: 150 },
  { id: 'warlock',     name: 'Warlock',      icon: '🔮', element: 'DARK',  type: 'RANGED', weaponSlots: 3, armorSlots: 5, ability: 'Soul Drain: +10% ATK per kill',    price: 500 },
  { id: 'shaman',      name: 'Shaman',       icon: '⚡', element: 'FIRE',  type: 'RANGED', weaponSlots: 4, armorSlots: 4, ability: 'Chain Lightning: bounces 2x',      price: 100 },
  { id: 'knight',      name: 'Knight',       icon: '🏰', element: 'EARTH', type: 'MELEE',  weaponSlots: 2, armorSlots: 6, ability: 'Fortify: -30% incoming damage',    price: 175 },
  { id: 'bard',        name: 'Bard',         icon: '🎵', element: 'ICE',   type: 'RANGED', weaponSlots: 5, armorSlots: 3, ability: 'Inspire: +15% FP for party',       price: 125 },
  { id: 'witch-doctor', name: 'Witch Doctor', icon: '💀', element: 'DARK',  type: 'RANGED', weaponSlots: 4, armorSlots: 4, ability: 'Hex: stunned mobs take 2x dmg',    price: 300 },
];

// ---------------------------------------------------------------------------
// HeroShopScene
// ---------------------------------------------------------------------------

export class HeroShopScene implements IScene {
  readonly name = 'HeroShopScene';
  readonly container: Container;

  private readonly _app: Application;
  private _manager: ISceneManager | undefined;
  private readonly _toast: Toast;

  private _gridContent: Container | undefined;
  private _scrollY: number = 0;
  private _maxScroll: number = 0;
  private _dragActive: boolean = false;
  private _dragLastY: number = 0;
  private _wheelHandler: ((e: WheelEvent) => void) | undefined;

  /** Live reference to the gold display Text node so we can update it after purchase. */
  private _goldLabel: Text | undefined;

  constructor(app: Application) {
    this._app = app;
    this.container = new Container();
    this._toast = new Toast(app.screen.width / 2, 40);
  }

  init(manager: ISceneManager): void {
    this._manager = manager;
    this._build();
  }

  update(dt: number): void {
    this._toast.update(dt);
  }

  destroy(): void {
    // Remove wheel listener
    if (this._wheelHandler !== undefined) {
      this._app.canvas.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = undefined;
    }
    this.container.destroy({ children: true });
  }

  // -------------------------------------------------------------------------
  // Build
  // -------------------------------------------------------------------------

  private _build(): void {
    const { width, height } = this._app.screen;

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(BG_COLOR);
    this.container.addChild(bg);

    // Title bar
    this._buildTitleBar(width);

    // Scrollable grid
    this._buildGrid(width, height);

    // Toast on top
    this.container.addChild(this._toast.container);
  }

  private _buildTitleBar(width: number): void {
    const barBg = new Graphics();
    barBg.rect(0, 0, width, TITLE_BAR_H).fill(0x0d0d18);
    this.container.addChild(barBg);

    // Title
    const title = new Text({
      text: 'HERO SHOP',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 2,
      }),
    });
    title.anchor.set(0.5, 0);
    title.x = width / 2;
    title.y = 8;
    this.container.addChild(title);

    // Subtitle
    const subtitle = new Text({
      text: 'Unlock new heroes to diversify your raids',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x666688,
      }),
    });
    subtitle.anchor.set(0.5, 0);
    subtitle.x = width / 2;
    subtitle.y = 34;
    this.container.addChild(subtitle);

    // Gold balance label — right-aligned in the title bar
    const goldLabel = new Text({
      text: this._formatGoldLabel(),
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    goldLabel.anchor.set(1, 0.5);
    goldLabel.x = width - 12;
    goldLabel.y = TITLE_BAR_H / 2;
    this.container.addChild(goldLabel);
    this._goldLabel = goldLabel;

    // Back button
    const backW = 70;
    const backH = 28;
    const backBg = new Graphics();
    backBg
      .roundRect(8, 14, backW, backH, 4)
      .fill(0x12121e)
      .stroke({ color: 0x444466, width: 1 });
    backBg.eventMode = 'static';
    backBg.cursor = 'pointer';
    this.container.addChild(backBg);

    const backLabel = new Text({
      text: '← BACK',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0x8888aa,
      }),
    });
    backLabel.anchor.set(0.5, 0.5);
    backLabel.x = 8 + backW / 2;
    backLabel.y = 14 + backH / 2;
    this.container.addChild(backLabel);

    backBg.on('pointertap', () => this._onBack());
    backBg.on('pointerover', () => { backBg.tint = 0xcccccc; });
    backBg.on('pointerout', () => { backBg.tint = 0xffffff; });
  }

  private _buildGrid(width: number, height: number): void {
    const gridTop = TITLE_BAR_H + 8;
    const viewportH = height - gridTop;

    // Create a masked container for scrolling
    const gridMask = new Graphics();
    gridMask.rect(0, gridTop, width, viewportH).fill(0xffffff);
    this.container.addChild(gridMask);

    const gridContent = new Container();
    gridContent.y = gridTop;
    gridContent.mask = gridMask;
    this._gridContent = gridContent;
    this.container.addChild(gridContent);

    // Calculate grid layout
    const totalGridW = COLS * CARD_W + (COLS - 1) * CARD_GAP;
    const startX = (width - totalGridW) / 2;
    const rows = Math.ceil(LOCKED_HEROES.length / COLS);
    const contentH = rows * (CARD_H + CARD_GAP);

    // Build cards
    const unlocked = getUnlockedShopHeroes();
    for (let i = 0; i < LOCKED_HEROES.length; i++) {
      const hero = LOCKED_HEROES[i]!;
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const cx = startX + col * (CARD_W + CARD_GAP);
      const cy = row * (CARD_H + CARD_GAP) + 4;

      this._buildCard(gridContent, cx, cy, hero, unlocked.has(hero.id));
    }

    // Scroll setup
    this._maxScroll = Math.min(0, -(contentH - viewportH + 16));
    if (this._maxScroll < 0) {
      this._wireScrollInput(gridContent, gridTop, viewportH);
    }
  }

  private _buildCard(parent: Container, x: number, y: number, hero: LockedHero, alreadyUnlocked: boolean): void {
    const card = new Container();
    card.x = x;
    card.y = y;

    // Card background
    const cardBg = new Graphics();
    cardBg
      .roundRect(0, 0, CARD_W, CARD_H, CARD_RADIUS)
      .fill(CARD_BG)
      .stroke({ color: CARD_BORDER, width: 1 });
    card.addChild(cardBg);

    // Dark overlay scrim for "locked" feel
    const scrim = new Graphics();
    scrim
      .roundRect(0, 0, CARD_W, CARD_H, CARD_RADIUS)
      .fill({ color: 0x000000, alpha: 0.2 });
    card.addChild(scrim);

    // Lock icon top-right
    const lock = new Text({
      text: '🔒',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 16 }),
    });
    lock.anchor.set(1, 0);
    lock.x = CARD_W - 6;
    lock.y = 4;
    card.addChild(lock);

    // Image frame with emoji centered inside
    const frameW = CARD_W - 20;
    const frameH = 70;
    const frameX = 10;
    const frameY = 8;
    const frame = new Graphics();
    frame
      .roundRect(frameX, frameY, frameW, frameH, 6)
      .fill(0x111122)
      .stroke({ color: 0x333355, width: 1 });
    card.addChild(frame);

    // Hero icon centered in frame
    const icon = new Text({
      text: hero.icon,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 36 }),
    });
    icon.anchor.set(0.5, 0.5);
    icon.x = CARD_W / 2;
    icon.y = frameY + frameH / 2;
    card.addChild(icon);

    // "IMAGE PLACEHOLDER" subtle text in frame
    const placeholder = new Text({
      text: 'CHARACTER ART',
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 7, fill: 0x333344, letterSpacing: 1 }),
    });
    placeholder.anchor.set(0.5, 1);
    placeholder.x = CARD_W / 2;
    placeholder.y = frameY + frameH - 4;
    card.addChild(placeholder);

    // Hero name
    const name = new Text({
      text: hero.name,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 12,
        fontWeight: 'bold',
        fill: 0xddddee,
      }),
    });
    name.anchor.set(0.5, 0);
    name.x = CARD_W / 2;
    name.y = 84;
    card.addChild(name);

    // Type + Element badges
    const elColor = ELEMENT_COLORS[hero.element] ?? 0x888888;
    const badgeY = 102;
    const typeBadge = new Graphics();
    typeBadge.roundRect(0, 0, 55, 16, 4).fill({ color: hero.type === 'MELEE' ? 0xff6644 : 0x4488ff, alpha: 0.8 });
    typeBadge.x = 6;
    typeBadge.y = badgeY;
    card.addChild(typeBadge);

    const typeLabel = new Text({
      text: hero.type,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fontWeight: 'bold', fill: 0xffffff }),
    });
    typeLabel.anchor.set(0.5, 0.5);
    typeLabel.x = 33;
    typeLabel.y = badgeY + 8;
    card.addChild(typeLabel);

    const elBadge = new Graphics();
    elBadge.roundRect(0, 0, 55, 16, 4).fill({ color: elColor, alpha: 0.7 });
    elBadge.x = CARD_W - 61;
    elBadge.y = badgeY;
    card.addChild(elBadge);

    const elLabel = new Text({
      text: hero.element,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fontWeight: 'bold', fill: 0xffffff }),
    });
    elLabel.anchor.set(0.5, 0.5);
    elLabel.x = CARD_W - 33;
    elLabel.y = badgeY + 8;
    card.addChild(elLabel);

    // Slot counts
    const slots = new Text({
      text: `⚔ ${hero.weaponSlots} Weapons  🛡 ${hero.armorSlots} Armor`,
      style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: 0x8888aa }),
    });
    slots.anchor.set(0.5, 0);
    slots.x = CARD_W / 2;
    slots.y = 124;
    card.addChild(slots);

    // Ability description
    const ability = new Text({
      text: hero.ability,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 9,
        fill: 0x7788aa,
        wordWrap: true,
        wordWrapWidth: CARD_W - 16,
        lineHeight: 12,
      }),
    });
    ability.x = 10;
    ability.y = 140;
    card.addChild(ability);

    // Separator line
    const sep = new Graphics();
    sep.moveTo(10, CARD_H - 60).lineTo(CARD_W - 10, CARD_H - 60);
    sep.stroke({ color: 0x333355, width: 1, alpha: 0.5 });
    card.addChild(sep);

    // Price tag
    const priceTag = new Text({
      text: `🪙 ${hero.price}g`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 18,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    priceTag.anchor.set(0.5, 0);
    priceTag.x = CARD_W / 2;
    priceTag.y = CARD_H - 56;
    card.addChild(priceTag);

    // BUY / SELECT button
    const btnW = CARD_W - 16;
    const btnH = 28;
    const btnBg = new Graphics();
    card.addChild(btnBg);

    const btnLabel = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    btnLabel.anchor.set(0.5, 0.5);
    btnLabel.x = CARD_W / 2;
    btnLabel.y = CARD_H - 34 + btnH / 2;
    card.addChild(btnLabel);

    // Helper: render button state
    const _drawBtn = (state: 'select' | 'buy' | 'locked'): void => {
      btnBg.clear();
      if (state === 'select') {
        btnBg.roundRect(8, CARD_H - 34, btnW, btnH, 5).fill(0x1a2e1a).stroke({ color: 0x44aa44, width: 1.5 });
        btnLabel.text = 'SELECT';
        btnLabel.style.fill = 0x44ee44;
      } else if (state === 'buy') {
        btnBg.roundRect(8, CARD_H - 34, btnW, btnH, 5).fill(0x12121e).stroke({ color: GOLD, width: 1.5 });
        btnLabel.text = `BUY ${hero.price}g`;
        btnLabel.style.fill = GOLD;
      } else {
        // not enough gold
        btnBg.roundRect(8, CARD_H - 34, btnW, btnH, 5).fill(0x12121e).stroke({ color: 0x554422, width: 1.5 });
        btnLabel.text = `BUY ${hero.price}g`;
        btnLabel.style.fill = 0x886644;
      }
    };

    // Initial state
    let _isUnlocked = alreadyUnlocked;
    const _refreshBtn = (): void => {
      if (_isUnlocked) {
        _drawBtn('select');
      } else if (getGold() >= hero.price) {
        _drawBtn('buy');
      } else {
        _drawBtn('locked');
      }
    };
    _refreshBtn();

    btnBg.eventMode = 'static';
    btnBg.cursor = 'pointer';

    btnBg.on('pointertap', () => {
      if (_isUnlocked) {
        this._onBack();
        return;
      }

      if (getGold() >= hero.price) {
        spendGold(hero.price);
        unlockShopHero(hero.id);
        _isUnlocked = true;
        _refreshBtn();
        // Update gold balance in title bar
        if (this._goldLabel !== undefined) {
          this._goldLabel.text = this._formatGoldLabel();
        }
        this._toast.show(`${hero.name} unlocked!`);
      } else {
        const shortfall = hero.price - getGold();
        this._toast.show(`Need ${shortfall}g more gold`);
      }
    });

    btnBg.on('pointerover', () => { btnBg.tint = 0xddddaa; });
    btnBg.on('pointerout', () => { btnBg.tint = 0xffffff; });

    // Card hover (on the background)
    cardBg.eventMode = 'static';
    cardBg.on('pointerover', () => {
      cardBg.clear();
      cardBg.roundRect(0, 0, CARD_W, CARD_H, CARD_RADIUS).fill(CARD_BG).stroke({ color: CARD_BORDER_HOVER, width: 2 });
    });
    cardBg.on('pointerout', () => {
      cardBg.clear();
      cardBg.roundRect(0, 0, CARD_W, CARD_H, CARD_RADIUS).fill(CARD_BG).stroke({ color: CARD_BORDER, width: 1 });
    });

    parent.addChild(card);
  }

  private _wireScrollInput(grid: Container, gridTop: number, viewportH: number): void {
    // Wheel scroll
    const wheelFn = (e: WheelEvent): void => {
      e.preventDefault();
      this._scrollY = Math.max(this._maxScroll, Math.min(0, this._scrollY - e.deltaY));
      grid.y = gridTop + this._scrollY;
    };
    this._app.canvas.addEventListener('wheel', wheelFn, { passive: false });
    this._wheelHandler = wheelFn;

    // Pointer drag scroll
    const hitArea = new Graphics();
    hitArea.rect(0, 0, this._app.screen.width, viewportH).fill({ color: 0x000000, alpha: 0.001 });
    hitArea.y = gridTop;
    hitArea.eventMode = 'static';
    this.container.addChild(hitArea);

    hitArea.on('pointerdown', (e: { global: { y: number } }) => {
      this._dragActive = true;
      this._dragLastY = e.global.y;
    });
    hitArea.on('pointermove', (e: { global: { y: number } }) => {
      if (!this._dragActive) return;
      const dy = e.global.y - this._dragLastY;
      this._dragLastY = e.global.y;
      this._scrollY = Math.max(this._maxScroll, Math.min(0, this._scrollY + dy));
      grid.y = gridTop + this._scrollY;
    });
    const stopDrag = (): void => { this._dragActive = false; };
    hitArea.on('pointerup', stopDrag);
    hitArea.on('pointerupoutside', stopDrag);
  }

  private _formatGoldLabel(): string {
    return `🪙 ${getGold()}g`;
  }

  private _onBack(): void {
    void import('./main-menu-scene').then((mod) => {
      this._manager?.replace(new mod.MainMenuScene(this._app));
    });
  }
}
