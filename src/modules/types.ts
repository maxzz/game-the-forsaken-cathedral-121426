/**
 * Shared rule types. The rules layer (src/modules) is plain TypeScript with
 * no rendering code: state in, new state out. Views send commands and redraw.
 */

export type ClassId = 'knight' | 'arcanist' | 'scout' | 'cleric';

export type ActionId = 'strike' | 'guard' | 'hymn' | 'reckless' | 'judgment';

/** Warden-only action ids used in its preparation and the resolve queue. */
export type WardenActionId = 'crush' | 'smite';

export const WARDEN_ID = 'warden';

export interface AcolyteState {
  id: string;
  classId: ClassId;
  name: string;
  hp: number;
  maxHp: number;
  /** Block absorbs blows until the end of the round. */
  block: number;
  /** This round's rolled dice, null before the roll. */
  dice: number[] | null;
  /** Chosen action per die slot; null = unassigned (die is lost when locked). */
  queue: (ActionId | null)[];
  locked: boolean;
}

export type WardenCardKind = 'crush' | 'smite' | 'guard';

export interface WardenCard {
  dieIndex: number;
  die: number;
  kind: WardenCardKind;
  /** Living acolyte named when the card was prepared; null for the held die. */
  targetId: string | null;
}

export interface WardenState {
  hp: number;
  maxHp: number;
  block: number;
  dice: number[];
  prep: WardenCard[];
}

export type Phase = 'intro' | 'roll' | 'plan' | 'confirm' | 'resolve' | 'done';

/** One queued blow in the confirmed order, built when resolution begins. */
export interface ResolveItem {
  actorId: string; // acolyte id or 'warden'
  actionId: ActionId | WardenActionId;
  die: number;
  dieIndex: number;
  targetId: string; // acolyte id, 'warden', or 'self'
}

export interface EncounterState {
  round: number;
  phase: Phase;
  acolytes: AcolyteState[];
  warden: WardenState;
  /** Index into acolytes of the acolyte currently planning. */
  planIndex: number;
  /** Confirmed turn order (acolyte ids), set at the confirm step. */
  order: string[];
  resolveQueue: ResolveItem[];
  resolveCursor: number;
  dialogueIndex: number;
  /** Bumped every roll so the view knows to play the dice tray. */
  rollSerial: number;
  result: 'victory' | 'defeat' | null;
  log: string[];
}

/** What one resolved blow did, returned for the view to animate. */
export interface BlowEvent {
  actorId: string;
  actorName: string;
  actionId: ActionId | WardenActionId;
  actionName: string;
  die: number;
  targetId: string | null;
  damage: number;
  blocked: number;
  heal: number;
  selfCost: number;
  /** e.g. 'Brace' when a fallback replaced the queued action. */
  fallback?: string;
  note?: string;
  skipped?: boolean;
}

export interface AppState {
  screen: 'roster' | 'combat' | 'ending';
  partySize: number;
  names: string[]; // always length 4; only the first partySize are used
  encounter: EncounterState | null;
}

export type Rng = () => number;
