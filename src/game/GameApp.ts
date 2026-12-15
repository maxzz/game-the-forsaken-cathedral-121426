import { Application, Container } from 'pixi.js';
import gsap from 'gsap';
import { createAppState } from '../modules/app';
import { loadAllAssets, type LoadedAssets } from './assets';
import { audio } from './audio';
import { Store } from './store';
import { Viewport } from './viewport';
import { dispose } from './motion';
import { RosterScene } from '../scenes/RosterScene';
import { CombatScene } from '../scenes/CombatScene';
import { EndingScene } from '../scenes/EndingScene';
import type { Scene } from '../scenes/Scene';
import type { AppState } from '../modules/types';

/**
 * Owns the Pixi application, the store, the letterboxed viewport and the
 * current scene. Picks the scene from the state and fades between them.
 * Keyboard: Enter/Space = current gold button, 1-5 = action cards,
 * L = chronicle, M = sound. (Skipped while typing in a name field.)
 */
export class GameApp {
  readonly pixi: Application;
  readonly store: Store;
  private readonly viewport = new Viewport();
  private readonly root = new Container();
  private active: Scene | null = null;
  private activeScreen: AppState['screen'] | null = null;
  private assets: LoadedAssets | null = null;
  private switching = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly uiLayer: HTMLElement,
  ) {
    this.pixi = new Application();
    this.store = new Store(createAppState());
  }

  async init(): Promise<void> {
    // NOTE: no Pixi `resizeTo` — in this Pixi version it sets the canvas CSS
    // size to backing-store pixels (CSS × resolution), so on a 150% display
    // the canvas overflows the window by exactly that factor. We size the
    // canvas ourselves in fitCanvas() and force its CSS size to match the
    // host box; the backing store still gets the full resolution.
    await this.pixi.init({
      antialias: true,
      background: 0x0b0805,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoStart: true,
    });
    this.host.appendChild(this.pixi.canvas);
    this.pixi.stage.addChild(this.root);

    window.addEventListener('resize', this.onResize);
    // Pane resizes inside the IDE don't always fire window resize.
    this.resizeObserver = new ResizeObserver(() => this.layout());
    this.resizeObserver.observe(this.host);
    window.addEventListener('pointerdown', this.onFirstGesture);
    window.addEventListener('keydown', this.onKeyDown);
    this.layout();

    const fill = document.getElementById('loading-fill');
    const label = document.getElementById('loading-label');
    this.assets = await loadAllAssets((what, fraction) => {
      if (fill) fill.style.width = `${Math.round(fraction * 100)}%`;
      if (label) label.textContent = what;
    });

    const loading = document.getElementById('loading');
    if (loading) {
      loading.style.opacity = '0';
      setTimeout(() => loading.remove(), 450);
    }

    this.store.subscribe((s) => this.syncScene(s));
    this.syncScene(this.store.getState());

    if (import.meta.env.DEV) {
      (window as unknown as { __game?: unknown }).__game = { store: this.store, app: this.pixi, game: this };
    }
  }

  private onFirstGesture = (): void => {
    audio.unlock();
  };

  private onResize = (): void => {
    this.layout();
  };

  private resizeObserver: ResizeObserver | null = null;
  private canvasW = 0;
  private canvasH = 0;

  /**
   * Size the renderer backing store AND its CSS box to the host element.
   * renderer.resize() alone leaves the CSS size at backing pixels under
   * devicePixelRatio > 1, which overflows the window; the last two lines
   * pin the displayed size to the host box.
   */
  private fitCanvas(): { w: number; h: number } {
    const w = this.host.clientWidth || window.innerWidth;
    const h = this.host.clientHeight || window.innerHeight;
    if (w > 0 && h > 0 && (w !== this.canvasW || h !== this.canvasH)) {
      this.canvasW = w;
      this.canvasH = h;
      this.pixi.renderer.resize(w, h);
      const canvas = this.pixi.canvas;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    return { w, h };
  }

  private layout(): void {
    const { w, h } = this.fitCanvas();
    this.viewport.resize(w, h);
    this.root.scale.set(this.viewport.scale);
    this.root.position.set(this.viewport.offsetX, this.viewport.offsetY);
    this.active?.onLayout?.();
  }

  private makeScene(screen: AppState['screen']): Scene {
    const assets = this.assets!;
    switch (screen) {
      case 'roster':
        return new RosterScene({ store: this.store, assets, viewport: this.viewport, uiLayer: this.uiLayer });
      case 'combat':
        return new CombatScene({ store: this.store, assets, stone: assets.stone, ticker: this.pixi.ticker });
      case 'ending':
        return new EndingScene(this.store, assets);
    }
  }

  private async syncScene(state: AppState): Promise<void> {
    if (!this.assets || this.switching) {
      // A switch is already running; refresh the incoming scene directly.
      if (!this.switching) this.active?.refresh(state);
      return;
    }
    if (state.screen === this.activeScreen) {
      this.active?.refresh(state);
      return;
    }

    this.switching = true;
    const previous = this.active;
    const nextScreen = state.screen;
    this.activeScreen = nextScreen;

    if (previous) {
      await gsap.to(this.root, { alpha: 0, duration: 0.22, ease: 'power1.in' }).then();
      previous.destroy();
      this.root.removeChild(previous.container);
    }

    const scene = this.makeScene(nextScreen);
    this.active = scene;
    this.root.addChild(scene.container);
    scene.refresh(this.store.getState());
    this.layout();
    await gsap.to(this.root, { alpha: 1, duration: 0.3, ease: 'power1.out' }).then();
    this.switching = false;
    // catch any state that changed during the fade
    scene.refresh(this.store.getState());
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    const typing = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
    if (typing) {
      if (e.code === 'Enter') (target as HTMLInputElement).blur();
      return;
    }
    audio.unlock();

    if (e.code === 'Enter' || e.code === 'Space') {
      if (this.active?.pressPrimary?.()) {
        e.preventDefault();
      }
      return;
    }
    if (e.code === 'KeyM') {
      audio.toggle();
      this.active?.refresh(this.store.getState());
      return;
    }
    if (e.code === 'KeyL') {
      this.active?.toggleLog?.();
      return;
    }
    if (/^Digit[1-5]$/.test(e.code)) {
      const n = Number(e.code.slice(5));
      this.active?.onCardKey?.(n);
    }
  };

  destroy(): void {
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerdown', this.onFirstGesture);
    window.removeEventListener('keydown', this.onKeyDown);
    this.active?.destroy();
    if (this.active) dispose(this.active.container);
    void this.pixi.destroy(true);
  }
}
