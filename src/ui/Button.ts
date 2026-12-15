import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_BODY } from '../game/theme';
import { audio } from '../game/audio';

/**
 * A plate button with a centred label. `gold` is the primary action of the
 * current panel (the one Enter/Space presses). Origin is top-left.
 */
export class Button extends Container {
  private readonly plate: Graphics;
  private readonly labelText: Text;
  private readonly w: number;
  private readonly h: number;
  private readonly gold: boolean;
  private enabled = true;
  onClick: (() => void) | null = null;
  onHover: (() => void) | null = null;
  private hovered = false;

  constructor(text: string, w: number, h: number, opts: { gold?: boolean; fontSize?: number } = {}) {
    super();
    this.w = w;
    this.h = h;
    this.gold = opts.gold ?? false;
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.plate = new Graphics();
    this.labelText = new Text({
      text,
      style: {
        fontFamily: FONT_BODY,
        fontSize: opts.fontSize ?? 24,
        fill: this.gold ? 0x2a1a05 : COLORS.parchment,
        fontWeight: 'bold',
        align: 'center',
      },
    });
    this.labelText.anchor.set(0.5);
    this.labelText.position.set(w / 2, h / 2 + 1);
    this.addChild(this.plate, this.labelText);
    this.redraw();
    this.on('pointerover', () => {
      this.hovered = true;
      this.redraw();
      this.onHover?.();
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.redraw();
    });
    this.on('pointertap', () => this.press());
  }

  private redraw(): void {
    const g = this.plate;
    const { w, h } = this;
    g.clear();
    if (!this.enabled) {
      g.roundRect(0, 0, w, h, 10).fill({ color: 0x241a10, alpha: 0.9 });
      g.roundRect(0, 0, w, h, 10).stroke({ color: 0x4a3820, width: 2, alpha: 0.7 });
      this.labelText.style.fill = 0x8a7550;
      this.alpha = 0.65;
      this.cursor = 'default';
      return;
    }
    this.alpha = 1;
    this.cursor = 'pointer';
    if (this.gold) {
      const base = this.hovered ? 0xf5c75e : COLORS.gold;
      g.roundRect(0, 0, w, h, 10).fill({ color: base });
      g.roundRect(0, 0, w, h, 10).stroke({ color: 0x7a5514, width: 2 });
      g.roundRect(3, 3, w - 6, h - 6, 8).stroke({ color: 0xffe9a8, width: 1, alpha: 0.8 });
      this.labelText.style.fill = 0x2a1a05;
    } else {
      g.roundRect(0, 0, w, h, 10).fill({ color: this.hovered ? 0x3a2812 : 0x2a1c0e, alpha: 0.95 });
      g.roundRect(0, 0, w, h, 10).stroke({ color: COLORS.goldDim, width: 2 });
      this.labelText.style.fill = COLORS.parchment;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.eventMode = enabled ? 'static' : 'none';
    this.redraw();
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  setLabel(text: string): void {
    this.labelText.text = text;
  }

  /** JS-side activation (Enter/Space through GameApp); respects enabled. */
  press(): void {
    if (!this.enabled) return;
    audio.click();
    this.onClick?.();
  }
}
