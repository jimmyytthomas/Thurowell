'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playBreathAudio,
  soundKindForPhaseLabel,
  stopBreathAudio,
  unlockBreathAudio,
} from '@/lib/breathAudio';
import { nextPhase, phaseStartSeconds, sessionSeconds } from '@/lib/sessionClock';
import type { BreathProtocolConfig } from '@/types';

const COUNT_IN = 3;
const FROZEN_MS = 1200; // later than this means the device slept or the app was put away
const SOFT_STOP_SECONDS = 0.35;

export type SessionMode = 'ready' | 'countIn' | 'breathing' | 'paused';

type ClockState = {
  mode: SessionMode;
  /** 3, 2, 1 before breathing, then the seconds left in this phase. */
  count: number;
  cycle: number;
  phaseIndex: number;
  secondsLeft: number;
};

const READY: ClockState = { mode: 'ready', count: COUNT_IN, cycle: 1, phaseIndex: 0, secondsLeft: 0 };

interface BreathingClock extends ClockState {
  start: () => void;
  pause: () => void;
  /** Counts in again, then restarts the breath that was interrupted. */
  resume: () => void;
  /** Stops everything, for ending early. */
  stop: () => void;
}

/** Runs the guide, the timer and the sound from one clock, so they can't drift apart. */
export function useBreathingClock(
  config: BreathProtocolConfig | undefined,
  onFinish: () => void,
): BreathingClock {
  const [state, setState] = useState<ClockState>(READY);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const timer = useRef<number>();
  const ticker = useRef<number>();
  const cycleRef = useRef(1);

  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    window.clearInterval(ticker.current);
  }, []);

  useEffect(
    () => () => {
      clear();
      stopBreathAudio();
    },
    [clear],
  );

  const pause = useCallback(() => {
    clear();
    stopBreathAudio(SOFT_STOP_SECONDS);
    setState((now) => ({ ...now, mode: 'paused' }));
  }, [clear]);

  const breatheFrom = useCallback(
    (session: BreathProtocolConfig, firstCycle: number) => {
      const { phases } = session;
      const total = sessionSeconds(session);
      // The moment the very first inhale began, or would have begun if we are resuming.
      const origin = performance.now() - phaseStartSeconds(phases, firstCycle, 0) * 1000;

      const runPhase = (cycle: number, phaseIndex: number) => {
        const { label, duration } = phases[phaseIndex];
        const startsAt = origin + phaseStartSeconds(phases, cycle, phaseIndex) * 1000;
        const endsAt = startsAt + duration * 1000;
        cycleRef.current = cycle;
        if (performance.now() - startsAt > FROZEN_MS) {
          pause();
          return;
        }

        const show = () => {
          const now = performance.now();
          setState({
            mode: 'breathing',
            count: Math.max(1, Math.ceil((endsAt - now) / 1000 - 0.02)),
            cycle,
            phaseIndex,
            secondsLeft: Math.ceil(total - (now - origin) / 1000),
          });
        };
        show();
        window.clearInterval(ticker.current);
        ticker.current = window.setInterval(show, 100);

        const kind = soundKindForPhaseLabel(label);
        const remaining = endsAt - performance.now();
        if (kind && remaining > 0) playBreathAudio(kind, remaining / 1000);
        else stopBreathAudio();

        timer.current = window.setTimeout(() => {
          const next = nextPhase(session, cycle, phaseIndex);
          if (next) {
            runPhase(next.cycle, next.phaseIndex);
            return;
          }
          clear();
          stopBreathAudio();
          onFinishRef.current();
        }, remaining);
      };

      runPhase(firstCycle, 0);
    },
    [clear, pause],
  );

  const countIn = useCallback(
    (firstCycle: number) => {
      if (!config) return;
      clear();
      stopBreathAudio();
      unlockBreathAudio(); // we are inside a tap here, which is when browsers allow sound
      const startedAt = performance.now();
      const count = (step: number) => {
        if (step === COUNT_IN) {
          breatheFrom(config, firstCycle);
          return;
        }
        setState((now) => ({ ...now, mode: 'countIn', count: COUNT_IN - step, cycle: firstCycle, phaseIndex: 0 }));
        timer.current = window.setTimeout(
          () => count(step + 1),
          startedAt + (step + 1) * 1000 - performance.now(),
        );
      };
      count(0);
    },
    [breatheFrom, clear, config],
  );

  const start = useCallback(() => countIn(1), [countIn]);
  const resume = useCallback(() => countIn(cycleRef.current), [countIn]);
  const stop = useCallback(() => {
    clear();
    stopBreathAudio(SOFT_STOP_SECONDS);
  }, [clear]);

  return { ...state, start, pause, resume, stop };
}
