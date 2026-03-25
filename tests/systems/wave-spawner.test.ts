/**
 * Tests for the Wave Spawner.
 * @see design/gdd/wave-spawner.md
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { WaveSpawner } from '../../src/systems/wave-spawner.js';
import { MobType } from '../../src/entities/enemy-entity.js';

describe('WaveSpawner', () => {
  let spawner: WaveSpawner;

  beforeEach(() => {
    spawner = new WaveSpawner();
  });

  it('should produce spawn requests based on rate', () => {
    // Minute 1: 3.0 enemies/sec. 1 second dt should produce ~3 spawns
    const requests = spawner.update(1.0, 0, 1, 0, 50, 50);
    expect(requests.length).toBe(3);
    // Minute 1 is 85% basic, 15% fast — most should be basic
    expect(requests.some((r) => r.mobType === MobType.BASIC || r.mobType === MobType.FAST)).toBe(true);
  });

  it('should respect concurrent entity cap', () => {
    // Already at cap (120) — should produce no spawns
    const requests = spawner.update(1.0, 0, 1, 120, 50, 50);
    expect(requests.length).toBe(0);
  });

  it('should use accumulator for fractional rates', () => {
    // At 2.0/sec with 0.3s dt, accumulator reaches 0.6 — no full spawn
    const r1 = spawner.update(0.3, 0, 1, 0, 50, 50);
    expect(r1.length).toBe(0);

    // Another 0.3s — accumulator reaches 1.2 — one spawn
    const r2 = spawner.update(0.3, 0.3, 1, 0, 50, 50);
    expect(r2.length).toBe(1);
  });

  it('should scale stats with minute progression', () => {
    const r1 = spawner.update(1.0, 60, 2, 0, 50, 50);
    expect(r1.length).toBeGreaterThan(0);
    expect(r1[0]!.scaleMult).toBeGreaterThan(1.0); // Minute 2 has scaling
  });

  it('should increase spawn rate in later minutes', () => {
    // Minute 10: 5.0/sec + miniboss = ~6 spawns
    const requests = spawner.update(1.0, 540, 10, 0, 50, 50);
    expect(requests.length).toBeGreaterThanOrEqual(5);
    // Should include the miniboss
    const hasMiniboss = requests.some((r) => r.mobType === 'MINIBOSS');
    expect(hasMiniboss).toBe(true);
  });

  it('should spawn outside viewport radius', () => {
    const requests = spawner.update(1.0, 0, 1, 0, 50, 50);
    for (const req of requests) {
      const dx = req.worldX - 50;
      const dy = req.worldY - 50;
      const dist = Math.sqrt(dx * dx + dy * dy);
      // Should be at least viewport radius away
      expect(dist).toBeGreaterThan(10);
    }
  });

  it('should introduce fast enemies at minute 2', () => {
    // Minute 2: 70% Basic, 30% Fast. Run many spawns to verify mix.
    const allRequests = [];
    for (let i = 0; i < 100; i++) {
      const r = spawner.update(0.1, 60, 2, 0, 50, 50);
      allRequests.push(...r);
    }
    const hasFast = allRequests.some((r) => r.mobType === MobType.FAST);
    expect(hasFast).toBe(true);
  });

  it('should reset cleanly', () => {
    spawner.update(1.0, 0, 1, 0, 50, 50);
    expect(spawner.spawnCount).toBeGreaterThan(0);

    spawner.reset();
    expect(spawner.spawnCount).toBe(0);
  });
});
