/**
 * @file choose-hero-scene.ts
 * RaidBall — Choose Hero Scene.
 *
 * Presents the five selectable heroes as large trading-card style panels.
 * One card is visible at a time, centered on screen. Left / right arrow
 * buttons navigate through the roster. Dot indicators at the bottom show
 * position within the deck.
 *
 * Each hero card (~350x500) shows:
 *   - Large hero emoji icon
 *   - Hero name in bold
 *   - Type badge (MELEE / RANGED) and Element badge (Fire / Ice / Earth / Dark)
 *   - Role label
 *   - Slot summary: "⚔️ 5 Weapons  🛡️ 1 Armor"
 *   - Slot caps detail: "W: 4/4/3/3/3  |  A: 3"
 *   - Passive ability text
 *   - Level and availability status
 *
 * Bottom: "SELECT [Hero Name]" button → LoadoutScene
 * Title bar: raid name right-aligned + BACK link
 *
 * Constructor chain: ChooseRaidScene(app) → ChooseHeroScene(app, raid) → LoadoutScene(app, hero, raid)
 *
 * @example
 * ```ts
 * manager.replace(new ChooseHeroScene(app, selectedRaid));
 * ```
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { HERO_ROSTER } from '../data/hero-roster';
import type { HeroDefinition } from '../data/hero-roster';
import type { RaidDefinition } from '../data/raid-definitions';
import { Toast } from '../ui/toast';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

/** Background fill. */
const BG_COLOR = 0x0a0a0f;

/** Primary gold accent. */
const GOLD = 0xffd700;

/** Dimmer gold for secondary UI. */
const GOLD_DIM = 0xb8960c;

/** Panel background. */
const PANEL_BG = 0x0d0d1a;

/** Panel border (card). */
const PANEL_BORDER = 0x222244;

/** Title bar height. */
const TITLE_BAR_H = 56;

/** Footer height (dots + button). */
const FOOTER_H = 100;

/** Hero card width. */
const CARD_W = 350;

/** Hero card height. */
const CARD_H = 500;

/** Arrow button size (square). */
const ARROW_SIZE = 48;

/** Dot indicator radius. */
const DOT_R = 6;

/** Gap between dot indicators. */
const DOT_GAP = 18;

/** Element display colors. */
const ELEMENT_COLORS: Record<string, number> = {
  FIRE:  0xff4422,
  ICE:   0x44aaff,
  EARTH: 0x88aa44,
  DARK:  0x8844aa,
};

/** Element display emojis. */
const ELEMENT_EMOJIS: Record<string, string> = {
  FIRE:  '\uD83D\uDD25',
  ICE:   '\u2744\uFE0F',
  EARTH: '\uD83E\uDEA8',
  DARK:  '\uD83C\uDF11',
};

// ---------------------------------------------------------------------------
// ChooseHeroScene
// ---------------------------------------------------------------------------

/**
 * Hero-selection screen showing one large hero card at a time.
 *
 * The player navigates cards with left/right arrows and confirms their pick
 * via the "SELECT [Hero Name]" button, which transitions to LoadoutScene.
 */
export class ChooseHeroScene implements IScene {
  readonly name = 'ChooseHeroScene';
  readonly container: Container;

  private readonly _app: Application;
  private _manager: ISceneManager | undefined;

  /** The raid chosen in the previous screen — passed forward. */
  private readonly _raid: RaidDefinition;

  /** Index of the currently displayed hero card (0-based). */
  private _currentIndex: number = 0;

  /** The card container — rebuilt when index changes. */
  private _cardContainer: Container;

  /** Dot indicators — rebuilt when index changes. */
  private _dotsContainer: Container;

  /** SELECT button label text — updated when index changes. */
  private _selectLabel: Text | undefined;

  private readonly _toast: Toast;

  /**
   * @param app  - The PixiJS Application instance.
   * @param raid - The raid confirmed in ChooseRaidScene.
   */
  constructor(app: Application, raid: RaidDefinition) {
    this._app = app;
    this._raid = raid;
    this.container = new Container();
    this._cardContainer = new Container();
    this._dotsContainer = new Container();
    this._toast = new Toast(app.screen.width / 2, TITLE_BAR_H + 8);
  }

  // -------------------------------------------------------------------------
  // IScene lifecycle
  // -------------------------------------------------------------------------

  /** @inheritdoc */
  init(manager: ISceneManager): void {
    this._manager = manager;
    this._build();
  }

  /** @inheritdoc */
  update(deltaSeconds: number): void {
    this._toast.update(deltaSeconds);
  }

  /** @inheritdoc */
  destroy(): void {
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

    // Card area — cards live here, rebuilt on navigation
    this._cardContainer = new Container();
    this.container.addChild(this._cardContainer);

    // Navigation arrows
    this._buildArrows(width, height);

    // Footer: dots + SELECT button
    this._buildFooter(width, height);

    // Render initial card
    this._renderCard(width, height);

    // Toast on top
    this.container.addChild(this._toast.container);
  }

  private _buildTitleBar(width: number): void {
    const bar = new Graphics();
    bar
      .rect(0, 0, width, TITLE_BAR_H)
      .fill({ color: 0x050510, alpha: 1 })
      .stroke({ color: GOLD_DIM, width: 1, alpha: 0.4 });
    this.container.addChild(bar);

    // Title
    const title = new Text({
      text: 'SELECT YOUR HERO',
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 4,
      }),
    });
    title.anchor.set(0.5, 0.5);
    title.x = width / 2;
    title.y = TITLE_BAR_H / 2;
    this.container.addChild(title);

    // Raid name — right-aligned
    const raidLabel = new Text({
      text: this._raid.name.toUpperCase(),
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 13,
        fill: GOLD_DIM,
        letterSpacing: 2,
      }),
    });
    raidLabel.anchor.set(1, 0.5);
    raidLabel.x = width - 20;
    raidLabel.y = TITLE_BAR_H / 2;
    this.container.addChild(raidLabel);

    // BACK button — far left
    const backStyle = new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 14,
      fill: GOLD_DIM,
      letterSpacing: 1,
    });
    const back = new Text({ text: '< BACK', style: backStyle });
    back.anchor.set(0, 0.5);
    back.x = 20;
    back.y = TITLE_BAR_H / 2;
    back.eventMode = 'static';
    back.cursor = 'pointer';
    back.on('pointerover', () => { back.style.fill = GOLD; });
    back.on('pointerout',  () => { back.style.fill = GOLD_DIM; });
    back.on('pointertap',  () => { this._onBack(); });
    this.container.addChild(back);
  }

  private _buildArrows(width: number, height: number): void {
    const arrowY = TITLE_BAR_H + (height - TITLE_BAR_H - FOOTER_H) / 2 - ARROW_SIZE / 2;

    // Left arrow
    const leftArrow = this._makeArrowBtn('\u25C4', 32, arrowY, () => { this._navigate(-1); });
    this.container.addChild(leftArrow);

    // Right arrow
    const rightArrow = this._makeArrowBtn('\u25BA', width - 32 - ARROW_SIZE, arrowY, () => { this._navigate(1); });
    this.container.addChild(rightArrow);
  }

  private _makeArrowBtn(symbol: string, x: number, y: number, onClick: () => void): Container {
    const c = new Container();

    const bg = new Graphics();
    bg
      .roundRect(x, y, ARROW_SIZE, ARROW_SIZE, 8)
      .fill(0x111122)
      .stroke({ color: PANEL_BORDER, width: 1 });
    c.addChild(bg);

    const label = new Text({
      text: symbol,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 20,
        fill: GOLD_DIM,
      }),
    });
    label.anchor.set(0.5, 0.5);
    label.x = x + ARROW_SIZE / 2;
    label.y = y + ARROW_SIZE / 2;
    c.addChild(label);

    bg.eventMode = 'static';
    bg.cursor = 'pointer';
    bg.on('pointerover', () => {
      bg.clear();
      bg.roundRect(x, y, ARROW_SIZE, ARROW_SIZE, 8).fill(0x1a1a2e).stroke({ color: GOLD, width: 1 });
      label.style.fill = GOLD;
    });
    bg.on('pointerout', () => {
      bg.clear();
      bg.roundRect(x, y, ARROW_SIZE, ARROW_SIZE, 8).fill(0x111122).stroke({ color: PANEL_BORDER, width: 1 });
      label.style.fill = GOLD_DIM;
    });
    bg.on('pointertap', onClick);

    return c;
  }

  private _buildFooter(width: number, height: number): void {
    const footerY = height - FOOTER_H;

    const footerBg = new Graphics();
    footerBg
      .rect(0, footerY, width, FOOTER_H)
      .fill({ color: 0x050510, alpha: 0.97 })
      .stroke({ color: GOLD_DIM, width: 1, alpha: 0.3 });
    this.container.addChild(footerBg);

    // Dots container — positioned in upper half of footer
    this._dotsContainer = new Container();
    this.container.addChild(this._dotsContainer);
    this._renderDots(width, footerY + 14);

    // SELECT button
    const btnW = 280;
    const btnH = 48;
    const btnX = (width - btnW) / 2;
    const btnY = footerY + 48;

    const btnBg = new Graphics();
    btnBg
      .roundRect(btnX, btnY, btnW, btnH, 8)
      .fill(0x1a1a2e)
      .stroke({ color: GOLD, width: 2 });
    btnBg.eventMode = 'static';
    btnBg.cursor = 'pointer';
    btnBg.on('pointerover', () => {
      btnBg.clear();
      btnBg.roundRect(btnX, btnY, btnW, btnH, 8).fill(0x252540).stroke({ color: GOLD, width: 2 });
    });
    btnBg.on('pointerout', () => {
      btnBg.clear();
      btnBg.roundRect(btnX, btnY, btnW, btnH, 8).fill(0x1a1a2e).stroke({ color: GOLD, width: 2 });
    });
    btnBg.on('pointertap', () => { this._onSelectHero(); });
    this.container.addChild(btnBg);

    const hero = HERO_ROSTER[this._currentIndex];
    const heroName = hero !== undefined ? hero.name.toUpperCase() : '';

    const selectLabel = new Text({
      text: `SELECT ${heroName}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 16,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 2,
      }),
    });
    selectLabel.anchor.set(0.5, 0.5);
    selectLabel.x = btnX + btnW / 2;
    selectLabel.y = btnY + btnH / 2;
    selectLabel.eventMode = 'none';
    this.container.addChild(selectLabel);
    this._selectLabel = selectLabel;
  }

  // -------------------------------------------------------------------------
  // Card rendering
  // -------------------------------------------------------------------------

  private _renderCard(width: number, height: number): void {
    this._cardContainer.removeChildren();

    const hero = HERO_ROSTER[this._currentIndex];
    if (hero === undefined) return;

    const usableH = height - TITLE_BAR_H - FOOTER_H;
    const cardX = (width - CARD_W) / 2;
    const cardY = TITLE_BAR_H + (usableH - CARD_H) / 2;

    this._buildCard(hero, cardX, cardY);
  }

  private _buildCard(hero: HeroDefinition, x: number, y: number): void {
    // Card outer border + background
    const cardBg = new Graphics();
    cardBg
      .roundRect(x, y, CARD_W, CARD_H, 12)
      .fill(PANEL_BG)
      .stroke({ color: hero.color, width: 2 });
    this._cardContainer.addChild(cardBg);

    // Top colored band
    const topBand = new Graphics();
    topBand
      .roundRect(x + 2, y + 2, CARD_W - 4, 10, 6)
      .fill({ color: hero.color, alpha: 0.6 });
    this._cardContainer.addChild(topBand);

    let lineY = y + 24;
    const innerX = x + 24;
    const innerW = CARD_W - 48;

    // Hero icon — large emoji, centered
    const iconText = new Text({
      text: this._heroEmoji(hero),
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 72,
      }),
    });
    iconText.anchor.set(0.5, 0);
    iconText.x = x + CARD_W / 2;
    iconText.y = lineY;
    this._cardContainer.addChild(iconText);
    lineY += 92;

    // Hero name — bold, centered
    const nameText = new Text({
      text: hero.name.toUpperCase(),
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 24,
        fontWeight: 'bold',
        fill: 0xffffff,
        letterSpacing: 3,
      }),
    });
    nameText.anchor.set(0.5, 0);
    nameText.x = x + CARD_W / 2;
    nameText.y = lineY;
    this._cardContainer.addChild(nameText);
    lineY += 34;

    // Type badge + Element badge — side by side, centered
    const typeColor = hero.type === 'MELEE' ? 0xff8844 : 0x44aaff;
    const elemColor = ELEMENT_COLORS[hero.element] ?? 0x888888;
    const elemEmoji = ELEMENT_EMOJIS[hero.element] ?? '';

    this._buildBadgePair(
      x + CARD_W / 2,
      lineY,
      hero.type,
      typeColor,
      `${elemEmoji} ${hero.element}`,
      elemColor,
    );
    lineY += 32;

    // Role text
    const roleText = new Text({
      text: hero.role,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 12,
        fill: 0x8888aa,
        letterSpacing: 1,
      }),
    });
    roleText.anchor.set(0.5, 0);
    roleText.x = x + CARD_W / 2;
    roleText.y = lineY;
    this._cardContainer.addChild(roleText);
    lineY += 26;

    // Divider
    const divider = new Graphics();
    divider
      .moveTo(innerX, lineY)
      .lineTo(x + CARD_W - 24, lineY)
      .stroke({ color: PANEL_BORDER, width: 1 });
    this._cardContainer.addChild(divider);
    lineY += 14;

    // Slot summary — prominent
    const wCount = hero.slotConfig.weapon.length;
    const aCount = hero.slotConfig.quest.length;
    const slotSummaryText = new Text({
      text: `\u2694\uFE0F  ${wCount} Weapons    \uD83D\uDEE1\uFE0F  ${aCount} Armor`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 15,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 1,
      }),
    });
    slotSummaryText.anchor.set(0.5, 0);
    slotSummaryText.x = x + CARD_W / 2;
    slotSummaryText.y = lineY;
    this._cardContainer.addChild(slotSummaryText);
    lineY += 26;

    // Slot caps detail
    const wCaps = hero.slotConfig.weapon.join('/');
    const aCaps = hero.slotConfig.quest.join('/');
    const capsText = new Text({
      text: `W: ${wCaps}    |    A: ${aCaps}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x555577,
        letterSpacing: 1,
      }),
    });
    capsText.anchor.set(0.5, 0);
    capsText.x = x + CARD_W / 2;
    capsText.y = lineY;
    this._cardContainer.addChild(capsText);
    lineY += 26;

    // Divider
    const divider2 = new Graphics();
    divider2
      .moveTo(innerX, lineY)
      .lineTo(x + CARD_W - 24, lineY)
      .stroke({ color: PANEL_BORDER, width: 1 });
    this._cardContainer.addChild(divider2);
    lineY += 14;

    // Passive ability
    const passiveLabel = new Text({
      text: 'PASSIVE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 9,
        fontWeight: 'bold',
        fill: GOLD_DIM,
        letterSpacing: 2,
      }),
    });
    passiveLabel.anchor.set(0, 0);
    passiveLabel.x = innerX;
    passiveLabel.y = lineY;
    this._cardContainer.addChild(passiveLabel);
    lineY += 16;

    const passiveText = new Text({
      text: hero.passive,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0xaaaacc,
        wordWrap: true,
        wordWrapWidth: innerW,
      }),
    });
    passiveText.anchor.set(0, 0);
    passiveText.x = innerX;
    passiveText.y = lineY;
    this._cardContainer.addChild(passiveText);
    lineY += passiveText.height + 14;

    // Footer row: level + availability status
    const levelText = new Text({
      text: 'Lv. 1',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x666688,
        letterSpacing: 1,
      }),
    });
    levelText.anchor.set(0, 0);
    levelText.x = innerX;
    levelText.y = lineY;
    this._cardContainer.addChild(levelText);

    const statusText = new Text({
      text: 'AVAILABLE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0x44ff88,
        letterSpacing: 2,
      }),
    });
    statusText.anchor.set(1, 0);
    statusText.x = x + CARD_W - 24;
    statusText.y = lineY;
    this._cardContainer.addChild(statusText);
  }

  /**
   * Renders a pair of colored badge pills centered around `cx`.
   *
   * @param cx         - Center x position.
   * @param y          - Top y position.
   * @param leftLabel  - Text for the left badge.
   * @param leftColor  - Fill color for the left badge.
   * @param rightLabel - Text for the right badge.
   * @param rightColor - Fill color for the right badge.
   */
  private _buildBadgePair(
    cx: number,
    y: number,
    leftLabel: string,
    leftColor: number,
    rightLabel: string,
    rightColor: number,
  ): void {
    const badgeH = 22;
    const padding = 14;
    const gap = 10;

    const leftMeasure = new Text({
      text: leftLabel,
      style: new TextStyle({ fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 11, fontWeight: 'bold', fill: leftColor }),
    });
    const rightMeasure = new Text({
      text: rightLabel,
      style: new TextStyle({ fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 11, fontWeight: 'bold', fill: rightColor }),
    });

    const leftW = leftMeasure.width + padding * 2;
    const rightW = rightMeasure.width + padding * 2;
    const totalW = leftW + gap + rightW;
    const startX = cx - totalW / 2;

    // Left badge
    const leftBg = new Graphics();
    leftBg
      .roundRect(startX, y, leftW, badgeH, 4)
      .fill({ color: leftColor, alpha: 0.15 })
      .stroke({ color: leftColor, width: 1 });
    this._cardContainer.addChild(leftBg);

    leftMeasure.anchor.set(0.5, 0.5);
    leftMeasure.x = startX + leftW / 2;
    leftMeasure.y = y + badgeH / 2;
    this._cardContainer.addChild(leftMeasure);

    // Right badge
    const rightBg = new Graphics();
    rightBg
      .roundRect(startX + leftW + gap, y, rightW, badgeH, 4)
      .fill({ color: rightColor, alpha: 0.15 })
      .stroke({ color: rightColor, width: 1 });
    this._cardContainer.addChild(rightBg);

    rightMeasure.anchor.set(0.5, 0.5);
    rightMeasure.x = startX + leftW + gap + rightW / 2;
    rightMeasure.y = y + badgeH / 2;
    this._cardContainer.addChild(rightMeasure);
  }

  // -------------------------------------------------------------------------
  // Dot indicators
  // -------------------------------------------------------------------------

  private _renderDots(width: number, y: number): void {
    this._dotsContainer.removeChildren();

    const total = HERO_ROSTER.length;
    const totalW = total * DOT_R * 2 + (total - 1) * (DOT_GAP - DOT_R * 2);
    const startX = width / 2 - totalW / 2;

    for (let i = 0; i < total; i++) {
      const dotX = startX + i * DOT_GAP;
      const isActive = i === this._currentIndex;

      const dot = new Graphics();
      dot
        .circle(dotX + DOT_R, y + DOT_R, DOT_R)
        .fill(isActive ? GOLD : 0x333355);
      this._dotsContainer.addChild(dot);
    }
  }

  // -------------------------------------------------------------------------
  // Navigation
  // -------------------------------------------------------------------------

  private _navigate(direction: -1 | 1): void {
    const newIndex = this._currentIndex + direction;
    if (newIndex < 0 || newIndex >= HERO_ROSTER.length) return;
    this._currentIndex = newIndex;

    const { width, height } = this._app.screen;
    this._renderCard(width, height);
    this._renderDots(width, height - FOOTER_H + 14);

    // Update SELECT button label
    const hero = HERO_ROSTER[this._currentIndex];
    if (this._selectLabel !== undefined && hero !== undefined) {
      this._selectLabel.text = `SELECT ${hero.name.toUpperCase()}`;
    }
  }

  // -------------------------------------------------------------------------
  // Hero emoji helper
  // -------------------------------------------------------------------------

  /**
   * Returns a display emoji that represents the hero's archetype.
   *
   * @param hero - The hero definition to get an emoji for.
   * @returns An emoji string appropriate to the hero's element and type.
   */
  private _heroEmoji(hero: HeroDefinition): string {
    const map: Record<string, string> = {
      warlord:     '\uD83D\uDDE1\uFE0F',  // ⚔️
      paladin:     '\uD83D\uDEE1\uFE0F',  // 🛡️
      duelist:     '\uD83D\uDD2B',         // 🔫 (modern ranged twist)
      cleric:      '\u2695\uFE0F',          // ⚕️
      necromancer: '\uD480',               // fallback skull
    };
    return map[hero.id] ?? '\uD83C\uDFC8'; // 🏈 fallback
  }

  // -------------------------------------------------------------------------
  // Interaction
  // -------------------------------------------------------------------------

  private _onSelectHero(): void {
    const hero = HERO_ROSTER[this._currentIndex];
    if (hero === undefined || this._manager === undefined) return;

    const selectedHero = hero;
    const raid = this._raid;

    import('./loadout-scene').then(({ LoadoutScene }) => {
      if (this._manager === undefined) return;
      this._manager.replace(new LoadoutScene(this._app, selectedHero, raid));
    }).catch(() => {
      // No-op on import failure
    });
  }

  private _onBack(): void {
    if (this._manager === undefined) return;
    import('./choose-raid-scene').then(({ ChooseRaidScene }) => {
      if (this._manager === undefined) return;
      this._manager.replace(new ChooseRaidScene(this._app));
    }).catch(() => {
      // No-op on import failure
    });
  }
}
