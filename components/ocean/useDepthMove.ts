'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { setOcean } from './oceanStore';

const LEAVE_MS = 260;
const ENTER_MS = 480;
const FADE_MS = 200; // reduced motion
const TRAVEL_PX = 90;
const FRESH_MS = 3000; // an older move has nothing to do with the page that is appearing now

type Direction = 'down' | 'up';
let lastMove: { href: string; direction: Direction; at: number } | null = null;

/**
 * Sinks to a deeper page or rises to a shallower one. The words drift the opposite way to the
 * swimmer while the ocean, which never reloads, moves behind them.
 * Give the page's content the class "page-in" and the returned `enterStyle`.
 */
export function useDepthMove(
  contentRef: RefObject<HTMLElement>,
  here: string,
  href: string,
  direction: Direction,
): { enterStyle: CSSProperties | undefined; handleMove: (event: MouseEvent<HTMLAnchorElement>) => void } {
  const router = useRouter();
  const timer = useRef<number>();
  const [enterStyle] = useState(() => styleForArrival(here));

  useEffect(() => {
    // Development builds ignore prefetch, so there a quiet request warms the page up instead.
    if (process.env.NODE_ENV === 'development') void fetch(href);
    router.prefetch(href);
    return () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      setOcean({ headingTo: null });
    };
  }, [router, href]);

  const handleMove = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // new tab
      event.preventDefault();
      if (timer.current !== undefined) return; // already on the way
      const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = isReduced ? FADE_MS : LEAVE_MS;
      const drift = direction === 'down' ? -TRAVEL_PX : TRAVEL_PX;
      contentRef.current?.animate(
        [{}, { opacity: 0, transform: isReduced ? 'none' : `translateY(${drift}px)` }],
        { duration, easing: isReduced ? 'ease-out' : 'cubic-bezier(.45,0,.8,.6)', fill: 'forwards' },
      );
      setOcean({ headingTo: href });
      timer.current = window.setTimeout(() => {
        lastMove = { href, direction, at: performance.now() };
        router.push(href);
      }, duration);
    },
    [contentRef, direction, href, router],
  );

  return { enterStyle, handleMove };
}

function styleForArrival(here: string): CSSProperties | undefined {
  if (!lastMove || lastMove.href !== here || performance.now() - lastMove.at > FRESH_MS) return undefined;
  const from = lastMove.direction === 'down' ? TRAVEL_PX : -TRAVEL_PX;
  return { '--enter-from': `${from}px`, '--enter-time': `${ENTER_MS}ms` } as CSSProperties;
}
