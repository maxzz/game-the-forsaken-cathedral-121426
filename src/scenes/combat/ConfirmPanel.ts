import { Container, Graphics, Text, type Texture } from 'pixi.js';
import { Panel } from '../../ui/Panel';
import { Button } from '../../ui/Button';
import { createPortrait } from '../../entities/createFighter';
import { dispose } from '../../game/motion';
import { COLORS, FONT_BODY } from '../../game/theme';
import { actionDef } from '../../modules/config';
import { acolyteById } from '../../modules/state';
import type { LoadedAssets } from '../../game/assets';
import type { EncounterState } from '../../modules/types';

export interface ConfirmCallbacks {
  onMove: (acolyteId: string, dir: -1 | 1) => void;
  onBegin: () => void;
}

/**
 * The host confirm step, every round: the locked queues are fixed, but the
 * host sets who acts first. Chips rebuild on refresh (portraits cached).
 */
export class ConfirmPanel extends Container {
  private readonly chips = new Container();
  private readonly beginButton: Button;
  private readonly callbacks: ConfirmCallbacks;
  private readonly assets: LoadedAssets;
  constructor(stone: Texture, assets: LoadedAssets, callbacks: ConfirmCallbacks) {
    super();
    this.assets = assets;
    this.callbacks = callbacks;
    this.addChild(new Panel(1840, 196, stone));

    const title = new Text({
      text: 'HOST — CONFIRM THE ORDER',
      style: { fontFamily: FONT_BODY, fontSize: 21, fill: COLORS.gold, fontWeight: 'bold' },
    });
    title.position.set(44, 14);
    const hint = new Text({
      text: 'Queues are locked. Set who goes first, then begin.',
      style: { fontFamily: FONT_BODY, fontSize: 18, fill: COLORS.parchmentDim, fontStyle: 'italic' },
    });
    hint.position.set(472, 16);
    this.addChild(title, hint, this.chips);

    this.beginButton = new Button('Begin Resolve', 320, 66, { gold: true, fontSize: 27 });
    this.beginButton.position.set(1480, 62);
    this.beginButton.onClick = () => this.callbacks.onBegin();
    this.addChild(this.beginButton);
  }

  private portraitFor(classId: string): Container {
    const holder = new Container();
    const sprite = createPortrait(classId, this.assets, 86);
    sprite.position.set(0, 86);
    holder.addChild(sprite);
    return holder;
  }

  update(enc: EncounterState): void {
    // rebuild chips (small N; portraits are cloned from cache)
    this.chips.removeChildren().forEach((c) => dispose(c as Container));
    const chipW = 330;
    const gap = 18;
    const startX = 44;
    const startY = 52;
    enc.order.forEach((id, idx) => {
      const a = acolyteById(enc, id);
      if (!a) return;
      const chip = new Container();
      chip.position.set(startX + idx * (chipW + gap), startY);
      const g = new Graphics();
      g.roundRect(0, 0, chipW, 128, 12).fill({ color: 0x201608, alpha: 0.95 });
      g.roundRect(0, 0, chipW, 128, 12).stroke({ color: idx === 0 ? COLORS.gold : COLORS.panelEdge, width: idx === 0 ? 3 : 2 });
      chip.addChild(g);

      const portrait = this.portraitFor(a.classId);
      portrait.position.set(52, 14);
      chip.addChild(portrait);

      const orderNo = new Text({
        text: `${idx + 1}`,
        style: { fontFamily: FONT_BODY, fontSize: 30, fill: COLORS.gold, fontWeight: 'bold' },
      });
      orderNo.position.set(8, 6);
      chip.addChild(orderNo);

      const name = new Text({
        text: a.name,
        style: { fontFamily: FONT_BODY, fontSize: 26, fill: COLORS.parchment, fontWeight: 'bold' },
      });
      name.position.set(104, 16);
      chip.addChild(name);

      const queueText = (a.queue ?? [])
        .map((act, di) => (act ? `${actionDef(act).name} ${a.dice?.[di] ?? '?'}` : null))
        .filter(Boolean)
        .join(' · ');
      const queue = new Text({
        text: queueText || '(holding back)',
        style: { fontFamily: FONT_BODY, fontSize: 16.5, fill: COLORS.parchmentDim, wordWrap: true, wordWrapWidth: chipW - 118 },
      });
      queue.position.set(104, 52);
      chip.addChild(queue);

      const up = new Button('▲ First', 104, 38, { fontSize: 18 });
      up.position.set(104, 92);
      up.setEnabled(idx > 0);
      up.onClick = () => this.callbacks.onMove(id, -1);
      const down = new Button('Last ▼', 104, 38, { fontSize: 18 });
      down.position.set(216, 92);
      down.setEnabled(idx < enc.order.length - 1);
      down.onClick = () => this.callbacks.onMove(id, 1);
      chip.addChild(up, down);
      this.chips.addChild(chip);
    });
  }

  get begin(): Button {
    return this.beginButton;
  }
}
