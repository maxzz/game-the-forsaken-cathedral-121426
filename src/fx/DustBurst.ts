import { Graphics, type Container } from 'pixi.js';
import { dur, tweenTo } from '../game/motion';

/** Cave dust kicked up by a heavy blow (warden smashes, cleric hammer). */
export async function playDustBurst(
  parent: Container,
  x: number,
  y: number,
  spread = 150,
): Promise<void> {
  const g = new Graphics();
  parent.addChild(g);
  const puffs = Array.from({ length: 12 }, () => ({
    dx: (Math.random() * 2 - 1) * spread,
    dy: -Math.random() * 46 - 6,
    r: 12 + Math.random() * 26,
    delay: Math.random() * 0.15,
  }));
  const state = { t: 0 };
  const draw = (t: number) => {
    g.clear();
    for (const p of puffs) {
      const lt = Math.max(0, Math.min(1, (t - p.delay) / (1 - p.delay || 1)));
      if (lt <= 0) continue;
      const alpha = Math.sin(lt * Math.PI) * 0.32;
      g.circle(x + p.dx * lt, y + p.dy * lt, p.r * (0.5 + lt * 0.9))
        .fill({ color: 0xb08c5a, alpha });
    }
    g.ellipse(x, y + 4, spread * (0.4 + t * 0.8), 14).fill({ color: 0x8a6a44, alpha: (1 - t) * 0.35 });
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(0.7),
    ease: 'power1.out',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
}
