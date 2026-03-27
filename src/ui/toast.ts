/**
 * @file toast.ts
 * RaidBall — Shared toast notification utility.
 *
 * Renders a temporary message panel that auto-hides after a configurable
 * duration. Designed to be added to any scene's container and driven via
 * the scene's `update()` tick.
 *
 * Usage:
 *   1. Construct a `Toast` and add `toast.container` to your scene container.
 *   2. Call `toast.show(message)` to display a message.
 *   3. Call `toast.update(deltaSeconds)` from your scene's `update()`.
 *   4. The toast hides itself automatically after `displaySeconds` elapses.
 *
 * @example
 * ```ts
 * import { Toast } from '../ui/toast';
 *
 * class MyScene implements IScene {
 *   private readonly _toast: Toast;
 *
 *   constructor(app: Application) {
 *     this._toast = new Toast(app.screen.width / 2, 40);
 *     this.container.addChild(this._toast.container);
 *   }
 *
 *   update(dt: number): void {
 *     this._toast.update(dt);
 *   }
 * }
 * ```
 */

import { Container, Graphics, Text, TextStyle } from 'pixi.js';

// ---------------------------------------------------------------------------
// Visual constants
// ---------------------------------------------------------------------------

/** Panel background fill color. */
const PANEL_BG = 0x0d0d1a;

/** Panel border color. */
const PANEL_BORDER = 0xffd700;

/** Panel corner radius. */
const PANEL_RADIUS = 6;

/** Horizontal padding inside the panel. */
const PADDING_H = 20;

/** Vertical padding inside the panel. */
const PADDING_V = 10;

/** Text color. */
const TEXT_COLOR = 0xffd700;

/** Text font size. */
const TEXT_FONT_SIZE = 16;

/** Border stroke width. */
const BORDER_WIDTH = 2;

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------

/**
 * Lightweight toast notification.
 *
 * The panel width auto-sizes to the message text plus padding. The container
 * is always added at the provided anchor position (center-x, top-y).
 */
export class Toast {
  /** The PixiJS container. Add this to your scene's display tree. */
  readonly container: Container;

  /** Horizontal center of the toast (logical pixels). */
  private readonly _cx: number;

  /** Top edge of the toast (logical pixels). */
  private readonly _y: number;

  /** How many seconds to display before auto-hiding. */
  private readonly _displaySeconds: number;

  /** Countdown timer in seconds. 0 means hidden. */
  private _remaining: number = 0;

  private readonly _bg: Graphics;
  private readonly _label: Text;

  /**
   * @param cx             - Horizontal center position in logical pixels.
   * @param y              - Top edge position in logical pixels.
   * @param displaySeconds - Auto-hide delay in seconds (default 2.5).
   */
  constructor(cx: number, y: number, displaySeconds = 2.5) {
    this._cx = cx;
    this._y = y;
    this._displaySeconds = displaySeconds;

    this.container = new Container();
    this.container.visible = false;

    this._bg = new Graphics();
    this.container.addChild(this._bg);

    const style = new TextStyle({
      fontFamily: 'Arial, sans-serif',
      fontSize: TEXT_FONT_SIZE,
      fill: TEXT_COLOR,
      letterSpacing: 1,
    });
    this._label = new Text({ text: '', style });
    this._label.anchor.set(0.5, 0);
    this.container.addChild(this._label);
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /**
   * Display a message. If a message is already visible it is replaced
   * and the timer resets.
   *
   * @param message - Text to display.
   */
  show(message: string): void {
    this._label.text = message;
    this._layout();
    this.container.visible = true;
    this._remaining = this._displaySeconds;
  }

  /**
   * Advance the auto-hide timer. Call this from your scene's `update()`.
   *
   * @param deltaSeconds - Elapsed time since last frame in seconds.
   */
  update(deltaSeconds: number): void {
    if (!this.container.visible) return;
    this._remaining -= deltaSeconds;
    if (this._remaining <= 0) {
      this._remaining = 0;
      this.container.visible = false;
    }
  }

  /**
   * Immediately hide the toast without waiting for the timer.
   */
  hide(): void {
    this._remaining = 0;
    this.container.visible = false;
  }

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------

  private _layout(): void {
    // Re-measure after text change
    const textW = this._label.width;
    const textH = this._label.height;
    const panelW = textW + PADDING_H * 2;
    const panelH = textH + PADDING_V * 2;
    const panelX = this._cx - panelW / 2;
    const panelY = this._y;

    this._bg.clear();
    this._bg
      .roundRect(panelX, panelY, panelW, panelH, PANEL_RADIUS)
      .fill(PANEL_BG)
      .stroke({ color: PANEL_BORDER, width: BORDER_WIDTH });

    this._label.x = this._cx;
    this._label.y = panelY + PADDING_V;
  }
}
