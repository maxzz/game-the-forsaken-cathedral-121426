import { Container, Text, type Texture } from 'pixi.js';
import { Panel } from '../../ui/Panel';
import { Button } from '../../ui/Button';
import { ActionCard } from '../../entities/ActionCard';
import { DiceView } from '../../entities/DiceView';
import { createPortrait } from '../../entities/createFighter';
import { COLORS, FONT_BODY } from '../../game/theme';
import { ACTIONS, actionDef } from '../../modules/config';
import { classDef } from '../../modules/classes';
import {
  assignedCount,
  canAssign,
  requiredTier,
} from '../../modules/encounter';
import { acolyteById, currentPlanner as plannerOf } from '../../modules/state';
import type { LoadedAssets } from '../../game/assets';
import { audio } from '../../game/audio';
import type { ActionId, EncounterState } from '../../modules/types';

export interface PlanCallbacks {
  onAssign: (acolyteId: string, dieIndex: number, actionId: ActionId | null) => void;
  onLock: () => void;
  onInvalid: (message: string) => void;
}

/**
 * Dock panel while planning: the active acolyte's portrait and dice beside
 * the five action cards. Pick a card, then a die — or a die, then a card.
 * Clicking an assigned die clears it. Lock is permanent, with no undo.
 */
export class PlanPanel extends Container {
  private readonly cards: ActionCard[] = [];
  private readonly diceViews: DiceView[] = [];
  private readonly dieLabels: Text[] = [];
  private readonly nameText: Text;
  private readonly classText: Text;
  private readonly hpText: Text;
  private readonly hintText: Text;
  private readonly lockButton: Button;
  private portraitHolder = new Container();
  private portraitFor: string | null = null;
  private selectedCard: ActionId | null = null;
  private selectedDie: number | null = null;
  private callbacks: PlanCallbacks;
  private assets: LoadedAssets;

  constructor(stone: Texture, assets: LoadedAssets, callbacks: PlanCallbacks) {
    super();
    this.assets = assets;
    this.callbacks = callbacks;
    this.addChild(new Panel(1840, 196, stone));

    // planner banner (left)
    this.portraitHolder.position.set(24, 14);
    this.addChild(this.portraitHolder);
    this.nameText = new Text({ text: '', style: { fontFamily: FONT_BODY, fontSize: 31, fill: COLORS.gold, fontWeight: 'bold' } });
    this.nameText.position.set(176, 16);
    this.classText = new Text({ text: '', style: { fontFamily: FONT_BODY, fontSize: 19, fill: COLORS.parchmentDim } });
    this.classText.position.set(176, 56);
    this.hpText = new Text({ text: '', style: { fontFamily: FONT_BODY, fontSize: 19, fill: COLORS.heal, fontWeight: 'bold' } });
    this.hpText.position.set(176, 84);
    this.hintText = new Text({
      text: '',
      style: {
        fontFamily: FONT_BODY,
        fontSize: 15.5,
        fill: COLORS.parchmentDim,
        fontStyle: 'italic',
        lineHeight: 21,
        wordWrap: true,
        wordWrapWidth: 158,
      },
    });
    this.hintText.position.set(176, 118);
    this.addChild(this.nameText, this.classText, this.hpText, this.hintText);

    // action cards (centre)
    const startX = 336;
    ACTIONS.forEach((def, i) => {
      const card = new ActionCard(def, COLORS.goldDim);
      card.position.set(startX + i * (ActionCard.W + 13), 12);
      card.onSelect = (c) => this.clickCard(c.def.id);
      this.cards.push(card);
      this.addChild(card);
    });

    // dice (right)
    const diceX = [1458, 1592];
    diceX.forEach((cx, i) => {
      const die = new DiceView(98, COLORS.goldDim);
      die.position.set(cx, 66);
      die.eventMode = 'static';
      die.cursor = 'pointer';
      die.on('pointertap', () => this.clickDie(i));
      this.diceViews.push(die);
      this.addChild(die);
      const label = new Text({
        text: '—',
        style: { fontFamily: FONT_BODY, fontSize: 19, fill: COLORS.parchment, fontWeight: 'bold', align: 'center' },
      });
      label.anchor.set(0.5, 0);
      label.position.set(cx, 122);
      this.dieLabels.push(label);
      this.addChild(label);
    });

    this.lockButton = new Button('Lock', 168, 64, { gold: true, fontSize: 28 });
    this.lockButton.position.set(1668, 58);
    this.lockButton.onClick = () => {
      audio.lock();
      this.callbacks.onLock();
    };
    this.addChild(this.lockButton);

    const lockHint = new Text({
      text: 'locking is final',
      style: { fontFamily: FONT_BODY, fontSize: 15, fill: COLORS.parchmentDim, fontStyle: 'italic', align: 'center' },
    });
    lockHint.anchor.set(0.5, 0);
    lockHint.position.set(1752, 130);
    this.addChild(lockHint);
  }

  /** Numeric key 1-5 from GameApp behaves like clicking the card. */
  pressCardKey(n: number): boolean {
    const def = ACTIONS[n - 1];
    if (!def) return false;
    this.clickCard(def.id);
    return true;
  }

  private clickCard(actionId: ActionId): void {
    const enc = this.enc;
    if (!enc) return;
    const planner = plannerOf(enc);
    if (!planner) return;
    if (this.selectedDie !== null) {
      this.tryAssign(planner.id, this.selectedDie, actionId);
      return;
    }
    this.selectedCard = this.selectedCard === actionId ? null : actionId;
    if (this.selectedCard) audio.cardPlace();
    this.update(enc, this.assets);
  }

  private clickDie(dieIndex: number): void {
    const enc = this.enc;
    if (!enc) return;
    const planner = plannerOf(enc);
    if (!planner) return;
    if (this.selectedCard !== null) {
      this.tryAssign(planner.id, dieIndex, this.selectedCard);
      return;
    }
    const assigned = planner.queue[dieIndex];
    if (assigned) {
      this.callbacks.onAssign(planner.id, dieIndex, null);
      audio.click();
      return;
    }
    this.selectedDie = this.selectedDie === dieIndex ? null : dieIndex;
    this.update(enc, this.assets);
  }

  private tryAssign(acolyteId: string, dieIndex: number, actionId: ActionId): void {
    const enc = this.enc;
    if (!enc) return;
    const planner = acolyteById(enc, acolyteId)!;
    const die = planner.dice?.[dieIndex];
    if (die === undefined) return;
    if (!canAssign(enc, acolyteId, dieIndex, actionId)) {
      const req = requiredTier(enc, acolyteId, actionId);
      this.callbacks.onInvalid(`A ${die} can't carry ${actionDef(actionId).name} (needs ${req}+).`);
      return;
    }
    this.callbacks.onAssign(acolyteId, dieIndex, actionId);
    audio.cardPlace();
    this.selectedCard = null;
    this.selectedDie = null;
    this.diceViews[dieIndex]?.pop();
  }

  private enc: EncounterState | null = null;

  update(enc: EncounterState, assets: LoadedAssets): void {
    this.assets = assets;
    this.enc = enc;
    const planner = plannerOf(enc);
    if (!enc || !planner || enc.phase !== 'plan') return;

    if (this.portraitFor !== planner.classId) {
      this.portraitHolder.removeChildren().forEach((c) => c.destroy());
      const portrait = createPortrait(planner.classId, assets, 150);
      portrait.position.set(70, 168);
      this.portraitHolder.addChild(portrait);
      this.portraitFor = planner.classId;
    }
    const cls = classDef(planner.classId);
    this.nameText.text = planner.name;
    this.classText.text = cls.title;
    this.hintText.text = `${cls.traitName}: ${cls.traitText.replace('.', '')}.\nPick a card, then a die.`;
    this.hpText.text = `${planner.hp} / ${planner.maxHp} health${planner.block ? ` · ${planner.block} block` : ''}`;

    // dice
    planner.dice?.forEach((v, i) => {
      const dieView = this.diceViews[i];
      dieView.setValue(v);
      dieView.setRim(this.selectedDie === i ? COLORS.gold : cls.color);
      const assigned = planner.queue[i];
      this.dieLabels[i].text = assigned ? actionDef(assigned).name : '—';
      this.dieLabels[i].style.fill = assigned ? COLORS.gold : COLORS.parchmentDim;
      void i;
    });

    // cards
    for (const card of this.cards) {
      const req = requiredTier(enc, planner.id, card.def.id);
      const accent = cls.color;
      card.setAccent(accent);
      let tierOk = true;
      if (this.selectedDie !== null) {
        tierOk = (planner.dice?.[this.selectedDie] ?? 0) >= req;
      } else {
        tierOk = (planner.dice ?? []).some((d, di) => d >= req && !planner.queue[di]);
      }
      card.setState({
        selected: this.selectedCard === card.def.id,
        disabled: false,
        tierText: req <= 1 ? 'any die' : `die ${req}+`,
        tierOk,
      });
    }

    this.lockButton.setEnabled(assignedCount(enc, planner.id) > 0);
  }

  get lock(): Button {
    return this.lockButton;
  }
}
