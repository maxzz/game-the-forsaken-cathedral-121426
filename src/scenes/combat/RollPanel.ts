import { Container, Text } from 'pixi.js';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { COLORS, FONT_BODY } from '../../game/theme';
import type { Texture } from 'pixi.js';

/** Dock panel for the roll step: cast every bone in the open. */
export class RollPanel extends Container {
  readonly rollButton: Button;
  onRoll: (() => void) | null = null;

  constructor(stone: Texture) {
    super();
    this.addChild(new Panel(1840, 196, stone));

    const text = new Text({
      text: 'Cast the bones. The warden\'s dice will lie in the open before anyone locks a queue — its first die is its primary blow.',
      style: { fontFamily: FONT_BODY, fontSize: 27, fill: COLORS.parchment, wordWrap: true, wordWrapWidth: 1120, lineHeight: 38 },
    });
    text.position.set(64, 52);
    this.addChild(text);

    this.rollButton = new Button('Roll the Dice', 380, 68, { gold: true, fontSize: 30 });
    this.rollButton.position.set(1350, 64);
    this.rollButton.onClick = () => this.onRoll?.();
    this.addChild(this.rollButton);
  }

  setBusy(busy: boolean): void {
    this.rollButton.setEnabled(!busy);
  }
}
