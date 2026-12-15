import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** Hymn: soft motes rising around the singer. */
export async function playHealMotes(
  parent: Container,
  x: number,
  y: number,
  color = 0x8fe89a,
): Promise<void> {
  const g = new Graphics();
  parent.addChild(g);
  const motes = Array.from({ length: 16 }, (_, i) => ({
    phase: i / 16,
    dx: (Math.random() * 2 - 1) * 70,
    r: 2.5 + Math.random() * 4,
    sway: Math.random() * Math.PI * 2,
  }));
  const state = { t: 0 };
  const draw = (t: number) => {
    g.clear();
    const alpha = Math.sin(Math.min(1, t) * Math.PI);
    for (const m of motes) {
      const p = (m.phase + t * 0.9) % 1;
      const mx = x + m.dx + Math.sin(m.sway + t * 5) * 8;
      const my = y - p * 230;
      g.circle(mx, my, m.r).fill({ color, alpha: alpha * (1 - p) * 0.85 });
      g.circle(mx, my, m.r * 0.45).fill({ color: 0xffffff, alpha: alpha * (1 - p) * 0.7 });
    }
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.85),
    ease: 'power1.out',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
}
