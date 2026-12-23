'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  playBreathAudio,
  soundKindForPhaseLabel,
  stopBreathAudio,
  unlockBreathAudio,
} from '@/lib/breathAudio';
import { arriveFromDive } from '@/app/designs/deep-ocean/dive';
import { albert } from '@/app/designs/deep-ocean/font';
import { setOcean } from '@/app/designs/deep-ocean/oceanStore';
import OrbLight from '@/app/designs/deep-ocean/OrbLight';
import { rhythmText } from '@/app/designs/practices';
import { getBreathConfig } from '@/lib/breathPhases';
import { PROTOCOLS } from '@/lib/protocols';
import type { BreathPhase, BreathProtocolConfig } from '@/types';

interface BreathingSessionProps {
  protocolId: string;
  onComplete: () => void;
  boxPhaseDuration?: number;
  sessionMinutes?: number;
  /** Shows the countdown over the ocean. Looks only: timing and audio are the same. */
  hasOceanStart?: boolean;
}

const PREP_SECONDS = 3;
const OCEAN_FADE_MS = 700;

type SessionMode = 'loading' | 'prep' | 'active';

function wait(ms: number, cancelled: () => boolean): Promise<void> {
  return new Promise((resolve) => {
    if (cancelled()) {
      resolve();
      return;
    }
    setTimeout(resolve, ms);
  });
}

export default function BreathingSession({
  protocolId,
  onComplete,
  boxPhaseDuration,
  sessionMinutes,
  hasOceanStart = false,
}: BreathingSessionProps) {
  const config = useMemo(
    () => getBreathConfig(protocolId, { boxPhaseDuration, sessionMinutes }),
    [protocolId, boxPhaseDuration, sessionMinutes],
  );
  const [mode, setMode] = useState<SessionMode>('loading');
  const [prepCount, setPrepCount] = useState(0);
  const [phase, setPhase] = useState<BreathPhase | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [cycle, setCycle] = useState(1);
  const [circleScale, setCircleScale] = useState(1);
  const [scaleTransitionMs, setScaleTransitionMs] = useState(0);

  const cancelledRef = useRef(false);
  const completedRef = useRef(false);
  const scaleRef = useRef(1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishSession = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    stopBreathAudio();
    onCompleteRef.current();
  }, []);

  const handleEndEarly = useCallback(() => {
    cancelledRef.current = true;
    stopBreathAudio();
    finishSession();
  }, [finishSession]);

  useEffect(() => {
    const unlock = () => {
      unlockBreathAudio();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    unlockBreathAudio();
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      stopBreathAudio();
    };
  }, []);

  useLayoutEffect(() => {
    if (mode !== 'active' || !phase) return;

    const startScale = scaleRef.current;
    const endScale = phase.scale;
    const durationMs = Math.round(phase.duration * 1000);
    const shouldAnimate = Math.abs(endScale - startScale) > 0.001;

    setScaleTransitionMs(0);
    setCircleScale(startScale);

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (shouldAnimate) {
          setScaleTransitionMs(durationMs);
          setCircleScale(endScale);
        } else {
          setScaleTransitionMs(0);
          setCircleScale(endScale);
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [phase, mode]);

  useEffect(() => {
    if (!config) return;

    cancelledRef.current = false;

    const runPrep = async () => {
      scaleRef.current = 1;
      setScaleTransitionMs(0);
      setCircleScale(1);
      setMode('prep');
      setPhase(null);
      stopBreathAudio();
      unlockBreathAudio();

      for (const n of [3, 2, 1] as const) {
        if (cancelledRef.current) return;
        setPrepCount(n);
        await wait(1000, () => cancelledRef.current);
      }

      if (cancelledRef.current) return;
      setMode('active');
    };

    const runSession = async (sessionConfig: BreathProtocolConfig) => {
      scaleRef.current = 1;
      setCircleScale(1);

      await runPrep();
      if (cancelledRef.current) return;

      for (let c = 1; c <= sessionConfig.totalCycles; c += 1) {
        if (cancelledRef.current) return;
        setCycle(c);

        for (const currentPhase of sessionConfig.phases) {
          if (cancelledRef.current) return;

          setPhase(currentPhase);
          setCountdown(Math.max(1, Math.ceil(currentPhase.duration)));

          const kind = soundKindForPhaseLabel(currentPhase.label);
          if (kind) {
            playBreathAudio(kind, currentPhase.duration);
          } else {
            stopBreathAudio();
          }

          const durationMs = currentPhase.duration * 1000;
          const start = Date.now();
          const intervalId = setInterval(() => {
            if (cancelledRef.current) return;
            const elapsed = (Date.now() - start) / 1000;
            const remaining = Math.max(0, currentPhase.duration - elapsed);
            setCountdown(remaining <= 0 ? 0 : Math.max(1, Math.ceil(remaining)));
          }, 100);

          await wait(durationMs, () => cancelledRef.current);
          clearInterval(intervalId);
          scaleRef.current = currentPhase.scale;
        }
      }

      if (!cancelledRef.current) {
        finishSession();
      }
    };

    void runSession(config);

    return () => {
      cancelledRef.current = true;
      stopBreathAudio();
    };
  }, [config, finishSession]);

  // The ocean starting screen: say when it is in place, and rest the ocean once it is hidden.
  useLayoutEffect(() => {
    if (!hasOceanStart) return;
    setOcean({ isCovered: false });
    arriveFromDive();
  }, [hasOceanStart]);

  useEffect(() => {
    if (!hasOceanStart || mode !== 'active') return;
    const timer = window.setTimeout(() => setOcean({ isCovered: true }), OCEAN_FADE_MS + 100);
    return () => window.clearTimeout(timer);
  }, [hasOceanStart, mode]);

  if (!config) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-6 text-[var(--text-primary)]">
        <p className="text-center font-light text-[var(--text-secondary)]">
          This breathwork protocol is not available.
        </p>
      </div>
    );
  }

  if (mode === 'loading' && !hasOceanStart) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] text-[var(--text-primary)]">
        <p className="font-light text-[var(--text-secondary)]">Preparing session…</p>
      </div>
    );
  }

  const isPrep = mode !== 'active';
  const isOceanPrep = isPrep && hasOceanStart;
  const prepLabel = hasOceanStart
    ? (PROTOCOLS.find((p) => p.id === protocolId)?.name ?? 'Get ready')
    : 'Get ready';
  const label = isPrep ? prepLabel : (phase?.label ?? '');
  const displayCount = isPrep ? prepCount || PREP_SECONDS : countdown;
  const circleColor = isPrep ? '#6e6e8a' : (phase?.color ?? '#6e6e8a');
  const circleFill = isOceanPrep ? 'transparent' : circleColor;
  const circleGlow = isPrep ? '' : (phase?.glow ?? '');

  return (
    <div
      className={`flex min-h-screen flex-col items-center justify-center px-6 pb-12 pt-8 text-[var(--text-primary)] ${
        hasOceanStart
          ? `relative overflow-hidden transition-[background-color] ease-out ${isPrep ? 'bg-transparent' : 'bg-[var(--bg)]'}`
          : 'bg-[var(--bg)]'
      }`}
      style={hasOceanStart ? { transitionDuration: `${OCEAN_FADE_MS}ms` } : undefined}
    >
      <p
        className={`mb-6 text-center text-3xl sm:text-4xl ${
          isOceanPrep
            ? `${albert.className} ocean-words relative z-10 font-medium tracking-[-0.015em] text-[#e3edf1]`
            : 'font-light tracking-wide'
        }`}
      >
        {label}
      </p>
      <p
        className={`mb-10 text-5xl tabular-nums ${
          isOceanPrep
            ? `${albert.className} ocean-words relative z-10 text-[#e3edf1]/80`
            : 'font-light text-[var(--text-secondary)]'
        }`}
      >
        {displayCount}
      </p>

      <div className="flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60">
        <div
          className="relative h-44 w-44 rounded-full sm:h-52 sm:w-52"
          style={{
            backgroundColor: circleFill,
            transform: `scale(${circleScale})`,
            boxShadow: circleGlow || undefined,
            transition: [
              `transform ${scaleTransitionMs}ms ease-in-out`,
              'background-color 300ms ease-in-out',
              'box-shadow 300ms ease-in-out',
            ].join(', '),
          }}
          aria-hidden
        >
          {hasOceanStart && (
            <div
              className={`absolute inset-0 transition-opacity ease-out ${isPrep ? 'opacity-100' : 'opacity-0'}`}
              style={{ transitionDuration: `${OCEAN_FADE_MS}ms` }}
            >
              <div className="ocean-settle absolute inset-0">
                <OrbLight />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sits where the cycle count will be, so nothing moves when breathing begins. */}
      {isOceanPrep && (
        <p className={`${albert.className} ocean-words relative z-10 mt-14 text-sm text-[#e3edf1]/80`}>
          {rhythmText(config.phases)}
        </p>
      )}

      {!isPrep && (
        <p className="mt-14 text-sm font-light text-[var(--text-secondary)]">
          Cycle {cycle} of {config.totalCycles}
        </p>
      )}

      <button
        type="button"
        onClick={handleEndEarly}
        className={`mt-16 text-sm underline-offset-4 transition-colors duration-300 hover:underline ${
          isOceanPrep
            ? 'ocean-words relative z-10 text-[#e3edf1]/80 hover:text-[#e3edf1]'
            : 'text-[var(--text-secondary)] hover:text-[var(--accent)]'
        }`}
      >
        End session early
      </button>
    </div>
  );
}
