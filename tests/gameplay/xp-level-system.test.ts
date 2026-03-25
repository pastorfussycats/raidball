/**
 * Tests for the XP & Level System.
 * @see design/gdd/xp-level-system.md
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { XPLevelSystem, xpNeeded } from '../../src/gameplay/xp-level-system.js';

describe('XP & Level System', () => {
  let xp: XPLevelSystem;

  beforeEach(() => {
    xp = new XPLevelSystem();
  });

  it('should start at level 1 with 0 XP', () => {
    expect(xp.level).toBe(1);
    expect(xp.currentXP).toBe(0);
  });

  it('should calculate XP needed correctly for level 1', () => {
    // Level 1 = 5 XP (nearly instant first level-up)
    expect(xpNeeded(1)).toBe(5);
    expect(xp.xpToNextLevel).toBe(5);
  });

  it('should calculate escalating XP thresholds', () => {
    expect(xpNeeded(1)).toBe(5);
    expect(xpNeeded(2)).toBe(12);
    expect(xpNeeded(5)).toBeGreaterThan(xpNeeded(4));
    expect(xpNeeded(10)).toBeGreaterThan(xpNeeded(5));
  });

  it('should level up when XP threshold is reached', () => {
    const callback = vi.fn();
    xp.onLevelUp = callback;

    xp.addXP(5); // exactly level 1 threshold
    expect(xp.level).toBe(2);
    expect(callback).toHaveBeenCalledWith(2);
  });

  it('should handle XP overflow across multiple levels', () => {
    const callback = vi.fn();
    xp.onLevelUp = callback;

    // Add a huge amount — should trigger multiple level-ups
    xp.addXP(500);
    expect(xp.level).toBeGreaterThan(5);
    expect(callback).toHaveBeenCalledTimes(xp.level - 1);
  });

  it('should carry over excess XP to next level', () => {
    xp.addXP(7); // 5 needed for level 1, 2 overflow into level 2
    expect(xp.level).toBe(2);
    expect(xp.currentXP).toBe(2);
  });

  it('should calculate fill ratio correctly', () => {
    expect(xp.fillRatio).toBe(0);

    xp.addXP(3); // 3/5 = 0.6
    expect(xp.fillRatio).toBeCloseTo(0.6, 2);
  });

  it('should apply XP multiplier', () => {
    xp.xpMultiplier = 2.0;
    xp.addXP(3); // 3 * 2.0 = 6 effective XP, level 1 needs 5
    expect(xp.level).toBe(2); // Should level up
  });

  it('should track total XP earned', () => {
    xp.addXP(15);
    xp.addXP(30);
    expect(xp.totalXPEarned).toBe(45);
  });

  it('should reset cleanly', () => {
    xp.addXP(100);
    expect(xp.level).toBeGreaterThan(1);

    xp.reset();
    expect(xp.level).toBe(1);
    expect(xp.currentXP).toBe(0);
    expect(xp.totalXPEarned).toBe(0);
  });
});
