/**
 * Game Loop & Ticker — the heartbeat of the game.
 *
 * Wraps PixiJS 8's Ticker to drive all per-frame updates with an
 * 8-phase prioritized update pipeline. Provides delta time in seconds,
 * supports pause/resume, and tracks elapsed gameplay time.
 *
 * @see design/gdd/game-loop-ticker.md
 */
import { Ticker } from 'pixi.js';

/** Maximum delta time in seconds to prevent teleportation on lag spikes */
const MAX_DELTA = 0.1;

/** Max dt on first frame after resume to prevent catch-up spike */
const RESUME_DELTA_CLAMP = 0.016;

/** Frame time threshold (ms) for performance degradation detection */
const PERF_DEGRADE_THRESHOLD = 33;

/** Consecutive bad frames before onPerformanceDegraded fires */
const PERF_DEGRADE_FRAMES = 10;

/**
 * Update phases executed in strict order every frame.
 * Systems register into a phase; all systems in one phase
 * complete before the next phase begins.
 */
export enum UpdatePhase {
  INPUT = 0,
  PRE_UPDATE = 100,
  UPDATE = 200,
  LATE_UPDATE = 300,
  COLLISION = 400,
  POST_COLLISION = 500,
  UI_UPDATE = 600,
  RENDER = 700,
}

/** Game loop state machine states */
export enum GameLoopState {
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED',
}

/** Callback signature for registered update systems */
export type UpdateCallback = (dt: number) => void;

/** Callback for performance degradation event */
export type PerfDegradedCallback = () => void;

/** Internal registration entry */
interface PhaseEntry {
  readonly phase: UpdatePhase;
  readonly callback: UpdateCallback;
}

/**
 * Core game loop wrapping PixiJS Ticker.
 *
 * All systems register into update phases. The loop executes
 * phases in strict priority order, providing delta time in seconds.
 */
export class GameLoop {
  private _state: GameLoopState = GameLoopState.STOPPED;
  private _elapsedTime = 0;
  private _entries: PhaseEntry[] = [];
  private _sortedEntries: PhaseEntry[] = [];
  private _dirty = false;
  private _ticker: Ticker;
  private _resuming = false;
  private _badFrameCount = 0;
  private _onPerfDegraded: PerfDegradedCallback | null = null;

  constructor(ticker: Ticker) {
    this._ticker = ticker;
    this._ticker.add(this._tick, this);
    this._ticker.stop();
  }

  /** Current loop state */
  get state(): GameLoopState {
    return this._state;
  }

  /** Total gameplay seconds (excludes paused time) */
  get elapsedTime(): number {
    return this._elapsedTime;
  }

  /** Current game minute (1-indexed, for wave/scaling lookups) */
  get currentMinute(): number {
    return Math.floor(this._elapsedTime / 60) + 1;
  }

  /**
   * Register a system callback into an update phase.
   * Multiple callbacks per phase execute in registration order.
   */
  register(phase: UpdatePhase, callback: UpdateCallback): void {
    this._entries.push({ phase, callback });
    this._dirty = true;
  }

  /**
   * Unregister a system callback.
   */
  unregister(callback: UpdateCallback): void {
    this._entries = this._entries.filter((e) => e.callback !== callback);
    this._dirty = true;
  }

  /** Set a callback for performance degradation events */
  set onPerformanceDegraded(callback: PerfDegradedCallback | null) {
    this._onPerfDegraded = callback;
  }

  /** Start the game loop (STOPPED → RUNNING) */
  start(): void {
    if (this._state === GameLoopState.RUNNING) return;
    this._state = GameLoopState.RUNNING;
    this._elapsedTime = 0;
    this._badFrameCount = 0;
    this._ticker.start();
  }

  /** Stop the game loop (any → STOPPED) */
  stop(): void {
    this._state = GameLoopState.STOPPED;
    this._ticker.stop();
    this._badFrameCount = 0;
  }

  /** Pause the game loop (RUNNING → PAUSED) */
  pause(): void {
    if (this._state !== GameLoopState.RUNNING) return;
    this._state = GameLoopState.PAUSED;
  }

  /** Resume the game loop (PAUSED → RUNNING) */
  resume(): void {
    if (this._state !== GameLoopState.PAUSED) return;
    this._state = GameLoopState.RUNNING;
    this._resuming = true;
  }

  /** Reset elapsed time (for new runs) */
  resetElapsedTime(): void {
    this._elapsedTime = 0;
  }

  /** Dispose and clean up */
  destroy(): void {
    this.stop();
    this._ticker.remove(this._tick, this);
    this._entries = [];
    this._sortedEntries = [];
  }

  /**
   * Main tick callback — called every frame by PixiJS Ticker.
   * Computes clamped dt in seconds and runs the phase pipeline.
   */
  private _tick(ticker: Ticker): void {
    const rawDt = ticker.deltaMS / 1000;

    // Skip zero-delta frames
    if (rawDt <= 0) return;

    // Clamp dt to prevent teleportation
    let dt = Math.min(rawDt, MAX_DELTA);

    // On resume, clamp first frame to prevent catch-up spike
    if (this._resuming) {
      dt = Math.min(dt, RESUME_DELTA_CLAMP);
      this._resuming = false;
    }

    // Re-sort entries if registrations changed
    if (this._dirty) {
      this._sortedEntries = [...this._entries].sort(
        (a, b) => a.phase - b.phase
      );
      this._dirty = false;
    }

    if (this._state === GameLoopState.STOPPED) return;

    // Performance degradation tracking
    if (ticker.deltaMS > PERF_DEGRADE_THRESHOLD) {
      this._badFrameCount++;
      if (this._badFrameCount >= PERF_DEGRADE_FRAMES && this._onPerfDegraded) {
        this._onPerfDegraded();
        this._badFrameCount = 0;
      }
    } else {
      this._badFrameCount = 0;
    }

    if (this._state === GameLoopState.PAUSED) {
      // Only UI_UPDATE phase runs during pause
      for (const entry of this._sortedEntries) {
        if (entry.phase === UpdatePhase.UI_UPDATE) {
          entry.callback(dt);
        }
      }
      return;
    }

    // RUNNING — execute all phases in order
    this._elapsedTime += dt;

    for (const entry of this._sortedEntries) {
      entry.callback(dt);
    }
  }
}
