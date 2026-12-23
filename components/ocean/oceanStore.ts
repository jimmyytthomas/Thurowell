import { useSyncExternalStore } from 'react';

/** What the ocean behind the pages needs to know about the screen in front of it. */
type OceanState = {
  /** Someone is breathing along: go a little deeper, and draw less to save battery. */
  isBreathing: boolean;
};

let state: OceanState = { isBreathing: false };
const initialState = state;
const listeners = new Set<() => void>();

export function setOcean(next: OceanState): void {
  if (next.isBreathing === state.isBreathing) return;
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOcean(): OceanState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initialState,
  );
}
