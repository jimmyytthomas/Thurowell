'use client';

import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { setOcean } from '@/components/ocean/oceanStore';
import { useDepthMove } from '@/components/ocean/useDepthMove';
import WelcomeInstructions from '@/components/WelcomeInstructions';
import { DISCLAIMER } from '@/lib/practices';

const READY_KEY = 'thurowell_ready';
const FISH_MARGIN_PX = 10; // clear water between the fish and any words

function hasSeenWelcome(): boolean {
  try {
    return localStorage.getItem(READY_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function HomePage() {
  // Unknown until the browser has checked, so neither screen flashes before the other.
  const [isWelcomed, setIsWelcomed] = useState<boolean | null>(null);
  useLayoutEffect(() => setIsWelcomed(hasSeenWelcome()), []);

  const handleReady = () => {
    try {
      localStorage.setItem(READY_KEY, 'true');
    } catch {
      // Continue even if storage is unavailable
    }
    window.scrollTo(0, 0);
    setIsWelcomed(true);
  };

  if (isWelcomed === false) return <WelcomeInstructions onReady={handleReady} />;
  return <Surface isHidden={isWelcomed === null} />;
}

interface SurfaceProps {
  isHidden: boolean;
}

/** The home screen: exactly one screen tall, with everything in the middle. */
function Surface({ isHidden }: SurfaceProps) {
  const contentRef = useRef<HTMLElement>(null);
  const logoRef = useRef<HTMLParagraphElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const { enterStyle, handleMove } = useDepthMove(contentRef, '/', '/practice', 'down');

  // Tell the ocean where the open water is, so fish never swim behind the words.
  useEffect(() => {
    const [content, logo, words] = [contentRef.current, logoRef.current, wordsRef.current];
    if (!content || !logo || !words) return;
    const measure = () =>
      setOcean({
        fishLane: {
          top: logo.offsetTop + logo.offsetHeight + FISH_MARGIN_PX,
          bottom: words.offsetTop - FISH_MARGIN_PX,
        },
      });
    const observer = new ResizeObserver(measure);
    [content, logo, words].forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      setOcean({ fishLane: null });
    };
  }, []);

  return (
    // Clipped, so words drifting in or out never cause a scrollbar.
    <div className="overflow-clip">
      <main
        ref={contentRef}
        style={enterStyle}
        className={`page-in relative grid min-h-svh grid-rows-[1fr_auto_1fr] px-6 ${isHidden ? 'invisible' : ''}`}
      >
        <p
          ref={logoRef}
          translate="no"
          className="self-start justify-self-start pt-6 text-base font-medium leading-6 md:pl-4 md:pt-8 short:pt-4"
        >
          Thurowell
        </p>
        <div ref={wordsRef} className="flex flex-col items-center text-center">
          <h1 className="title md:text-[2.75rem]">Control your breath, control your mind.</h1>
          <p className="muted mt-3 text-pretty text-lg leading-normal">Guided breathing for focus and recovery.</p>
          <Link href="/practice" onClick={handleMove} className="button-main mt-7 short:mt-4">
            Start breathing
          </Link>
        </div>
        <p className="fine-print max-w-[34rem] self-end justify-self-center pb-6 pt-4 text-center short:pb-3 short:pt-2 short:leading-snug">
          {DISCLAIMER}
        </p>
      </main>
    </div>
  );
}
