import { CONFIG } from './config';
import { pickRandom, rollWardenPool } from './dice';
import { livingAcolytes } from './state';
import type { EncounterState, Rng, WardenCard, WardenState } from './types';

/**
 * The warden's visible preparation, made at the roll, before anyone locks:
 * - it rolls 1-3 dice in the open;
 * - the first die is primary: Crush (die + bonus) when high enough, else Smite;
 * - every other used die is Smite;
 * - when it rolled at least two dice, the last die is held as its own guard
 *   instead of attacking;
 * - each card names a random living acolyte (card targeting is random).
 */
export function prepareWarden(warden: WardenState, enc: EncounterState, rng: Rng): WardenState {
  const dice = rollWardenPool(rng);
  const living = livingAcolytes(enc);
  const heldIndex = dice.length >= 2 ? dice.length - 1 : -1;

  const cards: WardenCard[] = [];
  dice.forEach((die, dieIndex) => {
    if (dieIndex === heldIndex) {
      cards.push({ dieIndex, die, kind: 'guard', targetId: null });
      return;
    }
    const kind = dieIndex === 0 && die >= CONFIG.crushMin ? 'crush' : 'smite';
    cards.push({ dieIndex, die, kind, targetId: pickRandom(rng, living)?.id ?? null });
  });

  // Primary first, then the other attacks in die order, the held die last.
  const attacks = cards.filter((c) => c.kind !== 'guard');
  const held = cards.filter((c) => c.kind === 'guard');
  const block = held.length ? held[0].die : 0;

  return { ...warden, dice, prep: [...attacks, ...held], block };
}

/** The warden block granted by its held die this round (0 when none). */
export function heldDieBlock(warden: WardenState): number {
  const held = warden.prep.find((c) => c.kind === 'guard');
  return held ? held.die : 0;
}
