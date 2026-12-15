import type { Viewport } from '../game/viewport';

/**
 * A roster name field: a real DOM <input> projected over the canvas at
 * design coordinates, so the world's text stays in Pixi while editing
 * stays native (selection, IME, mobile keyboards).
 */
export class TextField {
  readonly input: HTMLInputElement;
  private designX: number;
  private designY: number;
  private designW: number;
  private designH: number;
  onInput: ((value: string) => void) | null = null;
  private readonly viewport: Viewport;

  constructor(parent: HTMLElement, viewport: Viewport, x: number, y: number, w: number, h: number, initial: string) {
    this.viewport = viewport;
    this.designX = x;
    this.designY = y;
    this.designW = w;
    this.designH = h;
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'name-field';
    this.input.value = initial;
    this.input.maxLength = 18;
    this.input.setAttribute('autocomplete', 'off');
    this.input.setAttribute('spellcheck', 'false');
    this.input.addEventListener('input', () => this.onInput?.(this.input.value));
    parent.appendChild(this.input);
    this.layout();
  }

  get value(): string {
    return this.input.value;
  }

  setEnabled(enabled: boolean): void {
    this.input.disabled = !enabled;
    this.input.style.opacity = enabled ? '1' : '0.35';
  }

  layout(): void {
    const p = this.viewport.toScreen(this.designX, this.designY);
    const s = this.viewport.sizeToScreen(this.designW, this.designH);
    this.input.style.left = `${p.x}px`;
    this.input.style.top = `${p.y}px`;
    this.input.style.width = `${s.w}px`;
    this.input.style.height = `${s.h}px`;
    this.input.style.fontSize = `${Math.max(11, 17 * this.viewport.scale)}px`;
  }

  setDesignPos(x: number, y: number, w: number, h: number): void {
    this.designX = x;
    this.designY = y;
    this.designW = w;
    this.designH = h;
    this.layout();
  }

  show(): void {
    this.input.style.display = '';
    this.layout();
  }

  hide(): void {
    this.input.style.display = 'none';
  }

  dispose(): void {
    this.input.remove();
  }
}
