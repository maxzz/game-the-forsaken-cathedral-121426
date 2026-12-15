import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** A crescent slash that sweeps across the target (blade knight / cleric). */
export async function playSlashArc(
  parent: Container,
  x: number,
  y: number,
  color: number,
  facing = 1,
): Promise<void> {
  const g = new Graphics();
  g.position.set(x, y);
  parent.addChild(g);
  const state = { t: 0 };
  const draw = (t: number) => {
    g.clear();
    if (t <= 0 || t >= 1) return;
    const r = 95;
    const sweep = Math.PI * (0.25 + t * 1.1);
    const start = -Math.PI * 0.75 * facing;
    const end = start + sweep * facing;
    // thick glowing crescent: outer arc down, inner arc back
    g.moveTo(Math.cos(start) * r, Math.sin(start) * r);
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const a = start + ((end - start) * i) / steps;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    for (let i = steps; i >= 0; i--) {
      const a = start + ((end - start) * i) / steps;
      g.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
    }
    g.closePath();
    const alpha = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.9;
    g.fill({ color, alpha });
    g.fill({ color: 0xffffff, alpha: alpha * 0.35 });
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.34),
    ease: 'power2.in',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
}
