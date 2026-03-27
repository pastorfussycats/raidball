/**
 * @file types.ts
 * Core type definitions for RaidBall engine systems.
 *
 * All engine-level interfaces and enums live here. Gameplay code may extend
 * these types but must not modify them directly.
 *
 * @example
 * ```ts
 * import type { IScene, SceneTransition } from '@/core/types';
 *
 * class MyScene implements IScene {
 *   readonly name = 'MyScene';
 *   init(manager: ISceneManager): void { ... }
 *   update(deltaSeconds: number): void { ... }
 *   destroy(): void { ... }
 * }
 * ```
 */

import type { Container } from 'pixi.js';

// ---------------------------------------------------------------------------
// Scene lifecycle
// ---------------------------------------------------------------------------

/**
 * Transition strategy used when replacing the active scene.
 * IMMEDIATE — swap with no animation.
 * FADE      — cross-fade via alpha tween (reserved for future use).
 */
export type SceneTransition = 'IMMEDIATE' | 'FADE';

/**
 * Contract every scene must satisfy.
 *
 * Lifecycle order:
 *   1. `init(manager)` — called once after construction; wire up input, build
 *      the scene graph.
 *   2. `update(dt)` — called every frame; `dt` is seconds (deltaMS / 1000).
 *   3. `destroy()` — called before the scene is removed; clean up listeners,
 *      textures, and pools.
 *
 * Optional hooks:
 *   - `onPause()` — called when another scene is pushed on top.
 *   - `onResume()` — called when the scene on top is popped.
 */
export interface IScene {
  /** Unique human-readable identifier used for debugging. */
  readonly name: string;

  /**
   * The PixiJS container that holds this scene's display objects.
   * The SceneManager adds this to the stage automatically.
   */
  readonly container: Container;

  /**
   * Called once by SceneManager immediately after the scene is pushed/replaced.
   * @param manager - Back-reference to the scene manager for scene transitions.
   */
  init(manager: ISceneManager): void;

  /**
   * Called every frame by the game loop.
   * @param deltaSeconds - Elapsed time since the last frame in seconds.
   */
  update(deltaSeconds: number): void;

  /**
   * Called before removal. Release all resources (event listeners, pools,
   * dynamically created textures).
   */
  destroy(): void;

  /** Optional: called when a scene is pushed on top of this one. */
  onPause?(): void;

  /** Optional: called when the scene on top is popped and this resumes. */
  onResume?(): void;
}

/**
 * Public interface of the SceneManager consumed by scenes.
 * Scenes receive this via `init()` and use it to trigger transitions.
 *
 * @example
 * ```ts
 * // Inside a button handler:
 * manager.replace(new RaidArenaScene(), 'IMMEDIATE');
 * ```
 */
export interface ISceneManager {
  /**
   * Replace the entire scene stack with a single new scene.
   * @param scene - The scene to activate.
   * @param transition - Transition strategy (default: 'IMMEDIATE').
   */
  replace(scene: IScene, transition?: SceneTransition): void;

  /**
   * Push a new scene on top of the stack; the current scene receives `onPause`.
   * @param scene - The scene to push.
   */
  push(scene: IScene): void;

  /**
   * Pop the top scene; the scene beneath receives `onResume`.
   * No-op if the stack has only one scene.
   */
  pop(): void;

  /** The scene currently on top of the stack (read-only). */
  readonly current: IScene | undefined;
}

// ---------------------------------------------------------------------------
// Shared value types
// ---------------------------------------------------------------------------

/**
 * A 2-D point. Used for positions, directions, and sizes throughout the engine.
 */
export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Axis-aligned bounding rectangle. Used by the spatial hash and collision system.
 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// ---------------------------------------------------------------------------
// HUD / UI
// ---------------------------------------------------------------------------

/**
 * Snapshot of game state fed to the HUD every frame.
 * Keeping this as a plain data bag (not a class) avoids coupling the HUD to
 * specific entity implementations.
 */
export interface HudState {
  /** Current boss HP (0–maxBossHp). */
  bossHp: number;
  /** Maximum boss HP. */
  maxBossHp: number;
  /** Elapsed match time in seconds. */
  elapsedSeconds: number;
  /** Current simulation speed multiplier (1x, 2x, 4x). */
  speedMultiplier: number;
  /** Fight Points accumulated this run. */
  fightPoints: number;
  /** Raid Points (meta currency). */
  raidPoints: number;
  /** Most recent event strings for the event feed (newest first). */
  eventFeed: readonly string[];
}

// ---------------------------------------------------------------------------
// Hero / Entity slots
// ---------------------------------------------------------------------------

/** Row classification for arena hero slots. */
export type HeroRow = 'MELEE' | 'RANGED';

/**
 * Minimal descriptor for a hero occupying an arena slot.
 * Gameplay systems extend this with combat stats.
 */
export interface HeroSlotDescriptor {
  /** Slot index within its row (0-based). */
  slotIndex: number;
  /** Which arc row this slot belongs to. */
  row: HeroRow;
  /** Display label (emoji or 1–2 character abbreviation). */
  label: string;
  /** Fill color as a hex number (e.g., 0x4488ff). */
  color: number;
  /** Whether this is the player-controlled hero. */
  isPlayer: boolean;
}
