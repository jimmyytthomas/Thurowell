'use client';

import { Albert_Sans } from 'next/font/google';
import Link from 'next/link';
import { useRef, useState, type MouseEvent } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { DEFAULT_SESSION_MINUTES } from '@/lib/breathPhases';
import { DISCLAIMER, PRACTICES, rhythmText, sessionHref } from '../practices';
import BreathPattern from './BreathPattern';
import BreathingOrb from './BreathingOrb';
import OceanBackground from './OceanBackground';

const albert = Albert_Sans({ subsets: ['latin'], display: 'swap' });

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a9cfd8]';

export default function DeepOceanPage() {
  const practicesRef = useRef<HTMLElement>(null);
  const [isLive, setIsLive] = useState(false);
  const [showFish, setShowFish] = useState(true);

  const handleDescend = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    practicesRef.current?.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth' });
    practicesRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className={`${albert.className} relative overflow-x-clip bg-[#03080e] text-[#e3edf1]`}>
      <OceanBackground showFish={showFish} onLiveChange={setIsLive} />

      <main className="relative">
        {/* Preview control for comparing the fish. Not part of the design. */}
        {isLive && (
          <button
            type="button"
            onClick={() => setShowFish((isOn) => !isOn)}
            aria-pressed={showFish}
            aria-label="Fish"
            className={`absolute right-3 top-3.5 z-10 min-h-11 rounded-full px-3 text-sm md:right-7 md:top-5 ${FOCUS}`}
          >
            Fish {showFish ? 'on' : 'off'}
          </button>
        )}

        <section className="flex min-h-svh flex-col px-6 pb-10 pt-6 md:px-10 md:pb-16 md:pt-8">
          <p translate="no" className="text-base font-medium">
            Thurowell
          </p>
          <BreathingOrb />
          <div className="quiet-in flex flex-col items-center text-center">
            <h1 className="text-balance text-[1.875rem] font-medium leading-[1.2] tracking-[-0.015em] md:text-[2.75rem]">
              Control your breath, control your mind.
            </h1>
            <p className="mt-4 text-pretty text-lg leading-normal text-[#e3edf1]/80">
              Guided breathing for focus and recovery.
            </p>
            <a
              href="#practices"
              onClick={handleDescend}
              className={`mt-10 flex min-h-[3.25rem] w-full max-w-[20rem] items-center justify-center rounded-full bg-[#a9cfd8] text-base font-medium text-[#04111b] transition-colors duration-500 hover:bg-[#c3dfe5] ${FOCUS}`}
            >
              Start breathing
            </a>
          </div>
        </section>

        <section
          id="practices"
          ref={practicesRef}
          tabIndex={-1}
          aria-labelledby="practices-heading"
          className="flex min-h-svh flex-col justify-center px-6 py-14 outline-none"
        >
          <div className="mx-auto w-full max-w-[34rem]">
            <h2
              id="practices-heading"
              className="text-[1.625rem] font-medium leading-tight tracking-[-0.015em] md:text-[2rem]"
            >
              Choose a practice
            </h2>
            <p className="mt-3 text-base leading-normal text-[#e3edf1]/80">
              {DEFAULT_SESSION_MINUTES} minutes each. Timing is in seconds.
            </p>

            <ul className="mt-8 overflow-hidden rounded-[1.25rem] border border-[#a9cfd8]/15 bg-[#071521]/60">
              {PRACTICES.map((p) => (
                <li key={p.id} className="border-t border-[#a9cfd8]/10 first:border-t-0">
                  <Link
                    href={sessionHref(p.id)}
                    onClick={unlockBreathAudio}
                    className="group relative flex min-h-[5.75rem] touch-manipulation items-center justify-between gap-5 px-6 py-4 [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#a9cfd8] md:px-7"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-gradient-to-r from-[#a9cfd8]/[0.05] to-[#a9cfd8]/[0.16] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100 group-active:duration-75 motion-reduce:transition-none"
                    />
                    <span className="relative min-w-0">
                      <span className="block text-lg font-medium leading-snug">{p.name}</span>{' '}
                      <span className="mt-0.5 block text-pretty text-base leading-snug text-[#e3edf1]/80">
                        {p.purpose}
                      </span>
                    </span>{' '}
                    <span className="relative w-20 shrink-0 text-[#a9cfd8]/75 transition-colors duration-500 group-hover:text-[#d3e8ed] group-active:text-[#d3e8ed] motion-reduce:transition-none md:w-24">
                      <BreathPattern practice={p} />
                      <span aria-hidden className="mt-2 block text-center text-sm tabular-nums leading-none text-[#e3edf1]/80">
                        {p.timing}
                      </span>
                      <span className="sr-only">{rhythmText(p.phases)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mt-10 text-pretty text-sm leading-relaxed text-[#e3edf1]/65">{DISCLAIMER}</p>
          </div>
        </section>
      </main>
    </div>
  );
}
