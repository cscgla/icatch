import type { Unsubscribe } from "./types";

/** Tiny typed listener set used by adapters and the gaze context. */
export class Emitter<T> {
  private listeners = new Set<(value: T) => void>();

  on(cb: (value: T) => void): Unsubscribe {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  emit(value: T): void {
    for (const cb of [...this.listeners]) {
      try {
        cb(value);
      } catch (err) {
        console.error("[gaze] listener failed", err);
      }
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
