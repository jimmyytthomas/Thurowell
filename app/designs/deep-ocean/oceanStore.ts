import { useSyncExternalStore } from 'react';

/** Small shared state, so the ocean can outlive the page that opened it. */
type OceanState = {
  showFish: boolean;
  /** The moving scene is running (rather than the still picture). */
  isLive: boolean;
  /** The session page was opened from the ocean home page. */
  isOceanSession: boolean;
  /** Breathing has begun and the session's own screen now hides the ocean. */
  isCovered: boolean;
};

let state: OceanState = { showFish: true, isLive: false, isOceanSession: false, isCovered: false };
const initialState = state;
const listeners = new Set<() => void>();

export function setOcean(change: Partial<OceanState>): void {
  const next = { ...state, ...change };
  const hasChanged = (Object.keys(change) as (keyof OceanState)[]).some((key) => next[key] !== state[key]);
  if (!hasChanged) return;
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
