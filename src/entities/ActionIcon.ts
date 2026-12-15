import type { Graphics } from 'pixi.js';
import type { ActionId } from '../modules/types';

/**
 * Minimal vector glyphs for the five action cards, drawn centred at 0,0
 * inside a box of `s` pixels. One function per icon keeps them reviewable.
 */

function rot(x: number, y: number, a: number): [number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

function poly(g: Graphics, pts: [number, number][], color: number, alpha = 1): void {
  const flat = pts.flat();
  g.poly(flat).fill({ color, alpha });
}

const ACTION_COLORS: Record<ActionId, number> = {
  strike: 0xe8e2d0,
  guard: 0x7fb4d8,
  hymn: 0x8fe89a,
  reckless: 0xff7a4d,
  judgment: 0xffe9a8,
};

export function actionColor(id: ActionId): number {
  return ACTION_COLORS[id];
}

export function drawActionIcon(g: Graphics, id: ActionId, s: number): void {
  const u = s / 2;
  switch (id) {
    case 'strike': {
      // diagonal sword, tip up-right
      const a = -Math.PI / 4;
      const blade: [number, number][] = [
        rot(-u * 0.16, u * 0.95, a), rot(u * 0.16, u * 0.95, a), rot(u * 0.16, -u * 0.55, a),
        rot(0, -u * 1.05, a), rot(-u * 0.16, -u * 0.55, a),
      ];
      poly(g, blade, ACTION_COLORS.strike);
      const guard: [number, number][] = [rot(-u * 0.5, u * 1.0, a), rot(u * 0.5, u * 1.0, a), rot(u * 0.5, u * 1.22, a), rot(-u * 0.5, u * 1.22, a)];
      poly(g, guard, 0xc9a24d);
      break;
    }
    case 'guard': {
      // heater shield
      g.poly([
        -u * 0.75, -u * 0.8, u * 0.75, -u * 0.8, u * 0.75, u * 0.1,
        u * 0.35, u * 0.75, 0, u * 0.95, -u * 0.35, u * 0.75, -u * 0.75, u * 0.1,
      ]).fill({ color: ACTION_COLORS.guard, alpha: 0.9 });
      g.poly([-u * 0.16, -u * 0.45, u * 0.16, -u * 0.45, u * 0.16, u * 0.3, 0, u * 0.55, -u * 0.16, u * 0.3])
        .fill({ color: 0xeaf6ff });
      break;
    }
    case 'hymn': {
      // flame
      g.beginPath();
      g.moveTo(0, -u * 0.95);
      g.bezierCurveTo(u * 0.55, -u * 0.3, u * 0.72, u * 0.05, u * 0.62, u * 0.45);
      g.bezierCurveTo(u * 0.5, u * 0.85, u * 0.22, u * 1.0, 0, u * 1.0);
      g.bezierCurveTo(-u * 0.22, u * 1.0, -u * 0.5, u * 0.85, -u * 0.62, u * 0.45);
      g.bezierCurveTo(-u * 0.72, u * 0.05, -u * 0.4, -u * 0.2, -u * 0.2, -u * 0.42);
      g.bezierCurveTo(-u * 0.1, -u * 0.2, -u * 0.05, -u * 0.1, 0, -u * 0.05);
      g.bezierCurveTo(u * 0.16, -u * 0.32, u * 0.08, -u * 0.62, 0, -u * 0.95);
      g.fill({ color: ACTION_COLORS.hymn, alpha: 0.92 });
      g.beginPath();
      g.moveTo(0, u * 0.15);
      g.bezierCurveTo(u * 0.3, u * 0.4, u * 0.28, u * 0.68, 0, u * 0.85);
      g.bezierCurveTo(-u * 0.28, u * 0.68, -u * 0.3, u * 0.4, 0, u * 0.15);
      g.fill({ color: 0xeaffea });
      break;
    }
    case 'reckless': {
      // lightning bolt
      poly(g, [
        [u * 0.25, -u * 1.0], [-u * 0.45, u * 0.15], [-u * 0.02, u * 0.15],
        [-u * 0.25, u * 1.0], [u * 0.48, -u * 0.18], [u * 0.05, -u * 0.18],
      ], ACTION_COLORS.reckless);
      break;
    }
    case 'judgment': {
      // radiant star with beam
      const star: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const rOut = u * 0.95;
        const rIn = u * 0.38;
        star.push(rot(Math.cos(a) * rOut, Math.sin(a) * rOut, 0));
        const a2 = a + Math.PI / 8;
        star.push(rot(Math.cos(a2) * rIn, Math.sin(a2) * rIn, 0));
      }
      poly(g, star, ACTION_COLORS.judgment);
      g.circle(0, 0, u * 0.3).fill({ color: 0xffffff });
      break;
    }
  }
}
