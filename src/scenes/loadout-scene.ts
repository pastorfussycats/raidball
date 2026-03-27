/**
 * @file loadout-scene.ts
 * RaidBall — Loadout Screen (Shopping Layout).
 *
 * The hero is ALREADY CHOSEN (passed from ChooseHeroScene). This screen is a
 * two-zone shopping experience:
 *
 *   TOP ZONE (~70%, ~500px): Shopping area
 *     - Tab bar: PLAYERS | PROP BETS
 *     - PLAYERS tab: position filter row + scrollable player list
 *     - PROP BETS tab: scrollable quest list
 *     Each row shows a position badge, name, COST (big gold), and [+ ADD].
 *
 *   BOTTOM ZONE (~30%, ~220px): Your loadout carousel
 *     - Header: hero name, RAID POINTS remaining (big gold), START RAID button
 *     - Slot cubes: weapon slots then armor slots, each showing fill state
 *     - Clicking a filled cube removes the assignment (refunds points)
 *
 *   TOP BAR (~50px):
 *     - "LOADOUT" title left
 *     - BACK button far left
 *
 * Scrolling: mask + mouse-wheel delta on the list container Y position.
 *
 * Implements:
 *   - design/gdd/raidball-hero-system.md §3 (Loadout Screen)
 *   - design/gdd/raidball-hero-system.md §3.2 (Slot Configuration System)
 *
 * Constructor chain:
 *   ChooseHeroScene(app, raid) → LoadoutScene(app, hero, raid) → RaidArenaScene(app, loadout)
 *
 * @example
 * ```ts
 * manager.replace(new LoadoutScene(app, hero, raid));
 * ```
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { RaidArenaScene } from './raid-arena-scene';
import { HERO_ROSTER } from '../data/hero-roster';
import type { HeroDefinition, LoadoutData, SlotAssignment } from '../data/hero-roster';
import { NFL_PLAYERS } from '../data/nfl-players';
import { NFL_WEEK2_PLAYERS } from '../data/nfl-week2-players';
import { NFL_WEEK3_PLAYERS } from '../data/nfl-week3-players';
import { NFL_WEEK4_PLAYERS } from '../data/nfl-week4-players';
import type { NflPlayer } from '../data/nfl-players';
import type { PropBet } from '../data/prop-bet';
import { NFL_WEEK1_PROP_BETS } from '../data/nfl-week1-prop-bets';
import { NFL_WEEK2_PROP_BETS } from '../data/nfl-week2-prop-bets';
import { NFL_WEEK3_PROP_BETS } from '../data/nfl-week3-prop-bets';
import { NFL_WEEK4_PROP_BETS } from '../data/nfl-week4-prop-bets';
import type { RaidDefinition } from '../data/raid-definitions';

/** Get the player roster for the given week number. */
function getPlayersForWeek(week: number): readonly NflPlayer[] {
  switch (week) {
    case 2: return NFL_WEEK2_PLAYERS;
    case 3: return NFL_WEEK3_PLAYERS;
    case 4: return NFL_WEEK4_PLAYERS;
    default: return NFL_PLAYERS;
  }
}

/** Get the prop bet pool for the given week number. */
function getPropsForWeek(week: number): readonly PropBet[] {
  switch (week) {
    case 2: return NFL_WEEK2_PROP_BETS;
    case 3: return NFL_WEEK3_PROP_BETS;
    case 4: return NFL_WEEK4_PROP_BETS;
    default: return NFL_WEEK1_PROP_BETS;
  }
}

// ---------------------------------------------------------------------------
// Layout constants (1280x720 target)
// ---------------------------------------------------------------------------

/** Total raid budget. */
const BUDGET_CAP = 20;

/** Dark background fill. */
const BG_COLOR = 0x0a0a0f;

/** Primary gold accent — used for cost numbers. */
const GOLD = 0xffd700;

/** Dimmer gold for borders and secondary text. */
const GOLD_DIM = 0xb8960c;

/** Panel background. */
const PANEL_BG = 0x0d0d1a;

/** Panel border. */
const PANEL_BORDER = 0x222244;

/** Top bar height in px. */
const TOP_BAR_H = 50;

/** Shopping zone height (top zone, below the top bar). */
const SHOP_ZONE_H = 470;

/** Bottom carousel panel height. */
const CAROUSEL_H = 200;

/** Shopping list row height. */
const SHOP_ROW_H = 44;

/** Gap between shopping rows. */
const SHOP_ROW_GAP = 4;

/** Tab bar height. */
const TAB_H = 36;

/** Filter button row height. */
const FILTER_H = 30;

/** Slot cube width. */
const CUBE_W = 110;

/** Slot cube height. */
const CUBE_H = 76;

/** Gap between slot cubes. */
const CUBE_GAP = 8;

/** Color when remaining budget is positive. */
const BUDGET_POSITIVE = 0x44ff88;

/** Color when remaining budget is zero (exactly spent). */
const BUDGET_ZERO = GOLD;

/** Position badge color map. */
const POSITION_COLORS: Record<string, number> = {
  QB: 0x4488ff,
  RB: 0x44cc44,
  WR: 0xff8844,
  TE: 0xaa44ff,
  K:  0x888888,
  DE: 0xcc4444,
  LB: 0xcc8844,
  DB: 0x44cccc,
};

/** Fallback badge color for unlisted positions. */
const POSITION_COLOR_DEFAULT = 0x888888;

/** Quest difficulty badge colors. */
const DIFFICULTY_COLORS: Record<string, number> = {
  EASY:   0x44ff88,
  MEDIUM: 0xffaa44,
  HARD:   0xff4444,
};

/** Position filter options. */
const POSITION_FILTERS = ['ALL', 'QB', 'RB', 'WR', 'TE', 'K'] as const;
type PositionFilter = (typeof POSITION_FILTERS)[number];

/** Shopping tabs. */
type ShopTab = 'PLAYERS' | 'PROP BETS';

// ---------------------------------------------------------------------------
// Helper: position badge color lookup
// ---------------------------------------------------------------------------

function positionColor(pos: string): number {
  return POSITION_COLORS[pos] ?? POSITION_COLOR_DEFAULT;
}

// ---------------------------------------------------------------------------
// LoadoutScene
// ---------------------------------------------------------------------------

/**
 * Loadout screen: two-zone shopping layout.
 *
 * Top zone is a browsable store (NFL players + prop bets). Bottom zone is the
 * player's cart — slot cubes showing who is equipped and how much they cost.
 */
export class LoadoutScene implements IScene {
  readonly name = 'LoadoutScene';
  readonly container: Container;

  private readonly _app: Application;
  private _manager: ISceneManager | undefined;

  /** The pre-chosen hero — all slot configuration comes from this. */
  private readonly _hero: HeroDefinition;

  /** Weapon slot fills (parallel to hero.slotConfig.weapon). */
  private _weaponFills: Array<NflPlayer | null>;

  /** Quest/armor slot fills (parallel to hero.slotConfig.quest). */
  private _questFills: Array<PropBet | null>;

  /** Currently active shopping tab. */
  private _activeTab: ShopTab = 'PLAYERS';

  /** Currently active position filter. */
  private _positionFilter: PositionFilter = 'ALL';

  // ---- Rebuilt on any state change ----

  /** Container for the scrollable shopping list rows. */
  private _listContainer: Container;

  /** Current scroll Y offset (negative = scrolled down). */
  private _scrollY = 0;

  /** Total height of the list content (set during rebuild). */
  private _listContentH = 0;

  /** Height of the visible scroll window. */
  private _scrollWindowH = 0;

  /** The carousel slot cube containers — rebuilt when fills change. */
  private _carouselSlots: Container;

  /** Budget display text in the carousel header. */
  private _budgetText: Text | undefined;

  /** START RAID button graphic. */
  private _startBtn: Graphics | undefined;

  /** START RAID button label. */
  private _startBtnLabel: Text | undefined;

  /** Wheel handler stored for cleanup. */
  private _wheelHandler: ((e: WheelEvent) => void) | undefined;

  /** NFL week number for week-specific player/prop data. */
  private readonly _week: number;

  /**
   * @param app  - PixiJS Application instance.
   * @param hero - Hero chosen in ChooseHeroScene. Defaults to HERO_ROSTER[0].
   * @param raid - The selected raid (carries week number for data loading).
   */
  constructor(app: Application, hero?: HeroDefinition, raid?: RaidDefinition) {
    this._app = app;
    this._hero = hero ?? (HERO_ROSTER[0] as HeroDefinition);
    this._week = raid?.week ?? 1;
    this.container = new Container();
    this._listContainer = new Container();
    this._carouselSlots = new Container();
    this._weaponFills = this._hero.slotConfig.weapon.map(() => null);
    this._questFills = this._hero.slotConfig.quest.map(() => null);
  }

  // -------------------------------------------------------------------------
  // IScene lifecycle
  // -------------------------------------------------------------------------

  /** @inheritdoc */
  init(manager: ISceneManager): void {
    this._manager = manager;
    this._build();
    this._attachWheelListener();
  }

  /** @inheritdoc */
  update(_deltaSeconds: number): void {
    // Static screen — no per-frame work needed.
  }

  /** @inheritdoc */
  destroy(): void {
    if (this._wheelHandler !== undefined) {
      this._app.canvas.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = undefined;
    }
    this.container.destroy({ children: true });
  }

  // -------------------------------------------------------------------------
  // Budget helpers
  // -------------------------------------------------------------------------

  /** Sum of points spent across all filled slots. */
  private _totalSpent(): number {
    let total = 0;
    for (const p of this._weaponFills) {
      if (p !== null) total += p.cost;
    }
    for (const q of this._questFills) {
      if (q !== null) total += q.rpReward > 0 ? Math.ceil(q.rpReward / 10) : 1;
    }
    return total;
  }

  /** Points remaining from the 20-point budget. */
  private _remaining(): number {
    return BUDGET_CAP - this._totalSpent();
  }

  /** True when at least one weapon slot is filled. */
  private _isValid(): boolean {
    return this._weaponFills.some((p) => p !== null);
  }

  /**
   * Quest cost approximation: rpReward / 10, clamped to [1, 5].
   * Quests don't have an explicit cost field — we derive a display cost from
   * the reward to give the player a meaningful budget signal.
   */
  private _questCost(q: PropBet): number {
    return q.cost;
  }

  // -------------------------------------------------------------------------
  // Slot mutation
  // -------------------------------------------------------------------------

  /**
   * Attempt to add `player` to the first available weapon slot.
   * No-op if:
   *   - player is already equipped
   *   - remaining budget < player.cost
   *   - no empty slot has a cap >= player.cost (player doesn't fit any open slot)
   */
  private _addPlayer(player: NflPlayer): void {
    if (this._remaining() < player.cost) return;
    // Check not already in a slot
    if (this._weaponFills.some((p) => p !== null && p.id === player.id)) return;
    // Find the first empty slot whose cap can hold this player
    const idx = this._weaponFills.findIndex(
      (p, i) => p === null && (this._hero.slotConfig.weapon[i] ?? 0) >= player.cost,
    );
    if (idx === -1) return;
    this._weaponFills[idx] = player;
    this._refresh();
  }

  /** Remove the player from weapon slot at `idx`. */
  private _removeWeapon(idx: number): void {
    this._weaponFills[idx] = null;
    this._refresh();
  }

  /**
   * Attempt to add `quest` to the first available quest slot.
   * No-op if all quest slots are filled or we can't afford it.
   */
  private _addQuest(quest: PropBet): void {
    const cost = this._questCost(quest);
    if (this._remaining() < cost) return;
    if (this._questFills.some((q) => q !== null && q.id === quest.id)) return;
    const idx = this._questFills.findIndex((q) => q === null);
    if (idx === -1) return;
    this._questFills[idx] = quest;
    this._refresh();
  }

  /** Remove the quest from armor slot at `idx`. */
  private _removeQuest(idx: number): void {
    this._questFills[idx] = null;
    this._refresh();
  }

  // -------------------------------------------------------------------------
  // Full build (first time)
  // -------------------------------------------------------------------------

  private _build(): void {
    const { width, height } = this._app.screen;

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(BG_COLOR);
    this.container.addChild(bg);

    // Top bar
    this._buildTopBar(width);

    // Shopping zone frame
    this._buildShopZoneFrame(width);

    // Carousel panel frame
    this._buildCarouselFrame(width, height);

    // Dynamic content layers — added last so they render on top of frames
    this._listContainer = new Container();
    this.container.addChild(this._listContainer);

    this._carouselSlots = new Container();
    this.container.addChild(this._carouselSlots);

    // Initial renders
    this._refresh();
  }

  // -------------------------------------------------------------------------
  // Top bar
  // -------------------------------------------------------------------------

  private _buildTopBar(width: number): void {
    const bar = new Graphics();
    bar.rect(0, 0, width, TOP_BAR_H).fill({ color: 0x050510 });
    bar.moveTo(0, TOP_BAR_H).lineTo(width, TOP_BAR_H).stroke({ color: GOLD_DIM, width: 1, alpha: 0.5 });
    this.container.addChild(bar);

    // BACK button
    const backBg = new Graphics();
    backBg.roundRect(8, 10, 70, 30, 4).fill({ color: 0x1a1a2e }).stroke({ color: GOLD_DIM, width: 1 });
    backBg.eventMode = 'static';
    backBg.cursor = 'pointer';
    backBg.on('pointertap', () => { this._onBack(); });
    this.container.addChild(backBg);

    const backLabel = new Text({
      text: '< BACK',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 13,
        fill: GOLD_DIM,
        fontWeight: 'bold',
      }),
    });
    backLabel.x = 18;
    backLabel.y = 16;
    backLabel.eventMode = 'none';
    this.container.addChild(backLabel);

    // "LOADOUT" title
    const title = new Text({
      text: 'LOADOUT',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 20,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 3,
      }),
    });
    title.x = Math.round(width / 2 - title.width / 2);
    title.y = Math.round(TOP_BAR_H / 2 - title.height / 2);
    this.container.addChild(title);
  }

  // -------------------------------------------------------------------------
  // Shopping zone frame (tabs + filter row — static chrome only)
  // -------------------------------------------------------------------------

  private _buildShopZoneFrame(width: number): void {
    const zoneY = TOP_BAR_H;

    // Zone background
    const bg = new Graphics();
    bg.rect(0, zoneY, width, SHOP_ZONE_H).fill({ color: PANEL_BG });
    this.container.addChild(bg);

    // Tab bar background
    const tabBg = new Graphics();
    tabBg.rect(0, zoneY, width, TAB_H).fill({ color: 0x080812 });
    tabBg.moveTo(0, zoneY + TAB_H).lineTo(width, zoneY + TAB_H).stroke({ color: PANEL_BORDER, width: 1 });
    this.container.addChild(tabBg);

    // Tabs — rebuilt dynamically via _refreshTabs()
    this._buildTabs(width, zoneY);
  }

  /** Build the PLAYERS / PROP BETS tab buttons (rebuilt on tab switch). */
  private _buildTabs(width: number, zoneY: number): void {
    // Remove existing tab buttons if any
    // Tabs are re-drawn by _refreshShopZone, so they live in _listContainer.
    // We draw static-looking tabs here and let _refreshShopZone override state.
    const tabs: ShopTab[] = ['PLAYERS', 'PROP BETS'];
    const tabW = 160;
    const tabPad = 4;
    let tx = 12;

    for (const tab of tabs) {
      const isActive = tab === this._activeTab;
      const tabBg = new Graphics();
      tabBg.roundRect(tx, zoneY + tabPad, tabW, TAB_H - tabPad * 2, 4);
      tabBg.fill({ color: isActive ? 0x1e1e3a : 0x0a0a18 });
      if (isActive) {
        tabBg.stroke({ color: GOLD_DIM, width: 1 });
      }
      tabBg.eventMode = 'static';
      tabBg.cursor = 'pointer';
      const captured = tab;
      tabBg.on('pointertap', () => { this._onTabSwitch(captured); });
      this.container.addChild(tabBg);

      const label = new Text({
        text: tab,
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 13,
          fontWeight: 'bold',
          fill: isActive ? GOLD : 0x888888,
          letterSpacing: 1,
        }),
      });
      label.x = tx + Math.round(tabW / 2 - label.width / 2);
      label.y = zoneY + Math.round(TAB_H / 2 - label.height / 2);
      label.eventMode = 'none';
      this.container.addChild(label);

      tx += tabW + 8;
    }
  }

  // -------------------------------------------------------------------------
  // Carousel panel frame (static chrome only)
  // -------------------------------------------------------------------------

  private _buildCarouselFrame(width: number, height: number): void {
    const carouselY = height - CAROUSEL_H;

    // Carousel background
    const bg = new Graphics();
    bg.rect(0, carouselY, width, CAROUSEL_H).fill({ color: 0x08080f });
    bg.moveTo(0, carouselY).lineTo(width, carouselY).stroke({ color: GOLD_DIM, width: 2 });
    this.container.addChild(bg);

    // Hero name — left side of header row
    const heroStyle = new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: 15,
      fontWeight: 'bold',
      fill: this._hero.color,
      letterSpacing: 1,
    });
    const heroLabel = new Text({
      text: `[${this._hero.label}]  ${this._hero.name.toUpperCase()}  —  ${this._hero.type}`,
      style: heroStyle,
    });
    heroLabel.x = 16;
    heroLabel.y = carouselY + 14;
    this.container.addChild(heroLabel);

    // START RAID button — right side of header row
    const btnW = 150;
    const btnH = 36;
    const btnX = width - btnW - 16;
    const btnY = carouselY + 10;

    const startBtn = new Graphics();
    startBtn.roundRect(0, 0, btnW, btnH, 6).fill({ color: 0x1a3a1a }).stroke({ color: 0x44ff88, width: 2 });
    startBtn.x = btnX;
    startBtn.y = btnY;
    startBtn.eventMode = 'static';
    startBtn.cursor = 'pointer';
    startBtn.on('pointertap', () => { this._onStartRaid(); });
    this.container.addChild(startBtn);
    this._startBtn = startBtn;

    const startLabel = new Text({
      text: 'START RAID',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: 0x44ff88,
        letterSpacing: 2,
      }),
    });
    startLabel.x = btnX + Math.round(btnW / 2 - startLabel.width / 2);
    startLabel.y = btnY + Math.round(btnH / 2 - startLabel.height / 2);
    startLabel.eventMode = 'none';
    this.container.addChild(startLabel);
    this._startBtnLabel = startLabel;

    // Budget text — center of header row (dynamic, stored for refresh)
    const budgetText = new Text({
      text: this._budgetString(),
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 20,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    budgetText.x = Math.round(width / 2 - budgetText.width / 2);
    budgetText.y = carouselY + 14;
    this.container.addChild(budgetText);
    this._budgetText = budgetText;
  }

  /** Returns the formatted budget string for display. */
  private _budgetString(): string {
    return `RAID POINTS: ${this._remaining()} / ${BUDGET_CAP}`;
  }

  // -------------------------------------------------------------------------
  // Unified refresh — call after any state change
  // -------------------------------------------------------------------------

  private _refresh(): void {
    this._refreshBudget();
    this._refreshStartBtn();
    this._refreshShopZone();
    this._refreshCarouselSlots();
  }

  /** Update the budget counter text in-place. */
  private _refreshBudget(): void {
    if (this._budgetText === undefined) return;
    const remaining = this._remaining();
    this._budgetText.text = this._budgetString();
    this._budgetText.style.fill = remaining === 0 ? BUDGET_ZERO : BUDGET_POSITIVE;
    // Re-center horizontally
    const width = this._app.screen.width;
    this._budgetText.x = Math.round(width / 2 - this._budgetText.width / 2);
  }

  /** Update the START RAID button enabled/dimmed state. */
  private _refreshStartBtn(): void {
    if (this._startBtn === undefined || this._startBtnLabel === undefined) return;
    const valid = this._isValid();
    this._startBtn.alpha = valid ? 1.0 : 0.4;
    this._startBtn.cursor = valid ? 'pointer' : 'default';
    this._startBtnLabel.style.fill = valid ? 0x44ff88 : 0x447744;
  }

  // -------------------------------------------------------------------------
  // Shopping zone refresh (tabs + filter row + list)
  // -------------------------------------------------------------------------

  private _refreshShopZone(): void {
    // Clear and rebuild everything in the shopping zone content layer
    this._listContainer.destroy({ children: true });
    this._listContainer = new Container();
    this.container.addChild(this._listContainer);

    const width = this._app.screen.width;
    const zoneY = TOP_BAR_H;
    const listTopY = zoneY + TAB_H + (this._activeTab === 'PLAYERS' ? FILTER_H + 4 : 6);

    // Tab chrome (interactive buttons) — drawn into _listContainer
    this._buildTabsInto(this._listContainer, width, zoneY);

    // Filter row (PLAYERS tab only)
    if (this._activeTab === 'PLAYERS') {
      this._buildFilterRowInto(this._listContainer, width, zoneY + TAB_H);
    }

    // Scrollable list with a mask
    this._buildScrollableList(this._listContainer, width, listTopY);
  }

  /** Draw tab buttons into the given container. */
  private _buildTabsInto(parent: Container, width: number, zoneY: number): void {
    const tabs: ShopTab[] = ['PLAYERS', 'PROP BETS'];
    const tabW = 160;
    const tabPad = 4;
    let tx = 12;

    // Tab bg strip
    const strip = new Graphics();
    strip.rect(0, zoneY, width, TAB_H).fill({ color: 0x080812 });
    strip.moveTo(0, zoneY + TAB_H).lineTo(width, zoneY + TAB_H).stroke({ color: PANEL_BORDER, width: 1 });
    parent.addChild(strip);

    for (const tab of tabs) {
      const isActive = tab === this._activeTab;

      const tabBg = new Graphics();
      tabBg.roundRect(tx, zoneY + tabPad, tabW, TAB_H - tabPad * 2, 4);
      tabBg.fill({ color: isActive ? 0x1e1e3a : 0x0a0a18 });
      if (isActive) {
        tabBg.stroke({ color: GOLD_DIM, width: 1 });
      }
      tabBg.eventMode = 'static';
      tabBg.cursor = 'pointer';
      const captured = tab;
      tabBg.on('pointertap', () => { this._onTabSwitch(captured); });
      parent.addChild(tabBg);

      const label = new Text({
        text: tab,
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 13,
          fontWeight: 'bold',
          fill: isActive ? GOLD : 0x888888,
          letterSpacing: 1,
        }),
      });
      label.x = tx + Math.round(tabW / 2 - label.width / 2);
      label.y = zoneY + Math.round(TAB_H / 2 - label.height / 2);
      label.eventMode = 'none';
      parent.addChild(label);

      tx += tabW + 8;
    }
  }

  /** Draw position filter buttons into parent. */
  private _buildFilterRowInto(parent: Container, width: number, filterY: number): void {
    const rowBg = new Graphics();
    rowBg.rect(0, filterY, width, FILTER_H).fill({ color: 0x0a0a14 });
    rowBg.moveTo(0, filterY + FILTER_H).lineTo(width, filterY + FILTER_H).stroke({ color: PANEL_BORDER, width: 1 });
    parent.addChild(rowBg);

    const btnW = 56;
    const btnH = 22;
    const gap = 6;
    let fx = 16;
    const fy = filterY + Math.round((FILTER_H - btnH) / 2);

    for (const pos of POSITION_FILTERS) {
      const isActive = pos === this._positionFilter;

      const btn = new Graphics();
      btn.roundRect(fx, fy, btnW, btnH, 3);
      btn.fill({ color: isActive ? positionColor(pos === 'ALL' ? '' : pos) : 0x161626 });
      if (!isActive) {
        btn.stroke({ color: PANEL_BORDER, width: 1 });
      }
      btn.eventMode = 'static';
      btn.cursor = 'pointer';
      const captured = pos;
      btn.on('pointertap', () => { this._onFilterChange(captured); });
      parent.addChild(btn);

      const lbl = new Text({
        text: pos,
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 12,
          fontWeight: 'bold',
          fill: isActive ? 0xffffff : 0x888888,
        }),
      });
      lbl.x = fx + Math.round(btnW / 2 - lbl.width / 2);
      lbl.y = fy + Math.round(btnH / 2 - lbl.height / 2);
      lbl.eventMode = 'none';
      parent.addChild(lbl);

      fx += btnW + gap;
    }
  }

  // -------------------------------------------------------------------------
  // Scrollable list
  // -------------------------------------------------------------------------

  /**
   * Build the scrollable list of player/quest rows inside the shopping zone.
   * A Graphics mask clips the list to the visible scroll window.
   */
  private _buildScrollableList(parent: Container, width: number, listTopY: number): void {
    const height = this._app.screen.height;
    const carouselY = height - CAROUSEL_H;
    const windowH = carouselY - listTopY - 4;
    this._scrollWindowH = windowH;

    // Clip mask for the scroll window
    const mask = new Graphics();
    mask.rect(0, listTopY, width, windowH).fill({ color: 0xffffff });
    parent.addChild(mask);

    // Row container — clipped
    const rows = new Container();
    rows.mask = mask;
    parent.addChild(rows);

    // Build rows relative to listTopY
    let rowY = listTopY + this._scrollY;

    if (this._activeTab === 'PLAYERS') {
      const players = this._filteredPlayers();
      for (const player of players) {
        const row = this._buildPlayerRow(player, width, rowY);
        rows.addChild(row);
        rowY += SHOP_ROW_H + SHOP_ROW_GAP;
      }
    } else {
      const quests = getPropsForWeek(this._week);
      for (const quest of quests) {
        const row = this._buildQuestRow(quest, width, rowY);
        rows.addChild(row);
        rowY += SHOP_ROW_H + SHOP_ROW_GAP;
      }
    }

    // Store content height for scroll clamping
    this._listContentH = rowY - listTopY - this._scrollY;
  }

  /** Return players matching the current position filter, sorted by cost desc. */
  private _filteredPlayers(): readonly NflPlayer[] {
    const filter = this._positionFilter;
    const weekPlayers = getPlayersForWeek(this._week);
    const list = filter === 'ALL'
      ? [...weekPlayers]
      : weekPlayers.filter((p) => p.position === filter);
    // Sort by cost descending (expensive players first — browse from top)
    return list.sort((a, b) => b.cost - a.cost);
  }

  /**
   * Build a single player row at the given Y position.
   * Returns a Container positioned at (0, rowY).
   */
  private _buildPlayerRow(player: NflPlayer, width: number, rowY: number): Container {
    const row = new Container();
    row.x = 0;
    row.y = 0;

    const remaining = this._remaining();
    const isEquipped = this._weaponFills.some((p) => p !== null && p.id === player.id);
    // Addable only if we have budget AND at least one empty slot can hold this player's cost.
    const hasSlotForCost = this._weaponFills.some(
      (p, i) => p === null && (this._hero.slotConfig.weapon[i] ?? 0) >= player.cost,
    );
    const canAfford = !isEquipped && remaining >= player.cost && hasSlotForCost;
    const dimmed = !isEquipped && !canAfford;

    // Row background
    const rowBg = new Graphics();
    rowBg.rect(8, rowY, width - 16, SHOP_ROW_H);
    rowBg.fill({ color: dimmed ? 0x0a0a0a : 0x0f0f1e, alpha: 1 });
    if (!dimmed) {
      rowBg.stroke({ color: PANEL_BORDER, width: 1 });
    }
    row.addChild(rowBg);

    const centerY = rowY + Math.round(SHOP_ROW_H / 2);

    // Position badge (small colored rectangle with 2-char label)
    const badgeColor = positionColor(player.position);
    const badgeW = 34;
    const badgeH = 22;
    const badge = new Graphics();
    badge.roundRect(16, rowY + Math.round((SHOP_ROW_H - badgeH) / 2), badgeW, badgeH, 3);
    badge.fill({ color: badgeColor, alpha: dimmed ? 0.35 : 1.0 });
    row.addChild(badge);

    const badgeLbl = new Text({
      text: player.position.slice(0, 2),
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0xffffff,
      }),
    });
    badgeLbl.alpha = dimmed ? 0.4 : 1.0;
    badgeLbl.x = 16 + Math.round(badgeW / 2 - badgeLbl.width / 2);
    badgeLbl.y = centerY - Math.round(badgeLbl.height / 2);
    row.addChild(badgeLbl);

    // Player name + team tag (e.g. "J. Allen  BUF")
    const nameLbl = new Text({
      text: player.name,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: dimmed ? 0x444444 : 0xdddddd,
      }),
    });
    nameLbl.x = 60;
    nameLbl.y = centerY - Math.round(nameLbl.height / 2);
    row.addChild(nameLbl);

    // Team tag — small, muted, directly after name
    const teamLbl = new Text({
      text: player.team,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 10,
        fill: dimmed ? 0x333333 : 0x8899aa,
      }),
    });
    teamLbl.x = nameLbl.x + nameLbl.width + 6;
    teamLbl.y = centerY - Math.round(teamLbl.height / 2) + 1;
    row.addChild(teamLbl);

    // Game matchup column (replaces tier) — e.g. "BAL@BUF"
    const gameLbl = new Text({
      text: player.game,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: dimmed ? 0x333333 : 0x667788,
      }),
    });
    gameLbl.x = 230;
    gameLbl.y = centerY - Math.round(gameLbl.height / 2);
    row.addChild(gameLbl);

    // Projected FP column — e.g. "28.4 FP"
    const fpLbl = new Text({
      text: `${player.projectedFp.toFixed(1)}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: dimmed ? 0x334433 : 0x44cc88,
      }),
    });
    const fpX = width - 330;
    fpLbl.x = fpX;
    fpLbl.y = centerY - Math.round(fpLbl.height / 2);
    row.addChild(fpLbl);

    const fpCaption = new Text({
      text: 'FP',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 10,
        fill: dimmed ? 0x334433 : 0x336655,
      }),
    });
    fpCaption.x = fpX + fpLbl.width + 3;
    fpCaption.y = centerY - Math.round(fpCaption.height / 2) + 1;
    row.addChild(fpCaption);

    // COST — big, bold, gold (the hero of each row)
    const costLbl = new Text({
      text: `${player.cost}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: dimmed ? 0x444422 : GOLD,
      }),
    });
    const costX = width - 220;
    costLbl.x = costX;
    costLbl.y = centerY - Math.round(costLbl.height / 2);
    row.addChild(costLbl);

    const costCaption = new Text({
      text: 'pts',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: dimmed ? 0x333322 : GOLD_DIM,
      }),
    });
    costCaption.x = costX + costLbl.width + 4;
    costCaption.y = centerY - Math.round(costCaption.height / 2) + 4;
    row.addChild(costCaption);

    // ADD / EQUIPPED button
    const btnW = 100;
    const btnH = 28;
    const btnX = width - btnW - 16;
    const btnY = rowY + Math.round((SHOP_ROW_H - btnH) / 2);

    if (isEquipped) {
      // Equipped indicator — not interactive
      const equippedBg = new Graphics();
      equippedBg.roundRect(btnX, btnY, btnW, btnH, 4).fill({ color: 0x113311 });
      row.addChild(equippedBg);

      const equippedLbl = new Text({
        text: 'EQUIPPED',
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 11,
          fontWeight: 'bold',
          fill: 0x44aa44,
        }),
      });
      equippedLbl.x = btnX + Math.round(btnW / 2 - equippedLbl.width / 2);
      equippedLbl.y = btnY + Math.round(btnH / 2 - equippedLbl.height / 2);
      row.addChild(equippedLbl);
    } else {
      const addBg = new Graphics();
      addBg.roundRect(btnX, btnY, btnW, btnH, 4);
      addBg.fill({ color: canAfford ? 0x1a3a1a : 0x1a1a1a });
      if (canAfford) {
        addBg.stroke({ color: 0x44aa44, width: 1 });
      }
      addBg.eventMode = 'static';
      addBg.cursor = canAfford ? 'pointer' : 'default';
      if (canAfford) {
        const captured = player;
        addBg.on('pointertap', () => { this._addPlayer(captured); });
      }
      row.addChild(addBg);

      const addLbl = new Text({
        text: canAfford ? '+ ADD' : 'CAN\'T AFFORD',
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: canAfford ? 13 : 10,
          fontWeight: 'bold',
          fill: canAfford ? 0x44aa44 : 0x444444,
        }),
      });
      addLbl.x = btnX + Math.round(btnW / 2 - addLbl.width / 2);
      addLbl.y = btnY + Math.round(btnH / 2 - addLbl.height / 2);
      addLbl.eventMode = 'none';
      row.addChild(addLbl);
    }

    return row;
  }

  /**
   * Build a single quest row at the given Y position.
   * Returns a Container positioned at (0, rowY).
   */
  private _buildQuestRow(quest: PropBet, width: number, rowY: number): Container {
    const row = new Container();

    const cost = this._questCost(quest);
    const remaining = this._remaining();
    const isEquipped = this._questFills.some((q) => q !== null && q.id === quest.id);
    const canAfford = !isEquipped && remaining >= cost;
    const dimmed = !isEquipped && !canAfford;

    // Row background
    const rowBg = new Graphics();
    rowBg.rect(8, rowY, width - 16, SHOP_ROW_H);
    rowBg.fill({ color: dimmed ? 0x0a0a0a : 0x0f0f1e });
    if (!dimmed) {
      rowBg.stroke({ color: PANEL_BORDER, width: 1 });
    }
    row.addChild(rowBg);

    const centerY = rowY + Math.round(SHOP_ROW_H / 2);

    // Difficulty badge
    const diffColor = DIFFICULTY_COLORS[quest.difficulty] ?? 0x888888;
    const badgeW = 50;
    const badgeH = 20;
    const badge = new Graphics();
    badge.roundRect(16, rowY + Math.round((SHOP_ROW_H - badgeH) / 2), badgeW, badgeH, 3);
    badge.fill({ color: diffColor, alpha: dimmed ? 0.25 : 0.8 });
    row.addChild(badge);

    const badgeLbl = new Text({
      text: quest.difficulty,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 10,
        fontWeight: 'bold',
        fill: 0xffffff,
      }),
    });
    badgeLbl.x = 16 + Math.round(badgeW / 2 - badgeLbl.width / 2);
    badgeLbl.y = centerY - Math.round(badgeLbl.height / 2);
    row.addChild(badgeLbl);

    // Quest title
    const titleLbl = new Text({
      text: quest.title,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: dimmed ? 0x444444 : 0xcccccc,
      }),
    });
    titleLbl.x = 76;
    titleLbl.y = centerY - Math.round(titleLbl.height / 2) - 6;
    row.addChild(titleLbl);

    // Quest description (smaller, beneath title)
    const descLbl = new Text({
      text: quest.description,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 10,
        fill: dimmed ? 0x333333 : 0x778877,
        wordWrap: true,
        wordWrapWidth: 460,
      }),
    });
    descLbl.x = 76;
    descLbl.y = centerY + 2;
    row.addChild(descLbl);

    // COST — big, bold, gold
    const costLbl = new Text({
      text: `${cost}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: dimmed ? 0x444422 : GOLD,
      }),
    });
    const costX = width - 280;
    costLbl.x = costX;
    costLbl.y = centerY - Math.round(costLbl.height / 2);
    row.addChild(costLbl);

    const costCaption = new Text({
      text: 'pts',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: dimmed ? 0x333322 : GOLD_DIM,
      }),
    });
    costCaption.x = costX + costLbl.width + 4;
    costCaption.y = centerY - Math.round(costCaption.height / 2) + 4;
    row.addChild(costCaption);

    // Bonus label
    const bonusLbl = new Text({
      text: `BONUS: +${quest.rpReward} RP`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: dimmed ? 0x333344 : 0x4488ff,
      }),
    });
    bonusLbl.x = costX + costLbl.width + 40;
    bonusLbl.y = centerY - Math.round(bonusLbl.height / 2);
    row.addChild(bonusLbl);

    // ADD / EQUIPPED button
    const btnW = 100;
    const btnH = 28;
    const btnX = width - btnW - 16;
    const btnY = rowY + Math.round((SHOP_ROW_H - btnH) / 2);

    if (isEquipped) {
      const equippedBg = new Graphics();
      equippedBg.roundRect(btnX, btnY, btnW, btnH, 4).fill({ color: 0x113311 });
      row.addChild(equippedBg);

      const equippedLbl = new Text({
        text: 'EQUIPPED',
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 11,
          fontWeight: 'bold',
          fill: 0x44aa44,
        }),
      });
      equippedLbl.x = btnX + Math.round(btnW / 2 - equippedLbl.width / 2);
      equippedLbl.y = btnY + Math.round(btnH / 2 - equippedLbl.height / 2);
      row.addChild(equippedLbl);
    } else {
      const addBg = new Graphics();
      addBg.roundRect(btnX, btnY, btnW, btnH, 4);
      addBg.fill({ color: canAfford ? 0x1a3a1a : 0x1a1a1a });
      if (canAfford) {
        addBg.stroke({ color: 0x44aa44, width: 1 });
      }
      addBg.eventMode = 'static';
      addBg.cursor = canAfford ? 'pointer' : 'default';
      if (canAfford) {
        const captured = quest;
        addBg.on('pointertap', () => { this._addQuest(captured); });
      }
      row.addChild(addBg);

      const addLbl = new Text({
        text: canAfford ? '+ ADD' : 'CAN\'T AFFORD',
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: canAfford ? 13 : 10,
          fontWeight: 'bold',
          fill: canAfford ? 0x44aa44 : 0x444444,
        }),
      });
      addLbl.x = btnX + Math.round(btnW / 2 - addLbl.width / 2);
      addLbl.y = btnY + Math.round(btnH / 2 - addLbl.height / 2);
      addLbl.eventMode = 'none';
      row.addChild(addLbl);
    }

    return row;
  }

  // -------------------------------------------------------------------------
  // Carousel slot cubes
  // -------------------------------------------------------------------------

  /** Horizontal scroll offset for the carousel (negative = scrolled right). */
  private _carouselScrollX: number = 0;

  private _refreshCarouselSlots(): void {
    this._carouselSlots.destroy({ children: true });
    this._carouselSlots = new Container();
    this.container.addChild(this._carouselSlots);

    const { width, height } = this._app.screen;
    const carouselY = height - CAROUSEL_H;
    const cubeRowY = carouselY + 56;

    const totalWeapon = this._hero.slotConfig.weapon.length;
    const totalQuest = this._hero.slotConfig.quest.length;
    const totalCubes = totalWeapon + totalQuest;
    const dividerGap = 24;
    const totalWidth = totalCubes * CUBE_W + (totalCubes - 1) * CUBE_GAP + dividerGap;

    // Scrollable inner container for cubes
    const inner = new Container();
    let cubeX = 16; // start with left padding

    // Weapon cubes
    for (let i = 0; i < totalWeapon; i++) {
      const cap = this._hero.slotConfig.weapon[i] ?? 0;
      const fill = this._weaponFills[i] ?? null;
      const cube = this._buildSlotCube(fill, 'weapon', i, cap, cubeX, cubeRowY);
      inner.addChild(cube);
      cubeX += CUBE_W + CUBE_GAP;
    }

    // Divider
    const divX = cubeX + 4;
    const divider = new Graphics();
    divider.moveTo(divX, cubeRowY).lineTo(divX, cubeRowY + CUBE_H);
    divider.stroke({ color: PANEL_BORDER, width: 2 });
    inner.addChild(divider);
    cubeX += dividerGap;

    // Quest/armor cubes
    for (let i = 0; i < totalQuest; i++) {
      const cap = this._hero.slotConfig.quest[i] ?? 0;
      const fill = this._questFills[i] ?? null;
      const cube = this._buildQuestCube(fill, i, cap, cubeX, cubeRowY);
      inner.addChild(cube);
      cubeX += CUBE_W + CUBE_GAP;
    }

    // Legend labels
    const weaponLegend = new Text({
      text: `WEAPONS  (${totalWeapon})`,
      style: new TextStyle({ fontFamily: 'Arial, sans-serif', fontSize: 10, fill: 0x556655, letterSpacing: 1 }),
    });
    weaponLegend.x = 16;
    weaponLegend.y = cubeRowY + CUBE_H + 6;
    inner.addChild(weaponLegend);

    const armorLegend = new Text({
      text: `ARMOR / PROP BETS  (${totalQuest})`,
      style: new TextStyle({ fontFamily: 'Arial, sans-serif', fontSize: 10, fill: 0x445566, letterSpacing: 1 }),
    });
    armorLegend.x = cubeX - 200;
    armorLegend.y = cubeRowY + CUBE_H + 6;
    inner.addChild(armorLegend);

    // If content fits on screen, center it. If not, enable scroll arrows.
    const contentWidth = cubeX + 16; // total with right padding
    if (contentWidth <= width) {
      // Center the cubes
      inner.x = Math.round((width - contentWidth) / 2);
      this._carouselSlots.addChild(inner);
    } else {
      // Scrollable: clamp scroll offset and add arrows
      const maxScroll = contentWidth - width + 40; // 40px right breathing room
      this._carouselScrollX = Math.max(-maxScroll, Math.min(0, this._carouselScrollX));
      inner.x = this._carouselScrollX;
      this._carouselSlots.addChild(inner);

      // Mask to clip overflow
      const mask = new Graphics();
      mask.rect(0, cubeRowY - 4, width, CUBE_H + 30).fill(0xffffff);
      this._carouselSlots.addChild(mask);
      inner.mask = mask;

      // Left arrow
      const arrowStyle = new TextStyle({
        fontFamily: 'Arial, sans-serif', fontSize: 24, fontWeight: 'bold', fill: GOLD,
      });
      if (this._carouselScrollX < 0) {
        const leftArrow = new Text({ text: '◀', style: arrowStyle });
        leftArrow.anchor.set(0.5, 0.5);
        leftArrow.x = 16;
        leftArrow.y = cubeRowY + CUBE_H / 2;
        leftArrow.eventMode = 'static';
        leftArrow.cursor = 'pointer';
        leftArrow.on('pointertap', () => {
          this._carouselScrollX = Math.min(0, this._carouselScrollX + CUBE_W + CUBE_GAP);
          this._refreshCarouselSlots();
        });
        this._carouselSlots.addChild(leftArrow);
      }

      // Right arrow
      if (this._carouselScrollX > -maxScroll) {
        const rightArrow = new Text({ text: '▶', style: arrowStyle });
        rightArrow.anchor.set(0.5, 0.5);
        rightArrow.x = width - 16;
        rightArrow.y = cubeRowY + CUBE_H / 2;
        rightArrow.eventMode = 'static';
        rightArrow.cursor = 'pointer';
        rightArrow.on('pointertap', () => {
          this._carouselScrollX = Math.max(-maxScroll, this._carouselScrollX - CUBE_W - CUBE_GAP);
          this._refreshCarouselSlots();
        });
        this._carouselSlots.addChild(rightArrow);
      }
    }
  }

  /**
   * Build a weapon slot cube.
   * Empty: grey background with slot type icon + MAX cap.
   * Filled: colored background with player info + click-to-remove.
   */
  private _buildSlotCube(
    fill: NflPlayer | null,
    _kind: 'weapon',
    slotIdx: number,
    cap: number,
    x: number,
    y: number,
  ): Container {
    const cube = new Container();

    const bgColor = fill !== null ? 0x1a1a2e : 0x0c0c18;
    const borderColor = fill !== null ? positionColor(fill.position) : PANEL_BORDER;

    const bg = new Graphics();
    bg.roundRect(x, y, CUBE_W, CUBE_H, 6);
    bg.fill({ color: bgColor });
    bg.stroke({ color: borderColor, width: fill !== null ? 2 : 1 });
    cube.addChild(bg);

    if (fill !== null) {
      // Filled cube: show position badge + name + cost
      const posColor = positionColor(fill.position);
      const miniW = 30;
      const miniH = 16;
      const posBadge = new Graphics();
      posBadge.roundRect(x + 6, y + 6, miniW, miniH, 3).fill({ color: posColor });
      cube.addChild(posBadge);

      const posLbl = new Text({
        text: fill.position.slice(0, 2),
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fontWeight: 'bold', fill: 0xffffff }),
      });
      posLbl.x = x + 6 + Math.round(miniW / 2 - posLbl.width / 2);
      posLbl.y = y + 6 + Math.round(miniH / 2 - posLbl.height / 2);
      cube.addChild(posLbl);

      // Player name (truncated)
      const nameParts = fill.name.split(' ');
      const shortName = nameParts.length >= 2
        ? `${nameParts[0]} ${(nameParts[1] ?? '').slice(0, 7)}`
        : fill.name.slice(0, 10);
      const nameLbl = new Text({
        text: shortName,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 12, fontWeight: 'bold', fill: 0xdddddd }),
      });
      nameLbl.x = x + 6;
      nameLbl.y = y + 26;
      cube.addChild(nameLbl);

      // Cost — big gold
      const costLbl = new Text({
        text: `${fill.cost}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 20, fontWeight: 'bold', fill: GOLD }),
      });
      costLbl.x = x + CUBE_W - costLbl.width - 8;
      costLbl.y = y + CUBE_H - costLbl.height - 6;
      cube.addChild(costLbl);

      // Remove hit area — the whole cube
      bg.eventMode = 'static';
      bg.cursor = 'pointer';
      const capturedIdx = slotIdx;
      bg.on('pointertap', () => { this._removeWeapon(capturedIdx); });
    } else {
      // Empty cube
      const iconLbl = new Text({
        text: 'W',
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 18, fontWeight: 'bold', fill: 0x334433 }),
      });
      iconLbl.x = x + Math.round(CUBE_W / 2 - iconLbl.width / 2);
      iconLbl.y = y + 12;
      cube.addChild(iconLbl);

      const capLbl = new Text({
        text: `MAX ${cap}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0x445544 }),
      });
      capLbl.x = x + Math.round(CUBE_W / 2 - capLbl.width / 2);
      capLbl.y = y + CUBE_H - capLbl.height - 8;
      cube.addChild(capLbl);

      const slotNumLbl = new Text({
        text: `W${slotIdx + 1}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: 0x334433 }),
      });
      slotNumLbl.x = x + 6;
      slotNumLbl.y = y + 6;
      cube.addChild(slotNumLbl);
    }

    return cube;
  }

  /**
   * Build an armor/quest slot cube.
   * Empty: dark blue-grey background with shield icon + MAX cap.
   * Filled: quest title + cost + click-to-remove.
   */
  private _buildQuestCube(
    fill: PropBet | null,
    slotIdx: number,
    cap: number,
    x: number,
    y: number,
  ): Container {
    const cube = new Container();

    const bgColor = fill !== null ? 0x1a1a2e : 0x0c0c18;
    const borderColor = fill !== null ? 0x4488ff : PANEL_BORDER;

    const bg = new Graphics();
    bg.roundRect(x, y, CUBE_W, CUBE_H, 6);
    bg.fill({ color: bgColor });
    bg.stroke({ color: borderColor, width: fill !== null ? 2 : 1 });
    cube.addChild(bg);

    if (fill !== null) {
      const cost = this._questCost(fill);

      // Difficulty badge
      const diffColor = DIFFICULTY_COLORS[fill.difficulty] ?? 0x888888;
      const miniW = 44;
      const miniH = 16;
      const diffBadge = new Graphics();
      diffBadge.roundRect(x + 6, y + 6, miniW, miniH, 3).fill({ color: diffColor, alpha: 0.8 });
      cube.addChild(diffBadge);

      const diffLbl = new Text({
        text: fill.difficulty,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fontWeight: 'bold', fill: 0xffffff }),
      });
      diffLbl.x = x + 6 + Math.round(miniW / 2 - diffLbl.width / 2);
      diffLbl.y = y + 6 + Math.round(miniH / 2 - diffLbl.height / 2);
      cube.addChild(diffLbl);

      // Quest short title (truncated)
      const titleLbl = new Text({
        text: fill.title.slice(0, 14),
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fontWeight: 'bold', fill: 0xcccccc }),
      });
      titleLbl.x = x + 6;
      titleLbl.y = y + 26;
      cube.addChild(titleLbl);

      // Cost — big gold
      const costLbl = new Text({
        text: `${cost}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 20, fontWeight: 'bold', fill: GOLD }),
      });
      costLbl.x = x + CUBE_W - costLbl.width - 8;
      costLbl.y = y + CUBE_H - costLbl.height - 6;
      cube.addChild(costLbl);

      bg.eventMode = 'static';
      bg.cursor = 'pointer';
      const capturedIdx = slotIdx;
      bg.on('pointertap', () => { this._removeQuest(capturedIdx); });
    } else {
      const iconLbl = new Text({
        text: 'A',
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 18, fontWeight: 'bold', fill: 0x334455 }),
      });
      iconLbl.x = x + Math.round(CUBE_W / 2 - iconLbl.width / 2);
      iconLbl.y = y + 12;
      cube.addChild(iconLbl);

      const capLbl = new Text({
        text: `MAX ${cap}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 11, fill: 0x445566 }),
      });
      capLbl.x = x + Math.round(CUBE_W / 2 - capLbl.width / 2);
      capLbl.y = y + CUBE_H - capLbl.height - 8;
      cube.addChild(capLbl);

      const slotNumLbl = new Text({
        text: `A${slotIdx + 1}`,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 10, fill: 0x334455 }),
      });
      slotNumLbl.x = x + 6;
      slotNumLbl.y = y + 6;
      cube.addChild(slotNumLbl);
    }

    return cube;
  }

  // -------------------------------------------------------------------------
  // Scroll
  // -------------------------------------------------------------------------

  /** Wire mouse-wheel scroll on the canvas element. */
  private _attachWheelListener(): void {
    const handler = (e: WheelEvent): void => {
      e.preventDefault();
      this._scrollY -= e.deltaY * 0.5;
      this._clampScroll();
      this._refreshShopZone();
    };
    this._app.canvas.addEventListener('wheel', handler, { passive: false });
    this._wheelHandler = handler;
  }

  /** Clamp _scrollY so the list doesn't scroll past content bounds. */
  private _clampScroll(): void {
    const overflow = this._listContentH - this._scrollWindowH;
    if (overflow <= 0) {
      this._scrollY = 0;
      return;
    }
    this._scrollY = Math.min(0, Math.max(-overflow, this._scrollY));
  }

  // -------------------------------------------------------------------------
  // Event handlers
  // -------------------------------------------------------------------------

  private _onTabSwitch(tab: ShopTab): void {
    if (tab === this._activeTab) return;
    this._activeTab = tab;
    this._scrollY = 0;
    this._refreshShopZone();
  }

  private _onFilterChange(filter: PositionFilter): void {
    if (filter === this._positionFilter) return;
    this._positionFilter = filter;
    this._scrollY = 0;
    this._refreshShopZone();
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

  private _onStartRaid(): void {
    if (!this._isValid() || this._manager === undefined) return;

    const slots: SlotAssignment[] = [];

    for (const [i, player] of this._weaponFills.entries()) {
      if (player !== null && player !== undefined) {
        slots.push({
          kind: 'weapon',
          slotIndex: i,
          entityId: player.id,
          costPaid: player.cost,
        });
      }
    }

    for (const [i, quest] of this._questFills.entries()) {
      if (quest !== null && quest !== undefined) {
        slots.push({
          kind: 'quest',
          slotIndex: i,
          entityId: quest.id,
          costPaid: this._questCost(quest),
        });
      }
    }

    const loadout: LoadoutData = {
      hero: this._hero,
      slots,
      totalCost: this._totalSpent(),
      week: this._week,
    };

    this._manager.replace(new RaidArenaScene(this._app, loadout));
  }
}
