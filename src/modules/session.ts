import { CLASS_ORDER, classDef } from './classes';
import type { AcolyteState, ClassId } from './types';
import { CONFIG } from './config';

/**
 * Roster/session: 1-4 players on one shared screen, registration order is
 * turn order's default, and the first registered acolyte is the host.
 * Roster slot i brings CLASS_ORDER[i] — four distinct player types.
 */
export const MAX_PLAYERS = 4;
export const MIN_PLAYERS = 1;

export function acolyteId(index: number): string {
  return `p${index}`;
}

export function classForSlot(index: number): ClassId {
  return CLASS_ORDER[index];
}

export function defaultNames(): string[] {
  return CLASS_ORDER.map((id) => classDef(id).defaultName);
}

export function clampPartySize(n: number): number {
  return Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.floor(n) || MIN_PLAYERS));
}

export function makeAcolyte(index: number, name: string): AcolyteState {
  return {
    id: acolyteId(index),
    classId: classForSlot(index),
    name: name.trim() || classDef(classForSlot(index)).defaultName,
    hp: CONFIG.acolyteHp,
    maxHp: CONFIG.acolyteHp,
    block: 0,
    dice: null,
    queue: [],
    locked: false,
  };
}

/** The host is the first registered acolyte. */
export function hostId(acolytes: readonly AcolyteState[]): string | null {
  return acolytes[0]?.id ?? null;
}
