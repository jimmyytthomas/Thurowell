'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';
import { DIVER_SIZE, registerStage } from './dive';
import OceanBackground from './OceanBackground';
import { setOcean, useOcean } from './oceanStore';
import OrbLight from './OrbLight';

const HOME_PATH = '/designs/deep-ocean';
const SESSION_PATH = '/session';
const START_SCREEN_DEPTH = 0.42;

const CSS = `
@keyframes quiet-in { from { opacity: 0; transform: translateY(10px); } }
@keyframes orb-breath { from { transform: scale(0.84); } to { transform: scale(1.06); } }
@keyframes orb-glow { from { opacity: 0.4; transform: scale(0.84); } to { opacity: 1; transform: scale(1.12); } }
@keyframes ocean-settle { from { transform: scale(1.5); } }
@keyframes ocean-words { from { opacity: 0; } }
.quiet-in { animation: quiet-in 900ms cubic-bezier(.22,.7,.25,1) both; }
.orb-breath { animation: orb-breath 5s ease-in-out infinite alternate; }
.orb-glow { animation: orb-glow 5s ease-in-out infinite alternate; }
.ocean-settle { animation: ocean-settle 460ms cubic-bezier(.16,.8,.3,1) both; }
.ocean-words { animation: ocean-words 260ms ease-out 140ms both; }
@media (prefers-reduced-motion: reduce) {
  .quiet-in, .orb-breath, .orb-glow, .ocean-settle, .ocean-words { animation: none; }
}
`;

/** Keeps one ocean alive behind both the home page and the session's starting screen. */
export default function OceanStage() {
  const pathname = usePathname();
  const { showFish, isOceanSession, isCovered } = useOcean();
  const waterRef = useRef<HTMLDivElement>(null);
  const diverRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const deepRef = useRef<HTMLDivElement>(null);

  const isHome = pathname === HOME_PATH;
  const isStart = pathname === SESSION_PATH && isOceanSession;
  const isOnStage = isHome || (isStart && !isCovered);

  useEffect(() => {
    const [water, diver, light, deep] = [waterRef, diverRef, lightRef, deepRef].map((ref) => ref.current);
    if (!isOnStage || !water || !diver || !light || !deep) return;
    registerStage({ water, diver, light, deep });
    return () => registerStage(null);
  }, [isOnStage]);

  const handleLiveChange = useCallback((isLive: boolean) => setOcean({ isLive }), []);

  if (!isOnStage) return null;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#03080e]">
        <div ref={waterRef} className="absolute inset-x-0 top-0 h-lvh">
          <OceanBackground
            showFish={showFish && isHome}
            fixedDepth={isStart ? START_SCREEN_DEPTH : null}
            onLiveChange={handleLiveChange}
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
