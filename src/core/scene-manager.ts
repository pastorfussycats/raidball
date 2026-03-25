/**
 * Scene Manager — state machine for game scenes with lifecycle hooks.
 *
 * Manages transitions between loading, gameplay, and menu scenes.
 * Supports overlays (pause menu, choice matrix) on top of active scenes.
 *
 * @see design/gdd/scene-manager.md
 */

/** Scene lifecycle interface */
export interface IScene {
  /** Called once when the scene is first created */
  onCreate(): void;
  /** Called when the scene becomes active */
  onEnter(): void;
  /** Called every frame when the scene is active */
  onUpdate(dt: number): void;
  /** Called when the scene is deactivated */
  onExit(): void;
  /** Called when the scene is destroyed */
  onDestroy(): void;
}

/**
 * Scene Manager — handles scene transitions and overlay stacking.
 *
 * Supports a single active scene and any number of overlays.
 * Scenes have full lifecycle hooks (create, enter, update, exit, destroy).
 */
export class SceneManager {
  private _scenes: Map<string, IScene> = new Map();
  private _activeScene: string | null = null;
  private _overlays: string[] = [];

  /**
   * Register a scene with a unique key.
   */
  register(key: string, scene: IScene): void {
    this._scenes.set(key, scene);
    scene.onCreate();
  }

  /**
   * Transition to a new scene.
   * Exits the current scene and enters the new one.
   */
  transition(key: string): void {
    // Exit all overlays
    for (const overlayKey of [...this._overlays].reverse()) {
      this._getScene(overlayKey)?.onExit();
    }
    this._overlays = [];

    // Exit current scene
    if (this._activeScene) {
      this._getScene(this._activeScene)?.onExit();
    }

    // Enter new scene
    this._activeScene = key;
    this._getScene(key)?.onEnter();
  }

  /**
   * Push an overlay on top of the current scene.
   * The scene below continues to exist but may be paused.
   */
  pushOverlay(key: string): void {
    this._overlays.push(key);
    this._getScene(key)?.onEnter();
  }

  /**
   * Pop the topmost overlay.
   */
  popOverlay(): void {
    const key = this._overlays.pop();
    if (key) {
      this._getScene(key)?.onExit();
    }
  }

  /**
   * Update the active scene and all overlays.
   */
  update(dt: number): void {
    if (this._activeScene) {
      this._getScene(this._activeScene)?.onUpdate(dt);
    }
    for (const key of this._overlays) {
      this._getScene(key)?.onUpdate(dt);
    }
  }

  /** Current active scene key */
  get activeScene(): string | null {
    return this._activeScene;
  }

  /** Whether an overlay is active */
  get hasOverlay(): boolean {
    return this._overlays.length > 0;
  }

  /** Get a scene by key */
  private _getScene(key: string): IScene | undefined {
    return this._scenes.get(key);
  }
}
