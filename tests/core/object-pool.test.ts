/**
 * Tests for the Object Pool system.
 *
 * @see design/gdd/object-pool.md
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ObjectPool, type IPoolable } from '../../src/core/object-pool.js';

/** Test poolable entity */
class TestEntity implements IPoolable {
  active = false;
  value = 0;
  spawnCount = 0;
  despawnCount = 0;

  onSpawn(): void {
    this.spawnCount++;
  }

  onDespawn(): void {
    this.despawnCount++;
  }

  reset(): void {
    this.value = 0;
  }
}

describe('ObjectPool', () => {
  let pool: ObjectPool<TestEntity>;

  beforeEach(() => {
    pool = new ObjectPool(() => new TestEntity(), 10, 'test');
  });

  it('should pre-allocate instances', () => {
    expect(pool.capacity).toBe(10);
    expect(pool.activeCount).toBe(0);
  });

  it('should acquire entities with reset + onSpawn', () => {
    const entity = pool.acquire();
    expect(entity.active).toBe(true);
    expect(entity.spawnCount).toBe(1);
    expect(pool.activeCount).toBe(1);
  });

  it('should reset state on acquire', () => {
    const entity = pool.acquire();
    entity.value = 42;
    pool.release(entity);

    const reused = pool.acquire();
    expect(reused.value).toBe(0); // reset() cleared it
  });

  it('should release entities with onDespawn', () => {
    const entity = pool.acquire();
    pool.release(entity);
    expect(entity.active).toBe(false);
    expect(entity.despawnCount).toBe(1);
    expect(pool.activeCount).toBe(0);
  });

  it('should handle double release as no-op', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const entity = pool.acquire();
    pool.release(entity);
    pool.release(entity); // double release

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Double release')
    );
    expect(entity.despawnCount).toBe(1); // only called once
    warnSpy.mockRestore();
  });

  it('should grow pool when exhausted', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Exhaust the pool (10 items)
    for (let i = 0; i < 10; i++) {
      pool.acquire();
    }

    // Next acquire triggers growth
    const extra = pool.acquire();
    expect(extra).toBeDefined();
    expect(extra.active).toBe(true);
    expect(pool.capacity).toBe(15); // 10 + ceil(10 * 0.5) = 15
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Pool exhausted')
    );

    warnSpy.mockRestore();
  });

  it('should releaseAll safely', () => {
    const entities: TestEntity[] = [];
    for (let i = 0; i < 5; i++) {
      entities.push(pool.acquire());
    }
    expect(pool.activeCount).toBe(5);

    pool.releaseAll();
    expect(pool.activeCount).toBe(0);
    expect(entities.every((e) => !e.active)).toBe(true);
  });

  it('should forEach only active entities', () => {
    pool.acquire();
    pool.acquire();
    const third = pool.acquire();
    pool.release(third);

    const visited: TestEntity[] = [];
    pool.forEach((e) => visited.push(e));
    expect(visited.length).toBe(2);
  });

  it('should handle acquire immediately after release', () => {
    const entity = pool.acquire();
    entity.value = 99;
    pool.release(entity);

    const reacquired = pool.acquire();
    expect(reacquired.value).toBe(0); // fully reset
    expect(reacquired.active).toBe(true);
  });
});
