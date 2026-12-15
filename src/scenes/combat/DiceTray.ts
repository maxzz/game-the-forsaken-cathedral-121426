import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { DiceView } from '../../entities/DiceView';
import { COLORS, FONT_BODY } from '../../game/theme';
import { REDUCED_MOTION, dur, fadeIn, fadeOut } from '../../game/motion';
import { audio } from '../../game/audio';

export interface TrayDie {
  value: number;
  rim: number;
  dark: boolean;
  /** 'acolyte' dice gather left, the warden's on the right. */
  side: 'left' | 'right';
}

/**
 * The stone tray the round's bones are thrown into: dice fling in from
 * both sides, bounce, settle showing the values the rules already chose,
 * then fade away to the panels. Under reduced motion they simply appear.
 */
export class DiceTray extends Container {
  private readonly trayLayer = new Container();
  private readonly diceLayer = new Container();

  constructor() {
    super();
    this.visible = false;
    const shade = new Graphics();
    shade.rect(0, 0, 1920, 1080).fill({ color: 0x000000, alpha: 0.45 });
    this.addChild(shade, this.trayLayer, this.diceLayer);

    const tray = new Graphics();
    const cx = 960;
    const cy = 520;
    tray.ellipse(cx, cy, 600, 230).fill({ color: 0x241708, alpha: 0.96 });
    tray.ellipse(cx, cy, 600, 230).stroke({ color: COLORS.goldDim, width: 4 });
    tray.ellipse(cx, cy, 545, 196).fill({ color: 0x17100a, alpha: 0.9 });
    tray.ellipse(cx, cy, 545, 196).stroke({ color: 0x55432a, width: 2 });
    this.trayLayer.addChild(tray);

    const label = new Text({
      text: '— THE BONES ARE CAST —',
      style: { fontFamily: FONT_BODY, fontSize: 27, fill: COLORS.gold, fontWeight: 'bold', align: 'center' },
    });
    label.anchor.set(0.5);
    label.position.set(cx, cy - 252);
    this.trayLayer.addChild(label);
  }

  private restSlot(index: number, count: number, side: 'left' | 'right'): { x: number; y: number } {
    const cx = side === 'left' ? 720 : 1200;
    const cy = 520;
    const cols = Math.max(1, Math.ceil(count / 2));
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      x: cx + (col - (cols - 1) / 2) * 118 + (row % 2 ? 22 : -12),
      y: cy + (row - 0.5) * 96 + (col % 2 ? 14 : -10),
    };
  }

  async throwAll(dice: TrayDie[]): Promise<void> {
    this.diceLayer.removeChildren().forEach((c) => c.destroy());
    this.trayLayer.alpha = 1;
    this.trayLayer.visible = true;
    this.diceLayer.alpha = 1;
    this.diceLayer.visible = true;
    this.visible = true;
    const views: DiceView[] = [];
    const leftCount = dice.filter((d) => d.side === 'left').length;
    const rightCount = dice.length - leftCount;
    let li = 0;
    let ri = 0;

    const created = dice.map((d, i) => {
      const view = new DiceView(92, d.rim, d.dark);
      view.setValue(d.value);
      const idx = d.side === 'left' ? li++ : ri++;
      const slot = this.restSlot(idx, d.side === 'left' ? leftCount : rightCount, d.side);
      this.diceLayer.addChild(view);
      views.push(view);
      return { view, slot, die: d, i };
    });

    if (REDUCED_MOTION) {
      created.forEach(({ view, slot }) => view.position.set(slot.x, slot.y));
      await fadeIn(this.trayLayer, 0.25);
      await new Promise<void>((r) => gsap.delayedCall(0.55, r));
    } else {
      audio.roll();
      const flights = created.map(({ view, slot, die, i }) => {
        const fromLeft = die.side === 'left';
        const startX = fromLeft ? 180 : 1740;
        const startY = 300 + (i % 4) * 90;
        view.position.set(startX, startY);
        view.rotation = (Math.random() * 2 - 1) * 2;
        const delay = i * 0.07;
        const midX = slot.x + (Math.random() * 2 - 1) * 160;
        const midY = slot.y - 130 - Math.random() * 60;
        const tl = gsap.timeline({ delay });
        tl.to(view, { x: midX, y: midY, rotation: view.rotation + (Math.random() * 4 - 2), duration: 0.42, ease: 'power2.out' })
          .to(view, { x: slot.x, y: slot.y, rotation: (Math.random() * 2 - 1) * 0.25, duration: 0.34, ease: 'bounce.out' });
        gsap.delayedCall(delay + 0.68, () => audio.clack());
        return tl;
      });
      await Promise.all(flights.map((tl) => tl.then()));
      await new Promise<void>((r) => gsap.delayedCall(dur(0.5), r));
    }

    await Promise.all([fadeOut(this.trayLayer, 0.3), fadeOut(this.diceLayer, 0.3)]);
    views.forEach((v) => v.destroy());
    this.diceLayer.removeChildren();
    this.visible = false;
  }
}
