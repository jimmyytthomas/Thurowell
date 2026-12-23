'use client';

import Link from 'next/link';
import MessageScreen from '@/components/ocean/MessageScreen';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <MessageScreen
      title="Something went wrong"
      message="This screen stopped working. Try it again, or go back home."
      action={
        <>
          <button type="button" onClick={reset} className="button-main">
            Try again
          </button>
          <Link href="/" className="button-quiet mt-2">
            Back to home
          </Link>
        </>
      }
    />
  );
}
