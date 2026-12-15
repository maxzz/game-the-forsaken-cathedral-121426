import { Container, Graphics } from 'pixi.js';
import { COLORS } from '../game/theme';
import { audio } from '../game/audio';

export type IconKind = 'soundOn' | 'soundOff' | 'log';

/** Small round plate button with a drawn glyph. Origin: centre. */
export class IconButton extends Container {
  private readonly plate: Graphics;
  private kind: IconKind;
  private readonly r: number;
  onClick: (() => void) | null = null;

  constructor(kind: IconKind, r = 26) {
    super();
    this.kind = kind;
    this.r = r;
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.plate = new Graphics();
    this.addChild(this.plate);
    this.redraw();
    this.on('pointerover', () => this.redraw(true));
    this.on('pointerout', () => this.redraw(false));
    this.on('pointertap', () => {
      audio.click();
      this.onClick?.();
    });
  }

  setKind(kind: IconKind): void {
    this.kind = kind;
    this.redraw();
  }

  private redraw(hovered = false): void {
    const g = this.plate;
    const r = this.r;
    g.clear();
    g.circle(0, 0, r).fill({ color: hovered ? 0x3a2812 : 0x211608, alpha: 0.92 });
    g.circle(0, 0, r).stroke({ color: COLORS.goldDim, width: 2 });
    const ink = COLORS.parchment;
    if (this.kind === 'log') {
      g.roundRect(-r * 0.42, -r * 0.45, r * 0.84, r * 0.18, 3).fill({ color: ink });
      g.roundRect(-r * 0.42, -r * 0.09, r * 0.84, r * 0.18, 3).fill({ color: ink });
      g.roundRect(-r * 0.42, r * 0.27, r * 0.55, r * 0.18, 3).fill({ color: ink });
    } else {
      // speaker
      g.poly([-r * 0.45, -r * 0.12, -r * 0.18, -r * 0.12, r * 0.12, -r * 0.42, r * 0.12, r * 0.42, -r * 0.18, r * 0.12, -r * 0.45, r * 0.12]).fill({ color: ink });
      if (this.kind === 'soundOn') {
        g.arc(r * 0.18, 0, r * 0.4, -0.9, 0.9).stroke({ color: ink, width: 3, alpha: 0.9 });
        g.arc(r * 0.18, 0, r * 0.62, -0.9, 0.9).stroke({ color: ink, width: 3, alpha: 0.55 });
      } else {
        g.moveTo(r * 0.25, -r * 0.3).lineTo(r * 0.55, r * 0.3).stroke({ color: COLORS.crimson, width: 3 });
        g.moveTo(r * 0.55, -r * 0.3).lineTo(r * 0.25, r * 0.3).stroke({ color: COLORS.crimson, width: 3 });
      }
    }
  }
}
