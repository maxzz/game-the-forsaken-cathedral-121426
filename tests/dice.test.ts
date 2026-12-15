import { describe, expect, it } from 'vitest';
import { rollDie, rollDice, rollWardenPool, seededRng } from '../src/modules/dice';

describe('dice', () => {
  it('rolls d12 values that replay exactly under a seed', () => {
    const a = rollDice(seededRng(123), 20);
    const b = rollDice(seededRng(123), 20);
    expect(a).toEqual(b);
    for (const v of a) {
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(12);
    }
  });

  it('keeps every tier reachable across many rolls', () => {
    const rng = seededRng(99);
    const seen = new Set(Array.from({ length: 600 }, () => rollDie(rng)));
    expect(seen.size).toBe(12);
  });

  it('the warden pool is variable between 1 and 3 dice', () => {
    const rng = seededRng(2024);
    const sizes = new Set(Array.from({ length: 120 }, () => rollWardenPool(rng).length));
    expect(Math.min(...sizes)).toBe(1);
    expect(Math.max(...sizes)).toBe(3);
  });
});
