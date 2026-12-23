'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, type MouseEvent } from 'react';
import { arriveFromDive } from '@/components/ocean/dive';
import MessageScreen from '@/components/ocean/MessageScreen';
import OceanScreen from '@/components/ocean/OceanScreen';
import { setOcean } from '@/components/ocean/oceanStore';
import SessionOrb from '@/components/ocean/SessionOrb';
import { useSmoothExit } from '@/components/ocean/useSmoothExit';
import { useBreathingClock } from '@/components/useBreathingClock';
import { DEFAULT_SESSION_MINUTES, getBreathConfig } from '@/lib/breathPhases';
import { rhythmText } from '@/lib/practices';
import { PROTOCOLS } from '@/lib/protocols';
import { timeLeftText } from '@/lib/sessionClock';

interface BreathingSessionProps {
  protocolId: string;
}

const REST_SECONDS = 0.8; // how long the orb takes to settle when pausing or counting in

/** One exercise from its starting screen to its last breath. */
export default function BreathingSession({ protocolId }: BreathingSessionProps) {
  const { leaving, exitTo } = useSmoothExit();
  const config = useMemo(
    () => getBreathConfig(protocolId, { sessionMinutes: DEFAULT_SESSION_MINUTES }),
    [protocolId],
  );
  const name = PROTOCOLS.find((p) => p.id === protocolId)?.name ?? '';

  const clock = useBreathingClock(config, () =>
    exitTo(`/complete?protocolId=${encodeURIComponent(protocolId)}`, 'words'),
  );
  const isBreathing = clock.mode === 'breathing';

  useLayoutEffect(arriveFromDive, []);

  useEffect(() => {
    setOcean({ isBreathing });
    return () => setOcean({ isBreathing: false });
  }, [isBreathing]);

  const goHome = () => {
    clock.stop();
    exitTo('/', 'all');
  };

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    goHome();
  };

  if (!config) {
    return (
      <MessageScreen
        leaving={leaving}
        title="Exercise not found"
        message="This exercise isn’t available. Choose another one from the home page."
        action={
          <Link href="/" onClick={handleBack} className="button-main">
            Back to home
          </Link>
        }
      />
    );
  }

  const phase = config.phases[clock.phaseIndex];

  return (
    <OceanScreen
      leaving={leaving}
      corner={
        clock.mode === 'ready' && (
          <Link href="/" onClick={handleBack} className="button-quiet">
            Back
          </Link>
        )
      }
      top={
        <>
          {clock.mode === 'ready' && (
            <div className="words-in">
              <h1 className="title">{name}</h1>
              <p className="muted mt-2 text-base">{rhythmText(config.phases)}</p>
            </div>
          )}
          {clock.mode === 'countIn' && (
            <>
              <h1 className="title">Get ready</h1>
              <p className="muted mt-3 text-5xl tabular-nums">{clock.count}</p>
            </>
          )}
          {isBreathing && (
            <>
              <h1 className="title transition-colors duration-500" style={{ color: phase.color }}>
                {phase.label}
              </h1>
              <p className="muted mt-3 text-5xl tabular-nums">{clock.count}</p>
            </>
          )}
          {clock.mode === 'paused' && (
            <div className="words-in">
              <h1 className="title">Paused</h1>
              <p className="muted mt-2 text-balance text-base">Your last breath starts over when you continue.</p>
            </div>
          )}
        </>
      }
      orb={
        <SessionOrb
          scale={isBreathing ? phase.scale : 1}
          seconds={isBreathing ? phase.duration : REST_SECONDS}
          phaseKey={isBreathing ? `${clock.cycle}-${clock.phaseIndex}` : clock.mode}
          isDim={!leaving && (clock.mode === 'paused' || (isBreathing && phase.label === 'Hold (empty)'))}
        />
      }
      bottom={
        <>
          {clock.mode === 'ready' && (
            <button type="button" onClick={clock.start} className="button-main words-in">
              Start {DEFAULT_SESSION_MINUTES} minutes
            </button>
          )}
          {(isBreathing || clock.mode === 'countIn') && (
            <>
              <div className={`tabular-nums transition-opacity duration-500 ${isBreathing ? '' : 'opacity-0'}`}>
                <p className="muted text-base">
                  Cycle {clock.cycle} of {config.totalCycles}
                </p>
                <p className="muted mt-1 text-base">{timeLeftText(clock.secondsLeft)}</p>
              </div>
              <button type="button" onClick={clock.pause} disabled={!isBreathing} className="button-line mt-7">
                Pause
              </button>
              <button type="button" onClick={goHome} className="button-quiet mt-2">
                End session
              </button>
            </>
          )}
          {clock.mode === 'paused' && (
            <div className="words-in flex w-full flex-col items-center">
              <button type="button" onClick={clock.resume} className="button-main">
                Continue
              </button>
              <button type="button" onClick={goHome} className="button-quiet mt-2">
                End session
              </button>
            </div>
          )}
        </>
      }
    />
  );
}
