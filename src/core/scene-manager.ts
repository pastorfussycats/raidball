/**
 * @file scene-manager.ts
 * Stack-based scene manager for RaidBall.
 *
 * Manages a LIFO stack of IScene instances. Scenes are responsible for their
 * own PixiJS containers; the SceneManager adds/removes them from the root stage.
 *
 * Thread-safety note: PixiJS runs single-threaded in the browser. All methods
 * are safe to call from ticker callbacks or input handlers.
 *
 * @example
 * ```ts
 * const manager = new SceneManager(app.stage);
 * manager.replace(new MainMenuScene(app));
 *
 * // Inside a scene's button handler:
 * manager.replace(new RaidArenaScene(app));
 *
 * // Push an overlay on top without destroying the scene below:
 * manager.push(new PauseOverlayScene(app));
 * manager.pop(); // resumes the scene below
 * ```
 */

import { Container } from 'pixi.js';
import type { IScene, ISceneManager, SceneTransition } from './types';

export class SceneManager implements ISceneManager {
  /** The PixiJS container that acts as the root stage. */
  private readonly _stage: Container;

  /** LIFO stack of active scenes; top of stack is the current scene. */
  private readonly _stack: IScene[] = [];

  /**
   * @param stage - Root PixiJS Container (typically `app.stage`).
   */
  constructor(stage: Container) {
    this._stage = stage;
  }

  // -------------------------------------------------------------------------
  // ISceneManager implementation
  // -------------------------------------------------------------------------

  /**
   * Replace the entire stack with a single new scene.
   * All existing scenes are destroyed in reverse stack order before the new
   * scene is initialized.
   *
   * @param scene - The scene to activate.
   * @param transition - Visual transition strategy (default: 'IMMEDIATE').
   */
  replace(scene: IScene, transition: SceneTransition = 'IMMEDIATE'): void {
    // Destroy existing stack top-to-bottom
    while (this._stack.length > 0) {
      this._popAndDestroy();
    }

    this._push(scene);

    // TODO: implement FADE transition when animation system is available.
    void transition;
  }

  /**
   * Push a new scene on top of the stack.
   * The current top scene receives `onPause()` before the new scene is inited.
   *
   * @param scene - The scene to push.
   */
  push(scene: IScene): void {
    const current = this._top();
    current?.onPause?.();

    this._push(scene);
  }

  /**
   * Pop the top scene off the stack, destroying it.
   * The scene beneath receives `onResume()`.
   * No-op if only one scene remains (prevents an empty stack).
   */
  pop(): void {
    if (this._stack.length <= 1) {
      console.warn('[SceneManager] pop() called on a stack with ≤ 1 scene — ignoring.');
      return;
    }

    this._popAndDestroy();
    this._top()?.onResume?.();
  }

  /** The scene currently on top of the stack, or `undefined` if the stack is empty. */
  get current(): IScene | undefined {
    return this._top();
  }

  // -------------------------------------------------------------------------
  // Game-loop integration
  // -------------------------------------------------------------------------

  /**
   * Forward delta-time to the active (top) scene.
   * Call this from the PixiJS Ticker callback every frame.
   *
   * @param deltaSeconds - Elapsed time since last frame in seconds
   *                       (`ticker.deltaMS / 1000`).
   */
  update(deltaSeconds: number): void {
    this._top()?.update(deltaSeconds);
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  /** Push a scene, add its container to the stage, call init. */
  private _push(scene: IScene): void {
    this._stack.push(scene);
    this._stage.addChild(scene.container);
    scene.init(this);
  }

  /** Pop the top scene, remove its container from the stage, destroy it. */
  private _popAndDestroy(): void {
    const scene = this._stack.pop();
    if (scene === undefined) return;

    this._stage.removeChild(scene.container);
    scene.destroy();
  }

  /** Return the top of the stack without mutating it. */
  private _top(): IScene | undefined {
    return this._stack[this._stack.length - 1];
  }
}
