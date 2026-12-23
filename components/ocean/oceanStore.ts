import { useSyncExternalStore } from 'react';

/** What the ocean behind the pages needs to know about the screen in front of it. */
type OceanState = {
  /** Someone is breathing along: go a little deeper, and draw less to save battery. */
  isBreathing: boolean;
  /** The page being moved to, so the water can start moving before that page appears. */
  headingTo: string | null;
  /** The strip of screen with no words in it, in pixels from the top. Null means no fish. */
  fishLane: FishLane | null;
};

export type FishLane = { top: number; bottom: number };

const initialState: OceanState = { isBreathing: false, headingTo: null, fishLane: null };
let state = initialState;
const listeners = new Set<() => void>();

export function setOcean(change: Partial<OceanState>): void {
  const next = { ...state, ...change };
  if (
    next.isBreathing === state.isBreathing &&
    next.headingTo === state.headingTo &&
    next.fishLane?.top === state.fishLane?.top &&
    next.fishLane?.bottom === state.fishLane?.bottom
  ) {
    return;
  }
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
