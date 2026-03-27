/**
 * @file choose-raid-scene.ts
 * RaidBall — Choose Raid Scene.
 *
 * Presents NFL raid listings with league tabs at the top. Only the NFL tab
 * has content in the prototype; NBA, NHL, and MLB show a "Coming Soon" message.
 *
 * Layout (1280x720):
 *   - Full-screen dark background.
 *   - Title bar with league tabs: NFL (active) | NBA | NHL | MLB.
 *   - NFL tab: scrollable vertical list of all 4 raid cards.
 *   - Other tabs: centered "Coming Soon" message.
 *   - BACK button far-left in the title bar returns to the main menu.
 *
 * Each raid card shows:
 *   - League emoji + name + week label
 *   - Raid name in large bold type
 *   - Date, game count, time window
 *   - Entry fee, pot size, raider count fill bar
 *   - Compact matchup grid (all games in 2-column pill layout)
 *   - "ENTER THIS RAID" CTA button
 *   - Small "view events" text link below the matchup grid
 *
 * Constructor chain: ChooseRaidScene(app) → ChooseHeroScene(app, raid)
 *
 * @example
 * ```ts
 * manager.replace(new ChooseRaidScene(app));
 * ```
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { AVAILABLE_RAIDS } from '../data/raid-definitions';
import type { RaidDefinition, RaidLeague } from '../data/raid-definitions';
import { Toast } from '../ui/toast';
import { NFL_SCORING_TIMELINE } from '../data/nfl-scoring-timeline';
import { NFL_WEEK2_TIMELINE } from '../data/nfl-week2-timeline';
import { NFL_WEEK3_TIMELINE } from '../data/nfl-week3-timeline';
import { NFL_WEEK4_TIMELINE } from '../data/nfl-week4-timeline';
import { nflPlayerById } from '../data/nfl-players';
import { nflWeek2PlayerById } from '../data/nfl-week2-players';
import { nflWeek3PlayerById } from '../data/nfl-week3-players';
import { nflWeek4PlayerById } from '../data/nfl-week4-players';
import type { NflScoringPlay } from '../data/nfl-scoring-timeline';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

/** Background fill. */
const BG_COLOR = 0x0a0a0f;

/** Primary gold accent. */
const GOLD = 0xffd700;

/** Dimmer gold for secondary UI. */
const GOLD_DIM = 0xb8960c;

/** Panel / card background. */
const PANEL_BG = 0x0d0d1a;

/** Panel border (inactive). */
const PANEL_BORDER = 0x222244;

/** Title bar height (holds tabs). */
const TITLE_BAR_H = 64;

/** Card width. */
const CARD_W = 680;

/** Card inner horizontal padding. */
const CARD_PAD_X = 28;

/** Vertical gap between cards in the scroll list. */
const CARD_GAP = 24;

/** CTA button width. */
const CTA_BTN_W = 320;

/** CTA button height. */
const CTA_BTN_H = 52;

/** Tab pill width. */
const TAB_W = 100;

/** Tab pill height. */
const TAB_H = 36;

/** Gap between league tabs. */
const TAB_GAP = 8;

/** Events overlay panel width. */
const EVENTS_OVERLAY_W = 660;

/** Events overlay panel height. */
const EVENTS_OVERLAY_H = 520;

/** Leagues shown as tabs (in display order). */
const LEAGUES: RaidLeague[] = ['NFL', 'NBA', 'NHL', 'MLB'];

// ---------------------------------------------------------------------------
// Helper: pick the correct scoring timeline for a week
// ---------------------------------------------------------------------------

/**
 * Returns the scoring timeline array for the given week number (1–4).
 * Falls back to week 1 for unknown weeks.
 */
function timelineForWeek(week: number): readonly NflScoringPlay[] {
  switch (week) {
    case 2: return NFL_WEEK2_TIMELINE;
    case 3: return NFL_WEEK3_TIMELINE;
    case 4: return NFL_WEEK4_TIMELINE;
    default: return NFL_SCORING_TIMELINE;
  }
}

/**
 * Look up a player by id, checking all week rosters in priority order.
 */
function playerByIdAnyWeek(id: string, week: number): { name: string } | undefined {
  switch (week) {
    case 2: return nflWeek2PlayerById(id);
    case 3: return nflWeek3PlayerById(id);
    case 4: return nflWeek4PlayerById(id);
    default: return nflPlayerById(id);
  }
}

// ---------------------------------------------------------------------------
// ChooseRaidScene
// ---------------------------------------------------------------------------

/**
 * Scene that lets the player select a raid from a league-tabbed listing.
 *
 * Only NFL has content in the prototype. Selecting a raid and clicking
 * "ENTER THIS RAID" transitions to ChooseHeroScene.
 */
export class ChooseRaidScene implements IScene {
  readonly name = 'ChooseRaidScene';
  readonly container: Container;

  private readonly _app: Application;
  private _manager: ISceneManager | undefined;

  /** Currently active league tab. */
  private _activeLeague: RaidLeague = 'NFL';

  /** Container for the tab-specific content (swapped on tab change). */
  private _contentLayer: Container;

  /** Tab pill graphics nodes — redrawn on active-tab change. */
  private readonly _tabGfx: Map<RaidLeague, Graphics> = new Map();

  /** Tab label text nodes — redrawn on active-tab change. */
  private readonly _tabLabels: Map<RaidLeague, Text> = new Map();

  private readonly _toast: Toast;

  /** Full-screen dimmed overlay shown when "view events" is clicked. */
  private _eventsOverlay: Container | undefined;

  /** Current scroll Y offset for the NFL card list (negative = scrolled down). */
  private _scrollY = 0;

  /** Total height of the scrollable card list content. */
  private _listContentH = 0;

  /** Scrollable inner container for the card list. */
  private _scrollContainer: Container | undefined;

  /** Wheel handler stored for cleanup. */
  private _wheelHandler: ((e: WheelEvent) => void) | undefined;

  /**
   * @param app - The PixiJS Application instance.
   */
  constructor(app: Application) {
    this._app = app;
    this.container = new Container();
    this._contentLayer = new Container();
    this._toast = new Toast(app.screen.width / 2, TITLE_BAR_H + 12);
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
  update(deltaSeconds: number): void {
    this._toast.update(deltaSeconds);
  }

  /** @inheritdoc */
  destroy(): void {
    if (this._wheelHandler !== undefined) {
      this._app.canvas.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = undefined;
    }
    this._closeEventsOverlay();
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

    // Title / tab bar
    this._buildTitleBar(width);

    // Tab content layer
    this._contentLayer = new Container();
    this.container.addChild(this._contentLayer);
    this._renderLeagueContent(width, height);

    // Toast notification on top
    this.container.addChild(this._toast.container);
  }

  private _buildTitleBar(width: number): void {
    // Bar background
    const bar = new Graphics();
    bar
      .rect(0, 0, width, TITLE_BAR_H)
      .fill({ color: 0x050510, alpha: 1 })
      .stroke({ color: GOLD_DIM, width: 1, alpha: 0.4 });
    this.container.addChild(bar);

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

    // League tabs — centered in the bar
    const totalTabsW = LEAGUES.length * TAB_W + (LEAGUES.length - 1) * TAB_GAP;
    const tabsStartX = (width - totalTabsW) / 2;
    const tabY = (TITLE_BAR_H - TAB_H) / 2;

    for (let i = 0; i < LEAGUES.length; i++) {
      const league = LEAGUES[i];
      if (league === undefined) continue;
      const tabX = tabsStartX + i * (TAB_W + TAB_GAP);

      const tabGfx = new Graphics();
      this._tabGfx.set(league, tabGfx);
      this._drawTab(tabGfx, tabX, tabY, league);
      this.container.addChild(tabGfx);

      const tabLabel = new Text({
        text: league,
        style: new TextStyle({
          fontFamily: 'Arial Black, Impact, sans-serif',
          fontSize: 13,
          fontWeight: 'bold',
          fill: league === this._activeLeague ? 0x0a0a0f : 0x8888aa,
          letterSpacing: 1,
        }),
      });
      tabLabel.anchor.set(0.5, 0.5);
      tabLabel.x = tabX + TAB_W / 2;
      tabLabel.y = tabY + TAB_H / 2;
      this._tabLabels.set(league, tabLabel);
      this.container.addChild(tabLabel);

      // Interactivity
      tabGfx.eventMode = 'static';
      tabGfx.cursor = 'pointer';
      const capturedLeague = league;
      tabGfx.on('pointertap', () => { this._setActiveLeague(capturedLeague); });
    }
  }

  private _drawTab(gfx: Graphics, x: number, y: number, league: RaidLeague): void {
    gfx.clear();
    const isActive = league === this._activeLeague;
    gfx
      .roundRect(x, y, TAB_W, TAB_H, 6)
      .fill(isActive ? GOLD : 0x111122)
      .stroke({ color: isActive ? GOLD : PANEL_BORDER, width: 1 });
  }

  private _renderLeagueContent(width: number, height: number): void {
    this._contentLayer.removeChildren();
    this._scrollContainer = undefined;

    if (this._activeLeague !== 'NFL') {
      this._buildComingSoon(width, height);
      return;
    }

    const nflRaids = AVAILABLE_RAIDS.filter((r) => r.league === 'NFL');
    if (nflRaids.length === 0) {
      this._buildComingSoon(width, height);
      return;
    }

    this._buildScrollableCardList(nflRaids, width, height);
  }

  private _buildComingSoon(width: number, height: number): void {
    const label = new Text({
      text: 'COMING SOON',
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 28,
        fontWeight: 'bold',
        fill: 0x333355,
        letterSpacing: 6,
      }),
    });
    label.anchor.set(0.5, 0.5);
    label.x = width / 2;
    label.y = (height + TITLE_BAR_H) / 2;
    this._contentLayer.addChild(label);
  }

  // -------------------------------------------------------------------------
  // Scrollable card list
  // -------------------------------------------------------------------------

  private _buildScrollableCardList(raids: readonly RaidDefinition[], width: number, height: number): void {
    const scrollAreaTop = TITLE_BAR_H;
    const scrollAreaH = height - scrollAreaTop;

    // Clip mask
    const mask = new Graphics();
    mask.rect(0, scrollAreaTop, width, scrollAreaH).fill(0xffffff);
    this._contentLayer.addChild(mask);

    // Inner scroll container
    const inner = new Container();
    inner.mask = mask;
    this._contentLayer.addChild(inner);
    this._scrollContainer = inner;

    const cardX = (width - CARD_W) / 2;
    let cardY = scrollAreaTop + 20 + this._scrollY;

    for (const raid of raids) {
      const cardH = this._measureCardHeight(raid);
      this._buildRaidCard(raid, inner, cardX, cardY, cardH);
      cardY += cardH + CARD_GAP;
    }

    this._listContentH = cardY - scrollAreaTop - 20 - this._scrollY;
  }

  /**
   * Compute the full height for a given raid card.
   * Height is dynamic — depends on the number of games in the matchup grid.
   */
  private _measureCardHeight(raid: RaidDefinition): number {
    const gameCount = raid.games.length;
    const gridRows = Math.ceil(gameCount / 3);
    const PILL_H = 22;
    const PILL_GAP = 6;
    const gridH = gridRows * (PILL_H + PILL_GAP);
    // Base height: top accent(8) + league header(28) + name(46) + date(30) + divider(16) +
    //   slateInfo(30) + statPair(36) + raiderBar(40) + CTA(52) + CTA margin(16) +
    //   matchup label(22) + grid + viewEventsLink(28) + bottom pad(20)
    return 8 + 28 + 46 + 30 + 16 + 30 + 36 + 40 + 52 + 16 + 22 + gridH + 28 + 20;
  }

  private _buildRaidCard(
    raid: RaidDefinition,
    parent: Container,
    cardX: number,
    cardY: number,
    cardH: number,
  ): void {
    // Card background
    const cardBg = new Graphics();
    cardBg
      .roundRect(cardX, cardY, CARD_W, cardH, 10)
      .fill(PANEL_BG)
      .stroke({ color: GOLD, width: 2 });
    parent.addChild(cardBg);

    // Gold top accent bar
    const accentBar = new Graphics();
    accentBar
      .roundRect(cardX + 2, cardY + 2, CARD_W - 4, 6, 4)
      .fill(GOLD);
    parent.addChild(accentBar);

    let lineY = cardY + 28;
    const innerX = cardX + CARD_PAD_X;

    // League + season header
    const leagueHeader = new Text({
      text: `\uD83C\uDFC8  NFL ${raid.season} — WEEK ${raid.week}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: GOLD_DIM,
        letterSpacing: 2,
      }),
    });
    leagueHeader.anchor.set(0, 0);
    leagueHeader.x = innerX;
    leagueHeader.y = lineY;
    parent.addChild(leagueHeader);
    lineY += 28;

    // Raid name — big and bold
    const raidName = new Text({
      text: raid.name,
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 32,
        fontWeight: 'bold',
        fill: 0xffffff,
        letterSpacing: 3,
      }),
    });
    raidName.anchor.set(0, 0);
    raidName.x = innerX;
    raidName.y = lineY;
    parent.addChild(raidName);
    lineY += 46;

    // Date
    const dateText = new Text({
      text: raid.date,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fill: 0xaaaacc,
        letterSpacing: 1,
      }),
    });
    dateText.anchor.set(0, 0);
    dateText.x = innerX;
    dateText.y = lineY;
    parent.addChild(dateText);
    lineY += 30;

    // Divider
    const divider = new Graphics();
    divider
      .moveTo(innerX, lineY)
      .lineTo(cardX + CARD_W - CARD_PAD_X, lineY)
      .stroke({ color: PANEL_BORDER, width: 1 });
    parent.addChild(divider);
    lineY += 16;

    // Game count + time window
    const slateInfo = new Text({
      text: `${raid.gameCount} Games  \u2022  ${raid.timeWindow}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 13,
        fill: 0x8888aa,
        letterSpacing: 1,
      }),
    });
    slateInfo.anchor.set(0, 0);
    slateInfo.x = innerX;
    slateInfo.y = lineY;
    parent.addChild(slateInfo);
    lineY += 30;

    // Entry fee + pot — side by side, bold gold
    this._buildStatPairInto(parent, innerX, lineY, CARD_W - CARD_PAD_X * 2,
      `Entry:  $${raid.entryFee}`, `Pot:  $${raid.potSize}`);
    lineY += 36;

    // Raider fill bar
    const fillRatio = raid.currentRaiders / raid.maxRaiders;
    const barW = CARD_W - CARD_PAD_X * 2;
    const barH = 8;
    const raiderFill = new Graphics();
    raiderFill
      .roundRect(innerX, lineY, barW, barH, 4)
      .fill(0x1a1a2e);
    raiderFill
      .roundRect(innerX, lineY, Math.max(4, barW * fillRatio), barH, 4)
      .fill(GOLD);
    parent.addChild(raiderFill);

    const raiderLabel = new Text({
      text: `Raiders: ${raid.currentRaiders} / ${raid.maxRaiders}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 12,
        fill: 0x8888aa,
        letterSpacing: 1,
      }),
    });
    raiderLabel.anchor.set(0, 0);
    raiderLabel.x = innerX;
    raiderLabel.y = lineY + 12;
    parent.addChild(raiderLabel);
    lineY += 40;

    // CTA button
    const btnX = cardX + (CARD_W - CTA_BTN_W) / 2;
    const btnY = lineY;

    const ctaBg = new Graphics();
    ctaBg
      .roundRect(btnX, btnY, CTA_BTN_W, CTA_BTN_H, 8)
      .fill(0x1a1a2e)
      .stroke({ color: GOLD, width: 2 });
    ctaBg.eventMode = 'static';
    ctaBg.cursor = 'pointer';
    ctaBg.on('pointerover', () => {
      ctaBg.clear();
      ctaBg.roundRect(btnX, btnY, CTA_BTN_W, CTA_BTN_H, 8).fill(0x252540).stroke({ color: GOLD, width: 2 });
    });
    ctaBg.on('pointerout', () => {
      ctaBg.clear();
      ctaBg.roundRect(btnX, btnY, CTA_BTN_W, CTA_BTN_H, 8).fill(0x1a1a2e).stroke({ color: GOLD, width: 2 });
    });
    ctaBg.on('pointertap', () => { this._onEnterRaid(raid); });
    parent.addChild(ctaBg);

    const ctaLabel = new Text({
      text: 'ENTER THIS RAID',
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 18,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 3,
      }),
    });
    ctaLabel.anchor.set(0.5, 0.5);
    ctaLabel.x = btnX + CTA_BTN_W / 2;
    ctaLabel.y = btnY + CTA_BTN_H / 2;
    ctaLabel.eventMode = 'none';
    parent.addChild(ctaLabel);
    lineY += CTA_BTN_H + 16;

    // Matchup grid header
    const matchupHeader = new Text({
      text: 'GAMES ON SLATE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: 0x556677,
        letterSpacing: 2,
      }),
    });
    matchupHeader.anchor.set(0, 0);
    matchupHeader.x = innerX;
    matchupHeader.y = lineY;
    parent.addChild(matchupHeader);
    lineY += 22;

    // Matchup grid — 3 pills per row
    lineY = this._buildMatchupGrid(parent, raid, innerX, lineY);

    // "view events" text link — compact, below the matchup grid
    const viewEventsLink = new Text({
      text: 'view events',
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: GOLD_DIM,
        letterSpacing: 1,
      }),
    });
    viewEventsLink.anchor.set(0, 0);
    viewEventsLink.x = innerX;
    viewEventsLink.y = lineY + 6;
    viewEventsLink.eventMode = 'static';
    viewEventsLink.cursor = 'pointer';
    viewEventsLink.on('pointerover', () => { viewEventsLink.style.fill = GOLD; });
    viewEventsLink.on('pointerout',  () => { viewEventsLink.style.fill = GOLD_DIM; });
    viewEventsLink.on('pointertap',  () => { this._openEventsOverlay(raid); });
    parent.addChild(viewEventsLink);
  }

  /**
   * Build the 3-column matchup pill grid for a raid card.
   * Returns the Y position immediately below the last row.
   */
  private _buildMatchupGrid(
    parent: Container,
    raid: RaidDefinition,
    startX: number,
    startY: number,
  ): number {
    const PILL_W = (CARD_W - CARD_PAD_X * 2 - 8) / 3; // 3 cols with 4px gap each
    const PILL_H = 22;
    const PILL_GAP_X = 4;
    const PILL_GAP_Y = 6;

    let col = 0;
    let row = 0;

    for (const game of raid.games) {
      const px = startX + col * (PILL_W + PILL_GAP_X);
      const py = startY + row * (PILL_H + PILL_GAP_Y);

      const pillBg = new Graphics();
      pillBg
        .roundRect(px, py, PILL_W, PILL_H, 4)
        .fill(0x111128)
        .stroke({ color: PANEL_BORDER, width: 1 });
      parent.addChild(pillBg);

      const pillLbl = new Text({
        text: game,
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 10,
          fontWeight: 'bold',
          fill: 0x8899aa,
          letterSpacing: 0,
        }),
      });
      pillLbl.anchor.set(0.5, 0.5);
      pillLbl.x = px + PILL_W / 2;
      pillLbl.y = py + PILL_H / 2;
      parent.addChild(pillLbl);

      col++;
      if (col >= 3) {
        col = 0;
        row++;
      }
    }

    const usedRows = Math.ceil(raid.games.length / 3);
    return startY + usedRows * (PILL_H + PILL_GAP_Y);
  }

  /**
   * Renders two key-value pairs side by side in bold gold.
   */
  private _buildStatPairInto(
    parent: Container,
    x: number,
    y: number,
    totalW: number,
    left: string,
    right: string,
  ): void {
    const statStyle = new TextStyle({
      fontFamily: 'Arial Black, Arial, sans-serif',
      fontSize: 16,
      fontWeight: 'bold',
      fill: GOLD,
      letterSpacing: 1,
    });

    const leftText = new Text({ text: left, style: statStyle });
    leftText.anchor.set(0, 0);
    leftText.x = x;
    leftText.y = y;
    parent.addChild(leftText);

    const rightText = new Text({ text: right, style: statStyle });
    rightText.anchor.set(0, 0);
    rightText.x = x + totalW / 2 + 12;
    rightText.y = y;
    parent.addChild(rightText);
  }

  // -------------------------------------------------------------------------
  // Wheel scrolling
  // -------------------------------------------------------------------------

  private _attachWheelListener(): void {
    this._wheelHandler = (e: WheelEvent) => {
      if (this._activeLeague !== 'NFL') return;
      const { height } = this._app.screen;
      const scrollAreaH = height - TITLE_BAR_H;
      const maxScroll = Math.max(0, this._listContentH - scrollAreaH + 40);
      this._scrollY = Math.max(-maxScroll, Math.min(0, this._scrollY - e.deltaY * 0.5));
      const { width } = this._app.screen;
      this._renderLeagueContent(width, height);
    };
    this._app.canvas.addEventListener('wheel', this._wheelHandler);
  }

  // -------------------------------------------------------------------------
  // Events overlay
  // -------------------------------------------------------------------------

  /**
   * Opens the VIEW EVENTS overlay for the given raid, showing its scoring
   * timeline grouped by game. Dismissed by clicking the dim-scrim or CLOSE.
   */
  private _openEventsOverlay(raid: RaidDefinition): void {
    if (this._eventsOverlay !== undefined) return;

    const { width, height } = this._app.screen;
    const overlay = new Container();
    this._eventsOverlay = overlay;

    // Dim scrim — click to dismiss
    const scrim = new Graphics();
    scrim.rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.72 });
    scrim.eventMode = 'static';
    scrim.cursor = 'pointer';
    scrim.on('pointertap', () => { this._closeEventsOverlay(); });
    overlay.addChild(scrim);

    // Panel
    const panelX = (width - EVENTS_OVERLAY_W) / 2;
    const panelY = (height - EVENTS_OVERLAY_H) / 2;

    const panel = new Graphics();
    panel
      .roundRect(panelX, panelY, EVENTS_OVERLAY_W, EVENTS_OVERLAY_H, 12)
      .fill(PANEL_BG)
      .stroke({ color: GOLD, width: 2 });
    panel.eventMode = 'static';
    panel.on('pointertap', (e) => { e.stopPropagation(); });
    overlay.addChild(panel);

    const accentBar = new Graphics();
    accentBar
      .roundRect(panelX + 2, panelY + 2, EVENTS_OVERLAY_W - 4, 6, 4)
      .fill(GOLD);
    overlay.addChild(accentBar);

    // Title
    const title = new Text({
      text: `NFL WEEK ${raid.week} — ${raid.date.toUpperCase()}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 3,
      }),
    });
    title.anchor.set(0.5, 0);
    title.x = panelX + EVENTS_OVERLAY_W / 2;
    title.y = panelY + 20;
    overlay.addChild(title);

    const subtitle = new Text({
      text: `${raid.gameCount} games  \u2022  ${raid.games.length} matchups  \u2022  Sunday slate`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x8888aa,
        letterSpacing: 1,
      }),
    });
    subtitle.anchor.set(0.5, 0);
    subtitle.x = panelX + EVENTS_OVERLAY_W / 2;
    subtitle.y = panelY + 42;
    overlay.addChild(subtitle);

    // Build scoring summary per game from the correct week's timeline
    const timeline = timelineForWeek(raid.week);

    const countByGame = new Map<string, number>();
    const tdCountByGame = new Map<string, number>();
    for (const play of timeline) {
      countByGame.set(play.gameId, (countByGame.get(play.gameId) ?? 0) + 1);
      if (play.targetsBoss) {
        tdCountByGame.set(play.gameId, (tdCountByGame.get(play.gameId) ?? 0) + 1);
      }
    }

    const playersByGame = new Map<string, Set<string>>();
    for (const play of timeline) {
      if (!play.targetsBoss) continue;
      const player = playerByIdAnyWeek(play.playerId, raid.week);
      if (player === undefined) continue;
      const set = playersByGame.get(play.gameId) ?? new Set<string>();
      set.add(player.name);
      playersByGame.set(play.gameId, set);
    }

    const GAME_MAP: Record<string, string> = {};
    for (const game of raid.games) {
      // Use the game string as both key and display (e.g. "TB@ATL")
      // Map to a simplified gameId format matching the timeline (g1, g2 ...) is
      // not directly available here — match by index within raid.games
      GAME_MAP[game] = game;
    }

    const COL_W = (EVENTS_OVERLAY_W - 56) / 2;
    const ROW_H = 66;
    const startX = panelX + 20;
    const startY = panelY + 68;

    // Build gameId lookup: timeline uses g1, g2 etc. Map raid.games by position.
    // The timeline gameIds are sequential (g1 = games[0], g2 = games[1], ...).
    const gameIdForIndex = (i: number): string => `g${i + 1}`;

    for (let i = 0; i < raid.games.length; i++) {
      const game = raid.games[i];
      if (game === undefined) continue;
      const gameId = gameIdForIndex(i);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cellX = startX + col * (COL_W + 16);
      const cellY = startY + row * ROW_H;

      // Only render cells that fit in the panel
      if (cellY + ROW_H > panelY + EVENTS_OVERLAY_H - 60) continue;

      const cellBg = new Graphics();
      cellBg
        .roundRect(cellX, cellY, COL_W, ROW_H - 6, 6)
        .fill(0x111128)
        .stroke({ color: PANEL_BORDER, width: 1 });
      overlay.addChild(cellBg);

      const matchupText = new Text({
        text: game,
        style: new TextStyle({
          fontFamily: 'Arial Black, sans-serif',
          fontSize: 12,
          fontWeight: 'bold',
          fill: 0xffffff,
          letterSpacing: 1,
        }),
      });
      matchupText.anchor.set(0, 0);
      matchupText.x = cellX + 8;
      matchupText.y = cellY + 6;
      overlay.addChild(matchupText);

      const plays = countByGame.get(gameId) ?? 0;
      const tds = tdCountByGame.get(gameId) ?? 0;
      const statsText = new Text({
        text: `${plays} events  \u2022  ${tds} TDs`,
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 10,
          fill: GOLD_DIM,
          letterSpacing: 1,
        }),
      });
      statsText.anchor.set(0, 0);
      statsText.x = cellX + 8;
      statsText.y = cellY + 22;
      overlay.addChild(statsText);

      const scorers = Array.from(playersByGame.get(gameId) ?? []).slice(0, 3);
      const scorersText = new Text({
        text: scorers.length > 0 ? scorers.join('  \u00b7  ') : 'No draftable scorers',
        style: new TextStyle({
          fontFamily: 'Arial, sans-serif',
          fontSize: 10,
          fill: 0x8888aa,
          letterSpacing: 0,
        }),
      });
      scorersText.anchor.set(0, 0);
      scorersText.x = cellX + 8;
      scorersText.y = cellY + 38;
      overlay.addChild(scorersText);
    }

    // CLOSE button
    const closeBtnW = 120;
    const closeBtnH = 34;
    const closeBtnX = panelX + (EVENTS_OVERLAY_W - closeBtnW) / 2;
    const closeBtnY = panelY + EVENTS_OVERLAY_H - closeBtnH - 14;

    const closeBg = new Graphics();
    closeBg
      .roundRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH, 6)
      .fill(0x0a0a0f)
      .stroke({ color: GOLD_DIM, width: 1 });
    closeBg.eventMode = 'static';
    closeBg.cursor = 'pointer';
    closeBg.on('pointerover', () => {
      closeBg.clear();
      closeBg.roundRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH, 6).fill(0x14141f).stroke({ color: GOLD, width: 1 });
    });
    closeBg.on('pointerout', () => {
      closeBg.clear();
      closeBg.roundRect(closeBtnX, closeBtnY, closeBtnW, closeBtnH, 6).fill(0x0a0a0f).stroke({ color: GOLD_DIM, width: 1 });
    });
    closeBg.on('pointertap', (e) => {
      e.stopPropagation();
      this._closeEventsOverlay();
    });
    overlay.addChild(closeBg);

    const closeLabel = new Text({
      text: 'CLOSE',
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 12,
        fontWeight: 'bold',
        fill: GOLD_DIM,
        letterSpacing: 2,
      }),
    });
    closeLabel.anchor.set(0.5, 0.5);
    closeLabel.x = closeBtnX + closeBtnW / 2;
    closeLabel.y = closeBtnY + closeBtnH / 2;
    closeLabel.eventMode = 'none';
    overlay.addChild(closeLabel);

    this.container.addChild(overlay);
  }

  /** Removes the events overlay from the scene. */
  private _closeEventsOverlay(): void {
    if (this._eventsOverlay === undefined) return;
    this.container.removeChild(this._eventsOverlay);
    this._eventsOverlay.destroy({ children: true });
    this._eventsOverlay = undefined;
  }

  // -------------------------------------------------------------------------
  // Tab switching
  // -------------------------------------------------------------------------

  private _setActiveLeague(league: RaidLeague): void {
    if (this._activeLeague === league) return;
    this._activeLeague = league;
    this._scrollY = 0;

    // Redraw all tab pills and labels
    const { width } = this._app.screen;
    const totalTabsW = LEAGUES.length * TAB_W + (LEAGUES.length - 1) * TAB_GAP;
    const tabsStartX = (width - totalTabsW) / 2;
    const tabY = (TITLE_BAR_H - TAB_H) / 2;

    for (let i = 0; i < LEAGUES.length; i++) {
      const l = LEAGUES[i];
      if (l === undefined) continue;
      const tabX = tabsStartX + i * (TAB_W + TAB_GAP);
      const gfx = this._tabGfx.get(l);
      const lbl = this._tabLabels.get(l);
      if (gfx !== undefined) this._drawTab(gfx, tabX, tabY, l);
      if (lbl !== undefined) {
        lbl.style.fill = l === this._activeLeague ? 0x0a0a0f : 0x8888aa;
      }
    }

    const { height } = this._app.screen;
    this._renderLeagueContent(width, height);
  }

  // -------------------------------------------------------------------------
  // Interaction
  // -------------------------------------------------------------------------

  private _onEnterRaid(raid: RaidDefinition): void {
    if (this._manager === undefined) return;
    import('./choose-hero-scene').then(({ ChooseHeroScene }) => {
      if (this._manager === undefined) return;
      this._manager.replace(new ChooseHeroScene(this._app, raid));
    }).catch(() => {
      // No-op on import failure
    });
  }

  private _onBack(): void {
    if (this._manager === undefined) return;
    import('./main-menu-scene').then(({ MainMenuScene }) => {
      if (this._manager === undefined) return;
      this._manager.replace(new MainMenuScene(this._app));
    }).catch(() => {
      // No-op on import failure
    });
  }
}
