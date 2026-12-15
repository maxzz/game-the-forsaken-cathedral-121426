import { Container, Graphics, Text } from 'pixi.js';
import gsap from 'gsap';
import { FONT_BODY } from '../game/theme';
import { REDUCED_MOTION, dur } from '../game/motion';

/**
 * A d12 drawn as a faceted hexagon (the front face of a dodecahedron):
 * stone face, facet lines to the centre, owner's rim colour, big value.
 * Acolytes throw pale limestone dice; the warden throws obsidian.
 */
export class DiceView extends Container {
  private readonly g = new Graphics();
  private readonly valueText: Text;
  private readonly diameter: number;
  private rimColor: number;
  private dark: boolean;
  private value = 0;
  private dimmed = false;

  constructor(diameter: number, rimColor: number, dark = false) {
    super();
    this.diameter = diameter;
    this.rimColor = rimColor;
    this.dark = dark;
    this.valueText = new Text({
      text: '',
      style: {
        fontFamily: FONT_BODY,
        fontSize: diameter * 0.44,
        fill: dark ? 0xf0a030 : 0x2a1c0e,
        fontWeight: 'bold',
        align: 'center',
      },
    });
    this.valueText.anchor.set(0.5);
    this.addChild(this.g, this.valueText);
    this.redraw();
  }

  setValue(v: number): void {
    this.value = v;
    this.valueText.text = v > 0 ? String(v) : '';
    this.redraw();
  }

  setRim(color: number): void {
    this.rimColor = color;
    this.redraw();
  }

  setDim(dim: boolean): void {
    this.dimmed = dim;
    this.alpha = dim ? 0.38 : 1;
    this.redraw();
  }

  get currentValue(): number {
    return this.value;
  }

  /** Small scale pop for selection / assignment feedback. */
  pop(): void {
    if (REDUCED_MOTION) return;
    gsap.timeline()
      .to(this.scale, { x: 1.14, y: 1.14, duration: dur(0.1), ease: 'power2.out' })
      .to(this.scale, { x: 1, y: 1, duration: dur(0.18), ease: 'elastic.out(1.2, 0.5)' });
  }

  private redraw(): void {
    const g = this.g;
    const r = this.diameter / 2;
    g.clear();
    const pts: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    const face = this.dark ? 0x2e2438 : 0xd9cdb2;
    const faceShade = this.dark ? 0x1d1726 : 0xbfae8c;
    g.poly(pts).fill({ color: face });
    // lower facet shading
    g.poly([pts[4], pts[6], pts[8], 0, 0]).fill({ color: faceShade, alpha: 0.55 });
    // facet lines from centre to vertices
    for (let i = 0; i < 6; i++) {
      g.moveTo(0, 0).lineTo(pts[i * 2], pts[i * 2 + 1]);
    }
    g.stroke({ color: this.dark ? 0x55486b : 0x8a7a58, width: Math.max(1, r * 0.045), alpha: 0.8 });
    // inner facet hexagon
    const inner: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      inner.push(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52);
    }
    g.poly(inner).stroke({ color: this.dark ? 0x6b5a86 : 0xa08a62, width: Math.max(1, r * 0.04), alpha: 0.65 });
    // rim
    g.poly(pts).stroke({ color: this.rimColor, width: Math.max(2, r * 0.09) });
    this.alpha = this.dimmed ? 0.38 : 1;
  }
}
