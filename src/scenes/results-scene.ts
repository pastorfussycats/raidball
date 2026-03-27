/**
 * @file results-scene.ts
 * RaidBall — Post-raid Results Scene.
 *
 * Displays a full-screen breakdown of the raid outcome:
 *   - RAID COMPLETE / RAID FAILED banner
 *   - Time elapsed
 *   - Player FP and RP
 *   - Per-raider FP / RP / kill shot / CHEST table
 *   - Reward summary (FP cash payout + RP chest tier)
 *   - "COLLECT" button back to the main menu
 *
 * Chest tier labels (RP rank):
 *   Rank 1 → 🥇 Legendary Chest
 *   Rank 2 → 🥈 Rare Chest
 *   Rank 3 → 🥉 Rare Chest
 *   Rank 4 → 🏆 Common Chest
 *   Rank 5 → 🏆 Common Chest
 *
 * Trophy emoji (FP rank):
 *   All top-5 get a trophy: 🥇🥈🥉 for ranks 1–3, 🏆 for ranks 4–5.
 *
 * On a failed raid (ALL_HEROES_DEAD):
 *   - CHEST column is shown with all `-` entries.
 *   - No cash payout or chest awarded to the player.
 *   - COLLECT button goes straight to MainMenuScene.
 *
 * Implements:
 *   - design/gdd/raid-arena.md §3.4 (Dual Point System — post-raid display)
 *   - design/gdd/raid-arena.md §3.6 (Loot / reward formula)
 *
 * @example
 * ```ts
 * const results: RaidResults = { ... };
 * manager.replace(new ResultsScene(app, results));
 * ```
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { MainMenuScene } from './main-menu-scene';
import { awardXp } from '../data/hero-progression';
import { addWinnings } from '../data/wallet';
import { addGold } from '../data/gold';

// ---------------------------------------------------------------------------
// RaidResults — data bag passed from RaidArenaScene
// ---------------------------------------------------------------------------

/** Per-raider summary built at raid end. */
export interface RaiderResult {
  /** Display label (position abbreviation or hero label). */
  readonly label: string;
  /** Full display name. */
  readonly displayName: string;
  /** Row the raider occupied. */
  readonly row: 'MELEE' | 'RANGED';
  /** Whether this was the player-controlled hero. */
  readonly isPlayer: boolean;
  /** Total FP accumulated during the raid. */
  readonly fightPoints: number;
  /** Total RP accumulated during the raid. */
  readonly raidPoints: number;
  /** Kill shots landed (MobDeathEvent kill shots). */
  readonly killShotsTotal: number;
  /** Number of deaths. */
  readonly deathCount: number;
}

/** Full raid outcome passed to ResultsScene. */
export interface RaidResults {
  /** Whether the boss was defeated or all heroes died. */
  readonly outcome: 'BOSS_DEFEATED' | 'ALL_HEROES_DEAD';
  /** Real-time seconds elapsed (unscaled). */
  readonly elapsedSeconds: number;
  /** Fight Points for the player hero. */
  readonly playerFp: number;
  /** Raid Points for the player hero. */
  readonly playerRp: number;
  /** All raider summaries, ordered by heroIndex ascending. */
  readonly raiders: readonly RaiderResult[];
  /** Name of the hero the player used in this raid. */
  readonly heroName?: string;
  /** ID of the hero (for progression tracking). */
  readonly heroId?: string;
}

// ---------------------------------------------------------------------------
// Chest / trophy reward tables
// ---------------------------------------------------------------------------

/**
 * Chest tier labels keyed by 1-based RP rank (indices 0–4 = ranks 1–5).
 * Ranks 1–5 earn a chest; all others earn nothing.
 */
const RP_CHEST_LABELS: readonly string[] = [
  '🥇 Legendary Chest',
  '🥈 Rare Chest',
  '🥉 Rare Chest',
  '🏆 Common Chest',
  '🏆 Common Chest',
];

/**
 * Trophy prefixes keyed by 1-based FP rank (indices 0–4 = ranks 1–5).
 * Displayed in the rank column of the raider table.
 */
const FP_RANK_TROPHIES: readonly string[] = ['🥇', '🥈', '🥉', '🏆', '🏆'];

/** FP Top-5 cash payouts (entry fee = $10, pot = $200). */
const FP_PAYOUTS: readonly number[] = [80, 40, 20, 15, 10];

/**
 * Gold rewards for ALL 20 raiders based on RP rank (1-based index).
 * Rank 1 = 100 gold, scales down to rank 20 = 5 gold.
 */
const RP_GOLD_REWARDS: readonly number[] = [
  100, 85, 70, 60, 50, 42, 36, 30, 26, 22,
  18, 16, 14, 12, 10, 9, 8, 7, 6, 5,
];

/** Chest emoji icons by tier. */
const CHEST_ICONS: Record<string, string> = {
  LEGENDARY: '🏆',
  RARE: '💎',
  COMMON: '📦',
};

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

const BG_COLOR = 0x0a0a0f;
const GOLD = 0xffd700;
const GOLD_DIM = 0xb8960c;
const PANEL_BG = 0x0d0d1a;
const PANEL_BORDER = 0x222244;
const WIN_COLOR = GOLD;
const FAIL_COLOR = 0xff2222;
const TABLE_ROW_HEIGHT = 16;
const TABLE_LABEL_W = 100;
/** Width for standard numeric columns (FP, RP, KILLS). */
const TABLE_COL_W = 50;
/** Width for the PAYOUT column. */
const TABLE_PAYOUT_W = 60;
/** Width for the CASH column — prominent money display. */
const TABLE_CASH_W = 70;
/** Width for the REWARDS column — gold + xp + chest icon. */
const TABLE_REWARDS_W = 110;
const PANEL_PADDING = 10;
const CONTINUE_BTN_W = 220;
const CONTINUE_BTN_H = 52;
const MAX_RAIDERS_SHOWN = 20;

/** Duration in seconds for the COLLECT button pulse animation. */
const COLLECT_PULSE_PERIOD = 1.2;

/** XP bar width. */
const XP_BAR_W = 340;

/** XP bar height. */
const XP_BAR_H = 14;

/** XP bar background color. */
const XP_BAR_BG = 0x111122;

/** XP bar fill color. */
const XP_BAR_FILL = 0x4488ff;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Return the chest label string for a 1-based RP rank, or `'-'` if unranked.
 *
 * @param rank - 1-based rank (1 = best). Returns '-' for rank > 5 or rank <= 0.
 */
function chestLabelForRpRank(rank: number): string {
  if (rank < 1 || rank > RP_CHEST_LABELS.length) return '-';
  return RP_CHEST_LABELS[rank - 1] ?? '-';
}

/**
 * Return the trophy prefix for a 1-based FP rank, or `''` if unranked (> 5).
 *
 * @param rank - 1-based rank. Returns '' for rank > 5 or rank <= 0.
 */
function trophyForFpRank(rank: number): string {
  if (rank < 1 || rank > FP_RANK_TROPHIES.length) return '';
  return FP_RANK_TROPHIES[rank - 1] ?? '';
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export class ResultsScene implements IScene {
  readonly name = 'ResultsScene';
  readonly container: Container;

  private readonly _app: Application;
  private readonly _results: RaidResults;
  private _manager: ISceneManager | undefined;

  // ---- animation state ----

  /** Age counter (seconds) driving the COLLECT button pulse. */
  private _animAge: number = 0;

  /** Reference to the COLLECT button label Text node (set in _buildContinueButton). */
  private _collectLabel: Text | undefined;

  /**
   * @param app     - The PixiJS Application instance.
   * @param results - Raid outcome data built by RaidArenaScene at raid end.
   *
   * @example
   * ```ts
   * manager.replace(new ResultsScene(app, raidResults));
   * ```
   */
  constructor(app: Application, results: RaidResults) {
    this._app = app;
    this._results = results;
    this.container = new Container();
  }

  // -------------------------------------------------------------------------
  // IScene lifecycle
  // -------------------------------------------------------------------------

  init(manager: ISceneManager): void {
    this._manager = manager;
    this._build();
  }

  /**
   * Advances the COLLECT button pulse animation each frame.
   *
   * @param deltaSeconds - Elapsed time since the last frame in seconds.
   */
  update(deltaSeconds: number): void {
    if (this._collectLabel === undefined) return;

    this._animAge += deltaSeconds;

    // Sine-wave scale pulse: oscillates between 0.95 and 1.05.
    const t = (Math.sin((this._animAge / COLLECT_PULSE_PERIOD) * Math.PI * 2) + 1) / 2;
    const scale = 0.95 + t * 0.10;
    this._collectLabel.scale.set(scale);
  }

  destroy(): void {
    this.container.destroy({ children: true });
  }

  // -------------------------------------------------------------------------
  // Build
  // -------------------------------------------------------------------------

  private _build(): void {
    const { width, height } = this._app.screen;
    const cx = width / 2;
    let cursorY = 0;

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(BG_COLOR);
    this.container.addChild(bg);

    // ── Banner ──────────────────────────────────────────────────────────────
    const win = this._results.outcome === 'BOSS_DEFEATED';
    const bannerText = win ? 'RAID COMPLETE' : 'RAID FAILED';
    const bannerColor = win ? WIN_COLOR : FAIL_COLOR;

    const banner = new Text({
      text: bannerText,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 52,
        fontWeight: 'bold',
        fill: bannerColor,
        dropShadow: true,
      }),
    });
    banner.anchor.set(0.5, 0);
    banner.x = cx;
    banner.y = 28;
    this.container.addChild(banner);

    cursorY = banner.y + banner.height + 12;

    // ── Time / FP / RP summary ──────────────────────────────────────────────
    const secs = Math.floor(this._results.elapsedSeconds);
    const mm = Math.floor(secs / 60).toString();
    const ss = (secs % 60).toString().padStart(2, '0');

    const summary = new Text({
      text: `Time: ${mm}:${ss}   |   FP: ${this._results.playerFp}   |   RP: ${this._results.playerRp}`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 20,
        fill: 0xdddddd,
      }),
    });
    summary.anchor.set(0.5, 0);
    summary.x = cx;
    summary.y = cursorY;
    this.container.addChild(summary);

    cursorY += summary.height + 16;

    // ── XP bar (mock meta-progression placeholder) ──────────────────────────
    cursorY = this._buildXpBar(cx, cursorY);
    cursorY += 16;

    // ── Player rewards summary ──────────────────────────────────────────────
    const fpSorted = [...this._results.raiders].sort((a, b) => b.fightPoints - a.fightPoints);
    const rpSorted = [...this._results.raiders].sort((a, b) => b.raidPoints - a.raidPoints);
    const playerFpRank = fpSorted.findIndex((r) => r.isPlayer) + 1;
    const playerRpRank = rpSorted.findIndex((r) => r.isPlayer) + 1;

    // Cash payout: only on BOSS_DEFEATED and top-5 FP rank.
    const cashPayout =
      win && playerFpRank <= FP_PAYOUTS.length
        ? (FP_PAYOUTS[playerFpRank - 1] ?? 0)
        : 0;

    // Chest label: always show — '-' if not top-5 RP or raid failed.
    const chestLabel = win ? chestLabelForRpRank(playerRpRank) : '-';

    // Credit winnings to wallet.
    if (cashPayout > 0) {
      addWinnings(cashPayout);
    }

    // Credit gold ALWAYS (win or lose) based on RP rank.
    const playerGold = playerRpRank <= RP_GOLD_REWARDS.length
      ? (RP_GOLD_REWARDS[playerRpRank - 1] ?? 5)
      : 5;
    addGold(playerGold);

    cursorY = this._buildRewardSummary(cx, cursorY, playerFpRank, playerRpRank, cashPayout, chestLabel, win);
    cursorY += 14;

    // ── Raider table ─────────────────────────────────────────────────────────
    cursorY = this._buildRaiderTable(cx, cursorY, win);

    cursorY += 20;

    // ── Continue button — pinned to bottom of screen so it's always reachable ──
    const btnY = Math.max(cursorY, height - CONTINUE_BTN_H - 20);
    this._buildContinueButton(cx, btnY);
  }

  // -------------------------------------------------------------------------
  // Reward summary panel
  // -------------------------------------------------------------------------

  /**
   * Builds the player reward summary panel showing FP rank / payout and
   * RP rank / chest. The CHEST cell is always rendered; it shows '-' on a
   * failed raid.
   *
   * @param cx           - Horizontal center x.
   * @param startY       - Top y of the panel.
   * @param fpRank       - Player's 1-based FP rank among all raiders.
   * @param rpRank       - Player's 1-based RP rank among all raiders.
   * @param cashPayout   - Dollar amount awarded (0 if none).
   * @param chestLabel   - Chest tier string or '-'.
   * @param win          - Whether the raid succeeded.
   * @returns Y position immediately below the panel.
   */
  private _buildRewardSummary(
    cx: number,
    startY: number,
    fpRank: number,
    rpRank: number,
    cashPayout: number,
    chestLabel: string,
    win: boolean,
  ): number {
    const rewardW = 420;
    const rewardH = 64;
    const rewardBg = new Graphics();
    rewardBg
      .roundRect(cx - rewardW / 2, startY, rewardW, rewardH, 6)
      .fill({ color: 0x0d1a0d, alpha: 1 })
      .stroke({ color: win ? 0x228833 : 0x442222, width: 1 });
    this.container.addChild(rewardBg);

    // FP rank line
    const fpTrophy = trophyForFpRank(fpRank);
    const fpLine =
      cashPayout > 0
        ? `${fpTrophy} FP Rank: #${fpRank}  →  $${cashPayout} PAYOUT`
        : `FP Rank: #${fpRank}`;

    const fpRewardText = new Text({
      text: fpLine,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fill: cashPayout > 0 ? 0x55ff88 : 0xaaccaa,
        lineHeight: 20,
      }),
    });
    fpRewardText.anchor.set(0.5, 0);
    fpRewardText.x = cx;
    fpRewardText.y = startY + 10;
    this.container.addChild(fpRewardText);

    // RP / CHEST line — always rendered
    const chestLine =
      chestLabel !== '-'
        ? `RP Rank: #${rpRank}  →  ${chestLabel}`
        : `RP Rank: #${rpRank}  →  -`;

    const chestColor = chestLabel !== '-' ? 0x88ccff : 0x778899;

    const chestRewardText = new Text({
      text: chestLine,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 14,
        fill: chestColor,
        lineHeight: 20,
      }),
    });
    chestRewardText.anchor.set(0.5, 0);
    chestRewardText.x = cx;
    chestRewardText.y = startY + 10 + fpRewardText.height + 4;
    this.container.addChild(chestRewardText);

    return startY + rewardH;
  }

  // -------------------------------------------------------------------------
  // XP bar (mock meta-progression placeholder)
  // -------------------------------------------------------------------------

  /**
   * Builds a mock XP bar row to hint at the meta-progression system.
   * The bar fill is derived from the raid's RP totals.
   *
   * @param cx      - Horizontal center x.
   * @param startY  - Top y for the bar block.
   * @returns The y position immediately below this element.
   */
  private _buildXpBar(cx: number, startY: number): number {
    const barX = cx - XP_BAR_W / 2;
    const heroId = this._results.heroId ?? 'warrior';
    const heroName = this._results.heroName ?? 'Hero';

    // Award XP from this raid's RP (1:1 RP → XP).
    const rpEarned = Math.round(this._results.playerRp);
    const { before, after, levelsGained } = awardXp(heroId, rpEarned);

    // "HERO NAME — LEVEL UP PROGRESS" label
    const label = new Text({
      text: `${heroName.toUpperCase()} — LEVEL UP PROGRESS`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: 0x556677,
        letterSpacing: 2,
      }),
    });
    label.anchor.set(0.5, 0);
    label.x = cx;
    label.y = startY;
    this.container.addChild(label);

    // "+N XP earned" line
    const xpEarnedLabel = new Text({
      text: `+${rpEarned} XP earned this raid`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 11,
        fill: XP_BAR_FILL,
      }),
    });
    xpEarnedLabel.anchor.set(0.5, 0);
    xpEarnedLabel.x = cx;
    xpEarnedLabel.y = startY + label.height + 2;
    this.container.addChild(xpEarnedLabel);

    const barTop = startY + label.height + xpEarnedLabel.height + 8;

    // Level number on the LEFT — current level
    const levelLeft = new Text({
      text: `Lv ${after.level}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: levelsGained > 0 ? GOLD : 0x88aacc,
      }),
    });
    levelLeft.anchor.set(1, 0.5);
    levelLeft.x = barX - 8;
    levelLeft.y = barTop + XP_BAR_H / 2;
    this.container.addChild(levelLeft);

    // Level number on the RIGHT — next level
    const levelRight = new Text({
      text: `Lv ${after.level + 1}`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: 0x556677,
      }),
    });
    levelRight.anchor.set(0, 0.5);
    levelRight.x = barX + XP_BAR_W + 8;
    levelRight.y = barTop + XP_BAR_H / 2;
    this.container.addChild(levelRight);

    // Bar background track
    const track = new Graphics();
    track
      .roundRect(barX, barTop, XP_BAR_W, XP_BAR_H, 4)
      .fill(XP_BAR_BG)
      .stroke({ color: 0x223344, width: 1 });
    this.container.addChild(track);

    // Bar fill — driven by AFTER progress
    const ratio = after.xpToNextLevel > 0 ? after.xpIntoLevel / after.xpToNextLevel : 0;
    if (ratio > 0) {
      const fill = new Graphics();
      fill
        .roundRect(barX + 1, barTop + 1, Math.max(8, (XP_BAR_W - 2) * ratio), XP_BAR_H - 2, 3)
        .fill(XP_BAR_FILL);
      this.container.addChild(fill);
    }

    // XP count inside bar
    const rpLabel = new Text({
      text: `${after.xpIntoLevel} / ${after.xpToNextLevel} XP`,
      style: new TextStyle({
        fontFamily: 'Arial, sans-serif',
        fontSize: 10,
        fill: 0xaaccdd,
      }),
    });
    rpLabel.anchor.set(0.5, 0.5);
    rpLabel.x = cx;
    rpLabel.y = barTop + XP_BAR_H / 2;
    this.container.addChild(rpLabel);

    // LEVEL UP celebration
    if (levelsGained > 0) {
      const lvUpBanner = new Text({
        text: `⬆ LEVEL UP! Lv ${before.level} → Lv ${after.level} ⬆`,
        style: new TextStyle({
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: 16,
          fontWeight: 'bold',
          fill: GOLD,
          dropShadow: true,
        }),
      });
      lvUpBanner.anchor.set(0.5, 0);
      lvUpBanner.x = cx;
      lvUpBanner.y = barTop + XP_BAR_H + 6;
      this.container.addChild(lvUpBanner);

      return barTop + XP_BAR_H + 30;
    }

    return barTop + XP_BAR_H + 4;
  }

  // -------------------------------------------------------------------------
  // Raider table
  // -------------------------------------------------------------------------

  /**
   * Build the per-raider performance table.
   * Columns: # | RAIDER | FP | RP | KILLS | PAYOUT | CHEST
   *
   * The CHEST column is always rendered. On a failed raid all CHEST cells
   * show '-'. On a win, the top-5 RP raiders get their tier label.
   *
   * Trophy emoji (#🥇🥈🥉🏆) appear in the rank column for the top-5 FP raiders.
   *
   * @param cx      - Horizontal center x.
   * @param startY  - Top y of the table.
   * @param win     - Whether the raid succeeded (affects chest award logic).
   * @returns Y position after the table (for the next element).
   */
  private _buildRaiderTable(cx: number, startY: number, win: boolean): number {
    // Pre-compute rank lookups (by sorted position index, not heroIndex).
    // fpRankOf[i] = 1-based FP rank of raiders[i] in the ORIGINAL array.
    const fpSorted = [...this._results.raiders]
      .map((r, i) => ({ r, i }))
      .sort((a, b) => b.r.fightPoints - a.r.fightPoints);

    const rpSorted = [...this._results.raiders]
      .map((r, i) => ({ r, i }))
      .sort((a, b) => b.r.raidPoints - a.r.raidPoints);

    // Maps from original raider index → 1-based rank.
    const fpRankMap = new Map<number, number>();
    const rpRankMap = new Map<number, number>();
    fpSorted.forEach(({ i }, rank) => fpRankMap.set(i, rank + 1));
    rpSorted.forEach(({ i }, rank) => rpRankMap.set(i, rank + 1));

    // Table rows: sorted by FP descending, top 20.
    const sorted = fpSorted.slice(0, MAX_RAIDERS_SHOWN);

    // Table geometry: # | RAIDER | FP | RP | KILLS | PAYOUT | CHEST
    const rankColW = 22;
    const tableW =
      PANEL_PADDING * 2 +
      rankColW +
      TABLE_LABEL_W +
      TABLE_COL_W * 3 +   // FP + RP + KILLS
      TABLE_CASH_W +
      TABLE_REWARDS_W;

    const tableX = cx - tableW / 2;
    let cursorY = startY;

    const tableH = PANEL_PADDING * 2 + TABLE_ROW_HEIGHT * (sorted.length + 1);

    const panelBg = new Graphics();
    panelBg
      .roundRect(tableX, cursorY, tableW, tableH, 4)
      .fill(PANEL_BG)
      .stroke({ color: PANEL_BORDER, width: 1 });
    this.container.addChild(panelBg);

    cursorY += PANEL_PADDING;

    // ── Header row ──────────────────────────────────────────────────────────
    const headers = ['#', 'RAIDER', 'FP', 'RP', 'KILLS', '💰 CASH', 'REWARDS'];
    const colXs = this._tableColXs(tableX, rankColW);

    for (let c = 0; c < headers.length; c++) {
      const isLeftAlign = c <= 1;
      const txt = new Text({
        text: headers[c] ?? '',
        style: new TextStyle({
          fontFamily: 'Arial',
          fontSize: 10,
          fill: GOLD_DIM,
          letterSpacing: 1,
        }),
      });
      txt.anchor.set(isLeftAlign ? 0 : 0.5, 0);
      txt.x = colXs[c] ?? tableX;
      txt.y = cursorY;
      this.container.addChild(txt);
    }

    cursorY += TABLE_ROW_HEIGHT;

    // Separator
    const sep = new Graphics();
    sep.moveTo(tableX + 4, cursorY - 3)
      .lineTo(tableX + tableW - 4, cursorY - 3);
    sep.stroke({ color: PANEL_BORDER, width: 1 });
    this.container.addChild(sep);

    // ── Data rows ────────────────────────────────────────────────────────────
    for (let displayRank = 0; displayRank < sorted.length; displayRank++) {
      const entry = sorted[displayRank];
      if (entry === undefined) continue;

      const { r: raider, i: origIdx } = entry;
      const isPlayer = raider.isPlayer;

      const fpRank = fpRankMap.get(origIdx) ?? (displayRank + 1);
      const rpRank = rpRankMap.get(origIdx) ?? 99;

      // Cash payout: only on win, top-5 FP.
      const payout = win && fpRank <= FP_PAYOUTS.length ? (FP_PAYOUTS[fpRank - 1] ?? 0) : 0;

      // Gold reward: ALL raiders ALWAYS get gold based on RP rank (win or lose).
      const goldReward = rpRank <= RP_GOLD_REWARDS.length ? (RP_GOLD_REWARDS[rpRank - 1] ?? 5) : 5;

      // Chest: only on win, top-5 RP. Show icon + tier.
      const chestTier = rpRank <= 1 ? 'LEGENDARY' : rpRank <= 3 ? 'RARE' : rpRank <= 5 ? 'COMMON' : '';
      const chestIcon = chestTier !== '' ? (CHEST_ICONS[chestTier] ?? '') : '';
      const chest = win ? (chestIcon !== '' ? `${chestIcon} ${chestLabelForRpRank(rpRank).replace(/^[^\s]+\s/, '')}` : '-') : '-';

      // Trophy prefix for the rank column.
      const trophy = trophyForFpRank(fpRank);
      const rankLabel = trophy !== '' ? `${trophy}${fpRank}` : `${fpRank}`;

      const rowColor = isPlayer ? GOLD : 0xaaaacc;

      // Alternating row background.
      if (displayRank % 2 === 1) {
        const rowBg = new Graphics();
        rowBg
          .rect(tableX + 2, cursorY - 1, tableW - 4, TABLE_ROW_HEIGHT)
          .fill({ color: 0x111128, alpha: 0.5 });
        this.container.addChild(rowBg);
      }

      // Player gold left-border highlight.
      if (isPlayer) {
        const highlight = new Graphics();
        highlight
          .rect(tableX, cursorY - 1, 3, TABLE_ROW_HEIGHT)
          .fill(GOLD);
        this.container.addChild(highlight);
      }

      // CASH column: prominent money display for top-5 FP
      const cashStr = payout > 0 ? `$${payout}` : '-';

      // REWARDS column: gold + xp + chest icon
      const xpEarned = Math.round(raider.raidPoints);
      const rewardParts: string[] = [];
      if (goldReward > 0) rewardParts.push(`${goldReward}g`);
      if (xpEarned > 0) rewardParts.push(`${xpEarned}xp`);
      const chestEmoji = chestIcon !== '' ? ` ${chestIcon}` : '';
      const rewardsStr = rewardParts.length > 0 ? `${rewardParts.join(' ')}${chestEmoji}` : `-${chestEmoji}`;

      const values = [
        rankLabel,
        raider.displayName.length > 14 ? raider.displayName.slice(0, 13) + '…' : raider.displayName,
        raider.fightPoints.toString(),
        raider.raidPoints.toString(),
        raider.killShotsTotal.toString(),
        cashStr,
        rewardsStr,
      ];

      for (let c = 0; c < values.length; c++) {
        const isLeftAlign = c <= 1;
        let fillColor = rowColor;

        if (c === 5) {
          // CASH column — bright green for money winners, scaled by amount
          if (payout >= 40) fillColor = 0x44ff66; // big winners — bright green
          else if (payout > 0) fillColor = 0x55ff88; // smaller winners — green
          else fillColor = 0x444455; // no cash — dim
        } else if (c === 6) {
          // REWARDS column — gold tint
          fillColor = goldReward > 0 ? GOLD_DIM : rowColor;
        }

        // Cash column gets bigger bold font for winners
        const isCashWinner = c === 5 && payout > 0;
        const fontSize = isCashWinner ? (payout >= 40 ? 13 : 12) : 11;
        const fontWeight = isCashWinner ? 'bold' : 'normal';
        const fontFamily = isCashWinner ? 'Arial Black, Arial, sans-serif' : 'Arial';

        const txt = new Text({
          text: values[c] ?? '',
          style: new TextStyle({ fontFamily, fontSize, fontWeight: fontWeight as 'bold' | 'normal', fill: fillColor }),
        });
        txt.anchor.set(isLeftAlign ? 0 : 0.5, 0);
        txt.x = colXs[c] ?? tableX;
        txt.y = cursorY;
        this.container.addChild(txt);
      }

      cursorY += TABLE_ROW_HEIGHT;
    }

    return cursorY + PANEL_PADDING;
  }

  /**
   * Calculate the X anchor positions for each table column.
   *
   * Column order: # | RAIDER | FP | RP | KILLS | PAYOUT | CHEST
   * Left-aligned columns (0, 1) receive left-edge X.
   * Centre-aligned columns (2+) receive centre X.
   *
   * @param tableX   - Left edge of the table panel.
   * @param rankColW - Width allocated to the rank (#) column.
   * @returns Array of X positions, one per column.
   */
  private _tableColXs(tableX: number, rankColW: number): number[] {
    const rankCol = tableX + PANEL_PADDING;
    const nameCol = rankCol + rankColW;
    const dataStart = nameCol + TABLE_LABEL_W;

    // Centers for the numeric columns.
    const fpCx    = dataStart + TABLE_COL_W * 0 + TABLE_COL_W / 2;
    const rpCx    = dataStart + TABLE_COL_W * 1 + TABLE_COL_W / 2;
    const killsCx = dataStart + TABLE_COL_W * 2 + TABLE_COL_W / 2;
    const cashCx = dataStart + TABLE_COL_W * 3 + TABLE_CASH_W / 2;
    const rewardsCx = dataStart + TABLE_COL_W * 3 + TABLE_CASH_W + TABLE_REWARDS_W / 2;

    return [rankCol, nameCol, fpCx, rpCx, killsCx, cashCx, rewardsCx];
  }

  // -------------------------------------------------------------------------
  // Continue button
  // -------------------------------------------------------------------------

  /**
   * Builds the COLLECT button. Navigates directly to MainMenuScene on tap.
   * Stores a reference to the label Text for the pulse animation in update().
   *
   * @param cx - Horizontal center x.
   * @param y  - Top y of the button.
   */
  private _buildContinueButton(cx: number, y: number): void {
    const btnX = cx - CONTINUE_BTN_W / 2;

    const btnBg = new Graphics();
    btnBg
      .rect(btnX, y, CONTINUE_BTN_W, CONTINUE_BTN_H)
      .fill(0x1a1a2e)
      .stroke({ color: GOLD, width: 2 });
    btnBg.eventMode = 'static';
    btnBg.cursor = 'pointer';
    this.container.addChild(btnBg);

    const btnLabel = new Text({
      text: 'COLLECT',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 22,
        fontWeight: 'bold',
        fill: GOLD,
      }),
    });
    btnLabel.anchor.set(0.5, 0.5);
    btnLabel.x = cx;
    btnLabel.y = y + CONTINUE_BTN_H / 2;
    this.container.addChild(btnLabel);

    // Store for pulse animation in update().
    this._collectLabel = btnLabel;

    btnBg.on('pointertap', () => {
      if (this._manager !== undefined) {
        this._manager.replace(new MainMenuScene(this._app));
      }
    });

    // Hover effects.
    btnBg.on('pointerover', () => {
      btnBg.tint = 0xddbb00;
    });
    btnBg.on('pointerout', () => {
      btnBg.tint = 0xffffff;
    });
  }
}
