'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { MouseEvent } from 'react';
import MessageScreen from '@/components/ocean/MessageScreen';
import { useSmoothExit } from '@/components/ocean/useSmoothExit';
import { isSessionDurationMinutes } from '@/lib/breathPhases';
import { PROTOCOLS } from '@/lib/protocols';

export default function SessionComplete() {
  const searchParams = useSearchParams();
  const { leaving, exitTo } = useSmoothExit();
  const protocol = PROTOCOLS.find((p) => p.id === searchParams.get('protocolId'));
  const minutes = Number(searchParams.get('minutes'));
  const amount = isSessionDurationMinutes(minutes) ? `${minutes} minutes of ` : '';

  const handleBack = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    exitTo('/practice', 'all');
  };

  return (
    <MessageScreen
      leaving={leaving}
      title="Good job"
      message={protocol ? `You finished ${amount}${amount ? protocol.name.toLowerCase() : protocol.name}.` : 'You finished your session.'}
      action={
        <Link href="/practice" onClick={handleBack} className="button-main">
          Back to practices
        </Link>
      }
    />
  );
}
