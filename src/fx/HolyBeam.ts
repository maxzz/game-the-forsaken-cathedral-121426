import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** Judgment: a vertical pillar of light swallowing the target. */
export async function playHolyBeam(
  parent: Container,
  x: number,
  y: number,
  color = 0xffe9a8,
): Promise<void> {
  const g = new Graphics();
  parent.addChild(g);
  const state = { t: 0 };
  const h = 620;
  const draw = (t: number) => {
    g.clear();
    if (t <= 0 || t >= 1) return;
    const alpha = Math.sin(t * Math.PI);
    const wHalf = 26 + Math.sin(t * Math.PI * 2) * 5;
    // outer glow tapering upward
    g.poly([-wHalf * 1.9, y, -wHalf * 0.5, y - h, wHalf * 0.5, y - h, wHalf * 1.9, y])
      .fill({ color, alpha: alpha * 0.28 });
    g.poly([-wHalf, y, -wHalf * 0.4, y - h, wHalf * 0.4, y - h, wHalf, y])
      .fill({ color, alpha: alpha * 0.75 });
    g.poly([-wHalf * 0.35, y, -wHalf * 0.15, y - h, wHalf * 0.15, y - h, wHalf * 0.35, y])
      .fill({ color: 0xffffff, alpha: alpha * 0.9 });
    // ground flare
    g.ellipse(x, y, wHalf * 3.2, 16).fill({ color, alpha: alpha * 0.5 });
    // rising motes
    for (let i = 0; i < 6; i++) {
      const phase = (t * 1.4 + i / 6) % 1;
      const mx = x + Math.sin(i * 2.4) * wHalf * 1.4;
      const my = y - phase * 260;
      g.circle(mx, my, 4).fill({ color: 0xffffff, alpha: alpha * (1 - phase) * 0.8 });
    }
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.65),
    ease: 'power1.inOut',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
}
