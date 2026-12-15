import { Container, Text } from 'pixi.js';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { COLORS, FONT_BODY } from '../../game/theme';
import { fighterName } from '../../modules/state';
import type { EncounterState } from '../../modules/types';
import type { Texture } from 'pixi.js';

/** Dock panel during resolution: step blow by blow, or let it all play. */
export class ResolvePanel extends Container {
  readonly stepButton: Button;
  readonly allButton: Button;
  private readonly currentText: Text;
  private readonly nextText: Text;
  private readonly progressText: Text;
  onStep: (() => void) | null = null;
  onAll: (() => void) | null = null;

  constructor(stone: Texture) {
    super();
    this.addChild(new Panel(1840, 196, stone));

    const title = new Text({
      text: 'RESOLUTION',
      style: { fontFamily: FONT_BODY, fontSize: 20, fill: COLORS.gold, fontWeight: 'bold' },
    });
    title.position.set(48, 18);
    this.addChild(title);

    this.currentText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 32, fill: COLORS.parchment, fontWeight: 'bold' },
    });
    this.currentText.position.set(48, 54);
    this.addChild(this.currentText);

    this.nextText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 21, fill: COLORS.parchmentDim, fontStyle: 'italic' },
    });
    this.nextText.position.set(48, 112);
    this.addChild(this.nextText);

    this.progressText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 19, fill: COLORS.parchmentDim },
    });
    this.progressText.position.set(48, 150);
    this.addChild(this.progressText);

    this.stepButton = new Button('Resolve Next Blow', 400, 64, { gold: true, fontSize: 27 });
    this.stepButton.position.set(1240, 66);
    this.stepButton.onClick = () => this.onStep?.();
    this.allButton = new Button('Resolve All', 300, 64, { fontSize: 25 });
    this.allButton.position.set(1520, 66);
    this.allButton.onClick = () => this.onAll?.();
    this.addChild(this.stepButton, this.allButton);
  }

  setBusy(busy: boolean): void {
    this.stepButton.setEnabled(!busy);
    this.allButton.setEnabled(!busy);
  }

  update(enc: EncounterState): void {
    const item = enc.resolveQueue[enc.resolveCursor];
    const describe = (idx: number): string => {
      const it = enc.resolveQueue[idx];
      if (!it) return '';
      const actor = fighterName(enc, it.actorId);
      const verb =
        it.actionId === 'crush' ? 'crushes' :
        it.actionId === 'smite' ? 'smites' :
        it.actionId === 'guard' ? 'guards' :
        it.actionId === 'hymn' ? 'sings' : 'strikes';
      const target = it.targetId === 'self' ? 'their own wounds' : fighterName(enc, it.targetId);
      return `${actor} ${verb} ${target} — ${it.actionId} (${it.die})`;
    };
    if (item) {
      this.currentText.text = describe(enc.resolveCursor);
      const next = enc.resolveCursor + 1;
      this.nextText.text = next < enc.resolveQueue.length ? `Next: ${describe(next)}` : 'Then the round ends.';
    } else {
      this.currentText.text = enc.phase === 'done' ? 'The fight is decided.' : 'The round is spent.';
      this.nextText.text = '';
    }
    this.progressText.text = `Blow ${Math.min(enc.resolveCursor + 1, enc.resolveQueue.length)} of ${enc.resolveQueue.length}`;
  }
}
