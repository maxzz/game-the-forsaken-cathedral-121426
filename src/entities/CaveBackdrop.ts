import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import { DESIGN_H, DESIGN_W } from '../game/viewport';
import { REDUCED_MOTION } from '../game/motion';

/**
 * The cave cathedral: the generated wide painting as the far layer, with
 * code-drawn near layers for parallax — stalactite teeth along the top and
 * dark rocks gripping the bottom corners. The fighting floor sits in the
 * painting's sandy lower third.
 */
export class CaveBackdrop extends Container {
  private readonly bg: Sprite;
  private readonly farFade: Graphics;
  private readonly near: Graphics;
  private targetNx = 0;
  private nx = 0;
  private bgBaseX = 0;

  constructor(texture: Texture) {
    super();
    this.bg = new Sprite(texture);
    const scale = Math.max(DESIGN_W / texture.width, DESIGN_H / texture.height);
    this.bg.scale.set(scale);
    this.bgBaseX = (DESIGN_W - texture.width * scale) / 2;
    this.bg.position.set(this.bgBaseX, (DESIGN_H - texture.height * scale) / 2);
    this.addChild(this.bg);

    // top/bottom readability fades
    this.farFade = new Graphics();
    this.drawFades(this.farFade);
    this.addChild(this.farFade);

    this.near = new Graphics();
    this.drawNear(this.near);
    this.addChild(this.near);

    if (!REDUCED_MOTION) {
      window.addEventListener('pointermove', this.onPointer);
    }
  }

  private onPointer = (e: PointerEvent) => {
    this.targetNx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  };

  private drawFades(g: Graphics): void {
    g.clear();
    const strips = 8;
    for (let i = 0; i < strips; i++) {
      const a = 0.34 * (1 - i / strips);
      g.rect(0, (i * 22) / strips, DESIGN_W, 22 / strips + 1).fill({ color: 0x000000, alpha: a });
      g.rect(0, DESIGN_H - ((i + 1) * 26) / strips, DESIGN_W, 26 / strips + 1).fill({ color: 0x000000, alpha: a * 0.8 });
    }
  }

  private drawNear(g: Graphics): void {
    g.clear();
    const ink = 0x140d07;
    // stalactite teeth hanging from the top edge
    let x = -20;
    let i = 0;
    while (x < DESIGN_W + 40) {
      const w = 46 + ((i * 37) % 52);
      const len = 24 + ((i * 53) % 52);
      g.poly([x, 0, x + w, 0, x + w * (0.42 + ((i * 29) % 20) / 60), len]).fill({ color: ink, alpha: 0.88 });
      x += w * 0.82;
      i += 1;
    }
    // rock grips in the bottom corners
    g.poly([-30, DESIGN_H, -30, DESIGN_H - 120, 130, DESIGN_H - 66, 250, DESIGN_H - 96, 330, DESIGN_H])
      .fill({ color: ink, alpha: 0.85 });
    g.poly([DESIGN_W + 30, DESIGN_H, DESIGN_W + 30, DESIGN_H - 132, DESIGN_W - 140, DESIGN_H - 72, DESIGN_W - 260, DESIGN_H - 100, DESIGN_W - 340, DESIGN_H])
      .fill({ color: ink, alpha: 0.85 });
    // scattered pebbles along the floor line
    for (let j = 0; j < 26; j++) {
      const px = (j * 173) % DESIGN_W;
      const py = DESIGN_H - 52 - ((j * 41) % 30);
      g.ellipse(px, py, 14 + ((j * 31) % 22), 5 + ((j * 17) % 5)).fill({ color: ink, alpha: 0.5 });
    }
  }

  /** Per-frame parallax drift (eased toward the pointer). */
  update(dtMs: number): void {
    if (REDUCED_MOTION) return;
    const k = Math.min(1, dtMs / 240);
    this.nx += (this.targetNx - this.nx) * k;
    this.bg.x = this.bgBaseX - this.nx * 12;
    this.near.x = -this.nx * 30;
  }

  dispose(): void {
    window.removeEventListener('pointermove', this.onPointer);
  }
}
