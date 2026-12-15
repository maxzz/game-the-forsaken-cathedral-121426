import { Container, Graphics } from 'pixi.js';
import { DESIGN_H, DESIGN_W } from '../game/viewport';
import { REDUCED_MOTION } from '../game/motion';

/** Drifting dust in the torchlight, drawn as one redrawn Graphics layer. */
export class DustMotes extends Container {
  private readonly g = new Graphics();
  private readonly motes: { x: number; y: number; r: number; s: number; p: number }[] = [];
  private t = 0;

  constructor(count = 42) {
    super();
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: Math.random() * DESIGN_W,
        y: Math.random() * DESIGN_H,
        r: 1 + Math.random() * 2.6,
        s: 4 + Math.random() * 10,
        p: Math.random() * Math.PI * 2,
      });
    }
    this.addChild(this.g);
    this.draw();
  }

  update(dtMs: number): void {
    if (REDUCED_MOTION) return;
    this.t += dtMs / 1000;
    const dt = dtMs / 1000;
    for (const m of this.motes) {
      m.y -= dt * m.s * 0.35;
      m.x += Math.sin(this.t * 0.5 + m.p) * dt * 6 + dt * 2;
      if (m.y < -6) {
        m.y = DESIGN_H + 6;
        m.x = Math.random() * DESIGN_W;
      }
      if (m.x > DESIGN_W + 6) m.x = -6;
    }
    this.draw();
  }

  private draw(): void {
    const g = this.g;
    g.clear();
    for (const m of this.motes) {
      const tw = 0.35 + 0.3 * Math.sin(this.t * 1.7 + m.p);
      g.circle(m.x, m.y, m.r).fill({ color: 0xffe2ae, alpha: Math.max(0.08, tw) });
    }
  }
}
