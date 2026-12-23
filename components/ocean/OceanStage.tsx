'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { DIVER_SIZE, registerStage } from './dive';
import OceanBackground from './OceanBackground';
import { useOcean } from './oceanStore';
import OrbLight from './OrbLight';

const SHOW_FISH = true; // a faint school passes the home page now and then

// How deep each screen sits. The home page follows scrolling instead.
const DEPTH = { session: 0.42, breathing: 0.6, reading: 0.6 };

/** One ocean that stays alive behind every page, so moving around never reloads it. */
export default function OceanStage() {
  const pathname = usePathname();
  const { isBreathing } = useOcean();
  const waterRef = useRef<HTMLDivElement>(null);
  const diverRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const deepRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === '/';
  const isSession = pathname === '/session' || pathname === '/complete';
  const depth = isBreathing ? DEPTH.breathing : isSession ? DEPTH.session : DEPTH.reading;

  useEffect(() => {
    const [water, diver, light, deep] = [waterRef, diverRef, lightRef, deepRef].map((ref) => ref.current);
    if (!water || !diver || !light || !deep) return;
    registerStage({ water, diver, light, deep });
    return () => registerStage(null);
  }, []);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-deep">
        <div ref={waterRef} className="absolute inset-x-0 top-0 h-lvh">
          <OceanBackground
            showFish={SHOW_FISH && isHome}
            fixedDepth={isHome ? null : depth}
            isCalm={isBreathing}
          />
        </div>
      </div>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
        <div
          ref={diverRef}
          className="invisible absolute left-1/2 top-1/2"
          style={{
            width: DIVER_SIZE,
            height: DIVER_SIZE,
            marginLeft: -DIVER_SIZE / 2,
            marginTop: -DIVER_SIZE / 2,
            willChange: 'transform, opacity',
          }}
        >
          <div
            ref={deepRef}
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(closest-side, #1f5a72 0%, #1a4f66 45%, #15435a 84%, rgba(21,67,90,0) 100%)',
            }}
          />
          <div ref={lightRef} className="absolute inset-0">
            <OrbLight />
          </div>
        </div>
      </div>
    </>
  );
}
