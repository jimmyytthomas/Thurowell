'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useState, type MouseEvent } from 'react';
import ChoiceRow from '@/components/ChoiceRow';
import { arriveFromDive } from '@/components/ocean/dive';
import MessageScreen from '@/components/ocean/MessageScreen';
import OceanScreen from '@/components/ocean/OceanScreen';
import { setOcean } from '@/components/ocean/oceanStore';
import SessionOrb from '@/components/ocean/SessionOrb';
import { useSmoothExit } from '@/components/ocean/useSmoothExit';
import { useBreathingClock } from '@/components/useBreathingClock';
import { useScreenAwake } from '@/components/useScreenAwake';
import {
  BOX_BREATHING_PHASE_DURATIONS,
  DEFAULT_SESSION_MINUTES,
  SESSION_DURATION_MINUTES,
  getBreathConfig,
  isFiveMinutesOnly,
  type BoxBreathingPhaseDuration,
  type SessionDurationMinutes,
} from '@/lib/breathPhases';
import { rhythmText } from '@/lib/practices';
import { PROTOCOLS } from '@/lib/protocols';
import { timeLeftText } from '@/lib/sessionClock';
import { getSavedLength, saveLength } from '@/lib/sessionLength';

interface BreathingSessionProps {
  protocolId: string;
}

const BOX_BREATHING_ID = 'box-breathing';
const REST_SECONDS = 0.8; // how long the orb takes to settle when pausing or counting in

/** One exercise from its starting screen to its last breath. */
export default function BreathingSession({ protocolId }: BreathingSessionProps) {
  const { leaving, exitTo } = useSmoothExit();
  const hasFixedLength = isFiveMinutesOnly(protocolId);
  const [chosenMinutes, setChosenMinutes] = useState<SessionDurationMinutes>(DEFAULT_SESSION_MINUTES);
  const minutes = hasFixedLength ? DEFAULT_SESSION_MINUTES : chosenMinutes;
  const [boxSeconds, setBoxSeconds] = useState<BoxBreathingPhaseDuration>(4);
  const config = useMemo(
    () => getBreathConfig(protocolId, { sessionMinutes: minutes, boxPhaseDuration: boxSeconds }),
    [protocolId, minutes, boxSeconds],
  );
  const name = PROTOCOLS.find((p) => p.id === protocolId)?.name ?? '';

  const clock = useBreathingClock(config, () =>
    exitTo(`/complete?protocolId=${encodeURIComponent(protocolId)}&minutes=${minutes}`, 'words'),
  );
  const isBreathing = clock.mode === 'breathing';

  useScreenAwake(isBreathing || clock.mode === 'countIn');
  useLayoutEffect(() => setChosenMinutes(getSavedLength()), []);
  useLayoutEffect(arriveFromDive, []);

  useEffect(() => {
    setOcean({ isBreathing });
    return () => setOcean({ isBreathing: false });
  }, [isBreathing]);

  const handleLength = (next: SessionDurationMinutes) => {
    setChosenMinutes(next);
    saveLength(next);
  };

  const leaveSession = () => {
    clock.stop();
    exitTo('/practice', 'all');
  };

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    leaveSession();
  };

  if (!config) {
    return (
      <MessageScreen
        leaving={leaving}
        title="Exercise not found"
        message="This exercise isn’t available. Choose another one from the list."
        action={
          <Link href="/practice" onClick={handleBack} className="button-main">
            Choose a practice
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
          <Link href="/practice" onClick={handleBack} className="button-quiet">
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
            <div className="words-in flex w-full flex-col items-center gap-2.5">
              {hasFixedLength ? (
                <p className="muted max-w-[18rem] text-balance pb-2 text-base">
                  Stop if you feel dizzy. Don’t do this in water or while driving.
                </p>
              ) : (
                <ChoiceRow
                  label="Session length in minutes"
                  name="minutes"
                  options={SESSION_DURATION_MINUTES}
                  value={minutes}
                  onChange={handleLength}
                />
              )}
              {protocolId === BOX_BREATHING_ID && (
                <ChoiceRow
                  label="Seconds for each side"
                  name="seconds"
                  options={BOX_BREATHING_PHASE_DURATIONS}
                  value={boxSeconds}
                  onChange={setBoxSeconds}
                />
              )}
              <button type="button" onClick={clock.start} className="button-main mt-2">
                Start {minutes} minutes
              </button>
            </div>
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
              <button type="button" onClick={leaveSession} className="button-quiet mt-2">
                End session
              </button>
            </>
          )}
          {clock.mode === 'paused' && (
            <div className="words-in flex w-full flex-col items-center">
              <button type="button" onClick={clock.resume} className="button-main">
                Continue
              </button>
              <button type="button" onClick={leaveSession} className="button-quiet mt-2">
                End session
              </button>
            </div>
          )}
        </>
      }
    />
  );
}
