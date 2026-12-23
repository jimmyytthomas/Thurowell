'use client';

import { useEffect } from 'react';

/**
 * Stops the phone from dimming and locking during a session, which would freeze the guide.
 * Browsers without this feature, and pages not served over https, simply carry on without it.
 */
export function useScreenAwake(isNeeded: boolean): void {
  useEffect(() => {
    if (!isNeeded || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let isOver = false;

    const request = async () => {
      if (document.hidden || isOver) return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (isOver) void next.release();
        else lock = next;
      } catch {
        // Refused, for example in low power mode
      }
    };

    void request();
    document.addEventListener('visibilitychange', request); // the lock is lost when hidden
    return () => {
      isOver = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [isNeeded]);
}
