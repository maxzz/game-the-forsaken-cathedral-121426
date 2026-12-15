import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_BODY } from '../game/theme';

export interface PlateInfo {
  name: string;
  hp: number;
  maxHp: number;
  block: number;
  active: boolean;
  dead: boolean;
}

/** Name + health bar + block badge floating over a fighter's head. */
export class HealthPlate extends Container {
  private readonly g = new Graphics();
  private readonly nameText: Text;
  private readonly w: number;
  private accent: number;

  constructor(accent: number, width = 196, nameSize = 24) {
    super();
    this.accent = accent;
    this.w = width;
    this.nameText = new Text({
      text: '',
      style: {
        fontFamily: FONT_BODY,
        fontSize: nameSize,
        fill: COLORS.parchment,
        fontWeight: 'bold',
        align: 'center',
        stroke: { color: 0x000000, width: 4, alpha: 0.6 },
      },
    });
    this.nameText.anchor.set(0.5, 1);
    this.nameText.position.set(0, -23);
    this.addChild(this.g, this.nameText);
  }

  setAccent(accent: number): void {
    this.accent = accent;
  }

  update(info: PlateInfo): void {
    this.nameText.text = info.name;
    this.nameText.style.fill = info.dead ? 0x8a8172 : info.active ? COLORS.gold : COLORS.parchment;
    const w = this.w;
    const barH = 15;
    const pct = Math.max(0, Math.min(1, info.hp / Math.max(1, info.maxHp)));
    const g = this.g;
    g.clear();
    // plate backing
    g.roundRect(-w / 2 - 5, -barH - 5, w + 10, barH + 10, 7).fill({ color: 0x0d0906, alpha: info.dead ? 0.45 : 0.72 });
    g.roundRect(-w / 2 - 5, -barH - 5, w + 10, barH + 10, 7).stroke({
      color: info.active ? COLORS.gold : this.accent,
      width: info.active ? 2.5 : 1.5,
      alpha: info.dead ? 0.4 : 0.9,
    });
    // health fill: green -> amber -> red
    const fillColor = pct > 0.5 ? 0x6fae4e : pct > 0.25 ? 0xd99a35 : 0xc23b3b;
    g.roundRect(-w / 2, -barH, w, barH, 5).fill({ color: 0x2a1410, alpha: 0.95 });
    if (pct > 0) {
      g.roundRect(-w / 2, -barH, Math.max(8, w * pct), barH, 5).fill({ color: fillColor });
    }
    // block badge at the right end of the bar
    if (info.block > 0) {
      const bx = w / 2 + 16;
      g.poly([bx - 9, -barH - 4, bx + 9, -barH - 4, bx + 9, -barH + 6, bx, -barH + 14, bx - 9, -barH + 6])
        .fill({ color: 0x7fb4d8 })
        .stroke({ color: 0xdff2ff, width: 1.5 });
    }
    this.alpha = info.dead ? 0.55 : 1;
  }

  setBlockLabel(block: number): void {
    // kept for callers that render block separately; HealthPlate draws its own badge.
    void block;
  }
}
