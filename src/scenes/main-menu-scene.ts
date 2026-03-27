/**
 * @file main-menu-scene.ts
 * RaidBall — Main Menu Scene.
 *
 * Layout:
 *   - RAIDBALL title (top center) — animates scale-in on enter
 *   - Tagline subtitle beneath the title
 *   - Wallet section (prominent, shows cash balance)
 *   - CHOOSE RAID button (primary CTA)
 *   - HERO SHOP button
 *   - SETTINGS button
 */

import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { IScene, ISceneManager } from '../core/types';
import { ChooseRaidScene } from './choose-raid-scene';
import { HeroShopScene } from './hero-shop-scene';
import { getBalance, isBroke, resetAllProgression } from '../data/wallet';
import { getGold, resetGold } from '../data/gold';

// ---------------------------------------------------------------------------
// Layout constants
// ---------------------------------------------------------------------------

const BG_COLOR = 0x0a0a0f;
const GOLD = 0xffd700;
const PANEL_BG = 0x1a1a2e;
const PANEL_BORDER = 0x2a2a3e;
const BUTTON_W = 280;
const BUTTON_H = 56;
const BUTTON_RADIUS = 8;
const BUTTON_GAP = 16;
// Wallet balance is read from persistent store (src/data/wallet.ts)

/** Duration of the title scale-in animation in seconds. */
const TITLE_ANIM_DURATION = 0.45;

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export class MainMenuScene implements IScene {
  readonly name = 'MainMenuScene';
  readonly container: Container;

  private readonly _app: Application;
  private _manager: ISceneManager | undefined;

  /** Title text node — animated on enter. */
  private _titleText: Text | undefined;
  private _newBadge: Graphics | undefined;
  private _newBadgeLabel: Text | undefined;
  private _badgeBounceAge: number = 0;

  /** Elapsed time for the title entrance animation (seconds). */
  private _titleAnimAge: number = 0;

  /** Whether the title animation is still running. */
  private _titleAnimating: boolean = true;

  constructor(app: Application) {
    this._app = app;
    this.container = new Container();
  }

  init(manager: ISceneManager): void {
    this._manager = manager;
    this._build();
  }

  update(dt: number): void {
    if (!this._titleAnimating || this._titleText === undefined) return;
    this._titleAnimAge += dt;
    const t = Math.min(1, this._titleAnimAge / TITLE_ANIM_DURATION);
    // Ease out cubic: starts small and overshoots slightly before settling
    const ease = 1 - Math.pow(1 - t, 3);
    const scale = 0.55 + ease * 0.45;
    this._titleText.scale.set(scale);
    this._titleText.alpha = t;
    if (t >= 1) {
      this._titleAnimating = false;
      this._titleText.scale.set(1);
      this._titleText.alpha = 1;
    }

    // NEW badge bounce animation
    if (this._newBadge !== undefined && this._newBadgeLabel !== undefined) {
      this._badgeBounceAge += dt;
      const bounce = 1 + Math.sin(this._badgeBounceAge * 3) * 0.08;
      this._newBadge.scale.set(bounce);
      this._newBadgeLabel.scale.set(bounce);
    }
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

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill(BG_COLOR);
    this.container.addChild(bg);

    // Title: "RAIDBALL" — scale-in animation driven by update()
    const title = new Text({
      text: 'RAIDBALL',
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 64,
        fontWeight: 'bold',
        fill: GOLD,
        letterSpacing: 8,
        dropShadow: { color: GOLD, blur: 20, alpha: 0.6, distance: 0, angle: 0 },
      }),
    });
    title.anchor.set(0.5, 0);
    title.x = cx;
    title.y = 60;
    // Start hidden for the entrance animation
    title.scale.set(0.55);
    title.alpha = 0;
    this.container.addChild(title);
    this._titleText = title;

    // --- BUTTONS (middle section) ---
    const balance = getBalance();
    const broke = isBroke();
    let btnY = 200;

    this._buildMenuButton(cx, btnY, 'CHOOSE RAID', broke ? 0x555555 : GOLD, () => {
      if (broke) return;
      this._manager?.replace(new ChooseRaidScene(this._app));
    });
    btnY += BUTTON_H + BUTTON_GAP;

    this._buildMenuButton(cx, btnY, 'HERO SHOP', 0x8888aa, () => {
      this._manager?.replace(new HeroShopScene(this._app));
    });
    // "NEW" badge — top-right corner of button, angled
    const newBadge = new Text({
      text: 'NEW',
      style: new TextStyle({
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: 10,
        fontWeight: 'bold',
        fill: 0xffffff,
      }),
    });
    const badgePadX = 6;
    const badgePadY = 3;
    const badgeX = cx + BUTTON_W / 2 - 10;
    const badgeY = btnY - 14;
    const badgeBg = new Graphics();
    badgeBg
      .roundRect(badgeX, badgeY, newBadge.width + badgePadX * 2, newBadge.height + badgePadY * 2, 4)
      .fill(0xff2244);
    badgeBg.rotation = -0.15; // Slight angle
    badgeBg.pivot.set((newBadge.width + badgePadX * 2) / 2, (newBadge.height + badgePadY * 2) / 2);
    badgeBg.x = badgeX + (newBadge.width + badgePadX * 2) / 2;
    badgeBg.y = badgeY + (newBadge.height + badgePadY * 2) / 2;
    this.container.addChild(badgeBg);
    newBadge.anchor.set(0.5, 0.5);
    newBadge.x = badgeBg.x;
    newBadge.y = badgeBg.y;
    newBadge.rotation = -0.15;
    this.container.addChild(newBadge);
    // Store for bounce animation
    this._newBadge = badgeBg;
    this._newBadgeLabel = newBadge;

    btnY += BUTTON_H + BUTTON_GAP;

    this._buildMenuButton(cx, btnY, 'SETTINGS', 0x8888aa, () => {
      // Placeholder — coming soon
    });

    // --- WALLET (bottom section) ---
    const walletY = height - 160;
    const walletW = 300;
    const walletH = 70;
    const walletX = cx - walletW / 2;

    const walletPanel = new Graphics();
    walletPanel.roundRect(walletX, walletY, walletW, walletH, 10)
      .fill(PANEL_BG)
      .stroke({ color: GOLD, width: 2 });
    this.container.addChild(walletPanel);

    // Top Up + Withdraw mini buttons at top of wallet
    const miniBtnW = 80;
    const miniBtnH = 22;
    const miniBtnY = walletY - 28;

    for (const [label, offset] of [['TOP UP', -48], ['WITHDRAW', 48]] as const) {
      const mbX = cx + offset - miniBtnW / 2;
      const mbBg = new Graphics();
      mbBg.roundRect(mbX, miniBtnY, miniBtnW, miniBtnH, 4).fill(0x12121e).stroke({ color: 0x444466, width: 1 });
      mbBg.eventMode = 'static';
      mbBg.cursor = 'pointer';
      this.container.addChild(mbBg);

      const mbLabel = new Text({
        text: label,
        style: new TextStyle({ fontFamily: 'Arial', fontSize: 9, fontWeight: 'bold', fill: 0x8888aa, letterSpacing: 1 }),
      });
      mbLabel.anchor.set(0.5, 0.5);
      mbLabel.x = mbX + miniBtnW / 2;
      mbLabel.y = miniBtnY + miniBtnH / 2;
      this.container.addChild(mbLabel);

      mbBg.on('pointerover', () => { mbBg.tint = 0xcccccc; });
      mbBg.on('pointerout', () => { mbBg.tint = 0xffffff; });
    }

    // WALLET label
    const walletLabel = new Text({
      text: 'WALLET',
      style: new TextStyle({ fontFamily: 'Arial, sans-serif', fontSize: 11, fill: 0x8888aa, letterSpacing: 3 }),
    });
    walletLabel.anchor.set(0.5, 0);
    walletLabel.x = cx;
    walletLabel.y = walletY + 8;
    this.container.addChild(walletLabel);

    // Balance
    const cashText = new Text({
      text: `$${balance.toFixed(2)}   🪙 ${getGold()}g`,
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 26,
        fontWeight: 'bold',
        fill: broke ? 0xff4444 : 0x55ff88,
        letterSpacing: 1,
      }),
    });
    cashText.anchor.set(0.5, 0);
    cashText.x = cx;
    cashText.y = walletY + 26;
    this.container.addChild(cashText);

    // "OUT OF MONEY" + reset below wallet
    if (broke) {
      const brokeLabel = new Text({
        text: 'OUT OF MONEY',
        style: new TextStyle({ fontFamily: 'Arial Black', fontSize: 12, fontWeight: 'bold', fill: 0xff4444, letterSpacing: 2 }),
      });
      brokeLabel.anchor.set(0.5, 0);
      brokeLabel.x = cx;
      brokeLabel.y = walletY + walletH + 6;
      this.container.addChild(brokeLabel);

      const resetBtnW = 180;
      const resetBtnH = 30;
      const resetBtnX = cx - resetBtnW / 2;
      const resetBtnY2 = walletY + walletH + 26;
      const resetBtn = new Graphics();
      resetBtn.roundRect(resetBtnX, resetBtnY2, resetBtnW, resetBtnH, 6).fill(0x1a0a0a).stroke({ color: 0xff4444, width: 1 });
      resetBtn.eventMode = 'static';
      resetBtn.cursor = 'pointer';
      this.container.addChild(resetBtn);

      const resetLbl = new Text({
        text: 'RESET PROGRESSION',
        style: new TextStyle({ fontFamily: 'Arial Black', fontSize: 10, fontWeight: 'bold', fill: 0xff6666 }),
      });
      resetLbl.anchor.set(0.5, 0.5);
      resetLbl.x = cx;
      resetLbl.y = resetBtnY2 + resetBtnH / 2;
      this.container.addChild(resetLbl);

      resetBtn.on('pointertap', () => {
        resetAllProgression();
        resetGold();
        this._manager?.replace(new MainMenuScene(this._app));
      });
      resetBtn.on('pointerover', () => { resetBtn.tint = 0xffaaaa; });
      resetBtn.on('pointerout', () => { resetBtn.tint = 0xffffff; });
    }

    // Version watermark
    const wm = new Text({
      text: 'v0.1.0 — prototype',
      style: new TextStyle({ fontFamily: 'Arial, sans-serif', fontSize: 12, fill: 0x333355 }),
    });
    wm.anchor.set(1, 1);
    wm.x = width - 12;
    wm.y = height - 10;
    this.container.addChild(wm);
  }

  private _buildMenuButton(
    cx: number,
    y: number,
    label: string,
    color: number,
    onClick: () => void,
  ): void {
    const x = cx - BUTTON_W / 2;

    const bg = new Graphics();
    const drawBg = (hovered: boolean): void => {
      bg.clear();
      bg.roundRect(x, y, BUTTON_W, BUTTON_H, BUTTON_RADIUS)
        .fill(hovered ? 0x252540 : PANEL_BG)
        .stroke({ color: color, width: 2 });
    };
    drawBg(false);
    this.container.addChild(bg);

    const text = new Text({
      text: label,
      style: new TextStyle({
        fontFamily: 'Arial Black, Impact, sans-serif',
        fontSize: 20,
        fontWeight: 'bold',
        fill: color,
        letterSpacing: 2,
      }),
    });
    text.anchor.set(0.5, 0.5);
    text.x = cx;
    text.y = y + BUTTON_H / 2;
    this.container.addChild(text);

    bg.eventMode = 'static';
    bg.cursor = 'pointer';
    bg.on('pointerover', () => drawBg(true));
    bg.on('pointerout', () => drawBg(false));
    bg.on('pointertap', onClick);
  }
}
