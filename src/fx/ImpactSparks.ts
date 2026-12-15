import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** A burst of short bright streaks at the impact point. */
export async function playImpactSparks(
  parent: Container,
  x: number,
  y: number,
  color: number,
  count = 14,
): Promise<void> {
  const g = new Graphics();
  g.position.set(x, y);
  parent.addChild(g);
  const rays: { x: number; y: number; len: number; w: number; a: number }[] = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 34 + Math.random() * 62;
    rays.push({
      x: Math.cos(ang) * dist,
      y: Math.sin(ang) * dist * 0.8,
      len: 12 + Math.random() * 22,
      w: 2 + Math.random() * 3,
      a: 0.55 + Math.random() * 0.45,
    });
  }
  const draw = (scale: number, alpha: number) => {
    g.clear();
    for (const r of rays) {
      g.moveTo(r.x * scale * 0.4, r.y * scale * 0.4)
        .lineTo(r.x * scale, r.y * scale)
        .stroke({ color, width: r.w, alpha: r.a * alpha, cap: 'round' });
    }
    // hot core
    g.circle(0, 0, 13 * scale).fill({ color: 0xffffff, alpha: 0.85 * alpha });
    g.circle(0, 0, 24 * scale).fill({ color, alpha: 0.3 * alpha });
  };
  const state = { t: 0 };
  draw(0.3, 1);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.38),
    ease: 'power2.out',
    onUpdate: () => draw(0.3 + state.t * 0.9, 1 - state.t),
  });
  g.destroy();
}
