/**
 * Tests for the Spatial Hash collision system.
 *
 * @see design/gdd/spatial-hash-collision.md
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  SpatialHash,
  CollisionLayer,
  ShapeType,
  generateEntityId,
  type ISpatialEntity,
} from '../../src/core/spatial-hash.js';

function createCircleEntity(
  x: number,
  y: number,
  radius: number,
  layer: CollisionLayer
): ISpatialEntity {
  return {
    worldX: x,
    worldY: y,
    collisionShape: { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius },
    collisionLayer: layer,
    active: true,
    entityId: generateEntityId(),
  };
}

function createRectEntity(
  x: number,
  y: number,
  width: number,
  height: number,
  layer: CollisionLayer
): ISpatialEntity {
  return {
    worldX: x,
    worldY: y,
    collisionShape: { type: ShapeType.RECTANGLE, offsetX: 0, offsetY: 0, width, height },
    collisionLayer: layer,
    active: true,
    entityId: generateEntityId(),
  };
}

describe('SpatialHash', () => {
  let hash: SpatialHash;

  beforeEach(() => {
    hash = new SpatialHash(100, 4.0);
  });

  it('should find circle-circle collisions', () => {
    const a = createCircleEntity(10, 10, 0.5, CollisionLayer.ENEMY);
    const b = createCircleEntity(10.5, 10, 0.5, CollisionLayer.ENEMY);
    hash.insert(a);
    hash.insert(b);

    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.5 },
      CollisionLayer.ENEMY
    );

    // Should find both entities (a collides with query, b collides with query)
    expect(results.length).toBeGreaterThanOrEqual(1);
  });

  it('should filter by collision layer', () => {
    const enemy = createCircleEntity(10, 10, 0.5, CollisionLayer.ENEMY);
    const pickup = createCircleEntity(10.3, 10, 0.5, CollisionLayer.PICKUP);
    hash.insert(enemy);
    hash.insert(pickup);

    // Query only for enemies
    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 1.0 },
      CollisionLayer.ENEMY
    );

    expect(results.every((r) => r.entity.collisionLayer === CollisionLayer.ENEMY)).toBe(true);
  });

  it('should detect circle-rectangle collisions', () => {
    const obstacle = createRectEntity(10, 10, 2, 2, CollisionLayer.OBSTACLE);
    hash.insert(obstacle);

    const results = hash.query(
      10.8, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.4 },
      CollisionLayer.OBSTACLE
    );

    expect(results.length).toBe(1);
    expect(results[0]!.entity.entityId).toBe(obstacle.entityId);
  });

  it('should return penetration vectors for collision resolution', () => {
    const obstacle = createRectEntity(10, 10, 2, 2, CollisionLayer.OBSTACLE);
    hash.insert(obstacle);

    const results = hash.query(
      10.8, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.4 },
      CollisionLayer.OBSTACLE
    );

    expect(results.length).toBe(1);
    // Penetration should push circle away from rect
    expect(results[0]!.penetrationX).not.toBe(0);
  });

  it('should not find non-overlapping entities', () => {
    const enemy = createCircleEntity(10, 10, 0.3, CollisionLayer.ENEMY);
    hash.insert(enemy);

    const results = hash.query(
      20, 20,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.3 },
      CollisionLayer.ENEMY
    );

    expect(results.length).toBe(0);
  });

  it('should exclude specified entity from results', () => {
    const hero = createCircleEntity(10, 10, 0.4, CollisionLayer.HERO);
    const enemy = createCircleEntity(10.3, 10, 0.3, CollisionLayer.ENEMY);
    hash.insert(hero);
    hash.insert(enemy);

    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 1.0 },
      CollisionLayer.HERO | CollisionLayer.ENEMY,
      hero // exclude hero
    );

    expect(results.every((r) => r.entity.entityId !== hero.entityId)).toBe(true);
  });

  it('should handle entity removal', () => {
    const enemy = createCircleEntity(10, 10, 0.5, CollisionLayer.ENEMY);
    hash.insert(enemy);
    hash.remove(enemy);

    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 1.0 },
      CollisionLayer.ENEMY
    );

    expect(results.length).toBe(0);
  });

  it('should skip inactive entities', () => {
    const enemy = createCircleEntity(10, 10, 0.5, CollisionLayer.ENEMY);
    hash.insert(enemy);
    enemy.active = false;

    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 1.0 },
      CollisionLayer.ENEMY
    );

    expect(results.length).toBe(0);
  });

  it('should handle rebuild from entity list', () => {
    const entities = [
      createCircleEntity(5, 5, 0.3, CollisionLayer.ENEMY),
      createCircleEntity(10, 10, 0.3, CollisionLayer.ENEMY),
      createCircleEntity(15, 15, 0.3, CollisionLayer.ENEMY),
    ];

    hash.rebuild(entities);

    const results = hash.query(
      10, 10,
      { type: ShapeType.CIRCLE, offsetX: 0, offsetY: 0, radius: 0.5 },
      CollisionLayer.ENEMY
    );

    expect(results.length).toBe(1);
  });
});
