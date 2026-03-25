/**
 * Object Pool — zero-allocation entity management for bullet heaven.
 *
 * Pre-allocates entity instances during loading, recycles them on
 * death/despawn, and hands them out on spawn. Zero runtime `new` calls
 * during gameplay.
 *
 * @see design/gdd/object-pool.md
 */

/** Growth factor when pool is exhausted (50%) */
const GROWTH_FACTOR = 0.5;

/**
 * Interface that all poolable entities must implement.
 * Defines lifecycle hooks called by the pool.
 */
export interface IPoolable {
  /** Called when taken from pool. Initialize with fresh state. */
  onSpawn(): void;
  /** Called when returned to pool. Clean up references, stop effects. */
  onDespawn(): void;
  /** Reset all state to default. Called before onSpawn. */
  reset(): void;
  /** Is this entity currently active (in use)? */
  active: boolean;
}

/** Factory function to create new pool instances */
export type PoolFactory<T extends IPoolable> = () => T;

/**
 * Generic object pool for complex entities.
 *
 * Uses a free-list with index pointer for O(1) acquire/release.
 * Grows by 50% if exhausted, with a dev warning.
 */
export class ObjectPool<T extends IPoolable> {
  private _items: T[] = [];
  private _freeIndices: number[] = [];
  private _activeSet: Set<T> = new Set();
  private _factory: PoolFactory<T>;
  private _name: string;

  /**
   * @param factory - Creates new instances of T
   * @param initialSize - Number of instances to pre-allocate
   * @param name - Pool name for debug logging
   */
  constructor(factory: PoolFactory<T>, initialSize: number, name: string) {
    this._factory = factory;
    this._name = name;
    this._grow(initialSize);
  }

  /** Number of entities currently in use */
  get activeCount(): number {
    return this._activeSet.size;
  }

  /** Total allocated capacity (active + free) */
  get capacity(): number {
    return this._items.length;
  }

  /** Pool name for debugging */
  get name(): string {
    return this._name;
  }

  /**
   * Acquire an entity from the pool.
   * Calls reset() then onSpawn() before returning.
   */
  acquire(): T {
    if (this._freeIndices.length === 0) {
      const growAmount = Math.ceil(this._items.length * GROWTH_FACTOR);
      console.warn(
        `[ObjectPool:${this._name}] Pool exhausted! Growing by ${growAmount} ` +
        `(${this._items.length} → ${this._items.length + growAmount})`
      );
      this._grow(growAmount);
    }

    const index = this._freeIndices.pop()!;
    const item = this._items[index]!;

    item.reset();
    item.active = true;
    item.onSpawn();
    this._activeSet.add(item);

    return item;
  }

  /**
   * Release an entity back to the pool.
   * Calls onDespawn() and marks as inactive.
   */
  release(item: T): void {
    if (!item.active) {
      console.warn(`[ObjectPool:${this._name}] Double release detected — ignoring.`);
      return;
    }

    item.onDespawn();
    item.active = false;
    this._activeSet.delete(item);

    const index = this._items.indexOf(item);
    if (index !== -1) {
      this._freeIndices.push(index);
    }
  }

  /**
   * Release all active entities back to the pool.
   * Safe to call during iteration (snapshots active set first).
   */
  releaseAll(): void {
    const snapshot = [...this._activeSet];
    for (const item of snapshot) {
      this.release(item);
    }
  }

  /**
   * Iterate over all active entities.
   * Uses snapshot for safe iteration if releases occur during callback.
   */
  forEach(fn: (entity: T) => void): void {
    const snapshot = [...this._activeSet];
    for (const item of snapshot) {
      if (item.active) {
        fn(item);
      }
    }
  }

  /**
   * Get all active entities as an array (snapshot).
   */
  getActive(): T[] {
    return [...this._activeSet];
  }

  /** Grow the pool by the specified amount */
  private _grow(amount: number): void {
    const startIndex = this._items.length;
    for (let i = 0; i < amount; i++) {
      const item = this._factory();
      item.active = false;
      this._items.push(item);
      this._freeIndices.push(startIndex + i);
    }
  }
}
