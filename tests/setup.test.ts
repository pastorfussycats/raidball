/**
 * Smoke test — validates Vitest is configured and running.
 */
import { describe, it, expect } from 'vitest';

describe('Project Setup', () => {
  it('should run tests', () => {
    expect(true).toBe(true);
  });

  it('should have TypeScript strict mode working', () => {
    const value: unknown = 'hello';
    // Type guard required in strict mode — no implicit any
    if (typeof value === 'string') {
      expect(value.length).toBeGreaterThan(0);
    }
  });
});
