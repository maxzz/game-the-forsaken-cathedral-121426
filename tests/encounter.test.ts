import { describe, expect, it } from 'vitest';
import { createEncounter, rollRound, assignAction, lockQueue, beginResolve, stepResolve, advanceDialogue, moveInOrder } from '../src/modules/encounter';
import { seededRng } from '../src/modules/dice';
import { CLASS_ORDER } from '../src/modules/classes';
import { makeAcolyte, clampPartySize } from '../src/modules/session';
import { livingAcolytes } from '../src/modules/state';
import type { EncounterState } from '../src/modules/types';

function started(names: string[], seed = 7): EncounterState {
  let enc = createEncounter(names);
  // skip dialogue by advancing through it
  while (enc.phase === 'intro') enc = advanceDialogue(enc);
  enc = rollRound(enc, seededRng(seed));
  return enc;
}

/** Assign Strike to every die that can carry it, then lock, for each planner. */
function planStrikes(enc: EncounterState): EncounterState {
  let cur = enc;
  while (cur.phase === 'plan') {
    const planner = cur.acolytes[cur.planIndex];
    planner.dice?.forEach((_, di) => {
      cur = assignAction(cur, planner.id, di, 'strike');
    });
    cur = lockQueue(cur);
  }
  return cur;
}

describe('roster & session', () => {
  it('caps the party at four and gives each slot a distinct class', () => {
    expect(clampPartySize(9)).toBe(4);
    expect(clampPartySize(0)).toBe(1);
    const classes = [0, 1, 2, 3].map((i) => makeAcolyte(i, `P${i}`).classId);
    expect(classes).toEqual(CLASS_ORDER);
    expect(new Set(classes).size).toBe(4);
  });

  it('scales warden health with party size', () => {
    expect(createEncounter(['A']).warden.hp).toBe(44);
    expect(createEncounter(['A', 'B', 'C', 'D']).warden.hp).toBe(44 + 60);
  });
});

describe('a round', () => {
  it('plays roll -> plan -> lock -> confirm -> resolve to round end', () => {
    const rng = seededRng(42);
    let enc = started(['Mira', 'Theo'], 42);
    expect(enc.phase).toBe('plan');
    expect(enc.warden.dice.length).toBeGreaterThanOrEqual(1);
    expect(enc.warden.dice.length).toBeLessThanOrEqual(3);
    expect(enc.acolytes[0].dice).toHaveLength(2);

    enc = planStrikes(enc);
    expect(enc.phase).toBe('confirm');
    enc = beginResolve(enc);
    expect(enc.phase).toBe('resolve');
    // acolytes act before the warden, primary die first among its cards
    const wardenIdx = enc.resolveQueue.findIndex((r) => r.actorId === 'warden');
    expect(wardenIdx).toBeGreaterThan(0);
    expect(enc.resolveQueue[wardenIdx].dieIndex).toBe(0);

    let guard = 0;
    while (enc.phase === 'resolve' && guard++ < 40) {
      const out = stepResolve(enc, rng);
      if (out.roundEnded) {
        enc = out.enc;
        break;
      }
      enc = out.enc;
    }
    expect(enc.phase === 'roll');
    expect(enc.round).toBe(2);
    expect(enc.warden.prep).toHaveLength(0);
  });

  it('holds the warden’s last die as its own guard when it rolls 2+', () => {
    // find a seed where the warden rolls at least two dice
    let found = false;
    for (let seed = 1; seed < 60 && !found; seed++) {
      const enc = started(['Mira'], seed);
      if (enc.warden.dice.length >= 2) {
        found = true;
        const held = enc.warden.prep.find((c) => c.kind === 'guard');
        expect(held).toBeTruthy();
        expect(held!.die).toBe(enc.warden.dice[enc.warden.dice.length - 1]);
        expect(enc.warden.block).toBe(held!.die);
      }
    }
    expect(found).toBe(true);
  });

  it('rejects cards a die cannot carry, and locks are permanent', () => {
    let enc = started(['Mira'], 3);
    const planner = enc.acolytes[0];
    const lowDie = planner.dice!.findIndex((d) => d < 11);
    if (lowDie >= 0) {
      const before = enc.acolytes[0].queue[lowDie];
      enc = assignAction(enc, planner.id, lowDie, 'judgment');
      expect(enc.acolytes[0].queue[lowDie]).toBe(before);
    }
    enc = assignAction(enc, planner.id, 0, 'strike');
    enc = lockQueue(enc);
    expect(enc.phase).not.toBe('plan');
    // a locked queue cannot be edited later
    const locked = assignAction(enc, planner.id, 1, 'guard');
    expect(locked).toBe(enc);
  });

  it('lets the host reorder who goes first at confirm', () => {
    let enc = started(['Mira', 'Theo', 'Sable']);
    enc = planStrikes(enc);
    expect(enc.order).toEqual(['p0', 'p1', 'p2']);
    enc = moveInOrder(enc, 'p2', -1);
    enc = moveInOrder(enc, 'p2', -1);
    expect(enc.order[0]).toBe('p2');
    enc = beginResolve(enc);
    expect(enc.resolveQueue[0].actorId).toBe('p2');
  });
});

describe('endings', () => {
  it('cuts resolution off when the warden falls', () => {
    const rng = seededRng(11);
    // a full party striking every round: enough damage to drop the warden
    let enc = started(['Mira', 'Theo', 'Sable', 'Odile'], 11);
    let guard = 0;
    while (enc.phase !== 'done' && guard++ < 120) {
      if (enc.phase === 'roll') enc = rollRound(enc, rng);
      else if (enc.phase === 'plan') enc = planStrikes(enc);
      else if (enc.phase === 'confirm') enc = beginResolve(enc);
      else if (enc.phase === 'resolve') {
        const out = stepResolve(enc, rng);
        enc = out.enc;
      }
    }
    expect(enc.result).toBe('victory');
    expect(enc.warden.hp).toBe(0);
    // resolution was cut short: remaining queued blows never landed
    expect(enc.log.join(' ')).not.toContain('has fallen — the queued blow');
  });

  it('a shared fall (reckless) is still a victory', () => {
    const rng = seededRng(5);
    let enc = started(['Mira'], 5);
    // hand-craft the moment: knight at 8hp, warden at 5hp, reckless die 12
    enc = {
      ...enc,
      acolytes: enc.acolytes.map((a) => ({ ...a, hp: 8 })),
      warden: { ...enc.warden, hp: 5, block: 0 },
    };
    const out = stepResolve(
      {
        ...enc,
        phase: 'resolve',
        resolveQueue: [
          { actorId: 'p0', actionId: 'reckless', die: 12, dieIndex: 0, targetId: 'warden' },
          { actorId: 'warden', actionId: 'smite', die: 9, dieIndex: 0, targetId: 'p0' },
        ],
        resolveCursor: 0,
      },
      rng,
    );
    expect(out.blow?.damage).toBe(20);
    expect(out.enc.result).toBe('victory');
    expect(out.enc.acolytes[0].hp).toBe(0); // reckless cost dropped the knight too
  });

  it('retargets a warden card whose mark has fallen', () => {
    const rng = seededRng(9);
    let enc = started(['Mira', 'Theo']);
    enc = {
      ...enc,
      acolytes: enc.acolytes.map((a, i) => (i === 0 ? { ...a, hp: 0 } : a)),
      phase: 'resolve',
      resolveQueue: [
        { actorId: 'warden', actionId: 'smite', die: 8, dieIndex: 0, targetId: 'p0' },
      ],
      resolveCursor: 0,
    };
    const out = stepResolve(enc, rng);
    expect(out.blow?.targetId).toBe('p1');
    expectliving(enc);
    function expectliving(e: EncounterState) {
      expect(livingAcolytes(e).map((a) => a.id)).toEqual(['p1']);
    }
  });
});
