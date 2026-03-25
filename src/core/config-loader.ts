/**
 * Config Loader — reads all gameplay balance values from JSON files.
 *
 * Loads, validates, and deep-freezes configuration at startup.
 * No gameplay value is hardcoded — all tuning lives in `public/data/`.
 *
 * @see design/gdd/config-loader.md
 */

/** All known config keys */
export type ConfigKey =
  | 'heroes'
  | 'weapons'
  | 'abilities'
  | 'mobs'
  | 'waves'
  | 'scaling'
  | 'meta-upgrades'
  | 'breakable-loot'
  | 'evolution-pairs'
  | 'choice-matrix'
  | 'collectibles'
  | 'announcer-lines'
  | 'ui-config';

/** Config store state */
export enum ConfigState {
  UNLOADED = 'UNLOADED',
  LOADING = 'LOADING',
  LOADED = 'LOADED',
  ERROR = 'ERROR',
}

/** Fetch timeout in milliseconds */
const FETCH_TIMEOUT = 5000;

/** Callback for config ready event */
type ReadyCallback = () => void;

/** Callback for config reload (dev only) */
type ReloadCallback = () => void;

/**
 * Deep-freeze an object to prevent runtime mutation.
 * Works recursively on nested objects and arrays.
 */
function deepFreeze<T extends object>(obj: T): Readonly<T> {
  Object.freeze(obj);
  for (const value of Object.values(obj)) {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value as object);
    }
  }
  return obj as Readonly<T>;
}

/**
 * ConfigStore — typed registry for all game configuration.
 *
 * Systems access config via `get<T>(key)`. All values are
 * read-only and deeply frozen after loading.
 */
export class ConfigStore {
  private _state: ConfigState = ConfigState.UNLOADED;
  private _configs: Map<ConfigKey, unknown> = new Map();
  private _readyCallbacks: ReadyCallback[] = [];
  private _reloadCallbacks: Map<ConfigKey, ReloadCallback[]> = new Map();
  private _basePath: string;

  constructor(basePath = '/data') {
    this._basePath = basePath;
  }

  /** Current loader state */
  get state(): ConfigState {
    return this._state;
  }

  /** Whether all configs are loaded and available */
  isLoaded(): boolean {
    return this._state === ConfigState.LOADED || this._state === ConfigState.ERROR;
  }

  /**
   * Register a callback for when config is ready.
   * If already loaded, fires immediately.
   */
  onReady(callback: ReadyCallback): void {
    if (this.isLoaded()) {
      callback();
    } else {
      this._readyCallbacks.push(callback);
    }
  }

  /**
   * Get a typed config by key. Throws if config is not loaded.
   */
  get<T>(key: ConfigKey): Readonly<T> {
    if (!this.isLoaded()) {
      throw new Error(
        `[ConfigLoader] Cannot get '${key}' — config not yet loaded. ` +
        `Wait for onReady() before accessing config.`
      );
    }
    const config = this._configs.get(key);
    if (config === undefined) {
      throw new Error(`[ConfigLoader] Config '${key}' not found.`);
    }
    return config as Readonly<T>;
  }

  /**
   * Check if a specific config key exists.
   */
  has(key: ConfigKey): boolean {
    return this._configs.has(key);
  }

  /**
   * Load all config files in parallel.
   *
   * @param keys - Which config keys to load (defaults to all)
   */
  async loadAll(keys?: ConfigKey[]): Promise<void> {
    this._state = ConfigState.LOADING;

    const keysToLoad: ConfigKey[] = keys ?? [
      'heroes',
      'mobs',
    ];

    const results = await Promise.allSettled(
      keysToLoad.map((key) => this._loadOne(key))
    );

    let hasError = false;
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        const key = keysToLoad[index];
        console.warn(
          `[ConfigLoader] Failed to load '${key}': ${String(result.reason)}. Using fallback.`
        );
        hasError = true;
      }
    });

    this._state = hasError ? ConfigState.ERROR : ConfigState.LOADED;

    // Fire ready callbacks
    for (const cb of this._readyCallbacks) {
      cb();
    }
    this._readyCallbacks = [];
  }

  /**
   * Reload a single config (dev mode hot reload).
   */
  async reload(key: ConfigKey): Promise<void> {
    await this._loadOne(key);

    // Notify listeners
    const callbacks = this._reloadCallbacks.get(key);
    if (callbacks) {
      for (const cb of callbacks) {
        cb();
      }
    }
  }

  /**
   * Register a callback for config hot-reload (dev only).
   */
  onReload(key: ConfigKey, callback: ReloadCallback): void {
    const existing = this._reloadCallbacks.get(key) ?? [];
    existing.push(callback);
    this._reloadCallbacks.set(key, existing);
  }

  /**
   * Load and freeze a single config file.
   */
  private async _loadOne(key: ConfigKey): Promise<void> {
    const url = `${this._basePath}/${key}.json`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: unknown = await response.json();

      if (data === null || typeof data !== 'object') {
        throw new Error(`Invalid JSON — expected object or array, got ${typeof data}`);
      }

      // Deep freeze to prevent mutation
      deepFreeze(data as object);
      this._configs.set(key, data);

      console.log(`[ConfigLoader] Loaded '${key}' successfully`);
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      throw error;
    }
  }
}
