import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_BODY } from '../game/theme';
import { fadeIn, fadeOut, killTweens } from '../game/motion';

/** A small centred message pill for validation errors ("that die is too low"). */
export class Toast extends Container {
  private readonly plate: Graphics;
  private readonly labelText: Text;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.visible = false;
    this.plate = new Graphics();
    this.labelText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 24, fill: COLORS.parchment, align: 'center' },
    });
    this.addChild(this.plate, this.labelText);
  }

  show(message: string, x: number, y: number, holdMs = 1600): void {
    this.labelText.text = message;
    const w = this.labelText.width + 44;
    const h = 48;
    this.position.set(x, y);
    this.labelText.position.set(0, 0);
    this.labelText.anchor.set(0.5);
    const g = this.plate;
    g.clear();
    g.roundRect(-w / 2, -h / 2, w, h, 12).fill({ color: COLORS.panelDark, alpha: 0.94 });
    g.roundRect(-w / 2, -h / 2, w, h, 12).stroke({ color: COLORS.goldDim, width: 2 });
    this.visible = true;
    killTweens(this);
    void fadeIn(this, 0.18);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void fadeOut(this, 0.3), holdMs);
  }
}
