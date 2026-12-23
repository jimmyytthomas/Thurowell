'use client';

import { Suspense } from 'react';
import MessageScreen from '@/components/ocean/MessageScreen';
import SessionComplete from '@/components/SessionComplete';

export default function CompletePage() {
  return (
    <Suspense fallback={<MessageScreen title="Loading…" />}>
      <SessionComplete />
    </Suspense>
  );
}
