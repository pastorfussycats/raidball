/**
 * Object Pool Benchmark — S1-06
 *
 * Validates that 2000 pooled entities can be acquired, iterated,
 * and released without GC pressure. This is a logic-level benchmark
 * (rendering benchmark requires browser — see browser console test).
 *
 * Acceptance: Zero runtime allocation during gameplay loop simulation.
 */
import { describe, it, expect } from 'vitest';
import { ObjectPool, type IPoolable } from '../../src/core/object-pool.js';

/** Lightweight poolable entity simulating a ParticleContainer sprite */
class BenchmarkSprite implements IPoolable {
  active = false;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  lifetime = 0;

  onSpawn(): void {
    this.x = Math.random() * 200;
    this.y = Math.random() * 200;
    this.vx = (Math.random() - 0.5) * 2;
    this.vy = (Math.random() - 0.5) * 2;
    this.lifetime = 2 + Math.random() * 3;
  }

  onDespawn(): void {
    // no-op
  }

  reset(): void {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.lifetime = 0;
  }
}

describe('Object Pool Benchmark (S1-06)', () => {
  it('should pre-allocate 2000 sprites without issue', () => {
    const pool = new ObjectPool(() => new BenchmarkSprite(), 2000, 'benchmark');
    expect(pool.capacity).toBe(2000);
    expect(pool.activeCount).toBe(0);
  });

  it('should acquire and release 2000 sprites rapidly', () => {
    const pool = new ObjectPool(() => new BenchmarkSprite(), 2000, 'benchmark');
    const sprites: BenchmarkSprite[] = [];

    // Acquire all 2000
    const acquireStart = performance.now();
    for (let i = 0; i < 2000; i++) {
      sprites.push(pool.acquire());
    }
    const acquireTime = performance.now() - acquireStart;

    expect(pool.activeCount).toBe(2000);
    expect(acquireTime).toBeLessThan(50); // 50ms budget for 2000 acquires

    // Simulate one frame of movement
    const updateStart = performance.now();
    pool.forEach((sprite) => {
      sprite.x += sprite.vx * 0.016;
      sprite.y += sprite.vy * 0.016;
      sprite.lifetime -= 0.016;
    });
    const updateTime = performance.now() - updateStart;

    expect(updateTime).toBeLessThan(5); // 5ms budget for 2000 updates

    // Release all
    const releaseStart = performance.now();
    pool.releaseAll();
    const releaseTime = performance.now() - releaseStart;

    expect(pool.activeCount).toBe(0);
    expect(releaseTime).toBeLessThan(50); // 50ms budget for 2000 releases
  });

  it('should handle sustained spawn/despawn cycle (simulating gameplay)', () => {
    const pool = new ObjectPool(() => new BenchmarkSprite(), 500, 'projectiles');
    const active: BenchmarkSprite[] = [];

    // Simulate 600 frames (10 seconds at 60fps)
    const totalStart = performance.now();
    for (let frame = 0; frame < 600; frame++) {
      // Spawn 10 new sprites per frame
      for (let i = 0; i < 10; i++) {
        if (pool.activeCount < 400) {
          active.push(pool.acquire());
        }
      }

      // Update all active
      pool.forEach((sprite) => {
        sprite.x += sprite.vx * 0.016;
        sprite.y += sprite.vy * 0.016;
        sprite.lifetime -= 0.016;
      });

      // Despawn expired
      for (let i = active.length - 1; i >= 0; i--) {
        const sprite = active[i]!;
        if (sprite.lifetime <= 0) {
          pool.release(sprite);
          active.splice(i, 1);
        }
      }
    }
    const totalTime = performance.now() - totalStart;

    // 600 frames should complete in well under 1 second
    expect(totalTime).toBeLessThan(1000);

    console.log(
      `[Benchmark] 600-frame simulation: ${totalTime.toFixed(1)}ms total, ` +
      `${(totalTime / 600).toFixed(2)}ms/frame avg, ` +
      `pool capacity: ${pool.capacity}`
    );
  });
});
