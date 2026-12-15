import { classDef } from './classes';
import { CONFIG } from './config';
import { pickRandom } from './dice';
import { acolyteById, fighterName, livingAcolytes } from './state';
import {
  WARDEN_ID,
  type AcolyteState,
  type BlowEvent,
  type EncounterState,
  type Rng,
  type ResolveItem,
} from './types';

/** Deep-enough copy for one blow: rules updates never mutate the old state. */
export function cloneEncounter(enc: EncounterState): EncounterState {
  return {
    ...enc,
    acolytes: enc.acolytes.map((a) => ({ ...a, dice: a.dice ? [...a.dice] : null, queue: [...a.queue] })),
    warden: {
      ...enc.warden,
      dice: [...enc.warden.dice],
      prep: enc.warden.prep.map((c) => ({ ...c })),
    },
    order: [...enc.order],
    resolveQueue: enc.resolveQueue.map((r) => ({ ...r })),
    log: [...enc.log],
  };
}

export interface StepResult {
  enc: EncounterState;
  blow: BlowEvent | null;
}

function applyDamageToAcolyte(a: AcolyteState, raw: number): { dealt: number; blocked: number } {
  const blocked = Math.min(a.block, raw);
  a.block -= blocked;
  const dealt = raw - blocked;
  a.hp = Math.max(0, a.hp - dealt);
  return { dealt, blocked };
}

function applyDamageToWarden(enc: EncounterState, raw: number): { dealt: number; blocked: number } {
  const w = enc.warden;
  const blocked = Math.min(w.block, raw);
  w.block -= blocked;
  const dealt = raw - blocked;
  w.hp = Math.max(0, w.hp - dealt);
  return { dealt, blocked };
}

function finishIfEnded(enc: EncounterState): void {
  // Encounter victory is "all": the warden falls. A shared fall (a Reckless
  // blow that drops both sides) is still a victory, so check it first.
  if (enc.warden.hp <= 0) {
    enc.phase = 'done';
    enc.result = 'victory';
  } else if (livingAcolytes(enc).length === 0) {
    enc.phase = 'done';
    enc.result = 'defeat';
  }
}

function resolveAcolyteBlow(enc: EncounterState, item: ResolveItem): BlowEvent {
  const actor = acolyteById(enc, item.actorId)!;
  const cls = classDef(actor.classId);
  const base: BlowEvent = {
    actorId: actor.id,
    actorName: actor.name,
    actionId: item.actionId,
    actionName: '',
    die: item.die,
    targetId: WARDEN_ID,
    damage: 0,
    blocked: 0,
    heal: 0,
    selfCost: 0,
  };

  if (actor.hp <= 0) {
    base.skipped = true;
    base.note = `${actor.name} has fallen — the queued blow never lands.`;
    base.actionName = String(item.actionId);
    return base;
  }

  // Invalidated actions fall back: an attack with nothing left to hit is Brace.
  if (item.actionId !== 'guard' && item.actionId !== 'hymn' && enc.warden.hp <= 0) {
    actor.block += CONFIG.braceBlock;
    base.actionName = 'Brace';
    base.fallback = 'Brace';
    base.note = `${actor.name} braces (+${CONFIG.braceBlock} block) — nothing left to hit.`;
    return base;
  }

  switch (item.actionId) {
    case 'strike': {
      const raw = item.die + cls.strikeBonus;
      const { dealt, blocked } = applyDamageToWarden(enc, raw);
      base.actionName = 'Strike';
      base.damage = dealt;
      base.blocked = blocked;
      base.note = `${actor.name} strikes the Warden for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`;
      return base;
    }
    case 'reckless': {
      const raw = item.die + CONFIG.recklessBonus;
      const { dealt, blocked } = applyDamageToWarden(enc, raw);
      actor.hp = Math.max(0, actor.hp - cls.recklessCost);
      base.actionName = 'Reckless';
      base.damage = dealt;
      base.blocked = blocked;
      base.selfCost = cls.recklessCost;
      base.targetId = WARDEN_ID;
      base.note = `${actor.name}'s reckless blow deals ${dealt}${blocked ? ` (${blocked} blocked)` : ''} and costs ${cls.recklessCost} health.`;
      return base;
    }
    case 'judgment': {
      const { dealt, blocked } = applyDamageToWarden(enc, CONFIG.judgmentDamage);
      base.actionName = 'Judgment';
      base.damage = dealt;
      base.blocked = blocked;
      base.note = `${actor.name} calls Judgment: ${dealt} damage${blocked ? ` (${blocked} blocked)` : ''}.`;
      return base;
    }
    case 'guard': {
      const amount = item.die + cls.guardBonus;
      actor.block += amount;
      base.actionName = 'Guard';
      base.targetId = 'self';
      base.note = `${actor.name} guards (+${amount} block).`;
      return base;
    }
    case 'hymn': {
      const healed = Math.min(cls.hymnHeal, actor.maxHp - actor.hp);
      actor.hp += healed;
      base.actionName = 'Hymn';
      base.targetId = 'self';
      base.heal = healed;
      base.note = `${actor.name} sings a hymn and recovers ${healed} health.`;
      return base;
    }
    default:
      throw new Error(`unknown acolyte action ${String(item.actionId)}`);
  }
}

function resolveWardenBlow(enc: EncounterState, item: ResolveItem, rng: Rng): BlowEvent {
  const kind = item.actionId === 'crush' ? 'crush' : 'smite';
  const base: BlowEvent = {
    actorId: WARDEN_ID,
    actorName: 'Cave Warden',
    actionId: kind,
    actionName: kind === 'crush' ? 'Crush' : 'Smite',
    die: item.die,
    targetId: item.targetId,
    damage: 0,
    blocked: 0,
    heal: 0,
    selfCost: 0,
  };

  let target = acolyteById(enc, item.targetId);
  if (!target || target.hp <= 0) {
    // A dead mark is retargeted at resolution.
    target = pickRandom(rng, livingAcolytes(enc));
    if (!target) {
      base.skipped = true;
      base.note = 'The Warden has no living acolyte left to strike.';
      return base;
    }
    base.note = `${fighterName(enc, item.targetId)} has fallen — the blow retargets ${target.name}.`;
    base.targetId = target.id;
  }

  const raw = item.die + (kind === 'crush' ? CONFIG.crushBonus : 0);
  const { dealt, blocked } = applyDamageToAcolyte(target, raw);
  base.damage = dealt;
  base.blocked = blocked;
  base.targetId = target.id;
  const line = `The Warden ${kind === 'crush' ? 'crushes' : 'smites'} ${target.name} for ${dealt}${blocked ? ` (${blocked} blocked)` : ''}.`;
  base.note = base.note ? `${base.note} ${line}` : line;
  return base;
}

/**
 * Resolve exactly one queued blow (or return blow=null when the queue is
 * exhausted). The returned event is for the view to animate; the log line
 * is already appended to the encounter.
 */
export function resolveNext(enc: EncounterState, rng: Rng): StepResult {
  if (enc.phase !== 'resolve') return { enc, blow: null };
  const item = enc.resolveQueue[enc.resolveCursor];
  if (!item) return { enc, blow: null };

  const next = cloneEncounter(enc);
  next.resolveCursor += 1;

  const blow = item.actorId === WARDEN_ID ? resolveWardenBlow(next, item, rng) : resolveAcolyteBlow(next, item);
  if (blow.note) next.log.push(blow.note);
  finishIfEnded(next);
  return { enc: next, blow };
}
