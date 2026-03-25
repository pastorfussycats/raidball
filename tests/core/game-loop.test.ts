/**
 * Tests for the Game Loop & Ticker system.
 *
 * @see design/gdd/game-loop-ticker.md
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameLoop, GameLoopState, UpdatePhase } from '../../src/core/game-loop.js';

/** Create a mock PixiJS Ticker */
function createMockTicker() {
  const callbacks: Array<{ fn: (ticker: unknown) => void; context: unknown }> = [];
  return {
    deltaMS: 16.6,
    add(fn: (ticker: unknown) => void, context: unknown) {
      callbacks.push({ fn, context });
    },
    remove(fn: (ticker: unknown) => void, _context: unknown) {
      const idx = callbacks.findIndex((c) => c.fn === fn);
      if (idx !== -1) callbacks.splice(idx, 1);
    },
    start: vi.fn(),
    stop: vi.fn(),
    /** Simulate a frame tick */
    tick(deltaMS = 16.6) {
      this.deltaMS = deltaMS;
      for (const cb of callbacks) {
        cb.fn.call(cb.context, this);
      }
    },
  };
}

describe('GameLoop', () => {
  let ticker: ReturnType<typeof createMockTicker>;
  let gameLoop: GameLoop;

  beforeEach(() => {
    ticker = createMockTicker();
    gameLoop = new GameLoop(ticker as unknown as import('pixi.js').Ticker);
  });

  it('should start in STOPPED state', () => {
    expect(gameLoop.state).toBe(GameLoopState.STOPPED);
  });

  it('should transition to RUNNING on start()', () => {
    gameLoop.start();
    expect(gameLoop.state).toBe(GameLoopState.RUNNING);
    expect(ticker.start).toHaveBeenCalled();
  });

  it('should provide dt in seconds, clamped to MAX_DELTA', () => {
    const updateFn = vi.fn();
    gameLoop.register(UpdatePhase.UPDATE, updateFn);
    gameLoop.start();

    // Normal frame
    ticker.tick(16.6);
    expect(updateFn).toHaveBeenCalledWith(expect.closeTo(0.0166, 3));

    // Huge frame (simulating tab background) - should clamp to 0.1s
    updateFn.mockClear();
    ticker.tick(5000);
    expect(updateFn).toHaveBeenCalledWith(0.1);
  });

  it('should skip zero-delta frames', () => {
    const updateFn = vi.fn();
    gameLoop.register(UpdatePhase.UPDATE, updateFn);
    gameLoop.start();

    ticker.tick(0);
    expect(updateFn).not.toHaveBeenCalled();
  });

  it('should execute phases in order', () => {
    const order: string[] = [];
    gameLoop.register(UpdatePhase.COLLISION, () => order.push('COLLISION'));
    gameLoop.register(UpdatePhase.INPUT, () => order.push('INPUT'));
    gameLoop.register(UpdatePhase.UPDATE, () => order.push('UPDATE'));
    gameLoop.register(UpdatePhase.UI_UPDATE, () => order.push('UI_UPDATE'));
    gameLoop.start();

    ticker.tick(16.6);
    expect(order).toEqual(['INPUT', 'UPDATE', 'COLLISION', 'UI_UPDATE']);
  });

  it('should track elapsed time only when RUNNING', () => {
    gameLoop.start();
    expect(gameLoop.elapsedTime).toBe(0);

    ticker.tick(1000); // 1 second (clamped to 0.1)
    // After one tick with 0.1s dt
    expect(gameLoop.elapsedTime).toBeCloseTo(0.1, 3);

    ticker.tick(16.6); // normal frame
    const beforePause = gameLoop.elapsedTime;

    gameLoop.pause();
    ticker.tick(16.6);
    ticker.tick(16.6);
    // Elapsed time should NOT increase during pause
    expect(gameLoop.elapsedTime).toBeCloseTo(beforePause, 5);
  });

  it('should only run UI_UPDATE during PAUSED state', () => {
    const updateFn = vi.fn();
    const uiUpdateFn = vi.fn();
    gameLoop.register(UpdatePhase.UPDATE, updateFn);
    gameLoop.register(UpdatePhase.UI_UPDATE, uiUpdateFn);
    gameLoop.start();

    gameLoop.pause();
    expect(gameLoop.state).toBe(GameLoopState.PAUSED);

    ticker.tick(16.6);
    expect(updateFn).not.toHaveBeenCalled();
    expect(uiUpdateFn).toHaveBeenCalled();
  });

  it('should clamp first-frame dt after resume', () => {
    const updateFn = vi.fn();
    gameLoop.register(UpdatePhase.UPDATE, updateFn);
    gameLoop.start();

    gameLoop.pause();
    gameLoop.resume();

    // First frame after resume with a big delta
    ticker.tick(100);
    expect(updateFn).toHaveBeenCalledWith(expect.closeTo(0.016, 3));
  });

  it('should calculate currentMinute correctly', () => {
    gameLoop.start();
    expect(gameLoop.currentMinute).toBe(1);

    // Simulate 60 seconds (600 frames at ~0.1s each after clamping)
    for (let i = 0; i < 600; i++) {
      ticker.tick(100); // each clamped to 0.1s
    }
    // 600 * 0.1 = 60s → minute 2
    expect(gameLoop.currentMinute).toBe(2);
  });

  it('should fire onPerformanceDegraded after sustained bad frames', () => {
    const perfCallback = vi.fn();
    gameLoop.onPerformanceDegraded = perfCallback;
    gameLoop.start();

    // 10 consecutive bad frames (>33ms)
    for (let i = 0; i < 10; i++) {
      ticker.tick(40);
    }
    expect(perfCallback).toHaveBeenCalled();
  });

  it('should unregister callbacks', () => {
    const fn = vi.fn();
    gameLoop.register(UpdatePhase.UPDATE, fn);
    gameLoop.start();

    ticker.tick(16.6);
    expect(fn).toHaveBeenCalledTimes(1);

    gameLoop.unregister(fn);
    ticker.tick(16.6);
    expect(fn).toHaveBeenCalledTimes(1); // Not called again
  });
});
