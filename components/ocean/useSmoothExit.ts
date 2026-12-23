'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

const FADE_MS = 300; // matches the fade in OceanScreen

let isPracticeBehind = false; // the practice page is one step back in the browser's history

/** The practice page calls this when it opens a session. */
export function markOpenedFromPractice(): void {
  isPracticeBehind = true;
}

/** Fades the current screen away before the next one appears over the same ocean. */
export function useSmoothExit(): {
  leaving: 'words' | 'all' | null;
  exitTo: (href: string, what: 'words' | 'all') => void;
} {
  const router = useRouter();
  const timer = useRef<number>();
  const [leaving, setLeaving] = useState<'words' | 'all' | null>(null);

  useEffect(() => {
    router.prefetch('/practice');
    return () => window.clearTimeout(timer.current);
  }, [router]);

  const exitTo = useCallback(
    (href: string, what: 'words' | 'all') => {
      if (timer.current !== undefined) return; // already on the way
      setLeaving(what);
      timer.current = window.setTimeout(() => {
        // Going back, rather than adding a second practice page, keeps the back button honest.
        if (href === '/practice' && isPracticeBehind) router.back();
        else router.replace(href);
      }, FADE_MS);
    },
    [router],
  );

  return { leaving, exitTo };
}
