/**
 * @file main.ts
 * RaidBall — entry point.
 *
 * Bootstraps the PixiJS 8 Application, creates the SceneManager, and loads
 * the initial scene. All async initialization is contained here so that scene
 * code can assume resources are ready.
 *
 * Delta time is normalized to seconds throughout the engine:
 *   deltaSeconds = ticker.deltaMS / 1000
 */

import { Application } from 'pixi.js';
import { SceneManager } from './core/scene-manager';
import { MainMenuScene } from './scenes/main-menu-scene';
import { LoadoutScene } from './scenes/loadout-scene';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Target background color matching the dark aesthetic. */
const BG_COLOR = 0x0a0a0f;

/** Canvas host element id from index.html. */
const CANVAS_HOST_ID = 'game-canvas';

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  // Resolve the host div
  const host = document.getElementById(CANVAS_HOST_ID);
  if (host === null) {
    throw new Error(`[RaidBall] Canvas host '#${CANVAS_HOST_ID}' not found in DOM.`);
  }

  // PixiJS 8: Application.init() is async
  const app = new Application();
  await app.init({
    background: BG_COLOR,
    resizeTo: host,
    antialias: true,
    autoDensity: true,
    resolution: window.devicePixelRatio ?? 1,
  });

  // Mount the canvas
  host.appendChild(app.canvas);

  // Create the scene manager, injecting the stage container
  const sceneManager = new SceneManager(app.stage);

  // Register the game-loop update — deltaMS normalized to seconds
  app.ticker.add((ticker) => {
    const deltaSeconds = ticker.deltaMS / 1000;
    sceneManager.update(deltaSeconds);
  });

  // Load the initial scene
  sceneManager.replace(new MainMenuScene(app));
  void LoadoutScene; // keep import to avoid unused warning
}

main().catch((err: unknown) => {
  console.error('[RaidBall] Fatal initialization error:', err);
});
