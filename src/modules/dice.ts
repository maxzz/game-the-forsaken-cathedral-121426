import { CONFIG } from './config';
import type { Rng } from './types';

/** Deterministic rng (mulberry32) so tests can play seeded rounds. */
export function seededRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const systemRng: Rng = () => Math.random();

export function rollDie(rng: Rng): number {
  return 1 + Math.floor(rng() * CONFIG.diceSides);
}

export function rollDice(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rollDie(rng));
}

/** The warden's pool is variable: 1-3 dice, cast in the open each round. */
export function rollWardenPool(rng: Rng): number[] {
  return rollDice(rng, 1 + Math.floor(rng() * 3));
}

export function pickRandom<T>(rng: Rng, items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined;
  return items[Math.floor(rng() * items.length)];
}
