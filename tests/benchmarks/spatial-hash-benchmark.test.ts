/**
 * Spatial Hash Benchmark — S1-11
 *
 * Target: 200 moving entities + 50 static obstacles, collision
 * resolution < 2ms per frame at 60fps.
 */
import { describe, it, expect } from 'vitest';
import {
  SpatialHash,
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
} from '../../src/core/spatial-hash.js';

function createMovingEntity(x: number, y: number): ISpatialEntity & { vx: number; vy: number } {
  return {
    worldX: x,
    worldY: y,
    collisionShape: { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.3 },
    collisionLayer: CollisionLayer.ENEMY,
    active: true,
    entityId: generateEntityId(),
    vx: (Math.random() - 0.5) * 3,
    vy: (Math.random() - 0.5) * 3,
  };
}

function createStaticObstacle(x: number, y: number): ISpatialEntity {
  return {
    worldX: x,
    worldY: y,
    collisionShape: { type: ShapeType.RECTANGLE, offsetX: 0, offsetY: 0, width: 1.5, height: 1.5 },
    collisionLayer: CollisionLayer.OBSTACLE,
    active: true,
    entityId: generateEntityId(),
  };
}

describe('Spatial Hash Benchmark (S1-11)', () => {
  it('should resolve 250 entities in < 2ms per frame', () => {
    const hash = new SpatialHash(200, 4.0);

    // Create 200 moving entities
    const movers: Array<ISpatialEntity & { vx: number; vy: number }> = [];
    for (let i = 0; i < 200; i++) {
      movers.push(createMovingEntity(
        20 + Math.random() * 160,
        20 + Math.random() * 160
      ));
    }

    // Create 50 static obstacles
    const obstacles: ISpatialEntity[] = [];
    for (let i = 0; i < 50; i++) {
      obstacles.push(createStaticObstacle(
        20 + Math.random() * 160,
        20 + Math.random() * 160
      ));
    }

    const allEntities = [...movers, ...obstacles];

    // Simulate 120 frames (2 seconds at 60fps)
    const frameTimes: number[] = [];

    for (let frame = 0; frame < 120; frame++) {
      // Move entities
      for (const mover of movers) {
        mover.worldX += mover.vx * 0.016;
        mover.worldY += mover.vy * 0.016;

        // Bounce off bounds
        if (mover.worldX < 0 || mover.worldX > 200) mover.vx = -mover.vx;
        if (mover.worldY < 0 || mover.worldY > 200) mover.vy = -mover.vy;
        mover.worldX = Math.max(0, Math.min(200, mover.worldX));
        mover.worldY = Math.max(0, Math.min(200, mover.worldY));
      }

      // Rebuild spatial hash
      const frameStart = performance.now();

      hash.rebuild(allEntities);

      // Query collisions: each mover checks against obstacles
      for (const mover of movers) {
        hash.query(
          mover.worldX,
          mover.worldY,
          mover.collisionShape,
          CollisionLayer.OBSTACLE,
          mover
        );
      }

      // Also simulate a hero query (pickup range)
      hash.query(
        100, 100,
        { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 2.0 },
        CollisionLayer.ENEMY
      );

      const frameTime = performance.now() - frameStart;
      frameTimes.push(frameTime);
    }

    const avgFrameTime = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
    const maxFrameTime = Math.max(...frameTimes);

    console.log(
      `[Benchmark] Spatial Hash — 250 entities, 120 frames:\n` +
      `  Average: ${avgFrameTime.toFixed(2)}ms/frame\n` +
      `  Max: ${maxFrameTime.toFixed(2)}ms/frame\n` +
      `  Target: < 2ms/frame`
    );

    // Must be under 2ms per frame on average
    expect(avgFrameTime).toBeLessThan(2);
  });

  it('should handle peak load (350 entities)', () => {
    const hash = new SpatialHash(200, 4.0);

    // Peak: 80 enemies + 150 projectiles + 100 pickups + 20 obstacles = 350
    const entities: ISpatialEntity[] = [];

    for (let i = 0; i < 80; i++) {
      entities.push({
        worldX: 50 + Math.random() * 100,
        worldY: 50 + Math.random() * 100,
        collisionShape: { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.3 },
        collisionLayer: CollisionLayer.ENEMY,
        active: true,
        entityId: generateEntityId(),
      });
    }

    for (let i = 0; i < 150; i++) {
      entities.push({
        worldX: Math.random() * 200,
        worldY: Math.random() * 200,
        collisionShape: { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.15 },
        collisionLayer: CollisionLayer.PLAYER_PROJECTILE,
        active: true,
        entityId: generateEntityId(),
      });
    }

    for (let i = 0; i < 100; i++) {
      entities.push({
        worldX: 40 + Math.random() * 120,
        worldY: 40 + Math.random() * 120,
        collisionShape: { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.25 },
        collisionLayer: CollisionLayer.PICKUP,
        active: true,
        entityId: generateEntityId(),
      });
    }

    for (let i = 0; i < 20; i++) {
      entities.push({
        worldX: 30 + Math.random() * 140,
        worldY: 30 + Math.random() * 140,
        collisionShape: { type: ShapeType.RECTANGLE, offsetX: 0, offsetY: 0, width: 1.5, height: 1.5 },
        collisionLayer: CollisionLayer.OBSTACLE,
        active: true,
        entityId: generateEntityId(),
      });
    }

    const start = performance.now();
    hash.rebuild(entities);

    // Simulate all collision checks for one frame
    // Projectiles vs enemies
    for (const e of entities.filter((e) => e.collisionLayer === CollisionLayer.PLAYER_PROJECTILE)) {
      hash.query(e.worldX, e.worldY, e.collisionShape, CollisionLayer.ENEMY, e);
    }

    // Hero vs everything
    hash.query(
      100, 100,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.4 },
      CollisionLayer.ENEMY | CollisionLayer.ENEMY_PROJECTILE | CollisionLayer.PICKUP | CollisionLayer.OBSTACLE
    );

    // Hero pickup range
    hash.query(
      100, 100,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 2.0 },
      CollisionLayer.PICKUP
    );

    const elapsed = performance.now() - start;

    console.log(`[Benchmark] Peak load (350 entities): ${elapsed.toFixed(2)}ms`);
    expect(elapsed).toBeLessThan(5); // generous budget for peak frame
  });
});
