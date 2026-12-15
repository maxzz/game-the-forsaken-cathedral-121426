import { Container, Graphics, Text } from 'pixi.js';
import { Panel } from '../../ui/Panel';
import { COLORS, FONT_BODY } from '../../game/theme';
import type { Texture } from 'pixi.js';

/** The chronicle: a scrolling record of every blow (toggle with L). */
export class CombatLog extends Container {
  private readonly body: Text;
  private readonly innerH = 392;
  private lastLogLength = -1;

  constructor(stone: Texture) {
    super();
    const w = 640;
    const h = 500;
    this.addChild(new Panel(w, h, stone));

    const title = new Text({
      text: 'CHRONICLE',
      style: { fontFamily: FONT_BODY, fontSize: 22, fill: COLORS.gold, fontWeight: 'bold' },
    });
    title.position.set(24, 14);
    const hint = new Text({
      text: 'L to hide',
      style: { fontFamily: FONT_BODY, fontSize: 16, fill: COLORS.parchmentDim, fontStyle: 'italic' },
    });
    hint.position.set(w - 104, 18);
    this.addChild(title, hint);

    this.body = new Text({
      text: '',
      style: {
        fontFamily: FONT_BODY,
        fontSize: 20,
        fill: COLORS.parchment,
        wordWrap: true,
        wordWrapWidth: w - 48,
        lineHeight: 27,
      },
    });
    this.body.position.set(24, 52);
    this.addChild(this.body);

    const mask = new Graphics();
    mask.rect(14, 48, w - 28, this.innerH).fill({ color: 0xffffff });
    this.addChild(mask);
    this.body.mask = mask;
  }

  update(log: readonly string[]): void {
    if (log.length === this.lastLogLength) return;
    this.lastLogLength = log.length;
    this.body.text = log.slice(-40).join('\n');
    const overflow = this.body.height - this.innerH;
    this.body.y = 52 - Math.max(0, overflow);
  }
}
