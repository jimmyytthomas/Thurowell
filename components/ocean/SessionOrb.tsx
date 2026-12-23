'use client';

import { useLayoutEffect, useRef } from 'react';
import OrbLight from './OrbLight';

interface SessionOrbProps {
  /** Size to reach: 1 at rest, larger when the lungs are full. */
  scale: number;
  seconds: number;
  /** Changes with every phase, so each one starts its own movement. */
  phaseKey: string;
  isDim?: boolean;
}

/** The orb as a breathing guide. It moves for exactly as long as the phase lasts. */
export default function SessionOrb({ scale, seconds, phaseKey, isDim = false }: SessionOrbProps) {
  const orbRef = useRef<HTMLDivElement>(null);
  const movement = useRef<Animation>();

  useLayoutEffect(() => {
    const orb = orbRef.current;
    if (!orb) return;
    const from = getComputedStyle(orb).transform; // wherever it is right now, so it never jumps
    movement.current?.cancel();
    orb.style.transform = `scale(${scale})`;
    movement.current = orb.animate(
      [{ transform: from === 'none' ? 'scale(1)' : from }, { transform: `scale(${scale})` }],
      { duration: seconds * 1000, easing: 'ease-in-out' },
    );
  }, [scale, seconds, phaseKey]);

  return (
    <div ref={orbRef} data-orb className="relative h-44 w-44 sm:h-52 sm:w-52">
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-out ${isDim ? 'opacity-60' : 'opacity-100'}`}
      >
        <div className="orb-settle absolute inset-0">
          <OrbLight />
        </div>
      </div>
    </div>
  );
}
