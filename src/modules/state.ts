import { WARDEN_ID, type AcolyteState, type EncounterState } from './types';

/** Lookups that keep EncounterState updates immutable and painless. */

export function acolyteById(enc: EncounterState, id: string | null | undefined): AcolyteState | undefined {
  if (!id || id === WARDEN_ID) return undefined;
  return enc.acolytes.find((a) => a.id === id);
}

export function livingAcolytes(enc: EncounterState): AcolyteState[] {
  return enc.acolytes.filter((a) => a.hp > 0);
}

export function isAlive(enc: EncounterState, id: string | null | undefined): boolean {
  if (id === WARDEN_ID) return enc.warden.hp > 0;
  const a = acolyteById(enc, id);
  return !!a && a.hp > 0;
}

export function fighterName(enc: EncounterState, id: string): string {
  if (id === WARDEN_ID) return 'Cave Warden';
  return acolyteById(enc, id)?.name ?? id;
}

export function currentPlanner(enc: EncounterState): AcolyteState | undefined {
  return enc.acolytes[enc.planIndex];
}
