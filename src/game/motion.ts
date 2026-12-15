import gsap from 'gsap';
import type { Container } from 'pixi.js';

/**
 * Animation helpers. Every animation is a GSAP tween; `dispose` stops a
 * container's tweens before destroying it, because a tween left running on
 * a destroyed Pixi object breaks every other tween in the same frame.
 */

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

const reduced = prefersReducedMotion();
export const REDUCED_MOTION = reduced;

/** Shortened duration under reduced motion (fades instead of travel). */
export function dur(seconds: number): number {
  return reduced ? Math.min(seconds, 0.12) : seconds;
}

export function delay(seconds: number): Promise<void> {
  return new Promise((resolve) => {
    gsap.delayedCall(Math.max(0.01, dur(seconds)), resolve);
  });
}

export function tweenTo(
  target: object,
  vars: gsap.TweenVars,
): Promise<gsap.core.Tween> {
  return new Promise((resolve) => {
    const tween = gsap.to(target, {
      ...vars,
      duration: dur(typeof vars.duration === 'number' ? vars.duration : 0.3),
      onComplete: () => {
        vars.onComplete?.();
        resolve(tween);
      },
    });
  });
}

export function fadeIn(target: Container, seconds = 0.35): Promise<gsap.core.Tween> {
  target.alpha = 0;
  target.visible = true;
  return tweenTo(target, { alpha: 1, duration: seconds, ease: 'power1.out' });
}

export function fadeOut(target: Container, seconds = 0.25): Promise<gsap.core.Tween> {
  return tweenTo(target, {
    alpha: 0,
    duration: seconds,
    ease: 'power1.in',
    onComplete: () => {
      target.visible = false;
    },
  });
}

/** Brief positional jitter for impacts. No-op under reduced motion. */
export function shake(target: Container, magnitude = 8, seconds = 0.28): void {
  if (reduced) return;
  const ox = target.x;
  const oy = target.y;
  const tl = gsap.timeline();
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    const m = magnitude * (1 - i / steps);
    tl.to(target, {
      x: ox + (Math.random() * 2 - 1) * m,
      y: oy + (Math.random() * 2 - 1) * m * 0.6,
      duration: seconds / steps,
      ease: 'none',
    });
  }
  tl.to(target, { x: ox, y: oy, duration: 0.05, ease: 'none' });
}

/** Stop every tween under a container, then destroy it. */
export function dispose(container: Container): void {
  const stop = (c: Container) => {
    gsap.killTweensOf(c);
    gsap.killTweensOf(c.scale);
    c.children.forEach((child) => stop(child as Container));
  };
  stop(container);
  container.destroy({ children: true });
}

/** Kill tweens of a single container's common animated properties. */
export function killTweens(target: object): void {
  gsap.killTweensOf(target);
}
