'use client';

import { useEffect, useRef, useState } from 'react';
import type { BreathPhase } from '@/types';
import { breathAt, type Practice } from '../practices';

const WIDTH = 300;
const HEIGHT = 110;
const PAD = 12;

const PHASE_WORDS: Record<BreathPhase['label'], string> = {
  Inhale: 'Breathe in',
  'Inhale (sip)': 'A little more',
  Hold: 'Hold',
  Exhale: 'Breathe out',
  'Hold (empty)': 'Hold',
};

function pointAt(practice: Practice, seconds: number): { x: number; y: number } {
  const { level } = breathAt(practice.phases, seconds);
  return {
    x: (seconds / practice.cycleSeconds) * WIDTH,
    y: HEIGHT - PAD - level * (HEIGHT - PAD * 2),
  };
}

function tracePath(practice: Practice): string {
  const steps = 160;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const { x, y } = pointAt(practice, (i / steps) * practice.cycleSeconds);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join('');
}

interface BreathTraceProps {
  practice: Practice;
  isActive: boolean;
}

/** One breath drawn as a thin line, with a dot moving along it at the real pace. */
export default function BreathTrace({ practice, isActive }: BreathTraceProps) {
  const dotRef = useRef<SVGGElement>(null);
  const [phaseIndex, setPhaseIndex] = useState(0);

  useEffect(() => {
    const place = (seconds: number) => {
      const { x, y } = pointAt(practice, seconds);
      dotRef.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    };
    place(0);
    setPhaseIndex(0);
    if (!isActive || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const startedAt = performance.now();
    const tick = (now: number) => {
      const seconds = (Math.max(0, now - startedAt) / 1000) % practice.cycleSeconds;
      place(seconds);
      setPhaseIndex(breathAt(practice.phases, seconds).phaseIndex);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [practice, isActive]);

  const phase = practice.phases[phaseIndex];

  return (
    <div aria-hidden>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="w-full overflow-visible" fill="none">
        <path
          d={tracePath(practice)}
          stroke="#6e6e8a"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <g ref={dotRef}>
          <circle r="11" fill="#7c6aee" opacity="0.18" />
          <circle r="4.5" fill="#7c6aee" />
        </g>
      </svg>
      <p className="mt-3 text-base text-[#e8e8f0]/75">{phase ? PHASE_WORDS[phase.label] : ''}</p>
    </div>
  );
}
