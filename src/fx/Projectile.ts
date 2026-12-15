import { Graphics, type Container } from 'pixi.js';
import { REDUCED_MOTION, dur, tweenTo } from '../game/motion';

export type ProjectileKind = 'bolt' | 'arrow';

/**
 * A cast bolt (arcanist) or a crossbow bolt (scout) travelling from the
 * attacker's weapon toward the impact point. Resolves at the target.
 */
export async function playProjectile(
  parent: Container,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  kind: ProjectileKind,
  color: number,
): Promise<void> {
  const g = new Graphics();
  parent.addChild(g);
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const state = { t: 0 };
  const draw = (t: number) => {
    g.clear();
    const x = fromX + (toX - fromX) * t;
    const y = fromY + (toY - fromY) * t - Math.sin(Math.min(1, t) * Math.PI) * (kind === 'arrow' ? 8 : 26);
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    if (kind === 'bolt') {
      // trail of fading embers behind a bright core
      for (let i = 1; i <= 5; i++) {
        const tt = t - i * 0.045;
        if (tt < 0) continue;
        const tx = fromX + (toX - fromX) * tt;
        const ty = fromY + (toY - fromY) * tt - Math.sin(tt * Math.PI) * 26;
        g.circle(tx, ty, 9 - i).fill({ color, alpha: 0.5 - i * 0.08 });
      }
      g.circle(x, y, 15).fill({ color, alpha: 0.35 });
      g.circle(x, y, 9).fill({ color });
      g.circle(x, y, 4.5).fill({ color: 0xffffff });
    } else {
      const len = 34;
      const bx = x - dirX * len;
      const by = y - dirY * len;
      g.moveTo(bx, by).lineTo(x, y).stroke({ color: 0xd8b98a, width: 3.5, cap: 'round' });
      g.poly([
        x, y,
        x - dirX * 13 - dirY * 6, y - dirY * 13 + dirX * 6,
        x - dirX * 8, y - dirY * 8,
      ]).fill({ color: 0xf0e2c0 });
      g.poly([
        bx, by,
        bx - dirX * 8 - dirY * 6, by - dirY * 8 + dirX * 6,
        bx - dirX * 6, by - dirY * 6 - dirX * 4 - dirY * 2,
      ]).fill({ color: 0x9a7a4a });
    }
  };
  draw(0);
  await tweenTo(state, {
    t: 1,
    duration: dur(kind === 'bolt' ? 0.42 : 0.26),
    ease: kind === 'bolt' ? 'power1.inOut' : 'power1.in',
    onUpdate: () => draw(state.t),
  });
  g.destroy();
  void REDUCED_MOTION;
}
