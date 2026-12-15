import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** Guard/Brace: a hexagonal ward flares up around the fighter. */
export async function playWardFlash(
  parent: Container,
  x: number,
  y: number,
  color: number,
  radius = 120,
): Promise<void> {
  const g = new Graphics();
  parent.addChild(g);
  const state = { t: 0 };
  const draw = (t: number) => {
    g.clear();
    const alpha = Math.sin(Math.min(1, t) * Math.PI);
    if (alpha <= 0) return;
    const cy = y - radius * 0.95;
    const pts: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      pts.push(x + Math.cos(a) * radius, cy + Math.sin(a) * radius * 1.25);
    }
    g.poly(pts).fill({ color, alpha: alpha * 0.16 });
    g.poly(pts).stroke({ color, width: 3, alpha: alpha * 0.9 });
    g.poly(pts).stroke({ color: 0xffffff, width: 1, alpha: alpha * 0.5 });
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.55),
    ease: 'power1.out',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
}
