'use client';

import { Instrument_Sans } from 'next/font/google';
import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { DEFAULT_SESSION_MINUTES } from '@/lib/breathPhases';
import { DISCLAIMER, PRACTICES, sessionHref } from '../practices';
import BreathTrace from './BreathTrace';

const instrument = Instrument_Sans({ subsets: ['latin'], display: 'swap' });

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7c6aee]';

export default function MyColorsPage() {
  const trackRef = useRef<HTMLUListElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const practice = PRACTICES[activeIndex] ?? PRACTICES[0];

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const middle = track.scrollLeft + track.clientWidth / 2;
    const distances = Array.from(track.children, (child) => {
      const card = child as HTMLElement;
      return Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
    });
    setActiveIndex(distances.indexOf(Math.min(...distances)));
  }, []);

  const showCard = (index: number) => {
    const track = trackRef.current;
    const card = track?.children[index] as HTMLElement | undefined;
    if (!track || !card) return;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - track.clientWidth / 2,
      behavior: isReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <div className={`${instrument.className} bg-[#0a0a0f] text-[#e8e8f0]`}>
      <main className="flex min-h-[calc(100svh-2.75rem)] flex-col">
        <p translate="no" className="px-6 pt-6 text-base font-medium md:px-10 md:pt-8">
          Thurowell
        </p>

        <div className="quiet-in flex flex-1 flex-col justify-center py-6">
          <h1 className="px-6 text-center text-[1.625rem] font-medium leading-tight tracking-[-0.015em] md:text-[2.25rem]">
            Choose your breath
          </h1>

          <ul
            ref={trackRef}
            onScroll={handleScroll}
            tabIndex={0}
            aria-label="Practices"
            className="relative mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[calc((100%-min(80vw,25rem))/2)] [scrollbar-width:none] focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-[#6e6e8a] md:mt-10 md:gap-6 [&::-webkit-scrollbar]:hidden"
          >
            {PRACTICES.map((p, i) => (
              <li
                key={p.id}
                className={`w-[min(80vw,25rem)] shrink-0 snap-center rounded-[1.25rem] border border-[#1e1e2e] bg-[#12121a] p-6 transition-opacity duration-700 ease-out motion-reduce:transition-none md:p-9 ${
                  i === activeIndex ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <BreathTrace practice={p} isActive={i === activeIndex} />
                <h2 className="mt-7 text-xl font-medium tracking-[-0.01em] md:mt-10 md:text-2xl">{p.name}</h2>
                <p className="mt-2 min-h-[3rem] text-pretty text-base leading-normal text-[#e8e8f0]/75">
                  {p.summary}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex justify-center md:mt-5" role="group" aria-label="Show practice">
            {PRACTICES.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => showCard(i)}
                aria-label={p.name}
                aria-current={i === activeIndex ? 'true' : undefined}
                className={`group flex h-11 w-9 items-center justify-center rounded-lg ${FOCUS}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#6e6e8a] transition-colors duration-500 group-hover:bg-[#e8e8f0] group-aria-[current]:bg-[#e8e8f0]" />
              </button>
            ))}
          </div>

          <div className="mt-2 flex flex-col items-center px-6 md:mt-4">
            <Link
              href={sessionHref(practice.id)}
              onClick={unlockBreathAudio}
              aria-label={`Start ${practice.name}, ${DEFAULT_SESSION_MINUTES} minutes`}
              className={`flex min-h-[3.25rem] w-[min(80vw,25rem)] items-center justify-center rounded-full bg-[#7c6aee] text-base font-medium text-[#0a0a0f] transition-colors duration-500 hover:bg-[#9183f1] ${FOCUS}`}
            >
              Start {DEFAULT_SESSION_MINUTES} minutes
            </Link>
            <Link
              href={practice.setupHref}
              className={`mt-2 flex min-h-11 items-center rounded-lg px-3 text-base text-[#e8e8f0]/75 transition-colors duration-500 hover:text-[#e8e8f0] ${FOCUS}`}
            >
              Change length
            </Link>
          </div>
        </div>
      </main>

      <footer className="px-6 pb-10 pt-6">
        <p className="mx-auto max-w-[56ch] text-pretty text-center text-sm leading-relaxed text-[#e8e8f0]/65">
          {DISCLAIMER}
        </p>
      </footer>
    </div>
  );
}
