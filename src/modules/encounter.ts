import { classDef } from './classes';
import { CONFIG, INTRO_LINES, actionDef } from './config';
import { resolveNext as combatResolveNext, type StepResult } from './combat';
import { rollDice } from './dice';
import { prepareWarden } from './opponent';
import { makeAcolyte } from './session';
import { acolyteById, livingAcolytes } from './state';
import {
  WARDEN_ID,
  type ActionId,
  type EncounterState,
  type Rng,
  type ResolveItem,
} from './types';

export type { StepResult };

/**
 * The round state machine: intro dialogue -> roll -> plan (locked queues are
 * permanent) -> host confirms the order -> resolve one blow at a time.
 * Every command returns a new EncounterState; invalid commands are no-ops.
 */

export function createEncounter(names: string[]): EncounterState {
  const acolytes = names.map((n, i) => makeAcolyte(i, n));
  return {
    round: 1,
    phase: 'intro',
    acolytes,
    warden: {
      hp: CONFIG.wardenBaseHp + CONFIG.wardenHpPerExtraAcolyte * (acolytes.length - 1),
      maxHp: CONFIG.wardenBaseHp + CONFIG.wardenHpPerExtraAcolyte * (acolytes.length - 1),
      block: 0,
      dice: [],
      prep: [],
    },
    planIndex: 0,
    order: [],
    resolveQueue: [],
    resolveCursor: 0,
    dialogueIndex: 0,
    rollSerial: 0,
    result: null,
    log: ['The acolytes descend into the cave cathedral.'],
  };
}

function clone(enc: EncounterState): EncounterState {
  return {
    ...enc,
    acolytes: enc.acolytes.map((a) => ({ ...a, dice: a.dice ? [...a.dice] : null, queue: [...a.queue] })),
    warden: { ...enc.warden, dice: [...enc.warden.dice], prep: enc.warden.prep.map((c) => ({ ...c })) },
    order: [...enc.order],
    resolveQueue: [...enc.resolveQueue],
    log: [...enc.log],
  };
}

// --- dialogue -------------------------------------------------------------

export function advanceDialogue(enc: EncounterState): EncounterState {
  if (enc.phase !== 'intro') return enc;
  const next = clone(enc);
  next.dialogueIndex += 1;
  if (next.dialogueIndex >= INTRO_LINES.length) next.phase = 'roll';
  return next;
}

export function skipDialogue(enc: EncounterState): EncounterState {
  if (enc.phase !== 'intro') return enc;
  const next = clone(enc);
  next.dialogueIndex = INTRO_LINES.length;
  next.phase = 'roll';
  return next;
}

// --- roll -----------------------------------------------------------------

export function rollRound(enc: EncounterState, rng: Rng): EncounterState {
  if (enc.phase !== 'roll') return enc;
  const next = clone(enc);
  for (const a of next.acolytes) {
    a.block = 0; // block lasts until the round ends; a new round clears it
    a.locked = false;
    a.queue = [];
    a.dice = a.hp > 0 ? rollDice(rng, CONFIG.acolyteDice) : null;
  }
  next.warden = prepareWarden(next.warden, next, rng);
  next.rollSerial += 1;
  next.planIndex = next.acolytes.findIndex((a) => a.hp > 0);
  next.order = livingAcolytes(next).map((a) => a.id);
  next.resolveQueue = [];
  next.resolveCursor = 0;
  next.phase = 'plan';
  next.log.push(`— Round ${next.round}: the bones are cast. —`);
  return next;
}

// --- planning -------------------------------------------------------------

export function minTierFor(enc: EncounterState, acolyteId: string, actionId: ActionId): number {
  const a = acolyteById(enc, acolyteId);
  void a;
  return actionDef(actionId).minTier;
}

/** The tier a die needs for a card: class traits can lower Judgment's gate. */
export function requiredTier(enc: EncounterState, acolyteId: string, actionId: ActionId): number {
  const a = acolyteById(enc, acolyteId);
  if (a && actionId === 'judgment') return classDef(a.classId).judgmentMin;
  return actionDef(actionId).minTier;
}

export function canAssign(
  enc: EncounterState,
  acolyteId: string,
  dieIndex: number,
  actionId: ActionId | null,
): boolean {
  if (enc.phase !== 'plan') return false;
  const a = acolyteById(enc, acolyteId);
  if (!a || a.locked || !a.dice) return false;
  if (enc.acolytes[enc.planIndex]?.id !== acolyteId) return false;
  const die = a.dice[dieIndex];
  if (die === undefined) return false;
  if (actionId === null) return true;
  return die >= requiredTier(enc, acolyteId, actionId);
}

export function assignAction(
  enc: EncounterState,
  acolyteId: string,
  dieIndex: number,
  actionId: ActionId | null,
): EncounterState {
  if (!canAssign(enc, acolyteId, dieIndex, actionId)) return enc;
  const next = clone(enc);
  const a = acolyteById(next, acolyteId)!;
  while (a.queue.length <= dieIndex) a.queue.push(null);
  a.queue[dieIndex] = actionId;
  return next;
}

export function assignedCount(enc: EncounterState, acolyteId: string): number {
  return (acolyteById(enc, acolyteId)?.queue ?? []).filter(Boolean).length;
}

/** Lock is permanent: no undo. Planning passes to the next living acolyte. */
export function lockQueue(enc: EncounterState): EncounterState {
  if (enc.phase !== 'plan') return enc;
  const current = enc.acolytes[enc.planIndex];
  if (!current || current.locked || assignedCount(enc, current.id) === 0) return enc;

  const next = clone(enc);
  const a = acolyteById(next, current.id)!;
  a.locked = true;
  const unspent = (a.dice?.length ?? 0) - assignedCount(next, a.id);
  next.log.push(
    unspent > 0
      ? `${a.name} locks their queue. ${unspent} unspent ${unspent === 1 ? 'die is' : 'dice are'} lost.`
      : `${a.name} locks their queue.`,
  );

  const nextIndex = next.acolytes.findIndex((x) => x.hp > 0 && !x.locked);
  if (nextIndex === -1) {
    next.phase = 'confirm';
    next.order = livingAcolytes(next).map((x) => x.id);
  } else {
    next.planIndex = nextIndex;
  }
  return next;
}

// --- confirm --------------------------------------------------------------

/** The host can reorder who goes first; the step returns every round. */
export function moveInOrder(enc: EncounterState, acolyteId: string, dir: -1 | 1): EncounterState {
  if (enc.phase !== 'confirm') return enc;
  const i = enc.order.indexOf(acolyteId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= enc.order.length) return enc;
  const next = clone(enc);
  [next.order[i], next.order[j]] = [next.order[j], next.order[i]];
  return next;
}

export function beginResolve(enc: EncounterState): EncounterState {
  if (enc.phase !== 'confirm') return enc;
  const next = clone(enc);
  const items: ResolveItem[] = [];

  for (const id of next.order) {
    const a = acolyteById(next, id)!;
    (a.queue ?? []).forEach((actionId, dieIndex) => {
      if (actionId && a.dice) {
        items.push({ actorId: a.id, actionId, die: a.dice[dieIndex], dieIndex, targetId: WARDEN_ID });
      }
    });
  }
  // The warden acts after the acolytes, primary die first (prep is ordered).
  for (const card of next.warden.prep) {
    if (card.kind === 'guard' || !card.targetId) continue;
    items.push({
      actorId: WARDEN_ID,
      actionId: card.kind,
      die: card.die,
      dieIndex: card.dieIndex,
      targetId: card.targetId,
    });
  }

  next.resolveQueue = items;
  next.resolveCursor = 0;
  next.phase = 'resolve';
  next.log.push('The order is set. Blows fall in turn.');
  return next;
}

// --- resolve --------------------------------------------------------------

export interface StepOutcome extends StepResult {
  roundEnded: boolean;
}

/**
 * Resolve one blow. When the queue runs out (and nobody fell), the round
 * ends: blocks clear and the next round waits at the roll.
 */
export function stepResolve(enc: EncounterState, rng: Rng): StepOutcome {
  const { enc: after, blow } = combatResolveNext(enc, rng);
  if (blow) return { enc: after, blow, roundEnded: false };
  if (after.phase === 'resolve') {
    const next = clone(after);
    next.round += 1;
    next.phase = 'roll';
    next.order = [];
    next.resolveQueue = [];
    next.resolveCursor = 0;
    next.planIndex = 0;
    for (const a of next.acolytes) {
      a.block = 0;
      a.dice = null;
      a.queue = [];
      a.locked = false;
    }
    next.warden.block = 0;
    next.warden.dice = [];
    next.warden.prep = [];
    next.log.push(`— Round ${next.round - 1} ends. —`);
    return { enc: next, blow: null, roundEnded: true };
  }
  return { enc: after, blow: null, roundEnded: false };
}

export function isResolveFinished(enc: EncounterState): boolean {
  return enc.phase === 'resolve' && enc.resolveCursor >= enc.resolveQueue.length;
}
