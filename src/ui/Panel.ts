import { Container, Graphics, Sprite, Texture, TilingSprite } from 'pixi.js';
import { COLORS } from '../game/theme';

/**
 * A stone plate: cave-stone texture under a dark wash, gold-brown border.
 * Origin is the panel's top-left corner; callers position it.
 */
export class Panel extends Container {
  readonly bg: TilingSprite | Sprite;
  private readonly frame: Graphics;
  widthPx: number;
  heightPx: number;
  private readonly radius: number;

  constructor(w: number, h: number, stone?: Texture, radius = 14) {
    super();
    this.widthPx = w;
    this.heightPx = h;
    this.radius = radius;
    if (stone) {
      this.bg = new TilingSprite({ texture: stone, width: w, height: h });
    } else {
      this.bg = new Sprite();
    }
    this.frame = new Graphics();
    this.addChild(this.bg, this.frame);
    this.redraw();
  }

  redraw(alpha = 0.82): void {
    const { widthPx: w, heightPx: h, radius: r } = this;
    this.bg.width = w;
    this.bg.height = h;
    this.bg.alpha = alpha;
    const g = this.frame;
    g.clear();
    g.roundRect(0, 0, w, h, r).fill({ color: COLORS.panelDark, alpha: 0.55 });
    g.roundRect(0, 0, w, h, r).stroke({ color: COLORS.panelEdge, width: 3, alpha: 0.95 });
    g.roundRect(4, 4, w - 8, h - 8, Math.max(4, r - 4)).stroke({ color: COLORS.goldDim, width: 1, alpha: 0.35 });
  }

  resize(w: number, h: number): void {
    this.widthPx = w;
    this.heightPx = h;
    this.redraw();
  }
}
