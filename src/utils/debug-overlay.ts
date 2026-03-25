/**
 * Dev Tools: FPS counter + entity count overlay (S1-19).
 *
 * Toggle with backtick key. Shows real-time FPS, entity count,
 * draw calls, and collision time.
 */

/** Debug overlay stats */
interface IDebugStats {
  fps: number;
  entityCount: number;
  drawCalls: number;
  collisionTimeMs: number;
  heroX: number;
  heroY: number;
  elapsedTime: number;
  gameState: string;
}

/**
 * On-screen debug overlay rendered as a DOM element over the canvas.
 */
export class DebugOverlay {
  private _element: HTMLDivElement;
  private _visible = false;
  private _frameTimes: number[] = [];
  private _lastTime = performance.now();
  private _stats: IDebugStats = {
    fps: 0,
    entityCount: 0,
    drawCalls: 0,
    collisionTimeMs: 0,
    heroX: 0,
    heroY: 0,
    elapsedTime: 0,
    gameState: 'STOPPED',
  };

  constructor() {
    this._element = document.createElement('div');
    this._element.id = 'debug-overlay';
    this._element.style.cssText = `
      position: fixed;
      top: 8px;
      left: 8px;
      background: rgba(0, 0, 0, 0.75);
      color: #00ff88;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      padding: 8px 12px;
      border-radius: 4px;
      pointer-events: none;
      z-index: 9999;
      line-height: 1.5;
      display: none;
    `;
    document.body.appendChild(this._element);

    // Toggle with backtick
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Backquote') {
        this.toggle();
      }
    });
  }

  /** Whether the overlay is currently visible */
  get visible(): boolean {
    return this._visible;
  }

  /** Toggle overlay visibility */
  toggle(): void {
    this._visible = !this._visible;
    this._element.style.display = this._visible ? 'block' : 'none';
  }

  /** Update stats — call once per frame */
  update(stats: Partial<IDebugStats>): void {
    if (!this._visible) return;

    // Calculate FPS from frame times
    const now = performance.now();
    this._frameTimes.push(now - this._lastTime);
    this._lastTime = now;

    // Keep last 60 frames
    if (this._frameTimes.length > 60) {
      this._frameTimes.shift();
    }

    const avgFrameTime =
      this._frameTimes.reduce((a, b) => a + b, 0) / this._frameTimes.length;
    this._stats.fps = Math.round(1000 / avgFrameTime);

    // Merge provided stats
    Object.assign(this._stats, stats);

    // Render
    const s = this._stats;
    const minutes = Math.floor(s.elapsedTime / 60);
    const seconds = Math.floor(s.elapsedTime % 60);
    const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    this._element.innerHTML = [
      `FPS: ${s.fps}`,
      `Entities: ${s.entityCount}`,
      `Collision: ${s.collisionTimeMs.toFixed(2)}ms`,
      `Hero: (${s.heroX.toFixed(1)}, ${s.heroY.toFixed(1)})`,
      `Time: ${timeStr}`,
      `State: ${s.gameState}`,
    ].join('<br>');
  }

  /** Clean up */
  destroy(): void {
    this._element.remove();
  }
}
