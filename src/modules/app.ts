import { defaultNames, clampPartySize } from './session';
import { createEncounter } from './encounter';
import type { AppState } from './types';

/** Top-level app state: roster screen, then the encounter, then the ending. */

export function createAppState(): AppState {
  return {
    screen: 'roster',
    partySize: 2,
    names: defaultNames(),
    encounter: null,
  };
}

export function setPartySize(state: AppState, n: number): AppState {
  return { ...state, partySize: clampPartySize(n) };
}

export function setName(state: AppState, slot: number, name: string): AppState {
  const names = [...state.names];
  names[slot] = name;
  return { ...state, names };
}

export function beginEncounter(state: AppState): AppState {
  const names = state.names.slice(0, state.partySize);
  return { ...state, screen: 'combat', encounter: createEncounter(names) };
}

export function toRoster(state: AppState): AppState {
  return { ...state, screen: 'roster', encounter: null };
}

/** Replace the encounter (used by every encounter command). */
export function withEncounter(state: AppState, encounter: AppState['encounter']): AppState {
  return { ...state, encounter };
}
