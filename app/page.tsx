'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { unlockBreathAudio } from '@/lib/breathAudio';
import BreathingOrb from '@/components/ocean/BreathingOrb';
import BreathPattern from '@/components/ocean/BreathPattern';
import { resetDive, startDive } from '@/components/ocean/dive';
import WelcomeInstructions from '@/components/WelcomeInstructions';
import { DISCLAIMER, PRACTICES, rhythmText, sessionHref } from '@/lib/practices';

const READY_KEY = 'thurowell_ready';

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
  return <PracticePicker isHidden={isWelcomed === null} />;
}

interface PracticePickerProps {
  isHidden: boolean;
}

function PracticePicker({ isHidden }: PracticePickerProps) {
  const practicesRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const [chosenId, setChosenId] = useState<string | null>(null);

  useEffect(() => {
    resetDive('appear');
    // Get the session page ready before anyone taps. Development builds ignore prefetch,
    // so there a quiet request warms the page up instead.
    if (process.env.NODE_ENV === 'development') void fetch(sessionHref(PRACTICES[0].id));
    PRACTICES.forEach((p) => router.prefetch(sessionHref(p.id)));
    return () => resetDive('leave');
  }, [router]);

  const handleChoose = (event: MouseEvent<HTMLAnchorElement>, practiceId: string) => {
    unlockBreathAudio();
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab
    event.preventDefault();
    const content = contentRef.current;
    const orb = content?.querySelector<HTMLElement>('.orb-breath');
    if (!content || !orb) return;
    setChosenId(practiceId);
    startDive({
      content,
      orb,
      navigate: () => router.push(sessionHref(practiceId)),
    });
  };

  const handleDescend = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    practicesRef.current?.scrollIntoView({ behavior: isReduced ? 'auto' : 'smooth' });
    practicesRef.current?.focus({ preventScroll: true });
  };

  return (
    <main ref={contentRef} className={`relative overflow-x-clip ${isHidden ? 'invisible' : ''}`}>
      <section className="flex min-h-svh flex-col px-6 pb-10 pt-6 md:px-10 md:pb-16 md:pt-8">
        <p translate="no" className="text-base font-medium">
          Thurowell
        </p>
        <BreathingOrb />
        <div className="quiet-in flex flex-col items-center text-center">
          <h1 className="title md:text-[2.75rem]">Control your breath, control your mind.</h1>
          <p className="muted mt-4 text-pretty text-lg leading-normal">
            Guided breathing for focus and recovery.
          </p>
          <a href="#practices" onClick={handleDescend} className="button-main mt-10">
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
            className="title"
          >
            Choose a practice
          </h2>
          <p className="muted mt-3 text-base leading-normal">
            Set your length next. Timing is in seconds.
          </p>

          <ul className="card mt-8 overflow-hidden">
            {PRACTICES.map((p) => (
              <li key={p.id} className="card-row">
                <Link
                  href={sessionHref(p.id)}
                  onPointerDown={unlockBreathAudio} // early, so it can't hold up the tap
                  onClick={(event) => handleChoose(event, p.id)}
                  data-chosen={chosenId === p.id || undefined}
                  className="group relative flex min-h-[5.75rem] touch-manipulation items-center justify-between gap-5 px-6 py-4 [-webkit-tap-highlight-color:transparent] focus-visible:-outline-offset-4 md:px-7"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-r from-light/[0.05] to-light/[0.16] group-data-[chosen]:from-light/20 group-data-[chosen]:to-light/30 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 group-active:opacity-100 group-active:duration-75 group-data-[chosen]:opacity-100 group-data-[chosen]:duration-75 motion-reduce:transition-none"
                  />
                  <span className="relative min-w-0">
                    <span className="block text-lg font-medium leading-snug">{p.name}</span>{' '}
                    <span className="mt-0.5 block text-pretty text-base leading-snug text-foam/80">
                      {p.purpose}
                    </span>
                  </span>{' '}
                  <span className="relative w-20 shrink-0 text-light/75 transition-colors duration-500 group-hover:text-light-bright group-active:text-light-bright motion-reduce:transition-none md:w-24">
                    <BreathPattern practice={p} />
                    <span aria-hidden className="mt-2 block text-center text-sm tabular-nums leading-none text-foam/80">
                      {p.timing}
                    </span>
                    <span className="sr-only">{rhythmText(p.phases)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="fine-print mt-10">{DISCLAIMER}</p>
        </div>
      </section>
    </main>
  );
}
