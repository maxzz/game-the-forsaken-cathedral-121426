import { Text } from 'pixi.js';
import { FONT_BODY } from '../game/theme';
import { dur, tweenTo } from '../game/motion';
import type { Container } from 'pixi.js';

/** Damage/heal numbers that rise and fade. Fire-and-forget. */
export function spawnFloatingText(
  parent: Container,
  x: number,
  y: number,
  text: string,
  color: number,
  size = 40,
): void {
  const t = new Text({
    text,
    style: {
      fontFamily: FONT_BODY,
      fontSize: size,
      fill: color,
      fontWeight: 'bold',
      stroke: { color: 0x000000, width: 5, alpha: 0.65 },
      align: 'center',
    },
  });
  t.anchor.set(0.5);
  t.position.set(x, y);
  parent.addChild(t);
  const rise = dur(0.9);
  void tweenTo(t, { y: y - 84, duration: rise, ease: 'power1.out' });
  void tweenTo(t, {
    alpha: 0,
    duration: dur(0.4),
    delay: rise * 0.55,
    ease: 'power1.in',
    onComplete: () => t.destroy(),
  });
}
