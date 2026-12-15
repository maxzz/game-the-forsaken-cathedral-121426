import type { Container } from 'pixi.js';
import type { AppState } from '../modules/types';

/** A full screen. GameApp creates, refreshes and disposes scenes. */
export interface Scene {
  container: Container;
  refresh(state: AppState): void;
  destroy(): void;
  /** Viewport changed (DOM overlays reposition). */
  onLayout?(): void;
  /** Enter/Space: press the current panel's gold button. True if handled. */
  pressPrimary?(): boolean;
  /** Keys 1-5 while planning. True if handled. */
  onCardKey?(n: number): boolean;
  /** L key: toggle the chronicle. True if handled. */
  toggleLog?(): boolean;
}
