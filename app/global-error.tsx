'use client';

import { albert } from '@/components/ocean/font';
import MessageScreen from '@/components/ocean/MessageScreen';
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
