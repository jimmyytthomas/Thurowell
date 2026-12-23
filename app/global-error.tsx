'use client';

import { albert } from '@/components/ocean/font';
import MessageScreen from '@/components/ocean/MessageScreen';
import StillOcean from '@/components/ocean/StillOcean';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/** Last resort, shown when the whole app fails. It can't rely on the moving ocean. */
export default function GlobalError({ reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body className={`${albert.className} bg-deep`}>
        <div className="fixed inset-0">
          <StillOcean />
          <div className="absolute inset-0 bg-deep/40" />
        </div>
        <MessageScreen
          title="Something went wrong"
          message="Thurowell stopped working. Try loading it again."
          action={
            <button type="button" onClick={reset} className="button-main">
              Try again
            </button>
          }
        />
      </body>
    </html>
  );
}
