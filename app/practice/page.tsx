'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import BreathPattern from '@/components/ocean/BreathPattern';
import { resetDive, startDive } from '@/components/ocean/dive';
import { useDepthMove } from '@/components/ocean/useDepthMove';
import { markOpenedFromPractice } from '@/components/ocean/useSmoothExit';
import { unlockBreathAudio } from '@/lib/breathAudio';
import { PRACTICES, rhythmText, sessionHref } from '@/lib/practices';

export default function PracticePage() {
  const contentRef = useRef<HTMLElement>(null);
  const router = useRouter();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const { enterStyle, handleMove } = useDepthMove(contentRef, '/practice', '/', 'up');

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
    if (!content) return;
    setChosenId(practiceId);
    startDive({
      content,
      origin: event.currentTarget.querySelector<HTMLElement>('[data-dive-origin]') ?? event.currentTarget,
      navigate: () => {
        markOpenedFromPractice();
        router.push(sessionHref(practiceId));
      },
    });
  };

  return (
    <div className="relative min-h-svh overflow-clip">
      <main ref={contentRef} style={enterStyle} className="page-in px-6 pb-10 pt-3 md:pt-5">
        <Link href="/" onClick={handleMove} className="button-quiet -ml-3 w-fit md:ml-1">
          Back
        </Link>

        <div className="mx-auto mt-5 w-full max-w-[34rem] short:mt-2">
          <h1 className="title">Choose a practice</h1>
          <p className="muted mt-2 text-base leading-normal">Set your length next. Timing is in seconds.</p>

          <ul className="card mt-6 overflow-hidden">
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
                  <span
                    data-dive-origin
                    className="relative w-20 shrink-0 text-light/75 transition-colors duration-500 group-hover:text-light-bright group-active:text-light-bright motion-reduce:transition-none md:w-24"
                  >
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
        </div>
      </main>
    </div>
  );
}
