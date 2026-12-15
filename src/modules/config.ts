import type { ActionId } from './types';

/**
 * Stand-in numbers for the combat prototype. These make a fight finishable
 * and judgeable; they are not approved tiers, health values, or damage.
 * (Dice are d12; health/flat amounts are twice the earlier d6 numbers and a
 * d6 tier t became 2t - 1, so each tier is met as often as before.)
 */
export const CONFIG = {
  diceSides: 12,
  acolyteHp: 36,
  acolyteDice: 2,
  wardenBaseHp: 44,
  wardenHpPerExtraAcolyte: 20,
  hymnHeal: 6,
  recklessBonus: 8,
  recklessCost: 8,
  judgmentDamage: 20,
  judgmentMin: 11,
  hymnMin: 7,
  recklessMin: 9,
  crushMin: 7,
  crushBonus: 6,
  braceBlock: 2,
} as const;

export type ActionKind = 'attack' | 'guard' | 'heal';

export interface ActionDef {
  id: ActionId;
  name: string;
  /** Minimum die that can carry this card. */
  minTier: number;
  kind: ActionKind;
  short: string;
}

export const ACTIONS: ActionDef[] = [
  { id: 'strike', name: 'Strike', minTier: 1, kind: 'attack', short: 'Deals the die in damage.' },
  { id: 'guard', name: 'Guard', minTier: 1, kind: 'guard', short: 'Blocks the die until round end.' },
  { id: 'hymn', name: 'Hymn', minTier: CONFIG.hymnMin, kind: 'heal', short: `Restores ${CONFIG.hymnHeal} health.` },
  { id: 'reckless', name: 'Reckless', minTier: CONFIG.recklessMin, kind: 'attack', short: `Deals die + ${CONFIG.recklessBonus}, costs ${CONFIG.recklessCost} health.` },
  { id: 'judgment', name: 'Judgment', minTier: CONFIG.judgmentMin, kind: 'attack', short: `Deals ${CONFIG.judgmentDamage} damage.` },
];

const actionMap = new Map(ACTIONS.map((a) => [a.id, a]));
export function actionDef(id: ActionId): ActionDef {
  return actionMap.get(id)!;
}

/** Intro dialogue, shown as a hand-advanced banner before the first roll. */
export const INTRO_LINES: string[] = [
  'Long ago the cathedral was swallowed by the mountain. Its nave became a cave; its priests became stone.',
  'The Warden still keeps the drowned altar below, and it does not share its cave.',
  'The Warden\'s dice are cast in the open before you lock your queues. Its first die is its primary blow.',
  'Plan together, lock your cards, and let the host set the order. Then watch each blow land.',
];

export const VICTORY_LINES: string[] = [
  'The Cave Warden cracks, and the mountain is silent.',
  'Whatever sleeps beneath the pool keeps sleeping. The way down is yours.',
];

export const DEFEAT_LINES: string[] = [
  'The last acolyte falls, and the cave closes over the cathedral once more.',
  'The Warden returns to its altar, patient as stone.',
];
