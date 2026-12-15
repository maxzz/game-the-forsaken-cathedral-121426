import type { AppState } from '../modules/types';

type Listener = (state: AppState) => void;

/**
 * The single holder of app state. Commands replace the state; subscribers
 * (scenes) redraw from what comes back. While an animation plays, the
 * scene holds off dispatching further commands, so a click can never get
 * ahead of what is on screen.
 */
export class Store {
  private state: AppState;
  private listeners = new Set<Listener>();

  constructor(initial: AppState) {
    this.state = initial;
  }

  getState(): AppState {
    return this.state;
  }

  update(fn: (state: AppState) => AppState): AppState {
    this.state = fn(this.state);
    for (const l of this.listeners) l(this.state);
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
