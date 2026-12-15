import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_BODY } from '../game/theme';
import { actionColor, drawActionIcon } from './ActionIcon';
import type { ActionDef } from '../modules/config';

/**
 * One action card in the planning dock: icon, name, required die tier and a
 * one-line effect. Click state is owned by PlanPanel; the card just draws.
 */
export class ActionCard extends Container {
  readonly def: ActionDef;
  static readonly W = 200;
  static readonly H = 172;
  private readonly plate = new Graphics();
  private readonly icon = new Graphics();
  private readonly tierText: Text;
  private selected = false;
  private disabled = false;
  private accent: number = COLORS.gold;
  onSelect: ((card: ActionCard) => void) | null = null;

  constructor(def: ActionDef, accent: number) {
    super();
    this.def = def;
    this.accent = accent;
    const { W, H } = ActionCard;

    const name = new Text({
      text: def.name,
      style: { fontFamily: FONT_BODY, fontSize: 25, fill: COLORS.parchment, fontWeight: 'bold', align: 'center' },
    });
    name.anchor.set(0.5, 0);
    name.position.set(W / 2, 74);

    this.tierText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 17, fill: COLORS.gold, align: 'center', fontWeight: 'bold' },
    });
    this.tierText.anchor.set(0.5, 0);
    this.tierText.position.set(W / 2, 106);

    const desc = new Text({
      text: def.short,
      style: { fontFamily: FONT_BODY, fontSize: 15.5, fill: COLORS.parchmentDim, align: 'center', wordWrap: true, wordWrapWidth: W - 24 },
    });
    desc.anchor.set(0.5, 0);
    desc.position.set(W / 2, 132);

    this.icon.position.set(W / 2, 40);
    drawActionIcon(this.icon, def.id, 52);

    this.addChild(this.plate, this.icon, name, this.tierText, desc);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', () => this.onSelect?.(this));
    this.on('pointerover', () => {
      if (!this.disabled) this.redraw(true);
    });
    this.on('pointerout', () => this.redraw(false));
    this.redraw(false);
  }

  setAccent(accent: number): void {
    this.accent = accent;
    this.redraw(false);
  }

  /** `tierOk` colours the tier line; pass null tier when no die is chosen. */
  setState(opts: { selected: boolean; disabled: boolean; tierText: string; tierOk: boolean }): void {
    this.selected = opts.selected;
    this.disabled = opts.disabled;
    this.tierText.text = opts.tierText;
    this.tierText.style.fill = opts.tierOk ? COLORS.heal : COLORS.crimson;
    this.eventMode = opts.disabled ? 'none' : 'static';
    this.cursor = opts.disabled ? 'default' : 'pointer';
    this.redraw(false);
  }

  private redraw(hovered: boolean): void {
    const { W, H } = ActionCard;
    const g = this.plate;
    g.clear();
    const base = this.selected ? 0x3d2a10 : hovered && !this.disabled ? 0x2e2010 : 0x201608;
    g.roundRect(0, 0, W, H, 12).fill({ color: base, alpha: 0.96 });
    g.roundRect(0, 0, W, H, 12).stroke({
      color: this.selected ? COLORS.gold : this.disabled ? 0x55432a : this.accent,
      width: this.selected ? 4 : 2,
      alpha: this.selected ? 1 : 0.85,
    });
    if (this.selected) {
      g.roundRect(-4, -4, W + 8, H + 8, 15).stroke({ color: COLORS.gold, width: 2, alpha: 0.4 });
    }
    this.alpha = this.disabled ? 0.45 : 1;
  }
}
