'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

const FADE_MS = 300; // matches the fade in OceanScreen

/** Fades the current screen away before the next one appears over the same ocean. */
export function useSmoothExit(): {
  leaving: 'words' | 'all' | null;
  exitTo: (href: string, what: 'words' | 'all') => void;
} {
  const router = useRouter();
  const timer = useRef<number>();
  const [leaving, setLeaving] = useState<'words' | 'all' | null>(null);

  useEffect(() => {
    router.prefetch('/');
    return () => window.clearTimeout(timer.current);
  }, [router]);

  const exitTo = useCallback(
    (href: string, what: 'words' | 'all') => {
      if (timer.current !== undefined) return; // already on the way
      setLeaving(what);
      timer.current = window.setTimeout(() => router.replace(href), FADE_MS);
    },
    [router],
  );

  return { leaving, exitTo };
}
