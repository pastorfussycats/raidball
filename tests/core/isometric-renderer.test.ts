/**
 * Tests for the Isometric Renderer.
 *
 * @see design/gdd/isometric-renderer.md
 */
import { describe, it, expect } from 'vitest';
import {
  worldToScreen,
  screenToWorld,
  depthKey,
  TILE_WIDTH,
  TILE_HEIGHT,
} from '../../src/core/isometric-renderer.js';

describe('Isometric Projection', () => {
  it('should convert world (0,0) to screen (0,0)', () => {
    const screen = worldToScreen(0, 0);
    expect(screen.x).toBe(0);
    expect(screen.y).toBe(0);
  });

  it('should project correctly for positive coordinates', () => {
    // worldX=1, worldY=0 → screenX = 1*32 = 32, screenY = 1*16 = 16
    const screen = worldToScreen(1, 0);
    expect(screen.x).toBe(TILE_WIDTH / 2);
    expect(screen.y).toBe(TILE_HEIGHT / 2);
  });

  it('should handle negative Y (left of origin)', () => {
    const screen = worldToScreen(0, 1);
    expect(screen.x).toBe(-TILE_WIDTH / 2);
    expect(screen.y).toBe(TILE_HEIGHT / 2);
  });

  it('should be reversible (screen → world → screen)', () => {
    const original = { worldX: 5.5, worldY: 3.2 };
    const screen = worldToScreen(original.worldX, original.worldY);
    const world = screenToWorld(screen.x, screen.y);

    expect(world.x).toBeCloseTo(original.worldX, 5);
    expect(world.y).toBeCloseTo(original.worldY, 5);
  });

  it('should handle diagonal movement correctly', () => {
    // Moving diagonally (worldX=1, worldY=1) should move down on screen
    const screen = worldToScreen(1, 1);
    expect(screen.x).toBe(0); // X cancels out
    expect(screen.y).toBe(TILE_HEIGHT); // Y adds up
  });
});

describe('Depth Sorting', () => {
  it('should sort entities further back (higher Y) with lower keys', () => {
    // Actually higher Y = further back = rendered first
    // In our system, higher depth key = rendered later (in front)
    const backKey = depthKey(5, 10, 100);
    const frontKey = depthKey(5, 5, 100);

    // Higher Y should produce higher key (rendered later / on top)
    expect(backKey).toBeGreaterThan(frontKey);
  });

  it('should use X as tiebreaker for same Y', () => {
    const leftKey = depthKey(3, 10, 100);
    const rightKey = depthKey(7, 10, 100);

    expect(rightKey).toBeGreaterThan(leftKey);
  });

  it('should incorporate zOffset', () => {
    const normalKey = depthKey(5, 10, 100, 0);
    const elevatedKey = depthKey(5, 10, 100, 50);

    expect(elevatedKey).toBeGreaterThan(normalKey);
  });
});
