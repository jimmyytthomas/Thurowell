'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import BreathingSession from '@/components/BreathingSession';
import MessageScreen from '@/components/ocean/MessageScreen';

function SessionContent() {
  const protocolId = useSearchParams().get('protocolId');

  if (!protocolId) {
    return (
      <MessageScreen
        title="No exercise chosen"
        message="Pick one from the home page to begin."
        action={
          <Link href="/" className="button-main">
            Back to home
          </Link>
        }
      />
    );
  }

  return <BreathingSession key={protocolId} protocolId={protocolId} />;
}

export default function SessionPage() {
  return (
    <Suspense fallback={<MessageScreen title="Loading…" />}>
      <SessionContent />
    </Suspense>
  );
}
