/**
 * Fixed 1920x1080 design space, letterboxed and centred in any window.
 * DOM overlays (roster name fields) project through `toScreen`.
 */
export const DESIGN_W = 1920;
export const DESIGN_H = 1080;

export class Viewport {
  scale = 1;
  offsetX = 0;
  offsetY = 0;
  width = DESIGN_W;
  height = DESIGN_H;

  resize(windowW: number, windowH: number): void {
    this.width = windowW;
    this.height = windowH;
    this.scale = Math.min(windowW / DESIGN_W, windowH / DESIGN_H);
    this.offsetX = (windowW - DESIGN_W * this.scale) / 2;
    this.offsetY = (windowH - DESIGN_H * this.scale) / 2;
  }

  /** Design coordinates -> CSS pixels (for absolutely-positioned DOM). */
  toScreen(x: number, y: number): { x: number; y: number } {
    return { x: this.offsetX + x * this.scale, y: this.offsetY + y * this.scale };
  }

  sizeToScreen(w: number, h?: number): { w: number; h: number } {
    return { w: w * this.scale, h: (h ?? w) * this.scale };
  }
}
