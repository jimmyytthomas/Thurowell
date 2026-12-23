'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { AppNav } from '@/components/AppNav';
import MessageScreen from '@/components/ocean/MessageScreen';
import { PROTOCOLS } from '@/lib/protocols';
import { STORAGE_KEY, getSessions } from '@/lib/storage';
import type { Goal, Session } from '@/types';

const GOAL_LABEL: Record<Goal, string> = {
  calm: 'Calm down',
  focus: 'Focus',
  sleep: 'Sleep',
  reset: 'Reset',
  confidence: 'Confidence',
};

function formatSessionTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
  return `${datePart}, ${timePart}`;
}

function protocolNameForId(id: string): string {
  return PROTOCOLS.find((p) => p.id === id)?.name ?? id;
}

function feedbackText(session: Session): string {
  if (session.helped === null) return 'No feedback';
  return session.helped ? 'Helped' : 'Didn’t help';
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    setSessions(getSessions());
  }, []);

  const orderedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      ),
    [sessions],
  );

  const handleClearHistory = () => {
    const ok = window.confirm(
      'Are you sure you want to clear all session history?',
    );
    if (!ok) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setSessions([]);
  };

  if (sessions.length === 0) {
    return (
      <MessageScreen
        title="No saved sessions"
        message="There is no session history on this device."
        action={
          <Link href="/practice" className="button-main">
            Choose a practice
          </Link>
        }
      />
    );
  }

  return (
    <div className="relative">
      <AppNav />
      <main className="mx-auto w-full max-w-[34rem] px-6 pb-16 pt-10">
        <h1 className="title">Session history</h1>
        <ul className="card mt-8">
          {orderedSessions.map((session) => (
            <li key={session.id} className="card-row px-6 py-4">
              <p className="text-lg font-medium leading-snug">
                {protocolNameForId(session.recommendedProtocol)}
              </p>
              <p className="muted mt-0.5 text-base leading-snug tabular-nums">
                {formatSessionTimestamp(session.timestamp)}
              </p>
              <p className="muted mt-0.5 text-base leading-snug">
                {GOAL_LABEL[session.checkIn.goal]}. {feedbackText(session)}.
              </p>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col items-center">
          <Link href="/practice" className="button-main">
            Choose a practice
          </Link>
          <button type="button" onClick={handleClearHistory} className="button-quiet mt-2">
            Clear history
          </button>
        </div>
      </main>
    </div>
  );
}
